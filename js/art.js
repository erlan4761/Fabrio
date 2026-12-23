'use strict';
// Вся графика рисуется кодом: спрайты один раз попадают в кэш, кадр собирается из них.
const TAU = Math.PI * 2, PX = 64, GP = 24;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cache = new Map();
function sprite(key, w, h, draw) {        // размеры в клетках, вокруг поле в полклетки
  let c = cache.get(key);
  if (!c) { c = canvas((w + 1) * PX, (h + 1) * PX); const g = c.getContext('2d'); g.scale(PX, PX); g.translate(.5, .5); draw(g); cache.set(key, c); }
  return c;
}
const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } };
const circ = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
const grad = (g, x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
// Корпус: тень, тёмное основание, светлая верхняя грань
function body(g, x, y, w, h, r, light, dark, edge) {
  rr(g, x + .07, y + .1, w, h, r, 'rgba(20,14,8,.35)');
  rr(g, x, y, w, h, r, edge);
  rr(g, x + .04, y + .03, w - .08, h - .15, r * .85, grad(g, x, y, x, y + h, light, dark));
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = .03; g.beginPath(); g.moveTo(x + r, y + .06); g.lineTo(x + w - r, y + .06); g.stroke();
}
function bolts(g, x, y, w, h) { for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { circ(g, a, b, .055, '#0006'); circ(g, a - .012, b - .015, .035, '#fff7'); } }
function arrow(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y + s * .6); g.lineTo(x - s, y + s * .6); g.fill(); }
function gearPath(g, x, y, r, n, a) {
  g.beginPath();
  for (let i = 0; i < n * 4; i++) { const t = a + i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * .76; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); }
  g.closePath();
}
const turned = (g, type, d, f) => { const {w, h} = BUILD[type], [W, H] = dims(type, d); g.save(); g.translate(W / 2, H / 2); g.rotate(d * Math.PI / 2); g.translate(-w / 2, -h / 2); f(g, w, h); g.restore(); };

const ORE_COL = {iron_ore: ['#7fa0b4', '#4b6779', '#b9d2de'], copper_ore: ['#d9793f', '#91451d', '#ffb27d'], coal: ['#33312f', '#151413', '#6b6762'], stone: ['#b9a582', '#7d6c50', '#e2d3b2']};
function nugget(g, x, y, r, c, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  const P = [[1, .1], [.55, .8], [-.35, .85], [-1, .25], [-.75, -.6], [.05, -.95], [.8, -.55]];
  const path = k => { g.beginPath(); for (const [px, py] of P) g.lineTo(px * r * k, py * r * k); g.closePath(); };
  path(1.18); g.fillStyle = c[1]; g.fill(); path(.95); g.fillStyle = c[0]; g.fill();
  g.beginPath(); g.moveTo(-.7 * r, -.5 * r); g.lineTo(.05 * r, -.85 * r); g.lineTo(.3 * r, -.2 * r); g.lineTo(-.4 * r, 0); g.closePath(); g.fillStyle = c[2]; g.fill();
  g.restore();
}

// ---------- предметы ----------
function itemIcon(i) {
  return sprite('i:' + i, 0, 0, g => {       // холст в одну клетку, центр в нуле
    if (BUILD[i]) {
      const d = i === 'engine' || i === 'pump' ? 1 : 0, [w, h] = dims(i, d), k = .92 / Math.max(w, h);
      g.scale(k, k); g.translate(-w / 2, -h / 2); const s = KD(i) === 'belt' ? beltSprite(1, 1, 0, tierOf(i)) : entSprite(i, d, i === 'pipe' ? 10 : KD(i) === 'under' ? 'in' : 0);
      g.drawImage(s, -.5, -.5, w + 1, h + 1);
      if (KD(i) === 'assembler' || KD(i) === 'burner_drill' || i === 'drill') { gearPath(g, w / 2, h / 2, h * .27, 8, .2); g.fillStyle = '#c9d3cc'; g.fill(); circ(g, w / 2, h / 2, h * .12, '#2f3e39'); }
      if (/inserter/.test(i)) drawArm(g, {type: i, x: 0, y: 0, d: 1, a: .8, hold: null, short: true});
      return;
    }
    circ(g, .03, .3, .3, 'rgba(0,0,0,.18)');
    if (ORE_COL[i]) { const c = ORE_COL[i]; nugget(g, -.17, .08, .21, c, .3); nugget(g, .19, .1, .19, c, 2); nugget(g, .02, -.17, .22, c, 1); return; }
    if (i === 'red' || i === 'green') {
      const [a, b, c] = i === 'red' ? ['#ff8a72', '#d8351c', '#7a1608'] : ['#a5ea72', '#43a52e', '#1b5512'];
      const flask = (k, f) => { g.beginPath(); g.moveTo(-.1 * k, -.34); g.lineTo(-.1 * k, -.12); g.lineTo(-.33 * k, .27); g.quadraticCurveTo(-.36 * k, .38 * k, -.24 * k, .38 * k); g.lineTo(.24 * k, .38 * k); g.quadraticCurveTo(.36 * k, .38 * k, .33 * k, .27); g.lineTo(.1 * k, -.12); g.lineTo(.1 * k, -.34); g.closePath(); g.fillStyle = f; g.fill(); };
      flask(1.12, c); flask(1, '#e8f4f2'); g.save(); g.beginPath(); g.rect(-.5, 0, 1, .5); g.clip(); flask(.9, grad(g, 0, 0, 0, .4, a, b)); g.restore();
      circ(g, -.08, .2, .05, '#fff9'); circ(g, .09, .12, .035, '#fff9'); rr(g, -.15, -.42, .3, .1, .03, c); return;
    }
    if (i === 'stick') { for (const [x, y] of [[-.06, .08], [.06, -.06]]) { g.save(); g.translate(x, y); g.rotate(-.75); rr(g, -.42, -.06, .84, .13, .05, '#4e5d64'); rr(g, -.42, -.07, .84, .08, .04, '#dfe8eb'); g.restore(); } return; }
    if (/plate|brick|steel/.test(i)) {
      const [a, b, e] = {iron_plate: ['#e4ebee', '#9db0b9', '#5d6e77'], copper_plate: ['#ffb583', '#d06a30', '#813b14'], steel: ['#c9d3e6', '#6f80a0', '#363f56'], brick: ['#d6b48a', '#a97f52', '#6a4c2d']}[i];
      for (const y of [.1, -.08]) { rr(g, -.36, y - .16, .72, .42, .07, e); rr(g, -.36, y - .2, .72, .38, .07, grad(g, -.3, -.3, .3, .3, a, b)); }
      g.strokeStyle = '#fff8'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.25, -.2); g.lineTo(.1, -.2); g.stroke(); return;
    }
    if (i === 'gear') { gearPath(g, .02, .04, .4, 8, .1); g.fillStyle = '#4e5d64'; g.fill(); gearPath(g, 0, 0, .39, 8, .1); g.fillStyle = grad(g, -.3, -.3, .3, .3, '#e9eff1', '#94a5ad'); g.fill(); circ(g, 0, 0, .13, '#4e5d64'); return; }
    if (i === 'cable') { for (const [r, c] of [[.3, '#7c3812'], [.27, '#e98a4c'], [.2, '#7c3812'], [.17, '#ffae78']]) { g.lineWidth = .07; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, r + .06, r, .5, 0, TAU); g.stroke(); } g.strokeStyle = '#e98a4c'; g.beginPath(); g.moveTo(.25, .15); g.quadraticCurveTo(.4, .3, .28, .4); g.stroke(); return; }
    if (i === 'circuit') {
      rr(g, -.38, -.27, .76, .6, .06, '#1d5a26'); rr(g, -.38, -.31, .76, .58, .06, grad(g, 0, -.3, 0, .3, '#6fd05c', '#2f8f36'));
      g.strokeStyle = '#d9f5a8'; g.lineWidth = .03; g.beginPath(); g.moveTo(-.3, -.18); g.lineTo(-.1, -.18); g.lineTo(-.1, .15); g.moveTo(.3, .18); g.lineTo(.12, .18); g.lineTo(.12, -.2); g.lineTo(.3, -.2); g.stroke();
      rr(g, -.14, -.14, .24, .22, .03, '#1f2a22'); circ(g, .24, 0, .055, '#ffd34d'); circ(g, -.26, .12, .055, '#ff7a4d'); return;
    }
    if (i === 'wood') for (const [x, y] of [[-.02, .16], [.04, -.12]]) { rr(g, -.4 + x, y - .12, .78, .26, .13, '#5b3517'); rr(g, -.4 + x, y - .14, .78, .22, .11, '#a8703a'); circ(g, .27 + x, y - .02, .11, '#e6bf86'); circ(g, .27 + x, y - .02, .05, '#a8703a'); }
  });
}

