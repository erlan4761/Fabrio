'use strict';
// Мир и симуляция. Здесь нет ни рисования, ни интерфейса.
const CH = 32;
let S;              // состояние игры
let grid, chunks, cells, dirty, nets, steamNets, laneOrder = [], workers = [], gone = false;      // gone — после последней перестройки что-то снесли; workers — постройки, которым есть что делать каждый такт
const events = {chunk() {}, toast() {}, gain() {}, tech() {}, sfx() {}, bug() {}, coupled() {}, spared() {}};

// ---------- игроки ----------
// В одиночной игре mates пуст и всё ниже ничего не делает. Вдвоём (js/duo.js) у каждого игрока свой карман:
// его вещи, здоровье и место. В S всегда лежит карман игрока who, поэтому остальной код про второго не знает.
let mates = null, who = 0, own = null, myK = 0, inSim = false;      // own: где мой персонаж на экране, он идёт впереди общего мира на время связи
const MINE = ['me', 'inv', 'queue', 'hp', 'calm', 'mag', 'shell', 'rkt', 'flame', 'gun', 'pick', 'cap', 'wear', 'suits', 'drive', 'ride', 'wants', 'tops', 'pins', 'mode', 'gcd', 'past'];
function seat(k) {
  if (!mates || k === who) return; const a = mates[who], b = mates[k];
  for (const f of MINE) if (f !== 'me' || !own || S.me !== own) a[f] = S[f]; for (const f of MINE) S[f] = b[f];
  who = k; if (own && !inSim && k === myK) S.me = own;
}
function asMate(k, f) { if (!mates || k === who) return f(); const was = who; seat(k); try { return f(); } finally { seat(was); } }
function eachMate(f) { if (!mates) return f(0); for (let k = 0; k < mates.length; k++) if (mates[k].on) asMate(k, () => f(k)); }
const meOf = k => !mates || k === who || !mates[k] ? S.me : mates[k].me, isMan = t => mates ? mates.findIndex((m, k) => meOf(k) === t) : t === S.me ? 0 : -1;
function nearMan(x, y) { let m = S.me, k = who, d = 1e9; if (!mates) return {m, k, d: Math.hypot(m.x - x, m.y - y)}; for (let i = 0; i < mates.length; i++) if (mates[i].on) { const o = meOf(i), l = Math.hypot(o.x - x, o.y - y); if (l < d) { d = l; m = o; k = i; } } return {m, k, d}; }
const driverOf = c => mates ? mates.findIndex((m, k) => (k === who ? S.drive : m.drive) === c.id) : S.drive === c.id ? 0 : -1;
const sq = v => v * v;      // вместо ** 2: разные браузеры округляют степень по-разному

const K = (x, y) => (x + 1e6) * 4194304 + (y + 1e6);
const mod = (a, n) => ((a % n) + n) % n;
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + S.seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- карта ----------
// Стартовая поляна: все руды и озеро рядом, раскладка зеркалится от зерна
function startPatches() {
  const m = hash(1, 1, 5) < .5 ? -1 : 1, q = hash(2, 2, 5) < .5 ? -1 : 1;
  return [[1, -9, -7, 6.5], [2, 9, -8, 6], [3, -7, 8, 5.5], [4, 9, 7, 4.5]].map(([t, x, y, r]) => ({t, x: x * m, y: y * q, r, rich: 700 * gen('or')}))
    .concat({t: 0, x: 1 * m, y: 21 * q, r: 7});
}
let start;
// Настройки мира: S.map хранит только отличия от обычных, поэтому старые сохранения остаются какими были
const gen = k => S.map?.[k] ?? 1, oreSpan = () => Math.sqrt(gen('os'));      // размер месторождения считается по площади
let CELL = 48;
function patch(cx, cy) {
  const k = K(cx, cy); let p = cells.get(k);
  if (p === undefined) {
    const x = (cx + .2 + .6 * hash(cx, cy, 11)) * CELL, y = (cy + .2 + .6 * hash(cx, cy, 12)) * CELL, dist = Math.hypot(x, y);
    const h = hash(cx, cy, 14);
    p = hash(cx, cy, 13) < .62 && dist > 42 * Math.max(1, oreSpan())
      ? {t: h < .35 ? 1 : h < .63 ? 2 : h < .84 ? 3 : 4, x, y, r: (5 + 5 * hash(cx, cy, 15) + Math.min(5, dist / 120)) * oreSpan(), rich: (600 + dist * 6) * gen('or')} : null;
    cells.set(k, p);
  }
  return p;
}
const SHORE = {0: 9, .5: .76, 1: .7, 2: .6};
// > 0 — вода. Непрерывное поле, по нему же рисуется берег
function waterField(x, y) {
  const d = Math.hypot(x, y), L = start[4];
  const wob = (noise(x / 5, y / 5, 21) - .5) * 4;
  const lake = (L.r + wob - Math.hypot(x - L.x, (y - L.y) * 1.25)) / 8;
  const f = noise(x / 38, y / 38, 22) * .7 + noise(x / 13, y / 13, 23) * .3;
  return Math.max(lake, (f - SHORE[gen('wat')]) * 6 - Math.max(0, (55 - d) / 8));
}
// Обрывы идут вдоль перепада высоты, с проходами. Есть только на картах, созданных с ними (S.cliffs), и не ближе 45 клеток к старту
const CLIFF = 6, highAt = (x, y) => noise(x / 52, y / 52, 77) * .8 + noise(x / 17, y / 17, 78) * .2 > .55;
const cliffy = (x, y) => Math.hypot(x, y) > 45 && noise(x / 13, y / 13, 79) > .56 - .13 * gen('cliff');
const cliffAt = (x, y) => { const h = highAt(x, y); return (h !== highAt(x + 1, y) || h !== highAt(x, y + 1)) && cliffy(x, y); };
function chunkAt(cx, cy) {
  const k = K(cx, cy); let c = chunks.get(k);
  if (c) return c;
  c = {cx, cy, water: new Uint8Array(CH * CH), ore: new Uint8Array(CH * CH), amt: new Int32Array(CH * CH), tree: new Uint8Array(CH * CH)};
  const near = [...start.slice(0, 4)], a = Math.floor(cx * CH / CELL), b = Math.floor(cy * CH / CELL);
  const far = CELL < 48 ? 2 : 1; for (let i = -far; i < 2 + far; i++) for (let j = -far; j < 2 + far; j++) { const p = patch(a + i, b + j); if (p) near.push(p); }
  near.push(...uraniumAround(cx * CH, cy * CH));
  let high = null; if (S.cliffs && gen('cliff')) { high = new Uint8Array((CH + 1) * (CH + 1)); for (let j = 0; j <= CH; j++) for (let i = 0; i <= CH; i++) high[j * (CH + 1) + i] = highAt(cx * CH + i, cy * CH + j) ? 1 : 0; }
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const x = cx * CH + i, y = cy * CH + j, n = j * CH + i;
    if (waterField(x + .5, y + .5) > 0 && !S.fill.has(K(x, y))) { c.water[n] = 1; continue; }
    const wob = (noise(x / 4, y / 4, 31) - .5) * 5;
    for (const p of near) {
      const d = Math.hypot(x - p.x, y - p.y) + wob;
      if (d < p.r) { c.ore[n] = p.t; c.amt[n] = Math.ceil(p.rich * (.25 + .9 * (1 - Math.max(0, d) / p.r))); break; }
    }
    if (!c.ore[n]) {
      const f = noise(x / 14, y / 14, 41), d = Math.hypot(x, y), q = high && j * (CH + 1) + i;
      if (high && (high[q] !== high[q + 1] || high[q] !== high[q + CH + 1]) && cliffy(x, y)) c.tree[n] = CLIFF;
      else if (d > 4 && hash(x, y, 42) < (f > .62 + .08 * (1 - gen('tree')) && d > 14 ? .34 : .012 * gen('tree'))) c.tree[n] = 1 + Math.floor(hash(x, y, 43) * 3);
      else if (S.rocks && d > 9 && hash(x, y, 47) < (noise(x / 24, y / 24, 48) > .6 ? .009 : .0008)) c.tree[n] = hash(x, y, 49) < .3 ? 5 : 4;
    }
    const m = S.mined.get(K(x, y));
    if (m !== undefined) { if (c.tree[n]) c.tree[n] = 0; else { c.amt[n] = m; if (!m) c.ore[n] = 0; } }
  }
  c.wells = wellsIn(cx, cy); for (const w of c.wells) for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) c.tree[(mod(w.y, CH) + q) * CH + mod(w.x, CH) + p] = 0;
  chunks.set(k, c);
  return c;
}
function tile(x, y) {
  const c = chunkAt(Math.floor(x / CH), Math.floor(y / CH)), n = mod(y, CH) * CH + mod(x, CH);
  return {c, n, water: c.water[n], ore: c.ore[n], amt: c.amt[n], tree: c.tree[n]};
}
function mineTile(x, y) {     // снять единицу руды
  const t = tile(x, y); if (!t.ore) return null;
  const left = --t.c.amt[t.n]; S.mined.set(K(x, y), left);
  if (left <= 0) { t.c.ore[t.n] = 0; events.chunk(t.c); }
  return ORES[t.ore];
}
// Деревья, камни и обрывы лежат в одном слое карты: 1-3 дерево, 4 камень, 5 большой камень с углём, 6 обрыв
const isTree = k => k > 0 && k < 4, isRock = k => k === 4 || k === 5, wildOf = k => k === CLIFF ? 'cliff' : isRock(k) ? 'rock' : 'tree';
const NOCLIFF = 'Здесь обрыв. Его убирает взрывчатка для обрывов', BLOW = 2.2;
// Взорвать обрыв: пропадает всё, что рядом. Заряд снимает тот, кто взрывает
function blowCliff(x, y) {
  let n = 0; const r = Math.ceil(BLOW); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j) <= BLOW && tile(x + i, y + j).tree === CLIFF) { cut(x + i, y + j); n++; }
  if (n) events.boom(x + .5, y + .5, BLOW, 'fire'); return n;
}
function cut(x, y) {      // убрать дерево или камень с карты и вернуть, что с него досталось
  const t = tile(x, y), k = t.tree; if (!k) return null; const some = (a, b, s) => a + Math.floor(hash(x, y, s) * (b - a + 1));
  t.c.tree[t.n] = 0; t.c.nt = undefined; t.c.map = null; S.mined.set(K(x, y), 0); if (S.fell) S.fell.delete(K(x, y));
  return k === CLIFF ? {} : k === 5 ? {stone: some(24, 50, 51), coal: some(24, 50, 52)} : k === 4 ? {stone: some(19, 25, 51)} : {wood: 4};
}
function chop(x, y) { const l = cut(x, y); for (const i in l) give(i, l[i]); return l; }

