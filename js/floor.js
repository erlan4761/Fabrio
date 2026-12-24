'use strict';
// Дорожки и насыпь: покрытие клеток под постройками. Без рисования и интерфейса.
const FLOORS = {brick: 1.3, concrete: 1.4, refined: 1.5, hazard: 1.4, rhazard: 1.5, landfill: 1};      // во сколько раз быстрее по ним идти
const isFloor = t => t in FLOORS;
function floorInit(o) { S.floor = new Map(o.floor || []); S.fill = new Set(o.fill || []); }
const floorSave = () => ({floor: [...S.floor], fill: [...S.fill]});
const floorAt = (x, y) => S.floor.get(K(x, y)), paceAt = (x, y) => S.floor.size && FLOORS[S.floor.get(K(Math.floor(x), Math.floor(y)))] || 1;
function floorWhy(type, x, y) {
  const wet = tile(x, y).water, e = entAt(x, y);
  if (type === 'landfill') return !wet ? 'Насыпь кладут на воду' : e ? 'Здесь стоит насос' : null;
  return wet ? 'На воде нужна насыпь' : tile(x, y).tree === CLIFF ? NOCLIFF : inWreck(x, y) ? 'Здесь лежат обломки модуля' : nestGrid.has(K(x, y)) ? 'Здесь гнездо жуков' : floorAt(x, y) === type ? 'Здесь это уже лежит' : null;
}
// Насыпь сглаживает берег на несколько клеток вокруг, поэтому перерисовываются и соседние куски карты
function redraw(x, y) { const l = new Set(); for (let j = -4; j < 5; j += 4) for (let i = -4; i < 5; i += 4) l.add(tile(x + i, y + j).c); for (const c of l) { c.map = c.nt = undefined; events.chunk(c); } }
function wetTile(x, y, on) { const t = tile(x, y); t.c.water[t.n] = on ? 1 : 0; if (on) S.fill.delete(K(x, y)); else S.fill.add(K(x, y)); redraw(x, y); }
// Покрытие меняется только здесь: рисунку руды поверх него нужно знать об этом
function setFloor(x, y, t) { if (t) S.floor.set(K(x, y), t); else S.floor.delete(K(x, y)); tile(x, y).c.over = null; }
function putFloor(type, x, y) {
  const why = floorWhy(type, x, y); if (why) return why; if (!(S.inv[type] > 0)) return 'Закончилось: ' + ITEMS[type].n.toLowerCase();
  S.inv[type]--; const was = floorAt(x, y) || null;
  if (type === 'landfill') wetTile(x, y, false); else { chop(x, y); if (was) give(was, 1); setFloor(x, y, type); }
  note({k: 'floor', type, x, y, was}); return null;
}
function takeFloor(x, y) { const t = floorAt(x, y); if (!t) return false; setFloor(x, y); give(t, 1); note({k: 'unfloor', type: t, x, y}); return true; }
function undoFloor(r) {
  const k = K(r.x, r.y);
  if (r.k === 'unfloor') { if (!S.floor.has(k) && S.inv[r.type] > 0) { S.inv[r.type]--; setFloor(r.x, r.y, r.type); } return null; }
  if (r.type === 'landfill') { if (!S.fill.has(k)) return null; if (entAt(r.x, r.y) || S.floor.has(k)) return 'На насыпи уже что-то стоит'; if (Math.hypot(r.x + .5 - S.me.x, r.y + .5 - S.me.y) < 1.2) return 'Отойдите с насыпи'; wetTile(r.x, r.y, true); give('landfill', 1); return null; }
  if (S.floor.get(k) !== r.type) return null; setFloor(r.x, r.y); give(r.type, 1); if (r.was && S.inv[r.was] > 0) { S.inv[r.was]--; setFloor(r.x, r.y, r.was); } return null;
}
// Ворота сами открываются перед персонажем и машиной
function tickGate(e) { if (S.t % 3) return; e.guest = false; eachMate(() => { const c = driven(); if (Math.hypot(e.x + .5 - S.me.x, e.y + .5 - S.me.y) < (c ? 4 + Math.abs(c.v) * .4 : 3)) e.guest = true; }); e.open = e.guest || e.yes === true; }