// ---------- конвейер ----------
// Точка на ленте: от входа (from) к выходу (d), off — смещение вбок
function beltPoint(d, from, off, p) {
  const lx = DX[(d + 3) % 4] * off, ly = DY[(d + 3) % 4] * off;
  if (from === d) return [DX[d] * (p - .5) + lx, DY[d] * (p - .5) + ly];
  const fx = DX[(from + 3) % 4] * off, fy = DY[(from + 3) % 4] * off, q = 1 - p;
  const ax = -DX[from] * .5 + fx, ay = -DY[from] * .5 + fy, bx = DX[d] * .5 + lx, by = DY[d] * .5 + ly, cx = fx + lx, cy = fy + ly;
  return [q * q * ax + 2 * q * p * cx + p * p * bx, q * q * ay + 2 * q * p * cy + p * p * by];
}
const tierOf = t => /^fast/.test(t) ? 1 : 0, TIER = ['#e8b53a', '#ff6a4a'];
function beltSprite(d, from, ph, tier = 0) {
  return sprite(`b${d}${from}${ph}${tier}`, 1, 1, g => {
    g.translate(.5, .5);
    const line = (off, w, c) => { g.beginPath(); for (let p = 0; p <= 1.001; p += .1) g.lineTo(...beltPoint(d, from, off, p)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    line(0, .94, '#2b2723'); line(0, .76, '#5d574f');
    g.save(); g.beginPath(); g.rect(-.5, -.5, 1, 1); g.clip();
    for (let k = -1; k < 3; k++) {
      const p = (k + ph / 8) * .5, L = beltPoint(d, from, .3, p - .06), M = beltPoint(d, from, 0, p + .12), R = beltPoint(d, from, -.3, p - .06);
      if (from !== d && (p < 0 || p > 1)) continue;
      g.beginPath(); g.moveTo(...L); g.lineTo(...M); g.lineTo(...R); g.lineWidth = .085; g.strokeStyle = TIER[tier]; g.stroke();
    }
    g.restore();
    for (const s of [.43, -.43]) { line(s, .1, '#8f877b'); line(s + .02, .03, '#cfc6b6'); }
  });
}

// ---------- машины ----------
function entSprite(type, d, extra = 0) {
  const [W, H] = dims(type, d);
  return sprite(`e:${type}:${d}:${extra}`, W, H, g => {
    const kind = KD(type), tc = TIER[tierOf(type)];
    if (kind === 'chest') { const c = {chest: ['#c98f4e', '#94602b', '#5a3615', '#6b4319'], iron_chest: ['#d3dcdf', '#8b9ba2', '#434f55', '#62717a'], steel_chest: ['#a9b8d6', '#5e6f92', '#2a3349', '#3c4a68']}[type]; body(g, .08, .1, .84, .82, .07, c[0], c[1], c[2]); g.strokeStyle = c[3]; g.lineWidth = .04; for (const y of [.33, .55]) { g.beginPath(); g.moveTo(.13, y); g.lineTo(.87, y); g.stroke(); } rr(g, .42, .4, .16, .2, .03, '#e6dcc4'); }
    if (kind === 'furnace') {
      if (type === 'furnace') body(g, .1, .08, 1.8, 1.82, .5, '#cbbd9f', '#8d7d61', '#51442f'); else body(g, .1, .08, 1.8, 1.82, .22, '#b3bfd2', '#5f6d86', '#2a3349');
      g.strokeStyle = '#6d5f4699'; g.lineWidth = .045;
      for (const [x, y, w] of [[.35, .45, .5], [1.05, .42, .55], [.25, .8, .35], [1.4, .8, .35]]) { rr(g, x, y - .16, w, .28, .08); g.stroke(); }
      circ(g, 1, .5, .27, '#4a3e2c'); circ(g, 1, .48, .19, '#1f1912');
      g.beginPath(); g.moveTo(.5, 1.62); g.lineTo(.5, 1.3); g.arc(1, 1.3, .5, Math.PI, 0); g.lineTo(1.5, 1.62); g.closePath(); g.fillStyle = '#3b3122'; g.fill();
      g.beginPath(); g.moveTo(.6, 1.58); g.lineTo(.6, 1.32); g.arc(1, 1.32, .4, Math.PI, 0); g.lineTo(1.4, 1.58); g.closePath(); g.fillStyle = '#17110b'; g.fill();
    }
    if (kind === 'assembler') {
      if (type === 'assembler') body(g, .1, .1, 2.8, 2.8, .22, '#8fa39a', '#566b63', '#2a3733'); else body(g, .1, .1, 2.8, 2.8, .22, '#7fa6d8', '#3f659b', '#182c4a'); bolts(g, .33, .33, 2.34, 2.24);
      circ(g, 1.5, 1.45, 1.02, '#2f3e39'); circ(g, 1.5, 1.45, .94, '#43564f');
      rr(g, .3, 2.45, .5, .18, .05, '#f0562e'); rr(g, 2.2, 2.45, .5, .18, .05, '#d9d2c0');
    }
    if (type === 'burner_drill') {
      body(g, .08, .08, 1.84, 1.84, .2, '#b87a52', '#7c4a2c', '#41230f'); bolts(g, .26, .26, 1.48, 1.4);
      circ(g, 1, 1, .68, '#3b2314'); circ(g, 1, 1, .6, '#1e130b'); 
      turned(g, type, d, g => { rr(g, .2, -.12, .6, .42, .08, '#41230f'); rr(g, .27, -.08, .46, .34, .05, '#6d6458'); arrow(g, .5, .1, .13, '#ffd34d'); });
      circ(g, 1.6, 1.55, .2, '#41230f'); circ(g, 1.6, 1.52, .13, '#120b06');
    }
    if (type === 'drill') {
      body(g, .08, .08, 2.84, 2.84, .28, '#6fa3a8', '#3a6a72', '#17343a'); bolts(g, .32, .32, 2.36, 2.26);
      circ(g, 1.5, 1.5, 1.08, '#17343a'); circ(g, 1.5, 1.5, .98, '#0f2125');
      turned(g, type, d, g => { rr(g, 1.12, -.12, .76, .5, .08, '#17343a'); rr(g, 1.2, -.08, .6, .4, .05, '#6d6f68'); arrow(g, 1.5, .14, .16, '#ffd34d'); });
    }
    if (/inserter/.test(type)) turned(g, type, d, g => {
      const c = ARM[type];
      body(g, .16, .3, .68, .56, .1, c[0], c[1], c[2]); arrow(g, .5, .19, .1, '#fff'); circ(g, .5, .5, .2, c[2]);
    });
    if (type === 'pipe') {
      const m = extra, seg = (w, c, o) => { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) if (m >> i & 1) { g.beginPath(); g.moveTo(.5 + o, .5 + o); g.lineTo(.5 + DX[i] * .5 + (DX[i] ? 0 : o), .5 + DY[i] * .5 + (DY[i] ? 0 : o)); g.stroke(); } };
      seg(.56, '#33261b', 0); circ(g, .5, .5, .33, '#33261b'); seg(.42, '#9a7f66', 0); circ(g, .5, .5, .26, '#9a7f66'); seg(.1, '#dcc3a6', -.09); circ(g, .46, .46, .1, '#dcc3a6');
      for (let i = 0; i < 4; i++) if (m >> i & 1) { const h = DX[i]; rr(g, .5 + DX[i] * .43 - (h ? .06 : .32), .5 + DY[i] * .43 - (h ? .32 : .06), h ? .12 : .64, h ? .64 : .12, .03, '#5d4836'); }
    }
    if (type === 'pipe_under') turned(g, type, d, g => {
      rr(g, .2, -.02, .6, .62, .04, '#33261b'); rr(g, .27, -.02, .46, .6, .03, '#9a7f66'); rr(g, .34, -.02, .1, .6, .02, '#dcc3a6');
      rr(g, .1, .42, .8, .5, .14, '#33261b'); rr(g, .15, .46, .7, .36, .1, '#5d4836'); arrow(g, .5, .22, .1, '#fff');
    });
    if (kind === 'under') turned(g, type, d, g => {        // козырёк над въездом или выездом
      const y = extra === 'out' ? .5 : 0; g.fillStyle = '#17110b'; g.fillRect(.08, y ? .42 : .42, .84, .14);
      rr(g, .01, y, .98, .5, .08, '#3a3128'); rr(g, .06, y + .03, .88, .38, .06, grad(g, 0, y, 0, y + .4, '#a79b89', '#6f6556')); rr(g, .06, y + .32, .88, .08, .02, tc); arrow(g, .5, y + .17, .1, '#fff');
    });
    if (kind === 'splitter') turned(g, type, d, g => {
      rr(g, .06, .3, 1.92, .5, .1, 'rgba(20,14,8,.35)'); rr(g, .02, .24, 1.96, .5, .1, '#3a3128'); rr(g, .06, .27, 1.88, .37, .07, grad(g, 0, .27, 0, .64, '#a79b89', '#6f6556')); rr(g, .06, .56, 1.88, .08, .02, tc);
      arrow(g, .5, .42, .09, '#fff'); arrow(g, 1.5, .42, .09, '#fff'); circ(g, 1, .43, .09, tc);
    });
    if (type === 'lab') {
      body(g, .1, .1, 2.8, 2.8, .4, '#f1ede0', '#aeb5ac', '#48534f'); bolts(g, .36, .36, 2.28, 2.18);
      circ(g, 1.5, 1.42, 1.02, '#48534f'); circ(g, 1.5, 1.42, .93, '#1d3440'); rr(g, .35, 2.5, .55, .16, .05, '#d8351c'); rr(g, 1, 2.5, .55, .16, .05, '#43a52e');
    }
    if (type === 'medium_pole') {
      g.strokeStyle = 'rgba(20,14,8,.3)'; g.lineWidth = .12; g.beginPath(); g.moveTo(.5, .85); g.lineTo(1.05, .6); g.stroke();
      rr(g, .3, .74, .4, .16, .04, '#2a3349'); rr(g, .41, -.4, .18, 1.25, .04, '#2a3349'); rr(g, .43, -.4, .1, 1.22, .03, '#b3bfd2'); rr(g, .1, -.3, .8, .11, .03, '#5f6d86'); for (const x of [.15, .85]) circ(g, x, -.33, .07, '#d5ece8');
    }
    if (type === 'big_pole') {
      g.strokeStyle = 'rgba(20,14,8,.25)'; g.lineWidth = .3; g.beginPath(); g.moveTo(1, 1.75); g.lineTo(2.2, 1.2); g.stroke();
      const leg = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(.25, 1.8); g.lineTo(.85, -.3); g.moveTo(1.75, 1.8); g.lineTo(1.15, -.3); g.moveTo(.42, 1.2); g.lineTo(1.42, .65); g.moveTo(1.58, 1.2); g.lineTo(.58, .65); g.moveTo(.6, .55); g.lineTo(1.25, .1); g.moveTo(1.4, .55); g.lineTo(.75, .1); g.stroke(); };
      leg('#2a3349', .17); leg('#a9b8d6', .08); rr(g, .1, -.32, 1.8, .15, .04, '#5f6d86'); for (const x of [.17, 1, 1.83]) circ(g, x, -.36, .09, '#d5ece8');
    }
    if (type === 'pump') turned(g, type, d, g => {
      rr(g, .3, -.02, .4, .5, .05, '#33261b'); rr(g, .36, -.02, .28, .5, .04, '#9a7f66');
      body(g, .08, .34, .84, 1.5, .24, '#5fb0b5', '#2f757c', '#123a40'); circ(g, .5, 1.25, .3, '#123a40'); circ(g, .5, 1.25, .22, '#8fd6da');
    });
    if (type === 'boiler') turned(g, type, d, g => {
      rr(g, -.02, 1.22, 3.04, .56, .06, '#33261b'); rr(g, -.02, 1.3, 3.04, .4, .05, '#9a7f66'); rr(g, 1.22, -.02, .56, .5, .06, '#33261b'); rr(g, 1.3, -.02, .4, .5, .05, '#e8e0d0');
      body(g, .3, .22, 2.4, 1.68, .3, '#c25b41', '#7f2f1f', '#3c130b'); g.strokeStyle = '#3c130b88'; g.lineWidth = .06; for (const x of [.85, 2.15]) { g.beginPath(); g.moveTo(x, .3); g.lineTo(x, 1.75); g.stroke(); }
      rr(g, 1.05, 1, .9, .56, .1, '#3c130b');
    });
    if (type === 'engine') turned(g, type, d, g => {
      for (const y of [-.02, 4.52]) { rr(g, 1.22, y, .56, .5, .06, '#33261b'); rr(g, 1.3, y, .4, .5, .05, '#e8e0d0'); }
      body(g, .3, .3, 2.4, 4.4, .3, '#a9a18f', '#6d6657', '#322d24');
      rr(g, .85, .55, 1.3, 2, .5, '#322d24'); rr(g, .93, .6, 1.14, 1.88, .45, grad(g, .9, 0, 2.1, 0, '#e3b46a', '#8f5b22')); for (const y of [1, 1.5, 2]) rr(g, .9, y, 1.2, .09, 0, '#6b4014');
      circ(g, 1.5, 3.55, .92, '#322d24'); bolts(g, .55, .6, 1.9, 3.85);
    });
    if (type === 'pole') {
      g.strokeStyle = 'rgba(20,14,8,.3)'; g.lineWidth = .12; g.beginPath(); g.moveTo(.5, .85); g.lineTo(1.05, .62); g.stroke();
      rr(g, .42, -.38, .17, 1.28, .05, '#5b3517'); rr(g, .43, -.38, .09, 1.26, .04, '#b47a42'); rr(g, .12, -.27, .77, .12, .03, '#8d5a2a');
      for (const x of [.16, .84]) circ(g, x, -.3, .07, '#d5ece8');
    }
  });
}
const ARM = {inserter: ['#f2c33c', '#b9851a', '#5b3f08', '#ffd65a'], burner_inserter: ['#a89a8a', '#6c5f52', '#352d25', '#c2b3a1'], long_inserter: ['#ee6a4d', '#a3301a', '#4d1206', '#ff8f75'], fast_inserter: ['#6fb1ee', '#2f6db0', '#0f2f55', '#9dcdf9']};
function drawArm(g, e) {
  const L = BUILD[e.type].reach && !e.short ? 1 : 0;
  const back = e.d * Math.PI / 2 + Math.PI / 2, t = e.a * e.a * (3 - 2 * e.a), a = back + t * Math.PI, r = .55 + (.22 + L) * Math.abs(Math.cos(t * Math.PI));
  const cx = e.x + .5, cy = e.y + .46, hx = cx + Math.cos(a) * r, hy = cy + Math.sin(a) * r, c = ARM[e.type];
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(20,14,8,.28)'; g.lineWidth = .15; g.beginPath(); g.moveTo(cx + .08, cy + .14); g.lineTo(hx + .1, hy + .16); g.stroke();
  g.strokeStyle = c[2]; g.lineWidth = .19; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke();
  g.strokeStyle = c[3]; g.lineWidth = .11; g.stroke(); g.lineCap = 'butt';
  if (e.hold) g.drawImage(itemIcon(e.hold), hx - .24, hy - .24, .48, .48);
  circ(g, hx, hy, .09, '#2b2723'); circ(g, cx, cy, .1, '#2b2723');
}
// Подвижные части
function drawMoving(g, e, now) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2; if (e.on) e.spin = (e.spin || 0) + .09;
  const s = e.spin || 0;
  if (e.type === 'burner_drill' || e.type === 'drill') {
    const r = e.type === 'drill' ? .86 : .52;
    gearPath(g, cx, cy, r, 6, s); g.fillStyle = e.type === 'drill' ? '#9fc4c6' : '#a59787'; g.fill();
    circ(g, cx, cy, r * .5, '#00000070'); circ(g, cx, cy, r * .3, '#e8e0d0');
    if (e.on) { g.globalAlpha = .5; for (let k = 0; k < 3; k++) { const q = (now / 900 + k / 3) % 1; g.globalAlpha = (1 - q) * .35; circ(g, e.type === 'drill' ? cx + .9 : e.x + 1.6 + q * .3, e.y + (e.type === 'drill' ? 2.4 : 1.5) - q * 1.1, .1 + q * .22, '#efe7da'); } g.globalAlpha = 1; }
  } else if (KD(e.type) === 'furnace' && e.on) {
    const f = .8 + .2 * Math.sin(now / 90 + e.x);
    g.globalAlpha = f; g.beginPath(); g.moveTo(e.x + .62, e.y + 1.57); g.lineTo(e.x + .62, e.y + 1.35); g.arc(cx, e.y + 1.35, .38, Math.PI, 0); g.lineTo(e.x + 1.38, e.y + 1.57); g.closePath(); g.fillStyle = grad(g, 0, e.y + 1, 0, e.y + 1.6, '#ff6a21', '#ffe07a'); g.fill();
    for (let k = 0; k < 3; k++) { const q = (now / 1400 + k / 3) % 1; g.globalAlpha = (1 - q) * .35; circ(g, cx + q * .3, e.y + .45 - q * 1.2, .14 + q * .28, '#d8d0c4'); } g.globalAlpha = 1;
  } else if (e.type === 'lab') {
    const y = cy - .08; g.globalAlpha = e.on ? .5 + .3 * Math.sin(now / 250 + e.x) : .15; circ(g, cx, y, .85, '#58c7d8'); g.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { g.strokeStyle = '#bff0f5'; g.lineWidth = .05; g.beginPath(); g.ellipse(cx, y, .72, .26, k * Math.PI / 3 + s * .2, 0, TAU); g.stroke(); } circ(g, cx, y, .16, e.on ? '#ffd34d' : '#7d8a86');
    if (e.on) for (let k = 0; k < 3; k++) { const a = s * .9 + k * 2.1, q = k * Math.PI / 3 + s * .2, px = Math.cos(a) * .72, py = Math.sin(a) * .26; circ(g, cx + px * Math.cos(q) - py * Math.sin(q), y + px * Math.sin(q) + py * Math.cos(q), .08, '#fff'); }
  } else if (KD(e.type) === 'assembler') {
    gearPath(g, cx, cy - .05, .82, 10, s * .5); g.fillStyle = '#b8c7bf'; g.fill(); circ(g, cx, cy - .05, .5, '#2f3e39');
    if (e.rec) g.drawImage(itemIcon(e.rec), cx - .5, cy - .55, 1, 1);
  } else if (e.type === 'boiler' && e.on) { const [a, b] = rot('boiler', 1, 1, e.d); g.globalAlpha = .75 + .25 * Math.sin(now / 80); circ(g, e.x + a + .5, e.y + b + .3, .26, '#ff8a2b'); circ(g, e.x + a + .5, e.y + b + .34, .15, '#ffe48a'); g.globalAlpha = 1; }
  else if (e.type === 'engine') {
    e.spin = s + (e.load || 0) * .16; const v = [0, 1.05], a = e.d * Math.PI / 2, x = cx - v[1] * Math.sin(a), y = cy + v[1] * Math.cos(a);
    circ(g, x, y, .8, '#c9bfa9'); circ(g, x, y, .62, '#4b4436'); g.strokeStyle = '#c9bfa9'; g.lineWidth = .13;
    for (let k = 0; k < 3; k++) { const q = e.spin + k * Math.PI / 3; g.beginPath(); g.moveTo(x + Math.cos(q) * .7, y + Math.sin(q) * .7); g.lineTo(x - Math.cos(q) * .7, y - Math.sin(q) * .7); g.stroke(); }
    circ(g, x, y, .18, '#f0562e');
  }
}

