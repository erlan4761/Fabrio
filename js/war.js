'use strict';
// Загрязнение, гнёзда, жуки, оружие и турели. Без рисования и интерфейса.
// Урон, здоровье и цены взяты из Factorio; скорость жуков вдвое ниже, чтобы на телефоне от них можно было уйти.
const FOES = [
  {n: 'Малый жук', hp: 15, dmg: 7, v: 6, cost: 4, r: .32, arm: [0, 0]}, {n: 'Средний жук', hp: 75, dmg: 15, v: 7.2, cost: 20, r: .48, arm: [4, .1]},
  {n: 'Большой жук', hp: 375, dmg: 30, v: 6.9, cost: 80, r: .7, arm: [8, .1]}, {n: 'Гигантский жук', hp: 3000, dmg: 90, v: 7.5, cost: 400, r: 1, arm: [12, .1]},
  {n: 'Малый плевун', hp: 10, dmg: 12, v: 5.5, cost: 4, r: .32, arm: [0, 0], range: 11}, {n: 'Средний плевун', hp: 50, dmg: 24, v: 5, cost: 12, r: .48, arm: [0, 0], range: 12},
  {n: 'Большой плевун', hp: 200, dmg: 36, v: 4.5, cost: 30, r: .7, arm: [0, 0], range: 13}, {n: 'Гигантский плевун', hp: 1500, dmg: 60, v: 4.5, cost: 200, r: 1, arm: [0, 0], range: 14},
];
const NEST = {hive: {hp: 350, size: 3, arm: [2, .15]}, worm: {hp: 200, size: 2, arm: [0, 0], range: 16, dmg: 20}, worm2: {hp: 500, size: 2, arm: [5, 0], range: 19, dmg: 28}, worm3: {hp: 1500, size: 2, arm: [10, 0], range: 24, dmg: 42}, worm4: {hp: 3000, size: 2, arm: [10, 0], range: 30, dmg: 56}};
const AMMO = {umag: 24, pmag: 8, mag: 5}, SHELLS = {pshell: [18, 12], shell: [12, 8]}, MAGSIZE = 10;      // дробь: сколько дробин и урон каждой
const GUNS = {smg: {rate: 10, range: 18}, combat_shotgun: {rate: 2, range: 15, shot: 1.5}, shotgun: {rate: 1.5, range: 15, shot: 1}, pistol: {rate: 4, range: 15}};
// В творческом мире открыта вся наука, поэтому усиления оружия там задаёт S.boost: сколько первых уровней считать
const gain = (k, l) => l.reduce((a, v, i) => a + ((S.creative ? i < (S.boost || 0) : S.tech[k + (i + 1)]) ? v : 0), 1), dmgUp = () => gain('damage', [.1, .1, .2, .2, .2, .4]) + .4 * levelOf('damage_inf'), rateUp = () => gain('rate', [.1, .2, .2, .3, .3, .4]);
const ARMOR = {power_armor2: [10, .4, .7], power_armor: [8, .3, .6], modular_armor: [6, .3, .5], heavy_armor: [6, .3], light_armor: [3, .2]};
const POLLUTE = {burner_drill: 12, drill: 10, furnace: 2, steel_furnace: 4, boiler: 30, assembler: 4, assembler2: 3, pumpjack: 10, refinery: 6, chem: 4, electric_furnace: 1, assembler3: 2, centrifuge: 4};   // в минуту
const MAXHP = {burner_drill: 150, drill: 300, furnace: 200, steel_furnace: 300, assembler: 300, assembler2: 350, chest: 100, iron_chest: 200, steel_chest: 350, boiler: 200, engine: 400, turret: 400, laser: 1000, flame_turret: 1400, arty: 2000, arty_wagon: 600, landmine: 100, wall: 350, splitter: 170, fast_splitter: 180, big_pole: 150, lab: 150, pump: 150, inserter: 150, pumpjack: 200, refinery: 350, chem: 300, tank: 500, electric_furnace: 350, assembler3: 400, silo: 5000, station: 250, roboport: 500, reactor: 500, beacon: 200, radar: 250, centrifuge: 350, heat_pipe: 200, exchanger: 200, turbine: 300, provider: 350, storage: 350, requester: 350, active: 350, buffer: 350, gate: 350, substation: 200, express_splitter: 190, bulk_inserter: 160, solar: 200, accumulator: 150, arith: 150, decider: 150, const_comb: 120, power_switch: 200, speaker: 150};
const maxHp = e => MAXHP[e.type] || 100, HP = 250, SAFE = 130, NCELL = 64;
Object.assign(events, {shot() {}, boom() {}, lost() {}, hurt() {}, died() {}, found() {}});
let nestGrid = new Map(), alive = [];
const unK = k => [Math.floor(k / 4194304) - 1e6, k % 4194304 - 1e6];

