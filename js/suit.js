'use strict';
// Силовая броня с модулями, личные дроны, паукотрон и рыба. Без рисования и интерфейса.
// Размеры, энергия и рецепты как в Factorio 1.1. Вся энергия костюма лежит в одном общем запасе, кДж.
// buf — свой запас модуля, kw — расход при работе, make — выработка
const EQ = {
  solar_eq: {w: 1, h: 1, buf: 0, make: 30}, fusion_eq: {w: 4, h: 4, buf: 0, make: 750}, battery_eq: {w: 1, h: 2, buf: 20000}, battery_eq2: {w: 1, h: 2, buf: 100000},
  shield_eq: {w: 2, h: 2, buf: 120, hp: 50, per: 20}, shield_eq2: {w: 2, h: 2, buf: 180, hp: 150, per: 30}, exo_eq: {w: 2, h: 4, buf: 7, kw: 200}, port_eq: {w: 2, h: 2, buf: 35000, bots: 10, r: 15}, port_eq2: {w: 2, h: 2, buf: 35000, bots: 25, r: 20},
  laser_eq: {w: 2, h: 2, buf: 220}, zap_eq: {w: 3, h: 3, buf: 4040}, night_eq: {w: 2, h: 2, buf: 120, kw: 10}, belt_eq: {w: 1, h: 1, buf: 100, kw: 100},
};
const GRIDS = {modular_armor: [5, 5], power_armor: [7, 7], power_armor2: [10, 10], spidertron: [10, 6]};
const ZAP = 4000;      // кДж на один разряд
const newSuit = () => ({l: [], q: 0, sh: 0});
function suitInit(o) { S.suits = o.suits || {}; S.wear = o.wear || null; }
const packSuit = s => ({l: s.l.map(({i, x, y}) => ({i, x, y})), q: Math.round(s.q), sh: Math.round(s.sh)}), suitSave = () => ({wear: S.wear, suits: Object.fromEntries(Object.entries(S.suits).map(([k, s]) => [k, packSuit(s)]))});
// Надетая броня: выбранная игроком, а без выбора лучшая. Модули хранятся по виду брони и ждут, пока она снова не появится в инвентаре
const armors = () => Object.keys(ARMOR).filter(i => S.inv[i] > 0), worn = () => S.inv[S.wear] > 0 ? S.wear : armors()[0] || null;
const suitOf = k => S.suits[k] || (S.suits[k] = newSuit()), mySuit = () => { const k = worn(); return k && GRIDS[k] ? suitOf(k) : null; };
const eqCount = (s, i) => s ? s.l.reduce((a, o) => a + (o.i === i ? 1 : 0), 0) : 0, eqSum = (s, k) => s.l.reduce((a, o) => a + (EQ[o.i][k] || 0), 0);

// ---------- сетка модулей ----------
function freeCell(l, i, W, H) {
  const {w, h} = EQ[i]; for (let y = 0; y + h <= H; y++) for (let x = 0; x + w <= W; x++) if (!l.some(o => x < o.x + EQ[o.i].w && o.x < x + w && y < o.y + EQ[o.i].h && o.y < y + h)) return {i, x, y}; return null;
}
// Модуль встаёт на первое свободное место, а если места мало, остальные сдвигаются плотнее
function fitEq(s, i, W, H) {
  const at = freeCell(s.l, i, W, H); if (at) { s.l.push(at); return true; }
  for (const key of [o => EQ[o.i].w * EQ[o.i].h, o => EQ[o.i].h, o => EQ[o.i].w]) {
    const l = []; if ([...s.l, {i}].sort((a, b) => key(b) - key(a) || EQ[b.i].w * EQ[b.i].h - EQ[a.i].w * EQ[a.i].h || (a.i < b.i ? -1 : 1)).every(o => { const p = freeCell(l, o.i, W, H); if (p) l.push(p); return p; })) { s.l = l; return true; }
  }
  return false;
}
function addEq(s, k, i) { if (!(S.inv[i] > 0)) return 'Нет в инвентаре'; if (!fitEq(s, i, ...GRIDS[k])) return 'Не хватает места в сетке'; S.inv[i]--; return null; }
function dropEq(s, n) { const o = s.l[n]; if (!o) return; s.l.splice(n, 1); give(o.i, 1); s.q = Math.min(s.q, eqSum(s, 'buf')); s.sh = Math.min(s.sh, eqSum(s, 'hp')); }