// ---------- персонаж: скафандр и рюкзак ----------
const wreckSprite = () => sprite('wreck', WRECK.w, WRECK.h, g => {
  // выжженная земля
  for (const [x, y, r, c] of [[2.5, 1.9, 1.45, 'rgba(40,26,16,.35)'], [1.2, 2.1, 1.1, 'rgba(40,26,16,.35)'], [4, 2, 1, 'rgba(40,26,16,.3)']]) circ(g, x, y, r, c);
  g.save(); g.translate(2.4, 1.6); g.rotate(-.16);
  g.fillStyle = 'rgba(20,14,8,.4)'; g.beginPath(); g.ellipse(.15, .55, 2, .75, 0, 0, TAU); g.fill();
  // стабилизатор и корпус
  g.fillStyle = '#a53518'; g.beginPath(); g.moveTo(-1.3, -.5); g.lineTo(-2.05, -1.25); g.lineTo(-1.95, -.1); g.fill(); g.fillStyle = '#f0562e'; g.beginPath(); g.moveTo(-1.2, -.5); g.lineTo(-1.95, -1.2); g.lineTo(-1.75, -.3); g.fill();
  const hull = () => { g.beginPath(); g.moveTo(-1.7, -.6); g.lineTo(.6, -.75); g.quadraticCurveTo(1.7, -.6, 2.05, .1); g.quadraticCurveTo(1.6, .75, .6, .8); g.lineTo(-1.7, .65); g.lineTo(-1.45, .35); g.lineTo(-1.8, .1); g.lineTo(-1.5, -.2); g.closePath(); };
  hull(); g.fillStyle = grad(g, 0, -.8, 0, .8, '#f4f1e6', '#77837f'); g.fill(); g.strokeStyle = '#3c4745'; g.lineWidth = .07; g.stroke();
  g.save(); hull(); g.clip(); g.fillStyle = '#f0562e'; g.fillRect(.45, -1, .2, 2); g.fillStyle = 'rgba(30,20,14,.45)'; g.fillRect(-2, .3, 4.2, .6);
  g.strokeStyle = '#3c474577'; g.lineWidth = .04; for (const x of [-1, -.3]) { g.beginPath(); g.moveTo(x, -1); g.lineTo(x + .05, 1); g.stroke(); } g.restore();
  circ(g, 1.15, -.08, .33, '#3c4745'); circ(g, 1.15, -.08, .26, '#7fd3dc'); circ(g, 1.07, -.17, .09, '#ffffffbb'); g.strokeStyle = '#1b3c46'; g.lineWidth = .035; g.beginPath(); g.moveTo(1, -.25); g.lineTo(1.18, -.05); g.lineTo(1.1, .12); g.moveTo(1.18, -.05); g.lineTo(1.36, .02); g.stroke();
  // пробоина
  g.fillStyle = '#1d1611'; g.beginPath(); for (const [x, y] of [[-.95, -.25], [-.6, -.4], [-.45, -.15], [-.1, -.1], [-.35, .15], [-.4, .4], [-.7, .22], [-1.05, .28], [-.85, .02]]) g.lineTo(x, y); g.closePath(); g.fill(); g.strokeStyle = '#d9d2c0'; g.lineWidth = .04; g.stroke();
  g.restore();
  for (const [x, y, a] of [[.35, 2.55, .4], [4.5, .5, 1.1], [3.7, 2.75, 2]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -.2, -.12, .42, .26, .03, '#3c4745'); rr(g, -.2, -.14, .4, .22, .03, '#c9cfc6'); g.restore(); }
});
function drawWreck(g, now) {
  const {x, y, w, h} = WRECK; g.drawImage(wreckSprite(), x - .5, y - .5, w + 1, h + 1);
  for (let k = 0; k < 5; k++) { const q = (now / 3600 + k / 5) % 1; g.globalAlpha = (1 - q) * .4; circ(g, x + 1.75 + q * .9 + Math.sin(k * 2 + q * 4) * .1, y + 1.5 - q * 2.4, .13 + q * .42, '#4a423a'); } g.globalAlpha = 1;
}
function drawMe(g, m, now, dig) {
  const sw = m.go ? Math.sin(m.step) : 0, bob = m.go ? Math.abs(Math.cos(m.step)) * .05 : Math.sin(now / 500) * .012, fx = m.fx, up = m.fy < -.5;
  g.save(); g.translate(m.x, m.y + .1);
  g.fillStyle = 'rgba(20,14,8,.35)'; g.beginPath(); g.ellipse(.08, .06, .36, .16, 0, 0, TAU); g.fill();
  for (const s of [-1, 1]) { const o = sw * s; rr(g, s * .12 - .085 + fx * o * .14, -.3 - Math.max(0, o) * .1, .17, .36, .07, '#8c9a94'); rr(g, s * .12 - .1 + fx * o * .14, -.04 - Math.max(0, o) * .1, .2, .12, .05, '#3a2415'); }
  g.translate(0, -bob);
  const pack = () => { rr(g, -.2 - fx * .2, -.74, .4, .42, .1, '#4b5a5c'); rr(g, -.17 - fx * .2, -.72, .34, .3, .08, '#8fa0a0'); };
  if (!up) pack();
  rr(g, -.27, -.76, .54, .54, .16, '#6d7f82'); rr(g, -.24, -.75, .48, .47, .14, grad(g, 0, -.75, 0, -.25, '#f4f1e6', '#b9c2b4')); rr(g, -.24, -.42, .48, .09, .02, '#f0562e');
  if (up) pack();
  const hand = (s, a) => { g.strokeStyle = '#a3aea6'; g.lineWidth = .16; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * .25, -.62); g.lineTo(s * .3 + Math.cos(a) * .1, -.4 + Math.sin(a) * .1); g.stroke(); circ(g, s * .3 + Math.cos(a) * .1, -.38 + Math.sin(a) * .1, .075, '#f0562e'); g.lineCap = 'butt'; };
  hand(-1, 1.5 + sw * .8);
  if (dig) {
    const s = dig.x + .5 >= m.x ? 1 : -1, a = -.9 + Math.abs(Math.sin(now / 130)) * 1.7;
    g.save(); g.translate(s * .28, -.45); g.scale(s, 1); g.rotate(a); rr(g, 0, -.04, .62, .08, .03, '#8d5a2a'); g.strokeStyle = '#4e5d64'; g.lineWidth = .11; g.beginPath(); g.arc(.32, 0, .3, -.85, .85); g.stroke(); g.strokeStyle = '#dfe8eb'; g.lineWidth = .05; g.stroke(); g.restore(); circ(g, s * .3, -.44, .08, '#f0562e');
  } else hand(1, 1.5 - sw * .8);
  // круглый шлем скафандра
  circ(g, 0, -.97, .3, '#6d7f82'); circ(g, 0, -.98, .275, '#f4f1e6');
  if (!up) { const ex = fx * .07; rr(g, -.2 + ex, -1.1, .4, .27, .12, '#1b3c46'); rr(g, -.18 + ex, -1.09, .36, .22, .1, grad(g, 0, -1.1, 0, -.85, '#8fe0e6', '#2f8c9c')); rr(g, -.13 + ex, -1.06, .12, .06, .03, '#ffffffcc'); }
  else rr(g, -.12, -1.06, .24, .12, .05, '#c9cfc6');
  rr(g, .2, -1.32, .035, .2, .01, '#6d7f82'); circ(g, .217, -1.33, .045, '#f0562e');
  g.restore();
}

