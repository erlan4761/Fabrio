'use strict';
// Учёт для графиков: сколько сделано, потрачено и сколько тока взято. Без рисования и интерфейса.
// Четыре лестницы по 60 отсчётов: секунда, 10 секунд, минута, 10 минут.
const STEP = [1, 10, 60, 600], SHOTS = 60, SPANN = ['1 мин', '10 мин', '1 ч', '10 ч'];
const blank = () => ({m: {}, u: {}, e: {}, s: {}, n: 0, c: 0, k: 0});      // сделано, потрачено, ток по машинам, источники, спрос и предел тока, число секунд
let nowStat = blank();
const plus = (o, i, n) => { o[i] = (o[i] || 0) + n; }, usedUp = (i, n) => plus(nowStat.u, i, n);
function statInit(o) { nowStat = blank(); S.hist = STEP.map((_, k) => o.hist && o.hist[k] ? unfold(o.hist[k]) : []); S.half = STEP.map(blank); }
function blend(a, b) { for (const g of ['m', 'u', 'e', 's']) for (const i in b[g]) plus(a[g], i, b[g][i]); a.n += b.n; a.c += b.c; a.k += b.k; }
function tickStats() {
  if (S.t % TPS) return; nowStat.k = 1; let b = nowStat; nowStat = blank();
  for (let k = 0; k < STEP.length; k++) {
    S.hist[k].push(b); if (S.hist[k].length > SHOTS) S.hist[k].shift(); if (k === STEP.length - 1) return;
    blend(S.half[k + 1], b); if (S.half[k + 1].k < STEP[k + 1]) return; b = S.half[k + 1]; S.half[k + 1] = blank();
  }
}
// В сохранении лежат столбцы: предмет и его числа подряд. Минутный график не хранится, он набирается заново
const short = v => v ? +v.toPrecision(3) : 0;
function foldUp(l) { const r = {l: l.length, k: l.map(b => b.k), n: l.map(b => short(b.n)), c: l.map(b => short(b.c))}; for (const g of ['m', 'u', 'e', 's']) { r[g] = {}; const all = new Set(l.flatMap(b => Object.keys(b[g]))); for (const i of all) r[g][i] = l.map(b => short(b[g][i])).join().replace(/\b0\b(?!\.)/g, ''); } return r; }
function unfold(r) { const l = Array.from({length: r.l || 0}, (_, q) => ({...blank(), k: r.k[q], n: r.n[q], c: r.c[q]})); for (const g of ['m', 'u', 'e', 's']) for (const i in r[g] || {}) r[g][i].split(',').forEach((v, q) => { if (v && l[q]) l[q][g][i] = +v; }); return l; }
const statSave = () => ({hist: S.hist.map((l, k) => k ? foldUp(l) : null)});
// Итог за выбранный срок: в минуту для предметов, кВт для тока
function statSum(k, g) { const l = S.hist[k], t = l.reduce((a, b) => a + b.k, 0) || 1, r = {}; for (const b of l) for (const i in b[g]) plus(r, i, b[g][i]); for (const i in r) r[i] *= (g === 'm' || g === 'u' ? 60 : 1) / t; return r; }
const statLine = (k, g, i) => S.hist[k].map(b => (i === undefined ? b[g] : b[g][i] || 0) * (g === 'm' || g === 'u' ? 60 : 1) / (b.k || 1));
