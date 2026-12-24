'use strict';
// Игра вдвоём. Оба устройства считают один и тот же мир такт в такт, а по сети идут только действия игроков:
// поставил, снёс, забрал, куда шагнул. Поэтому размер завода на связь не влияет.
// Порядок действий задаёт хозяин завода: свои он ставит в ближайший такт, действия друга в такт, когда они пришли.
// Свой персонаж ходит сразу, не дожидаясь связи (own в sim.js), мир догоняет его через миг.
// Раз в 15 секунд обе стороны сверяют отпечаток мира. Если он разошёлся, хозяин присылает мир заново.
const duo = {on: false, host: false, stage: '', err: '', code: '', test: !!window.DUOTEST, t: 0, epoch: 0, ping: 0, wait: ''};
const MARK = 450, CAM0 = {x: 0, y: 0, z: 34};      // MARK: тактов между сверками и сохранениями

// ---------- одинаковый счёт ----------
// Синус, корень степени и подобное браузеры считают чуть по-разному. Вдвоём все берут эти: в них только сложение и умножение
const sameMath = (() => {
  const PI2 = 1.5707963267948966, PI2L = 6.123233995736766e-17, floor = Math.floor, sqrt = Math.sqrt, abs = Math.abs;
  const ks = x => { const z = x * x; return x + x * z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z * (1 / 6227020800 - z / 1307674368000)))))); };
  const kc = x => { const z = x * x; return 1 + z * (-.5 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 - z / 87178291200)))))); };
  const turn = (x, q) => { if (!isFinite(x)) return NaN; const n = floor(x / PI2 + .5), r = x - n * PI2 - n * PI2L; switch ((n + q) & 3) { case 0: return ks(r); case 1: return kc(r); case 2: return -ks(r); default: return -kc(r); } };
  const at0 = x => { const z = x * x; let s = 0; for (let k = 27; k > 0; k -= 2) s = 1 / k - z * s; return x * s; };      // хорошо сходится при |x| < 0,27
  const T1 = .2679491924311227, R3 = 1.7320508075688772, P6 = .5235987755982989;
  const atan = x => { if (x !== x) return NaN; const m = x < 0; if (m) x = -x; const inv = x > 1; if (inv) x = 1 / x; let r = x > T1 ? P6 + at0((x * R3 - 1) / (x + R3)) : at0(x); if (inv) r = PI2 - r; return m ? -r : r; };
  const buf = new DataView(new ArrayBuffer(8)), LN2 = .6931471805599453;
  const log = x => { if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let e = 0; if (x < 1e-300) { x *= 18014398509481984; e = -54; } buf.setFloat64(0, x); const h = buf.getUint32(0); e += (h >>> 20) - 1023; buf.setUint32(0, (h & 0xfffff) | 0x3ff00000); let m = buf.getFloat64(0); if (m > 1.4142135623730951) { m /= 2; e++; } const f = (m - 1) / (m + 1), z = f * f; let s = 0; for (let k = 21; k > 0; k -= 2) s = 1 / k + z * s; return e * LN2 + 2 * f * s; };
  const exp = x => { if (x !== x) return NaN; if (x > 709) return Infinity; if (x < -745) return 0; const n = floor(x / LN2 + .5), r = x - n * LN2; let s = 1; for (let k = 16; k > 0; k--) s = 1 + s * r / k; for (let i = 0; i < abs(n); i++) s = n > 0 ? s * 2 : s / 2; return s; };
  const pow = (a, b) => { if (b === floor(b) && abs(b) < 1024) { let r = 1, n = abs(b), q = a; while (n) { if (n & 1) r *= q; q *= q; n = floor(n / 2); } return b < 0 ? 1 / r : r; } return a === 0 ? b > 0 ? 0 : Infinity : exp(b * log(a)); };
  return {
    sin: x => turn(x, 0), cos: x => turn(x, 1), tan: x => turn(x, 0) / turn(x, 1), atan, log, exp, pow,
    atan2: (y, x) => { if (x === 0) return y === 0 ? Object.is(x, -0) ? Object.is(y, -0) ? -Math.PI : Math.PI : y : y > 0 ? PI2 : -PI2; const r = atan(y / x); return x > 0 ? r : y < 0 || Object.is(y, -0) ? r - Math.PI : r + Math.PI; },
    hypot: (...a) => { if (a.length === 2) return sqrt(a[0] * a[0] + a[1] * a[1]); let s = 0; for (const v of a) s += v * v; return sqrt(s); },
  };
})();
const evenMath = () => { if (Math.hypot !== sameMath.hypot) Object.assign(Math, sameMath); };