// ---------- работа костюма ----------
// Хозяин костюма: персонаж или паукотрон
const meHost = () => ({x: S.me.x, y: S.me.y, inv: S.inv, suit: mySuit(), id: who ? 'me' + who : 'me'}), isMe = id => /^me/.test(id);
const hostOf = id => { if (isMe(id)) return asMate(+id.slice(2) || 0, meHost); const c = S.cars.find(c => c.id === id); return c ? {x: c.x, y: c.y, inv: c.inv, suit: c.suit, id} : null; };
function hostGive(h, i, n) { if (!h || isMe(h.id)) asMate(h && +h.id.slice(2) || 0, () => give(i, n)); else h.inv[i] = (h.inv[i] || 0) + n; }
function hostTake(h, i) { if (!(--h.inv[i] > 0) && !isMe(h.id)) delete h.inv[i]; }
function runSuit(h, moving) {
  const s = h.suit; if (!s) return; if (!s.l.length) { s.fast = s.make = s.q = s.sh = 0; s.eyes = s.firm = false; return; } const cap = eqSum(s, 'buf'), full = eqSum(s, 'hp'), sun = sunlight(); let make = 0; for (const o of s.l) if (EQ[o.i].make) make += EQ[o.i].make * (o.i === 'solar_eq' ? sun : 1);
  s.make = make; s.q += make * DT; const use = kj => { if (s.q < kj) return false; s.q -= kj; return true; };
  const keep = Math.min(400, cap * .3);      // щит не выпивает запас досуха, чтобы хватало остальным
  for (const o of s.l) {
    const E = EQ[o.i];
    if (E.hp && s.sh < full) { const d = Math.min(12 * DT, full - s.sh, Math.max(0, s.q - keep) / E.per); s.sh += d; s.q -= d * E.per; }      // щит заряжается по 12 в секунду
    else if (o.i === 'laser_eq') suitLaser(h, s, o, use);
  }
  const exo = eqCount(s, 'exo_eq'); s.fast = exo && (!moving || use(exo * 200 * DT)) ? exo : 0;
  s.eyes = eqCount(s, 'night_eq') > 0 && (sun > .5 || use(10 * DT)); s.firm = eqCount(s, 'belt_eq') > 0 && s.q > 0;
  s.q = Math.max(0, Math.min(s.q, cap)); if ((S.t + 7) % 15 === 0) suitBots(h, s);
}
function suitLaser(h, s, o, use) {
  o.cd = Math.max(0, (o.cd || 0) - DT); if (o.cd > 0 || !S.foes.length || s.q < 50) return; if ((S.t + o.x) % 3) return; const t = nearestFoe(h.x, h.y, 15); if (!t || t.k in NEST || !use(50)) return;
  const [x, y] = mid(t); o.cd = 2 / 3; events.shot(h.x, h.y - .6, x, y, 'laser'); hitFoe(t, 30 * laserUp(), true);
}
const eachHost = f => { eachMate(() => { const m = meHost(); if (m.suit) f(m, S.me.go); }); for (const c of S.cars) if (c.suit) f({x: c.x, y: c.y, inv: c.inv, suit: c.suit, id: c.id}, Math.abs(c.v) > .5); };
function tickSuits() { eachHost(runSuit); for (const c of S.cars) if (c.k === 'spidertron') asMate(Math.max(0, driverOf(c)), () => tickSpider(c)); }
const absorb = (s, d) => { if (!s || !(s.sh > 0)) return d; const q = Math.min(s.sh, d); s.sh -= q; return d - q; };      // щит принимает урон, который прошёл через броню
const paceUp = s => s ? 1 + .3 * (s.fast || 0) : 1;
function zap() {
  const s = mySuit(), n = eqCount(s, 'zap_eq'); if (!n) return 'Вставьте в броню разрядную защиту'; if (s.q < ZAP) return 'Не хватает энергии на разряд';
  const near = S.foes.filter(f => !f.dead && Math.hypot(f.x - S.me.x, f.y - S.me.y) < 9); if (!near.length) return 'Жуки слишком далеко для разряда'; s.q -= ZAP;
  for (const f of near) { const d = Math.hypot(f.x - S.me.x, f.y - S.me.y) || 1; events.shot(S.me.x, S.me.y - .4, f.x, f.y, 'spark'); f.slow = Math.max(f.slow || 0, 2); f.x += (f.x - S.me.x) / d * 2; f.y += (f.y - S.me.y) / d * 2; hitFoe(f, 40 * n * laserUp(), true); }
  events.sfx('spark', S.me.x, S.me.y); return null;
}

