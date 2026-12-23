'use strict';
// Земля, вода, руда и деревья в той же манере, что постройки: чёткие края, объём, свет сверху слева.
const LP = 16;                       // точек на клетку при раскраске, потом картинка плавно растягивается до GP
const SOIL = [[205, 163, 106], [184, 155, 90], [147, 147, 74], [116, 133, 62]];   // песок, сухая трава, трава, сочная трава
const SOILT = [.2, .62, 1.12], WET = [[126, 196, 186], [78, 158, 166], [46, 118, 140], [31, 90, 116]], WETD = [.55, 1.7, 3.4];
// Точка земли: t растительность, tg её крутизна, w вода (больше нуля), wg крутизна берега; расстояния считаются в клетках, поэтому кромки везде одной толщины
// old — где была вода до засыпки: больше нуля на суше значит насыпь
function soilAt(t, tg, w, wg, grain, out, old = 0) {
  let r, g, b; const d = w / wg;
  if (d > 0) {
    let q = 0; while (q < 3 && d > WETD[q]) q++; [r, g, b] = WET[q]; if (q < 3) { const u = WETD[q] - d; if (u < .1) { const p = 1 - u / .1; r += (WET[q + 1][0] - r) * p; g += (WET[q + 1][1] - g) * p; b += (WET[q + 1][2] - b) * p; } }
    if (d < .3) { const p = d < .1 ? 0 : d < .16 ? (d - .1) / .06 : d < .24 ? 1 : (.3 - d) / .06; r += (232 - r) * p * .85; g += (248 - g) * p * .85; b += (238 - b) * p * .85; }
    if (d < .1) { r = 58; g = 74; b = 66; } r += grain * .3; g += grain * .3; b += grain * .3;
  } else {
    let q = 0; while (q < 3 && t > SOILT[q]) q++; [r, g, b] = SOIL[q];
    if (old > 0) { [r, g, b] = FILLC; if (old < .1) { r -= 40; g -= 34; b -= 24; } } else if (q < 3) { const u = (SOILT[q] - t) / tg; if (u < .2) { const p = u < .13 ? 1 : (.2 - u) / .07; r -= 34 * p; g -= 30 * p; b -= 20 * p; } }     // тень под краем дёрна
    if (q && old <= 0) { const u = (t - SOILT[q - 1]) / tg; if (u < .14) { const p = u < .08 ? 1 : (.14 - u) / .06; r += 20 * p; g += 22 * p; b += 12 * p; } }      // светлый край дёрна
    if (d > -1.15) { let p = d > -1.05 ? 1 : (d + 1.15) / .1; r += (226 - r) * p; g += (200 - g) * p; b += (146 - b) * p; if (d > -.42) { p = d > -.36 ? 1 : (d + .42) / .06; r += (186 - r) * p; g += (160 - g) * p; b += (112 - b) * p; } if (d > -.07) { r = 88; g = 78; b = 58; } }
    r += grain; g += grain; b += grain * .7;
  }
  out[0] = r; out[1] = g; out[2] = b;
}
const FILLC = [169, 134, 87];
// Насыпь меняет сам берег, а не ложится квадратом сверху: вода уходит и из уголков соседних клеток суши, а новый берег получается плавным.
// В old остаётся прежняя глубина в клетках, w пересчитывается. Дальше FILLR клеток от насыпи берег не меняется.
const FILLR = 3;
function fillShore(w, wg, old, M, F, X0, Y0) {
  const R = FILLR + 1, N = CH + 2 * R + 2, P = 2, Q = M + 2 * P, wet = new Uint8Array(N * N), L = []; old.fill(0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + i - R - 1, y = Y0 + j - R - 1; if (S.fill.has(K(x, y))) L.push([x, y]); else if (tile(x, y).water) wet[j * N + i] = 1; }
  if (!L.length) return;
  const near = new Float32Array(Q * Q).fill(FILLR), sd = new Float32Array(Q * Q), at = i => (i - P - 1.5) / F, gap = (p, a) => Math.max(a - p, 0, p - a - 1);
  for (const [a, b] of L) { const i0 = Math.max(0, Math.floor((a - X0 - FILLR) * F + 1.5) + P), i1 = Math.min(Q - 1, i0 + (2 * FILLR + 1) * F + 1), j0 = Math.max(0, Math.floor((b - Y0 - FILLR) * F + 1.5) + P), j1 = Math.min(Q - 1, j0 + (2 * FILLR + 1) * F + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(gap(X0 + at(i), a), gap(Y0 + at(j), b)); if (d < near[j * Q + i]) near[j * Q + i] = d; } }
  // Расстояние до границы воды и суши по клеткам: в воде больше нуля, на суше меньше
  for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) {
    if (near[j * Q + i] >= FILLR) { sd[j * Q + i] = FILLR; continue; }
    const x = at(i) + R + 1, y = at(j) + R + 1, a = Math.floor(x), b = Math.floor(y), me = wet[b * N + a]; let d = FILLR;
    for (let q = Math.max(0, b - FILLR); q <= Math.min(N - 1, b + FILLR); q++) for (let p = Math.max(0, a - FILLR); p <= Math.min(N - 1, a + FILLR); p++) if (wet[q * N + p] !== me) d = Math.min(d, Math.hypot(gap(x, p), gap(y, q)));
    sd[j * Q + i] = me ? d : -d;
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, n = near[(j + P) * Q + i + P]; if (n >= FILLR) continue; let s = 0;
    for (let q = 0; q <= 2 * P; q++) for (let p = 0; p <= 2 * P; p++) s += sd[(j + q) * Q + i + p];      // сглаживание убирает ступеньки
    const d = w[k] / wg[k]; old[k] = d; w[k] = Math.min(d, s / (2 * P + 1) ** 2 - .15 + Math.max(0, n - 1) * 3) * wg[k];
  }
}
let landBuf = null;
function paintChunk(c) {
  if (NAT.on) return paintNature(c);
  const F = 4, M = CH * F + 4, A = CH * LP, X0 = c.cx * CH, Y0 = c.cy * CH;
  if (!landBuf) { const cv = canvas(A + 2, A + 2); landBuf = {cv, g: cv.getContext('2d'), w: new Float32Array(M * M), t: new Float32Array(M * M), wg: new Float32Array(M * M), tg: new Float32Array(M * M), old: new Float32Array(M * M), n: new Float32Array(M * M)}; landBuf.im = landBuf.g.createImageData(A + 2, A + 2); }
  const {w, t, wg, tg, old, n: nz, im} = landBuf;
  // Поля считаются редко и достраиваются между точками: шум дорогой, а картинка нужна чёткая
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = X0 + (i - 1.5) / F, y = Y0 + (j - 1.5) / F, k = j * M + i; nz[k] = noise(x * 1.7, y * 1.7, 52) - .5; w[k] = waterField(x, y) + nz[k] * .03; t[k] = (noise(x / 14, y / 14, 41) * .75 + noise(x / 3.5, y / 3.5, 51) * .25 - .34) / .3 + nz[k] * .16; }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = j * M + i, a = i ? k - 1 : k, b = i < M - 1 ? k + 1 : k, e = j ? k - M : k, f = j < M - 1 ? k + M : k, s = F / 2; wg[k] = Math.max(.06, Math.hypot(w[b] - w[a], w[f] - w[e]) * s); tg[k] = Math.max(.12, Math.hypot(t[b] - t[a], t[f] - t[e]) * s); }
  if (S.fill.size) fillShore(w, wg, old, M, F, X0, Y0); else old.fill(0);
  const D = im.data, o = [0, 0, 0];
  for (let j = 0, p = 0; j < A + 2; j++) {
    const v = (j - .5) / LP * F + 1.5, vj = Math.floor(v), fy = v - vj;
    for (let i = 0; i < A + 2; i++, p += 4) {
      const u = (i - .5) / LP * F + 1.5, ui = Math.floor(u), fx = u - ui, k = vj * M + ui, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), e = (1 - fx) * fy, f = fx * fy, k1 = k + 1, k2 = k + M, k3 = k2 + 1;
      soilAt(t[k] * a + t[k1] * b + t[k2] * e + t[k3] * f, tg[k] * a + tg[k1] * b + tg[k2] * e + tg[k3] * f, w[k] * a + w[k1] * b + w[k2] * e + w[k3] * f, wg[k] * a + wg[k1] * b + wg[k2] * e + wg[k3] * f, (nz[k] * a + nz[k1] * b + nz[k2] * e + nz[k3] * f) * 11, o, old[k] * a + old[k1] * b + old[k2] * e + old[k3] * f);
      D[p] = o[0]; D[p + 1] = o[1]; D[p + 2] = o[2]; D[p + 3] = 255;
    }
  }
  landBuf.g.putImageData(im, 0, 0);
  const cv = c.cv || (c.cv = canvas(CH * GP, CH * GP)), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(landBuf.cv, 1, 1, A, A, 0, 0, CH * GP, CH * GP); g.scale(GP, GP); c.waves = [];
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const n = j * CH + i, x = X0 + i, y = Y0 + j, h = hash(x, y, 61), k = Math.round((j + .5) * F + 1.5) * M + Math.round((i + .5) * F + 1.5), d = w[k] / wg[k];
    if (S.fill.size && S.fill.has(K(x, y))) { filled(g, i, j, x, y); continue; }
    if (c.water[n]) { if (d > .8 && h < .07) c.waves.push([x + .5, y + .5, h * 90]); else if (d > .5 && d < 2.2 && h > .955) lily(g, i + .5, j + .5, h); continue; }
    if (c.ore[n]) continue;
    if (d > -1.1) { if (d > -.75 && h < .2) reeds(g, i + .5, j + .7, x, y); else if (h > .93) pebble(g, i + .5, j + .55, .09, '#e9dcbc', '#a08a62'); continue; }
    const lush = t[k]; if (lush > SOILT[0]) { const q = lush > SOILT[2] ? .3 : lush > SOILT[1] ? .17 : .09; if (h < q) tuft(g, i + .2 + .6 * hash(x, y, 62), j + .35 + .5 * hash(x, y, 63), .8 + .5 * hash(x, y, 64), lush > SOILT[1]); else if (lush > SOILT[1] && h > .975) flower(g, i + .5, j + .5, h); else if (h > .955 && h < .965) pebble(g, i + .5, j + .55, .1, '#c9bfa2', '#7d7355'); }
    else if (h > .95) { pebble(g, i + .4, j + .5, .06 + .08 * hash(x, y, 62), '#e0c79a', '#94754a'); if (h > .975) pebble(g, i + .62, j + .62, .06, '#e0c79a', '#94754a'); } else if (h < .035) crack(g, i + .5, j + .5, h * 170);
  }
  drawOre(g, c); c.painted = true;
}
// Камешки на насыпи; сам грунт и берег рисует paintChunk
function filled(g, i, j, x, y) { for (let k = 0; k < 4; k++) pebble(g, i + .2 + hash(x, y, 92 + k) * .6, j + .2 + hash(x, y, 97 + k) * .6, .05 + .05 * hash(x, y, 101 + k), k % 2 ? '#d2b080' : '#8f6f46', k % 2 ? '#8f6f46' : '#6b5030'); }
function pebble(g, x, y, r, a, b) { g.fillStyle = 'rgba(40,28,14,.3)'; g.beginPath(); g.ellipse(x + r * .3, y + r * .55, r * 1.25, r * .7, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y, r * 1.2, r, .2, 0, TAU); g.fillStyle = '#4b3a26'; g.fill(); g.beginPath(); g.ellipse(x, y, r * 1.2 - .03, r - .03, .2, 0, TAU); g.fillStyle = b; g.fill(); g.beginPath(); g.ellipse(x - r * .2, y - r * .25, r * .75, r * .5, .2, 0, TAU); g.fillStyle = a; g.fill(); }
function tuft(g, x, y, s, green) {
  const c = green ? ['#4f5f24', '#8fa84a'] : ['#7a6a30', '#c9b35e']; g.lineCap = 'round';
  for (const [w, col, o] of [[.085, c[0], 0], [.04, c[1], -.01]]) { g.strokeStyle = col; g.lineWidth = w * s; for (const a of [-.17, -.06, .07, .18]) { g.beginPath(); g.moveTo(x + a * .45 * s, y); g.quadraticCurveTo(x + a * .5 * s, y - .14 * s, x + a * 1.1 * s + o, y - (.27 - Math.abs(a) * .5) * s + o); g.stroke(); } } g.lineCap = 'butt';
}
function flower(g, x, y, h) { tuft(g, x, y + .14, .8, true); const col = h > .992 ? '#f4f0e0' : h > .984 ? '#f2c94a' : '#e08a9a'; for (const [a, b] of [[-.12, -.1], [.1, -.14], [.02, .02]]) { circ(g, x + a, y + b, .07, '#4b4522'); circ(g, x + a, y + b, .05, col); circ(g, x + a, y + b, .018, '#8a5a1c'); } }
function crack(g, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = 'rgba(122,88,48,.55)'; g.lineWidth = .035; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-.36, .06); g.lineTo(-.14, -.05); g.lineTo(.04, .05); g.lineTo(.34, -.06); g.moveTo(.04, .05); g.lineTo(.12, .26); g.stroke(); g.restore(); }
function reeds(g, x, y, a, b) { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const p = x - .24 + i * .15, l = .36 + .22 * hash(a, b, 65 + i), q = (hash(a, b, 70 + i) - .5) * .16; for (const [w, col] of [[.075, '#3f4a22'], [.035, '#8aa050']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p, y); g.lineTo(p + q, y - l); g.stroke(); } if (i % 2) { limb(g, p + q * .7, y - l * .72, p + q, y - l, .055, .05, '#33200f'); limb(g, p + q * .7, y - l * .74, p + q, y - l + .01, .03, .028, '#8c5a2e'); } } g.lineCap = 'butt'; }
function lily(g, x, y, h) { for (const [a, b, r] of [[-.14, .06, .2], [.2, -.1, .15]]) { const q = h * 300 + a * 9; g.beginPath(); g.moveTo(x + a, y + b); g.arc(x + a, y + b, r, q, q + 5.5); g.closePath(); g.fillStyle = '#5f9c4a'; g.lineWidth = .06; g.lineJoin = 'round'; g.strokeStyle = '#1f4a3a'; g.stroke(); g.fill(); circ(g, x + a - r * .2, y + b - r * .3, r * .25, '#93c86a'); } if (h > .985) { circ(g, x - .1, y, .08, '#1f4a3a'); circ(g, x - .1, y, .06, '#f6d6e0'); circ(g, x - .1, y, .025, '#f2c94a'); } }
// Руда: гранёные куски с контуром и тенью, чем богаче клетка, тем больше кусков
function lump(g, x, y, r, c, a) {
  const P = [[1, .15], [.5, .85], [-.45, .85], [-1, .2], [-.7, -.65], [.1, -.95], [.85, -.5]].map(([p, q]) => { const s = 1 + .16 * Math.sin(a * 7 + p * 5 + q * 3); return [x + (a % 2 > 1 ? -p : p) * r * s, y + q * r * s * .92]; }), path = l => { g.beginPath(); for (const i of l) g.lineTo(...(typeof i === 'number' ? P[i] : i)); g.closePath(); }, m = [x - r * .06, y - r * .12];
  g.fillStyle = 'rgba(20,14,8,.32)'; g.beginPath(); g.ellipse(x + r * .28, y + r * .62, r * 1.15, r * .6, 0, 0, TAU); g.fill(); path([0, 1, 2, 3, 4, 5, 6]); g.lineJoin = 'round'; g.lineWidth = .085; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[0]; g.fill();
  path([0, 1, 2, 3, m]); g.fillStyle = c[1]; g.fill(); path([4, 5, m]); g.fillStyle = c[2]; g.fill(); if (a % 2 > 1) path([3, 4, m]); else path([5, 6, m]); g.globalAlpha = .45; g.fill(); g.globalAlpha = 1;
}
const stain = c => sprite('ore' + c, 1, 1, g => { const q = g.createRadialGradient(.5, .5, .1, .5, .5, 1); q.addColorStop(0, c + '38'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(-.5, -.5, 2, 2); });
function drawOre(g, c) {
  if (NAT.on) return drawOre3(g, c);
  const L = []; for (let j = -1; j <= CH; j++) for (let i = -1; i <= CH; i++) {
    const x = c.cx * CH + i, y = c.cy * CH + j, t = tile(x, y); if (!t.ore) continue; const col = ORE_COL[ORES[t.ore]]; g.drawImage(stain(col[1]), i - .5, j - .45, 2, 2); if (i < 0 || j < 0 || i >= CH || j >= CH) continue;
    // Куски разбросаны без сетки; у края карты-куска держатся внутри, чтобы их не срезало
    const n = 2 + Math.min(4, Math.floor(t.amt / 130)), v = hash(x, y, 60) * TAU, box = (p, q) => q === 0 ? Math.max(.24, p) : q === CH - 1 ? Math.min(.76, p) : p;
    for (let k = 0; k < n; k++) { const a = v + (k + .7 * hash(x, y, 70 + k)) / n * TAU, d = .2 + .34 * hash(x, y, 80 + k); L.push([i + box(.5 + Math.cos(a) * d, i), j + box(.5 + Math.sin(a) * d, j), .1 + .11 * hash(x, y, 90 + k), hash(x, y, 95 + k) * 6, col]); }
  }
  L.sort((a, b) => a[1] - b[1]); for (const [x, y, q, a, col] of L) lump(g, x, y, q, col, a);
}
// Руда поверх покрытия: отдельный слой куска карты, в нём оставлены только покрытые клетки.
// c.over: null - пересчитать, false - показывать нечего; холст c.overCv остаётся для следующей перерисовки
function oreOver(c) {
  if (c.over != null) return c.over; const X = c.cx * CH, Y = c.cy * CH, bare = []; let ore = false;
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) if (!floorAt(X + i, Y + j)) bare.push([i, j]);
  if (bare.length < CH * CH) for (let j = -1; j <= CH && !ore; j++) for (let i = -1; i <= CH; i++) if (tile(X + i, Y + j).ore) { ore = true; break; }
  if (!ore) { dropOver(c); return c.over = false; }
  const cv = c.overCv || (c.overCv = canvas(CH * GP, CH * GP)), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(GP, GP); drawOre(g, c);
  for (const [i, j] of bare) g.clearRect(i, j, 1, 1);
  return c.over = cv;
}
function dropOver(c) { if (c.overCv) c.overCv.width = 0; c.over = c.overCv = null; }
// Блики на воде медленно плывут и гаснут
function drawWaves(g, x0, y0, x1, y1, z, now) {
  if (NAT.on) return drawGlints(g, x0, y0, x1, y1, z, now);
  if (z < 18) return; g.lineCap = 'round'; g.lineWidth = .055;
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) for (const [x, y, p] of chunkAt(i, j).waves || []) {
    if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue; const q = (now / 3600 + p) % 1, a = Math.sin(q * Math.PI), s = .24 + a * .14, u = x + (q - .5) * .5; g.strokeStyle = `rgba(226,248,244,${(a * .5).toFixed(2)})`; g.beginPath(); g.moveTo(u - s, y); g.quadraticCurveTo(u - s / 2, y - .13, u, y); g.quadraticCurveTo(u + s / 2, y + .11, u + s, y - .01); g.stroke();
  }
  g.lineCap = 'butt';
}