// ---------- инвентарь игрока и ручной крафт ----------
function give(i, n) { if (n) { S.inv[i] = (S.inv[i] || 0) + n; events.gain(i, n); } }
function made(i, n, auto) { plus(nowStat.m, i, n); S.made[i] = (S.made[i] || 0) + n; if (auto) S.auto[i] = (S.auto[i] || 0) + n; }
const unlocked = i => ITEMS[i]?.dev ? !!S.creative : !LOCK[i] || !!S.tech[LOCK[i]];
// Просчитать крафт вместе с промежуточными деталями
function planCraft(item, runs) {
  const v = {...S.inv}, mk = {}; let time = 0;
  const run = (it, r, depth) => {
    if (depth > 8) return false;
    const R = RECIPES[it]; if (R.by || !unlocked(it)) return false;
    for (const q in R.in) {
      const need = R.in[q] * r, lack = need - (v[q] || 0);
      if (lack > 0) { if (!RECIPES[q] || !run(q, Math.ceil(lack / RECIPES[q].n), depth + 1)) return false; }
      v[q] -= need;
    }
    v[it] = (v[it] || 0) + R.n * r; mk[it] = (mk[it] || 0) + R.n * r; time += R.t * r;
    return true;
  };
  if (!run(item, runs, 0)) return null;
  const take = {}, get = {};
  for (const i in v) { const d = v[i] - (S.inv[i] || 0); if (d < 0) take[i] = -d; else if (d > 0) get[i] = d; }
  return {item, time, left: time, take, get, mk};
}
function craft(item, runs) {
  const p = planCraft(item, runs); if (!p) return false;
  for (const i in p.take) S.inv[i] -= p.take[i];
  S.queue.push(p); return true;
}
function cancelCraft(k) { const p = S.queue.splice(k, 1)[0]; if (p) for (const i in p.take) S.inv[i] = (S.inv[i] || 0) + p.take[i]; }

// ---------- постройки ----------
const dims = (type, d) => { const b = BUILD[type]; return d & 1 ? [b.h, b.w] : [b.w, b.h]; };
function rot(type, lx, ly, d) {
  const {w, h} = BUILD[type];
  return d === 0 ? [lx, ly] : d === 1 ? [h - 1 - ly, lx] : d === 2 ? [w - 1 - lx, h - 1 - ly] : [ly, w - 1 - lx];
}
// Обломки модуля у места падения: 5 на 3 клетки
const WRECK = {x: -3, y: -4, w: 5, h: 3};
const inWreck = (x, y) => S.wreck && x >= WRECK.x && x < WRECK.x + WRECK.w && y >= WRECK.y && y < WRECK.y + WRECK.h;
// Разобрать обломки: из них выходит немного материалов
const SCRAP = {iron_plate: 30, copper_plate: 15, gear: 8, cable: 10};
function breakWreck() { if (!S.wreck) return; S.wreck = false; for (const i in SCRAP) give(i, SCRAP[i]); }
// Предметы на земле: по одному на клетку, их роняют буры
function pickUp(x, y) { const k = K(x, y), i = S.ground.get(k); if (!i) return null; S.ground.delete(k); give(i, 1); return i; }
const entAt = (x, y) => grid.get(K(x, y));
// Поставить поверх: другой уровень той же постройки на том же месте, а мелочь в одну клетку можно и просто повернуть
const swaps = (e, type, x, y) => e.x === x && e.y === y && (e.type === type ? e.w * e.h === 1 : KD(e.type) === KD(type) || (/inserter/.test(e.type) && /inserter/.test(type)));
const isLane = e => !!(e.l || e.sub), segsOf = e => e.l ? [e] : e.sub || [];
// Часть ленты на клетке: у разделителя их две
function segTile(e, x, y) { if (!e.sub) return e; const [a, b] = rot(e.type, 0, 0, e.d); return e.sub[e.x + a === x && e.y + b === y ? 0 : 1]; }
// Возвращает null, если ставить можно, иначе причину
function cantPlace(type, x, y, d, self, over) {      // over: поверх обрыва, для призраков
  if (isFloor(type)) return floorWhy(type, x, y);
  const [w, h] = dims(type, d); let ore = false;
  const back = type === 'pump' ? rot(type, 0, 1, d) : null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const e = entAt(x + i, y + j), t = tile(x + i, y + j);
    if (e && e !== self && !swaps(e, type, x, y)) return 'Место занято';
    if (inWreck(x + i, y + j)) return 'Здесь лежат обломки модуля';
    if (nestGrid.has(K(x + i, y + j))) return 'Здесь гнездо жуков';
    if (back) { const wet = i === back[0] && j === back[1]; if (!!t.water !== wet) return 'Насос ставят на берег: одна клетка на воде, другая на суше'; }
    else if (t.water) return 'На воде строить нельзя';
    if (t.tree === CLIFF && !over) return NOCLIFF;
    if (t.ore && (t.ore !== URAN || type !== 'burner_drill')) ore = true;
  }
  if (type === 'pumpjack' && !wellAt(x + 1, y + 1)) return 'Вышку ставят на нефтяную скважину';
  if ((type === 'rail' || type === 'station') && (x & 1 || y & 1)) return 'Рельсы ложатся через клетку';
  if (/signal/.test(type) && ![0, 1, 2, 3].some(q => railAt(x + DX[q], y + DY[q]))) return 'Светофор ставят вплотную к рельсам';
  const a = BUILD[type].area;
  if (a === 0 && !ore) return 'Под буром нет руды';
  if (a && !ore) { for (let j = -a; j < h + a; j++) for (let i = -a; i < w + a; i++) if (tile(x + i, y + j).ore) return null; return 'Под буром нет руды'; }
  return null;
}
function newEnt(type, x, y, d) {
  const e = {type, x, y, d}, b = BUILD[type];
  if (b.burner) { e.fuel = null; e.burn = 0; }
  if (KD(type) === 'belt' || KD(type) === 'under') e.l = [[], []];
  if (KD(type) === 'under') e.io = 'in';
  if (KD(type) === 'splitter') { e.sub = [{l: [[], []]}, {l: [[], []]}]; e.alt = [0, 0]; }
  if (type === 'lab') { e.inp = {}; e.cur = null; e.prog = 0; }
  if (/inserter/.test(type)) { e.hold = null; e.a = 0; }
  if (type === 'rail') e.con = 0;
  if (type === 'roboport') e.bag = {};
  if (/^(requester|buffer)$/.test(type)) e.req = {};
  if (type === 'reactor') { e.cell = null; e.out = null; e.burn = 0; }
  if (type === 'accumulator') e.charge = 0;
  if (type === 'pumpjack') e.prog = 0;
  if (/drill/.test(type)) { e.out = null; e.prog = 0; }
  if (KD(type) === 'furnace') { e.in = null; e.out = null; e.cur = null; e.prog = 0; }
  if (isAsm(type)) { e.rec = type === 'refinery' ? 'basic_oil' : type === 'silo' ? 'rocket_part' : null; e.inp = {}; e.out = null; e.cur = false; e.prog = 0; }
  if (KD(type) === 'chest') e.inv = {};
  return e;
}
function attach(e) {
  [e.w, e.h] = dims(e.type, e.d);
  for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) { grid.set(K(e.x + i, e.y + j), e); if (S.ground && S.ground.size) pickUp(e.x + i, e.y + j); }
  dirty = true;
}
function detach(e) { for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) grid.delete(K(e.x + i, e.y + j)); dirty = gone = true; }
function place(type, x, y, d) {
  const why = cantPlace(type, x, y, d); if (why) return why;
  const old = entAt(x, y);
  if (old && old.type === type) { if (old.d !== d && KD(type) !== 'under') { old.d = d; dirty = true; } return null; }
  if (dirty && (gone || old || /under/.test(type))) rebuild();      // пары туннелей, замена и провода снесённого должны видеть свежие сети; остальному хватит одной перестройки на такт
  if (!(S.inv[type] > 0)) return 'Закончилось: ' + ITEMS[type].n.toLowerCase();
  const pair = old ? null : findPair(type, x, y, d);
  if (pair && pair.d !== undefined) d = pair.d;
  let e = newEnt(type, x, y, d);
  if (pair && pair.io) e.io = pair.io;
  if (old && KD(old.type) === KD(type)) {      // новый уровень забирает всё содержимое и настройки
    detach(old); S.ents.splice(S.ents.indexOf(old), 1); old.dead = true; give(old.type, 1);
    for (const k of [...KEEP, 'l', 'sub']) if (k !== 'type' && k !== 'd' && k !== 'hp' && old[k] !== undefined) e[k] = old[k];
    if (e.sub) for (const s of e.sub) s.outs = null;
    if (KD(type) === 'under') e.d = old.d;
    while (e.mods && e.mods.length > modSlots(e)) dropMod(e, e.mods.length - 1);
  } else if (old) removeEnt(old);
  attach(e);
  for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) chop(x + i, y + j);
  S.inv[type]--; S.ents.push(e);
  if (S.me) eachMate(() => { if (stuck(S.me.x, S.me.y)) Object.assign(S.me, freeSpot(S.me.x, S.me.y)); });
  return null;
}
function contents(e) {
  const r = {}, add = (i, n) => { if (i && n) r[i] = (r[i] || 0) + n; };
  for (const s of [e.fuel, e.in, e.out, e.out2, e.ammo, e.cell]) if (s) add(s.i, s.n);
  if (e.cur && KD(e.type) === 'furnace') add(e.cur, SMELT[e.cur].need);
  if (e.cur && isAsm(e.type)) for (const i in RECIPES[e.rec].in) add(i, RECIPES[e.rec].in[i]);
  for (const s of [e.inp, e.inv, e.bag]) if (s) for (const i in s) add(i, s[i]);
  if (e.hold) add(e.hold, e.many || 1); if (e.sat) add('satellite', 1);
  for (const i of e.mods || []) add(i, 1);
  if (e.parts) for (const i in RECIPES.rocket_part.in) add(i, RECIPES.rocket_part.in[i] * e.parts);      // разобрать ракету обратно
  for (const s of segsOf(e)) for (const l of s.l) for (const o of l) add(o.i, 1);
  return r;
}
// Второй конец подземной ленты или трубы встаёт сам нужной стороной
function findPair(type, x, y, d) {
  const {span} = BUILD[type];
  if (KD(type) === 'under') for (let k = 1; k <= span; k++) { const e = entAt(x - DX[d] * k, y - DY[d] * k); if (e && e.type === type && e.d === d) return e.io === 'in' && !e.pair ? {e, io: 'out'} : null; }
  if (type === 'pipe_under') for (let q = 0; q < 4; q++) for (let k = 1; k <= span; k++) { const e = entAt(x + DX[q] * k, y + DY[q] * k); if (e && e.type === type) { if (e.d === q && !e.pair) return {e, d: (q + 2) % 4}; break; } }
  return null;
}
function takeDown(e) { detach(e); S.ents.splice(S.ents.indexOf(e), 1); e.dead = true; const c = contents(e); c[e.type] = (c[e.type] || 0) + 1; return c; }
function removeEnt(e) { const c = takeDown(e); for (const i in c) give(i, c[i]); }
function rotateEnt(e) {
  if (!BUILD[e.type].dir) return null; if (e.type === 'station') return turnStation(e);
  const n = e.w === e.h ? 1 : 2;
  if (KD(e.type) === 'under') {      // пара разворачивается целиком, одиночный конец поворачивается
    const a = [e, e.pair].filter(Boolean);
    for (const u of a) { u.d = (u.d + (e.pair ? 2 : 1)) % 4; if (e.pair) { u.io = u.io === 'in' ? 'out' : 'in'; for (const l of u.l) { for (const o of l) give(o.i, 1); l.length = 0; } } }
    dirty = true; return null;
  }
  let d = (e.d + 1) % 4;
  if (n === 2) { detach(e); let why = cantPlace(e.type, e.x, e.y, d); if (why) { d = (e.d + 2) % 4; why = cantPlace(e.type, e.x, e.y, d); } if (!why) e.d = d; attach(e); return why && 'Не хватает места, чтобы повернуть'; }
  e.d = d; dirty = true; return null;
}

