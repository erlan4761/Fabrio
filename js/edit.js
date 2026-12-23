'use strict';
// Действия игрока с постройками: с записью для отмены и с копированием рецепта. Без рисования и интерфейса.
const hist = {of: null, list: [], open: false};      // list: шаги; в шаге всё, что сделано одним движением пальца
const ATONCE = 50;
function undoSteps() { if (hist.of !== S) { hist.of = S; hist.list = []; hist.open = false; } return hist.list; }
const newStep = () => { hist.open = false; };
function note(r) {
  const l = undoSteps(); if (!hist.open) { l.push([]); hist.open = true; if (l.length > ATONCE) l.shift(); }
  l[l.length - 1].push(r);
}
const at = (x, y) => [x + .5, y + .5], midOf = e => [e.x + e.w / 2, e.y + e.h / 2];

function doPlace(type, x, y, d) {
  if (isFloor(type)) { let ok = 0, why = null; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const w = putFloor(type, x + i, y + j); if (!w) ok++; else if (!i && !j) why = w; else if (/^Законч/.test(w)) why = why || w; } if (ok) events.sfx('place', x + 1, y + 1, 1); return ok ? null : why || 'Здесь не положить'; }
  if (isAuto(type)) { const why = putCar(type, x, y); if (!why) events.sfx('place', x + 1, y + 1, 3); return why; }
  if (isCar(type)) { const why = addCar(type, x, y); if (!why) events.sfx('place', x + 1, y + 1, 3); return why; }
  const old = entAt(x, y), was = old && {type: old.type, d: old.d}, why = place(type, x, y, d); if (why) return why;
  const e = entAt(x, y);
  if (old === e) { if (was.d !== e.d) { note({k: 'turn', type, x, y, d: was.d}); events.sfx('turn', ...at(x, y)); } return null; }
  note({k: 'place', type, x: e.x, y: e.y, d: e.d, was: was || null}); events.sfx('place', ...midOf(e), e.w); return null;
}
function doRemove(e) {
  if (e === flight) return 'Ракета уже взлетает';
  if (e.type === 'rail' && taken(e.x, e.y)) return 'По этим рельсам идёт поезд';
  { const c = contents(e); c[e.type] = (c[e.type] || 0) + 1; if (!bagFits(c)) return FULLBAG; }
  if (e.nodes) { if (dirty) rebuild(); syncFluids(); }       // запомнить, сколько жидкости было внутри
  const s = JSON.parse(JSON.stringify(packEnt(e))); delete s.st;
  note({k: 'remove', type: e.type, x: e.x, y: e.y, s, links: linksOf(e)}); events.sfx('remove', ...midOf(e), e.w); removeEnt(e); return null;
}
function doRotate(e) {
  if (dirty) rebuild();
  const r = {k: 'turn', type: e.type, x: e.x, y: e.y, d: e.d, io: e.io}, why = rotateEnt(e); if (why) return why;
  if (e.d !== r.d) { note(r); events.sfx('turn', ...midOf(e)); } return null;
}
function doRecipe(e, r) {
  if (e.rec === r) return false;
  note({k: 'recipe', type: e.type, x: e.x, y: e.y, rec: e.rec}); delete e.will; setRecipe(e, r); events.sfx('set', ...midOf(e)); return true;
}

// ---------- копирование рецепта ----------
const canMake = (type, r) => isAsm(type) && type !== 'silo' && !!RECIPES[r] && unlocked(r) && madeIn(r) === KD(type) && (!(RECIPES[r].fin || RECIPES[r].fout) || !!BUILD[type].ports);
function pasteRecipe(e, r) {
  if (!isAsm(e.type) || e.type === 'silo') return 'У этой постройки нет рецепта';
  if (!canMake(e.type, r)) return `${ITEMS[e.type].n} так не умеет: ${nameOf(r).toLowerCase()}`;
  doRecipe(e, r); return null;
}

// ---------- отмена ----------
// Вернуть снесённое. Содержимое ушло в инвентарь, поэтому забираем его оттуда; если его уже потратили, вернутся только настройки
function restore(s) {
  const why = place(s.type, s.x, s.y, s.d); if (why) return why;
  const e = entAt(s.x, s.y), full = unpackEnt(s), need = contents(full);
  if (Object.keys(need).every(i => (S.inv[i] || 0) >= need[i])) {
    for (const i in need) S.inv[i] -= need[i];
    for (const k of [...KEEP, 'l', 'sub']) if (full[k] !== undefined) e[k] = full[k];
  } else { for (const k of ['rec', 'io', 'hp', 'd']) if (full[k] !== undefined) e[k] = full[k]; for (const i of full.mods || []) addMod(e, i); }
  dirty = true; return null;
}
function undoOne(r) {
  if (/floor/.test(r.k)) return undoFloor(r);
  if (r.k === 'link') return undoLink(r);
  if (r.k === 'remove') { const why = restore(r.s); if (!why && r.links && r.links.length) { S.wish.push(...r.links); dirty = true; } return why; }
  if (r.k === 'ghost') { const g = S.ghosts.get(K(r.x, r.y)); if (g && g.type === r.type && !g.bot) S.ghosts.delete(K(r.x, r.y)); return null; }
  if (r.k === 'car') { const t = S.trains.find(q => q.id === r.id); if (t && t.v) return 'Поезд уже едет'; if (t) { const k = r.type === 'loco' ? 0 : t.cars.map(c => c.type).lastIndexOf(r.type); if (k >= 0) dropCar(t, k); } return null; }
  const e = entAt(r.x, r.y); if (!e || e.type !== r.type || e.x !== r.x || e.y !== r.y) return null;      // этой постройки уже нет
  if (r.k === 'recipe') setRecipe(e, r.rec);
  else if (r.k === 'con') { if (taken(e.x, e.y)) return 'По этим рельсам идёт поезд'; e.con = r.con; dirty = true; }
  else if (r.k === 'place') { if (e === flight) return 'Ракета уже взлетает'; if (e.type === 'rail' && taken(e.x, e.y)) return 'По этим рельсам идёт поезд'; if (r.was) return place(r.was.type, r.x, r.y, r.was.d); removeEnt(e); }
  else if (r.k === 'turn') {
    if (dirty) rebuild();
    if (KD(e.type) === 'under' && e.pair) { if (e.d !== r.d) rotateEnt(e); return null; }
    const d = e.d; detach(e); e.d = r.d; const why = cantPlace(e.type, e.x, e.y, r.d); if (why) e.d = d; attach(e); if (why) return why;
    if (r.io) e.io = r.io;
  }
  return null;
}
// near(x, y, w, h) проверяет, дотянется ли персонаж. Возвращает {n: сколько отменено, why: что помешало}
function undo(near) {
  const l = undoSteps(), g = l[l.length - 1]; let n = 0, why = null; newStep(); if (!g) return {n, why: 'Отменять нечего'};
  while (g.length) {
    const r = g[g.length - 1], [w, h] = dims(r.type, r.s ? r.s.d : r.d || 0);
    if (near && !near(r.x, r.y, w, h)) { why = 'far'; break; }
    if ((why = undoOne(r))) break;
    g.pop(); n++;
  }
  if (!g.length) l.pop(); return {n, why};
}
