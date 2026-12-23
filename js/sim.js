'use strict';
// Мир и симуляция. Здесь нет ни рисования, ни интерфейса.
const CH = 32;
let S;              // состояние игры
let grid, chunks, cells, dirty, nets, steamNets;
const events = {chunk() {}, toast() {}, gain() {}};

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
  return [[1, -9, -7, 6.5], [2, 9, -8, 6], [3, -7, 8, 5.5], [4, 9, 7, 4.5]].map(([t, x, y, r]) => ({t, x: x * m, y: y * q, r, rich: 700}))
    .concat({t: 0, x: 1 * m, y: 21 * q, r: 7});
}
let start;
const CELL = 48;
function patch(cx, cy) {
  const k = K(cx, cy); let p = cells.get(k);
  if (p === undefined) {
    const x = (cx + .2 + .6 * hash(cx, cy, 11)) * CELL, y = (cy + .2 + .6 * hash(cx, cy, 12)) * CELL, dist = Math.hypot(x, y);
    const h = hash(cx, cy, 14);
    p = hash(cx, cy, 13) < .62 && dist > 42
      ? {t: h < .35 ? 1 : h < .63 ? 2 : h < .84 ? 3 : 4, x, y, r: 5 + 5 * hash(cx, cy, 15) + Math.min(5, dist / 120), rich: 600 + dist * 6} : null;
    cells.set(k, p);
  }
  return p;
}
// > 0 — вода. Непрерывное поле, по нему же рисуется берег
function waterField(x, y) {
  const d = Math.hypot(x, y), L = start[4];
  const wob = (noise(x / 5, y / 5, 21) - .5) * 4;
  const lake = (L.r + wob - Math.hypot(x - L.x, (y - L.y) * 1.25)) / 8;
  const f = noise(x / 38, y / 38, 22) * .7 + noise(x / 13, y / 13, 23) * .3;
  return Math.max(lake, (f - .7) * 6 - Math.max(0, (55 - d) / 8));
}
function chunkAt(cx, cy) {
  const k = K(cx, cy); let c = chunks.get(k);
  if (c) return c;
  c = {cx, cy, water: new Uint8Array(CH * CH), ore: new Uint8Array(CH * CH), amt: new Int32Array(CH * CH), tree: new Uint8Array(CH * CH)};
  const near = [...start.slice(0, 4)], a = Math.floor(cx * CH / CELL), b = Math.floor(cy * CH / CELL);
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) { const p = patch(a + i, b + j); if (p) near.push(p); }
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const x = cx * CH + i, y = cy * CH + j, n = j * CH + i;
    if (waterField(x + .5, y + .5) > 0) { c.water[n] = 1; continue; }
    const wob = (noise(x / 4, y / 4, 31) - .5) * 5;
    for (const p of near) {
      const d = Math.hypot(x - p.x, y - p.y) + wob;
      if (d < p.r) { c.ore[n] = p.t; c.amt[n] = Math.ceil(p.rich * (.25 + .9 * (1 - Math.max(0, d) / p.r))); break; }
    }
    if (!c.ore[n]) {
      const f = noise(x / 14, y / 14, 41), d = Math.hypot(x, y);
      if (d > 4 && hash(x, y, 42) < (f > .62 && d > 14 ? .34 : .012)) c.tree[n] = 1 + Math.floor(hash(x, y, 43) * 3);
    }
    const m = S.mined.get(K(x, y));
    if (m !== undefined) { if (c.tree[n]) c.tree[n] = 0; else { c.amt[n] = m; if (!m) c.ore[n] = 0; } }
  }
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
function chop(x, y) {
  const t = tile(x, y); if (!t.tree) return 0;
  t.c.tree[t.n] = 0; S.mined.set(K(x, y), 0); give('wood', 4); return 4;
}