// ---------- персонаж ----------
// Через мелочь (ленты, трубы, столбы, манипуляторы) можно перешагнуть, крупное обходим
let REACH = 10;                   // в творческом режиме руки достают куда угодно
const WALK = 6.5, DIG = 3, STEP_OVER = /belt|under|splitter|pipe|^pole|^medium|inserter|lamp|rail|gate|signal|landmine/, R = .24;
function solid(x, y) {
  const a = Math.floor(x), b = Math.floor(y), t = tile(a, b), e = entAt(a, b);
  return !!t.water || inWreck(a, b) || nestGrid.has(K(a, b)) || (e && !STEP_OVER.test(e.type)) || t.tree === CLIFF || (t.tree > 0 && Math.hypot(x - a - .5, y - b - .5) < .38);
}
const stuck = (x, y) => solid(x - R, y - R) || solid(x + R, y - R) || solid(x - R, y + R) || solid(x + R, y + R) || solid(x, y);
function freeSpot(x, y) {
  for (let r = 0; r < 60; r += .5) for (let a = 0; a < 16; a++) { const p = x + Math.cos(a * Math.PI / 8) * r, q = y + Math.sin(a * Math.PI / 8) * r; if (!stuck(p, q)) return {x: p, y: q}; }
  return {x, y};
}
// vx, vy от -1 до 1. Без движения лента везёт персонажа, как в большой игре
function walk(dt, vx, vy) {
  const m = S.me, len = Math.hypot(vx, vy); m.go = len > .08;
  if (m.go) { m.fx = vx / len; m.fy = vy / len; m.step = (m.step || 0) + dt * 11 * Math.min(1, len); if (len > 1) { vx /= len; vy /= len; } const pace = WALK * paceAt(m.x, m.y) * paceUp(mySuit()); vx *= pace; vy *= pace; } else vx = vy = 0;
  const b = entAt(Math.floor(m.x), Math.floor(m.y)); if (b && KD(b.type) === 'belt' && !(mySuit() || {}).firm) { const v = BUILD[b.type].v; vx += DX[b.d] * v; vy += DY[b.d] * v; }
  for (let n = Math.ceil(dt * 60), i = 0; i < n; i++) {
    const sx = vx * dt / n, sy = vy * dt / n, free = stuck(m.x, m.y);
    if (free || !stuck(m.x + sx, m.y)) m.x += sx; if (free || !stuck(m.x, m.y + sy)) m.y += sy;
  }
  if (S.ground.size) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = Math.floor(m.x) + i, y = Math.floor(m.y) + j; if (distTile(x, y) < 1.2) pickUp(x, y); }      // подобрать под ногами
}
const distTile = (x, y) => Math.hypot(x + .5 - S.me.x, y + .5 - S.me.y);
const distRect = (x, y, w, h) => Math.hypot(Math.max(x - S.me.x, 0, S.me.x - x - w), Math.max(y - S.me.y, 0, S.me.y - y - h));
// Путь по клеткам до места, где near(x, y) выполнится
function findPath(near) {
  const sx = Math.floor(S.me.x), sy = Math.floor(S.me.y), from = new Map([[K(sx, sy), null]]), q = [[sx, sy]];
  const open = (x, y) => !stuck(x + .5, y + .5);
  for (let i = 0; i < q.length && i < 7000; i++) {
    const c = q[i]; if (near(c[0] + .5, c[1] + .5)) { const r = []; for (let p = c; p; p = from.get(K(p[0], p[1]))) r.unshift([p[0] + .5, p[1] + .5]); return r.length > 1 ? r.slice(1) : r; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = c[0] + dx, y = c[1] + dy, k = K(x, y);
      if (from.has(k) || !open(x, y) || (dx && dy && (!open(x, c[1]) || !open(c[0], y)))) continue;
      from.set(k, c); q.push([x, y]);
    }
  }
  return null;
}

