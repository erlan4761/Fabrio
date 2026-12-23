'use strict';
// Логические сети: провода, сигналы, комбинаторы, условия, выключатель питания и динамик. Без рисования и интерфейса.
// Провод S.links: [цвет, x, y, вывод, x, y, вывод]. Клетка — левый верхний угол постройки, вывод 1 бывает только у комбинаторов (выход).
const WIRE = {red_wire: 'r', green_wire: 'g'}, WIREOF = {r: 'red_wire', g: 'green_wire'}, WIRELEN = 9;
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], HUES9 = {red: ['Красный', '#ff4a3d'], green: ['Зелёный', '#4fe063'], blue: ['Синий', '#4a90ff'], yellow: ['Жёлтый', '#ffd83d'], pink: ['Розовый', '#ff7ad0'], cyan: ['Голубой', '#4fe6ea'], white: ['Белый', '#ffffff'], gray: ['Серый', '#8b8f92'], black: ['Чёрный', '#23262a']};
const VIRT = [...LETTERS, ...'0123456789', ...Object.keys(HUES9)].map(k => 'v:' + k), WILD = {each: 'v:each', any: 'v:any', every: 'v:every'};
const isVirt = i => typeof i === 'string' && i.startsWith('v:');
const sigName = i => !isVirt(i) ? nameOf(i) : i === WILD.each ? 'Каждый' : i === WILD.any ? 'Любой' : i === WILD.every ? 'Все' : HUES9[i.slice(2)] ? HUES9[i.slice(2)][0] + ' сигнал' : 'Сигнал ' + i.slice(2);
const TESTS = {'<': (a, b) => a < b, '>': (a, b) => a > b, '=': (a, b) => a === b, '≤': (a, b) => a <= b, '≥': (a, b) => a >= b, '≠': (a, b) => a !== b};
const MATHS = {
  '+': (a, b) => a + b | 0, '−': (a, b) => a - b | 0, '×': (a, b) => Math.imul(a, b), '÷': (a, b) => b ? a / b | 0 : 0, '%': (a, b) => b ? a % b | 0 : 0, '^': (a, b) => Math.pow(a, b) | 0,
  '<<': (a, b) => a << b, '>>': (a, b) => a >> b, AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b
};
// Что умеет постройка в сети. on — подпись условия, read — что сообщает, ln — слушается ли сети роботов, auto — сообщает без настройки
const LOGIC = {
  chest: {auto: 'Сообщает, сколько чего внутри'}, tank: {auto: 'Сообщает, сколько жидкости внутри'}, accumulator: {auto: 'Сообщает заряд в процентах сигналом A'},
  inserter: {on: 'Работает, когда', read: 'Сообщать, что в руке', pulse: 1, flt: 1, size: 1, ln: 1}, belt: {on: 'Едет, когда', read: 'Сообщать, что на ленте', pulse: 1, ln: 1},
  drill: {on: 'Работает, когда', read: 'Сообщать остаток руды', ln: 1}, pumpjack: {on: 'Работает, когда', read: 'Сообщать добычу нефти', ln: 1}, mover: {on: 'Качает, когда', ln: 1}, lamp: {on: 'Горит, когда', hue: 1, ln: 1},
  station: {on: 'Принимает поезда, когда', go: 1, read: 'Сообщать груз поезда'}, signal: {on: 'Красный, когда', read: 'Сообщать цвет'}, chain_signal: {read: 'Сообщать цвет'}, gate: {on: 'Открыты, когда', read: 'Сообщать сигналом G, что рядом кто-то есть'},
  roboport: {bots: 1}, power_switch: {on: 'Включён, когда'}, speaker: {on: 'Звучит, когда'}, pole: {}, const_comb: {}, arith: {two: 1}, decider: {two: 1}
};
const logicOf = e => e && BUILD[e.type] && !/^inf_/.test(e.type) ? LOGIC[KD(e.type)] : undefined, isComb = t => /^(arith|decider|const_comb)$/.test(t);
let lnets = [], cirs = [];