// ---------- инвентарь игрока и ручной крафт ----------
function give(i, n) { if (n) { S.inv[i] = (S.inv[i] || 0) + n; events.gain(i, n); } }
function made(i, n, auto) { S.made[i] = (S.made[i] || 0) + n; if (auto) S.auto[i] = (S.auto[i] || 0) + n; }
// Просчитать крафт вместе с промежуточными деталями
function planCraft(item, runs) {
  const v = {...S.inv}, mk = {}; let time = 0;
  const run = (it, r, depth) => {
    if (depth > 8) return false;
    const R = RECIPES[it];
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
const entAt = (x, y) => grid.get(K(x, y));
const swaps = (a, b) => a === b || (/inserter/.test(a) && /inserter/.test(b)) || (/drill/.test(a) && a === b);
// Возвращает null, если ставить можно, иначе причину
function cantPlace(type, x, y, d, self) {
  const [w, h] = dims(type, d); let ore = false;
  const back = type === 'pump' ? rot(type, 0, 1, d) : null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const e = entAt(x + i, y + j), t = tile(x + i, y + j);
    if (e && e !== self && !(w * h === 1 && swaps(e.type, type))) return 'Место занято';
    if (inWreck(x + i, y + j)) return 'Здесь лежат обломки модуля';
    if (back) { const wet = i === back[0] && j === back[1]; if (!!t.water !== wet) return 'Насос ставят на берег: одна клетка на воде, другая на суше'; }
    else if (t.water) return 'На воде строить нельзя';
    if (t.ore) ore = true;
  }
  const a = BUILD[type].area;
  if (a === 0 && !ore) return 'Под буром нет руды';
  if (a && !ore) { for (let j = -a; j < h + a; j++) for (let i = -a; i < w + a; i++) if (tile(x + i, y + j).ore) return null; return 'Под буром нет руды'; }
  return null;
}
function newEnt(type, x, y, d) {
  const e = {type, x, y, d}, b = BUILD[type];
  if (b.burner) { e.fuel = null; e.burn = 0; }
  if (type === 'belt') e.l = [[], []];
  if (/inserter/.test(type)) { e.hold = null; e.a = 0; }
  if (/drill/.test(type)) { e.out = null; e.prog = 0; }
  if (type === 'furnace') { e.in = null; e.out = null; e.cur = null; e.prog = 0; }
  if (type === 'assembler') { e.rec = null; e.inp = {}; e.out = null; e.cur = false; e.prog = 0; }
  if (type === 'chest') e.inv = {};
  return e;
}
function attach(e) {
  [e.w, e.h] = dims(e.type, e.d);
  for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) grid.set(K(e.x + i, e.y + j), e);
  dirty = true;
}
function detach(e) { for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) grid.delete(K(e.x + i, e.y + j)); dirty = true; }
function place(type, x, y, d) {
  const why = cantPlace(type, x, y, d); if (why) return why;
  const old = BUILD[type].w * BUILD[type].h === 1 ? entAt(x, y) : null;
  if (old && old.type === type) { if (old.d !== d) { old.d = d; dirty = true; } return null; }
  if (!(S.inv[type] > 0)) return 'Закончилось: ' + ITEMS[type].n.toLowerCase();
  if (old) removeEnt(old);
  const e = newEnt(type, x, y, d); attach(e);
  for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) chop(x + i, y + j);
  S.inv[type]--; S.ents.push(e);
  if (S.me && stuck(S.me.x, S.me.y)) Object.assign(S.me, freeSpot(S.me.x, S.me.y));
  return null;
}
function contents(e) {
  const r = {}, add = (i, n) => { if (i && n) r[i] = (r[i] || 0) + n; };
  for (const s of [e.fuel, e.in, e.out]) if (s) add(s.i, s.n);
  if (e.cur && e.type === 'furnace') add(e.cur, e.cur === 'stone' ? 2 : 1);
  if (e.cur && e.type === 'assembler') for (const i in RECIPES[e.rec].in) add(i, RECIPES[e.rec].in[i]);
  for (const s of [e.inp, e.inv]) if (s) for (const i in s) add(i, s[i]);
  if (e.hold) add(e.hold, 1);
  if (e.l) for (const l of e.l) for (const o of l) add(o.i, 1);
  return r;
}
function removeEnt(e) {
  detach(e); S.ents.splice(S.ents.indexOf(e), 1); e.dead = true;
  const c = contents(e); for (const i in c) give(i, c[i]);
  give(e.type, 1);
}
function rotateEnt(e) {
  if (!BUILD[e.type].dir) return null;
  const n = e.w === e.h ? 1 : 2;
  let d = (e.d + 1) % 4;
  if (n === 2) { detach(e); let why = cantPlace(e.type, e.x, e.y, d); if (why) { d = (e.d + 2) % 4; why = cantPlace(e.type, e.x, e.y, d); } if (!why) e.d = d; attach(e); return why && 'Не хватает места, чтобы повернуть'; }
  e.d = d; dirty = true; return null;
}

