'use strict';
// Уран, тепло, реакторы и радар. Без рисования и интерфейса.
const URAN = 5, COLD = 15, HOT = 1000, STEAMY = 500, CELLTIME = 200, HEATCAP = {reactor: 10000, heat_pipe: 1000, exchanger: 1000};      // кДж на градус
let heatNets = [];

// ---------- месторождения: отдельная сетка, чтобы старые карты не изменились ----------
function uraniumAround(x, y) {
  const a = Math.floor(x / 220), b = Math.floor(y / 220), r = [firstUranium()];
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const k = `u${a + i},${b + j}`; let p = cells.get(k);
    if (p === undefined) { const X = (a + i + .2 + .6 * hash(a + i, b + j, 301)) * 220, Y = (b + j + .2 + .6 * hash(a + i, b + j, 302)) * 220, d = Math.hypot(X, Y); p = d > 230 && hash(a + i, b + j, 303) < .5 ? {t: URAN, x: X, y: Y, r: (5 + 3 * hash(a + i, b + j, 304)) * oreSpan(), rich: (900 + d * 3) * gen('or')} : null; cells.set(k, p); }
    if (p) r.push(p);
  }
  return r;
}
function firstUranium() {
  let f = cells.get('u'); if (f) return f;
  const a0 = hash(4, 4, 305) * 6.283; let best = null, bs = 1e9;
  for (let i = 0; i < 16; i++) {      // место без воды и подальше от других руд
    const x = Math.cos(a0 + i * 2.4) * (104 + i), y = Math.sin(a0 + i * 2.4) * (104 + i); let s = i * .01;
    for (let q = -4; q < 5; q += 4) for (let p = -4; p < 5; p += 4) if (waterField(x + p, y + q) > -.03) s += 1;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = patch(Math.floor(x / CELL) + p, Math.floor(y / CELL) + q); if (o) s += Math.max(0, o.r + 7 - Math.hypot(o.x - x, o.y - y)) * .4; }
    if (s < bs) { bs = s; best = {t: URAN, x, y, r: 6, rich: 1200 * gen('or')}; }
  }
  cells.set('u', best); return best;
}

// ---------- тепло: вся связанная сеть одной температуры ----------
const isHeat = e => !!e && !!HEATCAP[e.type];
function heatBack(e) { const [a, b] = rot(e.type, 1, 1, e.d), k = (e.d + 2) % 4; return [e.x + a + DX[k], e.y + b + DY[k]]; }      // задняя сторона теплообменника
function heatLinksOf(e) {
  if (e.type === 'exchanger') { const q = entAt(...heatBack(e)); return isHeat(q) && (q.type !== 'exchanger') ? [q] : []; }
  const r = new Set(), see = (x, y) => { const q = entAt(x, y); if (!isHeat(q) || q === e) return; if (q.type === 'exchanger') { const [a, b] = heatBack(q); if (entAt(a, b) !== e) return; } r.add(q); };
  for (let i = 0; i < e.w; i++) { see(e.x + i, e.y - 1); see(e.x + i, e.y + e.h); } for (let j = 0; j < e.h; j++) { see(e.x - 1, e.y + j); see(e.x + e.w, e.y + j); } return [...r];
}
function syncHeat() { for (const n of heatNets) for (const e of n.ents) e.temp = n.T; }
function heatRebuild() {
  syncHeat(); heatNets = []; const all = S.ents.filter(isHeat); for (const e of all) e.hn = null;
  for (const e of all) if (!e.hn) {
    const n = e.hn = {ents: [e], cap: 0, T: COLD}; heatNets.push(n); let sum = 0;
    for (let i = 0; i < n.ents.length; i++) { const o = n.ents[i], c = HEATCAP[o.type]; n.cap += c; sum += c * (o.temp ?? COLD); for (const q of heatLinksOf(o)) if (!q.hn) { q.hn = n; n.ents.push(q); } }
    n.T = sum / n.cap;
  }
  for (const e of all) if (e.type === 'heat_pipe') { e.mask = 0; for (let q = 0; q < 4; q++) { const o = entAt(e.x + DX[q], e.y + DY[q]); if (o && heatLinksOf(e).includes(o)) e.mask |= 1 << q; } }
  const rs = all.filter(e => e.type === 'reactor'); for (const e of rs) e.nb = rs.filter(q => (q.x === e.x && Math.abs(q.y - e.y) === 5) || (q.y === e.y && Math.abs(q.x - e.x) === 5));
}
const reactorPower = e => 40000 * (1 + (e.nb || []).filter(q => q.on).length);
function tickReactor(e) {
  e.stat = '';
  if (!(e.burn > 0)) {
    if (e.out && e.out.n >= 50) { e.on = false; e.stat = 'full'; return; }
    if (!e.cell || !e.cell.n) { e.on = false; e.stat = 'cell'; return; }
    if (!--e.cell.n) e.cell = null; usedUp('fuel_cell', 1); e.burn = CELLTIME;
  }
  e.on = true; e.burn -= DT; e.hn.T = Math.min(HOT, e.hn.T + reactorPower(e) * DT / e.hn.cap);
  if (e.burn <= 1e-6) { e.burn = 0; addOut(e, 'spent_cell', 1); made('spent_cell', 1, 1); }
}
const EXCH = 10000;      // кВт
function tickExchanger(e) {
  const n = e.hn, kj = EXCH * DT; e.on = false;
  e.stat = !hasWater(e.wn) ? 'water' : e.sn.water || e.sn.mix ? 'wet' : n.T < STEAMY ? 'cold' : e.sn.pool + kj > e.sn.cap ? 'full' : ''; if (e.stat) return;
  e.on = true; e.sn.pool += kj; n.T -= kj / n.cap;
}
// Наибольшая мощность двигателя или турбины: горячий пар раскрывает турбину полностью
const topPower = e => e.type === 'turbine' ? e.sn && e.sn.hot ? 5820 : 1800 : 900;

// ---------- радар: сразу видит рядом, дальние участки открывает по одному ----------
function tickRadar(e) {
  const v = energy(e); e.on = v > 0; e.stat = v ? '' : 'power'; if (!v) return;
  const a = Math.floor((e.x + 1) / CH), b = Math.floor((e.y + 1) / CH), open = (x, y) => { S.seen.add(K(x, y)); settle(Math.floor(x / 2), Math.floor(y / 2)); };
  if (!e.near) { e.near = 1; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) open(a + i, b + j); }
  if ((e.prog = (e.prog || 0) + DT * v / 33.3) < 1) return; e.prog = 0; let best = null, bd = 1e9;
  for (let j = -14; j < 15; j++) for (let i = -14; i < 15; i++) { const d = Math.hypot(i, j); if (d < bd && !S.seen.has(K(a + i, b + j))) { bd = d; best = [a + i, b + j]; } } if (best) open(...best); e.done = !best;
}
const handOre = t => t.ore && t.ore !== URAN;      // уран руками не взять
