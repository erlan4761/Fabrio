'use strict';
// Вид тяжёлого оружия: значки предметов, снаряды в полёте, огонь, облака и боевые дроны.
const INK = '#1c1a17';
// Значки: холст в одну клетку, центр в нуле
const GEAR = (() => {
  const O = {}, body = (g, x, y, w, h, r, c, v) => { rr(g, x - .035, y - .035, w + .07, h + .07, r + .03, INK); rr(g, x, y, w, h, r, v ? grad(g, 0, y, 0, y + h, c[0], c[1]) : grad(g, x, 0, x + w, 0, c[0], c[1])); };
  const missile = (g, c, s = 1) => { g.save(); g.rotate(.7); g.scale(s, s); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * .1, .1); g.lineTo(q * .3, .42); g.lineTo(q * .1, .36); g.closePath(); g.fillStyle = INK; g.fill(); g.lineWidth = .05; g.strokeStyle = INK; g.stroke(); g.fillStyle = c[1]; g.fill(); } body(g, -.12, -.2, .24, .58, .03, ['#e8edea', '#87938e']); g.beginPath(); g.moveTo(-.15, -.18); g.quadraticCurveTo(-.13, -.42, 0, -.5); g.quadraticCurveTo(.13, -.42, .15, -.18); g.closePath(); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(-.11, -.2); g.quadraticCurveTo(-.09, -.38, 0, -.44); g.quadraticCurveTo(.09, -.38, .11, -.2); g.closePath(); g.fillStyle = grad(g, -.1, 0, .1, 0, c[0], c[1]); g.fill(); rr(g, -.12, .12, .24, .09, 0, c[1]); g.restore(); };
  O.rkt = g => missile(g, ['#ffd97a', '#b9851a']); O.erkt = g => missile(g, ['#ff8a72', '#b8321e']);
  O.nuke = g => { circ(g, 0, 0, .46, 'rgba(150,255,70,.28)'); missile(g, ['#c8ff8a', '#3f9c1c'], 1.06); circ(g, 0, 0, .13, INK); circ(g, 0, 0, .1, '#ffd34d'); for (let k = 0; k < 3; k++) { g.fillStyle = INK; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, .09, k * 2.094 - .5, k * 2.094 + .5); g.fill(); } };
  O.launcher = g => { g.rotate(-.5); body(g, -.44, -.16, .88, .27, .06, ['#a9b98a', '#4d5c38'], 1); body(g, .28, -.2, .17, .35, .04, ['#707c77', '#2a302d'], 1); body(g, -.46, -.2, .12, .35, .04, ['#707c77', '#2a302d'], 1); body(g, -.1, .12, .12, .27, .04, ['#9a632c', '#54300f']); rr(g, .02, -.29, .18, .1, .03, INK); rr(g, -.3, -.12, .5, .05, .02, '#d8e5bd'); };
  O.flamer = g => { g.rotate(-.35); body(g, -.42, -.02, .34, .4, .1, ['#f0694c', '#8a2412']); body(g, -.2, -.17, .5, .19, .05, ['#c6d0cb', '#4c5652'], 1); body(g, .26, -.14, .2, .12, .03, ['#ec9a62', '#8a4527'], 1); body(g, .02, .03, .11, .24, .03, ['#707c77', '#2a302d']); circ(g, .49, -.1, .07, '#ffb03a'); circ(g, .5, -.1, .035, '#fff3b0'); };
  O.flame_ammo = g => { body(g, -.19, -.22, .38, .62, .13, ['#ff9a4d', '#a8401a']); body(g, -.08, -.38, .16, .14, .03, ['#c6d0cb', '#4c5652']); rr(g, -.19, .02, .38, .2, 0, '#2a302d'); flame(g, 0, .2, .2, .3); };
  const pod = (g, a, b, f) => { circ(g, .03, .06, .37, 'rgba(0,0,0,.2)'); circ(g, 0, 0, .37, INK); circ(g, 0, 0, .33, '#4c5652'); circ(g, -.02, -.03, .29, '#8b9792'); rr(g, -.33, -.06, .66, .13, .02, INK); rr(g, -.31, -.03, .62, .07, .01, b); circ(g, 0, 0, .2, INK); circ(g, 0, 0, .165, b); circ(g, -.02, -.02, .13, a); f?.(); circ(g, -.14, -.2, .05, '#ffffffa0'); };
  O.poison = g => pod(g, '#b8f06a', '#5f9a1c', () => { circ(g, 0, -.015, .075, INK); rr(g, -.045, .03, .09, .06, .02, INK); });
  O.slow = g => pod(g, '#a9ecec', '#2c7f86', () => { g.strokeStyle = INK; g.lineWidth = .035; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.moveTo(-Math.cos(a) * .1, -Math.sin(a) * .1); g.lineTo(Math.cos(a) * .1, Math.sin(a) * .1); } g.stroke(); });
  O.cluster = g => { for (const [x, y] of [[-.17, .14], [.19, .14], [0, -.17]]) { circ(g, x, y, .22, INK); circ(g, x, y, .185, '#4d5c38'); circ(g, x - .03, y - .04, .13, '#8fa86a'); rr(g, x - .05, y - .27, .1, .09, .02, INK); circ(g, x + .06, y - .23, .035, '#ffd34d'); } };
  const drone = (a, b) => g => petShape(g, a, b, 1.05); O.defender = drone('#8fc4f0', '#2f6fb0'); O.distractor = drone('#ffe08a', '#c9921c'); O.destroyer = drone('#ff8f7a', '#b8321e');
  const shell = (a, b, big, glow) => g => { if (glow) circ(g, 0, 0, .46, 'rgba(150,255,70,.25)'); g.rotate(.5); body(g, -.14 * big, -.04, .28 * big, .44, .03, ['#ffe08a', '#a87a12']); g.beginPath(); g.moveTo(-.16 * big, -.02); g.quadraticCurveTo(-.15 * big, -.36, 0, -.48); g.quadraticCurveTo(.15 * big, -.36, .16 * big, -.02); g.closePath(); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(-.12 * big, -.05); g.quadraticCurveTo(-.11 * big, -.32, 0, -.42); g.quadraticCurveTo(.11 * big, -.32, .12 * big, -.05); g.closePath(); g.fillStyle = grad(g, -.1, 0, .1, 0, a, b); g.fill(); };
  O.ucshell = shell('#c8ff8a', '#3f9c1c', 1, 1); O.ueshell = g => { shell('#ff8a72', '#b8321e', 1, 1)(g); rr(g, -.13, -.1, .26, .07, 0, '#c8ff8a'); }; O.arty_shell = shell('#a3bfae', '#2f4640', 1.35);
  O.arty_remote = g => { body(g, -.25, -.2, .5, .58, .07, ['#707c77', '#2a302d']); rr(g, .1, -.44, .05, .26, .02, INK); circ(g, .125, -.43, .05, '#ff6a4a'); rr(g, -.18, -.13, .36, .24, .03, INK); rr(g, -.155, -.105, .31, .19, .02, '#1d3b2a'); g.strokeStyle = '#7dff6a'; g.lineWidth = .025; g.beginPath(); g.arc(0, -.01, .06, 0, TAU); g.moveTo(-.11, -.01); g.lineTo(.11, -.01); g.moveTo(0, -.1); g.lineTo(0, .08); g.stroke(); for (const x of [-.12, 0, .12]) circ(g, x, .24, .045, x ? '#c6d0cb' : '#ff6a4a'); };
  return O;
})();