function warInit(o) {      // поля, которых нет в старых сохранениях, получают начальные значения
  S.war = o.war ?? true; S.hp = o.hp ?? HP; S.evo = o.evo || 0; S.kills = o.kills || 0; S.hives = o.hives || 0; S.calm = 99; S.gcd = 0;
  S.pol = new Map(o.pol || []); S.seen = new Set(o.seen || []); S.ncells = new Set(o.ncells || []);
  S.nests = o.nests || []; S.foes = o.foes || []; S.wait = o.wait || []; S.raid = o.raid || 0; S.corpses = o.corpses || []; S.mag = o.mag || null; S.shell = o.shell || null; S.gun = o.gun || null; S.exp = o.exp ?? 2400;
  if (o.hp === undefined) { S.inv.pistol = 1; S.inv.mag = (S.inv.mag || 0) + 10; }
  nestGrid = new Map(); for (const n of S.nests) nestTiles(n, true);
}
// Кто начал с обучения, того жуки не трогают до первой турели
const sheltered = () => !!S.novice && S.goal < 19;
const warSave = () => ({war: S.war, hp: Math.round(S.hp), evo: S.evo, kills: S.kills, hives: S.hives, mag: S.mag, shell: S.shell, gun: S.gun, exp: Math.round(S.exp), raid: Math.round(S.raid), wait: S.wait, corpses: S.corpses,
  pol: [...S.pol].map(([k, v]) => [k, Math.round(v * 10) / 10]), seen: [...S.seen], ncells: [...S.ncells],
  nests: S.nests.map(({k, x, y, hp, ab}) => ({k, x, y, hp: Math.round(hp), ab: Math.round(ab || 0)})),
  foes: S.foes.map(({k, x, y, hp, m, hx, hy, path, to, cap}) => ({to, cap, k, x: +x.toFixed(2), y: +y.toFixed(2), hp: Math.round(hp), m, hx, hy, path}))});

// ---------- загрязнение ----------
const polKey = (x, y) => K(Math.floor(x / CH), Math.floor(y / CH));
function addPol(k, v) { S.pol.set(k, (S.pol.get(k) || 0) + v); }
const evolve = d => { S.evo += d * sq(1 - S.evo); };
function tickPollution() {        // раз в секунду
  let sum = 0;
  for (const e of S.ents) { const p = POLLUTE[e.type]; if (!p) continue; const w = e.type === 'boiler' ? (e.work || 0) / TPS : e.on ? 1 : 0; e.work = 0; if (w) { const v = p / 60 * w; addPol(polKey(e.x, e.y), v); sum += v; } }
  evolve(4e-6 * gen('evo') + sum * 9e-7);
}
function spreadPollution() {      // раз в 64 такта Factorio, то есть 32 наших
  const add = [];
  for (const [k, v] of S.pol) {
    const [cx, cy] = unK(k), c = chunkAt(cx, cy);
    if (c.nt === undefined) { c.nt = 0; c.nw = 0; for (let n = 0; n < CH * CH; n++) { if (isTree(c.tree[n])) c.nt++; c.nw += c.water[n]; } }
    const wet = c.nw / CH / CH; let r = v - (1.1 * (1 - wet) + 1.54 * wet) / 56 - c.nt * .001 * 1.07;
    if (r >= 15) { const q = r * .005; r -= q * 4; for (let d = 0; d < 4; d++) add.push([K(cx + DX[d], cy + DY[d]), q]); }
    if (r > .02) S.pol.set(k, r); else S.pol.delete(k);
  }
  for (const [k, v] of add) addPol(k, v);
}