// ---------- персонаж ----------
// Через мелочь (ленты, трубы, столбы, манипуляторы) можно перешагнуть, крупное обходим
const WALK = 6.5, REACH = 10, DIG = 3, STEP_OVER = /belt|pipe|pole|inserter/, R = .24;
function solid(x, y) {
  const a = Math.floor(x), b = Math.floor(y), t = tile(a, b), e = entAt(a, b);
  return !!t.water || inWreck(a, b) || (e && !STEP_OVER.test(e.type)) || (t.tree > 0 && Math.hypot(x - a - .5, y - b - .5) < .38);
}
const stuck = (x, y) => solid(x - R, y - R) || solid(x + R, y - R) || solid(x - R, y + R) || solid(x + R, y + R) || solid(x, y);
function freeSpot(x, y) {
  for (let r = 0; r < 60; r += .5) for (let a = 0; a < 16; a++) { const p = x + Math.cos(a * Math.PI / 8) * r, q = y + Math.sin(a * Math.PI / 8) * r; if (!stuck(p, q)) return {x: p, y: q}; }
  return {x, y};
}
// vx, vy от -1 до 1. Без движения лента везёт персонажа, как в большой игре
function walk(dt, vx, vy) {
  const m = S.me, len = Math.hypot(vx, vy); m.go = len > .08;
  if (m.go) { m.fx = vx / len; m.fy = vy / len; m.step = (m.step || 0) + dt * 11 * Math.min(1, len); if (len > 1) { vx /= len; vy /= len; } vx *= WALK; vy *= WALK; } else vx = vy = 0;
  const b = entAt(Math.floor(m.x), Math.floor(m.y)); if (b && b.type === 'belt') { vx += DX[b.d] * 1.875; vy += DY[b.d] * 1.875; }
  for (let n = Math.ceil(dt * 60), i = 0; i < n; i++) {
    const sx = vx * dt / n, sy = vy * dt / n, free = stuck(m.x, m.y);
    if (free || !stuck(m.x + sx, m.y)) m.x += sx; if (free || !stuck(m.x, m.y + sy)) m.y += sy;
  }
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
function room(e, i, hand) {      // сколько предмета i примет постройка
  const b = BUILD[e.type];
  if (e.type === 'chest') {
    let used = 0; for (const q in e.inv) used += Math.ceil(e.inv[q] / ITEMS[q].stack);
    const st = ITEMS[i].stack, n = e.inv[i] || 0;
    return (b.slots - used) * st + (Math.ceil(n / st) * st - n);
  }
  let r = 0;
  if (b.burner && FUEL(i)) r = slotRoom(e.fuel, i, hand ? 50 : 5);
  if (e.type === 'furnace' && SMELT[i]) r = slotRoom(e.in, i, hand ? 50 : 6);
  if (e.type === 'assembler' && e.rec && RECIPES[e.rec].in[i]) r = Math.max(0, RECIPES[e.rec].in[i] * (hand ? 20 : 3) - (e.inp[i] || 0));
  return r;
}
function put(e, i, n) {
  if (e.type === 'chest') e.inv[i] = (e.inv[i] || 0) + n;
  else if (e.type === 'assembler') e.inp[i] = (e.inp[i] || 0) + n;
  else { const s = BUILD[e.type].burner && FUEL(i) ? 'fuel' : 'in'; if (e[s] && e[s].n) e[s].n += n; else e[s] = {i, n}; }
}
function takeOne(e, ok) {
  if (e.type === 'belt') {
    for (const l of e.l) for (let k = 0; k < l.length; k++) if (l[k].p > .15 && ok(l[k].i)) return l.splice(k, 1)[0].i;
    return null;
  }
  if (e.type === 'chest') { for (const i in e.inv) if (e.inv[i] > 0 && ok(i)) { if (!--e.inv[i]) delete e.inv[i]; return i; } return null; }
  if (e.out && e.out.n && ok(e.out.i)) { const i = e.out.i; if (!--e.out.n) e.out = null; return i; }
  return null;
}
function addOut(e, i, n) { if (e.out) e.out.n += n; else e.out = {i, n}; }

// ---------- конвейеры ----------
function beltPut(b, lane, p, i) {
  const l = b.l[lane]; let k = 0;
  while (k < l.length && l[k].p >= p) k++;
  if (k > 0 && l[k - 1].p - p < .249) return false;
  if (k < l.length && p - l[k].p < .249) return false;
  l.splice(k, 0, {i, p}); return true;
}
function laneFor(b, d, far) {    // полоса при укладке в направлении d
  const left = (b.d + 3) % 4, right = (b.d + 1) % 4;
  if (d === left) return far ? 0 : 1; if (d === right) return far ? 1 : 0; return 1;
}
function tickBelt(b) {
  const v = 1.875 * DT;
  for (let s = 0; s < 2; s++) {
    const l = b.l[s];
    for (let k = 0; k < l.length; k++) {
      const o = l[k]; let max;
      if (k) max = l[k - 1].p - .25;
      else if (!b.nx) max = .875;
      else if (b.side < 0) { const t = b.nx.l[s]; max = t.length ? t[t.length - 1].p + .75 : 9; }
      else max = 9;
      const p = Math.max(o.p, Math.min(o.p + v, max));
      if (p >= 1 && !k) {
        if (b.side < 0 ? beltPut(b.nx, s, p - 1, o.i) : beltPut(b.nx, b.side, .5, o.i)) { l.shift(); k--; continue; }
        o.p = Math.max(o.p, .98);
      } else o.p = p;
    }
  }
}

// ---------- сети: конвейеры, трубы, провода ----------
function rebuild() {
  dirty = false;
  const src = new Map();
  for (const e of S.ents) if (e.type === 'belt') {
    const n = entAt(e.x + DX[e.d], e.y + DY[e.d]);
    e.nx = n && n.type === 'belt' && n.d !== (e.d + 2) % 4 ? n : null; e.side = -1; e.from = e.d;
    if (e.nx) { if (!src.has(n)) src.set(n, []); src.get(n).push(e); }
  }
  for (const [n, a] of src) {
    if (a.length === 1) { n.from = a[0].d; continue; }
    for (const e of a) if (e.d !== n.d) e.side = (e.d + 2) % 4 === (n.d + 3) % 4 ? 0 : 1;
  }
  // трубы
  if (steamNets) for (const n of steamNets) for (const e of n.members) e.st = n.pool / n.members.length;
  const ports = new Map(), nodes = [];
  const find = n => { while (n.p !== n) n = n.p = n.p.p; return n; };
  for (const e of S.ents) {
    const ps = BUILD[e.type].ports; if (!ps) continue;
    e.nodes = {}; e.mask = 0;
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
  const by = new Map(); steamNets = [];
  for (const n of nodes) {
    const r = find(n); let s = by.get(r);
    if (!s) { by.set(r, s = {water: false, members: [], pool: 0, engines: 0, cap: 0}); steamNets.push(s); }
    n.net = s;
    if (n.e.type === 'pump') s.water = true;
  }
  for (const e of S.ents) {
    if (e.type === 'boiler') { e.wn = e.nodes.w.net; e.sn = e.nodes.s.net; }
    else if (e.type === 'engine') { e.sn = e.nodes.s.net; e.sn.engines++; } else continue;
    e.sn.members.push(e); e.sn.pool += e.st || 0; e.sn.cap += 600;
  }
  for (const n of steamNets) if (n.water) n.pool = 0;
  // провода: соединяем ближайшие столбы без лишних петель
  const poles = S.ents.filter(e => e.type === 'pole'), edges = []; S.wires = [];
  poles.forEach(p => { p.p = p; });
  for (let i = 0; i < poles.length; i++) for (let j = 0; j < i; j++) {
    const l = Math.hypot(poles[i].x - poles[j].x, poles[i].y - poles[j].y);
    if (l <= BUILD.pole.reach) edges.push([l, poles[i], poles[j]]);
  }
  edges.sort((a, b) => a[0] - b[0]);
  for (const [, a, b] of edges) { const x = find(a), y = find(b); if (x !== y) { x.p = y; S.wires.push([a, b]); } }
  for (const e of S.ents) e.net = null;
  nets = new Map();
  for (const p of poles) {
    const r = find(p); if (!nets.has(r)) nets.set(r, {users: [], engines: [], sat: r.lastSat || 0, need: 0, cap: 0, r});
    const n = p.net = nets.get(r), c = BUILD.pole.cover;
    for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) {
      const e = entAt(p.x + i, p.y + j); if (!e || e.net) continue;
      if (BUILD[e.type].electric) { e.net = n; n.users.push(e); } else if (e.type === 'engine') { e.net = n; n.engines.push(e); }
    }
  }
}
function tickPower() {
  for (const e of S.ents) if (e.type === 'boiler') {
    e.on = e.wn.water && !e.sn.water && e.sn.pool + 60 <= e.sn.cap && burn(e, 60);
    if (e.on) e.sn.pool += 60;
  } else if (e.type === 'engine') e.load = 0;
  for (const n of nets.values()) {
    let need = 0, cap = 0;
    for (const e of n.users) need += e.use || 0;
    for (const e of n.engines) { e.can = e.sn.water ? 0 : Math.min(BUILD.engine.power * DT, e.sn.pool / e.sn.engines); cap += e.can; }
    const r = cap ? Math.min(1, need / cap) : 0;
    for (const e of n.engines) { e.sn.pool -= e.can * r; e.load = e.can * r / (BUILD.engine.power * DT); }
    n.sat = need ? Math.min(1, cap / need) : cap > 0 ? 1 : 0; n.need = need * TPS; n.cap = cap * TPS;
    n.r.lastSat = n.sat;
  }
}
function burn(e, kj) {
  if (e.burn < kj) { if (!e.fuel || !e.fuel.n) return false; e.burn += FUEL(e.fuel.i); if (!--e.fuel.n) e.fuel = null; }
  e.burn -= kj; return true;
}
// Доля скорости, доступная сейчас: топливо или ток
function energy(e) {
  const b = BUILD[e.type], kj = b.kw * DT;
  if (b.burner) return burn(e, kj) ? 1 : 0;
  e.use = kj; return e.net ? e.net.sat : 0;
}

// ---------- машины ----------
function drillOut(e) {
  const [ox, oy] = rot(e.type, ...BUILD[e.type].out, e.d);
  return [e.x + ox + DX[e.d], e.y + oy + DY[e.d]];
}
function drillOre(e) {
  const a = BUILD[e.type].area, r = [];
  for (let j = -a; j < e.h + a; j++) for (let i = -a; i < e.w + a; i++) { const t = tile(e.x + i, e.y + j); if (t.ore) r.push([e.x + i, e.y + j, t.ore, t.amt]); }
  return r;
}
function tickDrill(e) {
  e.on = false;
  if (e.out) {
    const [x, y] = drillOut(e), t = entAt(x, y), i = e.out.i; let ok = false;
    if (t) {
      if (t.type === 'belt') { const s = laneFor(t, e.d, false); ok = beltPut(t, s, .5, i) || (t.d % 2 === e.d % 2 && beltPut(t, 1 - s, .5, i)); }
      else if (room(t, i) > 0) { put(t, i, 1); ok = true; }
    }
    if (ok && !--e.out.n) e.out = null;
  }
  e.stat = '';
  if (e.out && e.out.n >= 5) { e.stat = 'full'; return; }
  if (!e.tgt || !tile(e.tgt[0], e.tgt[1]).ore) {
    const o = drillOre(e).filter(q => !e.out || ORES[q[2]] === e.out.i);
    if (!o.length) { e.stat = e.out ? 'full' : 'empty'; e.tgt = null; return; }
    e.tgt = o[Math.floor(Math.random() * o.length)];
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += BUILD[e.type].rate * DT * v;
  if (e.prog >= 1) {
    if (e.out && ORES[tile(e.tgt[0], e.tgt[1]).ore] !== e.out.i) { e.tgt = null; e.prog = 1; return; }
    e.prog -= 1; const i = mineTile(e.tgt[0], e.tgt[1]); made(i, 1, 1); addOut(e, i, 1); e.tgt = null;
  }
}
function tickFurnace(e) {
  e.on = false; e.stat = '';
  if (!e.cur) {
    const s = e.in; if (!s || !s.n) { e.in = null; e.stat = 'input'; return; }
    const R = SMELT[s.i], c = s.i === 'stone' ? 2 : 1;
    if (s.n < c) { e.stat = 'input'; return; }
    if (e.out && (e.out.i !== R.out || e.out.n >= 100)) { e.stat = 'full'; return; }
    if (e.burn < 3 && !(e.fuel && e.fuel.n)) { e.stat = 'power'; return; }
    e.cur = s.i; if (!(s.n -= c)) e.in = null; e.prog = 0;
  }
  if (!energy(e)) { e.stat = 'power'; return; }
  const R = SMELT[e.cur]; e.on = true; e.prog += DT / R.t;
  // кирпич: 2 камня дают 1 кирпич
  if (e.prog >= 1) { addOut(e, R.out, 1); made(R.out, 1, 1); e.cur = null; e.prog = 0; }
}
function tickAsm(e) {
  e.on = false; e.stat = '';
  if (!e.rec) { e.stat = 'recipe'; return; }
  const R = RECIPES[e.rec];
  if (!e.cur) {
    if (e.out && e.out.n >= Math.max(10, R.n * 5)) { e.stat = 'full'; return; }
    for (const i in R.in) if ((e.inp[i] || 0) < R.in[i]) { e.stat = 'input'; return; }
    if (!e.net || !e.net.sat) { e.use = BUILD.assembler.kw * DT; e.stat = 'power'; return; }
    for (const i in R.in) e.inp[i] -= R.in[i];
    e.cur = true; e.prog = 0;
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += DT * BUILD.assembler.speed * v / R.t;
  if (e.prog >= 1) { addOut(e, e.rec, R.n); made(e.rec, R.n, 1); e.cur = false; e.prog = 0; }
}
function setRecipe(e, r) {
  if (e.rec === r) return;
  const c = contents(e); for (const i in c) give(i, c[i]);
  e.rec = r; e.inp = {}; e.out = null; e.cur = false; e.prog = 0;
}
function tickInserter(e) {
  const b = BUILD[e.type], back = (e.d + 2) % 4; e.stat = ''; e.on = false;
  const dst = entAt(e.x + DX[e.d], e.y + DY[e.d]);
  if (!e.hold && e.a <= 0) {
    const s = entAt(e.x + DX[back], e.y + DY[back]);
    if (!s) { e.stat = 'input'; return; }
    if (b.burner && (!e.fuel || e.fuel.n < 2)) {
      const f = takeOne(s, i => FUEL(i) && slotRoom(e.fuel, i, 5) > 0);
      if (f) put(e, f, 1);
    }
    if (b.burner ? e.burn < 4 && !e.fuel : !e.net || !e.net.sat) { e.stat = 'power'; if (!b.burner) e.use = b.kw * DT; return; }
    if (!dst) { e.stat = 'target'; return; }
    e.hold = takeOne(s, i => dst.type === 'belt' || room(dst, i) > 0);
    if (!e.hold) { e.stat = 'input'; return; }
  }
  if (e.hold && e.a >= 1) {
    if (dst && (dst.type === 'belt' ? beltPut(dst, laneFor(dst, e.d, true), .5, e.hold) : room(dst, e.hold) > 0 && (put(dst, e.hold, 1), true))) e.hold = null;
    else { e.stat = 'full'; return; }
  }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; const st = DT / b.half * v;
  e.a = e.hold ? Math.min(1, e.a + st) : Math.max(0, e.a - st);
}

function tick() {
  if (dirty) rebuild();
  S.t++;
  for (const e of S.ents) {
    if (BUILD[e.type].electric) e.use = 0;
    switch (e.type) {
      case 'belt': tickBelt(e); break;
      case 'burner_drill': case 'drill': tickDrill(e); break;
      case 'furnace': tickFurnace(e); break;
      case 'assembler': tickAsm(e); break;
      case 'burner_inserter': case 'inserter': tickInserter(e); break;
    }
  }
  tickPower();
  const q = S.queue[0];
  if (q && (q.left -= DT) <= 0) { S.queue.shift(); for (const i in q.get) give(i, q.get[i]); for (const i in q.mk) made(i, q.mk[i]); }
  if (S.t % 15 === 0 && S.goal < GOALS.length && GOALS[S.goal][1]()) S.goal++;
}

// ---------- новая игра, сохранение, загрузка ----------
function resetWorld() { grid = new Map(); chunks = new Map(); cells = new Map(); nets = new Map(); steamNets = null; dirty = true; start = startPatches(); }
function newGame(seed) {
  S = {seed: seed ?? Math.floor(Math.random() * 1e9), t: 0, ents: [], wires: [], inv: {burner_drill: 1, furnace: 1, iron_plate: 8, wood: 2}, made: {}, auto: {}, queue: [], mined: new Map(), goal: 0, mode: S?.mode || 1, wreck: true, cam: {x: 0, y: 0, z: 34}};
  resetWorld(); S.me = {...freeSpot(.5, .5), fx: 0, fy: 1};
}
const KEEP = ['type', 'x', 'y', 'd', 'fuel', 'burn', 'prog', 'in', 'out', 'rec', 'inp', 'hold', 'a', 'cur', 'inv', 'st'];
function saveData() {
  if (steamNets) for (const n of steamNets) for (const e of n.members) e.st = Math.round(n.pool / n.members.length);
  const ents = S.ents.map(e => {
    const o = {}; for (const k of KEEP) if (e[k] !== undefined && e[k] !== null) o[k] = typeof e[k] === 'number' ? Math.round(e[k] * 1e3) / 1e3 : e[k];
    if (e.l && (e.l[0].length || e.l[1].length)) o.l = e.l.map(l => l.map(q => [q.i, Math.round(q.p * 1e3) / 1e3]));
    return o;
  });
  const {seed, t, inv, made, auto, queue, goal, cam, mode, me, wreck} = S;
  return JSON.stringify({v: 1, at: Date.now(), seed, t, inv, made, auto, queue, goal, cam, mode, wreck, me: {x: me.x, y: me.y, fx: me.fx, fy: me.fy}, mined: [...S.mined], ents});
}
function loadData(str) {
  const o = JSON.parse(str); if (o.v !== 1) throw new Error('version');
  S = {...o, wires: [], mined: new Map(o.mined), ents: []};
  resetWorld();
  for (const s of o.ents) {
    if (!BUILD[s.type]) continue;
    const e = Object.assign(newEnt(s.type, s.x, s.y, s.d), s);
    if (s.type === 'belt') e.l = (s.l || [[], []]).map(l => l.map(([i, p]) => ({i, p})));
    attach(e); S.ents.push(e);
  }
  if (o.wreck === undefined) { S.wreck = true; for (const e of S.ents) if (e.x < WRECK.x + WRECK.w && e.x + e.w > WRECK.x && e.y < WRECK.y + WRECK.h && e.y + e.h > WRECK.y) S.wreck = false; }
  S.mode = o.mode || 1;      // в старых сохранениях персонажа не было
  S.me = o.me || {...freeSpot(S.cam.x, S.cam.y), fx: 0, fy: 1};
}