// ---------- личные дроны ----------
const botsMax = s => s ? eqSum(s, 'bots') : 0, botsReach = s => s ? s.l.reduce((a, o) => Math.max(a, EQ[o.i].r || 0), 0) : 0, botsOut = id => S.bots.reduce((a, b) => a + (b.own === id ? 1 : 0), 0);
const selfCovers = (x, y) => { let ok = false; eachHost(h => { const r = botsReach(h.suit); if (r && (h.inv.build_bot > 0 || botsOut(h.id)) && Math.abs(h.x - x) <= r && Math.abs(h.y - y) <= r) ok = true; }); return ok; };
function suitBots(h, s) {      // строят из инвентаря хозяина, чинят и разбирают отмеченное
  const r = botsReach(s); if (!r || s.q < 200) return; let left = Math.min(6, botsMax(s) - botsOut(h.id)); const near = (x, y) => Math.abs(h.x - x) <= r && Math.abs(h.y - y) <= r;
  const send = (job, hold, x, y) => { hostTake(h, 'build_bot'); S.bots.push({k: 'build_bot', x: h.x, y: h.y - .4, job, hold, way: [[x, y]], own: h.id, far: 0}); left--; };
  for (const g of S.ghosts.values()) {
    if (left <= 0 || !(h.inv.build_bot > 0)) return; if (g.bot || !(h.inv[g.type] > 0) || fellFor(g)) continue; const [w, q] = dims(g.type, g.d), x = g.x + w / 2, y = g.y + q / 2; if (!near(x, y)) continue;
    hostTake(h, g.type); g.bot = 1; send({t: 'build', g}, {[g.type]: 1}, x, y);
  }
  for (const e of S.ents) {
    if (left <= 0 || !(h.inv.build_bot > 0)) return; if (e.bot || !(e.mark || (e.hp !== undefined && e.hp < maxHp(e) && h.inv.repair > 0))) continue; const [x, y] = midE(e); if (!near(x, y)) continue; e.bot = 1;
    if (e.mark) send({t: 'take', e}, {}, x, y); else { hostTake(h, 'repair'); send({t: 'fix', e}, {repair: 1}, x, y); }
  }
  for (const f of fellJobs()) { if (left <= 0 || !(h.inv.build_bot > 0)) return; const bomb = tile(f.x, f.y).tree === CLIFF; if (bomb && !(h.inv.cliff_bomb > 0)) continue; if (near(f.x + .5, f.y + .5)) { f.bot = 1; if (bomb) hostTake(h, 'cliff_bomb'); send({t: 'cut', f}, bomb ? {cliff_bomb: 1} : {}, f.x + .5, f.y + .5); } }
}
// Возврат личного дрона: true, если он уже у хозяина. Хозяин движется, поэтому точка обновляется каждый такт
function homeward(b) { const h = hostOf(b.own) || meHost(); b.way[0] = [h.x, h.y - .4]; return h; }
function landBot(b) { const h = homeward(b), i = Object.keys(b.hold)[0]; for (const i in b.hold) hostGive(h, i, b.hold[i]); hostGive(h, b.k, 1); if (h.suit) h.suit.q = Math.max(0, h.suit.q - b.far * 5); b.gone = true; return i; }

