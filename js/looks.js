'use strict';
// Новый вид построек в стиле манипулятора: толстый тёмный контур, объёмные детали, шарниры, свет сверху слева.
// LOOK[тип] = {still: неподвижная часть (один раз попадает в кэш), live: подвижная часть, каждый кадр}.
// Рисуют в клетках от левого верхнего угла постройки; m переводит точки с учётом поворота, а свет и объём не вращаются.
const LOOK = (() => {
  const K = '#1c1a17', SH = 'rgba(20,14,8,.3)';
  // Палитра: светлый, основной, тёмный, блик
  const C = {
    steel: ['#c6d0cb', '#8b9792', '#4c5652', '#f1f6f3'], dark: ['#707c77', '#4a5450', '#2a302d', '#9ba7a1'], black: ['#4a524e', '#30363a', '#191c1b', '#747f7a'],
    white: ['#f3efe3', '#c2bfb1', '#77756a', '#ffffff'], yellow: ['#f2c33c', '#b9851a', '#5b3f08', '#ffe48a'], orange: ['#ff9a4d', '#cf5a1c', '#6b2607', '#ffc794'],
    red: ['#f0694c', '#b0351c', '#551307', '#ffa28c'], blue: ['#6fb1ee', '#2f6db0', '#0f2f55', '#b4dcff'], teal: ['#63bfc2', '#2c7f86', '#103f45', '#a9ecec'],
    green: ['#8bcf74', '#43924a', '#174420', '#c4f2b0'], sage: ['#a3bfae', '#65857a', '#2f4640', '#d6ebdd'], olive: ['#a9b98a', '#6c7f50', '#323f22', '#d8e5bd'],
    purple: ['#cb93ea', '#8444ad', '#3a124f', '#eccbff'], wood: ['#d39a58', '#9a632c', '#54300f', '#f3c88f'], copper: ['#ec9a62', '#b35c2a', '#5a270d', '#ffcda6'],
    stone: ['#cfc0a0', '#968464', '#564a33', '#efe3c8'], brown: ['#c08a5f', '#80502f', '#40230f', '#e5b78f'], pipe: ['#b9a08a', '#836a55', '#43321f', '#e8d6c2'], rust: ['#c9774a', '#8a4527', '#431c0c', '#eeb08a']
  };
  const out = (g, w = .09) => { g.strokeStyle = K; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
  // Короб: крышка сверху, спереди видна стенка высотой z
  function box(g, x, y, w, h, z, r, c, shade = true) {
    if (shade) rr(g, x + .1, y + .14, w, h, r, SH);
    rr(g, x, y, w, h, r); out(g, .11); g.fillStyle = grad(g, 0, y + h - z - r, 0, y + h, c[1], c[2]); g.fill();
    rr(g, x, y, w, h - z + .035, r, K); lid(g, x, y, w, h - z, r, c);
  }
  function lid(g, x, y, w, h, r, c) {
    rr(g, x, y, w, h, r, grad(g, x, y, x + w * .35, y + h, c[0], c[1]));
    g.save(); g.clip(); g.strokeStyle = c[3]; g.lineWidth = .055; rr(g, x + .015, y + .02, w + .2, h + .2, r); g.stroke(); g.restore();
  }
  // Утопленная ниша
  function pit(g, x, y, w, h, r, col = '#22282a') { rr(g, x, y, w, h, r, K); rr(g, x + .045, y + .07, w - .09, h - .115, r * .8, col); }
  function hole(g, x, y, r, col = '#22282a') { circ(g, x, y, r, K); circ(g, x, y + .02, r - .06, col); }
  // Цилиндр: y — середина нижнего круга, z — высота
  function cyl(g, x, y, r, z, c, shade = true) {
    if (shade) { rr(g, x - r + .12, y - r + .16, r * 2, r * 2, r, SH); }
    rr(g, x - r, y - z - r, r * 2, r * 2 + z, r); out(g, .11);
    const q = g.createLinearGradient(x - r, 0, x + r, 0); q.addColorStop(0, c[1]); q.addColorStop(.28, c[0]); q.addColorStop(.6, c[1]); q.addColorStop(1, c[2]); g.fillStyle = q; g.fill();
    circ(g, x, y - z + .03, r, c[2]); disc(g, x, y - z, r, c);
  }
  function disc(g, x, y, r, c) { circ(g, x, y, r, c[1]); circ(g, x - r * .07, y - r * .1, r * .86, c[0]); g.strokeStyle = c[3]; g.lineWidth = Math.min(.05, r * .16); g.beginPath(); g.arc(x, y, r * .9, Math.PI * 1.02, Math.PI * 1.55); g.stroke(); }
  function ball(g, x, y, r, c, shade = true) {
    if (shade) circ(g, x + .1, y + .15, r, SH);
    circ(g, x, y, r + .055, K); circ(g, x, y, r, c[2]); circ(g, x - r * .06, y - r * .09, r * .88, c[1]); circ(g, x - r * .16, y - r * .22, r * .64, c[0]); circ(g, x - r * .34, y - r * .42, r * .17, c[3]);
  }
  // Лежащая бочка: стенка светлее посередине
  function barrel(g, x, y, w, h, vert, c, r = .3) {
    rr(g, x + .1, y + .14, w, h, r, SH); rr(g, x, y, w, h, r); out(g, .11);
    const q = vert ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, c[1]); q.addColorStop(.25, c[0]); q.addColorStop(.36, c[3]); q.addColorStop(.48, c[0]); q.addColorStop(.75, c[1]); q.addColorStop(1, c[2]); g.fillStyle = q; g.fill();
  }
  // Обруч поперёк бочки
  function hoop(g, x, y, w, h, vert, c) { rr(g, x, y, w, h, .04, K); const p = .035; const q = vert ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, c[1]); q.addColorStop(.32, c[3]); q.addColorStop(.6, c[1]); q.addColorStop(1, c[2]); rr(g, x + (vert ? 0 : p), y + (vert ? p : 0), w - (vert ? 0 : p * 2), h - (vert ? p * 2 : 0), .02, q); }
  function tube(g, pts, w, c) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const go = (lw, col, o) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x + o, y + o); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
    go(w + .1, K, 0); go(w, c[2], 0); go(w * .72, c[1], -w * .08); go(w * .4, c[0], -w * .13); go(w * .13, c[3], -w * .2); g.restore();
  }
  const bolt = (g, x, y, r = .05) => { circ(g, x, y, r + .02, K); circ(g, x - .008, y - .012, r - .008, '#b4bfb9'); };
  const bolts4 = (g, x, y, w, h, r) => { for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) bolt(g, a, b, r); };
  function joint(g, x, y, r, c) { circ(g, x, y, r + .05, K); circ(g, x, y, r, c[1]); circ(g, x - r * .07, y - r * .14, r * .72, c[0]); circ(g, x, y, r * .3, K); }
  function hazard(g, x, y, w, h) { g.save(); rr(g, x, y, w, h, .025, K); rr(g, x + .025, y + .025, w - .05, h - .05, .015); g.clip(); g.fillStyle = '#f2c33c'; g.fillRect(x, y, w, h); g.fillStyle = K; const n = Math.max(w, h), s = Math.min(w, h); for (let q = -s; q < n + s; q += .2) { g.beginPath(); if (w >= h) { g.moveTo(x + q, y + h); g.lineTo(x + q + .1, y + h); g.lineTo(x + q + .1 + h, y); g.lineTo(x + q + h, y); } else { g.moveTo(x, y + q); g.lineTo(x, y + q + .1); g.lineTo(x + w, y + q + .1 + w); g.lineTo(x + w, y + q + w); } g.fill(); } g.restore(); }
  function vent(g, x, y, w, h, n) { rr(g, x - .03, y - .03, w + .06, h + .06, .05, K); for (let i = 0; i < n; i++) { rr(g, x + .02, y + (i + .12) * h / n, w - .04, h / n * .5, .02, '#8f9b95'); } }
  function led(g, x, y, col, r = .055) { circ(g, x, y, r + .035, K); circ(g, x, y, r, col); circ(g, x - r * .3, y - r * .35, r * .35, '#ffffffb0'); }
  function shine(g, x, y, r, col, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col[0] === '#' ? (col.length === 4 ? col.replace(/\w/g, '$&$&') : col) + '00' : col.replace(/[\d.]+\)$/, '0)')); g.save(); g.globalAlpha *= a; circ(g, x, y, r, q); g.restore(); }
  // Стекло поверх круга
  function glass(g, x, y, r) { g.save(); circ(g, x, y, r); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(x - r * .25, y - r * .45, r * .62, r * .36, -.5, 0, TAU); g.fill(); g.restore(); circ(g, x - r * .42, y - r * .5, r * .1, '#ffffffd0'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .035; g.beginPath(); g.arc(x, y, r * .88, .3, 1.3); g.stroke(); }
  function gear(g, x, y, r, n, a, c) { gearPath(g, x + .05, y + .1, r, n, a); g.fillStyle = 'rgba(10,8,6,.45)'; g.fill(); gearPath(g, x, y + .05, r, n, a); g.fillStyle = c[2]; out(g, .11); g.fill(); gearPath(g, x, y, r, n, a); out(g, .06); g.fillStyle = grad(g, x - r, y - r, x + r * .5, y + r, c[0], c[1]); g.fill(); g.strokeStyle = c[3]; g.lineWidth = .035; g.beginPath(); g.arc(x, y, r * .68, Math.PI, Math.PI * 1.55); g.stroke(); }
  // Маленький манипулятор: основание, локоть, рабочая точка
  function arm(g, x, y, p, q, k, c, bend = 1) {
    const dx = p - x, dy = q - y, l = Math.hypot(dx, dy) || 1, n = Math.max(l * .56, .62 * k), o = Math.sqrt(Math.max(.01, n * n - l * l / 4)) * bend, ex = x + dx / 2 - dy / l * o, ey = y + dy / 2 + dx / l * o;
    circ(g, x + .05, y + .08, .27 * k, SH); circ(g, x, y, .27 * k, K); circ(g, x, y, .21 * k, C.dark[0]);
    limb(g, x, y, ex, ey, .16 * k, .13 * k, K); limb(g, x, y, ex, ey, .115 * k, .09 * k, c[1]); limb(g, x - .012, y - .02, ex - .012, ey - .02, .07 * k, .05 * k, c[0]);
    limb(g, ex, ey, p, q, .11 * k, .07 * k, K); limb(g, ex, ey, p, q, .07 * k, .035 * k, '#b9c4be');
    joint(g, x, y, .12 * k, c); joint(g, ex, ey, .1 * k, c); return [p, q];
  }
  const smoke = (g, x, y, now, n = 3, col = '#e6ded1', k = 1) => { for (let i = 0; i < n; i++) { const q = (now / 1700 + i / n) % 1; g.save(); g.globalAlpha *= (1 - q) * .42; circ(g, x + q * .45 * k, y - q * 1.25 * k, (.12 + q * .3) * k, col); g.restore(); } };
  // Повёрнутая постройка: P — точка, B — прямоугольник, D — сторона света
  function mapper(type, d) {
    const {w, h} = BUILD[type], [W, H] = dims(type, d), P = (x, y) => { const u = x - w / 2, v = y - h / 2, [a, b] = [[u, v], [-v, u], [-u, -v], [v, -u]][d]; return [W / 2 + a, H / 2 + b]; };
    return {d, W, H, P, vert: !(d & 1), D: q => (q + d) % 4, B: (x, y, a, b) => { const p = P(x, y), q = P(x + a, y + b); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; }};
  }
  // Патрубок от середины клетки к краю, на конце фланец
  function stub(g, m, x, y, q, c = C.pipe, deep = 0) {
    const [a, b] = m.P(x + .5, y + .5), d = m.D(q), ux = DX[d], uy = DY[d]; g.save(); g.beginPath(); g.rect(-.5, -.5, m.W + 1, m.H + 1); g.clip();
    tube(g, [[a - ux * deep, b - uy * deep], [a + ux * .42, b + uy * .42]], .36, c); const fx = a + ux * .43, fy = b + uy * .43; flange(g, fx, fy, d, c); g.restore();
  }
  function flange(g, x, y, d, c, s = .33) { const h = d & 1; rr(g, x - (h ? .1 : s), y - (h ? s : .1), h ? .2 : s * 2, h ? s * 2 : .2, .05, K); const q = h ? grad(g, 0, y - s, 0, y + s, c[0], c[2]) : grad(g, x - s, 0, x + s, 0, c[0], c[2]); rr(g, x - (h ? .06 : s - .04), y - (h ? s - .04 : .06), h ? .12 : s * 2 - .08, h ? s * 2 - .08 : .12, .03, q); }
  const ports = (g, m, type, c) => { for (const [x, y, q] of BUILD[type].ports) stub(g, m, x, y, q, c, .3); };
  // Стрелка выдачи на лотке
  function chute(g, m, x, y, c) { const [a, b] = m.P(x + .5, y), d = m.d, h = d & 1; g.save(); g.translate(a, b); rr(g, h ? -.3 : -.36, h ? -.36 : -.3, h ? .6 : .72, h ? .72 : .6, .08, K); rr(g, h ? -.25 : -.31, h ? -.31 : -.25, h ? .5 : .62, h ? .62 : .5, .05, c[1]); g.rotate(d * Math.PI / 2); rr(g, -.22, -.26, .44, .5, .03, '#2a2e2c'); arrow(g, 0, .02, .14, '#ffd34d'); g.restore(); }
  const item = (g, i, x, y, s) => { circ(g, x, y, s * .56, K); circ(g, x, y, s * .56 - .05, '#39423f'); g.drawImage(itemIcon(i), x - s / 2, y - s / 2, s, s); };
  // Плита любой формы: pts — нижний контур, z — высота, r — скругление углов
  const ngon = (x, y, r, n, a = 0, k = 1) => Array.from({length: n}, (_, i) => [x + Math.cos(a + i / n * TAU) * r, y + Math.sin(a + i / n * TAU) * r * k]);
  function slab(g, pts, z, c, r = .14, shade = true) {
    const n = pts.length, path = (dx, dy) => { const m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2 + dx, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2 + dy]; g.beginPath(); g.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) g.arcTo(pts[i][0] + dx, pts[i][1] + dy, ...m(i), r); g.closePath(); };
    const ys = pts.map(q => q[1]), top = Math.min(...ys), low = Math.max(...ys); if (shade) { path(.11, .15); g.fillStyle = SH; g.fill(); }
    for (let q = 0; q <= z; q += .03) { path(0, -q); out(g, .11); } g.fillStyle = grad(g, 0, low - z - .1, 0, low, c[1], c[2]); for (let q = 0; q <= z; q += .03) { path(0, -q); g.fill(); }
    path(0, -z + .035); g.fillStyle = K; g.fill(); path(0, -z); g.fillStyle = grad(g, 0, top - z, 0, low - z, c[0], c[1]); g.fill(); g.save(); g.clip(); path(.02, .03 - z); g.strokeStyle = c[3]; g.lineWidth = .05; g.globalAlpha = .75; g.stroke(); g.restore();
  }
  // Опора станка: лапа от корпуса и круглая пятка на земле
  function foot(g, x, y, p, q, c) { circ(g, p + .09, q + .12, .25, SH); circ(g, p, q + .05, .25, K); circ(g, p, q + .03, .2, C.dark[2]); circ(g, p, q - .02, .2, C.dark[0]); limb(g, x, y, p, q - .04, .24, .14, K); limb(g, x, y, p, q - .04, .185, .09, c[1]); limb(g, x - .02, y - .05, p - .02, q - .08, .08, .04, c[0]); bolt(g, p, q - .04, .05); }
  // Стеклянная колба с крышкой
  function flask(g, x, y, r, z, col) { cyl(g, x, y, r, z, [col, col, K, '#ffffffc0']); rr(g, x - r * .6, y - z, r * .3, z, r * .14, 'rgba(255,255,255,.55)'); circ(g, x, y - z, r + .03, K); disc(g, x, y - z, r - .02, C.steel); }
  const L = {};

  // ---------- производство ----------
  // Круглый барабан на лапах: сбоку баки и мотор, спереди пульт. Чем выше уровень, тем больше навешано.
  const asm = (type, c, n) => L[type] = {
    still(g, m) {
      for (const [x, y, p, q] of [[.8, .8, .3, .38], [2.2, .8, 2.7, .38], [.75, 2.1, .3, 2.6], [2.25, 2.1, 2.7, 2.6]]) foot(g, x, y, p, q, c);
      slab(g, ngon(1.5, 1.62, 1.27, 10, .1), .16, C.dark, .1); barrel(g, .06, .98, .42, 1, true, C.steel, .2); for (const y of [1.16, 1.68]) hoop(g, .06, y, .42, .12, true, c); tube(g, [[.27, 1.02], [.27, .74], [.72, .6]], .15, C.copper);
      if (n > 1) { cyl(g, 2.7, 1.42, .23, .4, C.steel); cyl(g, 2.66, 1.95, .27, .46, c); tube(g, [[2.7, .98], [2.5, .7], [2.2, .55]], .13, C.copper); } else { box(g, 2.46, 1.1, .46, .78, .1, .16, c); vent(g, 2.55, 1.2, .28, .4, 4); }
      if (n > 2) { cyl(g, 1.05, .42, .2, .42, C.dark); cyl(g, 1.95, .42, .2, .42, C.dark); for (const x of [1.05, 1.95]) circ(g, x, 0, .11, '#0d0a08'); }
      cyl(g, 1.5, 1.72, 1.06, .38, c, false); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + .1; bolt(g, 1.5 + Math.cos(a) * .97, 1.34 + Math.sin(a) * .97, .035); } hole(g, 1.5, 1.34, .87, '#2b3432'); circ(g, 1.5, 1.38, .78, '#39443f');
      slab(g, [[.86, 2.92], [1.04, 2.4], [1.96, 2.4], [2.14, 2.92]], .12, C.dark, .08); rr(g, 1.13, 2.4, .36, .22, .04, K); rr(g, 1.16, 2.43, .3, .16, .03, '#7fe0c8'); led(g, 1.66, 2.52, '#6fe07a', .05); led(g, 1.84, 2.52, '#ffd34d', .05); if (n > 2) hazard(g, 1.08, 2.67, .84, .11);
    },
    live(g, e, now, m, s) {
      const on = e.on; if (e.rec && BUILD[type].ports && !e.flat) { if (RECIPES[e.rec].fin) stub(g, m, 1, 0, 0, C.pipe, .1); if (RECIPES[e.rec].fout) stub(g, m, 1, 2, 2, C.pipe, .1); }
      gear(g, 1.5, 1.34, .7, 12, s * .5, C.steel); circ(g, 1.5, 1.34, .47, K); circ(g, 1.5, 1.36, .42, '#2b3432'); if (e.rec) g.drawImage(itemIcon(e.rec), 1.06, .88, .88, .88);
      const A = [[.76, .62, 1], [2.24, 2.04, 1], [2.24, .62, -1], [.76, 2.04, -1]].slice(0, n + 1); A.forEach(([x, y, b], k) => { const t = s + k * 2, tx = 1.5 + (x < 1.5 ? -1 : 1) * (.4 + .1 * Math.sin(t)), ty = 1.34 + (y < 1.5 ? -1 : 1) * (.3 + .1 * Math.cos(t * 2)); arm(g, x, y, tx, ty, .78, n > 2 ? C.orange : n > 1 ? C.steel : C.yellow, b * .8); if (on && Math.sin(t * 2) > .1) { shine(g, tx, ty, .24, '#fff3b0'); circ(g, tx, ty, .055, '#fff'); } });
      if (n > 2 && on) for (const x of [1.05, 1.95]) smoke(g, x, -.05, now + x * 700, 2, '#d8d0c4', .7);
    }
  };
  asm('assembler', C.sage, 1); asm('assembler2', C.blue, 2); asm('assembler3', C.yellow, 3);
  // Буры: рама, стойка с гидравликой и вращающаяся коронка
  function bit(g, x, y, r, s, c) {
    hole(g, x, y, r + .16, '#17120d'); circ(g, x + .03, y + .08, r, 'rgba(0,0,0,.5)');
    for (let k = 0; k < 6; k++) { const a = s + k * TAU / 6, p = (q, w) => [x + Math.cos(a + w) * q, y + Math.sin(a + w) * q]; g.beginPath(); g.moveTo(...p(r * .3, -.4)); g.quadraticCurveTo(...p(r * .8, -.35), ...p(r, .05)); g.lineTo(...p(r * 1.02, .34)); g.quadraticCurveTo(...p(r * .7, .2), ...p(r * .3, .4)); g.closePath(); out(g, .09); g.fillStyle = k & 1 ? C.steel[1] : C.steel[0]; g.fill(); const [tx, ty] = p(r * .92, .16); circ(g, tx, ty, r * .11, c[0]); }
    circ(g, x, y, r * .47, K); circ(g, x, y, r * .4, c[1]); circ(g, x - .02, y - .04, r * .3, c[0]); circ(g, x, y, r * .12, K);
  }
  L.drill = {
    still(g, m, x) {
      if (x) ports(g, m, 'drill', C.green); for (const [a, b, p, q] of [[.8, .75, .3, .3], [2.2, .75, 2.7, .3], [.75, 2, .3, 2.62], [2.25, 2, 2.7, 2.62]]) foot(g, a, b, p, q, C.yellow);
      chute(g, m, 1, .06, C.steel); barrel(g, .08, 1.02, .5, .86, true, C.teal, .2); hoop(g, .08, 1.36, .5, .14, true, C.yellow); tube(g, [[.32, 1.06], [.36, .72], [.8, .5]], .13, C.black); cyl(g, 2.66, 1.72, .22, .42, C.steel);
      cyl(g, 1.5, 1.72, 1.1, .34, C.teal, false); hazard(g, 1.05, 2.56, .9, .13); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .13; bolt(g, 1.5 + Math.cos(a) * 1.03, 1.38 + Math.sin(a) * 1.03, .035); }
      hole(g, 1.5, 1.38, .96, '#17120d');
    },
    live(g, e, now, m, s) {
      bit(g, 1.5, 1.38, .76, s, C.yellow); const t = .06 * Math.sin(s * 3);
      for (const q of [-1, 1]) { const x = 1.5 + q * .98; limb(g, x, 2.02, x - q * (.42 + t), 1.5, .13, .1, K); limb(g, x, 2.02, x - q * (.42 + t), 1.5, .08, .055, C.steel[0]); limb(g, x, 2.02, x - q * .16, 1.82, .15, .15, K); limb(g, x, 2.02, x - q * .16, 1.82, .1, .1, C.yellow[0]); joint(g, x, 2.02, .11, C.yellow); }
      led(g, 2.42, .78, e.on ? '#6fe07a' : '#f0562e'); if (e.on) smoke(g, 2.3, .7, now, 3, '#d8c8ac', .8);
    }
  };
  L.burner_drill = {
    still(g, m) {
      box(g, .1, .1, 1.8, 1.8, .26, .26, C.brown); bolts4(g, .27, .27, 1.46, 1.2, .05); chute(g, m, .5, .06, C.dark); hole(g, .98, .9, .7, '#17120d');
      for (const x of [.42, .62, .82]) rr(g, x, 1.71, .12, .11, .02, K); cyl(g, 1.62, 1.5, .2, .34, C.dark); circ(g, 1.62, 1.16, .12, '#0d0a08');
    },
    live(g, e, now, m, s) { bit(g, .98, .9, .52, s, C.orange); if (e.on) { for (const x of [.42, .62, .82]) rr(g, x + .015, 1.725, .09, .08, .02, '#ff9a3c'); shine(g, .68, 1.76, .4, 'rgba(255,150,50,.6)'); smoke(g, 1.62, 1.1, now); } }
  };
  const mouth = (g, x, y, w, h, c) => { const p = k => { g.beginPath(); g.moveTo(x - w * k, y); g.lineTo(x - w * k, y - h * .45); g.arc(x, y - h * .45, w * k, Math.PI, 0); g.lineTo(x + w * k, y); g.closePath(); }; p(1.22); out(g, .1); g.fillStyle = c; g.fill(); p(1); g.fillStyle = K; g.fill(); p(.86); g.fillStyle = '#120c08'; g.fill(); return p; };
  function fire(g, x, y, w, h, now) { g.save(); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, y - h * .45); g.arc(x, y - h * .45, w, Math.PI, 0); g.lineTo(x + w, y); g.closePath(); g.clip(); g.fillStyle = grad(g, 0, y - h, 0, y, '#8a1f08', '#ff7a1f'); g.fillRect(x - w, y - h * 1.5, w * 2, h * 1.5); for (let k = 0; k < 4; k++) { const f = .65 + .35 * Math.sin(now / 85 + k * 2), a = x + (k - 1.5) * w * .5; for (const [q, c] of [[1, '#ffb03a'], [.55, '#fff0a8']]) { g.fillStyle = c; g.beginPath(); g.moveTo(a - w * .34 * q, y); g.quadraticCurveTo(a - w * .22 * q, y - h * .5 * f * q, a, y - h * .95 * f * q); g.quadraticCurveTo(a + w * .22 * q, y - h * .5 * f * q, a + w * .34 * q, y); g.fill(); } } g.restore(); shine(g, x, y, w * 1.9, 'rgba(255,140,40,.45)'); }
  L.furnace = {
    still(g) {
      box(g, .1, .34, 1.8, 1.56, .22, .3, C.stone); g.save(); rr(g, .1, .34, 1.8, 1.56, .3); g.clip(); g.strokeStyle = '#5a4c34'; g.lineWidth = .035; g.beginPath(); for (const [y, l] of [[.78, [.5, 1.5]], [1.2, [.32, 1.7]], [1.68, [.3, 1.72]]]) { g.moveTo(.1, y); g.lineTo(1.9, y); } for (const [x, y] of [[.42, .78], [1.6, .78], [.28, 1.2], [1.74, 1.2]]) { g.moveTo(x, y); g.lineTo(x, y + .42); } g.stroke(); g.restore();
      cyl(g, 1, .78, .56, .3, C.stone, false); g.strokeStyle = '#5a4c34'; g.lineWidth = .035; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; g.beginPath(); g.moveTo(1 + Math.cos(a) * .34, .48 + Math.sin(a) * .34); g.lineTo(1 + Math.cos(a) * .55, .48 + Math.sin(a) * .55); g.stroke(); } hole(g, 1, .48, .33, '#120c08'); mouth(g, 1, 1.72, .38, .52, C.stone[2]);
    },
    live(g, e, now) { if (!e.on) return; shine(g, 1, .5, .3, '#ff7a2b', .8 + .2 * Math.sin(now / 90)); fire(g, 1, 1.72, .33, .52, now); smoke(g, 1, .42, now, 4); }
  };
  L.steel_furnace = {
    still(g) {
      box(g, .1, .3, 1.8, 1.6, .26, .2, C.dark); bolts4(g, .25, .45, 1.5, 1, .045); cyl(g, 1, 1.02, .7, .42, C.steel, false); g.save(); rr(g, .3, -.1, 1.4, 1.84, .7); g.clip(); g.strokeStyle = K; g.lineWidth = .05; for (const o of [.18, .34]) { g.beginPath(); g.arc(1, .6 + o, .7, 0, Math.PI); g.stroke(); } g.restore();
      circ(g, 1, .6, .47, K); circ(g, 1, .6, .42, C.orange[1]); circ(g, .97, .57, .35, C.orange[0]); hole(g, 1, .6, .25, '#120c08'); mouth(g, 1, 1.76, .4, .48, C.orange[1]); for (const x of [.3, 1.7]) led(g, x, 1.76, '#ffb03a', .05);
    },
    live(g, e, now) { if (!e.on) return; shine(g, 1, .6, .26, '#ff8a2b', .85 + .15 * Math.sin(now / 90)); fire(g, 1, 1.76, .35, .48, now); smoke(g, 1, .5, now, 4); }
  };
  // Круглая печь: медные катушки по кругу, три электрода и трансформатор
  L.electric_furnace = {
    still(g) {
      slab(g, ngon(1.5, 1.68, 1.36, 8, TAU / 16), .12, C.dark, .16); for (const [x, y, c] of [[.3, 2.5, C.copper], [2.7, 2.5, C.copper]]) { cyl(g, x, y, .24, .42, C.white); circ(g, x, y - .42, .12, K); circ(g, x, y - .44, .08, c[0]); }
      tube(g, [[.3, 2.1], [.5, 2.62], [1.1, 2.72]], .11, C.black); tube(g, [[2.7, 2.1], [2.5, 2.62], [1.9, 2.72]], .11, C.black);
      cyl(g, 1.5, 1.74, 1.18, .46, C.white, false); for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + .17; g.save(); g.translate(1.5 + Math.cos(a) * .98, 1.28 + Math.sin(a) * .98); g.rotate(a); rr(g, -.15, -.1, .3, .2, .06, K); rr(g, -.11, -.065, .22, .13, .04, k & 1 ? C.copper[1] : C.copper[0]); g.restore(); }
      hole(g, 1.5, 1.28, .8, '#1d1512'); slab(g, [[1, 2.94], [1.12, 2.5], [1.88, 2.5], [2, 2.94]], .12, C.dark, .08); led(g, 1.3, 2.6, '#58b8ff'); led(g, 1.7, 2.6, '#f0562e'); vent(g, 1.42, 2.55, .16, .12, 2);
    },
    live(g, e, now) {
      const x = 1.5, y = 1.28, f = e.on ? .75 + .25 * Math.sin(now / 160) : 0; if (e.on) shine(g, x, y, .95, 'rgba(255,130,40,.85)', f);
      for (const r of [.62, .4, .18]) { circ(g, x, y, r); g.strokeStyle = K; g.lineWidth = .14; g.stroke(); g.strokeStyle = e.on ? '#ff7a2b' : '#7a5a4a'; g.lineWidth = .08; g.stroke(); if (e.on) { g.strokeStyle = '#ffe9a8'; g.lineWidth = .03; g.stroke(); } }
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3, c = Math.cos(a), d = Math.sin(a); limb(g, x + c * 1.02, y + d * 1.02, x + c * .5, y + d * .5, .13, .08, K); limb(g, x + c * 1.02, y + d * 1.02, x + c * .5, y + d * .5, .08, .035, C.steel[0]); joint(g, x + c * 1.02, y + d * 1.02, .13, C.blue); }
    }
  };
  // Обсерватория: стеклянный купол, колбы сбоку и антенна
  L.lab = {
    still(g) {
      slab(g, ngon(1.5, 1.72, 1.34, 6, 0, .98), .2, C.dark, .2); cyl(g, 2.52, .86, .3, .34, C.white); limb(g, 2.52, .5, 2.7, .02, .07, .05, K); limb(g, 2.52, .5, 2.7, .02, .03, .02, C.steel[0]); circ(g, 2.7, 0, .11, K); circ(g, 2.7, 0, .07, '#f0562e');
      barrel(g, .16, .56, .5, .8, true, C.white, .22); hoop(g, .16, .9, .5, .13, true, C.blue); tube(g, [[.4, 1.3], [.36, 1.7], [.62, 1.95]], .13, C.copper);
      cyl(g, 1.5, 1.66, 1.08, .36, C.white, false); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + .13; bolt(g, 1.5 + Math.cos(a) * .99, 1.3 + Math.sin(a) * .99, .035); } hole(g, 1.5, 1.3, .9, '#143240');
      [['#d8351c', .5, 2.52], ['#43a52e', .86, 2.76], ['#2f7fd8', 1.24, 2.86]].forEach(([c, x, y]) => flask(g, x, y, .16, .3, c)); slab(g, [[1.62, 2.86], [1.72, 2.5], [2.3, 2.4], [2.46, 2.7]], .1, C.white, .08); rr(g, 1.8, 2.46, .42, .2, .04, K); rr(g, 1.83, 2.49, .36, .14, .03, '#7fe0f0');
    },
    live(g, e, now, m, s) {
      const x = 1.5, y = 1.3; if (e.on) shine(g, x, y, .84, 'rgba(100,225,240,.85)', .75 + .25 * Math.sin(now / 250)); else circ(g, x, y, .78, '#1d4556');
      for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x, y, .7, .25, k * Math.PI / 3, 0, TAU); g.strokeStyle = '#0d2b38'; g.lineWidth = .11; g.stroke(); g.strokeStyle = '#c5f5f8'; g.lineWidth = .05; g.stroke(); }
      ball(g, x, y, .15, e.on ? C.yellow : C.steel, false); if (e.on) for (let k = 0; k < 3; k++) { const a = s + k * 2.1, q = k * Math.PI / 3, u = Math.cos(a) * .7, v = Math.sin(a) * .25; circ(g, x + u * Math.cos(q) - v * Math.sin(q), y + u * Math.sin(q) + v * Math.cos(q), .08, '#fff'); } glass(g, x, y, .85);
    }
  };
  L.beacon = {
    still(g) { box(g, .3, .5, 2.4, 2.35, .3, .7, C.dark); for (const [a, b] of [[.62, .92], [2.38, .92], [.62, 2.22], [2.38, 2.22]]) { limb(g, a, b, 1.5, 1.3, .17, .13, K); limb(g, a, b, 1.5, 1.3, .115, .08, C.steel[1]); limb(g, a - .02, b - .03, 1.48, 1.27, .05, .03, C.steel[3]); joint(g, a, b, .15, C.blue); } cyl(g, 1.5, 1.6, .5, .55, C.steel, false); circ(g, 1.5, 1.05, .4, K); },
    live(g, e, now) { const l = e.mods || [], c = !l.length ? C.steel : l[0][0] === 's' ? C.blue : C.green, y = .98; if (e.on && l.length) for (let k = 0; k < 2; k++) { const q = (now / 1600 + k / 2) % 1; g.save(); g.globalAlpha *= (1 - q) * .7; g.strokeStyle = c[0]; g.lineWidth = .09; circ(g, 1.5, y, .35 + q * 1.1); g.stroke(); g.restore(); } ball(g, 1.5, y, .33, c, false); }
  };
  L.radar = {
    still(g) { box(g, .2, .4, 2.6, 2.45, .34, .3, C.olive); bolts4(g, .44, .64, 2.12, 1.56, .055); cyl(g, 1.5, 1.66, .68, .2, C.steel, false); hole(g, 1.5, 1.46, .4); vent(g, .5, 2.58, .6, .18, 2); led(g, 2.36, 2.68, '#f0562e'); },
    live(g, e, now, m, s) {
      const y = 1.3; const dish = (ox, oy, k) => { g.beginPath(); g.moveTo(ox - 1.18 * k, oy - .36 * k); g.quadraticCurveTo(ox, oy + .5 * k, ox + 1.18 * k, oy - .36 * k); g.quadraticCurveTo(ox + 1.12 * k, oy + .22, ox + .55 * k, oy + .46 * k); g.quadraticCurveTo(ox, oy + .66 * k, ox - .55 * k, oy + .46 * k); g.quadraticCurveTo(ox - 1.12 * k, oy + .22, ox - 1.18 * k, oy - .36 * k); g.closePath(); };
      g.save(); g.translate(1.62, y + .22); g.rotate(s * .35); dish(0, 0, 1); g.fillStyle = SH; g.fill(); g.restore();
      g.save(); g.translate(1.5, y); g.rotate(s * .35); dish(0, 0, 1); out(g, .12); g.fillStyle = C.white[1]; g.fill(); dish(0, -.02, .9); g.fillStyle = C.white[0]; g.fill(); g.strokeStyle = '#a9a796'; g.lineWidth = .035; for (const q of [-.6, -.2, .2, .6]) { g.beginPath(); g.moveTo(q, .02 - Math.abs(q) * .25); g.lineTo(q * .8, .5 - Math.abs(q) * .2); g.stroke(); } for (const q of [-.7, .7]) limb(g, q, .02, 0, -.52, .055, .045, K); limb(g, 0, .2, 0, -.5, .08, .06, K); limb(g, 0, .2, 0, -.5, .04, .03, C.steel[0]); joint(g, 0, -.52, .11, C.red); g.restore();
    }
  };
  L.centrifuge = {
    still(g) { box(g, .1, .14, 2.8, 2.76, .32, .34, C.olive); bolts4(g, .34, .38, 2.32, 1.9, .055); for (const [x, y] of [[.92, 1.02], [2.08, 1.02], [1.5, 1.96]]) { cyl(g, x, y + .08, .58, .16, C.steel, false); hole(g, x, y - .08, .48, '#16240f'); } hazard(g, .4, 2.63, .9, .18); led(g, 2.35, 2.72, '#8dff3d', .07); },
    live(g, e, now, m, s) { [[.92, .94], [2.08, .94], [1.5, 1.88]].forEach(([x, y], k) => { if (e.on) shine(g, x, y, .5, '#8dff3d', .75 + .25 * Math.sin(now / 200 + k)); for (let q = 0; q < 3; q++) { const a = s * 2 + k + q * TAU / 3, u = x + Math.cos(a) * .28, v = y + Math.sin(a) * .28; limb(g, x, y, u, v, .1, .15, K); limb(g, x, y, u, v, .05, .1, C.steel[0]); circ(g, u, v, .055, '#8dff3d'); } joint(g, x, y, .1, C.yellow); glass(g, x, y, .46); }); if (e.rec) item(g, e.rec, 1.5, 1.28, .62); }
  };

  // ---------- нефть и жидкости ----------
  L.pumpjack = {
    still(g, m) { ports(g, m, 'pumpjack', C.pipe); box(g, .2, .5, 2.6, 2.35, .28, .22, C.dark); bolts4(g, .4, .7, 2.2, 1.66, .055); hazard(g, .5, 2.61, 1, .17); hole(g, .72, 1.95, .42, '#0d090d'); cyl(g, .72, 1.95, .22, .3, C.steel, false); box(g, 1.75, 1.3, .85, 1, .26, .12, C.green, false); vent(g, 1.93, 1.44, .5, .4, 3); },
    live(g, e, now, m, s) {
      const a = Math.sin(s * .55) * .2, px = 1.5, py = .92, hx = px - Math.cos(a) * 1, hy = py - Math.sin(a) * 1, tx = px + Math.cos(a) * .92, ty = py + Math.sin(a) * .92;
      limb(g, hx + .22, hy + .3, tx + .22, ty + .3, .14, .14, SH);
      for (const q of [-.38, .38]) { limb(g, px + q, 2.05, px, py, .12, .1, K); limb(g, px + q, 2.05, px, py, .07, .05, C.steel[q < 0 ? 0 : 1]); }
      limb(g, hx + .22, hy, .72, 1.62, .06, .06, K); limb(g, hx + .22, hy, .72, 1.62, .025, .025, '#dfe6e2');
      limb(g, tx, ty, 2.15 + Math.cos(s * .55) * .16, 1.5 + Math.sin(s * .55) * .12, .1, .08, K); limb(g, tx, ty, 2.15 + Math.cos(s * .55) * .16, 1.5 + Math.sin(s * .55) * .12, .05, .04, C.steel[0]); joint(g, 2.17, 1.52, .16, C.steel);
      limb(g, hx, hy, tx, ty, .2, .23, K); limb(g, hx, hy, tx, ty, .145, .17, C.orange[1]); limb(g, hx, hy - .05, tx, ty - .06, .07, .09, C.orange[0]);
      g.save(); g.translate(hx, hy); g.rotate(a); g.beginPath(); g.moveTo(.18, -.36); g.quadraticCurveTo(-.32, 0, .1, .5); g.lineTo(.3, .3); g.lineTo(.3, -.32); g.closePath(); out(g, .11); g.fillStyle = C.orange[1]; g.fill(); g.beginPath(); g.moveTo(.14, -.27); g.quadraticCurveTo(-.2, 0, .08, .32); g.lineTo(.16, .1); g.closePath(); g.fillStyle = C.orange[0]; g.fill(); g.restore(); joint(g, px, py, .15, C.yellow);
    }
  };
  L.chem = {
    still(g, m) {
      ports(g, m, 'chem', C.pipe); box(g, .14, .3, 2.72, 2.5, .3, .32, C.white); bolts4(g, .36, .52, 2.28, 1.72, .05); tube(g, [[.95, 1.2], [2.05, 1.2], [1.5, 2.02], [.95, 1.2]], .2, C.copper);
      for (const [x, y, r] of [[.92, 1.22, .52], [2.08, 1.22, .52], [1.5, 2.04, .46]]) { cyl(g, x, y, r, .24, C.steel, false); hole(g, x, y - .24, r - .06, '#1f2c2e'); } vent(g, .42, 2.57, .5, .16, 2); led(g, 2.3, 2.64, '#6fe07a'); led(g, 2.52, 2.64, '#ffd34d');
    },
    live(g, e, now) {
      const R = e.rec && RECIPES[e.rec], fs = R ? [...Object.keys(R.fin || {}), ...Object.keys(R.fout || {})] : [];
      [[.92, .98, .4], [2.08, .98, .4], [1.5, 1.8, .34]].forEach(([x, y, r], k) => { const f = fs[k % Math.max(1, fs.length)]; if (f) { g.save(); g.globalAlpha *= e.on ? 1 : .5; circ(g, x, y + .01, r, FLUIDS[f].c); g.restore(); g.save(); circ(g, x, y, r); g.clip(); circ(g, x + .1, y + .16, r, 'rgba(0,0,0,.16)'); if (e.on) for (let q = 0; q < 4; q++) { const t = (now / 900 + q / 4 + k * .2) % 1; circ(g, x + Math.sin(q * 3 + k) * .22, y + .3 - t * .55, .04 + t * .05, '#ffffffa0'); } g.restore(); } glass(g, x, y, r); });
      if (e.rec) item(g, e.rec, 1.5, 1.16, .66);
    }
  };
  L.refinery = {
    still(g, m) {
      ports(g, m, 'refinery', C.pipe); box(g, .15, .3, 4.7, 4.5, .36, .3, C.dark); bolts4(g, .4, .56, 4.2, 3.6, .07); hazard(g, .5, 4.52, 1.3, .2); vent(g, 3.3, 4.53, 1, .18, 2);
      rr(g, .5, .62, 4, 3.4, .2, '#00000030'); tube(g, [[1.1, 3.75], [1.1, 4.02], [3.9, 4.02], [3.9, 3.6]], .24, C.copper); tube(g, [[.7, 1.2], [4.3, 1.2]], .22, C.pipe); tube(g, [[2.5, 3.6], [2.5, 4.02]], .22, C.copper);
      const T = (x, y, r, z, c) => { cyl(g, x, y, r, z, c); for (let q = .42; q < z; q += .52) { g.strokeStyle = K; g.lineWidth = .12; g.beginPath(); g.arc(x, y - z + q, r, .05, Math.PI - .05); g.stroke(); g.strokeStyle = C.steel[1]; g.lineWidth = .055; g.stroke(); } circ(g, x, y - z, r * .56, K); circ(g, x, y - z, r * .48, c[1]); bolt(g, x, y - z, .08); };
      T(1.2, 3.3, .62, 1.75, C.white); T(3.85, 3.3, .6, 1.5, C.white); T(2.52, 3.35, .56, 2.35, C.red);
      const lx = 1.62; g.strokeStyle = K; g.lineWidth = .06; g.beginPath(); g.moveTo(lx - .1, 2.2); g.lineTo(lx - .1, 3.75); g.moveTo(lx + .1, 2.2); g.lineTo(lx + .1, 3.75); for (let y = 2.3; y < 3.7; y += .17) { g.moveTo(lx - .1, y); g.lineTo(lx + .1, y); } g.stroke();
      box(g, 3.35, 3.55, 1.05, .62, .2, .12, C.yellow, false); led(g, 3.6, 3.74, '#6fe07a', .06); led(g, 3.85, 3.74, '#ffd34d', .06); led(g, 4.1, 3.74, '#f0562e', .06); cyl(g, .72, 1.25, .13, .95, C.steel, false); circ(g, .72, .3, .08, '#0d0a08');
    },
    live(g, e, now) { if (!e.on) return; const f = .8 + .2 * Math.sin(now / 70); shine(g, .72, .1, .55, 'rgba(255,150,50,.8)', f); for (const [k, c] of [[1, '#ff7a1f'], [.62, '#ffc04a'], [.32, '#fff3c0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(.72 - .15 * k, .3); g.quadraticCurveTo(.72 - .26 * k, 0, .74, .3 - .72 * k * f); g.quadraticCurveTo(.72 + .26 * k, 0, .72 + .15 * k, .3); g.fill(); } smoke(g, 2.52, .95, now, 4, '#d8d0c4', 1.3); smoke(g, 3.85, 1.75, now + 700, 3, '#d8d0c4', 1.1); }
  };
  L.tank = {
    still(g, m) {
      ports(g, m, 'tank', C.pipe); box(g, .18, .25, 2.64, 2.6, .16, .4, C.dark); cyl(g, 1.5, 1.62, 1.16, .34, C.steel); g.save(); rr(g, .34, .12, 2.32, 2.66, 1.16); g.clip(); g.strokeStyle = K; g.lineWidth = .05; g.beginPath(); g.arc(1.5, 1.46, 1.16, 0, Math.PI); g.stroke(); g.restore();
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; bolt(g, 1.5 + Math.cos(a) * 1.02, 1.28 + Math.sin(a) * 1.02, .045); } g.strokeStyle = '#5c67627a'; g.lineWidth = .035; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .26; g.beginPath(); g.moveTo(1.5 + Math.cos(a) * .62, 1.28 + Math.sin(a) * .62); g.lineTo(1.5 + Math.cos(a) * .95, 1.28 + Math.sin(a) * .95); g.stroke(); } hole(g, 1.5, 1.28, .62, '#26302f');
      const y = 2.5; for (const x of [2.18, 2.4]) rr(g, x, 1.72, .05, .8, 0, K); for (let q = 1.78; q < y; q += .14) rr(g, 2.18, q, .27, .045, 0, K);
    },
    live(g, e) { const n = e.nodes && e.nodes.p.net, f = n && (n.water ? 'water' : n.pool > 0 ? 'steam' : n.vol > .01 ? n.liq : null); if (f) { const q = n.water ? 1 : Math.min(1, n.vol / n.lcap); g.save(); circ(g, 1.5, 1.3, .54); g.clip(); g.fillStyle = FLUIDS[f].c; g.fillRect(.9, 1.84 - 1.08 * q, 1.2, 1.1 * q); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(.9, 1.84 - 1.08 * q, 1.2, .045); g.restore(); } glass(g, 1.5, 1.28, .55); }
  };
  const net = (g, x, c, w, hub) => { const l = [0, 1, 2, 3].filter(i => x >> i & 1); for (const [o, col, k] of [[0, K, w + .12], [0, c[2], w], [-.03, c[1], w * .72], [-.055, c[0], w * .4], [-.08, c[3], w * .12]]) { g.strokeStyle = col; g.lineWidth = k; g.lineCap = 'butt'; for (const i of l) { g.beginPath(); g.moveTo(.5 + (DX[i] ? 0 : o), .5 + (DY[i] ? 0 : o)); g.lineTo(.5 + DX[i] * .51 + (DX[i] ? 0 : o), .5 + DY[i] * .51 + (DY[i] ? 0 : o)); g.stroke(); } if (hub) circ(g, .5 + o, .5 + o, k / 2 + .02, col); } return l; };
  L.pipe = {
    still(g, m, x) { circ(g, .6, .65, .28, SH); const l = net(g, x, C.pipe, .4, true); for (const i of l) flange(g, .5 + DX[i] * .43, .5 + DY[i] * .43, i, C.pipe, .29); joint(g, .5, .5, .15, C.steel); },
    live(g, e, now) { const n = e.nodes && e.nodes.p.net, f = n && (n.water ? 'water' : n.pool > 0 ? 'steam' : n.vol > .01 ? n.liq : null); if (f) { circ(g, .5, .5, .19, K); circ(g, .5, .5, .14, n.mix && now % 600 < 300 ? '#ff3a20' : FLUIDS[f].c); glass(g, .5, .5, .14); } }
  };
  // Творческие постройки: лиловые, со знаком бесконечности
  const loop = (g, x, y, r, col) => { for (const [w, c] of [[r * .95, K], [r * .5, col]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x - r, y, r * .8, 0, TAU); g.moveTo(x + r * 1.8, y); g.arc(x + r, y, r * .8, 0, TAU); g.stroke(); } };
  L.pipe_inf = { still(g, m, x) { L.pipe.still(g, m, x); ball(g, .5, .5, .3, C.purple, false); }, live(g, e, now) { const n = e.nodes && e.nodes.p.net; circ(g, .5, .5, .2, K); circ(g, .5, .5, .15, e.flt ? n && n.mix && now % 600 < 300 ? '#ff3a20' : FLUIDS[e.flt].c : '#e9d3f7'); glass(g, .5, .5, .15); loop(g, .5, .86, .085, C.purple[3]); } };
  L.power_inf = {
    still(g) { box(g, .12, .2, 1.76, 1.68, .2, .22, C.dark); box(g, .3, .34, 1.4, 1.2, .3, .16, C.purple, false); bolts4(g, .22, .3, 1.56, 1.24, .04); hazard(g, .4, 1.6, 1.2, .16); loop(g, 1, 1.24, .13, '#fff'); },
    live(g, e, now) { const on = !!e.net, q = on ? .75 + Math.sin(now / 200) * .25 : 0; ball(g, 1, .72, .27, on ? ['#fff6c4', '#ffe07a', '#d89a2a', '#fff'] : C.dark, false); if (on) shine(g, 1, .72, .75, 'rgba(255,225,130,.8)', q); }
  };
  L.pipe_under = { still(g, m) { stub(g, m, 0, 0, 0, C.pipe, .1); const [x, y, w, h] = m.B(.12, .4, .76, .54); box(g, x, y, w, h, .14, .1, C.dark); const [a, b] = m.P(.5, .62); g.save(); g.translate(a, b - .05); g.rotate(m.d * Math.PI / 2); arrow(g, 0, 0, .12, '#ffd34d'); g.restore(); } };
  L.heat_pipe = {
    still(g, m, x) { rr(g, .28, .32, .6, .6, .14, SH); net(g, x, C.copper, .5, false); box(g, .2, .18, .6, .64, .08, .14, C.copper, false); hole(g, .5, .47, .2, '#4a1e0a'); },
    live(g, e) { if (!e.hn) return; const q = Math.max(0, Math.min(1, (e.hn.T - 120) / 700)); if (!q) return; const c = `rgba(255,${Math.round(90 + 140 * q)},${Math.round(40 + 90 * q)},${.35 + .65 * q})`; g.strokeStyle = c; g.lineWidth = .11; for (let i = 0; i < 4; i++) if (e.mask >> i & 1) { g.beginPath(); g.moveTo(.5 + DX[i] * .3, .5 + DY[i] * .3); g.lineTo(.5 + DX[i] * .5, .5 + DY[i] * .5); g.stroke(); } circ(g, .5, .48, .15, c); shine(g, .5, .48, .45, 'rgba(255,140,50,.6)', q); }
  };
  L.pump = {
    still(g, m) { stub(g, m, 0, 0, 0, C.pipe, 0); const [x, y, w, h] = m.B(.1, .42, .8, 1.46); barrel(g, x, y, w, h, m.vert, C.teal, .28); const [a, b, c, d] = m.B(.1, .62, .8, .16); hoop(g, a, b, c, d, m.vert, C.steel); const [p, q] = m.P(.5, 1.3); circ(g, p, q, .34, K); circ(g, p, q, .29, C.steel[1]); hole(g, p, q, .24, '#12343a'); },
    live(g, e, now, m, s) { const [x, y] = m.P(.5, 1.3); for (let k = 0; k < 4; k++) { const a = now / 260 + k * TAU / 4; limb(g, x, y, x + Math.cos(a) * .15, y + Math.sin(a) * .15, .025, .055, '#a9ecec'); } circ(g, x, y, .055, K); }
  };

  L.mover = {
    still(g, m) { ports(g, m, 'mover', C.pipe); let [x, y, w, h] = m.B(.1, .34, .8, 1.32); box(g, x, y, w, h, .16, .16, C.dark); [x, y] = m.P(.5, 1.12); circ(g, x, y - .05, .34, K); circ(g, x, y - .05, .29, C.yellow[1]); circ(g, x - .02, y - .07, .26, C.yellow[0]); hole(g, x, y - .05, .23, '#1f2c2e'); [x, y] = m.P(.5, .58); g.save(); g.translate(x, y - .05); g.rotate(m.d * Math.PI / 2); arrow(g, 0, .02, .19, K); arrow(g, 0, .015, .125, C.yellow[0]); g.restore(); },
    live(g, e, now, m, s) { const a = e.nodes && moverEnd(e, 0), f = a && a.liq, [x, y] = m.P(.5, 1.12); if (f) circ(g, x, y - .04, .17, FLUIDS[f].c); for (let k = 0; k < 3; k++) { const q = s * .7 + k * TAU / 3; limb(g, x, y - .05, x + Math.cos(q) * .13, y - .05 + Math.sin(q) * .13, .03, .05, '#e6eeea'); } circ(g, x, y - .05, .05, K); }
  };

  // ---------- энергия ----------
  const steamPorts = (g, m, type) => { for (const [x, y, q, f] of BUILD[type].ports) stub(g, m, x, y, q, f === 's' ? C.white : C.pipe, .4); };
  L.boiler = {
    still(g, m) {
      steamPorts(g, m, 'boiler'); let [x, y, w, h] = m.B(.28, .26, 2.44, 1.6); barrel(g, x, y, w, h, !m.vert, C.red, .4); for (const o of [.55, 2.25]) { [x, y, w, h] = m.B(o, .26, .2, 1.6); hoop(g, x, y, w, h, !m.vert, C.steel); }
      const [a, b] = m.P(1.5, 1.34); rr(g, a - .42, b - .32, .84, .66, .14, K); rr(g, a - .36, b - .27, .72, .55, .1, C.dark[1]); rr(g, a - .27, b - .16, .54, .36, .06, '#120c08'); const [p, q] = m.P(.98, .62); cyl(g, p, q + .08, .17, .34, C.dark); circ(g, p, q - .26, .1, '#0d0a08');
    },
    live(g, e, now, m) { if (!e.on) return; const [a, b] = m.P(1.5, 1.34), [p, q] = m.P(.98, .62); g.save(); rr(g, a - .24, b - .13, .48, .31, .05); g.clip(); fire(g, a, b + .2, .3, .4, now); g.restore(); shine(g, a, b, .6, 'rgba(255,150,50,.5)', .8 + .2 * Math.sin(now / 80)); smoke(g, p, q - .3, now, 4); }
  };
  L.engine = {
    still(g, m) {
      steamPorts(g, m, 'engine'); let [x, y, w, h] = m.B(.34, .3, 2.32, 4.4); box(g, x, y, w, h, .22, .24, C.dark); bolts4(g, x + .17, y + .17, w - .34, h - .56, .055);
      [x, y, w, h] = m.B(.8, .55, 1.4, 1.75); barrel(g, x, y, w, h, m.vert, C.copper, .32); for (const o of [.82, 1.35, 1.88]) { [x, y, w, h] = m.B(.8, o, 1.4, .16); hoop(g, x, y, w, h, m.vert, C.steel); } const [a, b] = m.P(1.5, 3.5); hole(g, a, b, .98, '#22282a');
    },
    live(g, e, now, m, s) {
      const [x, y] = m.P(1.5, 3.5), a = s, [px, py] = m.P(1.5, 2.38), cx = x + Math.cos(a) * .42, cy = y + Math.sin(a) * .42;
      circ(g, x + .06, y + .12, .84, 'rgba(0,0,0,.4)'); circ(g, x, y, .87, K); circ(g, x, y, .81, C.yellow[1]); circ(g, x - .03, y - .05, .76, C.yellow[0]); circ(g, x, y, .6, K); circ(g, x, y, .55, '#22282a'); for (let k = 0; k < 5; k++) { const q = a + k * TAU / 5; limb(g, x, y, x + Math.cos(q) * .62, y + Math.sin(q) * .62, .13, .1, K); limb(g, x, y, x + Math.cos(q) * .62, y + Math.sin(q) * .62, .08, .055, C.yellow[1]); }
      limb(g, px, py, cx, cy, .13, .12, K); limb(g, px, py, cx, cy, .08, .07, C.steel[0]); joint(g, px, py, .13, C.steel); joint(g, cx, cy, .12, C.red); joint(g, x, y, .16, C.steel);
    }
  };
  L.turbine = {
    still(g, m) {
      steamPorts(g, m, 'turbine'); let [x, y, w, h] = m.B(.24, .3, 2.52, 4.4); box(g, x, y, w, h, .22, .3, C.dark); bolts4(g, x + .17, y + .17, w - .34, h - .56, .055); [x, y, w, h] = m.B(.62, .52, 1.76, 3.8); barrel(g, x, y, w, h, m.vert, C.blue, .6);
      for (const o of [.95, 3.85]) { [x, y, w, h] = m.B(.62, o, 1.76, .2); hoop(g, x, y, w, h, m.vert, C.yellow); } for (const o of [1.3, 3.5]) { [x, y, w, h] = m.B(.62, o, 1.76, .14); hoop(g, x, y, w, h, m.vert, C.steel); } const [a, b] = m.P(1.5, 2.5); circ(g, a, b, .92, K); circ(g, a, b, .86, C.steel[1]); circ(g, a - .03, b - .04, .8, C.steel[0]); hole(g, a, b, .74, '#152029');
    },
    live(g, e, now, m, s) { const [x, y] = m.P(1.5, 2.5); for (let k = 0; k < 11; k++) { const a = s + k * TAU / 11, p = (r, o) => [x + Math.cos(a + o) * r, y + Math.sin(a + o) * r]; g.beginPath(); g.moveTo(...p(.16, 0)); g.quadraticCurveTo(...p(.45, -.12), ...p(.66, .06)); g.lineTo(...p(.64, .38)); g.quadraticCurveTo(...p(.42, .25), ...p(.16, .5)); g.closePath(); out(g, .045); g.fillStyle = grad(g, x - .6, y - .6, x + .6, y + .6, '#f1f6f3', '#8b9792'); g.fill(); } joint(g, x, y, .17, e.load > .02 ? C.green : C.red); }
  };
  L.exchanger = {
    still(g, m) {
      steamPorts(g, m, 'exchanger'); let [x, y, w, h] = m.B(1.18, 1.5, .64, .5); rr(g, x, y, w, h, .05, K); [x, y, w, h] = m.B(1.25, 1.5, .5, .5); rr(g, x, y, w, h, .03, C.copper[1]); [x, y, w, h] = m.B(.28, .26, 2.44, 1.52); box(g, x, y, w, h, .2, .18, C.steel);
      for (const o of [.46, .72, .98, 1.86, 2.12, 2.38]) { [x, y, w, h] = m.B(o, .4, .16, 1.12); barrel(g, x, y - .03, w, h - .08, !(m.d & 1), C.copper, .07); } [x, y] = m.P(1.5, .98); hole(g, x, y - .06, .36, '#3a1608');
    },
    live(g, e, now, m) { if (!e.hn) return; const q = Math.max(0, Math.min(1, (e.hn.T - 120) / 700)), [x, y] = m.P(1.5, .98); if (q) { circ(g, x, y - .05, .27, `rgba(255,${Math.round(90 + 140 * q)},60,${.3 + .7 * q})`); shine(g, x, y - .05, .55, 'rgba(255,140,50,.7)', q); } glass(g, x, y - .06, .28); }
  };
  L.reactor = {
    still(g) {
      for (let q = 0; q < 4; q++) { g.save(); g.translate(2.5, 2.5); g.rotate(q * Math.PI / 2); for (const x of [-1.72, 1.02]) { rr(g, x, -2.5, .7, .5, .05, K); rr(g, x + .07, -2.5, .56, .5, .03, C.copper[1]); rr(g, x + .14, -2.5, .2, .5, 0, C.copper[0]); } g.restore(); }
      box(g, .16, .18, 4.68, 4.62, .4, .8, C.steel); bolts4(g, .56, .58, 3.88, 3.4, .08); for (const x of [.95, 3]) hazard(g, x, 4.5, 1.05, .21); for (const [x, y] of [[.5, 2.2], [4.5, 2.2]]) { barrel(g, x - .2, y - .85, .4, 1.7, true, C.white, .18); for (const o of [-.45, .3]) hoop(g, x - .2, y + o, .4, .16, true, C.yellow); }
      cyl(g, 2.5, 2.62, 1.72, .3, C.dark, false); circ(g, 2.5, 2.32, 1.5, K); circ(g, 2.5, 2.32, 1.44, C.white[1]); circ(g, 2.47, 2.28, 1.38, C.white[0]); for (let q = 0; q < 12; q++) { const a = q / 12 * TAU + .13; bolt(g, 2.5 + Math.cos(a) * 1.61, 2.32 + Math.sin(a) * 1.61, .06); } hole(g, 2.5, 2.32, 1.24, '#0d160c');
    },
    live(g, e, now) {
      const x = 2.5, y = 2.32, q = e.hn ? Math.max(0, Math.min(1, (e.hn.T - 120) / 700)) : 0; if (q) shine(g, x, y, 1.2, 'rgba(255,130,50,.7)', q); if (e.on) shine(g, x, y, 1.18, '#7dff3a', .55 + .15 * Math.sin(now / 300));
      for (const [a, b] of [[0, -.72], [.63, -.36], [.63, .36], [0, .72], [-.63, .36], [-.63, -.36], [0, 0]]) { circ(g, x + a, y + b + .06, .29, K); circ(g, x + a, y + b, .29, K); circ(g, x + a, y + b, .24, C.steel[1]); circ(g, x + a - .02, y + b - .03, .2, C.steel[0]); circ(g, x + a, y + b, .14, K); circ(g, x + a, y + b, .1, e.on ? '#b6ff6a' : '#47523f'); if (e.on) shine(g, x + a, y + b, .3, 'rgba(180,255,110,.8)'); } glass(g, x, y, 1.18);
    }
  };
  L.solar = {
    still(g) {
      rr(g, .2, .36, 2.75, 2.62, .1, SH); rr(g, 1.2, 1.2, .6, 1.72, .08, K); rr(g, 1.26, 1.3, .48, 1.56, .05, C.dark[1]); for (const x of [.5, 2.3]) { rr(g, x, 2.3, .2, .62, .05, K); rr(g, x + .04, 2.3, .12, .57, .03, C.dark[0]); }
      box(g, .1, .12, 2.8, 2.5, .13, .12, C.steel, false); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = .2 + i * .655, y = .22 + j * .725; rr(g, x, y, .63, .7, .05, K); rr(g, x + .035, y + .035, .56, .63, .03, grad(g, x, y, x + .5, y + .7, '#4b86d8', '#1a3570')); g.strokeStyle = '#9cc4f555'; g.lineWidth = .02; g.beginPath(); for (const q of [.2, .36]) { g.moveTo(x + q, y + .04); g.lineTo(x + q, y + .66); } for (const q of [.24, .46]) { g.moveTo(x + .04, y + q); g.lineTo(x + .59, y + q); } g.stroke(); rr(g, x + .06, y + .06, .2, .05, .02, '#cfe6ffb0'); }
      g.save(); rr(g, .2, .22, 2.6, 2.15, .05); g.clip(); g.fillStyle = 'rgba(225,240,255,.2)'; for (const [a, b] of [[.95, .6], [1.85, .2]]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(a + b, 0); g.lineTo(a + b - 1.1, 2.6); g.lineTo(a - 1.1, 2.6); g.fill(); } g.restore(); bolts4(g, .15, .17, 2.7, 2.26, .035);
    }
  };
  L.accumulator = {
    still(g) { box(g, .12, .4, 1.76, 1.5, .52, .16, C.dark); for (const [x, y] of [[.54, .72], [1.46, .72]]) { cyl(g, x, y + .1, .31, .56, C.white, false); g.strokeStyle = K; g.lineWidth = .19; g.beginPath(); g.arc(x, y - .16, .31, .02, Math.PI - .02); g.stroke(); g.strokeStyle = C.orange[0]; g.lineWidth = .1; g.stroke(); cyl(g, x, y - .42, .12, .14, C.copper, false); } tube(g, [[.54, .14], [1, .02], [1.46, .14]], .07, C.copper); rr(g, .32, 1.46, 1.36, .32, .07, K); rr(g, .37, 1.51, 1.26, .22, .04, '#10201c'); },
    live(g, e) { const q = (e.charge || 0) / 5000; for (let k = 0; k < 6; k++) rr(g, .4 + k * .204, 1.54, .175, .16, .025, k < Math.round(q * 6) ? e.flow < -.01 ? '#f3a33c' : '#7fe06f' : '#25403a'); }
  };
  L.lamp = { still(g) { circ(g, .6, .66, .32, SH); rr(g, .2, .22, .6, .62, .16, K); rr(g, .25, .26, .5, .52, .12, C.dark[1]); bolts4(g, .29, .31, .42, .42, .03); ball(g, .5, .48, .23, C.white, false); }, live(g, e) { if (e.on) { ball(g, .5, .48, .23, ['#fff6c4', '#ffe07a', '#d89a2a', '#fff'], false); shine(g, .5, .48, .65, 'rgba(255,235,150,.75)'); } } };
  const insul = (g, x, y) => { circ(g, x, y, .095, K); circ(g, x, y, .06, '#a9e6df'); circ(g, x - .02, y - .025, .022, '#fff'); };
  const shade = (g, x, y, a, b, w) => limb(g, x, y, a, b, w, w * .6, SH);
  L.pole = { still(g) { shade(g, .52, .84, 1.12, .55, .09); circ(g, .5, .82, .17, K); circ(g, .5, .81, .12, C.stone[1]); limb(g, .5, .8, .5, -.34, .125, .1, K); limb(g, .5, .8, .5, -.34, .08, .055, C.wood[1]); limb(g, .475, .78, .48, -.34, .035, .025, C.wood[3]); limb(g, .1, -.2, .9, -.2, .1, .1, K); limb(g, .1, -.2, .9, -.2, .055, .055, C.wood[0]); limb(g, .28, -.17, .5, .14, .05, .05, K); limb(g, .72, -.17, .5, .14, .05, .05, K); for (const x of [.1, .9]) insul(g, x, -.32); insul(g, .5, -.36); bolt(g, .5, -.18, .035); } };
  L.medium_pole = { still(g) { shade(g, .52, .84, 1.16, .52, .1); box(g, .24, .62, .52, .34, .12, .08, C.dark, false); limb(g, .5, .72, .5, -.34, .14, .1, K); limb(g, .5, .72, .5, -.34, .095, .055, C.steel[1]); limb(g, .47, .7, .48, -.34, .035, .025, C.steel[3]); for (const y of [-.24, .06]) { limb(g, .08, y, .92, y, .095, .095, K); limb(g, .08, y, .92, y, .05, .05, C.blue[y < 0 ? 0 : 1]); } for (const x of [.08, .92]) insul(g, x, -.35); insul(g, .5, -.38); led(g, .5, .4, '#ffd34d', .04); } };
  L.big_pole = {
    still(g) {
      shade(g, 1.1, 1.7, 2.3, 1.1, .2); for (const x of [.24, 1.76]) box(g, x - .2, 1.55, .4, .36, .12, .08, C.stone); const S1 = [[.24, 1.62, .82, -.2], [1.76, 1.62, 1.18, -.2], [.4, 1.2, 1.5, .78], [1.6, 1.2, .5, .78], [.55, .72, 1.34, .34], [1.45, .72, .66, .34], [.34, 1.3, 1.66, 1.3]];
      for (const [a, b, c, d] of S1) limb(g, a, b, c, d, .1, .085, K); S1.forEach(([a, b, c, d], k) => limb(g, a, b, c, d, .055, .042, k < 2 ? C.steel[0] : C.steel[1])); for (const [y, w] of [[.18, .7], [-.18, .92]]) { limb(g, 1 - w, y, 1 + w, y, .1, .1, K); limb(g, 1 - w, y, 1 + w, y, .055, .055, C.red[0]); } for (const x of [.1, 1, 1.9]) insul(g, x, -.32); for (const x of [.34, 1.66]) insul(g, x, .06); bolt(g, 1, .18, .05);
    }
  };
  L.substation = {
    still(g) {
      box(g, .12, .55, 1.76, 1.35, .4, .16, C.steel); for (const x of [.46, 1, 1.54]) { limb(g, x, 1.02, x, -.1, .13, .1, K); for (let q = 0; q < 5; q++) { rr(g, x - .2 + q * .012, .86 - q * .2, .4 - q * .024, .16, .07, K); rr(g, x - .16 + q * .012, .885 - q * .2, .32 - q * .024, .09, .04, C.orange[1]); rr(g, x - .13 + q * .012, .89 - q * .2, .14, .035, .02, C.orange[3]); } insul(g, x, -.18); } tube(g, [[.46, -.28], [1, -.36], [1.54, -.28]], .06, C.copper);
      rr(g, .3, 1.58, .62, .22, .04, K); rr(g, .34, 1.61, .3, .16, .02, '#3fae9a'); hazard(g, 1.02, 1.6, .34, .18); led(g, 1.52, 1.69, '#6fe07a', .045); led(g, 1.7, 1.69, '#f0562e', .045);
    }
  };

  // ---------- логистика ----------
  const CH1 = {chest: C.wood, iron_chest: C.steel, steel_chest: ['#a9bbe0', '#5f73a0', '#2b3857', '#dbe6ff'], provider: C.red, storage: C.yellow, requester: C.blue, active: C.purple, buffer: C.green, inf_chest: C.purple};
  for (const [t, c] of Object.entries(CH1)) L[t] = {
    still(g) {
      const net = BUILD[t] && /provider|storage|requester|active|buffer/.test(t); box(g, .1, .1, .8, .82, .3, .1, net ? C.dark : c);
      if (t === 'chest') { g.strokeStyle = c[2]; g.lineWidth = .035; g.beginPath(); for (const y of [.25, .4]) { g.moveTo(.13, y); g.lineTo(.87, y); } g.moveTo(.13, .78); g.lineTo(.87, .78); g.stroke(); for (const x of [.17, .69]) { rr(g, x - .02, .08, .16, .86, .03, K); rr(g, x + .015, .11, .09, .8, .02, C.steel[1]); rr(g, x + .015, .11, .035, .8, .01, C.steel[0]); } }
      else if (!net) { for (const x of [.13, .73]) { rr(g, x - .02, .09, .18, .84, .04, K); rr(g, x + .015, .12, .11, .78, .02, c[2]); rr(g, x + .015, .12, .11, .47, .02, c[1]); } if (t === 'steel_chest') { rr(g, .34, .22, .32, .26, .05, K); rr(g, .375, .25, .25, .19, .03, C.blue[0]); } for (const x of [.205, .805]) for (const y of [.18, .5, .78]) bolt(g, x, y, .027); }
      else { rr(g, .17, .16, .66, .44, .1, K); lid(g, .21, .2, .58, .36, .07, c); circ(g, .5, .38, .13, K); circ(g, .5, .38, .085, '#eafff6'); circ(g, .5, .38, .045, c[1]); for (const x of [.24, .76]) led(g, x, .77, c[0], .035); }
      rr(g, .4, .56, .2, .24, .05, K); rr(g, .435, .59, .13, .17, .03, C.yellow[0]); rr(g, .48, .65, .04, .08, .01, K);
    }
  };
  const TC = [C.yellow, C.red, C.blue];
  for (const [i, p] of ['', 'fast_', 'express_'].entries()) {
    const c = TC[i];
    L[p + 'under'] = { still(g, m, x) {
      const y = x === 'out' ? .46 : .02, [a, b, w, h] = m.B(.03, y, .94, .52), [q, r, s, t] = m.B(.13, x === 'out' ? .3 : .44, .74, .24); rr(g, q, r, s, t, .04, '#0f0c09'); box(g, a, b, w, h, .13, .1, C.dark); const [e, f, o, u] = m.B(.03, x === 'out' ? .47 : .4, .94, .13); rr(g, e, f, o, u, .03, K); rr(g, e + .03, f + .03, o - .06, u - .06, .02, c[0]);
      const [k, l] = m.P(.5, x === 'out' ? .78 : .2); g.save(); g.translate(k, l - .04); g.rotate(m.d * Math.PI / 2); arrow(g, 0, .02, .16, K); arrow(g, 0, .015, .105, c[0]); g.restore(); } };
    L[p + 'splitter'] = { still(g, m) { const [x, y, w, h] = m.B(.05, .22, 1.9, .56); box(g, x, y, w, h, .14, .12, C.dark); for (const o of [.12, 1.64]) { const [a, b, s, t] = m.B(o, .28, .24, .44); rr(g, a, b, s, t - .06, .05, K); rr(g, a + .035, b + .035, s - .07, t - .13, .03, c[0]); } for (const o of [.62, 1.38]) { const [a, b] = m.P(o, .5); g.save(); g.translate(a, b - .05); g.rotate(m.d * Math.PI / 2); arrow(g, 0, .02, .16, K); arrow(g, 0, .015, .105, c[0]); g.restore(); } const [a, b] = m.P(1, .5); joint(g, a, b - .06, .14, c); } };
  }
  L.roboport = {
    still(g) {
      box(g, .12, .16, 3.76, 3.72, .36, .5, C.dark); for (const [x, y] of [[.72, .78], [3.28, .78], [.72, 2.92], [3.28, 2.92]]) { circ(g, x, y, .42, K); circ(g, x, y, .37, C.steel[1]); circ(g, x - .03, y - .04, .32, C.steel[0]); hole(g, x, y, .24, '#143a34'); led(g, x, y, '#4fd0b8', .09); }
      cyl(g, 2, 2.02, 1.28, .22, C.yellow, false); circ(g, 2, 1.8, 1.08, K); circ(g, 2, 1.8, 1.02, C.dark[0]); circ(g, 2, 1.8, .9, C.black[1]); hazard(g, 1.45, 3.58, 1.1, .2); vent(g, .5, 3.6, .6, .16, 2); vent(g, 2.9, 3.6, .6, .16, 2);
      limb(g, 3.55, 1.7, 3.55, .1, .09, .06, K); limb(g, 3.55, 1.7, 3.55, .1, .045, .025, C.steel[0]); for (const [y, w] of [[.42, .24], [.68, .16]]) { limb(g, 3.55 - w, y, 3.55 + w, y, .05, .05, K); limb(g, 3.55 - w, y, 3.55 + w, y, .02, .02, C.steel[0]); }
    },
    live(g, e, now) {
      const x = 2, y = 1.8, o = e.on === false ? 0 : .5 + .5 * Math.sin(now / 1400), r = .9; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + o * .5, b = a + TAU / 6; g.beginPath(); g.arc(x, y, r, a, b); g.lineTo(x + Math.cos(b + .5) * r * o * .72, y + Math.sin(b + .5) * r * o * .72); g.lineTo(x + Math.cos(a + .5) * r * o * .72, y + Math.sin(a + .5) * r * o * .72); g.closePath(); g.strokeStyle = K; g.lineWidth = .06; g.stroke(); g.fillStyle = k & 1 ? '#7d8984' : '#99a59f'; g.fill(); }
      if (o > .15) { shine(g, x, y, .62 * o, 'rgba(110,240,215,.8)', .8); } led(g, 3.55, .06, now % 1200 < 600 ? '#ff5a3a' : '#7a2a1c', .08);
    }
  };
  L.station = { still(g) { box(g, .1, .55, 1.8, 1.35, .3, .16, C.stone); hazard(g, .22, 1.66, 1.56, .17); bolts4(g, .28, .72, 1.44, .72, .045); box(g, 1.3, .8, .45, .6, .2, .08, C.dark, false); led(g, 1.52, .98, '#6fe07a', .06); shade(g, 1, 1.2, 1.7, .8, .09); limb(g, .8, 1.22, .8, -.1, .12, .1, K); limb(g, .8, 1.22, .8, -.1, .07, .05, C.steel[0]); box(g, .18, -.42, 1.24, .78, .08, .14, C.red, false); rr(g, .28, -.33, 1.04, .54, .08, K); }, live(g, e) { g.fillStyle = '#fff'; g.font = "700 .5px 'Exo 2',sans-serif"; g.textAlign = 'center'; g.fillText(e.no || '', .8, .13); } };
  for (const [t, c] of [['signal', C.yellow], ['chain_signal', C.blue]]) L[t] = {
    still(g) { circ(g, .62, .84, .2, SH); box(g, .26, .6, .48, .32, .12, .08, C.stone, false); limb(g, .5, .72, .5, .2, .1, .09, K); limb(g, .5, .72, .5, .2, .05, .04, C.steel[0]); box(g, .22, -.36, .56, .66, .08, .16, c, false); rr(g, .27, -.3, .46, .48, .12, K); circ(g, .5, -.06, .2, '#0d100f'); },
    live(g, e) { const c = ['#5a5f5c', '#5cf07a', '#ff4a35'][e.lit || 0]; if (e.lit) shine(g, .5, -.06, .42, c, .7); led(g, .5, -.06, c, .16); if (e.r) { g.save(); g.translate(.5 + DX[(e.d + 3) % 4] * .55, .6 + DY[(e.d + 3) % 4] * .5); g.rotate(e.d * Math.PI / 2); arrow(g, 0, .02, .18, K); arrow(g, 0, 0, .12, c); g.restore(); } }
  };
  L.wall = {
    still(g, m, x) {
      const on = q => x >> q & 1; rr(g, .14, .22, .9, .82, .1, SH); const run = (c, q, o, z) => { const v = !(q & 1); g.fillStyle = c; g.fillRect(v ? .16 - o : q === 1 ? .5 : -.01, v ? (q ? .5 : -.01) : .1 - o, v ? .68 + o * 2 : .51, v ? .51 : .74 + o * 2 - z); };
      for (let q = 0; q < 4; q++) if (on(q)) { run(K, q, .05, 0); run(C.stone[2], q, 0, 0); run(C.stone[1], q, 0, q & 1 ? .24 : 0); run(C.stone[0], q, -.06, q & 1 ? .24 : 0); if (q & 1) { g.fillStyle = K; g.fillRect(q === 1 ? .72 : .24, .1, .035, .74); } else { g.fillStyle = K; g.fillRect(.16, q ? .97 : -.01, .68, .035); } }
      box(g, .07, .04, .86, .9, .24, .1, C.stone, false); g.strokeStyle = '#564a33'; g.lineWidth = .035; g.beginPath(); g.moveTo(.1, .36); g.lineTo(.9, .36); g.moveTo(.42, .07); g.lineTo(.42, .36); g.moveTo(.64, .36); g.lineTo(.64, .68); g.moveTo(.3, .72); g.lineTo(.3, .92); g.moveTo(.72, .72); g.lineTo(.72, .92); g.stroke(); rr(g, .48, .12, .16, .05, .02, C.stone[3]); rr(g, .16, .42, .2, .05, .02, C.stone[3]);
    }
  };
  L.gate = {
    still(g, m, x) {
      const v = x & 2, o = x & 1; if (!o) { if (v) { box(g, .26, .06, .48, .88, .05, .05, C.steel); hazard(g, .4, .14, .2, .72); } else { box(g, .06, .2, .88, .62, .26, .05, C.steel); hazard(g, .16, .29, .68, .17); } } else if (v) rr(g, .3, .1, .4, .8, .04, '#00000038'); else rr(g, .1, .34, .8, .36, .04, '#00000038');
      for (const q of [0, 1]) { if (v) { box(g, .14, q ? .74 : -.06, .72, .3, .1, .07, C.dark, false); led(g, .5, q ? .84 : .04, o ? '#6fe07a' : '#f0562e', .045); } else { box(g, q ? .78 : -.02, .08, .24, .84, .26, .07, C.dark, false); led(g, q ? .9 : .1, .2, o ? '#6fe07a' : '#f0562e', .045); } }
    }
  };

  // ---------- оборона и ракета ----------
  const nest = (g, c) => { box(g, .1, .2, 1.8, 1.7, .28, .34, C.dark); for (const [x, y] of [[.34, .44], [1.66, .44], [.34, 1.4], [1.66, 1.4]]) joint(g, x, y, .1, c); cyl(g, 1, 1.02, .64, .12, c, false); circ(g, 1, .9, .46, K); hazard(g, .55, 1.68, .9, .15); };
  L.turret = {
    still(g) { nest(g, C.olive); },
    live(g, e) { g.save(); g.translate(1.1, 1.02); g.rotate(e.aim ?? -Math.PI / 2); rr(g, -.45, -.4, 1.6, .8, .2, SH); g.restore(); g.save(); g.translate(1, .84); g.rotate(e.aim ?? -Math.PI / 2); for (const y of [-.2, .2]) { limb(g, .2, y, 1.12, y, .12, .1, K); limb(g, .2, y, 1.12, y, .075, .055, C.steel[1]); limb(g, .2, y - .025, 1.1, y - .025, .025, .02, C.steel[3]); rr(g, 1.02, y - .14, .2, .28, .05, K); rr(g, 1.06, y - .1, .11, .2, .03, C.dark[0]); rr(g, .5, y - .13, .1, .26, .03, K); } rr(g, -.56, -.46, 1.02, .92, .24, K); rr(g, -.51, -.41, .92, .82, .2, C.olive[1]); rr(g, -.49, -.39, .8, .68, .17, C.olive[0]); rr(g, -.42, -.32, .34, .05, .02, C.olive[3]); for (const y of [-.52, .4]) { rr(g, -.36, y - .02, .44, .16, .05, K); rr(g, -.32, y + .02, .36, .08, .02, C.yellow[0]); } joint(g, -.08, 0, .19, e.stat ? C.steel : C.red); g.restore(); }
  };
  L.laser = {
    still(g) { nest(g, C.red); },
    live(g, e, now) { g.save(); g.translate(1.1, 1.02); g.rotate(e.aim ?? -Math.PI / 2); rr(g, -.45, -.36, 1.5, .72, .2, SH); g.restore(); g.save(); g.translate(1, .84); g.rotate(e.aim ?? -Math.PI / 2); limb(g, .1, 0, 1, 0, .2, .15, K); limb(g, .1, 0, 1, 0, .15, .1, C.steel[1]); limb(g, .1, -.05, 1, -.03, .05, .03, C.steel[3]); for (const x of [.5, .68, .86]) { rr(g, x - .06, -.24, .12, .48, .04, K); rr(g, x - .025, -.2, .05, .4, .02, e.on ? '#ff6a4a' : C.red[1]); } rr(g, -.56, -.46, .98, .92, .4, K); rr(g, -.51, -.41, .88, .82, .36, C.white[1]); rr(g, -.49, -.39, .76, .68, .3, C.white[0]); for (const y of [-.3, .3]) limb(g, -.42, y, .1, y, .035, .035, C.red[1]); circ(g, -.06, 0, .25, K); circ(g, -.06, 0, .2, e.on ? '#ff5a3a' : '#7a3a30'); glass(g, -.06, 0, .2); circ(g, 1.06, 0, .15, K); circ(g, 1.06, 0, .1, e.on ? '#ff8a6a' : '#7a3a30'); if (e.on) shine(g, 1.06, 0, .38, 'rgba(255,110,80,.9)'); g.restore(); }
  };
  // Голова орудия рисуется в нуле, ствол вправо
  const head = (g, x, y, a, f, w = 1.6, h = .8) => { g.save(); g.translate(x + .12, y + .2); g.rotate(a); rr(g, -.5, -h / 2, w, h, .2, SH); g.restore(); g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
  const flamer = (g, on, now) => {
    for (const y of [-.34, .34]) { rr(g, -.62, y - .17, .74, .34, .16, K); rr(g, -.57, y - .12, .64, .24, .12, C.red[1]); rr(g, -.54, y - .1, .56, .1, .05, C.red[0]); }
    limb(g, .1, 0, 1.12, 0, .17, .12, K); limb(g, .1, 0, 1.12, 0, .12, .075, C.steel[1]); limb(g, .1, -.04, 1.1, -.03, .04, .025, C.steel[3]); for (const x of [.46, .64]) { rr(g, x - .05, -.2, .1, .4, .03, K); rr(g, x - .02, -.16, .04, .32, .02, C.copper[0]); }
    rr(g, .98, -.21, .26, .42, .06, K); rr(g, 1.02, -.17, .17, .34, .04, C.dark[0]); rr(g, -.42, -.3, .74, .6, .16, K); rr(g, -.37, -.25, .64, .5, .13, C.orange[1]); rr(g, -.35, -.23, .54, .36, .1, C.orange[0]); joint(g, -.06, 0, .15, C.steel);
    circ(g, 1.28, 0, .06, on ? '#fff3b0' : '#6fb1ee'); if (on) shine(g, 1.3, 0, .5, 'rgba(255,170,60,.95)', .8 + Math.sin(now / 40) * .2);
  };
  L.flame_turret = {
    still(g, m) { ports(g, m, 'flame_turret', C.pipe); const [x, y, w, h] = m.B(.12, .14, 1.76, 2.72); box(g, x, y, w, h, .28, .3, C.dark); const [a, b] = m.P(1, .98), [p, q] = m.P(1, 2.18); cyl(g, a, b + .08, .62, .12, C.orange, false); barrel(g, p - .52, q - .42, 1.04, .62, false, C.red, .26); hoop(g, p - .1, q - .42, .2, .62, false, C.steel); const [s, t, u, v] = m.B(.5, .16, 1, .16); hazard(g, s, t, u, v); for (const [i, j] of [[.32, .5], [1.68, .5]]) { const [c, d] = m.P(i, j); joint(g, c, d, .09, C.steel); } },
    live(g, e, now, m) { const [x, y] = m.P(1, .98); head(g, x, y - .12, e.aim ?? (m.d - 1) * Math.PI / 2, () => flamer(g, e.on, now), 1.7, .9); }
  };
  L.landmine = { still(g) { circ(g, .56, .62, .36, SH); circ(g, .5, .52, .37, K); circ(g, .5, .52, .32, C.olive[2]); circ(g, .5, .48, .31, C.olive[1]); circ(g, .48, .45, .25, C.olive[0]); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; bolt(g, .5 + Math.cos(a) * .24, .48 + Math.sin(a) * .24, .025); } circ(g, .5, .47, .12, K); circ(g, .5, .46, .085, C.dark[1]); }, live(g, e, now) { const on = (e.arm || 0) >= 60; circ(g, .5, .46, .055, on && now % 1000 < 500 ? '#ff4a2a' : on ? '#7a2a1c' : '#ffd34d'); } };
  // Ствол артиллерии: общий для турели и вагона; k — отдача
  const howitzer = (g, k = 0) => {
    const r = -k * .45; for (const y of [-.46, .46]) { rr(g, -.7, y - .16, 1.2, .32, .1, K); rr(g, -.65, y - .11, 1.1, .22, .07, C.sage[1]); rr(g, -.62, y - .09, 1, .08, .03, C.sage[0]); }
    limb(g, r, 0, 2.5 + r, 0, .32, .22, K); limb(g, r, 0, 2.5 + r, 0, .26, .165, C.steel[1]); limb(g, r, -.07, 2.5 + r, -.05, .1, .06, C.steel[0]); limb(g, r, -.12, 2.48 + r, -.09, .035, .02, C.steel[3]); for (const x of [.95, 1.55]) { rr(g, x + r, -.3, .16, .6, .04, K); rr(g, x + r + .04, -.26, .08, .52, .02, C.dark[0]); }
    rr(g, 2.3 + r, -.31, .42, .62, .08, K); rr(g, 2.35 + r, -.26, .32, .52, .05, C.dark[0]); rr(g, 2.35 + r, -.24, .32, .14, .04, C.dark[3]); circ(g, 2.7 + r, 0, .09, '#0a0c0c');
    rr(g, -.98, -.56, 1.36, 1.12, .24, K); rr(g, -.92, -.5, 1.24, 1, .2, C.sage[1]); rr(g, -.9, -.48, 1.08, .8, .17, C.sage[0]); rr(g, -.8, -.4, .5, .06, .03, C.sage[3]); hazard(g, -.86, .26, .9, .14); joint(g, -.16, -.06, .22, C.red);
  };
  L.arty = {
    still(g) { box(g, .1, .2, 2.8, 2.7, .34, .4, C.dark); bolts4(g, .32, .42, 2.36, 1.84, .06); for (const [x, y] of [[.5, .62], [2.5, .62], [.5, 2.06], [2.5, 2.06]]) joint(g, x, y, .14, C.steel); cyl(g, 1.5, 1.52, 1.02, .2, C.sage, false); circ(g, 1.5, 1.32, .78, K); hazard(g, .9, 2.62, 1.2, .18); },
    live(g, e) { const k = Math.max(0, ((e.cd || 0) - 2.6) / .75); g.save(); g.translate(1.62, 1.62); g.rotate(e.aim ?? -Math.PI / 4); rr(g, -.9, -.4, 3.5, .8, .3, SH); g.restore(); g.save(); g.translate(1.5, 1.22); g.rotate(e.aim ?? -Math.PI / 4); howitzer(g, Math.min(1, k)); g.restore(); }
  };
  L.gunOf = (g, c, x, y, a) => { g.save(); g.translate(x, y - .2); g.rotate(a); g.scale(.72, .72); howitzer(g, Math.min(1, Math.max(0, ((c.cd || 0) - 2.6) / .75))); g.restore(); };
  L.silo = {
    still(g) {
      box(g, .15, .18, 8.7, 8.68, .5, .8, C.steel); hazard(g, 1.2, 8.44, 1.1, .3); hazard(g, 6.7, 8.44, 1.1, .3); g.strokeStyle = '#5c67627a'; g.lineWidth = .05; g.beginPath(); for (const q of [3, 6]) { g.moveTo(q, .25); g.lineTo(q, 8.2); g.moveTo(.2, q - .2); g.lineTo(8.8, q - .2); } g.stroke(); bolts4(g, .6, .62, 7.8, 7.25, .1);
      for (const [x, y] of [[1.35, 1.45], [7.65, 1.45], [1.35, 7.3], [7.65, 7.3]]) { box(g, x - .72, y - .72, 1.44, 1.5, .26, .24, C.dark); bolts4(g, x - .52, y - .54, 1.04, .9, .055); }
      cyl(g, 4.5, 4.62, 3.36, .36, C.dark, false); circ(g, 4.5, 4.26, 3.08, K); circ(g, 4.5, 4.26, 3, C.yellow[1]); circ(g, 4.47, 4.22, 2.92, C.yellow[0]); for (let q = 0; q < 24; q++) { const a = q / 24 * TAU; g.save(); g.translate(4.5, 4.26); g.rotate(a); g.fillStyle = K; g.beginPath(); g.moveTo(2.6, -.1); g.lineTo(3.02, -.26); g.lineTo(3.02, .02); g.lineTo(2.6, .16); g.fill(); g.restore(); } for (let q = 0; q < 16; q++) { const a = q / 16 * TAU + .1; bolt(g, 4.5 + Math.cos(a) * 3.21, 4.26 + Math.sin(a) * 3.21, .07); }
      hole(g, 4.5, 4.26, 2.62, '#0e1010'); for (const [r, c] of [[2.3, '#161a1a'], [1.9, '#0a0c0c']]) circ(g, 4.5, 4.4, r, c); for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + .39; limb(g, 4.5 + Math.cos(a) * 2.5, 4.26 + Math.sin(a) * 2.5, 4.5 + Math.cos(a) * 1.95, 4.4 + Math.sin(a) * 1.95, .09, .06, '#3b4441'); }
      rr(g, 2.55, 7.9 + .52, 3.9, .36, .1, K);
    },
    live(g, e, now, m, s) {
      const q = Math.min(1, (e.parts || 0) / PARTS); if (q && e.launch === undefined) { g.save(); g.beginPath(); g.rect(0, -4, 9, 4); g.rect(0, 0, 9, 4.26); g.arc(4.5, 4.26, 2.56, 0, Math.PI); g.clip(); g.translate(4.5, 6.2 + (1 - q) * 7.4); rocketShape(g); g.restore(); }
      if (e.launch === undefined) [[1.35, 1.4, 1], [7.65, 1.4, -1], [1.35, 7.2, -1], [7.65, 7.2, 1]].forEach(([x, y, b], k) => { const t = s * .5 + k * 1.7, l = x < 4.5 ? 1 : -1, tx = 4.5 - l * (1.45 + .18 * Math.sin(t)), ty = (y < 4 ? 2.6 : 5.35) + .25 * Math.cos(t * 1.2); arm(g, x, y, tx, ty, 2, C.orange, b * .55); if (e.on && Math.sin(t * 5) > 0) { shine(g, tx, ty, .5, '#fff3b0'); circ(g, tx, ty, .1, '#fff'); } });
      rr(g, 2.62, 8.48, Math.max(.05, 3.76 * q), .24, .06, q >= 1 ? '#8fd66a' : '#f0562e');
    }
  };

  // ---------- транспорт (нос вправо) ----------
  L.cars = {
    loco(g) {      // центр в (1.5, 1)
      for (const x of [.3, 1.1, 1.9]) for (const y of [.16, 1.62]) { rr(g, x, y, .6, .22, .06, K); rr(g, x + .06, y + .05, .48, .08, .03, C.dark[0]); }
      box(g, .06, .26, 2.88, 1.5, .16, .26, C.teal); rr(g, 2.7, .4, .22, 1.06, .08, K); rr(g, 2.74, .44, .14, .98, .06, C.yellow[0]); barrel(g, 1.02, .46, 1.62, .94, false, C.green, .4); for (const x of [1.3, 1.78, 2.22]) hoop(g, x, .46, .13, .94, false, C.yellow);
      box(g, .16, .34, .78, 1.2, .1, .12, C.white, false); for (const y of [.46, .94]) { rr(g, .28, y, .54, .38, .08, K); rr(g, .325, y + .04, .45, .29, .05, '#6fb6c8'); rr(g, .36, y + .07, .16, .07, .03, '#ffffffb0'); } cyl(g, 2.46, 1, .2, .16, C.dark, false); circ(g, 2.46, .84, .12, '#050807'); for (const y of [.5, 1.36]) led(g, 2.86, y, '#fff3b0', .07);
    },
    tanker(g) { for (const x of [.3, 2.1]) for (const y of [.16, 1.62]) { rr(g, x, y, .6, .22, .06, K); rr(g, x + .06, y + .05, .48, .08, .03, C.dark[0]); } box(g, .06, .26, 2.88, 1.5, .16, .14, C.dark); for (const x of [.16, 1.08, 2]) { barrel(g, x, .32, .84, 1.24, false, C.white, .3); hoop(g, x + .1, .32, .1, 1.24, false, C.yellow); circ(g, x + .47, .94, .24, K); circ(g, x + .47, .94, .19, C.steel[1]); } },
    wagon(g) { for (const x of [.3, 2.1]) for (const y of [.16, 1.62]) { rr(g, x, y, .6, .22, .06, K); rr(g, x + .06, y + .05, .48, .08, .03, C.dark[0]); } box(g, .06, .26, 2.88, 1.5, .18, .14, C.rust); pit(g, .24, .4, 2.52, 1.02, .08, '#3a2817'); for (const x of [.8, 1.44, 2.08]) { rr(g, x - .02, .27, .16, .15, .03, K); rr(g, x + .015, .28, .09, .11, .02, C.steel[0]); rr(g, x - .02, 1.42, .16, .32, .03, K); rr(g, x + .015, 1.44, .09, .27, .02, C.steel[1]); } bolts4(g, .16, .36, 2.68, 1.1, .045); }
  };
  L.cars.arty_wagon = g => { for (const x of [.3, 2.1]) for (const y of [.16, 1.62]) { rr(g, x, y, .6, .22, .06, K); rr(g, x + .06, y + .05, .48, .08, .03, C.dark[0]); } box(g, .06, .26, 2.88, 1.5, .18, .16, C.sage); for (const x of [.2, 2.3]) { rr(g, x, .42, .5, .98, .06, K); rr(g, x + .05, .47, .4, .88, .04, C.dark[1]); for (let k = 0; k < 4; k++) rr(g, x + .1, .54 + k * .2, .3, .08, .02, C.yellow[0]); } cyl(g, 1.5, 1.02, .6, .12, C.dark, false); bolts4(g, .16, .36, 2.68, 1.1, .045); };
  L.autos = {
    car(g, aim, me) {
      rr(g, -.98, -.5, 2.14, 1.26, .2, SH); for (const [x, y] of [[-.66, -.6], [.62, -.6], [-.66, .56], [.62, .56]]) { rr(g, x - .3, y - .15, .6, .3, .09, K); for (const q of [-.2, -.04, .12]) rr(g, x + q, y - .11, .08, .22, .02, '#55504a'); }
      rr(g, -1.02, -.48, 2.06, .96, .24); out(g, .12); g.fillStyle = C.orange[2]; g.fill(); rr(g, -1.02, -.48, 2.06, .88, .24, grad(g, 0, -.5, 0, .4, C.orange[0], C.orange[1])); rr(g, -.85, -.44, 1.6, .05, .02, C.orange[3]); rr(g, .4, -.32, .5, .6, .1, K); rr(g, .44, -.28, .42, .52, .07, C.steel[1]); for (const y of [-.2, -.02, .16]) rr(g, .5, y - .03, .3, .06, .02, K);
      rr(g, -.66, -.38, .96, .76, .16, K); rr(g, -.6, -.32, .7, .64, .1, '#4a3a2c'); rr(g, .13, -.32, .12, .64, .05, '#9fdfe8'); for (const y of [-.34, .34]) { limb(g, -.62, y, .2, y, .07, .07, K); limb(g, -.62, y, .2, y, .035, .035, C.steel[0]); } for (const y of [-.34, .3]) { led(g, .98, y, '#fff3b0', .07); led(g, -.98, y, '#ff3a2a', .045); }
      if (me) { circ(g, -.25, 0, .27, K); circ(g, -.25, 0, .22, '#f4f1e6'); rr(g, -.17, -.13, .13, .26, .06, '#2f6f86'); } g.save(); g.rotate(aim); limb(g, -.05, 0, .92, 0, .1, .075, K); limb(g, -.05, 0, .92, 0, .055, .035, C.steel[0]); g.restore(); joint(g, 0, 0, .12, C.steel);
    },
    tank_car(g, aim, me) {
      rr(g, -1.36, -.94, 2.96, 2.2, .2, SH); for (const y of [-1.06, .58]) { rr(g, -1.46, y, 2.92, .5, .2, K); for (let x = -1.36; x < 1.3; x += .24) { rr(g, x, y + .06, .16, .38, .04, '#5c5a4c'); rr(g, x, y + .06, .16, .13, .04, '#858270'); } }
      rr(g, -1.34, -.74, 2.72, 1.46, .2); out(g, .12); g.fillStyle = C.olive[2]; g.fill(); rr(g, -1.34, -.74, 2.72, 1.34, .2, grad(g, 0, -.7, 0, .6, C.olive[0], C.olive[1])); rr(g, -1.2, -.7, 2.4, .05, .02, C.olive[3]); vent(g, -1.22, -.44, .4, .8, 5); rr(g, 1.02, -.62, .05, 1.14, .02, C.olive[2]); for (const y of [-.52, .42]) led(g, 1.22, y, '#fff3b0', .08);
      g.save(); g.translate(.1, .16); g.rotate(aim); circ(g, 0, 0, .66, SH); rr(g, .3, -.12, 1.5, .24, .06, SH); g.restore(); g.save(); g.rotate(aim); limb(g, .4, 0, 1.72, 0, .18, .14, K); limb(g, .4, 0, 1.72, 0, .13, .09, C.olive[1]); limb(g, .4, -.045, 1.7, -.03, .045, .03, C.olive[3]); rr(g, 1.58, -.22, .32, .44, .08, K); rr(g, 1.63, -.17, .22, .34, .05, C.dark[0]); circ(g, 0, 0, .69, K); circ(g, 0, 0, .63, C.olive[1]); circ(g, -.04, -.05, .55, C.olive[0]); hazard(g, -.55, -.08, .16, .16); if (me) { circ(g, -.08, -.04, .27, K); circ(g, -.08, -.04, .21, '#f4f1e6'); rr(g, 0, -.15, .11, .22, .05, '#2f6f86'); } else joint(g, -.08, -.04, .22, C.dark); joint(g, .36, .28, .07, C.red); g.restore();
    }
  };
  // Издалека подвижные части берутся из готовых кадров: на большом заводе их сотни. Рядом рисуются вживую.
  const FAR = 26, N = 16, frames = new Map(), LOOPED = /^(assembler\d?|drill|burner_drill|(steel_|electric_)?furnace|centrifuge|lab|engine|turbine|boiler)$/;
  L.move = (g, e, now) => {
    const t = e.type, look = L[t], d = BUILD[t].dir ? e.d : 0, s = e.spin || 0; if (e.load) e.spin = s + e.load * (t === 'turbine' ? .3 : .16); if (!look.live) return;
    g.save(); g.translate(e.x, e.y);
    if (S.cam.z >= FAR || !LOOPED.test(t)) { if (S.cam.z >= FAR && frames.size) frames.clear(); look.live(g, e, now, mapper(t, d), s); g.restore(); return; }
    const f = Math.floor((s % TAU) / TAU * N), W = e.w + 1, H = e.h + 1, key = `${t}:${d}:${e.on ? 1 : 0}:${e.load > .02 ? 1 : 0}:${f}`; let c = frames.get(key);
    if (!c) { c = canvas(W * PX, H * PX); const q = c.getContext('2d'); q.scale(PX, PX); q.translate(.5, .5); look.live(q, {type: t, x: 0, y: 0, w: e.w, h: e.h, d, on: e.on, load: e.load, flat: 1}, f / N * 1700, mapper(t, d), f / N * TAU); frames.set(key, c); }
    const m = mapper(t, d); if (e.rec && BUILD[t].ports) { if (RECIPES[e.rec].fin) stub(g, m, 1, 0, 0, C.pipe, .1); if (RECIPES[e.rec].fout) stub(g, m, 1, 2, 2, C.pipe, .1); }
    g.drawImage(c, -.5, -.5, W, H); if (e.rec) { if (t === 'centrifuge') item(g, e.rec, 1.5, 1.28, .62); else if (/^assembler/.test(t)) g.drawImage(itemIcon(e.rec), 1.06, .88, .88, .88); } g.restore();
  };
  L.map = mapper; L.box = box; L.bolt = bolt; L.K = K; L.C = C; return L;
})();