// ---------- земля ----------
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
function paintChunk(c) {
  const N = CH * 4, low = canvas(N + 2, N + 2), lg = low.getContext('2d'), im = lg.createImageData(N + 2, N + 2);
  for (let j = 0; j < N + 2; j++) for (let i = 0; i < N + 2; i++) {
    const x = c.cx * CH + (i - .5) / 4, y = c.cy * CH + (j - .5) / 4, w = waterField(x, y), n = (j * (N + 2) + i) * 4; let r, g, b;
    if (w > 0) { const t = w * 1.6; r = lerp(92, 34, t); g = lerp(158, 98, t); b = lerp(158, 118, t); }
    else {
      const m = noise(x / 14, y / 14, 41) * .75 + noise(x / 3.5, y / 3.5, 51) * .25, k = (noise(x * 1.7, y * 1.7, 52) - .5) * 12, t = (m - .34) / .3;
      r = lerp(196, 118, t) + k; g = lerp(154, 128, t) + k; b = lerp(98, 62, t) + k * .7;
      const s = 1 + w * 5; if (s > 0) { r = lerp(r, 224, s); g = lerp(g, 198, s); b = lerp(b, 142, s); }
      const u = 1 + w * 22; if (u > 0) { r = lerp(r, 150, u); g = lerp(g, 176, u); b = lerp(b, 152, u); }   // мокрая кромка
    }
    im.data[n] = r; im.data[n + 1] = g; im.data[n + 2] = b; im.data[n + 3] = 255;
  }
  lg.putImageData(im, 0, 0);
  const cv = c.cv || (c.cv = canvas(CH * GP, CH * GP)), g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(low, 1, 1, N, N, 0, 0, CH * GP, CH * GP); g.scale(GP, GP);
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
    const n = j * CH + i, x = c.cx * CH + i, y = c.cy * CH + j, h = hash(x, y, 61);
    if (c.water[n]) { if (h < .12) { g.strokeStyle = 'rgba(235,250,245,.35)'; g.lineWidth = .05; g.beginPath(); g.moveTo(i + .1, j + .5); g.quadraticCurveTo(i + .3, j + .38, i + .5, j + .5); g.quadraticCurveTo(i + .7, j + .6, i + .9, j + .5); g.stroke(); } continue; }
    if (c.ore[n]) {
      const col = ORE_COL[ORES[c.ore[n]]], q = 3 + Math.min(4, Math.floor(c.amt[n] / 130));
      for (let k = 0; k < q; k++) nugget(g, i + .12 + .76 * hash(x, y, 70 + k), j + .12 + .76 * hash(x, y, 80 + k), .1 + .1 * hash(x, y, 90 + k), col, h * 6 + k);
    } else if (h < .1) { g.strokeStyle = 'rgba(74,88,34,.55)'; g.lineWidth = .05; for (const a of [-.14, 0, .14]) { g.beginPath(); g.moveTo(i + .5, j + .6); g.lineTo(i + .5 + a, j + .36); g.stroke(); } }
    else if (h > .965) { circ(g, i + .5, j + .55, .12, 'rgba(70,52,32,.4)'); circ(g, i + .48, j + .5, .1, '#d3c1a0'); }
  }
  c.painted = true;
}
events.chunk = c => { c.painted = false; };
const treeSprite = k => sprite('t' + k, 2, 2, g => {
  g.fillStyle = 'rgba(20,14,8,.3)'; g.beginPath(); g.ellipse(1.2, 1.6, .7, .3, 0, 0, TAU); g.fill();
  rr(g, .9, 1, .2, .65, .06, '#5b3517');
  const [a, b, c] = [['#3f6b2c', '#5d8f3a', '#88b650'], ['#6a6a24', '#8f8c33', '#bdb552'], ['#8a4a1c', '#bb6a28', '#e39a48']][k - 1];
  for (const [col, s, o] of [[a, 1, 0], [b, .8, -.08], [c, .42, -.22]]) for (const [x, y, r] of [[1, .55, .5], [.62, .82, .4], [1.38, .82, .4]]) circ(g, 1 + (x - 1) * s + o * .6, y + o, r * s, col);
});