// ---------- провода ----------
const wireLen = e => KD(e.type) === 'pole' ? BUILD[e.type].reach : WIRELEN;
const samePlug = (l, k, e, p) => l[k] === e.x && l[k + 1] === e.y && l[k + 2] === p, plugAt = (x, y) => { const e = entAt(x, y); return e && e.x === x && e.y === y && logicOf(e) ? e : null; };
const linkIndex = (c, a, p, b, q) => S.links.findIndex(l => l[0] === c && (samePlug(l, 1, a, p) && samePlug(l, 4, b, q) || samePlug(l, 1, b, q) && samePlug(l, 4, a, p)));
// Какой вывод у комбинатора под точкой: передняя половина — выход
function plugOf(e, x, y) { if (!logicOf(e).two) return 0; return (x - e.x - e.w / 2) * DX[e.d] + (y - e.y - e.h / 2) * DY[e.d] > 0 ? 1 : 0; }
function plugXY(e, p) { const f = logicOf(e)?.two ? p ? .5 : -.5 : 0; return [e.x + e.w / 2 + DX[e.d] * f, e.y + e.h / 2 + DY[e.d] * f]; }
function linkWhy(a, p, b, q) {
  if (!logicOf(a) || !logicOf(b)) return 'Сюда провод не подключить'; if (a === b && p === q) return 'Выберите другую постройку';
  const m = Math.min(wireLen(a), wireLen(b)); return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) > m + .01 ? `Провод достаёт на ${String(m).replace('.', ',')} клеток. Поставьте столб между ними` : null;
}
// Соединить два вывода; если они уже соединены этим цветом, снять провод
function doLink(c, a, p, b, q, free) {
  const k = linkIndex(c, a, p, b, q), i = WIREOF[c]; if (k >= 0) { S.links.splice(k, 1); if (!free) give(i, 1); }
  else { const why = linkWhy(a, p, b, q); if (why) return why; if (!free && !(S.inv[i] > 0)) return 'Закончилось: ' + ITEMS[i].n.toLowerCase(); if (!free) S.inv[i]--; S.links.push([c, a.x, a.y, p, b.x, b.y, q]); }
  dirty = true; if (!free) note({k: 'link', type: a.type, x: a.x, y: a.y, d: a.d, l: [c, a.x, a.y, p, b.x, b.y, q]}); return null;
}
function undoLink(r) { const [c, x, y, p, u, v, q] = r.l, a = plugAt(x, y), b = plugAt(u, v); if (!a || !b) return null; const had = linkIndex(c, a, p, b, q) >= 0, i = WIREOF[c]; if (!had && !(S.inv[i] > 0)) return 'Закончилось: ' + ITEMS[i].n.toLowerCase(); if (had) give(i, 1); else S.inv[i]--; return doLink(c, a, p, b, q, true); }
const linksOf = e => S.links.filter(l => l[1] === e.x && l[2] === e.y || l[4] === e.x && l[5] === e.y);

// ---------- провода в чертежах ----------
// В чертеже провод хранит номера построек, на карте ждёт в S.wish, пока оба конца построят
function printLinks(l) { const at = new Map(l.map((e, k) => [K(e.x, e.y), k])), r = []; for (const [c, x, y, p, u, v, q] of S.links) { const a = at.get(K(x, y)), b = at.get(K(u, v)); if (a !== undefined && b !== undefined) r.push([c, a, p, b, q]); } return r; }
function layLinks(p, x, y) { for (const [c, a, u, b, v] of p.links || []) { const A = p.l[a], B = p.l[b]; S.wish.push([c, x + A.x, y + A.y, u, x + B.x, y + B.y, v]); } if (p.links && p.links.length) dirty = true; }
function grantWishes() {
  if (!S.wish.length) return; const waits = (x, y) => S.ghosts.has(K(x, y));
  S.wish = S.wish.filter(w => { const [c, x, y, p, u, v, q] = w, a = plugAt(x, y), b = plugAt(u, v); if (a && b) { if (linkIndex(c, a, p, b, q) < 0 && !linkWhy(a, p, b, q)) S.links.push(w); return false; } return (a || waits(x, y)) && (b || waits(u, v)); });
}