// ---------- паукотрон ----------
CARS.spidertron = {hp: 3000, v: 9, r: 1.1, slots: 80, ram: 0, phys: [15, .6], acid: [0, .7], range: 36};
const spiders = () => S.cars.filter(c => c.k === 'spidertron');
// Перешагивает всё, кроме широкой воды: хотя бы одна нога должна стоять на берегу
const deep = (x, y) => { for (let q = 0; q < 8; q++) if (!tile(Math.floor(x + Math.cos(q * Math.PI / 4) * 4.5), Math.floor(y + Math.sin(q * Math.PI / 4) * 4.5)).water) return false; return true; };
function stride(c, dt, vx, vy) {      // vx, vy от -1 до 1; ходит боком, поворачивать корпус не нужно
  const l = Math.hypot(vx, vy); if (l > 1) { vx /= l; vy /= l; } const top = CARS.spidertron.v * (1 + .25 * (c.suit && c.suit.fast || 0)), k = Math.min(1, 7 * dt);
  c.vx = (c.vx || 0) + (vx * top - (c.vx || 0)) * k; c.vy = (c.vy || 0) + (vy * top - (c.vy || 0)) * k; c.v = Math.hypot(c.vx, c.vy); if (c.v < .05) { c.v = c.vx = c.vy = 0; return true; }
  const x = c.x + c.vx * dt, y = c.y + c.vy * dt, free = deep(c.x, c.y); let ok = false; if (free || !deep(x, c.y)) { ok = Math.abs(c.vx) > .3; c.x = x; } if (free || !deep(c.x, y)) { ok = ok || Math.abs(c.vy) > .3; c.y = y; }
  c.a = Math.atan2(c.vy, c.vx); S.trip = (S.trip || 0) + c.v * dt; return ok || c.v < .5;
}
function rideSpider(c, dt, vx, vy) { c.go = null; c.tail = false; const ok = stride(c, dt, vx, vy); S.me.x = c.x; S.me.y = c.y; if (c.v > .3) { S.me.fx = Math.cos(c.a); S.me.fy = Math.sin(c.a); } S.me.go = false; return ok ? null : 'Вода слишком широкая'; }
const spiderAmmo = c => ['erkt', 'rkt'].find(i => c.inv[i] > 0 || (S.drive === c.id && S.inv[i] > 0));
// Четыре ракетницы: в цель летит столько ракет, сколько ей нужно, чтобы не тратить лишнего
function spiderFire(c, me) {      // me: стреляет водитель, тогда можно и без врагов
  if (c.cd > 0) return null; const i = spiderAmmo(c); if (!i) return 'Кончились ракеты: положите их в багажник'; const due = new Map(); for (const s of S.shots) if (s.tg) due.set(s.tg, (due.get(s.tg) || 0) + ROCKETS[s.k][0] + ROCKETS[s.k][1]);
  let t = null, bd = 36; every((o, p, q) => { const d = Math.hypot(p - c.x, q - c.y) - sizeOf(o) + (o.k in NEST ? 12 : 0); if (d < bd && (due.get(o) || 0) < o.hp) { bd = d; t = o; } }); if (!t && (!me || nearestFoe(c.x, c.y, 36))) return null; const [x, y] = t ? mid(t) : [c.x + S.me.fx * 20, c.y + S.me.fy * 20];
  if (c.inv[i] > 0) { if (!--c.inv[i]) delete c.inv[i]; } else S.inv[i]--; const n = c.tube = ((c.tube || 0) + 1) % 4; c.cd = .25; c.aim = Math.atan2(y - c.y, x - c.x);
  S.shots.push({k: i, x: c.x + (n % 2 ? .6 : -.6), y: c.y - 1.5 + (n > 1 ? .3 : 0), tx: x, ty: y, tg: t}); events.sfx('launch', c.x, c.y); return null;
}
function tickSpider(c) {
  c.cd = Math.max(0, (c.cd || 0) - DT); if (!c.mute && S.war && (S.foes.length || S.t % 10 === 0)) spiderFire(c); if (S.drive === c.id) return;
  const lead = c.tail ? mates && mates[c.tail - 1]?.on ? meOf(c.tail - 1) : nearMan(c.x, c.y).m : null, to = lead ? [lead.x, lead.y] : c.go; if (!to) { if (c.v) stride(c, DT, 0, 0); return; } const dx = to[0] - c.x, dy = to[1] - c.y, l = Math.hypot(dx, dy), stop = c.tail ? 5 : .6;
  if (l < stop) { stride(c, DT, 0, 0); if (!c.tail) c.go = null; return; } const v = Math.min(1, (l - stop + .5) / 6);
  if (stride(c, DT, dx / l * v, dy / l * v)) c.jam = 0; else if ((c.jam = (c.jam || 0) + 1) > 60 && !c.tail) { c.go = null; c.jam = 0; events.lostWay(c); }
}
Object.assign(events, {lostWay() {}});
function sendSpider(id, x, y) { if (!(S.inv.spider_remote > 0)) return 'Нужен пульт паукотрона'; const c = S.cars.find(c => c.id === id); if (!c) return 'Паукотрона больше нет'; if (driverOf(c) >= 0) return S.drive === id ? 'Сначала выйдите из паукотрона' : 'За рулём друг'; c.go = [x, y]; c.tail = false; c.jam = 0; return null; }
function stripSpider(c) { if (c.suit) for (const o of c.suit.l) c.inv[o.i] = (c.inv[o.i] || 0) + 1; c.suit = newSuit(); }

// ---------- рыба ----------
const FISH = 80, fishAt = (x, y, t = tile(x, y)) => !!t.water && hash(x, y, 211) < .014 && !S.mined.has(K(x, y));
function catchFish(x, y) { S.mined.set(K(x, y), 0); give('fish', 5); made('fish', 5); }
function eatFish() { if (!(S.inv.fish > 0)) return 'Рыбы нет'; if (S.hp >= HP) return 'Вы полностью здоровы'; S.inv.fish--; S.hp = Math.min(HP, S.hp + FISH); return null; }
