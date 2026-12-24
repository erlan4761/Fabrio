'use strict';
// Чертежи, призраки будущих построек, дронстанции и роботы. Без рисования и интерфейса.
const LOGI = 25, CONS = 55, BOTS = ['build_bot', 'logi_bot'], LOGCHEST = /^(provider|storage|requester|active|buffer)$/;
let ports = [], botNets = [];

// ---------- чертежи ----------
const SETS = ['type', 'd', 'rec', 'io', 'con', 'req', 'po', 'pi', 'flt', 'lim', 'only', 'not', 'cc', 'pw', 'will', 'name', 'tmax'];
const pick = (o, x, y) => { const r = {x, y}; for (const k of SETS) if (o[k] !== undefined && o[k] !== null) r[k] = o[k]; return JSON.parse(JSON.stringify(r)); };
function normal(l) {      // сдвинуть к нулю; с рельсами только на чётное число клеток
  const rails = l.some(e => e.type === 'rail' || e.type === 'station'); let a = Math.min(...l.map(e => e.x)), b = Math.min(...l.map(e => e.y)); if (rails) { a = Math.floor(a / 2) * 2; b = Math.floor(b / 2) * 2; }
  let w = 0, h = 0; for (const e of l) { e.x -= a; e.y -= b; const [p, q] = dims(e.type, e.d); w = Math.max(w, e.x + p); h = Math.max(h, e.y + q); } return {l, w, h, rails};
}
function capture(x0, y0, x1, y1) {
  const l = S.ents.filter(e => e.x + e.w / 2 > x0 && e.x + e.w / 2 < x1 && e.y + e.h / 2 > y0 && e.y + e.h / 2 < y1).slice(0, 400).map(e => pick(e, e.x, e.y)); if (!l.length) return null; const links = printLinks(l), p = normal(l); if (links.length) p.links = links; return p;
}
function spin(p) {
  const r = normal(p.l.map(e => { const [, h] = dims(e.type, e.d), r = {...e, x: -(e.y + h), y: e.x}; if (BUILD[e.type].dir) r.d = (e.d + 1) % 4; if (e.con !== undefined) r.con = (e.con << 1 | e.con >> 3) & 15; return r; })); if (p.links) r.links = p.links; for (const k of ['name', 'book']) if (p[k]) r[k] = p[k]; if (p.ins) r.ins = p.ins.map(q => ({...q, x: p.h - 1 - q.y, y: q.x, d: (q.d + 1) % 4})); return r;
}
const needs = p => { const r = {}; for (const e of p.l) r[e.type] = (r[e.type] || 0) + 1; return r; };

