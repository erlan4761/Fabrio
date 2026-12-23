'use strict';
// Вид персонажа и жуков: та же манера, что у построек. Толстый контур, объём, свет сверху слева.
// Персонаж собран из частей вокруг угла взгляда, поэтому поворачивается плавно в любую сторону.
const HERO = {
  base: {a: ['#f7f3e8', '#c9c6b6', '#7d7a6c', '#ffffff'], b: ['#8b9792', '#5c6763', '#333b38', '#b9c4be'], c: '#f0562e', core: '#ffb03a', k: 1},
  light_armor: {a: ['#d9e0dc', '#97a39e', '#525c58', '#ffffff'], b: ['#8b9792', '#5c6763', '#333b38', '#b9c4be'], c: '#e8a52a', core: '#ffd97a', k: 1.05},
  heavy_armor: {a: ['#c9a17a', '#8c6238', '#4a2f16', '#f0d2ae'], b: ['#a9b4c4', '#667284', '#333c4a', '#dbe4f0'], c: '#d8d2c0', core: '#ffd97a', k: 1.14},
  modular_armor: {a: ['#d3dcd8', '#8d9a95', '#48524e', '#ffffff'], b: ['#5f6b67', '#3b4441', '#1f2624', '#8f9c97'], c: '#ffb03a', core: '#ffb03a', k: 1.12},
  power_armor: {a: ['#f5cb45', '#bb861b', '#5e4109', '#ffeb9a'], b: ['#5f6b67', '#3b4441', '#1f2624', '#8f9c97'], c: '#4fd0f0', core: '#4fe4ff', k: 1.18},
  power_armor2: {a: ['#5fc3c6', '#28777e', '#0f3c42', '#b0f2f2'], b: ['#454d4b', '#2b3134', '#15181a', '#6f7a75'], c: '#ff8a4d', core: '#ff8a4d', k: 1.22}
};
const SOLE = ['#5a4536', '#33251b'], GLOVE = ['#5c5148', '#3a322b'];
let heroA = null, heroGun = 0;
// Конечность из двух частей со сгибом: контур, цвет, блик
function bone(g, x, y, p, q, bend, w, c) {
  const dx = p - x, dy = q - y, ex = (x + p) / 2 - dy * bend, ey = (y + q) / 2 + dx * bend;
  limb(g, x, y, ex, ey, w + .035, w * .92 + .035, INK); limb(g, ex, ey, p, q, w * .92 + .035, w * .78 + .035, INK); limb(g, x, y, ex, ey, w, w * .92, c[1]); limb(g, ex, ey, p, q, w * .92, w * .78, c[1]);
  limb(g, x - w * .22, y - w * .2, ex - w * .22, ey - w * .2, w * .5, w * .42, c[0]); limb(g, ex - w * .2, ey - w * .2, p - w * .2, q - w * .2, w * .42, w * .32, c[0]); return [ex, ey];
}
const plate = (g, path, c, y0, y1) => { g.beginPath(); path(g); g.closePath(); g.lineJoin = 'round'; g.lineWidth = .08; g.strokeStyle = INK; g.stroke(); g.fillStyle = grad(g, -.2, y0, .16, y1, c[0], c[1]); g.fill(); };
function drawMe(g, m, now, dig) {
  const g0 = gun(), armed = !dig && g0 && (ui.fire || keys.has('Space') || S.war && !!nearestFoe(m.x, m.y, 20)); if (MODELS.me?.(g, m, now, dig, armed)) return;
  const suit = HERO[worn()] || HERO.base, {a: A, b: B, k} = suit, want = Math.atan2(m.fy, m.fx); if (heroA === null) heroA = want; let da = want - heroA; da = Math.atan2(Math.sin(da), Math.cos(da)); heroA += da * .28;
  const ca = Math.cos(heroA), sa = Math.sin(heroA), run = m.go ? 1 : 0, ph = m.step || 0, sw = run * Math.sin(ph), bob = run ? Math.abs(Math.cos(ph)) * .055 : Math.sin(now / 620) * .012;
  const rx = -sa, ry = ca * .42, fx = ca, fy = sa * .42;      // вбок и вперёд на экране
  g.save(); g.translate(m.x, m.y + .1); g.fillStyle = 'rgba(20,14,8,.34)'; g.beginPath(); g.ellipse(.1, .05, .4 * k, .17, 0, 0, TAU); g.fill();
  const back = sa < 0;      // видна спина
  // Ноги: шаг вдоль взгляда, поднятая нога идёт вперёд
  const leg = s => { const o = sw * s, l = run ? Math.max(0, Math.cos(ph) * s) : 0, hx = rx * .115 * s, hy = -.4 + ry * .115 * s - bob * .6, x = hx * 1.1 + fx * o * .2, y = ry * .13 * s + fy * o * .2 - l * .13 - .02; bone(g, hx, hy, x, y - .05, (ca >= 0 ? -1 : 1) * (.12 + l * .5) * Math.min(1, Math.abs(ca) + .15), .1 * k, B); g.save(); g.translate(x + fx * .035, y); circ(g, 0, 0, .125, INK); rr(g, -.115 + Math.min(0, fx * .07), -.075, .23 + Math.abs(fx) * .07, .14, .06, INK); rr(g, -.085 + Math.min(0, fx * .07), -.05, .17 + Math.abs(fx) * .07, .09, .04, SOLE[0]); g.restore(); };
  for (const s of ry > 0 ? [-1, 1] : [1, -1]) leg(s);
  g.translate(fx * run * .035, -bob);
  heroGun += ((armed ? 1 : 0) - heroGun) * .2;
  // Рюкзак с баллонами
  const pack = () => { const x = -fx * .2, y = -.56 - fy * .2; g.save(); g.translate(x, y); const w = .2 + Math.abs(sa) * .08; plate(g, p => rr(p, -w, -.24, w * 2, .46, .08), B, -.25, .25); if (back) { for (const s of [-1, 1]) { rr(g, s * .115 - .075, -.2, .15, .36, .07, INK); rr(g, s * .115 - .05, -.175, .1, .31, .05, grad(g, s * .115 - .05, 0, s * .115 + .05, 0, A[0], A[1])); rr(g, s * .115 - .05, -.06, .1, .045, .01, suit.c); } } else rr(g, -w + .03, -.2, .05, .36, .02, B[3]); g.restore(); };
  const hands = {}, armOf = s => {
    const sx = rx * .245 * s * k, sy = -.63 + ry * .22 * s; let hx, hy, bend = (ca >= 0 ? 1 : -1) * .22;
    if (dig) { const q = dig.x + .5 >= m.x ? 1 : -1, w = -.9 + Math.abs(Math.sin(now / 130)) * 1.5; hx = q * (.2 + Math.cos(w) * (s > 0 ? .22 : .1)); hy = -.5 + Math.sin(w) * (s > 0 ? .2 : .08); bend = q * .3; }
    else { const o = -sw * s; hx = sx * 1.12 + fx * (o * .18 + .03); hy = -.32 + ry * .1 * s + fy * o * .16 - Math.abs(o) * .03; const gx = fx * (s > 0 ? .2 : .36) + rx * .07 * s, gy = -.46 + fy * (s > 0 ? .2 : .36); hx += (gx - hx) * heroGun; hy += (gy - hy) * heroGun; }
    bone(g, sx, sy, hx, hy, bend, .082 * k, A); circ(g, hx, hy, .088, INK); circ(g, hx, hy, .06, GLOVE[0]); hands[s] = [hx, hy];
    circ(g, sx, sy - .01, .125 * k, INK); circ(g, sx, sy - .01, .1 * k, B[1]); circ(g, sx - .02, sy - .035, .072 * k, B[0]); if (k > 1.1) { g.strokeStyle = suit.c; g.lineWidth = .025; g.beginPath(); g.arc(sx, sy - .01, .085 * k, Math.PI * 1.05, Math.PI * 1.9); g.stroke(); }
  };
  const weapon = () => { if (heroGun < .15) return; const L = {pistol: .24, smg: .4, shotgun: .52, combat_shotgun: .52, launcher: .66, flamer: .54}[g0] || .42, fat = g0 === 'launcher' ? .1 : g0 === 'flamer' ? .07 : .045, x = fx * .17, y = -.48 + fy * .17, p = x + fx * L * heroGun, q = y + fy * L * heroGun; if (g0 !== 'pistol') { limb(g, x - fx * .14, y - fy * .14 + .03, x, y, .06, .06, INK); limb(g, x - fx * .13, y - fy * .13 + .03, x, y, .035, .035, '#7a4a26'); } limb(g, x, y, p, q, fat + .035, fat + .028, INK); limb(g, x, y, p, q, fat, fat * .85, '#66717a'); limb(g, x, y - fat * .35, p, q - fat * .35, fat * .35, fat * .3, '#aab6be'); };
  const pick = () => { const q = dig.x + .5 >= m.x ? 1 : -1, w = -.9 + Math.abs(Math.sin(now / 130)) * 1.5; g.save(); g.translate(q * .2, -.5); g.scale(q, 1); g.rotate(w); limb(g, -.06, 0, .62, 0, .055, .055, INK); limb(g, -.05, 0, .6, 0, .027, .027, '#a9713c'); g.beginPath(); g.arc(.32, 0, .3, -.95, .95); g.lineCap = 'round'; g.lineWidth = .15; g.strokeStyle = INK; g.stroke(); g.lineWidth = .085; g.strokeStyle = '#8fa0a8'; g.stroke(); g.lineWidth = .03; g.strokeStyle = '#eef5f8'; g.beginPath(); g.arc(.32, 0, .315, -.85, .5); g.stroke(); g.lineCap = 'butt'; rr(g, .54, -.07, .13, .14, .03, INK); rr(g, .565, -.045, .08, .09, .02, '#66717a'); g.restore(); };
  const far = ry > 0 ? -1 : 1;
  if (!back) pack(); if (back) { weapon(); if (dig) pick(); }
  if (Math.abs(ca) > .25 || back) armOf(far);
  // Туловище: сужается к поясу, на груди ядро
  const tw = (.255 - Math.abs(ca) * .045) * k; plate(g, p => { p.moveTo(-tw, -.7); p.quadraticCurveTo(0, -.82, tw, -.7); p.quadraticCurveTo(tw * 1.08, -.5, tw * .8, -.31); p.quadraticCurveTo(0, -.24, -tw * .8, -.31); p.quadraticCurveTo(-tw * 1.08, -.5, -tw, -.7); }, A, -.8, -.25);
  g.strokeStyle = A[3]; g.lineWidth = .03; g.beginPath(); g.moveTo(-tw * .88, -.66); g.quadraticCurveTo(-tw * .4, -.755, tw * .2, -.75); g.stroke();
  rr(g, -tw * .84, -.385, tw * 1.68, .095, .03, INK); rr(g, -tw * .8, -.365, tw * 1.6, .055, .02, B[1]); if (!back) { const x = ca * tw * .55; rr(g, x - .05, -.38, .1, .085, .02, suit.c); }
  if (!back) { const x = ca * tw * .62, w = .1 * Math.max(.45, sa + .25); g.beginPath(); g.ellipse(x, -.56, w + .035, .115, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(x, -.56, w, .08, 0, 0, TAU); g.fillStyle = B[1]; g.fill(); const u = .75 + .25 * Math.sin(now / 420); g.beginPath(); g.ellipse(x, -.56, w * .6, .05, 0, 0, TAU); g.fillStyle = suit.core; g.fill(); g.globalAlpha = .28 * u; circ(g, x, -.56, .17, suit.core); g.globalAlpha = 1; g.strokeStyle = B[1]; g.lineWidth = .03; g.beginPath(); g.moveTo(x - w * 2.1, -.66); g.lineTo(x - w * 1.5, -.46); g.moveTo(x + w * 2.1, -.66); g.lineTo(x + w * 1.5, -.46); g.stroke(); }
  if (!(Math.abs(ca) > .25 || back)) armOf(far); if (back) pack(); armOf(-far);
  if (!back) { if (dig) pick(); weapon(); if (dig || heroGun > .3) for (const s of [-1, 1]) { const [x, y] = hands[s]; circ(g, x, y, .082, INK); circ(g, x, y, .056, GLOVE[0]); circ(g, x - .015, y - .02, .025, '#8b7d70'); } }
  // Шлем: круглый купол, стекло смотрит туда же, куда персонаж
  const hy = -1; rr(g, -.17, -.82, .34, .11, .05, INK); rr(g, -.14, -.8, .28, .06, .03, B[1]); circ(g, 0, hy, .315, INK); circ(g, 0, hy, .275, A[2]); circ(g, 0, hy - .012, .262, A[1]); circ(g, -.03, hy - .04, .225, A[0]); g.save(); circ(g, 0, hy, .27); g.clip();
  if (sa > -.72) { const vx = ca * .125, vy = hy + .015 + Math.max(-.1, sa * .045), w = .215 - Math.abs(ca) * .055; g.globalAlpha = Math.min(1, (sa + .72) * 5); g.beginPath(); g.ellipse(vx, vy, w + .04, .165, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(vx, vy, w, .128, 0, 0, TAU); g.save(); g.clip(); g.fillStyle = grad(g, 0, vy - .13, 0, vy + .13, '#9ceaf2', '#1f6f86'); g.fillRect(-1, -2, 2, 2); g.fillStyle = 'rgba(12,40,56,.55)'; g.beginPath(); g.ellipse(vx, vy + .13, w * .8, .1, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffffd8'; g.beginPath(); g.ellipse(vx - w * .4, vy - .06, w * .32, .03, -.35, 0, TAU); g.fill(); circ(g, vx + w * .5, vy + .04, .016, '#ffffffb0'); g.restore(); g.globalAlpha = 1; }
  if (back) { rr(g, -ca * .1 - .1, hy - .05, .2, .15, .04, INK); for (const y of [0, .05]) rr(g, -ca * .1 - .075, hy - .02 + y, .15, .025, .01, B[0]); }
  g.fillStyle = suit.c; g.beginPath(); g.ellipse(-ca * .03, hy - .235, .05, .06, 0, 0, TAU); g.fill(); g.restore();
  const ex = -rx * .27 * (ca >= 0 ? -1 : 1) * Math.sign(ry || 1), ax = rx * .24; circ(g, ax, hy + .02 + ry * .2, .085, INK); circ(g, ax, hy + .02 + ry * .2, .055, B[0]); limb(g, ax, hy - .04 + ry * .2, ax * 1.12, hy - .36 + ry * .2, .025, .018, INK); circ(g, ax * 1.12, hy - .38 + ry * .2, .05, INK); circ(g, ax * 1.12, hy - .38 + ry * .2, .032, Math.floor(now / 700) % 3 ? suit.c : '#fff2c0');
  g.restore();
}

// ---------- жуки ----------
const FOEC = [['#d99a55', '#935a26', '#4a2a0e', '#ffd9a0'], ['#d4614a', '#8c2a18', '#430f07', '#ffb09a'], ['#6399d2', '#2f5a8c', '#122a47', '#bfe0ff'], ['#74bd68', '#357a34', '#133a14', '#cdf5b8'], ['#c4d568', '#77882f', '#363f12', '#f0fbb0'], ['#e0a964', '#99632a', '#452a0c', '#ffe0ac'], ['#7aaae0', '#3a659c', '#152c4c', '#cbe6ff'], ['#8bcf76', '#3f8536', '#173f12', '#d6f8c2']];
const GAIT = 8;
// Смотрит вправо. Ноги ходят тройками, жвалы чуть сжимаются
function foeSprite(k, f) {
  const spit = k > 3, c = FOEC[k], lv = k % 4; return sprite(`f${k}:${f}`, 1, 1, g => {
    g.translate(.5, .5); g.scale(.6, .6); g.fillStyle = 'rgba(20,14,8,.32)'; g.beginPath(); g.ellipse(-.08, .12, .86, .6, 0, 0, TAU); g.fill();
    const t = f / GAIT * TAU, seg = (x, y, p, q, w, v) => { limb(g, x, y, p, q, w + .045, v + .035, INK); limb(g, x, y, p, q, w, v, c[1]); limb(g, x, y - w * .3, p, q - v * .3, w * .45, v * .4, c[0]); };
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = Math.sin(t + (i % 2 ? Math.PI : 0) + (s > 0 ? Math.PI : 0)), x = .26 - i * .3, r = [.55, .05, -.5][i], kx = x + Math.sin(r) * .3 + o * .07, ky = s * (.52 + .04 * Math.cos(t + i)), tx = kx + Math.sin(r) * .28 + o * .13, ty = s * .92; seg(x, s * .22, kx, ky, .075, .06); seg(kx, ky, tx, ty, .055, .018); circ(g, kx, ky, .07, INK); circ(g, kx, ky, .04, c[3]); }
    const oval = (x, y, a, b, col) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = col; g.fill(); }, shell = (x, a, b) => { oval(x, 0, a + .055, b + .055, INK); oval(x, 0, a, b, c[2]); oval(x, -.02, a * .96, b * .92, grad(g, x, -b, x, b, c[0], c[1])); };
    if (spit) {      // мешок с кислотой просвечивает
      oval(-.42, 0, .54, .47, INK); oval(-.42, 0, .485, .415, '#7d9416'); oval(-.44, -.03, .43, .35, grad(g, -.4, -.4, -.4, .35, '#f2ff9a', '#b4cf2e')); for (const [x, y, r] of [[-.62, .12, .07], [-.36, .2, .05], [-.5, -.18, .045], [-.24, -.05, .06]]) circ(g, x, y, r, '#eaff8acc'); g.strokeStyle = c[2]; g.lineWidth = .05; for (const x of [-.7, -.42, -.14]) { g.beginPath(); g.ellipse(x - .1, 0, .12, .36 - Math.abs(x + .42) * .35, 0, -1.4, 1.4); g.stroke(); } oval(-.55, -.2, .14, .05, '#ffffffb0');
    } else {         // два надкрылья со швом посередине
      shell(-.36, .56, .47); g.strokeStyle = c[2]; g.lineWidth = .045; g.beginPath(); g.moveTo(.16, 0); g.lineTo(-.92, 0); g.stroke(); g.lineWidth = .035; for (const x of [-.72, -.46, -.2]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, s * .05); g.quadraticCurveTo(x + .09, s * .2, x + .02, s * (.4 - Math.abs(x + .36) * .28)); g.stroke(); }
      g.strokeStyle = c[3]; g.lineWidth = .05; g.lineCap = 'round'; g.beginPath(); g.ellipse(-.38, -.02, .44, .34, 0, Math.PI * 1.12, Math.PI * 1.55); g.stroke(); g.lineCap = 'butt';
    }
    for (let i = 0; i < lv + (spit ? 0 : 1); i++) for (const s of [-1, 1]) { const x = -.62 + i * .23, y = s * (spit ? .4 : .42 - Math.abs(x + .36) * .25); g.beginPath(); g.moveTo(x - .07, y); g.lineTo(x - .1, y + s * (.13 + lv * .035)); g.lineTo(x + .07, y); g.closePath(); g.lineWidth = .06; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[3]; g.fill(); }
    shell(.16, .3, .36); g.strokeStyle = c[2]; g.lineWidth = .04; g.beginPath(); g.ellipse(.06, 0, .2, .3, 0, -1, 1); g.stroke();
    const j = Math.sin(t) * .05; for (const s of [-1, 1]) { g.lineJoin = 'round'; g.beginPath(); g.moveTo(.62, s * .2); g.quadraticCurveTo(1.02, s * (.36 - j), 1.06, s * (.04 + Math.abs(j))); g.quadraticCurveTo(.9, s * (.2 - j), .66, s * .06); g.closePath(); g.lineWidth = .08; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#f3e4c2'; g.fill(); if (lv) { g.lineWidth = .07; g.beginPath(); g.moveTo(.42, s * .2); g.quadraticCurveTo(.6, s * .5, .86, s * (.52 + j)); g.stroke(); g.lineWidth = .03; g.strokeStyle = c[0]; g.stroke(); } }
    circ(g, .5, 0, .29, INK); circ(g, .5, 0, .24, c[1]); circ(g, .48, -.03, .2, c[0]); for (const s of [-1, 1]) { circ(g, .6, s * .13, .085, INK); circ(g, .6, s * .13, .055, spit ? '#ff7a3a' : '#ffe14a'); circ(g, .615, s * .13 - .015, .02, '#fff'); } if (lv > 1) { g.beginPath(); g.moveTo(.5, -.07); g.lineTo(.82, 0); g.lineTo(.5, .07); g.closePath(); g.lineWidth = .06; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[3]; g.fill(); }
  }, lv > 1 ? 2.2 : 1.5);
}
// Гнездо: бугристые мешки вокруг живой пасти
const nestSprite = () => sprite('nest', 3, 3, g => {
  g.fillStyle = 'rgba(30,14,10,.35)'; g.beginPath(); g.ellipse(1.6, 1.85, 1.8, 1.35, 0, 0, TAU); g.fill();
  for (const [x, y, r] of [[.3, 2.5, .2], [2.85, 2.4, .22], [2.95, 1.2, .18], [.12, 1.3, .2]]) { circ(g, x, y, r + .06, INK); circ(g, x, y, r, '#8c3a56'); circ(g, x - r * .25, y - r * .3, r * .5, '#d98aa4'); }
  const sac = (x, y, r) => { circ(g, x, y, r + .07, INK); const q = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r); q.addColorStop(0, '#eba6ba'); q.addColorStop(.5, '#b45a76'); q.addColorStop(1, '#6a2640'); circ(g, x, y, r, q); g.strokeStyle = '#7d304aaa'; g.lineWidth = .04; for (const a of [.3, 1.2, 2.2]) { g.beginPath(); g.moveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); g.quadraticCurveTo(x + Math.cos(a + .3) * r * .7, y + Math.sin(a + .3) * r * .7, x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.stroke(); } circ(g, x - r * .38, y - r * .45, r * .13, '#ffe0e8c0'); };
  for (const [x, y, r] of [[.8, .9, .58], [2.25, .85, .56], [1.5, .62, .5], [1.5, 1.45, 1.12], [.62, 1.85, .6], [2.42, 1.8, .62], [1.5, 2.3, .7]]) sac(x, y, r);
  g.beginPath(); g.ellipse(1.5, 1.42, .72, .6, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(1.5, 1.42, .64, .52, 0, 0, TAU); g.fillStyle = '#d06a88'; g.fill(); g.beginPath(); g.ellipse(1.5, 1.46, .5, .4, 0, 0, TAU); g.fillStyle = '#14060a'; g.fill(); circ(g, 1.5, 1.6, .16, '#5c1626');
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, e = (r, d) => [1.5 + Math.cos(a + d) * r * .56, 1.44 + Math.sin(a + d) * r * .46]; g.beginPath(); g.moveTo(...e(1.04, -.17)); g.lineTo(...e(.52, 0)); g.lineTo(...e(1.04, .17)); g.closePath(); g.lineWidth = .05; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#f6ead0'; g.fill(); }
}, 1.5);
// Червь: кольца тянутся к цели, наверху пасть
const WORMC = [['#e08aa0', '#a5506a', '#571f31', '#ffd0dc'], ['#eba870', '#b0672e', '#5a2c0c', '#ffdcb4'], ['#86b4ea', '#446ca4', '#1a3256', '#d0e8ff'], ['#93d67c', '#478a3b', '#1b4416', '#dcfacb']];
function drawWorm(g, n, now) {
  const lv = +n.k.slice(4) || 1, c = WORMC[lv - 1], m = [1, 1.15, 1.35, 1.6][lv - 1], a = n.a ?? 1, sw = Math.sin(now / 500 + n.x) * .12, lx = Math.cos(a), ly = Math.sin(a); g.save(); g.translate(n.x + 1, n.y + 1.2); g.scale(m, m);
  g.fillStyle = 'rgba(20,12,8,.35)'; g.beginPath(); g.ellipse(.06, .08, 1, .72, 0, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + 1, x = Math.cos(q) * .74, y = Math.sin(q) * .5; circ(g, x, y, .2, INK); circ(g, x, y, .155, '#7d5636'); circ(g, x - .04, y - .05, .09, '#a97b50'); } g.beginPath(); g.ellipse(0, 0, .66, .44, 0, 0, TAU); g.fillStyle = '#1b0e08'; g.fill();
  let px = 0, py = 0; for (let i = 0; i < 8; i++) { const q = i / 7; px = (lx * .55 + sw) * q * q; py = .05 - q * 1.35 + ly * .3 * q; const r = .5 - q * .13 + (i === 7 ? .05 : 0); circ(g, px, py, r + .045, INK); const f = g.createRadialGradient(px - r * .4, py - r * .4, r * .1, px, py, r); f.addColorStop(0, c[3]); f.addColorStop(.35, c[0]); f.addColorStop(1, c[1]); circ(g, px, py, r, f); if (lv > 1 && i < 7 && i % 2) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px + s * r * .85, py - .09); g.lineTo(px + s * (r + .1 + lv * .035), py - .05); g.lineTo(px + s * r * .85, py + .07); g.closePath(); g.lineWidth = .05; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[3]; g.fill(); } }
  const hx = px + lx * .13, hy = py + ly * .11, w = .23 + Math.sin(now / 260 + n.y) * .015; circ(g, hx, hy, w + .05, INK); circ(g, hx, hy, w, c[2]); circ(g, hx, hy, w * .72, '#1a070b'); circ(g, hx, hy, w * .4, '#d8f06a'); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU; g.beginPath(); for (const [d, r] of [[-.2, 1], [0, .5], [.2, 1]]) g.lineTo(hx + Math.cos(q + d) * w * r, hy + Math.sin(q + d) * w * r); g.closePath(); g.fillStyle = '#f6ead0'; g.fill(); }
  g.restore();
}
// Тело с вещами: лежащий скафандр
function drawFallen(g, c) {
  const {a: A, b: B, c: hot} = HERO.base; g.save(); g.translate(c.x, c.y); g.fillStyle = 'rgba(20,14,8,.32)'; g.beginPath(); g.ellipse(.05, .1, .72, .32, 0, 0, TAU); g.fill(); g.rotate(-.18);
  for (const s of [-1, 1]) { bone(g, .16, s * .09, .58, s * .17, s * .12, .095, B); circ(g, .62, s * .18, .115, INK); circ(g, .62, s * .18, .08, SOLE[0]); bone(g, -.16, s * .2, .1, s * .37, s * .2, .08, A); circ(g, .1, s * .37, .08, INK); circ(g, .1, s * .37, .055, GLOVE[0]); }
  rr(g, -.27, -.23, .5, .46, .12, INK); rr(g, -.23, -.19, .42, .38, .09, grad(g, 0, -.2, 0, .2, A[0], A[1])); rr(g, .08, -.19, .07, .38, .01, B[1]); circ(g, -.05, 0, .085, INK); circ(g, -.05, 0, .055, '#6b5a44');
  circ(g, -.42, 0, .285, INK); circ(g, -.42, 0, .245, A[1]); circ(g, -.44, -.03, .2, A[0]); g.beginPath(); g.ellipse(-.4, .01, .13, .19, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(-.4, .01, .095, .155, 0, 0, TAU); g.fillStyle = '#35616e'; g.fill(); g.strokeStyle = '#cfe6ea'; g.lineWidth = .02; g.beginPath(); g.moveTo(-.46, -.08); g.lineTo(-.39, .01); g.lineTo(-.43, .06); g.lineTo(-.35, .12); g.stroke(); circ(g, -.6, .02, .04, hot); g.restore();
}
