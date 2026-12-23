'use strict';
// Нефтяные поля, жидкости в трубах, вышка и рецепты с жидкостями. Без рисования и интерфейса.
const OILCELL = 110, isAsm = t => /^assembler|^chem|^refinery|^silo|^centrifuge/.test(t), madeIn = i => RECIPES[i].by || 'assembler';
const nameOf = i => (ITEMS[i] || FLUIDS[i] || RECIPES[i]).n2 || (ITEMS[i] || FLUIDS[i] || RECIPES[i]).n;

// ---------- скважины ----------
function wellsAround(cx, cy, n, s, rich) {
  const r = [], X = Math.floor(cx / CH), Y = Math.floor(cy / CH);
  for (let i = 0; i < n * 3 && r.length < n; i++) {
    const a = hash(X * 7 + i, Y * 5 + s, 201) * 6.283, d = 1 + 11 * hash(X * 7 + i, Y * 5 + s, 202);
    const snap = v => { const c = Math.floor(v / CH); return c * CH + Math.max(2, Math.min(CH - 3, mod(Math.floor(v), CH))); };     // подальше от края участка карты
    const x = snap(cx + Math.cos(a) * d), y = snap(cy + Math.sin(a) * d);
    if (r.some(w => Math.abs(w.x - x) < 5 && Math.abs(w.y - y) < 5)) continue;
    let ok = true; for (let q = -1; q < 3; q++) for (let p = -1; p < 3; p++) if (waterField(x + p, y + q) > -.03) ok = false;
    const u = Math.floor(x / CELL), v = Math.floor(y / CELL), near = start.slice(0, 4); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = patch(u + p, v + q); if (o) near.push(o); }
    if (ok && near.every(o => Math.hypot(o.x - x, o.y - y) > o.r + 5)) r.push({x, y, y0: Math.round(rich * (.7 + .8 * hash(x, y, 203)))});
  }
  return r;
}
function oilField(a, b) {
  const k = `o${a},${b}`; let f = cells.get(k); if (f) return f;
  const x = (a + .2 + .6 * hash(a, b, 204)) * OILCELL, y = (b + .2 + .6 * hash(a, b, 205)) * OILCELL, d = Math.hypot(x, y);
  f = d < 140 || hash(a, b, 206) > .55 ? [] : wellsAround(x, y, 2 + Math.floor(hash(a, b, 207) * 4 + d / 700), 1, (110 + d * .25) * gen('or'));
  cells.set(k, f); return f;
}
function firstField() {          // первое поле всегда недалеко от обломков
  let f = cells.get('o'); if (f) return f; f = [];
  for (let i = 0; i < 24 && f.length < 4; i++) { const a = hash(3, 3, 208) * 6.283 + i * 2.4, g = wellsAround(Math.cos(a) * (72 + i), Math.sin(a) * (72 + i), 5, 2, 130 * gen('or')); if (g.length > f.length) f = g; }
  cells.set('o', f); return f;
}
function wellsIn(cx, cy) {
  const a = Math.floor(cx * CH / OILCELL), b = Math.floor(cy * CH / OILCELL), r = [...firstField()];
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) r.push(...oilField(a + i, b + j));
  return r.filter(w => Math.floor(w.x / CH) === cx && Math.floor(w.y / CH) === cy);
}
const wellAt = (x, y) => chunkAt(Math.floor(x / CH), Math.floor(y / CH)).wells.find(w => w.x === x && w.y === y);
const wellNear = (x, y, r) => { for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { const w = wellAt(x + p, y + q); if (w) return w; } return null; };
// Дебит в процентах: 100% даёт 10 нефти в секунду, каждые 300 качаний отнимают 1%, но не ниже пятой части
const wellYield = w => Math.max(w.y0 * .2, 20, w.y0 - (S.wells.get(K(w.x, w.y)) || 0) / 300);

