'use strict';
// Предел инвентаря и планировщик улучшений. Без рисования и интерфейса.
// Лишнее никогда не пропадает: если переполнило что-то неизбежное, предметы остаются, но взять ещё нельзя, пока не освободится место
const BAG = 80, BAGMORE = {modular_armor: 10, power_armor: 20, power_armor2: 30}, FULLBAG = 'Инвентарь полон, освободите место';
const bagSize = () => BAG + (S.tech.toolbelt ? 10 : 0) + (BAGMORE[worn()] || 0);
const cellsOf = (i, n) => n > 0 ? Math.ceil(n / ITEMS[i].stack) : 0;
function bagUsed() { let a = 0; for (const i in S.inv) if (ITEMS[i]) a += cellsOf(i, S.inv[i]); return a; }
// Сколько ещё таких предметов поместится
function bagRoom(i) { if (S.creative) return 1e9; const st = ITEMS[i].stack, n = S.inv[i] || 0; return cellsOf(i, n) * st - n + Math.max(0, bagSize() - bagUsed()) * st; }
function bagFits(o) { if (S.creative) return true; let more = 0; for (const i in o) more += cellsOf(i, (S.inv[i] || 0) + o[i]) - cellsOf(i, S.inv[i] || 0); return more <= 0 || bagUsed() + more <= bagSize(); }

// ---------- планировщик улучшений ----------
// S.ups: что во что превращать. Нет записи — лучшее из открытого; '' — не трогать
const UPS = {belt: ['Конвейеры, туннели и разделители', ['belt', 'fast_belt', 'express_belt']], inserter: ['Манипуляторы', ['inserter', 'fast_inserter', 'bulk_inserter'], ['burner_inserter'], 1], furnace: ['Печи', ['furnace', 'steel_furnace']], assembler: ['Сборочные автоматы', ['assembler', 'assembler2', 'assembler3']], chest: ['Сундуки', ['chest', 'iron_chest', 'steel_chest'], [], -1], pole: ['Столбы', ['pole', 'medium_pole'], [], -1]};
function upGoal(f) { if (S.ups[f] !== undefined) return S.ups[f] && unlocked(S.ups[f]) ? S.ups[f] : null; const [, l, , top = 9] = UPS[f]; for (let k = Math.min(top, l.length - 1); k > 0; k--) if (unlocked(l[k])) return l[k]; return null; }
function upFor(e) {
  const m = e.type.match(/^(fast_|express_)?(belt|under|splitter)$/); let t = null;
  if (m) { const g = upGoal('belt'); t = g && g.replace('belt', m[2]); } else for (const f in UPS) if (f !== 'belt' && (UPS[f][1].includes(e.type) || UPS[f][2]?.includes(e.type))) t = upGoal(f);
  return !t || t === e.type || !unlocked(t) || (e.rec && !canMake(t, e.rec)) ? null : t;
}
// Рядом меняет сразу, остальное отмечает для роботов
function upgrade(list) {
  const r = {n: 0, ghosts: 0, lack: {}};
  for (const e of [...list]) {
    const t = upFor(e); if (!t) continue;
    if (distRect(e.x, e.y, e.w, e.h) <= REACH && S.inv[t] > 0) { const g = S.ghosts.get(K(e.x, e.y)); if (!doPlace(t, e.x, e.y, e.d)) { if (g && g.type === t) S.ghosts.delete(ghostKey(g)); r.n++; continue; } }
    if (cantPlace(t, e.x, e.y, e.d)) continue; if (!(S.inv[t] > 0)) r.lack[t] = 1; addGhost({type: t, x: e.x, y: e.y, d: e.d, ...(e.io ? {io: e.io} : {})}); note({k: 'ghost', type: t, x: e.x, y: e.y, d: e.d}); r.ghosts++;
  }
  return r;
}
// ---------- быстрая панель ----------
// S.pins: закреплённые постройки. Они стоят первыми и не пропадают с панели, даже когда закончились
const MAXPINS = 12, pinnable = i => !!(BUILD[i] || WIRE[i]);
function pin(i) { const k = S.pins.indexOf(i); if (k >= 0) { S.pins.splice(k, 1); return null; } if (!pinnable(i)) return 'На панель ставят только постройки'; if (S.pins.length >= MAXPINS) return 'Закрепить можно не больше ' + MAXPINS; S.pins.push(i); return null; }
const packSave = () => ({ups: S.ups, pins: S.pins});
function packInit(o) { S.ups = o.ups || {}; S.pins = (o.pins || []).filter(pinnable); }