// Язык пламени: основание в точке x, y
function flame(g, x, y, w, h) { for (const [k, c] of [[1, '#ff6a1c'], [.68, '#ffb03a'], [.36, '#fff3b0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w / 2 * k, y - h * .12); g.quadraticCurveTo(x - w * .5 * k, y - h * .5 * k, x + w * .06, y - h * k); g.quadraticCurveTo(x + w * .55 * k, y - h * .45 * k, x + w / 2 * k, y - h * .12); g.quadraticCurveTo(x, y + h * .1 * k, x - w / 2 * k, y - h * .12); g.fill(); } }
function petShape(g, a, b, s = 1) {
  g.save(); g.scale(s, s); for (const q of [-1, 1]) { limb(g, 0, 0, q * .3, -.12, .07, .05, INK); limb(g, 0, 0, q * .3, -.12, .035, .025, '#c6d0cb'); g.fillStyle = 'rgba(230,240,240,.55)'; g.beginPath(); g.ellipse(q * .3, -.17, .17, .05, 0, 0, TAU); g.fill(); }
  circ(g, 0, .03, .25, INK); circ(g, 0, .03, .205, b); circ(g, -.02, 0, .16, a); rr(g, -.05, .14, .1, .2, .03, INK); circ(g, 0, .03, .085, INK); circ(g, 0, .03, .055, '#fff3b0'); circ(g, -.1, -.08, .035, '#ffffffc0'); g.restore();
}
const PETC = {defender: ['#8fc4f0', '#2f6fb0'], distractor: ['#ffe08a', '#c9921c'], destroyer: ['#ff8f7a', '#b8321e']};
function drawPets(g, now) {
  for (const p of S.pets) { const y = p.y - .7 + Math.sin(now / 170 + p.t) * .05; g.fillStyle = 'rgba(20,14,8,.28)'; g.beginPath(); g.ellipse(p.x + .12, p.y + .1, .24, .11, 0, 0, TAU); g.fill(); g.save(); g.translate(p.x, y); if (p.t < 5 && now % 400 < 160) g.globalAlpha = .45; petShape(g, ...PETC[p.k], 1.15); g.restore(); if (p.hp < PETS[p.k].hp) bar2(g, p.x - .3, y - .5, .6, p.hp / PETS[p.k].hp); }
}
function drawShots(g, now) {
  for (const s of S.shots) {
    const a = Math.atan2(s.ty - s.y, s.tx - s.x), big = s.k === 'shell';
    for (let k = 1; k < 6; k++) { g.globalAlpha = .5 - k * .08; circ(g, s.x - Math.cos(a) * k * .34, s.y - Math.sin(a) * k * .34 + Math.sin(now / 50 + k) * .04, .12 + k * .05, big ? '#d8cfc0' : k < 3 ? '#ffb03a' : '#cfc6b8'); } g.globalAlpha = 1;
    g.save(); g.translate(s.x, s.y); g.rotate(a + Math.PI / 2 - (big ? .5 : .7)); const m = big ? 1 : s.k === 'nuke' ? 1.2 : .9; g.drawImage(itemIcon(big ? 'arty_shell' : s.k), -.5 * m, -.5 * m, m, m); g.restore();
  }
}
// Мягкое пятно: заранее нарисованный круг, который тает к краю
function puff(g, x, y, r, c) { g.drawImage(sprite('puff:' + c, 1, 1, q => { q.translate(.5, .5); const f = q.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, c); f.addColorStop(.55, c + 'b0'); f.addColorStop(1, c + '00'); circ(q, 0, 0, 1, f); }), x - r, y - r, r * 2, r * 2); }
// top — то, что плывёт над жуками, остальное лежит на земле
function drawClouds(g, top, x0, y0, x1, y1, now) {
  for (const c of S.clouds) {
    const r = CLOUDS[c.k].r; if (c.x < x0 - r || c.x > x1 + r || c.y < y0 - r || c.y > y1 + r) continue; const a = Math.min(1, c.t / 3), sd = c.x * 7 + c.y * 13;
    if (c.k === 'poison' && top) { for (let k = 0; k < 16; k++) { const q = k * 2.4 + now / 5200 * (k % 2 ? 1 : -1), d = r * Math.sqrt((k + .5) / 16) * .8, s = r * (.5 + .06 * Math.sin(now / 900 + k)); g.globalAlpha = .3 * a; puff(g, c.x + Math.cos(q) * d, c.y + Math.sin(q) * d, s, k % 3 ? '#8fd035' : '#5f9a1c'); } g.globalAlpha = 1; }
    else if (c.k === 'ash' && !top) { g.globalAlpha = .75 * Math.min(1, c.t / 40); puff(g, c.x, c.y, r * 1.25, '#1d1812'); g.globalAlpha *= .6; for (let k = 0; k < 7; k++) puff(g, c.x + Math.cos(k * 2.3) * r * .55, c.y + Math.sin(k * 2.3) * r * .55, r * .5, '#0d0a08'); g.globalAlpha = 1; }
    else if (c.k === 'fire') { if (!top) { g.globalAlpha = .7 * a; puff(g, c.x, c.y, 1.4, '#1d1208'); g.globalAlpha = .55 * a; puff(g, c.x, c.y, 1.3, '#ff7a1c'); g.globalAlpha = 1; } else { g.globalAlpha = a; for (let k = 0; k < 4; k++) { const q = now / 130 + k * 1.7 + sd, u = c.x + Math.cos(k * 1.9 + sd) * .6, v = c.y + Math.sin(k * 1.9 + sd) * .4 + .2; flame(g, u + Math.sin(q) * .04, v, .42, .62 + Math.sin(q * 1.3) * .16); } g.globalAlpha = 1; } }
  }
}
// Горящий или замедленный жук
function drawPlight(g, f, now) {
  const r = FOES[f.k].r; if (f.slow > 0) { g.strokeStyle = 'rgba(120,230,235,.8)'; g.lineWidth = .08; g.setLineDash([.25, .18]); circ(g, f.x, f.y, r * 1.25); g.stroke(); g.setLineDash([]); }
  if (f.fire > 0) for (let k = 0; k < 3; k++) flame(g, f.x + (k - 1) * r * .7, f.y + r * .35, r * .75, r * (1.25 + Math.sin(now / 90 + k * 2 + f.hx) * .3));
}
// Вспышки нового оружия; true, если этот вид нарисован здесь
function drawShotFx(g, f, p) {
  if (f.k === 'flame') { const dx = f.c - f.a, dy = f.d - f.b; for (let k = 0; k < 9; k++) { const q = k / 8; g.globalAlpha = (1 - p) * .85; puff(g, f.a + dx * q + Math.sin(k * 5 + f.t) * .12 * q, f.b + dy * q + Math.cos(k * 3 + f.t) * .12 * q - Math.sin(q * Math.PI) * .25, .2 + q * .6, k % 3 ? '#ff8a2b' : '#ffd34d'); } return true; }
  if (f.k === 'spark') { g.globalAlpha = 1 - p; for (const [w, c] of [[.2, '#5ab8ff66'], [.07, '#dff4ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(f.a, f.b); for (let k = 1; k < 6; k++) g.lineTo(f.a + (f.c - f.a) * k / 6 + Math.sin(k * 9 + f.t) * .22, f.b + (f.d - f.b) * k / 6 + Math.cos(k * 7 + f.t) * .22); g.lineTo(f.c, f.d); g.stroke(); } return true; }
  if (f.k === 'slow') { g.globalAlpha = (1 - p) * .5; circ(g, f.a, f.b, 9 * Math.min(1, p * 3), '#7fe0e4'); g.globalAlpha = 1 - p; g.strokeStyle = '#dffcff'; g.lineWidth = .15; circ(g, f.a, f.b, 9 * Math.min(1, p * 3)); g.stroke(); return true; }
  if (f.k === 'nuke') {
    const r = 35 * Math.min(1, p * 2.2); g.globalAlpha = Math.max(0, 1 - p * 1.1) * .75; puff(g, f.a, f.b, r * 1.3, '#ff8a2b'); puff(g, f.a, f.b, r * .9, '#ffd97a'); g.globalAlpha = Math.max(0, 1 - p * 3); circ(g, f.a, f.b, 60, '#fff'); g.globalAlpha = 1 - p; g.strokeStyle = '#fff3c0'; g.lineWidth = .6; circ(g, f.a, f.b, r); g.stroke();
    const up = Math.min(1, p * 1.6) * 13, s = 3 + p * 5; g.globalAlpha = (1 - p) * .9; rr(g, f.a - s * .4, f.b - up, s * .8, up + 1, s * .3, '#8a5a3a'); for (let k = 0; k < 9; k++) puff(g, f.a + Math.cos(k * .7) * s, f.b - up + Math.sin(k * .7) * s * .5, s * .62, k % 2 ? '#c9774a' : '#7a4a30'); puff(g, f.a, f.b - up - s * .2, s * .7, '#ffb03a'); return true;
  }
  return false;
}
events.nuke = (x, y) => { fx.push({a: x, b: y, r: 35, k: 'nuke', t: performance.now(), n: 2600}); };
