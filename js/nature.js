'use strict';
// Природа из объёмных моделей: картинки сняты в Blender (models/nature.py) и лежат в img. Пока они не загрузились, земля рисуется по-старому (landart.js).
const NAT = {on: false};
NAT.ready = (() => {
  const load = f => picLoad(f);
  // Земля и рябь нужны точками: яркость заодно работает как высота, по ней растёт край травы
  const dots = i => { const c = canvas(i.width, i.height), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data; c.width = 0; return d; };
  return Promise.all(['soil0', 'soil1', 'soil2', 'soil3', 'water', 'trees', 'rocks', 'ore', 'decor'].map(f => load(f + '.webp'))).then(p => {
    NAT.soil = p.slice(0, 4).map(dots); const w = dots(p[4]); NAT.rip = new Uint8Array(w.length / 4); for (let i = 0; i < NAT.rip.length; i++) NAT.rip[i] = w[i * 4];
    [NAT.trees, NAT.rocks, NAT.ore, NAT.decor] = p.slice(5); NAT.on = true;
    for (const c of used) c.painted = false; for (const k of [...cache.keys()]) if (/^t\d:/.test(k)) cache.delete(k);
  }).catch(() => {});
})();
const NP = 32, NW = CH * NP;        // точек на клетку и на кусок карты: плитка земли ровно в один кусок, поэтому швов нет
const SEAM = [.2, .62, 1.12], WETC = [[92, 88, 58], [66, 84, 66], [40, 66, 66], [26, 47, 54]];      // вода: у берега видно дно, дальше темнее
let natBuf = null;
const natSpare = [];        // свободные холсты кусков карты: новый кусок рисуется на запасном и подменяет старый целиком
// Кусок карты рисуется по частям (генератор), чтобы не занимать кадр целиком: groundWork в art.js даёт ему несколько миллисекунд за кадр
function* paintNature(c) {
  const F = 4, M = CH * F + 4, X0 = c.cx * CH, Y0 = c.cy * CH, A = NW;
  if (!natBuf) natBuf = {w: new Float32Array(M * M), t: new Float32Array(M * M), g: new Float32Array(M * M), l: new Float32Array(M * M), old: new Float32Array(M * M), r: [0, 1, 2, 3, 4].map(() => new Float32Array(M)), im: new ImageData(A, A)};
  const {w, t, g: wg, l: lt, old} = natBuf, fill = S.fill.size > 0;
  for (let j = 0; j < M; j++, j % 4 || (yield)) for (let i = 0; i < M; i++) { const x = X0 + (i - 1.5) / F, y = Y0 + (j - 1.5) / F, k = j * M + i, n = noise(x * 1.7, y * 1.7, 52) - .5; w[k] = waterField(x, y) + n * .03; t[k] = (noise(x / 14, y / 14, 41) * .75 + noise(x / 3.5, y / 3.5, 51) * .25 - .34) / .3 + n * .16; lt[k] = .8 + .4 * noise(x / 9, y / 9, 53); }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = j * M + i, a = i ? k - 1 : k, b = i < M - 1 ? k + 1 : k, e = j ? k - M : k, f = j < M - 1 ? k + M : k; wg[k] = Math.max(.06, Math.hypot(w[b] - w[a], w[f] - w[e]) * F / 2); }
  yield; if (fill) { fillShore(w, wg, old, M, F, X0, Y0); yield; }
  const cv = natSpare.pop() || canvas(NW, NW), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const im = natBuf.im, D = im.data, [rw, rg, rl, rt, ro] = natBuf.r, [s0, s1, s2, s3] = NAT.soil, T = NAT.soil, rip = NAT.rip, st = F / NP;
  for (let j = 0, p = 0; j < A; j++) {
    const v = (j + .5) * st + 1.5, vj = v | 0, fy = v - vj;
    if (j && j % 32 === 0) { g.putImageData(im, 0, 0, 0, j - 32, A, 32); yield; } else if (j % 8 === 0) yield;
    for (let i = 0, k = vj * M, k2 = k + M; i < M; i++, k++, k2++) { rw[i] = w[k] + (w[k2] - w[k]) * fy; rg[i] = wg[k] + (wg[k2] - wg[k]) * fy; rl[i] = lt[k] + (lt[k2] - lt[k]) * fy; rt[i] = t[k] + (t[k2] - t[k]) * fy; if (fill) ro[i] = old[k] + (old[k2] - old[k]) * fy; }
    for (let i = 0; i < A; i++, p += 4) {
      const u = (i + .5) * st + 1.5, ui = u | 0, fx = u - ui, d = (rw[ui] + (rw[ui + 1] - rw[ui]) * fx) / (rg[ui] + (rg[ui + 1] - rg[ui]) * fx), l = rl[ui] + (rl[ui + 1] - rl[ui]) * fx; let r, gg, b;
      if (d > 0) {       // вода: цвет по глубине, рябь, мутная кромка
        const q = d < .5 ? d * 2 : d < 1.8 ? 1 + (d - .5) / 1.3 : d < 4.5 ? 2 + (d - 1.8) / 2.7 : 3, n = q > 2.999 ? 2 : q | 0, f = q - n, a = WETC[n], e = WETC[n + 1], h = (rip[p >> 2] - 128) * Math.min(1, .25 + d * .5) * .55, m = .9 + l * .1;
        r = (a[0] + (e[0] - a[0]) * f) * m + h * .8; gg = (a[1] + (e[1] - a[1]) * f) * m + h; b = (a[2] + (e[2] - a[2]) * f) * m + h;
        if (d < .5) { const o = (1 - d * 2) * .55; r += (s0[p] * .5 - r) * o; gg += (s0[p + 1] * .5 - gg) * o; b += (s0[p + 2] * .5 - b) * o; }
      } else {
        const x = rt[ui] + (rt[ui + 1] - rt[ui]) * fx; let q = 0; while (q < 3 && x > SEAM[q]) q++; const a = T[q]; r = a[p]; gg = a[p + 1]; b = a[p + 2];
        // Переход между почвами рваный: верхняя почва выступает там, где её рисунок светлее
        const near = q < 3 && (!q || SEAM[q] - x < x - SEAM[q - 1]) ? q : q - 1, o = x - SEAM[near]; if (o > -.12 && o < .12) { const e = T[near], f = T[near + 1], m = Math.max(0, Math.min(1, .5 + o * 4.2 + (f[p + 1] - e[p + 1]) * .006)); r = e[p] + (f[p] - e[p]) * m; gg = e[p + 1] + (f[p + 1] - e[p + 1]) * m; b = e[p + 2] + (f[p + 2] - e[p + 2]) * m; }
        if (fill) { const o = Math.min(1, (ro[ui] + (ro[ui + 1] - ro[ui]) * fx) * 5 + (s1[p + 1] - 80) * .012); if (o > 0) { r += (s1[p] * .92 - r) * o; gg += (s1[p + 1] * .86 - gg) * o; b += (s1[p + 2] * .8 - b) * o; } }      // насыпь: утрамбованный грунт
        r *= l; gg *= l; b *= l;
        if (d > -1.7) {  // берег: сырой песок, у самой воды тёмный ил
          const h = s0[p + 1] * .006, e = Math.max(0, Math.min(1, (d + 1.35 + h * .5) * 2.4)), wet = d > -.75 ? .52 + .48 * Math.min(1, -d / .75) : 1; r += (s0[p] * .98 - r) * e; gg += (s0[p + 1] * .95 - gg) * e; b += (s0[p + 2] * .88 - b) * e; r *= wet; gg *= wet; b *= wet;
        }
      }
      D[p] = r; D[p + 1] = gg; D[p + 2] = b; D[p + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0, 0, A - 32, A, 32); g.scale(GP, GP); const waves = []; yield;
  const deco = (row, x, y, s, a, b) => { const q = Math.floor(hash(a, b, 64) * 8); g.drawImage(NAT.decor, q * 96, row * 96, 96, 96, x - .75 * s, y - 1.05 * s, 1.5 * s, 1.5 * s); }, inside = (x, y, s) => { const m = s * .8; return [Math.max(m, Math.min(CH - m, x)), Math.max(m, Math.min(CH - .45 * s, y))]; };
  const L = [];
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const n = j * CH + i, x = X0 + i, y = Y0 + j, h = hash(x, y, 61), k = Math.round((j + .5) * F + 1.5) * M + Math.round((i + .5) * F + 1.5), d = w[k] / wg[k];
    if (S.fill.size && S.fill.has(K(x, y))) { if (d < -.8 && hash(x, y, 92) < .3) L.push([2, ...inside(i + .5, j + .6, .9), .9, x, y]); continue; }
    if (c.water[n]) { if (d > .8 && h < .07) waves.push([x + .5, y + .5, h * 90]); continue; }
    if (c.ore[n]) continue; const lush = t[k], s = .75 + .5 * hash(x, y, 63), put = (row, z) => L.push([row, ...inside(i + .2 + .6 * hash(x, y, 62), j + .3 + .6 * hash(x, y, 65), z), z, x, y]);
    if (d > -1.1) { if (d > -.75 && h < .22) put(3, s); else if (h > .94) put(2, s); continue; }
    if (lush > SEAM[2]) { if (h < .3) put(0, s); else if (h > .975) put(4, s); } else if (lush > SEAM[1]) { if (h < .13) put(0, s); else if (h < .26) put(1, s); else if (h > .98) put(4, s); else if (h > .965) put(2, s); }
    else if (lush > SEAM[0]) { if (h < .13) put(1, s); else if (h > .965) put(2, s); } else if (h < .02) put(1, s); else if (h > .95) put(2, s);
  }
  yield; L.sort((a, b) => a[2] - b[2]); let nth = 0; for (const [row, x, y, s, a, b] of L) { deco(row, x, y, s, a, b); if (++nth % 60 === 0) yield; }
  yield* drawOre3(g, c); if (c.cv) keepSpare(c.cv); c.cv = cv; c.waves = waves; c.over = null;
}
function keepSpare(cv) { if (cv.width === NW && natSpare.length < 2) natSpare.push(cv); else cv.width = 0; }
const grit = () => sprite('grit', 1, 1, g => { const q = g.createRadialGradient(.5, .5, .1, .5, .5, 1); q.addColorStop(0, 'rgba(30,22,14,.17)'); q.addColorStop(1, 'rgba(30,22,14,0)'); g.fillStyle = q; g.fillRect(-.5, -.5, 2, 2); });      // взрытая тёмная земля под рудой
function* drawOre3(g, c) {
  for (let j = -1; j <= CH; j++, j % 4 || (yield)) for (let i = -1; i <= CH; i++) {
    const x = c.cx * CH + i, y = c.cy * CH + j, t = tile(x, y); if (!t.ore) continue; const lv = t.amt > 450 ? 2 : t.amt > 160 ? 1 : 0, v = lv * 8 + Math.floor(hash(x, y, 60) * 8);
    g.drawImage(grit(), i - .5, j - .5, 2, 2);
    g.drawImage(NAT.ore, v * 96, (t.ore - 1) * 96, 96, 96, i - .5 + (hash(x, y, 70) - .5) * .2, j - .5 + (hash(x, y, 71) - .5) * .2, 2, 2);
  }
}
// Обрыв в новом виде: гряда из тех же снятых валунов, но рыжая и выше камней, чтобы их не путать
function drawCrag(g, v) {
  const R = i => hash(i, v * 23 + 3, 9 - S.seed), one = (x, y, s, i) => g.drawImage(NAT.rocks, Math.floor(R(i) * 8) * 288, 240, 288, 240, x - 1.3 * s, y - 1.65 * s, 3 * s, 2.5 * s);
  one(.72 + R(1) * .1, 1.42, .72, 2); one(1.3 + R(3) * .1, 1.4, .72, 4); one(1 + (R(5) - .5) * .16, 1.62, .92, 6);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(122,72,34,.42)'; g.fillRect(-1, -1, 4, 4); const q = g.createLinearGradient(0, .5, 0, 1.8); q.addColorStop(0, 'rgba(255,214,160,.2)'); q.addColorStop(.45, 'rgba(255,214,160,0)'); q.addColorStop(1, 'rgba(24,12,4,.45)'); g.fillStyle = q; g.fillRect(-1, -1, 4, 4); g.restore();
}
// Дерево или валун: основание стоит в точке (x, y); зеркалить нельзя, тень всегда вправо
function drawWild(g, k, v, x, y, s) {
  const f = farK < 48 ? 2 : 1;      // издали хватает листа вдвое меньше: быстрее и без ряби
  if (isRock(k)) g.drawImage(half(NAT.rocks, f), v * 288 / f, (k - 4) * 240 / f, 288 / f, 240 / f, x - 1.3 * s, y - 1.65 * s, 3 * s, 2.5 * s);
  else g.drawImage(half(NAT.trees, f), v * 384 / f, (k - 1) * 336 / f, 384 / f, 336 / f, x - 1.5 * s, y - 2.75 * s, 4 * s, 3.5 * s);
}
// Блики: тонкие светлые полоски, медленно плывут и гаснут
function drawGlints(g, x0, y0, x1, y1, z, now) {
  if (z < 18) return; g.lineCap = 'round';
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) for (const [x, y, p] of chunkAt(i, j).waves || []) {
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue; const q = (now / 4200 + p) % 1, a = Math.sin(q * Math.PI), u = x + (q - .5) * .4; g.strokeStyle = `rgba(178,206,198,${(a * .28).toFixed(2)})`;
    for (const [o, w, l] of [[0, .03, .2], [.13, .02, .12], [-.12, .016, .09]]) { g.lineWidth = w; g.beginPath(); g.moveTo(u - l * a + o, y + o * .8); g.quadraticCurveTo(u + o, y + o * .8 - .05, u + l * a + o, y + o * .8 + .01); g.stroke(); }
  }
  g.lineCap = 'butt';
}