// ---------- жидкости ----------
// Вся жидкость сети труб общая. Вода от насоса бесконечна, поэтому её не храним
const nodeCap = n => n.e.type === 'tank' ? 25000 : n.e.type === 'drill' ? 200 : /^pipe/.test(n.e.type) ? 100 : /^[io]\d/.test(n.f) ? 200 : 0;
function syncFluids() {          // разложить содержимое сетей по постройкам, чтобы пережить перестройку и сохранение
  if (steamNets) for (const s of steamNets) if (!s.mix && s.lcap) for (const n of s.nodes) {
    const v = s.liq && !s.water ? s.vol * nodeCap(n) / s.lcap : 0;
    if (v > .001) (n.e.fl = n.e.fl || {})[n.f] = [s.liq, v]; else if (n.e.fl) { delete n.e.fl[n.f]; if (!Object.keys(n.e.fl).length) delete n.e.fl; }
  }
}
function buildFluids() {
  for (const s of steamNets) {
    const has = new Set(); s.vol = s.lcap = 0; s.liq = s.mix = null;
    for (const n of s.nodes) { s.lcap += nodeCap(n); const q = n.e.fl && n.e.fl[n.f]; if (q) { has.add(q[0]); s.liq = q[0]; s.vol += q[1]; } }
    if (s.water) has.add('water'); if (s.members.length && s.liq) has.add('steam');
    if (has.size > 1) s.mix = [...has]; else if (s.water) s.liq = 'water';
  }
}
function flushNet(s) { for (const n of s.nodes) if (n.e.fl) delete n.e.fl[n.f]; s.vol = 0; s.liq = s.mix = null; dirty = true; }
const portNets = (e, c) => Object.keys(e.nodes || {}).filter(k => k[0] === c).map(k => e.nodes[k].net);
// Пар хранится в сети как энергия: единица пара это 30 кДж
const findFluid = (e, f, n) => portNets(e, 'i').find(s => f === 'steam' ? s && s.members.length && !s.mix && !s.water && s.pool >= n * 30 : s && !s.mix && s.liq === f && (s.water || s.vol >= n));
const roomFor = (s, f, n) => s && !s.mix && !s.water && !s.members.length && (!s.liq || s.liq === f || s.vol < .01) && s.vol + n <= s.lcap;
const OUTPORT = {heavy: 'o0', light: 'o1', gas: 'o2'};
function outNet(e, f, n, used) {      // у нефтезавода у каждой жидкости свой выход, у химзавода подходит любой
  if (e.type === 'refinery') { const s = e.nodes[OUTPORT[f]].net; return roomFor(s, f, n) ? s : null; }
  const l = portNets(e, 'o').filter(s => roomFor(s, f, n)); return l.find(s => s.liq === f && s.vol > .01) || l.find(s => s.nodes.length > 1) || l[0] || null;
}
const takePipe = (s, n) => { s.vol -= n; if (s.vol < .01) { s.vol = 0; s.liq = null; } };
const addFluid = (s, f, n) => { s.liq = f; s.vol += n; };
const lacks = e => Object.keys(RECIPES[e.rec].fin || {}).filter(f => !findFluid(e, f, RECIPES[e.rec].fin[f]));
const blocked = e => Object.keys(RECIPES[e.rec].fout || {}).filter(f => !outNet(e, f, RECIPES[e.rec].fout[f]));
function takeFluids(e, fin) { for (const f in fin) { usedUp(f, fin[f]); const s = findFluid(e, f, fin[f]); if (f === 'steam') { s.pool -= fin[f] * 30; continue; } if (!s.water) { s.vol -= fin[f]; if (s.vol < .01) { s.vol = 0; s.liq = null; } } } }
function tickPumpjack(e) {
  e.on = false; e.stat = ''; const w = wellAt(e.x + 1, e.y + 1); if (!w || !e.nodes) { e.stat = 'empty'; return; }
  const s = e.nodes.o0.net, n = wellYield(w) / 10;
  if (!roomFor(s, 'crude', Math.min(n, 1))) { e.stat = 'full'; return; }
  const v = energy(e); if (!v) { e.stat = 'power'; return; }
  e.on = true; e.prog += DT * v * modEff(e).speed; if (e.prog < 1) return;
  e.prog -= 1; const k = K(w.x, w.y), got = Math.min(n * yieldOf(e), s.lcap - s.vol); S.wells.set(k, (S.wells.get(k) || 0) + 1); addFluid(s, 'crude', got); made('crude', got, 1);
}
// Есть ли в сети вода: от берегового насоса она бесконечна, а перекачанная тратится
const hasWater = s => !!s && !s.mix && (s.water || (s.liq === 'water' && s.vol >= 4)), drink = (s, n) => { if (!s.water) takePipe(s, n); };
// Насос для труб: с одного конца берёт, на другой отдаёт. Конец у рельсов цепляется к стоящему вагону-цистерне
const TANKER = 50000;
function moverEnd(e, k) {
  const [lx, ly, pd] = BUILD.mover.ports[k], [x, y] = rot(e.type, lx, ly, e.d), d = (pd + e.d) % 4, c = docked.get(K(e.x + x + DX[d], e.y + y + DY[d]));
  if (c && c.type === 'tanker') return {car: c, liq: c.vol > 0 ? c.liq : null, vol: c.vol || 0, cap: TANKER}; const s = e.nodes && e.nodes[k ? 'o0' : 'i0'].net; if (!s || s.mix || s.members.length) return null; return {net: s, liq: s.liq, vol: s.water ? 1e9 : s.vol, cap: s.water ? 0 : s.lcap};
}
function tickMover(e) {
  e.on = false; e.stat = ''; const a = moverEnd(e, 0), b = moverEnd(e, 1); if (!a || !a.liq || a.vol < .01) { e.stat = 'input'; return; }
  if (!b || (b.liq && b.liq !== a.liq && b.vol > .01) || b.cap - b.vol < .01) { e.stat = 'full'; return; }
  const v = energy(e); if (!v) { e.stat = 'power'; return; } const n = Math.min(40 * v, a.vol, b.cap - b.vol); e.on = true;
  if (a.car) { a.car.vol -= n; if (a.car.vol < .01) { a.car.vol = 0; a.car.liq = null; } } else if (!a.net.water) takePipe(a.net, n);
  if (b.car) { b.car.liq = a.liq; b.car.vol = b.vol + n; } else addFluid(b.net, a.liq, n);
}