// ---------- деревья ----------
const LEAF = [['#3d5f26', '#5d8a35', '#86b54a', '#b5da72'], ['#3a5a3a', '#527c4a', '#74a35c', '#a3cc82'], ['#8a4216', '#bd6724', '#e2943c', '#ffc871'], ['#6b6420', '#93892f', '#bcb04a', '#e4d97e']];
const TREEV = 4;
// Камни: угловатая глыба, свет сверху слева; у большой угольные прожилки
function drawRock(g, k, v) {
  const R = i => hash(k * 31 + i, v * 17 + 5, 7 - S.seed), big = k === 5, lump = (cx, cy, r) => {
    const n = 9, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + R(i) * .35, q = r * (.86 + R(i + 9) * .26); P.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8]); }
    const path = l => { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    path(P); g.lineWidth = .11; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#6d675e'; g.fill();
    g.save(); path(P); g.clip(); const top = P.map(([x, y]) => [cx - r * .13 + (x - cx) * .74, cy - r * .22 + (y - cy) * .7]);
    path(top); g.fillStyle = '#989084'; g.fill(); path(top.map(([x, y]) => [cx - r * .24 + (x - cx) * .55, cy - r * .3 + (y - cy) * .5])); g.fillStyle = '#b9b1a3'; g.fill();
    g.lineWidth = .035; g.strokeStyle = 'rgba(30,26,22,.5)'; g.beginPath(); for (const i of [1, 3, 5, 7]) { g.moveTo(...top[i]); g.lineTo(...P[i]); } g.moveTo(cx - r * .3, cy - r * .5); g.lineTo(cx - r * .05, cy - r * .1); g.lineTo(cx + r * .2, cy + r * .05); g.stroke();
    if (big) for (let i = 0; i < 6; i++) { g.fillStyle = '#2b2926'; g.beginPath(); g.ellipse(cx + (R(i + 30) - .5) * r * 1.4, cy + (R(i + 40) - .5) * r, .07, .045, R(i) * 3, 0, TAU); g.fill(); }
    g.restore();
  };
  g.fillStyle = 'rgba(20,14,8,.32)'; g.beginPath(); g.ellipse(1.14, 1.56, big ? .86 : .6, big ? .34 : .25, 0, 0, TAU); g.fill();
  if (big) { lump(1.42, 1.22, .42); lump(.86, 1.1, .62); lump(1.2, 1.5, .24); } else { lump(1, 1.28, .46); lump(1.42, 1.5, .18); }
}
// Кусок обрыва: слоистая стена и светлая кромка сверху. Соседние куски перекрываются и сливаются в гряду
function drawCliff(g, v) {
  const R = i => hash(i, v * 23 + 3, 9 - S.seed), n = 5, x0 = .3, x1 = 1.7, at = i => x0 + (x1 - x0) * i / n, top = [], lip = [], foot = [];
  for (let i = 0; i <= n; i++) { const e = i === 0 || i === n ? .1 : 0; top.push([at(i), .72 + e + R(i) * .09]); lip.push([at(i), 1.12 - e * .3 + R(i + 10) * .12]); foot.push([at(i), 1.82 - e * 1.4 + R(i + 20) * .1]); }
  const path = l => { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }, back = l => [...l].reverse();
  g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(1.08, 1.84, .8, .17, 0, 0, TAU); g.fill();
  path([...top, ...back(foot)]); g.lineWidth = .1; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#6b4c33'; g.fill(); g.save(); g.clip();
  for (let i = 0; i < n; i++) { path([lip[i], lip[i + 1], foot[i + 1], foot[i]]); g.fillStyle = ['#7d5a3c', '#6b4c33', '#8a6646', '#5d422d'][Math.floor(R(i + 30) * 4)]; g.fill(); }
  g.strokeStyle = 'rgba(38,24,14,.55)'; g.lineWidth = .035; for (const q of [.38, .7]) { g.beginPath(); for (let i = 0; i <= n; i++) { const y = lip[i][1] + (foot[i][1] - lip[i][1]) * (q + (R(i + 40) - .5) * .12); i ? g.lineTo(at(i), y) : g.moveTo(at(i), y); } g.stroke(); }
  g.lineWidth = .045; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(...lip[i]); g.lineTo(foot[i][0] + (R(i + 50) - .5) * .12, foot[i][1]); g.stroke(); }
  path([...top, ...back(lip)]); g.fillStyle = '#b08d62'; g.fill(); path([...top, ...back(top.map(([x, y], i) => [x, y + .17 + R(i + 60) * .08]))]); g.fillStyle = '#cdac7c'; g.fill();
  g.strokeStyle = 'rgba(255,232,190,.5)'; g.lineWidth = .035; g.beginPath(); lip.forEach(([x, y], i) => i ? g.lineTo(x, y - .02) : g.moveTo(x, y - .02)); g.stroke(); g.restore();
}
const treeSprite = (k, v) => sprite(`t${k}:${v}`, 2, 2, g => {
  if (k === CLIFF) return NAT.on ? drawCrag(g, v) : drawCliff(g, v);
  if (NAT.on) return drawWild(g, k, v, isRock(k) ? .85 : .95, isRock(k) ? 1.55 : 2, isRock(k) ? 1 : .82);
  if (isRock(k)) return drawRock(g, k, v);
  const c = LEAF[k === 3 && v ? (v === 1 ? 3 : 0) : k - 1], R = i => hash(k * 31 + i, v * 17 + 5, 7 - S.seed); g.fillStyle = 'rgba(20,14,8,.32)'; g.beginPath(); g.ellipse(1.2, 1.64, .72, .27, 0, 0, TAU); g.fill();
  // Ствол с корнями
  const trunk = (w, top) => { const p = () => { g.beginPath(); g.moveTo(1 - w * .8, top); g.lineTo(1 + w * .8, top); g.quadraticCurveTo(1 + w * .8, 1.52, 1 + w * 2, 1.68); g.quadraticCurveTo(1 + w * .5, 1.64, 1, 1.72); g.quadraticCurveTo(1 - w * .5, 1.64, 1 - w * 2, 1.67); g.quadraticCurveTo(1 - w * .8, 1.52, 1 - w * .8, top); g.closePath(); }; p(); g.lineWidth = .1; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#6b4322'; g.fill(); g.save(); p(); g.clip(); g.fillStyle = '#96673a'; g.fillRect(1 - w, top, w * .7, 1); g.restore(); };
  if (k === 2) {        // ель: ярусы лап
    trunk(.1, 1.2); const n = 4; for (let i = 0; i < n; i++) { const y = 1.42 - i * .36, r = .68 - i * .13 + R(i) * .05, h = .56, p = (s, o) => { g.beginPath(); g.moveTo(1, y - h); const m = 7; for (let q = 0; q <= m; q++) { const a = q / m * 2 - 1; g.lineTo(1 - a * r * s, y - Math.abs(a) * .1 + (q % 2 ? .1 : -.03) * s + o); } g.closePath(); };
      p(1, 0); g.lineWidth = .11; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[0]; g.fill(); g.save(); p(1, 0); g.clip(); g.beginPath(); g.moveTo(1.02, y - h - .1); g.lineTo(1 - r * 1.3, y - .02); g.lineTo(1 + r * .55, y - .02); g.closePath(); g.fillStyle = c[1]; g.fill(); g.beginPath(); g.moveTo(1, y - h - .05); g.lineTo(1 - r * 1.05, y - .1); g.lineTo(1 - r * .15, y - .12); g.closePath(); g.fillStyle = c[2]; g.fill(); g.strokeStyle = c[3]; g.lineWidth = .035; g.beginPath(); g.moveTo(.98, y - h + .1); g.lineTo(1 - r * .55, y - .17); g.stroke(); g.restore(); }
    return;
  }
  trunk(.12, .95); const B = [[1, .5, .46], [.58, .8, .38], [1.42, .8, .38], [1, .93, .42], [.72, .5, .32], [1.3, .48, .34]].map(([x, y, r], i) => [x + (R(i) - .5) * .13, y + (R(i + 9) - .5) * .12, r * (.93 + R(i + 20) * .14)]);
  for (const [x, y, r] of B) circ(g, x, y, r + .055, INK); for (const [x, y, r] of B) circ(g, x, y, r, c[0]); g.save(); g.beginPath(); for (const [x, y, r] of B) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.clip();
  for (const [x, y, r] of B) circ(g, x - r * .16, y - r * .2, r * .86, c[1]); for (const [x, y, r] of [B[3], B[2], B[1], B[5], B[4], B[0]]) { circ(g, x - r * .06, y - r * .04, r * .8, c[1]); circ(g, x - r * .24, y - r * .32, r * .56, c[2]); }
  g.lineCap = 'round'; g.lineWidth = .045; for (let i = 0; i < 13; i++) { const x = .4 + R(i + 40) * 1.2, y = .22 + R(i + 60) * .95, up = x + y < 1.75; g.strokeStyle = up ? c[3] : c[0]; g.beginPath(); g.arc(x, y, .085, Math.PI * (up ? 1.05 : .1), Math.PI * (up ? 1.75 : .8)); g.stroke(); } g.restore();
}, 1.25);
