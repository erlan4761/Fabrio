'use strict';
// Вид силовой брони, её модулей, паукотрона и рыбы.
Object.assign(GEAR, (() => {
  const O = {}, C = LOOK.C, body = (g, x, y, w, h, r, c) => { rr(g, x - .035, y - .035, w + .07, h + .07, r + .03, INK); rr(g, x, y, w, h, r, grad(g, x, y, x + w * .4, y + h, c[0], c[1])); };
  const dot = (g, x, y, r, a, b) => { circ(g, x, y, r + .035, INK); circ(g, x, y, r, b); circ(g, x - r * .15, y - r * .2, r * .7, a); };
  const bolt = (g, x, y, s, c) => { g.beginPath(); for (const [a, b] of [[.1, -1], [-.55, .15], [-.05, .15], [-.15, 1], [.55, -.2], [.05, -.2]]) g.lineTo(x + a * s, y + b * s); g.closePath(); g.lineWidth = s * .45; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill(); };
  // Костюм: наплечники, нагрудник и ядро
  const suit = (c, d, core, rich) => g => {
    for (const q of [-1, 1]) { g.save(); g.scale(q, 1); body(g, .2, -.1, .19, .42, .08, d); dot(g, .31, -.18, .14, c[0], c[1]); if (rich) rr(g, .25, -.24, .13, .05, .02, core); g.restore(); }
    g.beginPath(); for (const [x, y] of [[-.24, -.32], [-.1, -.26], [.1, -.26], [.24, -.32], [.27, .02], [.18, .4], [-.18, .4], [-.27, .02]]) g.lineTo(x, y); g.closePath(); g.lineJoin = 'round'; g.lineWidth = .08; g.strokeStyle = INK; g.stroke(); g.fillStyle = grad(g, -.2, -.3, .2, .4, c[0], c[1]); g.fill();
    g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); g.moveTo(-.2, .16); g.lineTo(.2, .16); g.moveTo(-.18, .27); g.lineTo(.18, .27); g.stroke(); dot(g, 0, -.04, .09, '#fff', core); if (rich) for (const q of [-.15, .15]) { circ(g, q, -.2, .035, INK); circ(g, q, -.2, .02, core); }
  };
  O.modular_armor = suit(C.steel, C.dark, '#ffb03a'); O.power_armor = suit(C.yellow, C.dark, '#4fd0f0', 1); O.power_armor2 = suit(C.teal, C.black, '#ff8a4d', 1);
  O.solar_eq = g => { body(g, -.36, -.36, .72, .72, .06, C.steel); rr(g, -.3, -.3, .6, .6, .03, '#1d3f73'); g.strokeStyle = '#8fc4f0'; g.lineWidth = .025; g.beginPath(); for (const q of [-.1, .1]) { g.moveTo(q, -.3); g.lineTo(q, .3); g.moveTo(-.3, q); g.lineTo(.3, q); } g.stroke(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(-.3, -.3); g.lineTo(-.02, -.3); g.lineTo(-.3, .02); g.fill(); };
  O.fusion_eq = g => { body(g, -.42, -.42, .84, .84, .12, C.dark); for (const [x, y] of [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]]) dot(g, x, y, .05, C.yellow[0], C.yellow[1]); circ(g, 0, 0, .33, INK); circ(g, 0, 0, .29, '#2a63b0'); circ(g, 0, 0, .2, '#5fc4ff'); circ(g, 0, 0, .11, '#fff'); g.strokeStyle = '#d8f4ff'; g.lineWidth = .03; for (const a of [.6, 2.2]) { g.beginPath(); g.ellipse(0, 0, .26, .1, a, 0, TAU); g.stroke(); } };
  const cell = (c, n) => g => { rr(g, -.07, -.46, .14, .1, .02, INK); body(g, -.19, -.38, .38, .8, .07, C.dark); rr(g, -.13, -.3, .26, .64, .04, INK); for (let k = 0; k < 4; k++) rr(g, -.1, .2 - k * .15, .2, .11, .02, k < n ? c : '#3c4441'); };
  O.battery_eq = cell('#8bcf74', 3); O.battery_eq2 = cell('#5fc4ff', 4);
  const guard = (c, two) => g => { const s = (k, f) => { g.beginPath(); g.moveTo(0, -.4 * k); g.quadraticCurveTo(.2 * k, -.28 * k, .34 * k, -.28 * k); g.quadraticCurveTo(.36 * k, .2 * k, 0, .42 * k); g.quadraticCurveTo(-.36 * k, .2 * k, -.34 * k, -.28 * k); g.quadraticCurveTo(-.2 * k, -.28 * k, 0, -.4 * k); g.fillStyle = f; g.fill(); }; s(1.1, INK); s(1, c[1]); s(.8, c[0]); s(.5, c[3]); if (two) { rr(g, -.09, -.18, .06, .3, .02, INK); rr(g, .03, -.18, .06, .3, .02, INK); } };
  O.shield_eq = guard(C.blue); O.shield_eq2 = guard(C.purple, 1);
  O.exo_eq = g => { for (const q of [-1, 1]) { g.save(); g.scale(q, 1); limb(g, .08, -.32, .24, .02, .09, .08, INK); limb(g, .24, .02, .15, .34, .08, .07, INK); limb(g, .08, -.32, .24, .02, .055, .045, C.steel[0]); limb(g, .24, .02, .15, .34, .045, .035, C.steel[1]); dot(g, .24, .02, .07, C.orange[0], C.orange[1]); body(g, .08, .34, .2, .08, .03, C.dark); g.restore(); } body(g, -.2, -.42, .4, .17, .05, C.orange); };
  const hub = (c, n) => g => { body(g, -.4, -.4, .8, .8, .12, C.dark); circ(g, 0, 0, .29, INK); circ(g, 0, 0, .25, c[1]); circ(g, 0, 0, .19, '#1f2725'); g.save(); g.scale(.62, .62); petShape(g, c[0], c[1]); g.restore(); for (let k = 0; k < n; k++) dot(g, -.3 + k * .13, .33, .03, c[0], c[1]); };
  O.port_eq = hub(C.orange, 1); O.port_eq2 = hub(C.teal, 2);
  O.laser_eq = g => { body(g, -.38, .02, .76, .38, .1, C.dark); g.save(); g.rotate(-.5); body(g, -.12, -.3, .5, .2, .06, C.white); dot(g, .4, -.2, .09, '#ffb0a0', '#e23b2a'); g.restore(); dot(g, -.05, .02, .19, C.white[0], C.white[1]); circ(g, -.05, .02, .08, '#e23b2a'); };
  O.zap_eq = g => { body(g, -.4, -.4, .8, .8, .16, C.black); circ(g, 0, 0, .33, INK); circ(g, 0, 0, .29, '#24507a'); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; dot(g, Math.cos(a) * .31, Math.sin(a) * .31, .035, C.copper[0], C.copper[1]); } bolt(g, 0, 0, .24, '#9fe4ff'); };
  O.zap_remote = g => { body(g, -.22, -.22, .44, .62, .07, C.dark); rr(g, -.14, -.42, .05, .22, .02, INK); circ(g, -.115, -.42, .05, '#5fc4ff'); rr(g, -.16, -.15, .32, .3, .03, INK); bolt(g, 0, 0, .13, '#9fe4ff'); dot(g, 0, .27, .055, '#ff8a72', '#b8321e'); };
  O.night_eq = g => { rr(g, -.44, -.1, .88, .12, .04, INK); body(g, -.36, -.2, .72, .34, .1, C.dark); for (const x of [-.18, .18]) { circ(g, x, 0, .2, INK); circ(g, x, 0, .165, C.steel[1]); circ(g, x, 0, .125, '#1f7a34'); circ(g, x - .03, -.04, .07, '#8dff8a'); } };
  O.belt_eq = g => { body(g, -.4, .1, .8, .22, .06, C.dark); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-.28 + k * .22, .14); g.lineTo(-.18 + k * .22, .21); g.lineTo(-.28 + k * .22, .28); g.lineWidth = .05; g.strokeStyle = '#ffd34d'; g.stroke(); } body(g, -.2, -.34, .2, .34, .05, C.orange); body(g, -.2, -.06, .42, .15, .05, C.orange); };
  O.spider_remote = g => { body(g, -.25, -.2, .5, .58, .07, C.dark); rr(g, .1, -.44, .05, .26, .02, INK); circ(g, .125, -.43, .05, '#ffb03a'); rr(g, -.18, -.13, .36, .26, .03, INK); circ(g, 0, 0, .06, '#ffb03a'); g.strokeStyle = '#ffb03a'; g.lineWidth = .025; g.beginPath(); for (const q of [-1, 1]) for (const y of [-.07, 0, .07]) { g.moveTo(0, y * .4); g.lineTo(q * .1, y - .03); g.lineTo(q * .14, y + .04); } g.stroke(); for (const x of [-.12, 0, .12]) dot(g, x, .27, .035, C.yellow[0], C.yellow[1]); };
  O.fish = g => { g.rotate(-.25); fishShape(g, 1); };
  return O;
})());
function fishShape(g, wag) {
  const t = .12 * wag; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-.2, 0); g.lineTo(-.44, -.2 + t); g.lineTo(-.37, t * .5); g.lineTo(-.44, .2 + t); g.closePath(); g.lineWidth = .07; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#e8803a'; g.fill();
  g.beginPath(); g.ellipse(.05, 0, .34, .2, 0, 0, TAU); g.stroke(); g.fillStyle = grad(g, 0, -.2, 0, .2, '#ffb36a', '#c95a24'); g.fill(); g.beginPath(); g.ellipse(.08, .09, .22, .07, 0, 0, TAU); g.fillStyle = '#ffe0b8'; g.fill(); circ(g, .25, -.05, .045, INK); circ(g, .26, -.06, .016, '#fff'); g.strokeStyle = '#8a3a14'; g.lineWidth = .025; g.beginPath(); g.arc(.1, 0, .13, -.9, .9); g.stroke();
}
// Рыбы плавают кругами внутри своей клетки
function drawFish(g, x0, y0, x1, y1, now) {
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) {
    const c = chunkAt(i, j); if (!c.fish) { c.fish = []; for (let n = 0; n < CH * CH; n++) if (c.water[n]) { const x = i * CH + n % CH, y = j * CH + Math.floor(n / CH); if (hash(x, y, 211) < .014) c.fish.push([x, y]); } }
    for (const [x, y] of c.fish) { if (S.mined.has(K(x, y))) continue; const q = now / 1700 + hash(x, y, 212) * 9; g.save(); g.globalAlpha = .8; g.translate(x + .5 + Math.cos(q) * .22, y + .5 + Math.sin(q) * .14); g.rotate(q + Math.PI / 2); g.scale(.72, .72); fishShape(g, Math.sin(now / 130 + x)); g.restore(); }
  }
}