const chance = Math.random; let dice = 1;
const roll = () => { dice = dice + 0x6D2B79F5 | 0; let t = Math.imul(dice ^ dice >>> 15, 1 | dice); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Рисунок и звук внутри такта бросают свои кости, общие для мира не трогают
const aside = f => { if (!inSim) return f(); const r = Math.random; Math.random = chance; try { return f(); } finally { Math.random = r; } };

// ---------- действия ----------
// Имя функции игры -> как её передать. say: ответ-строка это отказ, его надо показать; need: какие поля ui ей нужны;
// here: выполнить только у себя; guess: что ответить сразу, пока действие в пути; once: не повторять чаще, мс
const UIK = ['sheet', 'page', 'item', 'rec', 'tech', 'tab', 'want', 'suit', 'eq', 'train', 'car', 'wait', 'pickc', 'rz', 'amt', 'bp', 'lg', 'picking'];
const LOCAL = new Set(['copy', 'same', 'grab', 'raze', 'up', 'pick', 'suit', 'go', 'sci', 'stat', 'amp', 'story', 'save', 'flip', 'tocar', 'tobag']);
const due = new Map();      // свои постройки, которые ещё в пути: клетка -> {type, x, y, d}
const NET = {
  putDown: {need: ['brec'], guess(b, x, y, d) {
    if (isCar(b)) return railAt(x, y) ? null : 'Ставится на рельсы'; const k = K(x, y), old = entAt(x, y), turn = old && old.type === b || due.get(k)?.type === b;
    const why = cantPlace(b, x, y, d); if (why) return why; let n = S.inv[b] || 0; for (const q of due.values()) if (q.type === b) n--;
    if (!turn && !(n > 0)) return 'Закончилось: ' + ITEMS[b].n.toLowerCase(); if (!isFloor(b)) due.set(k, {type: b, x, y, d, t: performance.now()}); return null;
  }},
  removeOn: {here: (x, y, tap) => { if (tap) return false; const a = Math.floor(x), b = Math.floor(y); return !(entAt(a, b) || ghostAt(a, b) || floorAt(a, b) || tile(a, b).tree); }, key: (x, y, tap) => tap ? null : Math.floor(x) + ',' + Math.floor(y), once: 400},
  pasteOn: {need: ['paste'], key: (x, y, tap) => tap ? null : Math.floor(x) + ',' + Math.floor(y), once: 400},
  printDown: {need: ['print']}, boxDone: {need: ['frame', 'razer'], here: () => ui.frame === 'copy'}, tapGhost: {}, undoLast: {}, doLink: {say: 1, guess: () => null}, aimAt: {say: 1, guess: () => null}, sendSpider: {say: 1, guess: () => null},
  digUp: {}, swapGun: {}, swapCap: {}, rideTap: {}, dropCraft: {}, keepPrint: {need: ['print']}, clearAims: {}, doPin: {}, rotateSel: {}, scrapWreck: {}, railTo: {}, railEnd: {}, throwCap: {say: 1, guess: () => null},
  layRail: {say: 1, guess: (x, y) => cantPlace('rail', x, y, 0) || (S.inv.rail > 0 ? null : 'Закончилось: рельсы')}, buildNear: {guess: () => ({n: 1, lack: []})},
  pickUp: {key: (x, y) => x + ',' + y, once: 500, here: (x, y) => !S.ground.has(K(x, y)), guess: (x, y) => S.ground.get(K(x, y))}, getOff: {key: () => '', once: 500}, nameStation: {},
  logicClick: {here: s => LOOKS.includes(s.split('|')[0])},
  sheetClick: {here(q) {
    if (q.lg) return LOOKS.includes(q.lg.split('|')[0]); if (q.app || q.bk || q.bi || q.go || q.tab || q.k || q.h || q.q || q.put || q.i || q.mini || q.v || q.am || q.pu || q.tw || q.gt || q.gk || q.gs || q.gi || q.page !== undefined || LOCAL.has(q.a)) return true;
    if (q.rz) return /^(wild|use|edit)/.test(q.rz); if (q.ba) return q.ba !== 'lay' && q.ba !== 'find'; return q.cr === 'eq';
  }},
  markSave: {},
};
const raw = {}, sent = new Map();      // raw: настоящие функции; sent: что и когда недавно отправляли
let nextId = 1, fresh = false, pend = [], outbox = [];      // pend: у хозяина, ждут ближайшего такта; outbox: у гостя, ждут отправки
const mine = new Map();      // свои действия в пути: номер -> где был палец
function markSave() { checkpoint(true); }
const NAMES = {putDown, removeOn, pasteOn, printDown, boxDone, tapGhost, undoLast, doLink, aimAt, sendSpider, digUp, swapGun, swapCap, rideTap, dropCraft, keepPrint, clearAims, doPin, rotateSel, scrapWreck, railTo, railEnd, throwCap, layRail, buildNear, pickUp, getOff, nameStation, logicClick, sheetClick, markSave};
const wrapOf = n => (...a) => duo.on && !inSim ? order(n, a) : raw[n](...a);
Object.assign(raw, NAMES);
putDown = wrapOf('putDown'); removeOn = wrapOf('removeOn'); pasteOn = wrapOf('pasteOn'); printDown = wrapOf('printDown'); boxDone = wrapOf('boxDone'); tapGhost = wrapOf('tapGhost'); undoLast = wrapOf('undoLast'); doLink = wrapOf('doLink'); aimAt = wrapOf('aimAt'); sendSpider = wrapOf('sendSpider');
digUp = wrapOf('digUp'); swapGun = wrapOf('swapGun'); swapCap = wrapOf('swapCap'); rideTap = wrapOf('rideTap'); dropCraft = wrapOf('dropCraft'); keepPrint = wrapOf('keepPrint'); clearAims = wrapOf('clearAims'); doPin = wrapOf('doPin'); rotateSel = wrapOf('rotateSel'); scrapWreck = wrapOf('scrapWreck'); railTo = wrapOf('railTo'); railEnd = wrapOf('railEnd');
throwCap = wrapOf('throwCap'); layRail = wrapOf('layRail'); buildNear = wrapOf('buildNear'); pickUp = wrapOf('pickUp'); getOff = wrapOf('getOff'); nameStation = wrapOf('nameStation'); logicClick = wrapOf('logicClick'); sheetClick = wrapOf('sheetClick'); markSave = wrapOf('markSave');
$('undo').onclick = () => undoLast();

// Постройки и призраки едут по сети своими клетками
const wrapArg = v => v && typeof v === 'object' && v.type && v.x !== undefined ? S.ghosts.get(K(v.x, v.y)) === v ? {_g: [v.x, v.y]} : {_e: [v.x, v.y]} : v;
const openArg = v => v && v._e ? entAt(...v._e) : v && v._g ? S.ghosts.get(K(...v._g)) : v;
function order(n, a) {
  const N = NET[n], now = performance.now(); if (N.here && N.here(...a)) return raw[n](...a);
  if (n === 'sheetClick' && (a[0].pace || /^(wipe|lab|home)$/.test(a[0].a || ''))) return refuse('Сначала закончите игру вдвоём');
  const re = N.guess ? N.guess(...a) : undefined, key = N.key && N.key(...a);
  if (key !== null && key !== undefined) { const k = n + key; if (now - (sent.get(k) ?? -1e9) < N.once) return re; if (sent.size > 300) sent.clear(); sent.set(k, now); }
  if (typeof re === 'string' && n !== 'pickUp') return re;
  const c = {n, i: nextId++}, u = {}; if (a.length) c.a = a.map(wrapArg); if (fresh) { c.s = 1; fresh = false; }
  for (const k of N.need || (n === 'sheetClick' || n === 'logicClick' || n === 'nameStation' ? UIK : [])) if (ui[k] !== undefined && ui[k] !== null && ui[k] !== false && ui[k] !== '') u[k] = ui[k]; if (ui.sel && !N.need) u.sel = wrapArg(ui.sel);
  if (Object.keys(u).length) c.u = u; const box = n === 'sheetClick' && a[0].a === 'stname' ? 'stname' : n === 'logicClick' || (a[0] && a[0].lg) ? 'say' : ''; if (box && $(box)) c.w = $(box).value;
  mine.set(c.i, hand); pushMe(true); queue(JSON.parse(JSON.stringify(c))); return re;
}
const queue = c => { if (duo.host) pend.push([0, c]); else outbox.push(c); };
let lastMe = '', lastIn = '', meAt = 0;
const r3 = v => Math.round(v * 1e3) / 1e3;
function pushMe() {      // где мой персонаж
  if (!own || S.drive || S.ride) return; const m = [r3(own.x), r3(own.y), r3(own.fx || 0), r3(own.fy || 0), own.go ? 1 : 0, r3(own.step || 0), mates[myK].jump || 0], s = m.join(); if (s === lastMe) return; lastMe = s; meAt = duo.t; queue({m});
}

// ---------- такт ----------
const stick = {vx: 0, vy: 0, f: 0};      // что сейчас нажато: руль и огонь
const raws = {drive, shoot, carryMe};
drive = (dt, vx, vy) => { if (!duo.on || inSim) return raws.drive(dt, vx, vy); stick.vx = Math.round(vx * 50) / 50; stick.vy = Math.round(vy * 50) / 50; return null; };
shoot = dt => { if (!duo.on || inSim) return raws.shoot(dt); stick.f = 1; return null; };
carryMe = () => { if (!duo.on || inSim) return raws.carryMe(); };
function obeyMate(k, c) {
  const M = mates[k];
  if (c.m) { if (c.m[6] !== (M.jump || 0) || S.drive || S.ride) return; const m = S.me; [m.x, m.y, m.fx, m.fy] = c.m; m.go = !!c.m[4]; m.step = c.m[5]; M.px = m.x; M.py = m.y; return; }
  if (c.k) { M.vx = c.k[0]; M.vy = c.k[1]; M.f = c.k[2]; return; }
  if (c.j !== undefined) return void joinMate(c.j);
  if (!Object.hasOwn(NET, c.n)) return;
  const me = k === myK, u = c.u || {}, keep = {}, keys = [...UIK, 'brec', 'paste', 'print', 'frame', 'razer', 'sel'], from = {}; let r; hush = !me;
  for (const f of keys) { keep[f] = ui[f]; ui[f] = from[f] = f === 'sel' ? openArg(u.sel) || null : u[f] ?? (f === 'page' ? '' : null); }
  const build = ui.build, was = hand; wrote = c.w ?? null; if (me) { hand = mine.get(c.i) || null; mine.delete(c.i); }
  try {
    if (c.s) newStep(); const a = (c.a || []).map(openArg);
    if (!(u.sel && !ui.sel) && !(c.a || []).some((v, i) => v && (v._e || v._g) && !a[i])) r = raw[c.n](...a);      // постройку могли снести, пока действие шло
    if (me && typeof r === 'string' && NET[c.n].say) aside(() => refuse(r));
  } catch (e) { console.error(c.n, e); }
  if (c.n === 'putDown') { if (me) due.delete(K(c.a[1], c.a[2])); }
  for (const f of keys) if (!me || ui[f] === from[f] || (f === 'sel' && !ui[f] && keep.sel !== from.sel)) ui[f] = keep[f]; if (!me) ui.build = build;
  hand = was; wrote = null; hush = false; if (me && ui.sheet) aside(() => { try { drawSheet(true); } catch {} });
}
function stepIn() { seat(myK); inSim = true; S.me = mates[myK].me; seat(0); duo.cam = S.cam; S.cam = {...CAM0}; Math.random = roll; }
function stepOut() { S.cam = duo.cam; seat(0); inSim = false; Math.random = chance; seat(myK); S.me = own; }
function step(list) {
  stepIn();
  try {
    for (const [k, c] of list) if (mates[k] && (mates[k].on || c.j !== undefined)) asMate(k, () => obeyMate(k, c));
    eachMate(k => {
      const M = mates[k], me = k === myK; let why = null;
      if (S.drive) { why = raws.drive(DT, M.vx || 0, M.vy || 0); if (me && why) { const w = why; aside(() => complain(w)); } } else if (S.ride) raws.carryMe();
      if (M.f) { why = raws.shoot(DT); if (me && why) { const w = why; aside(() => complain(w)); } } else S.gcd = Math.max(0, S.gcd - DT);
    });
    tick(); if (S.t % 30 === 0) tickFeats(); if (dirty) rebuild();
    for (let k = 0; k < mates.length; k++) { const M = mates[k], m = meOf(k); if (m.x !== M.px || m.y !== M.py) { M.jump = (M.jump || 0) + 1; M.px = m.x; M.py = m.y; if (k === myK && own) Object.assign(own, {x: m.x, y: m.y, fx: m.fx, fy: m.fy, go: m.go}); } }
    if (++duo.t % MARK === 0) checkpoint();
  } finally { stepOut(); }
}
// Всё, что показывает и звучит, внутри такта: у чужого игрока молчит, у своего работает как обычно
for (const n of Object.keys(events)) { const f = events[n], personal = /^(gain|died|found|spared|lostWay|coupled)$/.test(n); events[n] = (...a) => { if (hush && n === 'gain' || inSim && personal && who !== myK || inSim && n === 'sfx' && a[1] === undefined && who !== myK) return; return aside(() => f(...a)); }; }
const quiet = f => (...a) => hush ? undefined : aside(() => f(...a));
toast = quiet(toast); play = quiet(play); refuse = quiet(refuse); bar = quiet(bar); openSheet = quiet(openSheet); closeSheet = quiet(closeSheet); drawSheet = quiet(drawSheet); setBuild = quiet(setBuild); openMap = quiet(openMap); closeMap = quiet(closeMap); usePrint = quiet(usePrint);
const soloFeats = tickFeats; tickFeats = () => { if (duo.on && !inSim) return; eachMate(() => soloFeats()); };

// ---------- сверка и сохранение ----------
function fnv(s) { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const sums = new Map(); let lastSave = null, needAgain = false;
function checkpoint(loud) {      // внутри такта, карман хозяина в S
  const was = who; seat(0); const s = saveData(); seat(was);
  const h = fnv(s.replace(/"at":\d{13},/, '') + '|' + dice); sums.set(duo.t, h); if (duo.test) (duo.dump ??= {})[duo.t] = s; if (sums.size > 8) sums.delete(sums.keys().next().value);
  if (duo.host) { lastSave = s; duo.sum = [duo.t, h]; storeFarm(); if (loud && who === myK) aside(() => toast('Сохранено')); } else compare();
}
function storeFarm() { if (!duo.host || !lastSave) return; const k = S.creative ? DEVKEY : KEY; shelf[k] = lastSave; try { localStorage.setItem(k, lastSave); } catch {} }
function duoSave(loud) { if (!duo.host) { if (loud) toast('Завод сохраняется у друга'); return; } if (loud) markSave(); else storeFarm(); }
function compare() { const q = duo.theirs; if (!q || !sums.has(q[0])) return; duo.theirs = null; duo.checks = (duo.checks || 0) + 1; if (sums.get(q[0]) !== q[1]) { console.warn('мир разошёлся, такт', q[0]); duo.splits = (duo.splits || 0) + 1; tell({again: duo.epoch}); } }

// ---------- начать и закончить ----------
// Оба открывают мир из одной и той же строки, поэтому начинают с одинакового места
function openWorld(s, on, seed) {
  mates = null; own = null; inSim = false; who = 0; const cam = S.cam; evenMath(); loadData(s); S.cam = cam;
  const f = openMate(S.friend); mates = [{on: true}, f]; for (const k of MINE) mates[0][k] = S[k]; f.on = on; if (on) awake(f);
  S.friend = undefined; dice = seed; duo.t = 0; sums.clear(); due.clear(); mine.clear(); sent.clear(); pend = []; outbox = []; feed = []; lastMe = lastIn = ''; stick.vx = stick.vy = stick.f = 0; fresh = false; duo.theirs = duo.sum = null;
  for (const m of mates) { m.px = m.me.x; m.py = m.me.y; m.jump = 0; } myK = duo.host ? 0 : 1; inSim = true; if (dirty) rebuild(); inSim = false; seat(myK); own = {...mates[myK].me}; S.me = own; duo.shown = null; duo.on = true;
}
function awake(f) { seat(0); mates[1].on = true; asMate(1, () => { if (!S.drive && !S.ride && stuck(S.me.x, S.me.y)) Object.assign(S.me, freeSpot(S.me.x, S.me.y)); if (S.drive && !driven()) S.drive = 0; }); }
function joinMate(on) { const M = mates[1]; if (on) return awake(M); asMate(1, () => { if (S.drive) getOut(); if (S.ride) raw.getOff(); M.vx = M.vy = M.f = 0; }); M.on = false; for (const f of S.foes) if (f.tg === M.me) f.tg = null; aside(() => toast('Друг вышел. Его вещи сохранятся')); }
function shareWorld() {      // хозяин раздаёт мир: и другу, и заново себе
  let s; if (duo.on) { stepIn(); try { s = saveData(); } finally { stepOut(); } } else s = saveData();
  const seed = (chance() * 2 ** 31 | 0) || 1, cam = {...S.cam}; openWorld(s, true, seed); S.cam = cam; lastSave = s; storeFarm(); duo.epoch++; calm(); sendWorld(s, seed);
}
function calm() { const cam = S.cam, z = cam.z; settleIn(); S.cam.z = z; }
function endDuo(say) {      // вернуться к игре в одиночку
  const host = duo.host, had = duo.on; dropLink(); duo.stage = ''; duo.host = false; duo.wait = '';
  if (had) {
    if (!host) { duo.on = false; try { sessionStorage.setItem('fabrio-said', say || ''); } catch {} if (!duo.test) return location.reload(); playing = false; return; }
    stepIn(); if (mates[1].on) joinMate(0); S.friend = packMate(mates[1]); mates[0].me = S.me; mates = null; S.cam = duo.cam; inSim = false; Math.random = chance; own = null; duo.on = false; due.clear(); save(true);
  }
  if (say) toast(say); showDuo(); if (playing && ui.sheet === 'menu') drawSheet(true); showApp(true);
}

// ---------- кадр ----------
let feed = [], lead = 0, late = 0, stall = 0;      // feed: такты от хозяина, которые ещё не сыграны
function duoFrame(dt, now) {
  if (duo.host) {
    lead += dt; let n = 0; const pack = [];
    while (lead >= DT && n++ < 8) { lead -= DT; if (duo.stage === 'on') { pushMe(); pushStick(); } const l = pend; pend = []; step(l); pack.push(l.length ? l : 0); } if (lead > .25) lead = .25;
    if (pack.length) { const o = {e: duo.epoch, f: pack}; if (duo.sum) { o.h = duo.sum; duo.sum = null; } if (duo.stage === 'on') tell(o); }
  } else {
    // Запас в пару тактов прячет неровности связи: если его мало, время идёт чуть медленнее, если много, чуть быстрее
    const want = 1 + late, have = feed.length; let k = have > 60 ? 40 : have > want + 6 ? 1.6 : have > want + 1.5 ? 1.08 : have < want ? .94 : 1; lead += dt * k; let n = 0; const till = performance.now() + 24;
    while (lead >= DT && feed.length && n++ < 60 && (n < 3 || performance.now() < till)) { lead -= DT; const l = feed.shift(); step(l || []); }
    if (lead >= DT && !feed.length) { if (stall === 0) late = Math.min(6, late + .5); stall += dt; lead = Math.min(lead, DT); } else { stall = 0; late = Math.max(0, late - dt * .02); } if (lead > .3) lead = .3;
    if (duo.t - meAt >= 1) pushMe(); pushStick(); if (outbox.length && duo.stage === 'on') { tell({e: duo.epoch, c: outbox}); outbox = []; }
  }
  stick.f = 0; if (!S.drive) stick.vx = stick.vy = 0; for (const [k, q] of due) if (now - q.t > 3000) due.delete(k);
  for (let k = 0; k < 2; k++) if (k !== myK) { const m = mates[k].me, o = duo.shown || (duo.shown = {...m}); const d = Math.hypot(m.x - o.x, m.y - o.y), q = d > 6 ? 1 : 1 - Math.exp(-14 * dt); o.x += (m.x - o.x) * q; o.y += (m.y - o.y) * q; o.fx = m.fx; o.fy = m.fy; o.go = m.go; if (m.go) o.step = (o.step || 0) + dt * 11; }
  watchLink(now);
}
function pushStick() { const s = [stick.vx, stick.vy, stick.f]; if (s.join() === lastIn) return; lastIn = s.join(); queue({k: s}); }
newStep = () => { if (duo.on && !inSim) { fresh = true; return; } pastOf().open = false; };

// ---------- рисунок ----------
function drawMates(g, y, now) {      // друга рисуем в его ряду, чтобы деревья его закрывали правильно
  for (let k = 0; k < mates.length; k++) if (k !== myK && mates[k].on && duo.shown && !mates[k].drive && !mates[k].ride && Math.floor(duo.shown.y) === y && !leaving()) {
    const o = duo.shown, fire = ui.fire, h = heroA; ui.fire = !!mates[k].f; asMate(k, () => { heroA = o.ha ?? null; drawMe(g, o, now, null); o.ha = heroA; }); heroA = h; ui.fire = fire;
    g.font = "700 .34px 'Exo 2', sans-serif"; g.textAlign = 'center'; g.lineWidth = .1; g.lineJoin = 'round'; g.strokeStyle = '#14120f'; g.strokeText('Друг', o.x, o.y - 1.75); g.fillStyle = '#8fd8ff'; g.fillText('Друг', o.x, o.y - 1.75); if (mates[k].hp < HP) bar2(g, o.x - .5, o.y - 1.65, 1, Math.max(0, mates[k].hp / HP));
  }
}
function drawDue(g) { if (!due.size) return; g.globalAlpha = .6; for (const q of due.values()) if (!entAt(q.x, q.y) && !isAuto(q.type)) { const [w, h] = dims(q.type, q.d); g.drawImage(entSprite(q.type, BUILD[q.type].dir ? q.d : 0, 0), q.x - .5, q.y - .5, w + 1, h + 1); } g.globalAlpha = 1; }
function mapMates(g, X, Y) { for (let k = 0; k < mates.length; k++) if (k !== myK && mates[k].on) { const m = mates[k].me; circ(g, X(m.x), Y(m.y), 6, '#1c1410'); circ(g, X(m.x), Y(m.y), 4.4, '#8fd8ff'); } }