// ---------- гнёзда ----------
function nestTiles(n, on) { const s = NEST[n.k].size; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = K(n.x + i, n.y + j); if (on) nestGrid.set(k, n); else nestGrid.delete(k); } }
const mid = o => o.k in NEST ? [o.x + NEST[o.k].size / 2, o.y + NEST[o.k].size / 2] : [o.x, o.y];
function addNest(k, x, y) {
  const s = NEST[k].size;
  for (let j = -1; j <= s; j++) for (let i = -1; i <= s; i++) if (tile(x + i, y + j).water || tile(x + i, y + j).tree === CLIFF || nestGrid.has(K(x + i, y + j)) || entAt(x + i, y + j) || wellAt(x + i, y + j)) return false;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { cut(x + i, y + j); }
  const n = {k, x, y, hp: NEST[k].hp, ab: 0}; S.nests.push(n); nestTiles(n, true); return true;
}
function campAt(a, b) {          // где в клетке карты стоит стоянка жуков; null, если её нет
  const x = Math.floor((a + .2 + .6 * hash(a, b, 101)) * NCELL), y = Math.floor((b + .2 + .6 * hash(a, b, 102)) * NCELL), d = Math.hypot(x, y);
  return d < SAFE * gen('safe') || hash(a, b, 103) > Math.min(.75, .35 + d / 1500) * gen('hive') ? null : {x, y, d};
}
function settle(a, b) {          // заселить клетку карты, если до неё дошёл игрок или дым
  const k = K(a, b); if (S.ncells.has(k)) return; S.ncells.add(k); const c = campAt(a, b); if (!c) return; const {x, y, d} = c;
  if (S.ents.some(e => Math.hypot(e.x - x, e.y - y) < 45)) return;
  const n = Math.max(1, Math.round((1 + Math.floor(hash(a, b, 104) * 2.5 + d / 400)) * gen('hive'))), w = Math.floor(hash(a, b, 105) * 3);
  for (let i = 0; i < n + w; i++) for (let q = 0; q < 6; q++) { const t = hash(a * 31 + i, b * 17 + q, 106) * 6.283, r = i ? 4 + hash(a + i, b + q, 107) * 6 : q * 2; if (addNest(i < n ? 'hive' : wormKind(hash(a + i, b, 108), d), Math.round(x + Math.cos(t) * r), Math.round(y + Math.sin(t) * r))) break; }
}
// Чем дальше развились жуки и чем дальше гнездо от старта, тем крупнее черви
function wormKind(r, d) { const e = S.evo + Math.max(0, d - 400) / 2500; return e > .9 && r < .4 ? 'worm4' : e > .5 && r < .6 ? 'worm3' : e > .3 && r < .8 ? 'worm2' : 'worm'; }
// Жуки сами основывают новые гнёзда: отряд из 5–20 идёт на 3–5 участков от старого и превращается в гнёзда и червей
function expand() {
  if (!gen('grow') || --S.exp > 0) return; S.exp = (10 + 50 * sq(1 - S.evo)) * 60 * (.8 + Math.random() * .4);
  const hives = S.nests.filter(n => n.k === 'hive'); if (!hives.length || S.foes.length > 80) return;
  for (let q = 0; q < 40; q++) {
    const h = hives[Math.floor(Math.random() * hives.length)], a = Math.random() * 6.283, r = CH * (3 + Math.random() * 2), x = Math.round(h.x + Math.cos(a) * r), y = Math.round(h.y + Math.sin(a) * r);
    if (S.nests.some(n => Math.hypot(n.x - x, n.y - y) < CH) || S.ents.some(e => Math.hypot(e.x - x, e.y - y) < 45)) continue;
    let wet = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (tile(x + (i - 4) * 4, y + (j - 4) * 4).water) wet++; if (wet > 12 || tile(x, y).water) continue;
    const path = landPath(h.x + 1, h.y + 1, x, y); if (!path) continue;
    const n = 5 + Math.floor(Math.random() * (1 + 15 * S.evo)); for (let i = 0; i < n; i++) Object.assign(spawn(pickFoe(), h, 'e'), {to: [x, y], cap: 2 + Math.ceil(n / 4), path: path.map(p => [p[0] + Math.random() * 3 - 1.5, p[1] + Math.random() * 3 - 1.5])});
    return;
  }
}
function foundNest(f) {      // дошёл до места: становится гнездом, червём или сторожем
  const [x, y] = f.to, near = S.nests.filter(n => Math.hypot(n.x - x, n.y - y) < 16).length;
  if (near < f.cap) for (let q = 0; q < 10; q++) { const a = Math.random() * 6.283, r = near || q ? 3 + Math.random() * 7 : 0; if (addNest(!near || Math.random() < .6 ? 'hive' : wormKind(Math.random(), Math.hypot(x, y)), Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r))) { f.dead = true; return; } }
  f.m = 'i'; f.hx = x; f.hy = y; delete f.to;
}
function scout() {
  eachMate(() => scoutAt(S.me.x, S.me.y)); for (const {x, y} of spiders()) scoutAt(x, y);
  for (const [k, v] of S.pol) if (v > 5) { const [p, q] = unK(k); settle(Math.floor(p / 2), Math.floor(q / 2)); }
}
function scoutAt(x, y) {
  const a = Math.floor(x / NCELL), b = Math.floor(y / NCELL);
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) settle(a + i, b + j);
  const p = Math.floor(x / CH), q = Math.floor(y / CH);
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) S.seen.add(K(p + i, q + j));
}
function pickFoe() {
  const e = S.evo, over = (a, m) => e > a ? (e - a) * m : 0, w = [Math.max(.05, 1 - e * 1.6), over(.2, 2), over(.5, 2), over(.9, 5), e > .25 ? .25 : 0, over(.4, 1), over(.5, 1), over(.9, 3)];
  let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return 0;
}
function spawn(k, n, m) {
  const [x, y] = mid(n), a = Math.random() * 6.283; let r = 2.2, p, q;
  do { p = x + Math.cos(a) * r; q = y + Math.sin(a) * r; r += .5; } while (r < 6 && tile(Math.floor(p), Math.floor(q)).water);
  const f = {k, x: p, y: q, hp: FOES[k].hp, m, hx: x, hy: y, a: 0}; S.foes.push(f); return f;
}
function feedNests() {           // гнёзда едят дым и копят отряд
  for (const n of S.nests) if (n.k === 'hive') {
    const k = polKey(n.x, n.y), v = S.pol.get(k); if (!v) continue;
    const eat = Math.min(v, v > 20 ? 20 + v * .01 : 2); S.pol.set(k, v - eat); n.ab += eat;
    if (S.wait.length > 30) { n.ab = Math.min(n.ab, 80); continue; }
    if (n.next === undefined) n.next = pickFoe();
    while (n.ab >= FOES[n.next].cost * gen('att')) { n.ab -= FOES[n.next].cost * gen('att'); S.wait.push([n.next, n.x, n.y]); n.next = pickFoe(); }
  }
  if (S.wait.length && !(S.raid > 0)) S.raid = 60 + Math.random() * 540;
}
function launch() {              // собранный отряд идёт к ближайшей дымящей постройке
  const groups = new Map(); for (const [k, x, y] of S.wait) { const g = K(Math.floor(x / 40), Math.floor(y / 40)); if (!groups.has(g)) groups.set(g, {x, y, l: []}); groups.get(g).l.push(k); }
  S.wait = []; S.raid = 0;
  for (const {x, y, l} of groups.values()) {
    let best = null, bd = 1e9; for (const e of S.ents) if (POLLUTE[e.type]) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
    if (!best) continue; const path = landPath(x + 1, y + 1, best.x, best.y); if (!path) continue;
    const n = S.nests.find(q => q.x === x && q.y === y) || {k: 'hive', x, y};
    for (const k of l) if (S.foes.length < 120) spawn(k, n, 'a').path = path.map(p => [p[0] + Math.random() * 3 - 1.5, p[1] + Math.random() * 3 - 1.5]);
  }
}
// Дорога в обход воды по крупным клеткам
function landPath(x0, y0, x1, y1) {
  const Z = 4, shut = (x, y) => { const t = tile(x, y); return t.water || t.tree === CLIFF; }, open = (a, b) => { for (let q = 0; q < Z; q++) if (shut(a * Z + q, b * Z + q) || shut(a * Z + q, b * Z + Z - 1 - q)) return false; return true; };
  const s = [Math.floor(x0 / Z), Math.floor(y0 / Z)], g = [Math.floor(x1 / Z), Math.floor(y1 / Z)], H = (a, b) => Math.hypot(a - g[0], b - g[1]);
  const cost = new Map([[K(...s), 0]]), from = new Map(), heap = [[H(...s), ...s]]; let n = 0;
  const push = v => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  while (heap.length && n++ < 9000) {
    const [, a, b] = pop(), k = K(a, b);
    if (Math.abs(a - g[0]) <= 1 && Math.abs(b - g[1]) <= 1) { const r = [[x1, y1]]; for (let p = [a, b]; p; p = from.get(K(...p))) r.unshift([p[0] * Z + 2, p[1] * Z + 2]); return r.slice(1); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = a + dx, q = b + dy; if (!open(p, q) || (dx && dy && (!open(p, b) || !open(a, q)))) continue;
      const c = cost.get(k) + Math.hypot(dx, dy), z = K(p, q); if (c < (cost.get(z) ?? 1e9)) { cost.set(z, c); from.set(z, [a, b]); push([c + H(p, q), p, q]); }
    }
  }
  return null;
}