// ---------- вместимость ----------
const FUEL = i => ITEMS[i].fuel;
const slotRoom = (s, i, max) => !s || s.n === 0 ? max : s.i === i ? Math.max(0, max - s.n) : 0;
function room(e, i, hand) {      // сколько предмета i примет постройка; hand — руками или прямо из бура, до полной стопки
  const b = BUILD[e.type]; if (e.type === 'inf_chest') return LOTS; if (e.type === 'arty_wagon' && i !== 'arty_shell') return 0;
  if (KD(e.type) === 'chest') {
    let used = 0; for (const q in e.inv) used += Math.ceil(e.inv[q] / ITEMS[q].stack);
    const st = ITEMS[i].stack, n = e.inv[i] || 0;
    return Math.max(0, (hand ? b.slots : Math.min(b.slots, e.lim ?? b.slots)) - used) * st + (Math.ceil(n / st) * st - n);      // ограничение не касается рук
  }
  let r = 0;
  if (b.burner && FUEL(i)) r = slotRoom(e.fuel, i, hand ? 50 : 5);
  if (KD(e.type) === 'furnace' && SMELT[i] && (!SMELT[i].tech || S.tech[SMELT[i].tech])) r = slotRoom(e.in, i, hand ? 50 : Math.max(6, SMELT[i].need * 2));
  if (e.type === 'turret' && AMMO[i]) r = slotRoom(e.ammo, i, hand ? 100 : 10);
  if (e.type === 'arty' && i === 'arty_shell') r = slotRoom(e.ammo, i, hand ? 100 : 5);
  if (e.type === 'roboport') r = BOTS.includes(i) ? Math.max(0, (hand ? 350 : 50) - (e.bag[i] || 0)) : i === 'repair' ? Math.max(0, (hand ? 200 : 20) - (e.bag.repair || 0)) : 0;
  if (e.type === 'lab' && PACKS.includes(i)) r = Math.max(0, (hand ? 200 : 4) - (e.inp[i] || 0));
  if (isAsm(e.type) && e.rec && RECIPES[e.rec].in[i]) r = Math.max(0, RECIPES[e.rec].in[i] * (hand ? 20 : RECIPES[e.rec].in[i] >= 40 ? 2 : 3) - (e.inp[i] || 0));
  if (e.type === 'silo' && i === 'satellite') r = e.sat ? 0 : 1;
  if (e.type === 'reactor' && i === 'fuel_cell') r = slotRoom(e.cell, i, hand ? 50 : 5);
  return r;
}
function put(e, i, n) {
  if (KD(e.type) === 'chest') e.inv[i] = (e.inv[i] || 0) + n;
  else if (e.bag) e.bag[i] = (e.bag[i] || 0) + n;
  else if (e.type === 'silo' && i === 'satellite') e.sat = 1;
  else if (e.inp) e.inp[i] = (e.inp[i] || 0) + n;
  else { const s = e.type === 'turret' || e.type === 'arty' ? 'ammo' : e.type === 'reactor' ? 'cell' : BUILD[e.type].burner && FUEL(i) ? 'fuel' : 'in'; if (e[s] && e[s].n) e[s].n += n; else e[s] = {i, n}; }
}
function takeOne(e, ok, x, y) {
  if (isLane(e)) {
    for (const l of segTile(e, x, y).l) for (let k = 0; k < l.length; k++) if (l[k].p > .15 && l[k].p < 1.01 && ok(l[k].i)) return l.splice(k, 1)[0].i;
    return null;
  }
  if (KD(e.type) === 'chest') { for (const i in e.inv) if (e.inv[i] > 0 && ok(i)) { if (!--e.inv[i]) delete e.inv[i]; return i; } return null; }
  for (const k of ['out', 'out2']) if (e[k] && e[k].n && ok(e[k].i)) { const i = e[k].i; if (!--e[k].n) e[k] = null; return i; }
  return null;
}
function addOut2(e, i, n) { if (e.out2) e.out2.n += n; else e.out2 = {i, n}; }
function addOut(e, i, n) { if (e.out) e.out.n += n; else e.out = {i, n}; }

// ---------- конвейеры ----------
function beltPut(b, lane, p, i, t) {    // t — такт, в котором предмет уже ехал
  const l = b.l[lane]; let k = 0;
  while (k < l.length && l[k].p >= p) k++;
  if (k > 0 && l[k - 1].p - p < .249) return false;
  if (k < l.length && p - l[k].p < .249) return false;
  l.splice(k, 0, t ? {i, p, t} : {i, p}); return true;
}
function laneFor(b, d, far) {    // полоса при укладке в направлении d
  const left = (b.d + 3) % 4, right = (b.d + 1) % 4;
  if (d === left) return far ? 0 : 1; if (d === right) return far ? 1 : 0; return 1;
}
// b.outs — куда уходят предметы: {to, side}; side < 0 значит прямо, иначе полоса, на которую попадаем сбоку
// У разделителя own: po — главный выход, pi — главный вход, flt — предмет, который идёт только на главный выход
function tickSeg(b, v, alt, own) {
  if (!b.l[0].length && !b.l[1].length) return;
  const outs = b.outs || [], len = b.len || 1, sp = own && own.sub ? own : null, first = sp && sp.pi !== undefined && b !== sp.sub[sp.pi] ? sp.sub[sp.pi] : null;
  for (let s = 0; s < 2; s++) {
    const l = b.l[s], wait = first && first.l[s].length && first.l[s][0].p > .6;
    for (let k = 0; k < l.length; k++) {
      const o = l[k]; if (o.t === S.t) continue;
      let max = len - .125;
      if (k) max = l[k - 1].p - .25;
      else if (outs.length) { max = 0; for (const q of outs) { const t = q.to.l[s]; max = Math.max(max, q.side < 0 && t.length ? t[t.length - 1].p + len - .25 : 99); } }
      const p = Math.max(o.p, Math.min(o.p + v, max));
      if (p >= len && !k && outs.length) {
        const f = sp && sp.po !== undefined ? Math.max(0, outs.findIndex(q => q.sub === sp.po)) : alt && outs.length > 1 ? alt[s] : 0; let done = false;
        for (let i = 0; i < outs.length && !done; i++) {
          const j = (f + i) % outs.length, q = outs[j];
          if (wait || (sp && sp.flt && (o.i === sp.flt) !== (q.sub === (sp.po || 0)))) continue;
          if (q.side < 0 ? beltPut(q.to, s, p - len, o.i, S.t) : beltPut(q.to, q.side, .5, o.i, S.t)) { done = true; if (alt) alt[s] = (j + 1) % outs.length; }
        }
        if (done) { l.shift(); k--; continue; }
        o.p = Math.max(o.p, len - .02);
      } else o.p = p;
    }
  }
}