// ---------- кадр ----------
let used = [];
function drawWorld(g, W, H, dpr, now, ui) {
  const {x: cx, y: cy, z} = S.cam, x0 = cx - W / 2 / z, y0 = cy - H / 2 / z, x1 = x0 + W / z, y1 = y0 + H / z, k = z * dpr;
  g.setTransform(1, 0, 0, 1, 0, 0); let budget = 2;
  const ox = Math.round(-x0 * k), oy = Math.round(-y0 * k);
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) {
    const c = chunkAt(i, j), px = ox + Math.round(i * CH * k), py = oy + Math.round(j * CH * k), pw = ox + Math.round((i + 1) * CH * k) - px, ph = oy + Math.round((j + 1) * CH * k) - py;
    if (!c.painted && budget > 0) { budget--; paintChunk(c); }
    if (c.cv) { g.drawImage(c.cv, px, py, pw, ph); c.seen = now; if (!used.includes(c)) used.push(c); } else { g.fillStyle = '#a58c58'; g.fillRect(px, py, pw, ph); }
  }
  if (used.length > 40) { used.sort((a, b) => b.seen - a.seen); for (const c of used.splice(36)) { c.cv.width = 0; c.cv = null; c.painted = false; } }
  g.setTransform(k, 0, 0, k, ox, oy);
  const vis = S.ents.filter(e => e.x + e.w > x0 - 1 && e.x < x1 + 1 && e.y + e.h > y0 - 1 && e.y < y1 + 1);
  const belts = vis.filter(isLane), rest = vis.filter(e => !isLane(e)).sort((a, b) => a.y + a.h - b.y - b.h), phase = v => Math.floor(S.t * DT * v * 16) % 8;
  const tilesOf = e => e.sub ? e.sub.map((s, i) => { const [a, b] = rot(e.type, i, 0, e.d); return [s, e.x + a, e.y + b]; }) : [[e, e.x, e.y]];
  for (const e of belts) for (const [, x, y] of tilesOf(e)) g.drawImage(beltSprite(e.d, e.from ?? e.d, phase(BUILD[e.type].v), tierOf(e.type)), 32, 32, 64, 64, x, y, 1.01, 1.01);
  for (const e of belts) for (const [seg, x, y] of tilesOf(e)) for (let s = 0; s < 2; s++) for (const o of seg.l[s]) {
    if (e.io === 'in' ? o.p > .7 : e.io === 'out' && o.p < .3) continue;      // под землёй
    const [bx, by] = beltPoint(e.d, e.from ?? e.d, s ? -.21 : .21, o.p);
    g.drawImage(itemIcon(o.i), x + .5 + bx - .2, y + .5 + by - .2, .4, .4);
  }
  for (const e of belts) if (e.io || e.sub) g.drawImage(entSprite(e.type, e.d, e.io || 0), e.x - .5, e.y - .5, e.w + 1, e.h + 1);
  for (const e of rest) if (KD(e.type) !== 'pole') { g.drawImage(entSprite(e.type, BUILD[e.type].dir ? e.d : 0, e.type === 'pipe' ? e.mask || 0 : 0), e.x - .5, e.y - .5, e.w + 1, e.h + 1); drawMoving(g, e, now); }
  for (const e of rest) if (/inserter/.test(e.type)) drawArm(g, e);
  if (S.wreck) drawWreck(g, now);
  const my = Math.floor(S.me.y);
  for (let y = Math.floor(y0) - 1; y <= y1 + 1; y++) {
   if (y === my) drawMe(g, S.me, now, ui.mine);
   for (let x = Math.floor(x0) - 1; x <= x1 + 1; x++) { const t = tile(x, y); if (t.tree) { const s = 1 + (hash(x, y, 44) - .5) * .4; g.drawImage(treeSprite(t.tree), x + .5 - 1.5 * s, y + .3 - 1.7 * s, 3 * s, 3 * s); } }
  }
  for (const e of rest) if (KD(e.type) === 'pole') g.drawImage(entSprite(e.type, 0), e.x - .5, e.y - .5, e.w + 1, e.h + 1);
  g.lineWidth = .05; g.strokeStyle = '#c4622a';
  for (const [a, b] of S.wires) { if (a.dead || b.dead) continue; const ax = a.x + a.w / 2, ay = a.y - .28, bx = b.x + b.w / 2, by = b.y - .28; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + .3 + Math.hypot(ax - bx, ay - by) * .04, bx, by); g.stroke(); }
  drawOverlay(g, vis, now, ui);
}
function drawOverlay(g, vis, now, ui) {
  const type = ui.build;
  if (type && (KD(type) === 'pole' || BUILD[type].electric || type === 'engine')) { g.fillStyle = 'rgba(70,150,255,.2)'; for (const e of vis) if (KD(e.type) === 'pole') { const [a, b, s] = coverOf(e.type, e.x, e.y); g.fillRect(a, b, s, s); } }
  if (Math.floor(now / 600) % 2) for (const e of vis) if (e.stat === 'power') {
    const x = e.x + e.w / 2, y = e.y + e.h / 2, r = Math.min(.42, e.w * .3); circ(g, x, y, r * 1.15, '#fff'); circ(g, x, y, r, '#d8351c');
    if (BUILD[e.type].electric) { g.fillStyle = '#fff'; g.beginPath(); for (const [a, b] of [[.15, -.75], [-.45, .12], [-.05, .12], [-.15, .75], [.45, -.12], [.05, -.12]]) g.lineTo(x + a * r, y + b * r); g.fill(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - r * .75); g.bezierCurveTo(x + r * .8, y, x + r * .55, y + r * .7, x, y + r * .7); g.bezierCurveTo(x - r * .55, y + r * .7, x - r * .8, y, x, y - r * .75); g.fill(); }
  }
  if (type || ui.remove) { g.setLineDash([.4, .3]); g.lineWidth = .07; g.strokeStyle = 'rgba(255,255,255,.5)'; circ(g, S.me.x, S.me.y, REACH); g.stroke(); g.setLineDash([]); }
  if (ui.path && ui.path.length) { const [a, b] = ui.path[ui.path.length - 1]; g.lineWidth = .08; g.strokeStyle = '#fff'; circ(g, a, b, .25 + .06 * Math.sin(now / 150)); g.stroke(); }
  if (ui.near && S.mode === 2 && !type) { const n = ui.near; g.strokeStyle = '#ffd34d'; g.lineWidth = .09; if (n.e) rr(g, n.e.x - .03, n.e.y - .03, n.e.w + .06, n.e.h + .06, .15); else rr(g, n.x + .03, n.y + .03, .94, .94, .2); g.stroke(); }
  if (ui.sel && !ui.sel.dead) { const e = ui.sel; g.strokeStyle = '#fff'; g.lineWidth = .08; rr(g, e.x - .04, e.y - .04, e.w + .08, e.h + .08, .15); g.stroke(); if (/drill/.test(e.type)) markOut(g, e.type, e.x, e.y, e.d); }
  if (ui.ghost) {
    const {x, y, d, why} = ui.ghost, [w, h] = dims(type, d);
    if (KD(type) === 'pole') { const [a, b, s] = coverOf(type, x, y); g.fillStyle = 'rgba(70,150,255,.25)'; g.fillRect(a, b, s, s); }
    if (KD(type) === 'under') { const s = BUILD[type].span; g.fillStyle = 'rgba(255,211,77,.18)'; for (let k = 1; k <= s; k++) g.fillRect(x + DX[d] * k + .1, y + DY[d] * k + .1, .8, .8); }
    if (type === 'drill') { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 1, y - 1, 5, 5); }
    g.globalAlpha = .75; if (KD(type) === 'belt') g.drawImage(beltSprite(d, d, 0, tierOf(type)), 32, 32, 64, 64, x, y, 1, 1); else g.drawImage(entSprite(type, BUILD[type].dir ? d : 0, type === 'pipe' ? 15 : KD(type) === 'under' ? ui.ghost.io || 'in' : 0), x - .5, y - .5, w + 1, h + 1);
    if (/inserter/.test(type)) drawArm(g, {type, x, y, d, a: 1});
    g.globalAlpha = .35; g.fillStyle = why ? '#e0301a' : '#3fbf4a'; g.fillRect(x, y, w, h); g.globalAlpha = 1;
    g.strokeStyle = why ? '#ff5a40' : '#d8ffd8'; g.lineWidth = .06; g.strokeRect(x, y, w, h);
    if (/drill/.test(type)) markOut(g, type, x, y, d);
  }
  if (ui.mine) { const {x, y, q} = ui.mine; g.lineWidth = .16; g.strokeStyle = 'rgba(0,0,0,.45)'; circ(g, x + .5, y + .5, .62); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.arc(x + .5, y + .5, .62, -Math.PI / 2, -Math.PI / 2 + q * TAU); g.stroke(); }
}
function markOut(g, type, x, y, d) { const [a, b] = drillOut({type, x, y, d}); g.fillStyle = 'rgba(255,211,77,.4)'; g.fillRect(a, b, 1, 1); g.strokeStyle = '#ffd34d'; g.lineWidth = .06; g.strokeRect(a, b, 1, 1); }