// ---------- призраки ----------
const ghostKey = g => K(g.x, g.y);
const ghostAt = (x, y) => { for (const g of S.ghosts.values()) { const [w, h] = dims(g.type, g.d); if (x >= g.x && y >= g.y && x < g.x + w && y < g.y + h) return g; } return null; };
function addGhost(g) { const k = ghostKey(g); S.ghosts.set(k, g); fellFor(g); }
function layPrint(p, x, y) {
  let n = 0, no = 0; if (p.rails && (x & 1 || y & 1)) { x -= x & 1; y -= y & 1; }
  for (const e of p.l) {
    const g = {...e, x: x + e.x, y: y + e.y}, on = entAt(g.x, g.y); if (on && on.type === g.type && on.x === g.x && on.y === g.y) continue;
    if (cantPlace(g.type, g.x, g.y, g.d, null, S.tech.cliffs)) { no++; continue; } addGhost(g); note({k: 'ghost', type: g.type, x: g.x, y: g.y, d: g.d}); n++;
  }
  layLinks(p, x, y);
  return {n, no};
}
// ---------- вырубка ----------
// S.fell: какие деревья и камни отмечены роботам; g — отмечено не игроком, а чертежом
function fellTree(x, y, g) { const f = S.fell.get(K(x, y)); if (f) { if (!g) delete f.g; } else S.fell.set(K(x, y), {x, y, ...(g ? {g: 1} : {})}); }
function fellFor(g) {      // отметить всё, что мешает призраку; true, пока там что-то растёт
  if (g.free) return false; const [w, h] = dims(g.type, g.d); let any = false;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (tile(g.x + i, g.y + j).tree) { any = true; fellTree(g.x + i, g.y + j, true); }
  if (!any) g.free = 1; return any;
}
function dropGhost(g) {      // убрать призрака вместе с отметками, которые он поставил
  S.ghosts.delete(ghostKey(g)); const [w, h] = dims(g.type, g.d); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = K(g.x + i, g.y + j), f = S.fell.get(k); if (f && f.g) S.fell.delete(k); }
}
const fellJobs = function* () { for (const [k, f] of S.fell) { if (f.bot) continue; if (tile(f.x, f.y).tree) yield f; else S.fell.delete(k); } };
// План сноса: m — 'wild' только деревья и камни, 'white' только из списка l, 'black' всё, кроме списка. Без плана сносится всё
const razes = (p, i) => !p || (p.m === 'wild' ? i === 'tree' || i === 'rock' || i === 'cliff' : p.l.includes(i) === (p.m === 'white'));
const RAZEMAX = 20, marks = () => S.fell.size + S.ents.reduce((a, e) => a + (e.mark ? 1 : 0), 0);
function unmarkAll() { S.fell.clear(); for (const e of S.ents) delete e.mark; for (const g of S.ghosts.values()) fellFor(g); }

function finish(g) {            // настройки построенного по призраку
  const e = entAt(g.x, g.y); if (!e) return; S.ghosts.delete(ghostKey(g));
  if (e.type !== g.type) return; e.d = g.d; if (g.io) e.io = g.io; if (g.con !== undefined) e.con |= g.con; if (g.req) e.req = {...g.req}; for (const k of ['po', 'pi', 'flt', 'lim', 'only', 'not', 'cc', 'pw']) if (g[k] !== undefined) e[k] = g[k]; if (g.rec && canMake(e.type, g.rec)) setRecipe(e, g.rec); const w = g.will || (g.rec && g.rec !== e.rec ? g.rec : null); if (w && isAsm(e.type)) { if (canMake(e.type, w)) setRecipe(e, w); else e.will = w; } dirty = true;
}
// Построить руками всё, до чего дотягивается персонаж и на что хватает вещей
function buildNear() {
  let n = 0; const lack = {}; for (const g of [...S.ghosts.values()]) { const [w, h] = dims(g.type, g.d); if (g.bot || distRect(g.x, g.y, w, h) > REACH) continue; if (!(S.inv[g.type] > 0)) { lack[g.type] = 1; continue; } if (!doPlace(g.type, g.x, g.y, g.d)) { finish(g); n++; } }
  return {n, lack: Object.keys(lack)};
}

// ---------- сети дронстанций ----------
const midE = e => [e.x + e.w / 2, e.y + e.h / 2], within = (p, x, y, r) => Math.abs(p.x + 2 - x) <= r && Math.abs(p.y + 2 - y) <= r;
function robotRebuild() {
  ports = S.ents.filter(e => e.type === 'roboport'); botNets = []; for (const p of ports) p.bn = null;
  for (const p of ports) if (!p.bn) { const n = p.bn = {ports: [p], chests: []}; botNets.push(n); for (let i = 0; i < n.ports.length; i++) for (const q of ports) if (!q.bn && within(n.ports[i], q.x + 2, q.y + 2, LOGI * 2)) { q.bn = n; n.ports.push(q); } }
  for (const e of S.ents) if (LOGCHEST.test(e.type)) { const [x, y] = midE(e), n = botNets.find(b => b.ports.some(p => within(p, x, y, LOGI))); e.bn = n || null; if (n) n.chests.push(e); }
}
const portFor = (n, k, x, y, r) => { let b = null, bd = 1e9; for (const p of n.ports) if (p.on && (p.bag[k] || 0) > 0 && within(p, x, y, r)) { const d = Math.hypot(p.x + 2 - x, p.y + 2 - y); if (d < bd) { bd = d; b = p; } } return b; };
const covered = (x, y) => botNets.find(n => n.ports.some(p => within(p, x, y, CONS)));
function stockOf(n, all) { const m = new Map(); for (const c of n.chests) if (c.type !== 'requester' && (all || c.type !== 'buffer'))      // запас из буфера идёт на стройку и игроку
    for (const i in c.inv) { if (!m.has(i)) m.set(i, []); m.get(i).push(c); } return m; }