// ---------- урон ----------
function soak(d, [flat, pct]) { return (d > flat + 1 ? d - flat : 1 / (flat - d + 2)) * (1 - pct); }   // броня по формуле Factorio
function hitFoe(o, d, raw) {
  if (o.dead) return; const nest = o.k in NEST; o.hp -= raw ? d : soak(d, nest ? NEST[o.k].arm : FOES[o.k].arm); o.mad = 300;
  if (nest) for (const f of S.foes) if (f.m === 'i' && Math.hypot(f.x - o.x, f.y - o.y) < 25) f.mad = 300;
  if (o.hp > 0) return;
  o.dead = true; S.slain[o.k] = (S.slain[o.k] || 0) + 1; const [x, y] = mid(o); events.boom(x, y, nest ? 1.8 : FOES[o.k].r, 'goo'); events.bug('die', o);
  if (nest) { S.nests.splice(S.nests.indexOf(o), 1); nestTiles(o, false); if (o.k === 'hive') { evolve(.002); S.hives++; } } else S.kills++;
}
function hitEnt(e, d) {
  if (e.dead) return; if (e.pet) { if ((e.hp -= d) <= 0) e.dead = true; return; } e.hp = (e.hp ?? maxHp(e)) - d; events.hurt(e);
  if (e.hp > 0) return;
  detach(e); S.ents.splice(S.ents.indexOf(e), 1); e.dead = true; S.lostN = (S.lostN || 0) + 1; if (S.tech.construction && covered(...midE(e))) addGhost(pick(e, e.x, e.y)); events.boom(e.x + e.w / 2, e.y + e.h / 2, e.w * .6, 'fire'); events.lost(e);
}
function hitMe(d, acid, by) {
  if ((S.creative && !S.frail) || leaving() || hitDriver(d, acid)) return;
  const a = worn(), A = a && ARMOR[a]; S.hp -= absorb(mySuit(), A ? soak(d, acid && A[2] ? [0, A[2]] : A) : d); S.calm = 0; events.sfx('ouch');
  if (S.hp > 0) return; if (S.creative) { S.hp = HP; Object.assign(S.me, freeSpot(.5, .5)); for (const f of S.foes) { f.tg = null; f.mad = 0; } return events.died(by); }
  if (S.deaths !== undefined) S.deaths++; while (S.queue.length) cancelCraft(0);
  const inv = {}; for (const i in S.inv) if (S.inv[i] > 0) inv[i] = S.inv[i];
  if (S.mag) { inv[S.mag.i] = (inv[S.mag.i] || 0); S.mag = null; } S.shell = S.rkt = S.flame = null;
  S.corpses.push({x: S.me.x, y: S.me.y, inv}); S.inv = {pistol: 1, mag: 10}; S.hp = HP;
  Object.assign(S.me, freeSpot(.5, .5)); for (const f of S.foes) { f.tg = null; f.mad = 0; } events.died(by);
}
// Ближайшая цель из жуков и гнёзд
function nearestFoe(x, y, r) {
  let b = null, bd = r; for (const f of S.foes) { const d = Math.hypot(f.x - x, f.y - y) - FOES[f.k].r; if (d < bd) { bd = d; b = f; } }
  if (!b) for (const n of S.nests) { const [p, q] = mid(n), d = Math.hypot(p - x, q - y) - NEST[n.k].size / 2; if (d < bd) { bd = d; b = n; } }
  return b;
}
// Оружие: выбранное игроком, а если к нему нет патронов, то первое, к которому они есть
const loads = g => GUNS[g].set || (GUNS[g].shot ? SHELLS : AMMO), slotFor = g => GUNS[g].slot || (GUNS[g].shot ? 'shell' : 'mag');
// Выбранный игроком патрон, а без выбора первый по силе. Атомная бомба летит, только если её выбрали
const ammoFor = g => { const p = S.pick[g], s = S[slotFor(g)]; return p && S.inv[p] > 0 ? p : Object.keys(loads(g)).find(i => S.inv[i] > 0 && i !== 'nuke') || (s && s.n ? s.i : null); };
const guns = () => Object.keys(GUNS).filter(i => S.inv[i] > 0);
function gun() { const l = guns(), a = l.includes(S.gun) ? S.gun : l[0]; return a && !ammoFor(a) && l.find(ammoFor) || a; }
function nextGun() { const l = guns(); if (l.length) S.gun = l[(l.indexOf(gun()) + 1) % l.length]; return S.gun; }
function shoot(dt) {             // вызывается, пока нажата кнопка огня
  if (driven()) return carShoot(dt);
  S.gcd -= dt; const g = gun(); if (!g) return 'Нет оружия'; const G = GUNS[g], m = slotFor(g);
  const bomb = g === 'launcher' && ammoFor(g) === 'nuke', t = bomb ? nukeTarget() : nearestFoe(S.me.x, S.me.y, G.range); if (!t) return bomb ? 'Бомбе нужно гнездо в 36–54 клетках от вас' : 'Рядом нет врагов';
  const [x, y] = mid(t), l = Math.hypot(x - S.me.x, y - S.me.y) || 1; S.me.fx = (x - S.me.x) / l; S.me.fy = (y - S.me.y) / l;
  if (S.gcd > 0) return null;
  if (!S[m] || !S[m].n) { const i = ammoFor(g); if (!i || !(S.inv[i] > 0)) return G.set === ROCKETS && S.inv.nuke > 0 ? 'Остались только атомные бомбы: выберите их в инвентаре' : 'Кончились патроны'; S.inv[i]--; S[m] = {i, n: G.clip || MAGSIZE}; }
  S[m].n--; S.gcd = Math.max(S.gcd, -dt) + 1 / G.rate / (g === 'flamer' ? 1 : rateUp());
  if (G.set) fireSpecial(g, t, S[m].i); else if (G.shot) scatter(Math.atan2(y - S.me.y, x - S.me.x), G, SHELLS[S[m].i]); else { events.shot(S.me.x + S.me.fx * .5, S.me.y - .45, x, y, 'gun'); hitFoe(t, AMMO[S[m].i] * dmgUp()); } return null;
}
function scatter(a, G, [n, dmg]) {      // каждая дробина летит по своему лучу до первого врага
  const {x, y} = S.me, d = dmg * G.shot * dmgUp(); events.sfx('blast');
  for (let q = 0; q < n; q++) {
    const b = a + (q / (n - 1) - .5) * .5 + (Math.random() - .5) * .06, u = Math.cos(b), v = Math.sin(b); let best = null, bl = G.range + 1;
    for (const o of [...S.foes, ...S.nests]) { if (o.dead) continue; const [p, w] = mid(o), R = o.k in NEST ? NEST[o.k].size / 2 : FOES[o.k].r, f = (p - x) * u + (w - y) * v - R * .5; if (f > -1 && f < bl && Math.abs((p - x) * v - (w - y) * u) < R + .1) { bl = f; best = o; } }
    if (q % 2 === 0) events.shot(x + u * .5, y - .4 + v * .5, x + u * bl, y + v * bl, 'pellet'); if (best) hitFoe(best, d);
  }
}
function grenade() {
  const t = nearestFoe(S.me.x, S.me.y, 15); if (!(S.inv.grenade > 0)) return 'Нет гранат'; if (!t) return 'Рядом нет врагов';
  const [x, y] = mid(t); S.inv.grenade--; events.shot(S.me.x, S.me.y - .4, x, y, 'nade'); events.boom(x, y, 4, 'fire');
  for (const o of [...S.foes, ...S.nests]) { const [p, q] = mid(o); if (Math.hypot(p - x, q - y) < 6.5) hitFoe(o, 35 * boomUp(), true); } return null;
}
function tickTurret(e) {
  e.cd = (e.cd || 0) - DT; e.stat = '';
  if ((S.t + e.x) % 6 === 0 || (e.tg && e.tg.dead)) e.tg = nearestFoe(e.x + 1, e.y + 1, 18);
  if (!e.rounds) { if (!e.ammo || !e.ammo.n) { e.stat = 'power'; e.rk = null; return; } e.rk = e.ammo.i; e.rounds = MAGSIZE; if (!--e.ammo.n) e.ammo = null; }
  if (!e.tg || e.tg.dead) return;
  const [x, y] = mid(e.tg); e.aim = Math.atan2(y - e.y - 1, x - e.x - 1);
  if (e.cd <= 0) { e.cd = Math.max(e.cd, -DT) + .1 / rateUp(); e.rounds--; events.shot(e.x + 1 + Math.cos(e.aim) * .9, e.y + .8 + Math.sin(e.aim) * .9, x, y, 'gun'); hitFoe(e.tg, AMMO[e.rk] * sq(dmgUp())); }      // турелям наука прибавляет дважды, как в Factorio
}
function tickLaser(e) {      // 800 кДж на выстрел, без цели почти не ест
  if ((S.t + e.x) % 6 === 0 || (e.tg && e.tg.dead)) e.tg = nearestFoe(e.x + 1, e.y + 1, 24);
  const aim = e.tg && !e.tg.dead, v = e.net ? e.net.sat : 0; e.use = (aim ? 1200 : 24) * DT; e.on = v > 0; e.stat = v ? '' : 'power'; e.cd = Math.max(0, (e.cd || 0) - DT * v); if (!v || !aim) return;
  const [x, y] = mid(e.tg); e.aim = Math.atan2(y - e.y - 1, x - e.x - 1);
  if (e.cd <= 0) { e.cd = 1 / 1.5 / laserRate(); events.shot(e.x + 1 + Math.cos(e.aim) * 1.13, e.y + .2 + Math.sin(e.aim) * 1.13, x, y, 'laser'); hitFoe(e.tg, 20 * laserUp(), true); }
}