// ---------- сети: конвейеры, трубы, провода ----------
// Сколько клеток не хватает проводу от столба e до столба type в точке (x, y). Ноль и меньше значит, что дотянется
const poleGap = (type, e, x, y) => { const h = BUILD[type].w / 2; return Math.hypot(x + h - e.x - e.w / 2, y + h - e.y - e.h / 2) - Math.min(BUILD[type].reach, BUILD[e.type].reach); };
// Самое дальнее место для следующего столба по дороге к (x, y). ok отсеивает места, до которых не достать
function nextPole(type, e, x, y, ok) {
  const h = BUILD[type].w / 2, r = Math.min(BUILD[type].reach, BUILD[e.type].reach), ax = e.x + e.w / 2, ay = e.y + e.h / 2; let dx = x + h - ax, dy = y + h - ay; if (Math.abs(dy) < Math.abs(dx) * .15) dy = 0; else if (Math.abs(dx) < Math.abs(dy) * .15) dx = 0;      // почти прямая линия становится прямой
  const l = Math.hypot(dx, dy) || 1, gx = ax + dx / l * r - h, gy = ay + dy / l * r - h, all = []; dx /= l; dy /= l;
  for (let q = Math.floor(gy) - 4; q <= gy + 5; q++) for (let p = Math.floor(gx) - 4; p <= gx + 5; p++) { const along = (p + h - ax) * dx + (q + h - ay) * dy; if (along > r * .3 && poleGap(type, e, p, q) <= 0) all.push([along - Math.abs((p + h - ax) * dy - (q + h - ay) * dx) * 1.5, p, q]); }
  all.sort((a, b) => b[0] - a[0]); for (const [, p, q] of all) if (!entAt(p, q) && !cantPlace(type, p, q, 0) && ok(p, q)) return [p, q]; return null;
}
const coverOf = (t, x, y) => { const {w, cover} = BUILD[t]; return [x + w / 2 - cover, y + w / 2 - cover, cover * 2]; };
function rebuild() {
  dirty = gone = false;
  const src = new Map(), under = S.ents.filter(e => KD(e.type) === 'under');
  for (const e of under) { e.pair = null; e.from = e.d; }
  for (const e of under) if (e.io === 'in') for (let k = 1; k <= BUILD[e.type].span; k++) {
    const q = entAt(e.x + DX[e.d] * k, e.y + DY[e.d] * k);
    if (q && q.type === e.type && q.d === e.d) { if (q.io === 'out' && !q.pair) { e.pair = q; q.pair = e; } break; }
  }
  const link = (seg, x, y, d) => {          // куда попадёт предмет, выехав на клетку x, y
    const n = entAt(x, y); if (!n) return;
    if (KD(n.type) === 'belt') { if (n.d === (d + 2) % 4) return; const q = {to: n, side: -1, d}; seg.outs.push(q); if (!src.has(n)) src.set(n, []); src.get(n).push(q); }
    else if (n.d === d && (n.sub || n.io === 'in')) seg.outs.push({to: segTile(n, x, y), side: -1, d, own: n});
  };
  for (const e of S.ents) if (isLane(e)) {
    e.from = e.d;
    if (e.sub) {
      const outs = [];
      e.sub.forEach((s, i) => { const [a, b] = rot(e.type, i, 0, e.d), t = {outs}; const n = outs.length; link(t, e.x + a + DX[e.d], e.y + b + DY[e.d], e.d); if (outs[n]) outs[n].sub = i; s.outs = outs; s.len = 1; });
      continue;
    }
    e.outs = []; e.len = 1;
    if (e.io === 'in') { if (e.pair) { e.len = Math.abs(e.pair.x - e.x) + Math.abs(e.pair.y - e.y); e.outs.push({to: e.pair, side: -1}); } }
    else link(e, e.x + DX[e.d], e.y + DY[e.d], e.d);
    if (e.io === 'in') for (const l of e.l) while (l.length && l[0].p > e.len) give(l.shift().i, 1);   // туннель стал короче
  }
  for (const [n, a] of src) {
    if (a.length === 1) { n.from = a[0].d; continue; }
    for (const q of a) if (q.d !== n.d) q.side = (q.d + 2) % 4 === (n.d + 3) % 4 ? 0 : 1;
  }
  // Ленты считаем с конца: тогда плотный поток едет без задержек, в каком бы порядке его ни строили
  laneOrder = []; const seen = new Set();
  for (const e of S.ents) for (const s0 of segsOf(e)) {
    const st = [[s0, e]], open = new Set([s0]);
    while (st.length) {
      const [s, o] = st[st.length - 1], next = seen.has(s) ? null : s.outs.find(q => !seen.has(q.to) && !open.has(q.to));
      if (next) { st.push([next.to, next.own || next.to]); open.add(next.to); continue; }
      st.pop(); if (!seen.has(s)) { seen.add(s); laneOrder.push([s, BUILD[o.type].v * DT, o.alt, o]); }
    }
  }
  workers = S.ents.filter(e => BUILD[e.type].electric || e.cc || !isLane(e) && !/^pipe$|^pipe_under|^heat_pipe|pole|^wall|^rail$/.test(e.type));
  railRebuild(); robotRebuild(); heatRebuild(); beaconRebuild();
  // трубы
  syncFluids();
  if (steamNets) for (const n of steamNets) for (const e of n.members) e.st = n.pool / n.members.length;
  const ports = new Map(), nodes = [];
  const find = n => { while (n.p !== n) n = n.p = n.p.p; return n; };
  for (const e of S.ents) {
    const ps = BUILD[e.type].ports; if (!ps) continue;
    if (e.type === 'drill') { if (e.ura === undefined) e.ura = drillOre(e).some(q => q[2] === URAN); if (!e.ura) continue; }      // трубы нужны только буру на уране
    e.nodes = {}; e.mask = 0;
    if (e.wash) { delete e.fl; delete e.wash; }                                      // сменили рецепт
    if (KD(e.type) === 'assembler' && !(e.rec && (RECIPES[e.rec].fin || RECIPES[e.rec].fout))) { delete e.fl; continue; }      // автомату без жидкостей труба не нужна
    for (const [lx, ly, pd, f] of ps) {
      let n = e.nodes[f]; if (!n) { n = e.nodes[f] = {e, f}; n.p = n; nodes.push(n); }
      const [x, y] = rot(e.type, lx, ly, e.d), d = (pd + e.d) % 4;
      ports.set(K(e.x + x, e.y + y) * 4 + d, {n, e, d, x: e.x + x, y: e.y + y});
    }
  }
  for (const a of ports.values()) {
    const b = ports.get(K(a.x + DX[a.d], a.y + DY[a.d]) * 4 + (a.d + 2) % 4);
    if (b) { a.e.mask |= 1 << a.d; find(a.n).p = find(b.n); }
  }
  const tubes = S.ents.filter(e => e.type === 'pipe_under'); for (const e of tubes) e.pair = null;
  for (const e of tubes) if (!e.pair) for (let k = 1, q = (e.d + 2) % 4; k <= BUILD.pipe_under.span; k++) {
    const o = entAt(e.x + DX[q] * k, e.y + DY[q] * k); if (!o || o.type !== 'pipe_under' || o.d % 2 !== e.d % 2) continue;
    if (o.d === q && !o.pair) { e.pair = o; o.pair = e; find(e.nodes.p).p = find(o.nodes.p); } break;
  }
  const by = new Map(); steamNets = [];
  for (const n of nodes) {
    const r = find(n); let s = by.get(r);
    if (!s) { by.set(r, s = {water: false, nodes: [], members: [], pool: 0, engines: 0, cap: 0}); steamNets.push(s); }
    n.net = s; s.nodes.push(n);
    if (n.e.type === 'pump') s.water = true;
  }
  for (const e of S.ents) {
    if (e.type === 'boiler' || e.type === 'exchanger') { e.wn = e.nodes.w.net; e.sn = e.nodes.s.net; }
    else if (e.type === 'engine' || e.type === 'turbine') { e.sn = e.nodes.s.net; e.sn.engines++; } else continue;
    if (e.type === 'exchanger') e.sn.hot = true;
    e.sn.members.push(e); e.sn.pool += e.st || 0; e.sn.cap += /exchanger|turbine/.test(e.type) ? 5000 : 600;
  }
  for (const e of S.ents) if (e.type === 'refinery') for (const f of ['i0', 'i1']) { const n = e.nodes[f].net; if (n.members.length) n.cap += 3000; }      // запас пара для нефти из угля
  for (const n of steamNets) if (n.water) n.pool = 0;
  buildFluids();
  powerRebuild(); logicRebuild();
}
// Провода тока: соединяем ближайшие столбы без лишних петель
function powerRebuild() {
  const find = n => { while (n.p !== n) n = n.p = n.p.p; return n; };
  const poles = S.ents.filter(e => KD(e.type) === 'pole'), edges = []; S.wires = [];
  poles.forEach(p => { p.p = p; });
  for (let i = 0; i < poles.length; i++) for (let j = 0; j < i; j++) {
    const l = Math.hypot(poles[i].x + poles[i].w / 2 - poles[j].x - poles[j].w / 2, poles[i].y + poles[i].h / 2 - poles[j].y - poles[j].h / 2);
    if (l <= Math.min(BUILD[poles[i].type].reach, BUILD[poles[j].type].reach)) edges.push([l, poles[i], poles[j]]);
  }
  edges.sort((a, b) => a[0] - b[0]);
  // Столбы по разные стороны выключателя соединяет только он сам
  const sws = S.ents.filter(e => e.type === 'power_switch'), cut = []; for (const e of sws) { const [a, b] = e.ends = switchPoles(e, poles); if (a && b) cut.push([a, b]); }
  const apart = (x, y) => cut.some(([a, b]) => { const p = find(a), q = find(b); return p === x && q === y || p === y && q === x; });
  for (const [, a, b] of edges) { const x = find(a), y = find(b); if (x !== y && !apart(x, y)) { x.p = y; S.wires.push([a, b]); } }
  for (const e of sws) { const [a, b] = e.ends; if (a) S.wires.push([a, e]); if (b) S.wires.push([e, b]); if (a && b && e.pw) { const x = find(a), y = find(b); if (x !== y) x.p = y; } }
  for (const e of S.ents) e.net = null;
  nets = new Map();
  for (const p of poles) {
    const r = find(p); if (!nets.has(r)) nets.set(r, {users: [], engines: [], accs: [], suns: 0, gifts: 0, sun: 0, steam: 0, sat: r.lastSat || 0, need: 0, cap: 0, r});
    const n = p.net = nets.get(r), [x0, y0, sz] = coverOf(p.type, p.x, p.y);
    for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) {
      const e = entAt(x0 + i, y0 + j); if (!e || e.net) continue;
      if (BUILD[e.type].electric) { e.net = n; n.users.push(e); } else if (e.type === 'engine' || e.type === 'turbine') { e.net = n; n.engines.push(e); } else if (e.type === 'solar') { e.net = n; n.suns++; } else if (e.type === 'power_inf') { e.net = n; n.gifts++; } else if (e.type === 'accumulator') { e.net = n; n.accs.push(e); }
    }
  }
}
// ---------- сутки ----------
// День 210 с, закат 84, ночь 42, рассвет 84, как в Factorio
const DAY = 420, dayTime = () => S.t / TPS % DAY;
const sunlight = (q = dayTime()) => q < 210 ? 1 : q < 294 ? 1 - (q - 210) / 84 : q < 336 ? 0 : (q - 336) / 84;
const dayPart = (q = dayTime()) => q < 210 ? 'день' : q < 294 ? 'вечер' : q < 336 ? 'ночь' : 'утро';
function tickLamp(e) {
  e.on = false; e.stat = ''; if (e.yes === false || (e.yes === undefined && sunlight() > .45)) return;      // по условию сети горит и днём
  const v = energy(e); if (!v) { e.stat = 'power'; return; } e.on = true; e.lit = v;
}
// Сначала солнце, потом пар, аккумуляторы последними. Лишнее солнце и пар их заряжают
function tickPower() {
  for (const e of workers) if (e.type === 'boiler') {
    e.on = hasWater(e.wn) && !e.sn.water && !e.sn.mix && e.sn.pool + 60 <= e.sn.cap && burn(e, 60);
    if (e.on) { drink(e.wn, .2); e.sn.pool += 60; e.work = (e.work || 0) + 1; }
  } else if (e.type === 'exchanger') tickExchanger(e); else if (e.type === 'engine' || e.type === 'turbine') e.load = 0;
  for (const n of nets.values()) {
    let need = 0, cap = 0, dis = 0, room = 0; const most = BUILD.accumulator.power * DT, full = BUILD.accumulator.store;
    for (const e of n.users) need += e.use || 0;
    for (const e of n.engines) { e.can = e.sn.water || e.sn.mix ? 0 : Math.min(topPower(e) * DT, e.sn.pool / e.sn.engines); cap += e.can; }
    for (const e of n.accs) { dis += Math.min(most, e.charge); room += Math.min(most, full - e.charge); }
    const sun = (n.suns * BUILD.solar.power * sunlight() + n.gifts * BUILD.power_inf.power) * DT, free = Math.min(sun, need + room), r = cap ? Math.min(1, (need + room - free) / cap) : 0, got = free + cap * r;
    const more = got > need && room > 1e-9 ? (got - need) / room : 0, less = got < need && dis > 1e-9 ? Math.min(1, (need - got) / dis) : 0;
    for (const e of n.accs) { e.flow = more ? Math.min(most, full - e.charge) * more : -Math.min(most, e.charge) * less; e.charge = Math.max(0, Math.min(full, e.charge + e.flow)); }
    n.sun = n.suns * BUILD.solar.power * sunlight(); n.steam = cap * TPS; cap += sun + dis;
    for (const e of n.engines) { e.sn.pool -= e.can * r; e.load = e.can * r / (topPower(e) * DT); }
    n.sat = need ? Math.min(1, cap / need) : cap > 0 ? 1 : 0; n.need = need * TPS; n.cap = cap * TPS;
    n.r.lastSat = n.sat; nowStat.n += n.need / TPS; nowStat.c += n.cap / TPS - Math.max(0, n.gifts * BUILD.power_inf.power * DT - free); for (const e of n.users) if (e.use) plus(nowStat.e, e.type, e.use * n.sat);
    if (free > 0) { const all = n.suns * BUILD.solar.power * sunlight() + n.gifts * BUILD.power_inf.power || 1; if (n.suns) plus(nowStat.s, 'solar', free * n.sun / all); if (n.gifts) plus(nowStat.s, 'power_inf', free * (1 - n.sun / all)); }
    if (r) for (const e of n.engines) plus(nowStat.s, e.type, e.can * r); for (const e of n.accs) if (e.flow < 0) plus(nowStat.s, 'accumulator', -e.flow);
  }
}
function burn(e, kj) {
  if (e.burn < kj) { if (!e.fuel || !e.fuel.n) return false; e.burn += FUEL(e.fuel.i); usedUp(e.fuel.i, 1); if (!--e.fuel.n) e.fuel = null; }
  e.burn -= kj; return true;
}
// Доля скорости, доступная сейчас: топливо или ток
function energy(e) {
  const b = BUILD[e.type], kj = b.kw * DT * modEff(e).kw;
  if (b.burner) return burn(e, kj) ? 1 : 0;
  e.use = kj; return e.net ? e.net.sat : 0;
}