// ---------- паукотрон ----------
// Ступни держатся за землю и переставляются, когда корпус уходит далеко
const LEGS = [0, 1, 2, 3].flatMap(k => [-1, 1].map(q => ({q, a: q * (.5 + k * .69), n: k}))), gaits = new WeakMap();
function spiderFeet(c, now) {
  let G = gaits.get(c); const R = k => k === 0 || k === 3 ? 2.5 : 2.75, home = l => [c.x + Math.sin(l.a) * R(l.n), c.y - Math.cos(l.a) * R(l.n) * .8 + .7];
  if (!G || Math.hypot(G.x - c.x, G.y - c.y) > 6) { G = {f: LEGS.map(l => { const [x, y] = home(l); return {x, y, t: 1}; }), at: now}; gaits.set(c, G); }
  const dt = Math.min(.1, (now - G.at) / 1000); G.at = now; G.x = c.x; G.y = c.y; const mv = Math.min(1, (c.v || 0) / 9);
  LEGS.forEach((l, k) => {
    const f = G.f[k], [hx, hy] = home(l); if (f.t < 1) { f.t = Math.min(1, f.t + dt * (4 + mv * 6)); const u = f.t * f.t * (3 - 2 * f.t); f.x = f.ax + (hx + (c.vx || 0) * .12 - f.ax) * u; f.y = f.ay + (hy + (c.vy || 0) * .12 - f.ay) * u; return; }
    const d = Math.hypot(hx - f.x, hy - f.y), pal = G.f[(k + 2) % 8], ot = G.f[k ^ 1]; if (d > 1.5 || (d > .75 && pal.t >= 1 && ot.t >= 1)) { f.ax = f.x; f.ay = f.y; f.t = 0; }
  });
  return G.f;
}
function drawLeg(g, c, l, f, lift) {
  const C = LOOK.C, bx = c.x + Math.sin(l.a) * .7, by = c.y - 1 - Math.cos(l.a) * .35, fy = f.y - Math.sin(Math.min(1, f.t) * Math.PI) * .5 * lift, kx = (bx + f.x) / 2 + l.q * .45, ky = Math.min(by, fy) - .75;
  limb(g, bx, by, kx, ky, .17, .13, INK); limb(g, kx, ky, f.x, fy, .14, .07, INK); limb(g, bx, by, kx, ky, .115, .08, C.orange[1]); limb(g, bx, by - .04, kx, ky - .03, .045, .03, C.orange[3]); limb(g, kx, ky, f.x, fy, .09, .035, C.steel[1]); limb(g, kx - .02, ky, f.x - .02, fy, .035, .015, C.steel[3]);
  circ(g, kx, ky, .15, INK); circ(g, kx, ky, .105, C.dark[0]); circ(g, f.x, fy, .1, INK);
}
function spiderBody(g, a, me) {      // центр корпуса в нуле
  const C = LOOK.C, u = Math.cos(a), v = Math.sin(a);
  g.beginPath(); g.ellipse(0, .1, .98, .82, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(0, .1, .9, .74, 0, 0, TAU); g.fillStyle = C.orange[2]; g.fill(); g.beginPath(); g.ellipse(0, -.02, .9, .72, 0, 0, TAU); g.fillStyle = grad(g, -.5, -.7, .4, .7, C.orange[0], C.orange[1]); g.fill();
  g.strokeStyle = C.orange[3]; g.lineWidth = .05; g.beginPath(); g.ellipse(0, -.02, .83, .65, 0, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
  for (const q of [-1, 1]) { rr(g, q * .62 - .19, -.62, .38, .5, .07, INK); rr(g, q * .62 - .15, -.58, .3, .42, .05, C.dark[1]); for (const y of [-.47, -.27]) { circ(g, q * .62, y, .085, INK); circ(g, q * .62, y, .055, '#e23b2a'); } }
  circ(g, 0, -.12, .4, INK); circ(g, 0, -.12, .345, me ? '#6fb6c8' : '#3d6f7d'); if (me) { circ(g, 0, -.08, .2, '#f4f1e6'); rr(g, -.12 + u * .06, -.13 + v * .05, .24, .12, .05, '#2f6f86'); } g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-.13, -.27, .13, .06, -.5, 0, TAU); g.fill();
  for (const q of [-.34, -.12, .12, .34]) { const b = a + q, x = Math.cos(b) * .74, y = Math.sin(b) * .56 + .05; circ(g, x, y, .09, INK); circ(g, x, y, .055, '#ff5a4a'); }
}
LOOK.autos.spidertron = (g, aim, me) => {      // значок и призрак: стоит на месте
  const c = {x: 0, y: .75, v: 0}; for (const l of LEGS) { const s = l.n === 0 || l.n === 3 ? 1.35 : 1.5; drawLeg(g, c, l, {x: Math.sin(l.a) * s, y: c.y - Math.cos(l.a) * s * .7 + .1, t: 1}, 0); } g.save(); g.translate(0, -.25); spiderBody(g, .9, me); g.restore();
};
function drawSpiders(g, x0, y0, x1, y1, now) {
  for (const c of S.cars) {
    if (c.k !== 'spidertron' || c.x < x0 - 5 || c.x > x1 + 5 || c.y < y0 - 5 || c.y > y1 + 6) continue; const F = spiderFeet(c, now), on = S.drive === c.id, bob = Math.sin(now / 420) * .03 + (c.v > .5 ? Math.sin(now / 90) * .035 : 0);
    g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(c.x + .3, c.y + .55, 1.1, .62, 0, 0, TAU); g.fill(); for (const f of F) { g.beginPath(); g.ellipse(f.x + .06, f.y + .05, .16, .08, 0, 0, TAU); g.fill(); }
    LEGS.forEach((l, k) => { if (Math.cos(l.a) > 0) drawLeg(g, c, l, F[k], 1); }); g.save(); g.translate(c.x, c.y - 1 + bob); spiderBody(g, c.v > .3 ? c.a : c.aim ?? c.a ?? 1.5, on); g.restore(); LEGS.forEach((l, k) => { if (Math.cos(l.a) <= 0) drawLeg(g, c, l, F[k], 1); });
    if (c.hp < CARS.spidertron.hp) bar2(g, c.x - .8, c.y - 2.4, 1.6, c.hp / CARS.spidertron.hp); if (c.suit) aura(g, c.x, c.y - .8, 2, c.suit, now);
  }
}
// Пузырь щита виден, пока щит держит удары или заряжается
const glowAt = new WeakMap();
function aura(g, x, y, r, s, now) {
  const full = eqSum(s, 'hp'); if (!full) return; const p = glowAt.get(s) || {v: s.sh, t: 0}; if (s.sh < p.v - .5) p.t = now; p.v = s.sh; glowAt.set(s, p); const a = Math.max(0, 1 - (now - p.t) / 600); if (!p.t || a <= 0 || s.sh <= 0) return;
  g.globalAlpha = a * .55; const q = g.createRadialGradient(x, y, r * .5, x, y, r); q.addColorStop(0, 'rgba(120,200,255,0)'); q.addColorStop(.85, 'rgba(120,200,255,.55)'); q.addColorStop(1, 'rgba(220,245,255,.95)'); circ(g, x, y, r, q); g.globalAlpha = 1;
}
function drawSuit(g, now) { const s = mySuit(); if (!s || S.drive || S.ride) return; const full = eqSum(s, 'hp'); if (full && s.sh < full - .5) { const k = s.sh / full; rr(g, S.me.x - .5, S.me.y - 1.83, 1, .13, .03, '#14120f'); if (k > 0) rr(g, S.me.x - .47, S.me.y - 1.8, .94 * k, .07, .02, '#5fc4ff'); } aura(g, S.me.x, S.me.y - .45, 1.05, s, now); }
