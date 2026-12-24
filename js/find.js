'use strict';
// Поиск руды на карте: все открытые залежи, сколько в каждой осталось, подпись по касанию.
// Мир только читается, поэтому вдвоём каждый ищет своё. Считается кусочками, чтобы карта не дёргалась.
const OIL = 6, SEEK = [1, 2, 3, 4, URAN, OIL], seekItem = o => o === OIL ? 'crude' : ORES[o], seekName = o => o === OIL ? 'Нефть' : ITEMS[ORES[o]].n;
const LUMP = 4, OILLUMP = 16;      // клеток в квадратике: соседние квадратики с одной рудой считаются одной залежью
const lumpKey = (o, x, y) => { const s = o === OIL ? OILLUMP : LUMP; return K(Math.floor(x / s), Math.floor(y / s)) * 8 + o; };
const lodeNum = n => n >= 999500 ? (n / 1e6).toFixed(n < 99.5e5 ? 1 : 0).replace('.', ',').replace(',0', '') + ' млн' : n >= 10000 ? Math.round(n / 1000) + ' тыс.' : String(Math.round(n));
const lodeText = (o, n) => o === OIL ? Math.round(n) + '%' : lodeNum(n);      // у нефти запаса нет, как в Factorio показывается дебит
const farOf = l => Math.hypot(l.x - S.me.x, l.y - S.me.y);