function grab(m, i, want, x, y) {      // забрать из ближайшего сундука
  const l = (m.get(i) || []).filter(c => c.inv[i] > 0); if (!l.length) return null; const turn = c => c.type === 'active' ? 0 : c.type === 'storage' ? 1 : 2; l.sort((a, b) => turn(a) - turn(b) || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  const c = l[0], n = Math.min(want, c.inv[i]); if (!(c.inv[i] -= n)) delete c.inv[i]; return {c, n};
}
const BOTV = {bot_speed: .35, bot_speed2: .4, bot_speed3: .45, bot_speed4: .55, bot_speed5: .65}, cargoMax = () => 1 + ['bot_cargo', 'bot_cargo2', 'bot_cargo3'].filter(t => S.tech[t]).length, botSpeed = b => (b.k === 'logi_bot' ? 3 : 3.6) * (1 + Object.keys(BOTV).reduce((a, t) => a + (S.tech[t] ? BOTV[t] : 0), 0) + .65 * levelOf('bot_speed_inf'));
function flyOut(p, k, job, hold, stops) { if (!--p.bag[k]) delete p.bag[k]; const b = {k, x: p.x + 2, y: p.y + 2, job, hold: hold || {}, way: stops, px: p.x, py: p.y, far: 0}; S.bots.push(b); return b; }
function giveJobs(n) {                  // раз в полсекунды раздать работу
  const stock = stockOf(n), all = n.chests.some(c => c.type === 'buffer') ? stockOf(n, true) : stock, at = c => [c.x + .5, c.y + .5]; let left = 8;
  if (n.ports.some(p => p.bag.build_bot > 0)) {
    for (const g of S.ghosts.values()) {
      if (left <= 0) break; if (g.bot || fellFor(g)) continue; const [w, h] = dims(g.type, g.d), x = g.x + w / 2, y = g.y + h / 2, p = portFor(n, 'build_bot', x, y, CONS); if (!p) continue;
      const s = grab(all, g.type, 1, x, y); if (!s) continue; g.bot = 1; flyOut(p, 'build_bot', {t: 'build', g}, {[g.type]: 1}, [at(s.c), [x, y]]); left--;
    }
    for (const e of S.ents) {
      if (left <= 0) break; if (e.bot || !(e.mark || (e.hp !== undefined && e.hp < maxHp(e)))) continue; const [x, y] = midE(e), p = portFor(n, 'build_bot', x, y, CONS); if (!p) continue;
      if (e.mark) { e.bot = 1; flyOut(p, 'build_bot', {t: 'take', e}, null, [[x, y]]); left--; continue; }
      if (p.bag.repair > 0) { if (!--p.bag.repair) delete p.bag.repair; e.bot = 1; flyOut(p, 'build_bot', {t: 'fix', e}, {repair: 1}, [[x, y]]); left--; continue; }
      const s = grab(all, 'repair', 1, x, y); if (s) { e.bot = 1; flyOut(p, 'build_bot', {t: 'fix', e}, {repair: 1}, [at(s.c), [x, y]]); left--; }
    }
    if (left > 0) for (const f of fellJobs()) { const x = f.x + .5, y = f.y + .5, p = portFor(n, 'build_bot', x, y, CONS); if (!p) continue; let hold = null, stops = [[x, y]];
      if (tile(f.x, f.y).tree === CLIFF) { const s = grab(all, 'cliff_bomb', 1, x, y); if (!s) continue; hold = {cliff_bomb: 1}; stops = [at(s.c), [x, y]]; }
      f.bot = 1; flyOut(p, 'build_bot', {t: 'cut', f}, hold, stops); if (--left <= 0) break;
    }
  }
  left = 12; const cm = cargoMax();
  if (n.ports.some(p => p.bag.logi_bot > 0)) for (const c of n.chests) if (c.req) for (const i in c.req) {
    let miss = c.req[i] - (c.inv[i] || 0); for (const b of S.bots) if (b.job && b.job.to === c) miss -= b.hold[i] || 0;
    while (miss > 0 && left-- > 0) { const p = portFor(n, 'logi_bot', c.x, c.y, 1e9), s = p && grab(stock, i, Math.min(cm, miss), c.x, c.y); if (!s) break; miss -= s.n; flyOut(p, 'logi_bot', {t: 'bring', to: c}, {[i]: s.n}, [at(s.c), at(c)]); }
  }
  eachMate(() => {
  if (S.tech.logistic_bots && n.ports.some(p => within(p, S.me.x, S.me.y, LOGI))) for (const i in S.wants) {
    if (bagRoom(i) <= 0) continue;
    let miss = S.wants[i] - (S.inv[i] || 0); for (const b of S.bots) if (b.job && b.job.t === 'me' && (b.job.k || 0) === who) miss -= b.hold[i] || 0;
    while (miss > 0 && left-- > 0) { const p = portFor(n, 'logi_bot', S.me.x, S.me.y, 1e9), s = p && grab(all, i, Math.min(cm, miss), S.me.x, S.me.y); if (!s) break; miss -= s.n; flyOut(p, 'logi_bot', {t: 'me', k: who}, {[i]: s.n}, [at(s.c), [S.me.x, S.me.y]]); }
  }
  // Лишнее сверх нормы забирают у игрока. Вещи уходят из инвентаря сразу, поэтому второй робот за ними не полетит
  if (S.tech.logistic_bots && !S.creative && n.ports.some(p => within(p, S.me.x, S.me.y, LOGI))) for (const i in S.tops) {
    let over = (S.inv[i] || 0) - topOf(i);
    while (over > 0 && left > 0) {
      const to = storeFor(n, i, S.me.x, S.me.y), p = to && portFor(n, 'logi_bot', S.me.x, S.me.y, 1e9); if (!p) break;
      const k = Math.min(cm, over, room(to, i)); left--; over -= k; S.inv[i] -= k; flyOut(p, 'logi_bot', {t: 'toss', to, k: who}, {[i]: k}, [[S.me.x, S.me.y], at(to)]);
    }
  }
  });
  // Сундук выгрузки опустошается в ближайшие хранилища
  for (const c of n.chests) if (c.type === 'active') for (const i in c.inv) while (left > 0 && c.inv[i] > 0) {
    const to = storeFor(n, i, c.x, c.y, cm), p = to && portFor(n, 'logi_bot', c.x, c.y, 1e9); if (!p) break;
    const k = Math.min(cm, c.inv[i]); left--; if (!(c.inv[i] -= k)) delete c.inv[i]; flyOut(p, 'logi_bot', {t: 'bring', to}, {[i]: k}, [at(c), at(to)]);
  }
}

// Куда сложить предмет: сначала хранилище с таким фильтром, потом то, где он уже лежит, потом ближайшее. Чужой фильтр не пускает
const storeRank = (c, i) => c.flt === i ? 0 : c.inv[i] > 0 ? 1 : 2;
function storeFor(n, i, x, y, need = 1) {
  let r = null, best = 1e9; for (const c of n.chests) { if (c.type !== 'storage' || (c.flt && c.flt !== i) || room(c, i) < need) continue; const d = storeRank(c, i) * 1e5 + Math.hypot(c.x - x, c.y - y); if (d < best) { best = d; r = c; } }
  return r;
}
// Больше этого роботы уносят. Норма не бывает ниже того, что они же приносят
const topOf = i => Math.max(S.tops[i], S.wants[i] || 0);

// ---------- роботы ----------
const loaded = b => { for (const i in b.hold) return true; return false; };
function homeOf(b) { let r = null, bd = 1e9; for (const p of ports) { const d = Math.hypot(p.x + 2 - b.x, p.y + 2 - b.y) + (p.x === b.px && p.y === b.py ? -4 : 0); if (d < bd) { bd = d; r = p; } } return r; }
function arrive(b) {                 // долетел до последней точки задания
  const j = b.job; b.job = null;
  if (j && j.t === 'build') {
    const g = j.g; delete g.bot; if (S.ghosts.get(ghostKey(g)) === g) { const was = entAt(g.x, g.y)?.type; S.inv[g.type] = (S.inv[g.type] || 0) + 1; const why = place(g.type, g.x, g.y, g.d); if (why) { S.inv[g.type]--; if (cantPlace(g.type, g.x, g.y, g.d)) S.ghosts.delete(ghostKey(g)); } else { b.hold = {}; if (was && S.inv[was] > 0 && !S.creative) { S.inv[was]--; b.hold[was] = 1; } finish(g); events.sfx('place', b.x, b.y); } }
  } else if (j && j.t === 'fix') { const e = j.e; delete e.bot; if (!e.dead) { e.hp = Math.min(maxHp(e), (e.hp ?? maxHp(e)) + 600); if (e.hp >= maxHp(e)) delete e.hp; b.hold = {}; } }
  else if (j && j.t === 'take') { const e = j.e; delete e.bot; if (!e.dead && e.mark && !(e.type === 'rail' && taken(e.x, e.y))) { b.hold = takeDown(e); events.sfx('remove', b.x, b.y); } }
  else if (j && j.t === 'cut') { const f = j.f; delete f.bot; if (S.fell.get(K(f.x, f.y)) !== f) {} else if (tile(f.x, f.y).tree === CLIFF) { if (b.hold.cliff_bomb) { b.hold = {}; blowCliff(f.x, f.y); } } else { const rock = isRock(tile(f.x, f.y).tree); b.hold = cut(f.x, f.y) || {}; events.sfx(rock ? 'pick' : 'chop', b.x, b.y); } }
  else if (j && j.t === 'me') asMate(j.k || 0, () => { for (const i in b.hold) { const n = Math.min(b.hold[i], bagRoom(i)); if (n > 0) { give(i, n); if (!(b.hold[i] -= n)) delete b.hold[i]; } } });
  else if (j) { const c = j.to; if (!c.dead) for (const i in b.hold) { const n = Math.min(b.hold[i], room(c, i)); if (n > 0) { c.inv[i] = (c.inv[i] || 0) + n; if (!(b.hold[i] -= n)) delete b.hold[i]; } } }
  if (loaded(b) && !b.own) {                   // лишнее отнести в хранилище, а если его нет, отдать игроку
    const n = homeOf(b)?.bn, i = Object.keys(b.hold)[0], c = !b.gave && n && storeFor(n, i, b.x, b.y);
    if (c) { b.gave = Object.keys(b.hold).length > 1 ? 0 : 1; b.job = {t: 'store', to: c}; b.way = [[c.x + .5, c.y + .5]]; return; }
    for (const q in b.hold) give(q, b.hold[q]); b.hold = {};
  }
  b.gave = 0; if (b.own) { b.back = true; homeward(b); return; } const p = homeOf(b); b.home = p; b.way = p ? [[p.x + 2, p.y + 2]] : [];
}
function tickBot(b) {
  if (!b.way.length) return arrive(b); if (b.back) homeward(b);
  if (b.job && b.job.t === 'me' && b.way.length === 1 || b.job && b.job.t === 'toss' && b.way.length === 2) { const m = meOf(b.job.k || 0); b.way[0] = [m.x, m.y]; }
  const [x, y] = b.way[0], dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), st = botSpeed(b) * (b.own ? 2.5 : 1) * DT; b.far += Math.min(d, st); b.a = Math.atan2(dy, dx);
  if (d > st) { b.x += dx / d * st; b.y += dy / d * st; return; }
  if (b.back) { landBot(b); return; } b.x = x; b.y = y; b.way.shift(); if (b.way.length) return;
  if (b.home && !b.job) { const p = b.home; b.home = undefined; if (p.dead) return arrive(b); p.bag[b.k] = (p.bag[b.k] || 0) + 1; p.debt = (p.debt || 0) + b.far * 5; b.gone = true; return; }
  arrive(b);
}
function tickPort(e) { const v = energy(e) * 1, pay = Math.min(e.debt || 0, 2000 * DT); e.use += pay; e.on = v > .1; if (!e.on) { e.stat = 'power'; return; } e.stat = ''; e.debt = (e.debt || 0) - pay * v; }
function tickBots() {
  for (const p of ports) tickPort(p);
  if (S.t % 15 === 0) { for (const n of botNets) giveJobs(n); for (const g of S.ghosts.values()) { const e = entAt(g.x, g.y); if (e && !g.bot && e.type === g.type && e.x === g.x && e.y === g.y) finish(g); } }
  if (!S.bots.length) return; if (!ports.length) { for (const b of S.bots) { if (b.own) continue; const j = b.job; if (j && j.g) delete j.g.bot; if (j && j.e) delete j.e.bot; if (j && j.f) delete j.f.bot; for (const i in b.hold) give(i, b.hold[i]); give(b.k, 1); } S.bots = S.bots.filter(b => b.own); }
  let gone = false; for (const b of S.bots) { tickBot(b); gone = gone || b.gone; } if (gone) S.bots = S.bots.filter(b => !b.gone);
}
// Отметить на снос то, до чего не дотянуться руками
const botsAt = (x, y) => { if (selfCovers(x, y)) return true; const n = covered(x, y); return !!n && (n.ports.some(p => p.bag.build_bot) || S.bots.some(b => b.k === 'build_bot')); };
function markFar(e) { if (!botsAt(...midE(e))) return false; e.mark = !e.mark; if (!e.mark) delete e.mark; return true; }
const botCount = (n, k) => n.ports.reduce((a, p) => a + (p.bag[k] || 0), 0);
const robotSave = () => ({base: S.base || undefined, prints: S.prints, razers: S.razers, fell: [...S.fell.values()].map(f => f.g ? [f.x, f.y, 1] : [f.x, f.y]), wants: S.wants, tops: S.tops, ghosts: [...S.ghosts.values()].map(({bot, free, ...g}) => g), bots: S.bots.map(b => ({k: b.k, x: +b.x.toFixed(2), y: +b.y.toFixed(2), hold: b.hold, px: b.px, py: b.py, own: b.own}))});
function robotInit(o) { S.prints = o.prints || []; S.razers = o.razers || []; S.fell = new Map((o.fell || []).map(([x, y, g]) => [K(x, y), {x, y, ...(g ? {g: 1} : {})}])); S.wants = o.wants || {}; S.tops = o.tops || {}; S.base = o.base || null; S.ghosts = new Map((o.ghosts || []).filter(g => BUILD[g.type]).map(g => [ghostKey(g), g])); S.bots = (o.bots || []).map(b => ({...b, job: null, way: [], far: 0})); ports = []; botNets = []; }