// ---------- машины ----------
function drillOut(e) {
  const [ox, oy] = rot(e.type, ...BUILD[e.type].out, e.d);
  return [e.x + ox + DX[e.d], e.y + oy + DY[e.d]];
}
function drillOre(e) {
  const a = BUILD[e.type].area, r = [], weak = e.type === 'burner_drill';
  for (let j = -a; j < e.h + a; j++) for (let i = -a; i < e.w + a; i++) { const t = tile(e.x + i, e.y + j); if (t.ore && !(weak && t.ore === URAN)) r.push([e.x + i, e.y + j, t.ore, t.amt]); }
  return r;
}
function tickDrill(e) {
  e.on = false;
  if (e.out) {
    const [x, y] = drillOut(e), t = entAt(x, y), i = e.out.i; let ok = false;
    if (t) {
      if (isLane(t)) { const s = laneFor(t, e.d, false), g = segTile(t, x, y); ok = beltPut(g, s, .5, i) || (t.d % 2 === e.d % 2 && beltPut(g, 1 - s, .5, i)); }
      else if (room(t, i, true) > 0) { put(t, i, 1); ok = true; }
    } else if (!S.ground.has(K(x, y)) && !tile(x, y).water && !inWreck(x, y)) { S.ground.set(K(x, y), i); ok = true; }
    if (ok && !--e.out.n) e.out = null;
  }
  e.stat = '';
  if (e.out) { e.stat = 'full'; return; }      // своего склада у бура нет
  if (!e.tgt || !tile(e.tgt[0], e.tgt[1]).ore) {
    const o = drillOre(e).filter(q => !e.out || ORES[q[2]] === e.out.i);
    if (!o.length) { e.stat = e.out ? 'full' : 'empty'; e.tgt = null; return; }
    e.tgt = o[Math.floor(Math.random() * o.length)];
  }
  const ur = tile(e.tgt[0], e.tgt[1]).ore === URAN, tube = ur && e.nodes ? e.nodes.p.net : null;      // уран: вдвое дольше и единица кислоты за каждую
  if (ur && !S.tech.uranium_mining) { e.stat = 'tech'; return; } if (ur && !(tube && !tube.mix && tube.liq === 'acid' && tube.vol >= 1)) { e.stat = 'acid'; return; }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += BUILD[e.type].rate * DT * v * modEff(e).speed * (ur ? .5 : 1);
  if (e.prog >= 1) {
    if (e.out && ORES[tile(e.tgt[0], e.tgt[1]).ore] !== e.out.i) { e.tgt = null; e.prog = 1; return; }
    e.prog -= 1; if (ur) takePipe(tube, 1); const i = mineTile(e.tgt[0], e.tgt[1]), n = yieldOf(e); made(i, n, 1); addOut(e, i, n); e.tgt = null;
  }
}
function tickFurnace(e) {
  e.on = false; e.stat = '';
  if (!e.cur) {
    const s = e.in; if (!s || !s.n) { e.in = null; e.stat = 'input'; return; }
    const R = SMELT[s.i], c = R.need;
    if (s.n < c) { e.stat = 'input'; return; }
    if (e.out && (e.out.i !== R.out || e.out.n >= 100)) { e.stat = 'full'; return; }
    if (BUILD[e.type].electric ? !e.net || !e.net.sat : e.burn < 3 && !(e.fuel && e.fuel.n)) { if (BUILD[e.type].electric) e.use = BUILD[e.type].kw * DT; e.stat = 'power'; return; }
    e.cur = s.i; usedUp(s.i, c); if (!(s.n -= c)) e.in = null; e.prog = 0;
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  const R = SMELT[e.cur]; e.on = true; e.prog += DT / R.t * v * modEff(e).speed * (BUILD[e.type].speed || 1);
  if (e.prog >= 1) { const n = yieldOf(e); addOut(e, R.out, n); made(R.out, n, 1); e.cur = null; e.prog = 0; }
}
function tickAsm(e) {
  e.on = false; e.stat = '';
  if (!e.rec) { e.stat = 'recipe'; return; }
  const R = RECIPES[e.rec];
  if (!e.cur) {
    if (e.parts >= PARTS) { e.stat = 'ready'; return; }
    if (e.type !== 'silo' && ((e.out && e.out.n >= (e.type === 'centrifuge' ? 100 : Math.max(10, R.n * 5))) || (e.out2 && e.out2.n >= 100))) { e.stat = 'full'; return; }
    for (const i in R.in) if ((e.inp[i] || 0) < R.in[i]) { e.stat = 'input'; return; }
    if (R.fin && lacks(e).length) { e.stat = 'fluid'; return; }
    if (!e.net || !e.net.sat) { e.use = BUILD[e.type].kw * DT; e.stat = 'power'; return; }
    for (const i in R.in) { e.inp[i] -= R.in[i]; usedUp(i, R.in[i]); }
    if (R.fin) takeFluids(e, R.fin);
    e.cur = true; e.prog = 0;
  }
  if (e.prog >= 1 && blocked(e).length) { e.stat = 'full'; return; }      // готово, но выход занят
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += DT * BUILD[e.type].speed * modEff(e).speed * v / R.t;
  if (e.prog >= 1) {
    if (R.fout) { if (blocked(e).length) { e.prog = 1; return; } for (const f in R.fout) { addFluid(outNet(e, f, R.fout[f]), f, R.fout[f]); made(f, R.fout[f], 1); } }
    const k = yieldOf(e);
    if (k > 1) for (const f in R.fout || {}) { const s = outNet(e, f, R.fout[f]); if (s) { addFluid(s, f, R.fout[f]); made(f, R.fout[f], 1); } }
    if (e.type === 'silo') { e.parts = Math.min(PARTS, (e.parts || 0) + k); made('rocket_part', k, 1); }
    if (R.rare) for (let q = 0; q < k; q++) { const lucky = Math.random() < R.rare[1], i = lucky ? R.rare[0] : R.out; (lucky ? addOut2 : addOut)(e, i, R.n); made(i, R.n, 1); }
    else if (R.n) { const i = R.out || e.rec, n = R.n * k - (R.cat || 0) * (k - 1); addOut(e, i, n); made(i, n - (R.cat || 0), 1); for (const q in R.extra || {}) addOut2(e, q, R.extra[q]); } e.cur = false; e.prog = 0;
  }
}
// ---------- исследования ----------
// Цена бесконечных исследований растёт с уровнем
const levelOf = t => S.lv[t] || 0, costOf = t => gen('price') * (TECH[t].step ? TECH[t].cost + TECH[t].step * levelOf(t) : TECH[t].twice ? TECH[t].cost * 2 ** levelOf(t) : TECH[t].cost), endless = t => !!(TECH[t].step || TECH[t].twice);
const canStudy = t => !S.tech[t] && !!TECH[t].cost && TECH[t].need.every(q => S.tech[q] || S.rq.includes(q));
function study(t) { if (S.creative) { if (endless(t)) learn(t); return; } const k = S.rq.indexOf(t); if (k >= 0) { S.rq.splice(k, 1); S.rq = S.rq.filter((q, i) => TECH[q].need.every(w => S.tech[w] || S.rq.slice(0, i).includes(w))); } else if (canStudy(t)) S.rq.push(t); }
function learn(t) { if (endless(t)) S.lv[t] = levelOf(t) + 1; else S.tech[t] = true; delete S.rp[t]; S.rq = S.rq.filter(q => q !== t); wakeRecipes(); events.tech(t); }
const labPace = () => [.2, .3, .4, .5, .5, .6].reduce((a, v, i) => a + (S.tech['labs' + (i + 1)] ? v : 0), 1);
function tickLab(e) {
  e.on = false; e.stat = ''; const t = S.rq[0], R = TECH[t];
  if (!e.cur) {
    if (!t) { e.stat = 'study'; return; }
    if (R.packs.some(p => !(e.inp[p] > 0))) { e.stat = 'input'; return; }
    if (!e.net || !e.net.sat) { e.use = BUILD.lab.kw * DT; e.stat = 'power'; return; }
    for (const p of R.packs) { e.inp[p]--; usedUp(p, 1); }
    e.cur = t; e.prog = 0;
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += DT * v * modEff(e).speed * labPace() / TECH[e.cur].t;
  if (e.prog >= 1) {
    const c = e.cur; e.cur = null; e.prog = 0;
    if (!S.tech[c]) { S.rp[c] = (S.rp[c] || 0) + yieldOf(e); if (S.rp[c] >= costOf(c)) learn(c); }
  }
}
function setRecipe(e, r) {
  if (e.rec === r) return;
  const m = e.mods; delete e.mods; const c = contents(e); if (m) e.mods = m; for (const i in c) give(i, c[i]);
  e.wash = true; dirty = true; e.rec = r; e.inp = {}; e.out = null; e.out2 = null; e.cur = false; e.prog = 0;
}
// Сколько предметов манипулятор берёт за раз
const handful = e => { const b = BUILD[e.type]; let n = b.bulk ? 2 : 1; for (let i = 1; i < 8; i++) if (S.tech['hand' + i]) n += b.bulk ? i < 5 ? 1 : 2 : i === 2 || i === 7 ? 1 : 0; return e.most ? Math.min(n, e.most) : n; };
const sieve = (e, i) => e.sigs ? e.sigs.includes(i) : !e.only || !e.only.length || e.only.includes(i) !== !!e.not;      // фильтр: только эти предметы или всё, кроме них
function tickInserter(e) {
  const b = BUILD[e.type], back = (e.d + 2) % 4; e.stat = ''; e.on = false;
  const n = b.reach || 1, tx = e.x + DX[e.d] * n, ty = e.y + DY[e.d] * n, sx = e.x + DX[back] * n, sy = e.y + DY[back] * n, dst = graspAt(tx, ty);
  if (!e.hold && e.a <= 0) {
    const s = graspAt(sx, sy), gk = K(sx, sy), lying = !s && S.ground.get(gk);
    if (lying) { if (b.burner && FUEL(lying) && slotRoom(e.fuel, lying, 5) > 0 && (!e.fuel || e.fuel.n < 2)) { S.ground.delete(gk); put(e, lying, 1); } }
    else if (!s) { e.stat = 'input'; return; }
    if (s && b.burner && (!e.fuel || e.fuel.n < 2)) {
      const f = takeOne(s, i => FUEL(i) && slotRoom(e.fuel, i, 5) > 0, sx, sy);
      if (f) put(e, f, 1);
    }
    if (b.burner ? e.burn < 4 && !e.fuel : !e.net || !e.net.sat) { e.stat = 'power'; if (!b.burner) e.use = b.kw * DT; return; }
    if (!dst) { e.stat = 'target'; return; }
    if (!s) { const i = S.ground.get(gk); if (i && sieve(e, i) && (isLane(dst) || room(dst, i) > 0)) { S.ground.delete(gk); e.hold = i; } }
    else if (s.type === 'lab') { if (dst.type === 'lab') for (const i in s.inp) if (s.inp[i] > 1 && sieve(e, i) && room(dst, i) > 0) { s.inp[i]--; e.hold = i; break; } }
    else e.hold = takeOne(s, i => sieve(e, i) && (isLane(dst) || room(dst, i) > 0), sx, sy);
    if (!e.hold) { e.stat = 'input'; return; }
    e.many = 1; e.wait = s && isLane(s) ? 12 : 0; const max = handful(e);
    if (s && !e.wait && s.type !== 'lab') while (e.many < max && (isLane(dst) || room(dst, e.hold) > e.many) && takeOne(s, i => i === e.hold, sx, sy)) e.many++;
  }
  if (e.hold && e.a <= 0 && e.wait > 0) {      // с ленты горсть набирается по одному
    const s = graspAt(sx, sy); if (e.many >= handful(e) || !s || !isLane(s) || !dst || !(isLane(dst) || room(dst, e.hold) > e.many)) e.wait = 0;
    else if (takeOne(s, i => i === e.hold, sx, sy)) { e.many++; e.wait = 12; } else e.wait--;
    if (e.wait > 0) { e.on = true; return; }
  }
  if (e.hold && e.a >= 1) {
    let n = !dst ? 0 : isLane(dst) ? +beltPut(segTile(dst, tx, ty), laneFor(dst, e.d, true), .5, e.hold) : Math.min(e.many || 1, room(dst, e.hold)); if (n > 0 && !isLane(dst)) put(dst, e.hold, n);
    e.many = (e.many || 1) - n; if (!e.many) { e.hold = null; delete e.many; } else if (n > 0 && isLane(dst)) { e.on = true; return; }
    if (e.hold) { e.stat = 'full'; return; }
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; const st = DT / b.half * v;
  e.a = e.hold ? Math.min(1, e.a + st) : Math.max(0, e.a - st);
}

function tick() {
  if (dirty) rebuild();
  S.t++;
  for (const [s, v, alt, own] of laneOrder) if (!own.shut) tickSeg(s, v, alt, own);
  for (const e of workers) {
    if (BUILD[e.type].electric) e.use = 0;
    if (e.shut && !e.hold && !(e.a > 0)) { e.on = false; e.stat = 'shut'; continue; }      // выключено условием; манипулятор сначала донесёт
    switch (KD(e.type)) {
      case 'lab': tickLab(e); break;
      case 'burner_drill': case 'drill': tickDrill(e); break;
      case 'furnace': tickFurnace(e); break;
      case 'assembler': case 'chem': case 'refinery': case 'silo': case 'centrifuge': tickAsm(e); if (e.auto && e.sat) blastOff(e); break;
      case 'reactor': tickReactor(e); break;
      case 'radar': tickRadar(e); break;
      case 'beacon': e.on = energy(e) > 0; e.stat = e.on ? '' : 'power'; break;
      case 'pumpjack': tickPumpjack(e); break;
      case 'lamp': tickLamp(e); break;
      case 'chest': if (e.type === 'inf_chest') tickSource(e); break;
      case 'pipe_inf': tickTap(e); break;
      case 'mover': tickMover(e); break;
      case 'gate': tickGate(e); break;
      case 'arith': case 'decider': case 'speaker': e.on = energy(e) > .01; e.stat = e.on ? '' : 'power'; break;
      case 'burner_inserter': case 'inserter': tickInserter(e); break;
    }
  }
  tickLogic(); tickPower();
  tickTrains(); tickBots();
  tickWar(); tickArms(); tickStats();
  if (flight) tickFlight();
  eachMate(() => {
  const q = S.queue[0];
  if (q && (q.left = Math.max(0, q.left - DT)) <= 0 && !(q.wait = !bagFits(q.get))) { S.queue.shift(); for (const i in q.get) give(i, q.get[i]); for (const i in q.mk) { if (S.byHand !== undefined) S.byHand += q.mk[i]; made(i, q.mk[i]); const R = RECIPES[i]; for (const j in R.in) usedUp(j, R.in[j] * q.mk[i] / R.n); } events.sfx('craft'); }
  });
  if (S.t % 15 === 0) for (const t in TECH) { const m = TECH[t].made; if (m && !S.tech[t] && TECH[t].need.every(q => S.tech[q]) && S.made[m[0]] >= m[1]) learn(t); }
  if (S.t % 15 === 0 && S.goal < GOALS.length && GOALS[S.goal][1]()) S.goal++;
}

// ---------- новая игра, сохранение, загрузка ----------
function resetWorld() { grid = new Map(); chunks = new Map(); cells = new Map(); nets = new Map(); steamNets = null; heatNets = []; flight = null; dirty = true; CELL = 48 / Math.sqrt(gen('of')); start = startPatches(); }
function newGame(seed, creative, map) {
  S = {seed: seed ?? Math.floor(Math.random() * 1e9), t: 0, ents: [], wires: [], inv: {burner_drill: 1, furnace: 1, iron_plate: 8, wood: 2}, made: {}, auto: {}, queue: [], mined: new Map(), wells: new Map(), goal: 0, tech: {}, rq: [], rp: {}, rocks: 1, cliffs: 1, feats: {}, slain: {}, byHand: 0, deaths: 0, lostN: 0, mode: S?.mode || 1, wreck: true, lv: {}, cam: {x: 0, y: 0, z: 34}, creative: creative ? 1 : 0, map: map && Object.keys(map).length ? {...map} : undefined};
  nestGrid = new Map(); statInit({}); floorInit({}); resetWorld(); warInit({}); armsInit({}); trainInit({}); robotInit({}); carInit({}); logicInit({}); packInit({}); S.ground = new Map(); if (creative || !gen('hive')) S.war = false; creativeInit(); S.me = {...freeSpot(.5, .5), fx: 0, fy: 1};
}
const KEEP = ['type', 'x', 'y', 'd', 'fuel', 'burn', 'prog', 'in', 'out', 'rec', 'inp', 'hold', 'a', 'cur', 'inv', 'st', 'io', 'alt', 'hp', 'ammo', 'rounds', 'rk', 'fl', 'mods', 'bonus', 'parts', 'charge', 'con', 'no', 'bag', 'req', 'mark', 'out2', 'cell', 'sat', 'auto', 'temp', 'near', 'po', 'pi', 'flt', 'lim', 'many', 'only', 'not', 'cc', 'sout', 'pw', 'any', 'will', 'name', 'tmax'];
function packEnt(e) {
  const o = {}; for (const k of KEEP) if (e[k] !== undefined && e[k] !== null) o[k] = typeof e[k] === 'number' ? Math.round(e[k] * 1e3) / 1e3 : e[k];
  const ls = segsOf(e).flatMap(s => s.l); if (ls.some(l => l.length)) o.l = ls.map(l => l.map(q => [q.i, Math.round(q.p * 1e3) / 1e3]));
  return o;
}
function unpackEnt(s) {
  const e = Object.assign(newEnt(s.type, s.x, s.y, s.d), s);
  if (isLane(e)) { if (e.sub) delete e.l; const ls = (s.l || []).map(l => l.map(([i, p]) => ({i, p}))); segsOf(e).forEach((g, k) => { g.l = [ls[k * 2] || [], ls[k * 2 + 1] || []]; }); }
  return e;
}
function saveData() {
  if (!dirty) { syncFluids(); syncHeat(); }
  if (steamNets) for (const n of steamNets) for (const e of n.members) e.st = Math.round(n.pool / n.members.length);
  const ents = S.ents.map(packEnt);
  const {seed, t, made, auto, queue, goal, cam, mode, me, wreck, tech, rq, rp, wins, wonAt, sats} = S;
  return JSON.stringify({...statSave(), lv: S.lv, ground: [...S.ground], ...warSave(), ...armsSave(), ...trainSave(), ...carSave(), ...floorSave(), ...robotSave(), ...logicSave(), ...packSave(), v: 1, at: Date.now(), seed, t, inv: S.creative ? {} : S.inv, creative: S.creative ? 1 : undefined, made, auto, queue, goal, cam, mode, wreck, tech, rq, rp, wins, wonAt, sats, rocks: S.rocks, cliffs: S.cliffs, feats: S.feats, slain: S.slain, byHand: S.byHand, deaths: S.deaths, lostN: S.lostN, map: S.map, guide: S.guide, novice: S.novice, tut: S.tut, me: {x: me.x, y: me.y, fx: me.fx, fy: me.fy}, friend: mates ? packMate(mates[1]) : S.friend, mined: [...S.mined], wells: [...S.wells], ents});
}
// Карман второго игрока лежит в сохранении того, у кого завод, и ждёт его возвращения
const packMate = m => ({id: m.id, me: {x: m.me.x, y: m.me.y, fx: m.me.fx, fy: m.me.fy}, inv: S.creative ? {} : m.inv, queue: m.queue, hp: Math.round(m.hp), mag: m.mag, shell: m.shell, rkt: m.rkt, flame: m.flame, gun: m.gun, pick: m.pick, cap: m.cap, wear: m.wear, suits: Object.fromEntries(Object.entries(m.suits).map(([k, s]) => [k, packSuit(s)])), drive: m.drive, ride: m.ride, wants: m.wants, tops: m.tops, pins: m.pins, mode: m.mode});
function openMate(o) {      // o нет: игрок здесь впервые
  const a = o || {inv: {burner_drill: 1, furnace: 1, iron_plate: 8, wood: 2, pistol: 1, mag: 10}, me: {...freeSpot(S.me.x + 1.2, S.me.y), fx: 0, fy: 1}};
  return {me: a.me, inv: S.creative ? bottomless() : a.inv, queue: S.creative ? [] : a.queue || [], hp: a.hp ?? HP, calm: 99, mag: a.mag || null, shell: a.shell || null, rkt: a.rkt || null, flame: a.flame || null, gun: a.gun || null, pick: a.pick || {}, cap: a.cap || null, wear: a.wear || null, suits: a.suits || {}, drive: a.drive || 0, ride: a.ride || 0, wants: a.wants || {}, tops: a.tops || {}, pins: (a.pins || []).filter(pinnable), mode: a.mode || 1, gcd: 0, past: null, id: a.id, on: false};
}
function loadData(str) {
  const o = JSON.parse(str); if (o.v !== 1) throw new Error('version');
  S = {feats: {}, slain: {}, ...o, wires: [], mined: new Map(o.mined), wells: new Map(o.wells || []), ents: []};
  S.lv = o.lv || {}; statInit(o); floorInit(o); resetWorld(); warInit(o); armsInit(o); trainInit(o); robotInit(o); carInit(o); logicInit(o); packInit(o); S.ground = new Map(o.ground || []);
  for (const s of o.ents) {
    if (!BUILD[s.type]) continue;
    const e = unpackEnt(s);
    attach(e); S.ents.push(e);
  }
  if (o.wreck === undefined) { S.wreck = true; for (const e of S.ents) if (e.x < WRECK.x + WRECK.w && e.x + e.w > WRECK.x && e.y < WRECK.y + WRECK.h && e.y + e.h > WRECK.y) S.wreck = false; }
  if (!o.tech) {      // сохранения до исследований: уже сделанные автоматы остаются доступными
    S.tech = {}; S.rq = []; S.rp = {}; S.goal = Math.min(S.goal, 9);
    if (S.made.assembler || S.inv.assembler || has('assembler')) S.tech.automation = true;
  }
  creativeInit(); S.mode = o.mode || 1;      // в старых сохранениях персонажа не было
  S.me = o.me || {...freeSpot(S.cam.x, S.cam.y), fx: 0, fy: 1};
}