// Ступеньки: сперва собрать квадратики с открытых участков, потом склеить соседние
function* seekLodes() {
  const lumps = new Map(), at = new Map(), list = [];
  const add = (o, x, y, n) => { const k = lumpKey(o, x, y); let l = lumps.get(k); if (!l) lumps.set(k, l = {o, n: 0, c: 0, x: 0, y: 0}); l.n += n; l.c++; l.x += x + .5; l.y += y + .5; };
  for (const k of [...S.seen]) {
    const c = chunkAt(Math.floor(k / 4194304) - 1e6, k % 4194304 - 1e6), X = c.cx * CH, Y = c.cy * CH;
    for (let n = 0; n < CH * CH; n++) if (c.ore[n]) add(c.ore[n], X + n % CH, Y + Math.floor(n / CH), c.amt[n]);
    for (const w of c.wells) add(OIL, w.x, w.y, wellYield(w)); yield;
  }
  for (const [k, l] of lumps) {
    if (at.has(k)) continue; const d = {o: l.o, n: 0, x: 0, y: 0, r: 0}, q = [k]; let c = 0; at.set(k, d);
    for (const a of q) { const m = lumps.get(a); d.n += m.n; c += m.c; d.x += m.x; d.y += m.y; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const b = a + (i * 4194304 + j) * 8; if (lumps.has(b) && !at.has(b)) { at.set(b, d); q.push(b); } } }
    d.x /= c; d.y /= c; for (const a of q) { const m = lumps.get(a); d.r = Math.max(d.r, Math.hypot(m.x / m.c - d.x, m.y / m.c - d.y) + 2); } list.push(d); yield;
  }
  return {at, list: list.sort((a, b) => b.n - a.n)};
}
// Каждый кадр, пока открыта карта; готовый подсчёт повторяется, потому что буры копают
function seekStep(M, now) {
  if (!M.seek) { if (M.lodes && now - M.lodesAt < 3000) return; M.seek = seekLodes(); }
  const till = performance.now() + 4; do { const r = M.seek.next(); if (r.done) { M.lodes = r.value; M.lodesAt = now; M.seek = null; break; } } while (performance.now() < till);
}
const pickedLode = M => M.lodes && M.pick ? M.lodes.at.get(M.pick) : null, foundLodes = M => M.lodes && M.find ? M.lodes.list.filter(l => l.o === M.find) : [];
// Залежь под пальцем. На мелкой карте попасть в неё трудно, поэтому годится и ближайшая в пределах пальца
function lodeNear(M, x, y) {
  if (!M.lodes) return null; const z = S.cam.z, t = tile(Math.floor(x), Math.floor(y)), hit = t.ore && M.lodes.at.get(lumpKey(t.ore, Math.floor(x), Math.floor(y))); if (hit) return hit;
  let b = null, bd = z < REALZ ? 20 / z : 1; for (const l of M.lodes.list) { if (M.find && l.o !== M.find) continue; const d = Math.hypot(l.x - x, l.y - y) - (l.o === OIL && z >= REALZ ? 0 : l.r); if (d < bd) { bd = d; b = l; } } return b;
}
function pickLode(M, l) { M.pick = null; if (l) for (const [k, d] of M.lodes.at) if (d === l) { M.pick = k; break; } }
function drawLodes(g, M) {      // точки экрана, поверх карты
  const one = pickedLode(M), l = foundLodes(M).filter(d => d !== one), taken = [], {x: cx, y: cy, z} = S.cam; if (one) l.unshift(one); if (!l.length) return;
  g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.font = "600 14px 'Exo 2',system-ui,sans-serif"; g.textAlign = 'left'; g.textBaseline = 'middle';
  const tags = [];
  for (const d of l) {
    const x = W / 2 + (d.x - cx) * z, y = H / 2 + (d.y - cy) * z, r = Math.max(8, (d.r + 1.5) * z); if (x < -r - 60 || x > W + r + 60 || y < -r - 40 || y > H + r + 40) continue;
    for (const [w, c] of [[5, '#14100ccc'], [2.5, d === one ? '#ffd766' : '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    const t = (d === one ? seekName(d.o) + ': ' : '') + lodeText(d.o, d.n), w = g.measureText(t).width + 36, a = x - w / 2, up = y - r - 32, low = y + r + 5, free = b => !taken.some(q => a < q[0] + q[2] + 3 && q[0] < a + w + 3 && Math.abs(b - q[1]) < 30);
    let b = up < 64 ? low : up; if (!free(b)) b = b === up ? low : up; if (!free(b)) continue; taken.push([a, b, w]); tags.push([d, t, a, b, w]);      // крупные залежи подписаны первыми
  }
  for (const [d, t, a, b, w] of tags) { g.fillStyle = '#242324f0'; g.fillRect(a, b, w, 27); if (d === one) { g.lineWidth = 1.5; g.strokeStyle = '#ffd766'; g.strokeRect(a, b, w, 27); } g.drawImage(itemIcon(seekItem(d.o)), a + 4, b + 2.5, 22, 22); g.fillStyle = '#fff'; g.fillText(t, a + 30, b + 14.5); }
  g.restore();
}
function findBar(M) {
  $('mapfind').hidden = !M.seekOn || !$('tools').hidden || !!ui.sheet; if ($('mapfind').hidden) return; const l = foundLodes(M).sort((a, b) => farOf(a) - farOf(b)), one = pickedLode(M);
  setHTML($('findores'), SEEK.map(o => `<button data-fo="${o}" class="${M.find === o ? 'on' : ''}" aria-label="${seekName(o)}" aria-pressed="${M.find === o}">${img(seekItem(o))}</button>`).join(''));
  setHTML($('findsum'), !M.find ? 'Выберите руду, и карта покажет все открытые залежи.' : !M.lodes ? 'Считаю залежи' : !l.length ? `${seekName(M.find)}: на открытой карте пока нет. Разведайте местность или поставьте радар.` : `<b>${seekName(M.find)}</b>, ${M.find === OIL ? 'полей' : 'залежей'}: ${l.length}, всего ${lodeText(M.find, l.reduce((s, d) => s + d.n, 0))}. Ближние слева:`);
  M.rows = l.slice(0, 40); $('findlist').hidden = !l.length; setHTML($('findlist'), M.rows.map((d, k) => `<button data-fl="${k}" class="${d === one ? 'on' : ''}"><b>${lodeText(d.o, d.n)}</b><span>${Math.round(farOf(d))} кл.</span></button>`).join(''));
}
$('mapfind').addEventListener('click', e => {
  const M = ui.map, q = e.target.closest('button')?.dataset; if (!M || !q) return;
  if (q.fo) { M.find = M.find === +q.fo ? 0 : +q.fo; M.pick = null; $('findlist').scrollLeft = 0; }
  else { const d = M.rows[+q.fl]; if (d) { pickLode(M, d); Object.assign(S.cam, {x: d.x, y: d.y, z: Math.min(REALZ - 1, Math.max(3, S.cam.z))}); } }
  M.sig = ''; mapBar();
});