// ---------- жуки ----------
const distEnt = (f, e) => Math.hypot(Math.max(e.x - f.x, 0, f.x - e.x - e.w), Math.max(e.y - f.y, 0, f.y - e.y - e.h));
function think(f) {              // выбор цели, несколько раз в секунду
  const lure = S.pets.length ? lureFor(f) : null; if (lure) { f.tg = lure; return; }
  const {m, d: far} = nearMan(f.x, f.y), home = Math.hypot(m.x - f.hx, m.y - f.hy);
  if (far < (f.mad > 0 ? 40 : 14) && (f.m !== 'i' || home < 45)) { f.tg = m; return; }
  if (f.tg && isMan(f.tg) >= 0) f.tg = null;
  if (f.m !== 'a') return;
  if (f.tg && !f.tg.dead) return; f.tg = null;
  let b = null, bd = f.path && f.path.length > 1 ? 14 : 30;
  for (const e of S.ents) { if (e.type === 'rail' || e.type === 'landmine') continue; const mil = /^(turret|laser|flame_turret|arty)$/.test(e.type); if (!mil && f.path && f.path.length > 1) continue; const d = distEnt(f, e) - (mil ? 10 : POLLUTE[e.type] ? 5 : 0); if (d < bd) { bd = d; b = e; } }
  f.tg = b;
  if (!b && !(f.path && f.path.length)) f.idle = (f.idle || 0) + 1;      // цель пропала: ищем новую или уходим
  if (f.idle > 3) { f.idle = 0; let t = null, d0 = 200; for (const e of S.ents) if (POLLUTE[e.type]) { const d = distEnt(f, e); if (d < d0) { d0 = d; t = e; } } f.path = t && landPath(f.x, f.y, t.x, t.y); if (!f.path) f.dead = true; }
}
function tickFoe(f) {
  const F = FOES[f.k]; f.cd = (f.cd || 0) - DT; if (f.mad > 0) f.mad--;
  if ((S.t + Math.floor(f.hx + f.hp)) % 10 === 0) think(f);
  const t = f.tg, man = t ? isMan(t) : -1, me = man >= 0; let gx, gy;
  if (t && !t.dead) {
    const d = me ? Math.hypot(t.x - f.x, t.y - f.y) - .25 - asMate(man, meSize) : distEnt(f, t);
    if (d < (F.range || F.r + .45)) {
      f.go = false; const x = me ? t.x : t.x + t.w / 2, y = me ? t.y : t.y + t.h / 2; f.a = Math.atan2(y - f.y, x - f.x); f.jam = 0;
      if (f.cd <= 0) { f.cd = F.range ? 1.6 : .6; f.bite = 6; events.bug(F.range ? 'spit' : 'bite', f); if (F.range) events.shot(f.x, f.y, x, y, 'acid'); if (me) asMate(man, () => hitMe(F.dmg, !!F.range)); else hitEnt(t, F.dmg); }
      return;
    }
    gx = me ? t.x : Math.max(t.x, Math.min(f.x, t.x + t.w)); gy = me ? t.y : Math.max(t.y, Math.min(f.y, t.y + t.h));
  } else if (f.path && f.path.length) { [gx, gy] = f.path[0]; if (Math.hypot(gx - f.x, gy - f.y) < 1.5) { f.path = f.path.slice(1); return; } }
  else if (f.m === 'e') return foundNest(f);
  else if (f.m === 'i' && Math.hypot(f.hx - f.x, f.hy - f.y) > 7) { gx = f.hx; gy = f.hy; } else { f.go = false; return; }
  const a = Math.atan2(gy - f.y, gx - f.x), st = F.v * DT * (f.slow > 0 ? .25 : 1); f.go = true; f.side = f.side || (Math.random() < .5 ? 1 : -1);
  for (const o of [0, .6, 1.2, 1.7, -.6, -1.2, -1.7, 2.4]) {
    const b = a + o * f.side, x = f.x + Math.cos(b) * st, y = f.y + Math.sin(b) * st, p = Math.floor(x + Math.cos(b) * F.r), q = Math.floor(y + Math.sin(b) * F.r);
    const wall = tile(p, q), here = wall.water || wall.tree === CLIFF ? tile(Math.floor(f.x), Math.floor(f.y)) : null; if (here && !here.water && here.tree !== CLIFF) continue;
    const e = entAt(p, q); if (e && (!STEP_OVER.test(e.type) || (e.type === 'gate' && !e.open))) { if (!me || o === 0) { f.tg = e; f.go = false; return; } continue; }
    if (o < 0) f.side = -f.side;
    f.x = x; f.y = y; f.a = b; break;
  }
  if (S.t % 90 === 0) { if (f.lx !== undefined && Math.hypot(f.lx - f.x, f.ly - f.y) < 1) { if (++f.jam > 5) f.dead = true; } else f.jam = 0; f.lx = f.x; f.ly = f.y; }
}
function tickNests() {
  for (const n of S.nests) {
    const [x, y] = mid(n), {m: man, k: mk, d} = nearMan(x, y);
    if (n.hp < NEST[n.k].hp) n.hp = Math.min(NEST[n.k].hp, n.hp + 1.2 / 5);
    if (n.k !== 'hive') {
      n.cd = (n.cd || 0) - .2; if (n.cd > 0) continue; let t = d < NEST[n.k].range ? man : null;
      if (!t) for (const e of S.ents) if (e.type !== 'rail' && e.type !== 'landmine' && distEnt({x, y}, e) < NEST[n.k].range) { t = e; break; }
      if (t) { const p = t === man ? t.x : t.x + t.w / 2, q = t === man ? t.y : t.y + t.h / 2; n.a = Math.atan2(q - y, p - x); n.cd = 2; events.bug('spit', n); events.shot(x, y - .8, p, q, 'acid'); if (t === man) asMate(mk, () => hitMe(NEST[n.k].dmg, true)); else hitEnt(t, NEST[n.k].dmg); }
    } else if (d < 50) {
      n.cd = (n.cd ?? 1) - .2; if (n.cd > 0) continue; n.cd = 6 - 3.5 * S.evo;
      if (S.foes.length < 120 && S.foes.filter(f => f.m === 'i' && f.hx === x && f.hy === y).length < 5) spawn(pickFoe(), n, 'i');
    }
  }
}
function tickWar() {
  if (S.t % 30 === 0) { tickPollution(); scout(); }
  if (S.t % 32 === 0) spreadPollution();
  for (const e of S.ents) if (e.type === 'turret') tickTurret(e); else if (e.type === 'laser') tickLaser(e);
  eachMate(() => {
  S.calm += DT; if (S.calm > 10 && S.hp < HP) S.hp = Math.min(HP, S.hp + 9 * DT);
  for (let i = S.corpses.length - 1; i >= 0; i--) { const c = S.corpses[i]; if (Math.hypot(c.x - S.me.x, c.y - S.me.y) < 1.6) { let got = 0; for (const q of Object.keys(c.inv).sort((a, b) => !!ARMOR[b] - !!ARMOR[a])) { const n = Math.min(c.inv[q], bagRoom(q)); if (n > 0) { give(q, n); got = 1; if (!(c.inv[q] -= n)) delete c.inv[q]; } } if (!Object.keys(c.inv).length) S.corpses.splice(i, 1); if (got) events.found(); } }
  });
  if (!S.war) return;
  if (S.t % 30 === 0) expand();
  if (S.t % 32 === 0 && !sheltered()) feedNests();
  if (S.raid > 0 && !sheltered() && (S.raid -= DT) <= 0) launch();
  if (S.t % 6 === 0) tickNests();
  for (const f of S.foes) tickFoe(f);
  for (let i = 0; i < S.foes.length; i++) for (let j = 0; j < i; j++) {      // не слипаться
    const a = S.foes[i], b = S.foes[j], dx = a.x - b.x, dy = a.y - b.y, r = (FOES[a.k].r + FOES[b.k].r) * .9; if (Math.abs(dx) > r || Math.abs(dy) > r) continue;
    const d = Math.hypot(dx, dy); if (d < r && d > .001) { const p = (r - d) * .12 / d; a.x += dx * p; a.y += dy * p; b.x -= dx * p; b.y -= dy * p; }
  }
  S.foes = S.foes.filter(f => !f.dead && !(f.m === 'i' && nearMan(f.x, f.y).d > 90));
}
function setWar(on) { S.war = on; if (!on) { S.foes = []; S.wait = []; S.raid = 0; } }