// ---------- сети ----------
function logicRebuild() {
  lnets = []; cirs = []; grantWishes(); for (const e of S.ents) if (e.lw) { e.lw = null; e.yes = e.shut = undefined; e.sigs = null; }
  const live = [], up = new Map(), root = k => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; };
  S.links = S.links.filter(l => { const a = plugAt(l[1], l[2]), b = plugAt(l[4], l[5]); if (!a || !b || (l[3] && !logicOf(a).two) || (l[6] && !logicOf(b).two)) return false; live.push([l[0], a, l[3], b, l[6]]); return true; });
  const key = (c, e, p) => { const k = c + p + K(e.x, e.y); if (!up.has(k)) up.set(k, k); return k; }, plugs = new Map();
  for (const [c, a, p, b, q] of live) { const u = key(c, a, p), v = key(c, b, q); plugs.set(u, [c, a, p]); plugs.set(v, [c, b, q]); up.set(root(u), root(v)); }
  const by = new Map();
  for (const [k, [c, e, p]] of plugs) { const r = root(k); if (!by.has(r)) { const n = {c, sig: {}, n: 0}; by.set(r, n); lnets.push(n); } if (!e.lw) { e.lw = {r: [null, null], g: [null, null]}; cirs.push(e); } e.lw[c][p] = by.get(r); by.get(r).n++; }
  for (const e of S.ents) if (e.cc && e.cc.ln && !e.lw && LOGIC[KD(e.type)]?.ln) { e.lw = {r: [null, null], g: [null, null]}; cirs.push(e); }
  sumNets(); for (const e of cirs) obey(e);
}
const add32 = (o, i, n) => { const v = (o[i] || 0) + n | 0; if (v) o[i] = v; else delete o[i]; };
// Сумма красного и зелёного провода на выводе
function sigsAt(e, p = 0) { const a = e.lw && e.lw.r[p], b = e.lw && e.lw.g[p]; if (!a || !b) return (a || b || {sig: {}}).sig; const r = {...a.sig}; for (const i in b.sig) add32(r, i, b.sig[i]); return r; }
const whole = n => Math.max(-2147483648, Math.min(2147483647, Math.floor(n))) | 0;
// Что постройка сообщает в сеть в этом такте
function tells(e) {
  const c = e.cc || {}, k = KD(e.type);
  if (k === 'arith' || k === 'decider') return e.sout; if (k === 'const_comb') { if (c.off || !c.l) return null; const r = {}; for (const [i, n] of c.l) add32(r, i, n); return r; }
  if (k === 'chest') return c.req ? null : e.inv;
  if (k === 'tank') { const n = e.nodes && e.nodes.p.net; return n && n.liq && !n.water && n.lcap ? {[n.liq]: n.vol * nodeCap(e.nodes.p) / n.lcap} : null; }
  if (k === 'accumulator') return {'v:A': e.charge / BUILD.accumulator.store * 100 + .001};
  if (k === 'roboport') { if (!e.bn) return null; if (c.bots) return {'v:X': botCount(e.bn, 'logi_bot'), 'v:Y': botCount(e.bn, 'logi_bot') + S.bots.filter(b => b.k === 'logi_bot' && !b.own).length, 'v:Z': botCount(e.bn, 'build_bot'), 'v:T': botCount(e.bn, 'build_bot') + S.bots.filter(b => b.k === 'build_bot' && !b.own).length}; return stockSum(e.bn); }
  if (!c.read) return null;
  if (k === 'inserter') { const f = e.hold && !e.seen; e.seen = !!e.hold; return e.hold && (c.read === 1 || f) ? {[e.hold]: e.many || 1} : null; }
  if (k === 'belt') { const r = {}; for (const l of e.l) for (const o of l) { if (c.read === 1 || !o.seen) add32(r, o.i, 1); o.seen = 1; } return r; }
  if (k === 'drill') { if (!e.left || S.t % 30 === 0) { e.left = {}; for (const q of drillOre(e)) add32(e.left, ORES[q[2]], q[3]); } return e.left; }
  if (k === 'pumpjack') { const w = wellAt(e.x + 1, e.y + 1); return w ? {crude: wellYield(w) / 10} : null; }
  if (k === 'station') { const t = S.trains.find(t => !t.v && t.here === e.no); if (!t) return null; const r = {'v:T': t.id}; for (const w of t.cars) { for (const i in w.inv || {}) add32(r, i, w.inv[i]); if (w.vol >= 1) add32(r, w.liq, Math.floor(w.vol)); } return r; }
  if (k === 'signal' || k === 'chain_signal') return e.lit ? {[e.lit === 2 ? 'v:red' : 'v:green']: 1} : null;
  if (k === 'gate') return e.guest ? {'v:G': 1} : null;
  return null;
}
function stockSum(n) { if (n.sumAt === S.t) return n.sum; n.sumAt = S.t; const r = n.sum = {}; for (const c of n.chests) if (c.type !== 'requester') for (const i in c.inv) r[i] = (r[i] || 0) + c.inv[i]; return r; }
function sumNets() {
  for (const n of lnets) n.sig = {};
  for (const e of cirs) { const o = tells(e); if (!o) continue; const p = logicOf(e).two ? 1 : 0, a = e.lw.r[p], b = e.lw.g[p]; for (const i in o) { const v = whole(o[i]); if (v) { if (a) add32(a.sig, i, v); if (b) add32(b.sig, i, v); } } }
}
// ---------- условия ----------
const valOf = (s, v) => typeof v === 'number' ? v : s[v] || 0;
// undefined — условия нет
function judge(q, s) {
  if (!q || !q.a) return undefined; const f = TESTS[q.op] || TESTS['<'], b = valOf(s, q.b);
  if (q.a === WILD.any) { for (const i in s) if (f(s[i], b)) return true; return false; } if (q.a === WILD.every) { for (const i in s) if (!f(s[i], b)) return false; return true; }
  return f(s[q.a] || 0, b);
}
const zoneOf = e => { const [x, y] = midE(e); return botNets.find(n => n.ports.some(p => within(p, x, y, LOGI))) || null; };
function obey(e) {
  const c = e.cc, L = logicOf(e); if (!c || !L) { if (e.yes !== undefined) e.yes = e.shut = undefined; return; }
  const wired = !!(e.lw.r[0] || e.lw.g[0]), s = wired ? sigsAt(e) : {}; let y = wired && L.on ? judge(c.on, s) : undefined;
  if (c.ln && L.ln && (e.lnok === undefined || S.t % 30 === 0)) { const z = zoneOf(e); e.lnok = z ? judge(c.ln, stockSum(z)) : undefined; } if (c.ln && L.ln && e.lnok !== undefined) y = y === undefined ? e.lnok : y && e.lnok;
  e.yes = y; e.shut = /signal/.test(e.type) ? y === true : e.type === 'lamp' || e.type === 'speaker' ? false : y === false;
  if (L.go) e.go = wired ? judge(c.go, s) : undefined;
  if (L.flt) { e.sigs = wired && c.flt ? Object.keys(s).filter(i => ITEMS[i] && s[i] > 0) : null; e.most = wired && c.size && s['v:S'] > 0 ? s['v:S'] : 0; }
  if (L.hue) e.hue = wired && c.hue ? Object.keys(HUES9).find(k => s['v:' + k] > 0) || null : null;
  if (e.req && c.req && wired && S.t % 15 === 0) { e.req = {}; for (const i in s) if (ITEMS[i] && s[i] > 0) e.req[i] = s[i]; }
  if (e.type === 'power_switch' && y !== undefined && !!e.pw !== y) { e.pw = y ? 1 : 0; powerRebuild(); }
  if (e.type === 'speaker') { e.ring = y === true && e.on; e.tune = c.note ? s[c.note] || 0 : 0; }
}
function reckon(e) {
  const c = e.cc, r = {}; if (!e.on) { if ((e.dim = (e.dim || 0) + 1) > 15) e.sout = undefined; return; } e.dim = 0;      // короткий провал тока, как сразу после загрузки, память не стирает
  if (!c) { e.sout = undefined; return; } const s = sigsAt(e, 0);
  if (e.type === 'arith') {
    const f = MATHS[c.op] || MATHS['+']; if (!c.o) { e.sout = undefined; return; }
    if (c.a === WILD.each || c.b === WILD.each) for (const i in s) add32(r, c.o === WILD.each ? i : c.o, f(c.a === WILD.each ? s[i] : valOf(s, c.a ?? 0), c.b === WILD.each ? s[i] : valOf(s, c.b ?? 0)));
    else if (c.o !== WILD.each) add32(r, c.o, f(valOf(s, c.a ?? 0), valOf(s, c.b ?? 0)));
  } else {
    if (!c.a || !c.o) { e.sout = undefined; return; } const f = TESTS[c.op] || TESTS['<'], b = valOf(s, c.b ?? 0), v = i => c.one ? 1 : s[i] || 0;
    if (c.a === WILD.each) { for (const i in s) if (f(s[i], b)) add32(r, c.o === WILD.each ? i : c.o, v(i)); }
    else if (judge(c, s)) { if (c.o === WILD.every) for (const i in s) add32(r, i, v(i)); else if (c.o === WILD.any) { const i = Object.keys(s).find(i => f(s[i], b)); if (i) add32(r, i, v(i)); } else if (c.o !== WILD.each) add32(r, c.o, v(c.o)); }
  }
  e.sout = Object.keys(r).length ? r : undefined;
}
// Комбинаторы считают по прошлому такту, поэтому каждый добавляет задержку в один такт
function tickLogic() { if (!cirs.length) return; for (const e of cirs) if (logicOf(e).two) reckon(e); sumNets(); for (const e of cirs) obey(e); }
// Сигналы, которые можно ставить: предметы открытых рецептов, жидкости и знаки
const sigItems = () => Object.keys(ITEMS).filter(i => unlocked(i) && !ITEMS[i].dev && !i.startsWith('b_'));

// ---------- выключатель питания ----------
// Соединяет ближайшие столбы с двух сторон. Сами столбы между собой в обход него не соединяются
function switchPoles(e, poles) {
  const cx = e.x + 1, cy = e.y + 1, best = [null, null], far = [1e9, 1e9];
  for (const p of poles) { const dx = p.x + p.w / 2 - cx, dy = p.y + p.h / 2 - cy, l = Math.hypot(dx, dy), s = e.d % 2 ? dy : dx; if (l > BUILD[p.type].reach || !s) continue; const k = s > 0 ? 1 : 0; if (l < far[k]) { far[k] = l; best[k] = p; } }
  return best;
}
const logicSave = () => ({links: S.links, wish: S.wish.length ? S.wish : undefined});
function logicInit(o) { S.links = o.links || []; S.wish = o.wish || []; lnets = []; cirs = []; }
