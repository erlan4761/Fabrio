'use strict';
// Вся графика рисуется кодом: спрайты один раз попадают в кэш, кадр собирается из них.
const TAU = Math.PI * 2, PX = 64, GP = 32;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cache = new Map();
function sprite(key, w, h, draw, q = 1) {        // размеры в клетках, вокруг поле в полклетки
  let c = cache.get(key);
  if (!c) { c = canvas((w + 1) * PX * q, (h + 1) * PX * q); const g = c.getContext('2d'); g.scale(PX * q, PX * q); g.translate(.5, .5); draw(g); cache.set(key, c); }
  return c;
}
// Картинки грузятся по очереди, не все сразу: сначала то, что видно в начале игры, поезда и поздние постройки последними
const picLoad = (() => {
  const first = ['hero', 'biter', 'spitter', 'worm', 'nest', 'fallen', 'soil', 'water', 'trees', 'rocks', 'ore', 'decor', 'belt', 'burner', 'furnace', 'chests', 'inserter_base', 'arm_burner', 'arm_inserter', 'drill', 'pole', 'wreck'], wait = []; let busy = 0;
  const rank = f => { const k = first.findIndex(q => f.startsWith(q)); return k < 0 ? first.length : k; };
  const next = () => { while (busy < 6 && wait.length) { let b = 0; for (let i = 1; i < wait.length; i++) if (wait[i].r < wait[b].r) b = i; const {f, ok, no} = wait.splice(b, 1)[0], i = new Image(); busy++; const end = () => { i.onload = i.onerror = null; busy--; next(); }; i.onload = () => { end(); ok(i); }; i.onerror = e => { end(); no(e); }; i.src = 'img/' + f; } };
  return f => new Promise((ok, no) => { wait.push({f, ok, no, r: rank(f)}); setTimeout(next); });
})();
// Уменьшенная вдвое копия картинки для дальнего вида; farK — точек экрана на клетку в этом кадре
let farK = 64; const halves = new WeakMap();
function half(im, f = 2) {
  if (f < 2) return im; let c = halves.get(im); if (c) return c;
  c = canvas(Math.ceil(im.width / 2), Math.ceil(im.height / 2)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); halves.set(im, c); return c;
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

const ORE_COL = {iron_ore: ['#7fa0b4', '#4b6779', '#b9d2de'], copper_ore: ['#d9793f', '#91451d', '#ffb27d'], coal: ['#33312f', '#151413', '#6b6762'], stone: ['#b9a582', '#7d6c50', '#e2d3b2'], uranium_ore: ['#6fcf3f', '#2f6b1a', '#d2ff9c'], u238: ['#5f8f45', '#2b4a1c', '#a5cf86'], u235: ['#8dff3d', '#2f8f14', '#f0ffd0']};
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
  if (isVirt(i)) return sigIcon(i);
  if (!ITEMS[i] && !FLUIDS[i]) return itemIcon(RECIPES[i].out);
  return sprite('i:' + i, 0, 0, g => {       // холст в одну клетку, центр в нуле
    if (LOOK[i]?.icon) return LOOK[i].icon(g);
    if (BUILD[i] && !isFloor(i)) {
      const d = i === 'engine' || i === 'turbine' || i === 'pump' ? 1 : 0, [w, h] = dims(i, d), arm = /inserter/.test(i), k = arm ? .6 : .92 / Math.max(w, h);
      g.scale(k, k); g.translate(arm ? -.8 : -w / 2, arm ? -.36 : -h / 2); /* у манипулятора в значок входит и рука */ if (KD(i) === 'belt' && MODELS.belts) { drawBelt(g, 1, 1, 0, tierOf(i), 0, 0); return; } const s = KD(i) === 'belt' ? beltSprite(1, 1, 0, tierOf(i)) : entSprite(i, d, /^(heat_)?pipe$|^pipe_inf$/.test(i) ? 10 : KD(i) === 'under' ? 'in' : 0);
      g.drawImage(s, -.5, -.5, w + 1, h + 1);
      const look = LOOK[i]; if (look) { if (look.live && !/^(silo|station)$/.test(i)) look.live(g, {type: i, x: 0, y: 0, d, on: i === 'lamp' || i === 'laser', mask: 10, aim: -.7, charge: 4000, mods: [['s']]}, 0, LOOK.map(i, d), .2); if (!arm) return; }
      if (KD(i) === 'assembler' || KD(i) === 'burner_drill' || i === 'drill') { gearPath(g, w / 2, h / 2, h * .27, 8, .2); g.fillStyle = '#c9d3cc'; g.fill(); circ(g, w / 2, h / 2, h * .12, '#2f3e39'); }
      if (i === 'laser') { g.save(); g.translate(1, .9); g.rotate(-.7); laserHead(g, true); g.restore(); }
      if (i === 'turret') { g.save(); g.translate(1, .95); g.rotate(-.7); for (const y of [-.17, .09]) rr(g, .3, y, .8, .13, .04, '#22291f'); rr(g, -.5, -.42, .95, .84, .22, '#2c3428'); rr(g, -.45, -.38, .85, .7, .2, '#a9b79d'); rr(g, -.38, -.14, .3, .24, .06, '#f0562e'); g.restore(); }
      if (arm) drawArm(g, {type: i, x: 0, y: 0, d: 1, a: 1, hold: null, short: true});
      return;
    }
    if (FLUIDS[i]) { const drop = (k, f) => { g.beginPath(); g.moveTo(0, -.42 * k); g.bezierCurveTo(.12 * k, -.16 * k, .3 * k, -.02, .3 * k, .14); g.arc(0, .14, .3 * k, 0, Math.PI); g.bezierCurveTo(-.3 * k, -.02, -.12 * k, -.16 * k, 0, -.42 * k); g.fillStyle = f; g.fill(); }; drop(1.16, '#f4f1e6'); drop(1, FLUIDS[i].c); circ(g, -.11, .12, .07, '#fff9'); return; }
    circ(g, .03, .3, .3, 'rgba(0,0,0,.18)');
    if (i === 'u235') circ(g, 0, 0, .46, 'rgba(150,255,70,.3)');
    if (ORE_COL[i]) { const c = ORE_COL[i]; nugget(g, -.17, .08, .21, c, .3); nugget(g, .19, .1, .19, c, 2); nugget(g, .02, -.17, .22, c, 1); return; }
    if (PACKS.includes(i)) {
      const [a, b, c] = i === 'red' ? ['#ff8a72', '#d8351c', '#7a1608'] : i === 'green' ? ['#a5ea72', '#43a52e', '#1b5512'] : i === 'blue' ? ['#8fd0ff', '#2f7fd8', '#0f3570'] : i === 'purple' ? ['#e8b0ff', '#a344d6', '#4a1268'] : i === 'black' ? ['#8b9399', '#4a5157', '#14181b'] : i === 'space' ? ['#ffffff', '#b9c6d2', '#3d4754'] : ['#fff3a0', '#e8ba22', '#7a5a08'];
      const flask = (k, f) => { g.beginPath(); g.moveTo(-.1 * k, -.34); g.lineTo(-.1 * k, -.12); g.lineTo(-.33 * k, .27); g.quadraticCurveTo(-.36 * k, .38 * k, -.24 * k, .38 * k); g.lineTo(.24 * k, .38 * k); g.quadraticCurveTo(.36 * k, .38 * k, .33 * k, .27); g.lineTo(.1 * k, -.12); g.lineTo(.1 * k, -.34); g.closePath(); g.fillStyle = f; g.fill(); };
      flask(1.12, c); flask(1, '#e8f4f2'); g.save(); g.beginPath(); g.rect(-.5, 0, 1, .5); g.clip(); flask(.9, grad(g, 0, 0, 0, .4, a, b)); g.restore();
      circ(g, -.08, .2, .05, '#fff9'); circ(g, .09, .12, .035, '#fff9'); rr(g, -.15, -.42, .3, .1, .03, c); return;
    }
    if (GEAR[i]) return GEAR[i](g);
    if (/^(mag|pmag|umag)$/.test(i)) {
      const c = i === 'umag' ? ['#c8ff8a', '#3f9c1c'] : i === 'mag' ? ['#ffd97a', '#b9851a'] : ['#ff8a72', '#a3301a']; rr(g, -.24, -.06, .48, .42, .06, '#2f3b36'); rr(g, -.24, -.1, .48, .4, .06, '#71857c');
      for (const x of [-.15, 0, .15]) { g.beginPath(); g.moveTo(x - .06, .08); g.lineTo(x - .06, -.24); g.quadraticCurveTo(x, -.44, x + .06, -.24); g.lineTo(x + .06, .08); g.fillStyle = grad(g, x - .06, 0, x + .06, 0, c[0], c[1]); g.fill(); } rr(g, -.24, .04, .48, .1, .02, '#f0562e'); return;
    }
    if (i === 'cliff_bomb') { for (const x of [-.13, .13]) { rr(g, x - .13, -.2, .26, .56, .05, '#33210f'); rr(g, x - .11, -.18, .22, .52, .04, grad(g, x - .1, 0, x + .1, 0, '#ffb45e', '#b85a12')); } rr(g, -.3, .02, .6, .13, .02, '#2b2622'); rr(g, -.09, -.02, .18, .2, .03, '#8fd16a'); g.strokeStyle = '#d9d2c0'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.1, -.2); g.quadraticCurveTo(0, -.46, .26, -.36); g.stroke(); circ(g, .27, -.36, .05, '#ffd97a'); return; }
    if (i === 'explosives') { for (const x of [-.2, 0, .2]) { rr(g, x - .1, -.26, .2, .62, .04, '#5a1408'); rr(g, x - .085, -.25, .17, .58, .04, grad(g, x - .08, 0, x + .08, 0, '#ff8a72', '#b8321e')); } rr(g, -.32, -.02, .64, .12, .02, '#ffd97a'); g.strokeStyle = '#d9d2c0'; g.lineWidth = .04; g.beginPath(); g.moveTo(0, -.25); g.quadraticCurveTo(.05, -.44, .26, -.4); g.stroke(); circ(g, .27, -.4, .05, '#ffb03a'); return; }
    if (i === 'cshell' || i === 'eshell') { g.rotate(.5); const c = i === 'cshell' ? ['#aab5b9', '#4e5d64'] : ['#ff8a72', '#b8321e']; rr(g, -.15, -.06, .3, .48, .03, '#7a5a08'); rr(g, -.13, -.05, .26, .44, .03, grad(g, -.13, 0, .13, 0, '#ffe08a', '#c9921c')); g.beginPath(); g.moveTo(-.14, -.05); g.lineTo(-.14, -.2); g.quadraticCurveTo(-.1, -.4, 0, -.47); g.quadraticCurveTo(.1, -.4, .14, -.2); g.lineTo(.14, -.05); g.closePath(); g.fillStyle = grad(g, -.13, 0, .13, 0, c[0], c[1]); g.fill(); return; }
    if (/^p?shell$/.test(i)) { const c = i === 'shell' ? ['#ff8a72', '#b8321e'] : ['#8fc4f0', '#2f6fb0']; for (const [x, y, a] of [[-.2, .06, -.25], [.02, -.04, 0], [.23, .08, .25]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -.11, -.34, .22, .7, .04, '#22201c'); rr(g, -.09, -.33, .18, .5, .04, grad(g, -.09, 0, .09, 0, c[0], c[1])); rr(g, -.09, .14, .18, .2, .02, '#ffd97a'); g.restore(); } return; }
    if (/shotgun/.test(i)) { const m = i === 'shotgun' ? ['#a8703a', '#5b3517'] : ['#5e7a48', '#22301c']; g.rotate(-.45); rr(g, -.46, -.1, .34, .24, .07, m[1]); rr(g, -.44, -.09, .3, .18, .06, m[0]); rr(g, -.18, -.12, .62, .2, .03, '#22292c'); rr(g, -.16, -.11, .6, .07, .02, '#aab5b9'); rr(g, -.16, -.03, .6, .06, .02, '#6d7f88'); rr(g, .02, .04, .24, .12, .04, m[0]); return; }
    if (i === 'grenade') { circ(g, .02, .1, .28, '#22301c'); circ(g, 0, .07, .27, '#5e7a48'); g.strokeStyle = '#33472a'; g.lineWidth = .04; for (const y of [-.05, .1, .22]) { g.beginPath(); g.moveTo(-.25, y); g.lineTo(.25, y); g.stroke(); } rr(g, -.09, -.34, .18, .18, .03, '#c9d3cc'); g.strokeStyle = '#c9d3cc'; g.beginPath(); g.moveTo(.08, -.3); g.quadraticCurveTo(.32, -.26, .3, 0); g.stroke(); return; }
    if (i === 'pistol' || i === 'smg') { g.rotate(-.35); const L = i === 'smg' ? .42 : .3; rr(g, -.3, -.17, .3 + L, .2, .04, '#2f3b36'); rr(g, -.28, -.16, .26 + L, .1, .03, '#8b9ba2'); rr(g, -.26, 0, .16, .34, .04, '#5b3517'); if (i === 'smg') { rr(g, .02, .02, .13, .28, .03, '#2f3b36'); rr(g, -.44, -.14, .16, .1, .02, '#2f3b36'); } return; }
    if (/armor/.test(i)) { const c = i === 'light_armor' ? ['#d3dcdf', '#7d8d94', '#434f55'] : ['#ffb583', '#a4522a', '#4d2411']; const v = (k, f) => { g.beginPath(); for (const [x, y] of [[-.36, -.32], [-.14, -.36], [0, -.2], [.14, -.36], [.36, -.32], [.32, .05], [.24, .36], [-.24, .36], [-.32, .05]]) g.lineTo(x * k, y * k); g.closePath(); g.fillStyle = f; g.fill(); }; v(1.12, c[2]); v(1, grad(g, -.3, -.3, .3, .3, c[0], c[1])); g.strokeStyle = c[2]; g.lineWidth = .04; g.beginPath(); g.moveTo(0, -.18); g.lineTo(0, .34); g.moveTo(-.28, .1); g.lineTo(.28, .1); g.stroke(); return; }
    if (i === 'repair') { rr(g, -.36, -.2, .72, .54, .08, '#7a1608'); rr(g, -.36, -.22, .72, .5, .08, '#e8553a'); g.strokeStyle = '#7a1608'; g.lineWidth = .06; g.beginPath(); g.arc(0, -.22, .13, Math.PI, 0); g.stroke(); rr(g, -.05, -.12, .1, .3, .02, '#fff'); rr(g, -.15, -.02, .3, .1, .02, '#fff'); return; }
    if (i === 'stick') { for (const [x, y] of [[-.06, .08], [.06, -.06]]) { g.save(); g.translate(x, y); g.rotate(-.75); rr(g, -.42, -.06, .84, .13, .05, '#4e5d64'); rr(g, -.42, -.07, .84, .08, .04, '#dfe8eb'); g.restore(); } return; }
    if (/plate|brick|steel/.test(i)) {
      const [a, b, e] = {iron_plate: ['#e4ebee', '#9db0b9', '#5d6e77'], copper_plate: ['#ffb583', '#d06a30', '#813b14'], steel: ['#c9d3e6', '#6f80a0', '#363f56'], brick: ['#d6b48a', '#a97f52', '#6a4c2d']}[i];
      for (const y of [.1, -.08]) { rr(g, -.36, y - .16, .72, .42, .07, e); rr(g, -.36, y - .2, .72, .38, .07, grad(g, -.3, -.3, .3, .3, a, b)); }
      g.strokeStyle = '#fff8'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.25, -.2); g.lineTo(.1, -.2); g.stroke(); return;
    }
    if (i === 'gear') { gearPath(g, .02, .04, .4, 8, .1); g.fillStyle = '#4e5d64'; g.fill(); gearPath(g, 0, 0, .39, 8, .1); g.fillStyle = grad(g, -.3, -.3, .3, .3, '#e9eff1', '#94a5ad'); g.fill(); circ(g, 0, 0, .13, '#4e5d64'); return; }
    if (i === 'cable') { for (const [r, c] of [[.3, '#7c3812'], [.27, '#e98a4c'], [.2, '#7c3812'], [.17, '#ffae78']]) { g.lineWidth = .07; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, r + .06, r, .5, 0, TAU); g.stroke(); } g.strokeStyle = '#e98a4c'; g.beginPath(); g.moveTo(.25, .15); g.quadraticCurveTo(.4, .3, .28, .4); g.stroke(); return; }
    if (i === 'engine_unit') { rr(g, -.36, -.12, .72, .4, .08, '#2f3b36'); rr(g, -.33, -.12, .66, .32, .06, '#8b9ba2'); for (const x of [-.24, 0, .24]) { rr(g, x - .1, -.36, .2, .3, .04, '#2f3b36'); rr(g, x - .07, -.34, .14, .24, .03, '#dfe8eb'); } gearPath(g, .1, .14, .2, 8, .2); g.fillStyle = '#e8b53a'; g.fill(); circ(g, .1, .14, .07, '#2f3b36'); return; }
    if (i === 'plastic') { for (const [x, y] of [[-.06, .12], [.04, -.08]]) { rr(g, -.36 + x, -.12 + y, .72, .28, .09, '#8a8f96'); rr(g, -.36 + x, -.15 + y, .72, .25, .09, grad(g, 0, -.2, 0, .2, '#ffffff', '#cfd6dc')); } return; }
    if (i === 'sulfur') { const c = ['#ecd63a', '#9c8412', '#fff6a0']; nugget(g, -.16, .1, .22, c, .5); nugget(g, .18, .12, .19, c, 2.2); nugget(g, .02, -.16, .2, c, 1.1); return; }
    if (i === 'solid') { for (const [x, y] of [[-.17, .1], [.17, .1], [0, -.16]]) { rr(g, x - .16, y - .13, .33, .32, .05, '#1c1410'); rr(g, x - .15, y - .15, .3, .27, .05, grad(g, 0, y - .15, 0, y + .15, '#77604f', '#3b2c22')); rr(g, x - .09, y - .1, .18, .04, .02, '#ffb45a'); } return; }
    if (i === 'battery') { rr(g, -.25, -.28, .5, .68, .08, '#1c2620'); rr(g, -.1, -.38, .2, .14, .03, '#c9d3cc'); rr(g, -.22, -.26, .44, .3, .06, '#e8ba22'); rr(g, -.22, .02, .44, .34, .06, '#3d4a43'); g.fillStyle = '#fff'; g.beginPath(); for (const [x, y] of [[.05, -.18], [-.13, .1], [-.01, .1], [-.05, .3], [.13, .02], [.01, .02]]) g.lineTo(x, y); g.fill(); return; }
    if (i === 'lds') { rr(g, -.38, -.3, .76, .66, .06, '#7a4a20'); rr(g, -.38, -.34, .76, .64, .06, '#f0c89a'); g.strokeStyle = '#a8703a'; g.lineWidth = .05; g.beginPath(); for (let q = 0; q < 3; q++) { const x = -.36 + q * .24; g.moveTo(x, -.32); g.lineTo(x + .24, .28); g.moveTo(x + .24, -.32); g.lineTo(x, .28); } g.stroke(); return; }
    if (i === 'rocket_fuel') { rr(g, -.24, -.26, .48, .66, .1, '#4d1206'); rr(g, -.21, -.26, .42, .62, .09, grad(g, -.2, 0, .2, 0, '#ff8f5a', '#c23a16')); rr(g, -.12, -.4, .24, .16, .04, '#c9d3cc'); rr(g, -.21, -.02, .42, .12, 0, '#fff3c0'); return; }
    if (i === 'electric_engine') { rr(g, -.36, -.24, .64, .5, .12, '#1c3550'); rr(g, -.34, -.24, .6, .43, .1, grad(g, 0, -.24, 0, .2, '#8fc4f0', '#3a6f9f')); for (const x of [-.2, -.04, .12]) rr(g, x, -.22, .05, .4, 0, '#1c355088'); rr(g, .26, -.08, .16, .14, .02, '#dfe8eb'); rr(g, -.24, .24, .4, .1, .02, '#1c3550'); return; }
    if (i === 'robot_frame') { for (const s of [-1, 1]) { rr(g, s * .28 - .12, -.3, .24, .12, .05, '#4e5d64'); g.strokeStyle = '#4e5d64'; g.lineWidth = .07; g.beginPath(); g.moveTo(s * .28, -.2); g.lineTo(s * .08, .02); g.stroke(); } circ(g, 0, .1, .26, '#2f3b36'); circ(g, 0, .08, .23, '#c9d3cc'); circ(g, 0, .08, .1, '#f0562e'); return; }
    if (i === 'build_bot' || i === 'logi_bot') { const c = i === 'build_bot' ? ['#ffd34d', '#c98a1e'] : ['#ff9a5a', '#c8461c']; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.strokeStyle = '#3b3f3d'; g.lineWidth = .08; g.beginPath(); g.moveTo(0, 0); g.lineTo(x * .27, y * .25); g.stroke(); circ(g, x * .28, y * .26, .15, '#2b3130'); circ(g, x * .28, y * .26, .1, '#8b989c'); } circ(g, 0, .02, .25, '#2f3b36'); circ(g, 0, 0, .22, grad(g, 0, -.22, 0, .22, ...c)); circ(g, 0, 0, .1, '#14201d'); circ(g, -.02, -.02, .055, '#6fd0ff'); return; }
    if (/_module/.test(i)) {
      const k = i[0], lv = +i.slice(-1) || 1, c = k === 's' ? ['#8fd0ff', '#2f7fd8', '#0f3570'] : k === 'p' ? ['#ffb08a', '#d8552c', '#6b1f0a'] : ['#b8f09a', '#4a9c35', '#17440f']; rr(g, -.34, -.28, .68, .66, .08, c[2]); rr(g, -.34, -.33, .68, .64, .08, grad(g, 0, -.3, 0, .3, c[0], c[1])); rr(g, -.2, -.24, .4, .36, .04, c[2]);
      if (k === 's') { arrow(g, 0, -.12, .1, '#fff'); arrow(g, 0, .02, .1, '#fff'); } else { rr(g, -.12, -.09, .24, .06, 0, '#fff'); if (k === 'p') rr(g, -.03, -.18, .06, .24, 0, '#fff'); }
      for (let q = 0; q < 3; q++) circ(g, (q - 1) * .17, .21, .055, q < lv ? '#fff3a0' : c[2]); return;
    }
    if (i === 'satellite') { g.rotate(-.5); for (const q of [-1, 1]) { rr(g, q * .3 - .16, -.17, .32, .34, .03, '#101c33'); rr(g, q * .3 - .13, -.14, .26, .28, .02, '#3f6fb8'); g.fillStyle = '#8fb4e8'; g.fillRect(q * .3 - .01, -.14, .02, .28); g.fillRect(q * .3 - .13, -.01, .26, .02); } rr(g, -.14, -.22, .28, .44, .05, '#4a3a12'); rr(g, -.12, -.2, .24, .38, .04, grad(g, -.1, 0, .1, 0, '#fff0b0', '#d6a02a')); g.strokeStyle = '#dfe8eb'; g.lineWidth = .04; g.beginPath(); g.arc(0, -.36, .13, .2, Math.PI - .2); g.stroke(); circ(g, 0, -.33, .035, '#f0562e'); return; }
    if (i === 'fuel_cell' || i === 'spent_cell') { const f = i === 'fuel_cell'; if (f) circ(g, 0, 0, .46, 'rgba(150,255,70,.22)'); for (const x of [-.2, 0, .2]) { rr(g, x - .09, -.38, .18, .78, .05, '#2b3437'); rr(g, x - .07, -.36, .14, .72, .04, '#aab5b9'); rr(g, x - .045, -.24, .09, .48, .03, f ? '#9dff4a' : '#3f4a38'); } return; }
    if (i === 'nuclear_fuel') { rr(g, -.24, -.26, .48, .66, .1, '#17440f'); rr(g, -.21, -.26, .42, .62, .09, grad(g, -.2, 0, .2, 0, '#c8ff8a', '#3f9c1c')); rr(g, -.12, -.4, .24, .16, .04, '#c9d3cc'); rr(g, -.21, -.02, .42, .12, 0, '#fff3c0'); return; }
    if (/^b_|^barrel$/.test(i)) { const c = i === 'barrel' ? '#8b9590' : FLUIDS[i.slice(2)].c; rr(g, -.27, -.36, .54, .76, .12, '#1d2421'); rr(g, -.24, -.34, .48, .7, .1, grad(g, -.24, 0, .24, 0, '#c9d3cc', '#6c7671')); rr(g, -.24, -.12, .48, .26, 0, c); for (const y of [-.16, .12]) rr(g, -.26, y, .52, .05, .02, '#3b4441'); g.beginPath(); g.ellipse(0, -.3, .2, .07, 0, 0, TAU); g.fillStyle = '#3b4441'; g.fill(); return; }
    if (i === 'landfill') { for (const [r, c] of [[.4, '#4d3820'], [.36, '#8a6a44']]) { g.beginPath(); g.moveTo(-r, .3); g.quadraticCurveTo(-r * .5, -.3, 0, -r * .85); g.quadraticCurveTo(r * .6, -.25, r, .3); g.closePath(); g.fillStyle = c; g.fill(); } for (const [x, y, q] of [[-.1, .1, .06], [.12, .16, .08], [.02, -.1, .05], [-.2, .2, .05]]) circ(g, x, y, q, '#b8945f'); return; }
    if (i === 'hazard' || i === 'rhazard') { rr(g, -.36, -.24, .72, .6, .05, '#2b302d'); g.save(); g.beginPath(); g.rect(-.36, -.3, .72, .6); g.clip(); g.translate(-.36, -.36); g.scale(.72, .72); drawFloor(g, i, 0, 0); g.restore(); return; }
    if (i === 'refined') { rr(g, -.36, -.24, .72, .6, .05, '#2b302d'); rr(g, -.36, -.3, .72, .6, .05, grad(g, -.3, -.3, .3, .3, '#a2a8a2', '#666d67')); g.strokeStyle = '#454b46'; g.lineWidth = .035; g.beginPath(); g.moveTo(0, -.3); g.lineTo(0, .3); g.moveTo(-.36, 0); g.lineTo(.36, 0); g.stroke(); for (const x of [-.18, .18]) for (const y of [-.15, .15]) circ(g, x, y, .035, '#2b302d'); return; }
    if (i === 'rail') { g.rotate(.5); for (const y of [-.3, -.1, .1, .3]) rr(g, -.32, y - .05, .64, .1, .02, '#6b4319'); for (const x of [-.2, .14]) { rr(g, x, -.42, .08, .84, .02, '#4e5d64'); rr(g, x, -.42, .04, .84, .02, '#dfe8eb'); } return; }
    if (i === 'concrete') { rr(g, -.36, -.24, .72, .6, .05, '#4b504c'); rr(g, -.36, -.3, .72, .6, .05, grad(g, -.3, -.3, .3, .3, '#c9ccc4', '#8b908a')); g.strokeStyle = '#6c716b'; g.lineWidth = .03; g.beginPath(); g.moveTo(0, -.3); g.lineTo(0, .3); g.moveTo(-.36, 0); g.lineTo(.36, 0); g.stroke(); return; }
    if (i === 'rocket_part') { g.scale(.12, .12); g.translate(0, 3.6); rocketShape(g); return; }
    if (i === 'circuit' || i === 'adv_circuit' || i === 'proc_unit') {
      const c = i === 'proc_unit' ? ['#0f2f6b', '#6fa8f5', '#2456b5'] : i === 'circuit' ? ['#1d5a26', '#6fd05c', '#2f8f36'] : ['#6b140b', '#f5705a', '#b52a19']; rr(g, -.38, -.27, .76, .6, .06, c[0]); rr(g, -.38, -.31, .76, .58, .06, grad(g, 0, -.3, 0, .3, c[1], c[2]));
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
const tierOf = t => /^fast/.test(t) ? 1 : /^express/.test(t) ? 2 : 0, TIER = ['#e8b53a', '#ff6a4a', '#58b8ff'];
function beltSprite(d, from, ph, tier = 0) {
  return sprite(`b${d}${from}${ph}${tier}`, 1, 1, g => {
    g.translate(.5, .5);
    const line = (off, w, c) => { g.beginPath(); for (let p = 0; p <= 1.001; p += .1) g.lineTo(...beltPoint(d, from, off, p)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    line(0, 1, '#1c1a17'); line(0, .76, '#3f3d39'); line(0, .7, '#57534c');
    g.save(); g.beginPath(); g.rect(-.5, -.5, 1, 1); g.clip();
    for (let k = -1; k < 3; k++) {
      const p = (k + ph / 8) * .5, L = beltPoint(d, from, .3, p - .06), M = beltPoint(d, from, 0, p + .12), R = beltPoint(d, from, -.3, p - .06);
      if (from !== d && (p < 0 || p > 1)) continue;
      g.beginPath(); g.moveTo(...L); g.lineTo(...M); g.lineTo(...R); g.lineJoin = 'round'; g.lineWidth = .17; g.strokeStyle = '#1c1a17'; g.stroke(); g.lineWidth = .095; g.strokeStyle = TIER[tier]; g.stroke();
    }
    g.restore();
    for (const s of [.43, -.43]) { line(s, .1, '#87938e'); line(s + .02, .035, '#eef3f0'); }
  });
}

// Клетка ленты: из снимков модели, а пока они не загрузились, старой рисовкой
function drawBelt(g, d, from, ph, tier, x, y, k = 1) {
  if (MODELS.belts) MODELS.belts(g, d, from, ph, tier, x, y, k); else g.drawImage(beltSprite(d, from, ph, tier), 32, 32, 64, 64, x, y, k, k);
}

// ---------- машины ----------
// ---------- рельсы и вагоны ----------
function trackPart(g, a, b, k) {      // k: 0 насыпь, 1 шпалы, 2 рельсы; a и b — стороны
  const n = 7, at = f => { if (b === opp(a)) return [1 + DX[a] * (1 - f * 2), 1 + DY[a] * (1 - f * 2), Math.atan2(-DY[a], -DX[a])]; const px = 1 + DX[a] + DX[b], py = 1 + DY[a] + DY[b], u = Math.cos(f * Math.PI / 2), v = Math.sin(f * Math.PI / 2); return [px - DX[b] * u - DX[a] * v, py - DY[b] * u - DY[a] * v, Math.atan2(DY[b] * v - DY[a] * u, DX[b] * v - DX[a] * u)]; };
  const line = (o, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const [x, y, q] = at(i / n / 2); g.lineTo(x - Math.sin(q) * o, y + Math.cos(q) * o); } g.stroke(); };
  if (k === 0) { line(0, 1.62, '#6f6250'); line(0, 1.44, '#8a7c66'); }
  else if (k === 1) { const m = b === opp(a) ? 4 : 3; for (let i = 0; i < m; i++) { const [x, y, q] = at((i + .5) / m); g.save(); g.translate(x, y); g.rotate(q); rr(g, -.17, -.72, .36, 1.44, .06, '#1c1a17'); rr(g, -.12, -.67, .26, 1.34, .04, '#7a4d22'); rr(g, -.12, -.67, .12, 1.32, .03, '#b47a42'); g.restore(); } }
  else for (const o of [-.44, .44]) { line(o, .21, '#1c1a17'); line(o, .12, '#87938e'); line(o - .02, .05, '#eef3f0'); }
}
function drawTrack(g, m) {
  const w = ways(m), pairs = []; if (!w.length) pairs.push([3, 1]); else if (w.length === 1) pairs.push([w[0], opp(w[0])]);
  for (const a of w) for (const b of w) if (a < b) pairs.push([a, b]);
  g.lineCap = 'butt'; if (MODELS.rail) MODELS.rail(g, pairs); else for (const k of [0, 1, 2]) for (const [a, b] of pairs) trackPart(g, a, b, k);
  if (w.length === 1) { const d = opp(w[0]); g.save(); g.translate(1 + DX[d] * .82, 1 + DY[d] * .82); g.rotate(d * Math.PI / 2); rr(g, -.7, -.13, 1.4, .26, .04, '#33261b'); rr(g, -.66, -.11, 1.32, .16, .03, '#d8351c'); g.restore(); }
}
const carSprite = type => sprite('car:' + type, 3, 2, g => {       // нос вправо, центр в (1.5, 1)
  if (LOOK.cars[type]) return LOOK.cars[type](g);
  rr(g, .06, .3, 2.95, 1.56, .2, 'rgba(20,14,8,.35)');
  if (type === 'tanker') { rr(g, .04, .22, 2.92, 1.52, .12, '#1d2421'); rr(g, .08, .24, 2.84, 1.4, .1, '#4a5450'); for (const x of [.1, 1.05, 2]) { rr(g, x, .26, .9, 1.36, .3, '#1d2421'); rr(g, x + .03, .28, .84, 1.28, .28, grad(g, 0, .28, 0, 1.56, '#dfe6e3', '#76837f')); rr(g, x + .12, .42, .66, .16, .08, 'rgba(255,255,255,.55)'); circ(g, x + .45, .92, .2, '#1d2421'); circ(g, x + .45, .92, .15, '#8b9590'); } }
  else if (type === 'wagon') { rr(g, .04, .22, 2.92, 1.52, .12, '#2b2118'); rr(g, .08, .24, 2.84, 1.4, .1, grad(g, 0, .2, 0, 1.7, '#b0683a', '#7c3f1d')); rr(g, .26, .42, 2.48, 1.04, .06, '#2b1a10'); rr(g, .29, .46, 2.42, .98, .05, '#4a3220'); for (const x of [.75, 1.45, 2.15]) rr(g, x, .24, .1, 1.4, .02, '#d08a55'); }
  else {
    rr(g, .04, .2, 2.92, 1.56, .3, '#14201d'); rr(g, .08, .22, 2.84, 1.44, .28, grad(g, 0, .2, 0, 1.7, '#3f7d74', '#1f4a45')); rr(g, 1.05, .42, 1.75, .98, .42, '#16302c'); rr(g, 1.09, .44, 1.67, .88, .4, grad(g, 0, .44, 0, 1.3, '#7fb8ae', '#2f665e'));
    for (const x of [1.45, 1.95]) rr(g, x, .43, .09, .9, 0, '#e0a94a'); circ(g, 2.45, .88, .23, '#14201d'); circ(g, 2.45, .88, .15, '#050807'); rr(g, .2, .38, .72, 1.08, .08, '#14201d'); rr(g, .24, .4, .64, .98, .07, '#d8c79a'); rr(g, .32, .5, .48, .3, .04, '#6fb6c8'); rr(g, .32, .98, .48, .3, .04, '#6fb6c8'); circ(g, 2.86, .55, .09, '#fff3b0'); circ(g, 2.86, 1.3, .09, '#fff3b0');
  }
}, 2);
// Чертёж или призраки: постройки полупрозрачные, с синим оттенком
function drawPlan(g, l, ox, oy, alpha = .55) {
  g.save(); for (const e of [...l].sort((a, b) => (b.type === 'rail') - (a.type === 'rail') || a.y - b.y)) {
    const x = ox + e.x, y = oy + e.y, [w, h] = dims(e.type, e.d), k = KD(e.type); g.globalAlpha = alpha;
    if (k === 'belt' || k === 'under') drawBelt(g, e.d, e.d, 0, tierOf(e.type), x, y);
    if (k !== 'belt') g.drawImage(entSprite(e.type, BUILD[e.type].dir ? e.d : 0, e.type === 'rail' ? e.con || 0 : /^(heat_)?pipe$|^pipe_inf$/.test(e.type) ? 15 : k === 'under' ? e.io || 'in' : 0), x - .5, y - .5, w + 1, h + 1);
    if (/inserter/.test(e.type)) drawArm(g, {type: e.type, x, y, d: e.d, a: 1}); if (e.rec && w > 1) g.drawImage(itemIcon(e.rec), x + w / 2 - .6, y + h / 2 - .6, 1.2, 1.2);
    g.globalAlpha = alpha * .5; g.fillStyle = '#5aa8ff'; g.fillRect(x + .04, y + .04, w - .08, h - .08);
  } g.restore();
}
function planPic(p) { const n = 120, c = canvas(n, n), g = c.getContext('2d'), z = Math.min(n / (p.w + .4), n / (p.h + .4), 40); g.setTransform(z, 0, 0, z, (n - p.w * z) / 2, (n - p.h * z) / 2); drawPlan(g, p.l, 0, 0, .95); return c.toDataURL(); }
function drawBots(g, x0, y0, x1, y1, now) {
  for (const b of S.bots) { if (b.x < x0 - 1 || b.x > x1 + 1 || b.y < y0 - 1 || b.y > y1 + 2) continue; const y = b.y - .8 + Math.sin(now / 160 + b.far) * .04; g.fillStyle = 'rgba(20,14,8,.28)'; g.beginPath(); g.ellipse(b.x + .15, b.y + .1, .26, .13, 0, 0, TAU); g.fill(); for (const i in b.hold) { g.drawImage(itemIcon(i), b.x - .2, y + .12, .4, .4); break; } if (!MODELS.bot?.(g, b, now, y)) g.drawImage(itemIcon(b.k), b.x - .42, y - .42, .84, .84); }
}
// Зоны дронстанций: строительная зелёная, логистическая оранжевая
function drawZones(g, l) { for (const [q, c] of [[CONS, '90,220,120'], [LOGI, '255,160,60']]) { g.fillStyle = `rgba(${c},.1)`; g.strokeStyle = `rgba(${c},.7)`; g.lineWidth = .1; for (const p of l) { g.fillRect(p.x + 2 - q, p.y + 2 - q, q * 2, q * 2); g.strokeRect(p.x + 2 - q, p.y + 2 - q, q * 2, q * 2); } } }
// Галочка на рельсах: куда едет поезд. Угол 0 — вправо
function chevron(g, x, y, a, s, col) { g.save(); g.translate(x, y); g.rotate(a); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[.3, '#1c1a17'], [.16, col]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-s * .6, -s); g.lineTo(s * .4, 0); g.lineTo(-s * .6, s); g.stroke(); } g.restore(); }
// Знаки станции на пути: стрелки по ходу поезда и полоса, у которой встаёт нос. x, y — угол станции
function stationMark(g, x, y, d, any, off) {
  if (off) return; g.save(); g.translate(x, y); LOOK.stop.clamps(g, d); g.restore(); g.save(); g.translate(x + 1, y + 1); g.rotate(d * Math.PI / 2);
  for (const q of any ? [-1, 1] : [-1]) { rr(g, -2.8, q * .84 - .11, 1.6, .22, .05, '#1c1a17'); for (let i = 0; i < 5; i++) rr(g, -2.75 + i * .3, q * .84 - .06, .3, .12, 0, i % 2 ? '#f3efe3' : '#f0562e'); }
  if (any) { chevron(g, -2, -.3, -Math.PI / 2, .3, '#ffd34d'); chevron(g, -2, .3, Math.PI / 2, .3, '#ffd34d'); } else for (const q of [-.2, .4]) chevron(g, -2, q, -Math.PI / 2, .34, '#ffd34d');
  g.restore();
}
// Путь перед носом: у едущего поезда бегущие стрелки, у стоящего одна; у выбранного видна вся дорога
function drawWay(g, t, ui, now) {
  const mine = ui.sheet === 'train' && ui.train === t.id, end = t.tr.length * 2 - t.s;
  if (t.v > .3 || (mine && t.go)) { const far = Math.min(mine ? 200 : 9, end), o = t.v > .3 ? now / 260 % 1 * 1.5 : 0; for (let q = .7 + o; q < far; q += 1.5) { const [x, y] = railPos(t, t.s + q), [a, b] = railPos(t, t.s + q - .2); if (x === a && y === b) break; g.globalAlpha = mine ? .95 : Math.min(1, (far - q) / 3 + .15); chevron(g, x, y, Math.atan2(y - b, x - a), .34, '#5cf07a'); } g.globalAlpha = 1; return; }
  for (const k of new Set([0, t.cars.length - 1])) { const c = t.cars[k]; if (c.type !== 'loco' || (k ? !c.back : c.back && t.cars.length > 1)) continue; const p = carPos(t, k), a = p.a + (c.back ? Math.PI : 0); chevron(g, p.x + Math.cos(a) * 2.15, p.y + Math.sin(a) * 2.15, a, .34, '#5cf07a'); }
}
function drawTrains(g, x0, y0, x1, y1, now, ui) {
  for (const t of S.trains) drawWay(g, t, ui, now);
  const row = S.trains.flatMap(t => t.cars.map((c, k) => ({t, k, c, p: carPos(t, k)})).reverse()); if (MODELS.car) row.sort((a, b) => a.p.y - b.p.y);      // ближний к зрителю вагон закрывает дальний
  for (const {t, k, c, p} of row) {
    if (p.x < x0 - 3 || p.x > x1 + 3 || p.y < y0 - 3 || p.y > y1 + 3) continue;
    if (k) { const [a, b] = railPos(t, t.s - CARLEN * k + .3), [q, w] = railPos(t, t.s - CARLEN * k - .4); g.strokeStyle = '#1c1410'; g.lineWidth = .2; g.beginPath(); g.moveTo(a, b); g.lineTo(q, w); g.stroke(); }
    const solid = MODELS.car?.(g, c.type, p.a + (c.back ? Math.PI : 0), p.x, p.y);      // объёмная модель: груз, дым и метки рисуются на высоте кузова
    if (solid) p.y -= c.type === 'wagon' ? .55 : .9;
    else { g.save(); g.translate(p.x, p.y); g.rotate(p.a + (c.back ? Math.PI : 0)); g.drawImage(carSprite(c.type), -2, -1.5, 4, 3); g.restore(); }
    if (c.type === 'wagon') { const l = Object.keys(c.inv).slice(0, 2), u = Math.cos(p.a), v = Math.sin(p.a); l.forEach((i, n) => { for (const e of l.length > 1 ? [0] : [-.62, .62]) { const o = l.length > 1 ? (n ? .62 : -.62) : e; g.drawImage(itemIcon(i), p.x + u * o - .42, p.y + v * o - .42, .84, .84); } }); }
    else if (c.type === 'arty_wagon') LOOK.gunOf(g, c, p.x, p.y, c.aim ?? p.a);
    else if (c.type === 'tanker') { if (c.liq) for (const o of [-.95, 0, .95]) { circ(g, p.x + Math.cos(p.a) * o, p.y + Math.sin(p.a) * o - .06, .13, FLUIDS[c.liq].c); } }
    else if (t.v > .5) for (let n = 0; n < 4; n++) { const q = (now / 1100 + n / 4) % 1; g.globalAlpha = (1 - q) * .4; { const o = (c.back ? -.9 : .9) - q * 2.2; circ(g, p.x + Math.cos(p.a) * o, p.y + Math.sin(p.a) * o - q * 1.3, .2 + q * .45, '#efe7da'); } g.globalAlpha = 1; }
  }
  if (Math.floor(now / 600) % 2) for (const t of S.trains) if (t.auto && !t.v && t.lost) { const p = carPos(t, headLoco(t)); circ(g, p.x, p.y, .62, '#fff'); circ(g, p.x, p.y, .53, '#d8351c'); rr(g, p.x - .08, p.y - .34, .16, .4, .04, '#fff'); circ(g, p.x, p.y + .24, .1, '#fff'); }      // поезд не может ехать: причина в его окне
}
// Машина и танк смотрят вправо, центр в нуле; aim — поворот оружия относительно корпуса
function drawAuto(g, k, aim, me) {
  if (LOOK.autos[k]) return LOOK.autos[k](g, aim, me);
  if (k === 'car') {
    rr(g, -1.02, -.56, 2.14, 1.26, .2, 'rgba(20,14,8,.35)'); for (const [x, y] of [[-.66, -.66], [.62, -.66], [-.66, .46], [.62, .46]]) { rr(g, x - .24, y, .5, .22, .06, '#15130f'); rr(g, x - .2, y + .03, .42, .07, .03, '#4a463e'); }
    rr(g, -1.04, -.52, 2.1, 1.04, .22, '#4d1206'); rr(g, -1, -.49, 2.02, .94, .2, grad(g, 0, -.5, 0, .45, '#ff8a5a', '#b9391b')); rr(g, .3, -.4, .58, .78, .08, '#a3301a'); for (const y of [-.24, -.02, .2]) rr(g, .4, y - .04, .38, .07, .02, '#4d1206');
    rr(g, -.62, -.4, .84, .78, .12, '#2b2118'); rr(g, .1, -.38, .13, .74, .04, '#9fd8e0'); rr(g, -.98, -.36, .28, .7, .05, '#6b3416'); for (const y of [-.38, .3]) { circ(g, 1.02, y + .03, .09, '#fff3b0'); rr(g, -1.05, y - .03, .07, .14, .02, '#ff3a2a'); }
    if (me) { circ(g, -.2, 0, .25, '#3a4a4c'); circ(g, -.2, 0, .21, '#f4f1e6'); rr(g, -.12, -.12, .12, .24, .05, '#2f6f86'); }
    g.save(); g.rotate(aim); rr(g, -.1, -.07, .95, .14, .04, '#1c2620'); rr(g, -.06, -.05, .88, .05, .02, '#8b9ba2'); g.restore(); circ(g, 0, 0, .11, '#2f3b36');
  } else {
    rr(g, -1.42, -1, 2.96, 2.16, .2, 'rgba(20,14,8,.35)'); for (const y of [-1.04, .58]) { rr(g, -1.42, y, 2.84, .46, .16, '#1c1a14'); for (let x = -1.3; x < 1.3; x += .26) rr(g, x, y + .05, .14, .36, .03, '#57523f'); }
    rr(g, -1.36, -.74, 2.72, 1.48, .16, '#22301c'); rr(g, -1.32, -.71, 2.64, 1.36, .14, grad(g, 0, -.7, 0, .65, '#93a877', '#4f6238')); rr(g, -1.2, -.5, .42, .94, .06, '#33472a'); for (const y of [-.36, -.12, .12]) rr(g, -1.14, y, .3, .12, .03, '#1c2614'); for (const y of [-.52, .44]) circ(g, 1.22, y, .1, '#fff3b0');
    g.save(); g.rotate(aim); rr(g, .3, -.15, 1.5, .3, .06, '#1c2614'); rr(g, .34, -.1, 1.42, .14, .04, '#8fa374'); rr(g, 1.62, -.19, .24, .38, .05, '#33472a'); circ(g, 0, 0, .66, '#1c2614'); circ(g, 0, -.03, .59, '#7d9462'); circ(g, -.12, -.08, .24, '#33472a'); if (me) { circ(g, -.12, -.1, .2, '#f4f1e6'); rr(g, -.05, -.2, .1, .2, .04, '#2f6f86'); } else circ(g, -.12, -.1, .18, '#5e7a48'); g.restore();
  }
}
const floorSprite = (t, i, j) => sprite(`f:${t}:${i}:${j}`, 1, 1, g => { g.translate(-i, -j); drawFloor(g, t, i, j); });
function drawCars(g, x0, y0, x1, y1, now) {
  for (const c of S.cars) {
    if (c.k === 'spidertron' || c.x < x0 - 3 || c.x > x1 + 3 || c.y < y0 - 3 || c.y > y1 + 3) continue; const on = driverOf(c) >= 0;
    if (on && Math.abs(c.v) > 1) for (let n = 0; n < 4; n++) { const q = (now / 500 + n / 4) % 1; g.globalAlpha = (1 - q) * .3; circ(g, c.x - Math.cos(c.a) * (1.1 + q * 1.6), c.y - Math.sin(c.a) * (1.1 + q * 1.6), .15 + q * .4, '#d8ccb4'); g.globalAlpha = 1; }
    const aim = on && c.aim !== undefined && S.war && nearestFoe(c.x, c.y, carRange(c)) ? c.aim - c.a : 0; if (!MODELS.auto?.(g, c.k, c.x, c.y, c.a, aim, on, c.v, now)) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); drawAuto(g, c.k, aim, on); g.restore(); } if (c.hp < CARS[c.k].hp) bar2(g, c.x - .7, c.y - 1.7, 1.4, c.hp / CARS[c.k].hp);
  }
}
// Одна клетка дорожки; рисунок зависит от места, чтобы плитка не повторялась
function drawFloor(g, t, x, y) {
  const h = hash(x, y, 91);
  if (t === 'landfill') { rr(g, x, y, 1, 1, .1, '#8a6a44'); for (let k = 0; k < 4; k++) circ(g, x + .15 + hash(x, y, 92 + k) * .7, y + .15 + hash(x, y, 97 + k) * .7, .06 + .06 * hash(x, y, 101 + k), k % 2 ? '#a58358' : '#6e5232'); return; }
  if (t === 'brick') { g.fillStyle = '#6b5a48'; g.fillRect(x - .01, y - .01, 1.02, 1.02); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const o = j % 2 ? .25 : 0, v = hash(x * 2 + i, y * 3 + j, 93) * 22; g.fillStyle = `rgb(${168 + v},${146 + v},${120 + v})`; g.fillRect(x + (i * .5 + o) % 1 + .02, y + j / 3 + .02, (i * .5 + o) % 1 > .6 ? .23 : .46, .295); if (o && i) g.fillRect(x + .01, y + j / 3 + .02, .22, .295); } return; }
  if (t === 'hazard' || t === 'rhazard') {      // полосы идут наискосок и сходятся на стыке клеток
    g.fillStyle = t === 'hazard' ? '#d9a520' : '#c08d12'; g.fillRect(x - .01, y - .01, 1.02, 1.02); g.save(); g.beginPath(); g.rect(x - .01, y - .01, 1.02, 1.02); g.clip(); g.fillStyle = '#2e2c29'; for (const o of [-.75, -.25, .25, .75]) { g.beginPath(); g.moveTo(x + o + .25, y + 1); g.lineTo(x + o + .5, y + 1); g.lineTo(x + o + 1.5, y); g.lineTo(x + o + 1.25, y); g.fill(); } g.restore();
    g.fillStyle = `rgba(20,16,10,${.05 + h * .1})`; g.fillRect(x, y, 1, 1); if (t === 'rhazard') { g.fillStyle = 'rgba(20,18,14,.45)'; g.fillRect(x, y, 1, .035); g.fillRect(x, y, .035, 1); } return;
  }
  const c = t === 'refined' ? 118 : 146, v = c + h * 9; g.fillStyle = `rgb(${v},${v + 3},${v})`; g.fillRect(x - .01, y - .01, 1.02, 1.02);
  g.fillStyle = 'rgba(30,30,28,.35)'; if (t === 'refined') { g.fillRect(x, y, 1, .035); g.fillRect(x, y, .035, 1); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + .035, y + .035, .96, .03); circ(g, x + .5, y + .5, .05, 'rgba(30,30,28,.25)'); }
  else { if (!(mod(x, 2))) g.fillRect(x, y, .03, 1); if (!(mod(y, 2))) g.fillRect(x, y, 1, .03); if (h > .6) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + .2 + h * .2, y + .3, .3, .12); } }
}
function laserHead(g, on) { rr(g, .2, -.16, .75, .32, .08, '#2a1618'); rr(g, .24, -.11, .68, .2, .05, '#8f3a34'); circ(g, .92, 0, .15, '#2a1618'); circ(g, .92, 0, .1, on ? '#ff5a4a' : '#6b4a48'); rr(g, -.52, -.44, .95, .88, .3, '#2a1618'); rr(g, -.47, -.41, .85, .76, .26, grad(g, 0, -.4, 0, .4, '#e6d8d4', '#9a7f7b')); circ(g, -.08, -.03, .2, '#2a1618'); circ(g, -.08, -.03, .13, on ? '#ff5a4a' : '#6b4a48'); }
function entSprite(type, d, extra = 0) {
  const [W, H] = dims(type, d), look = LOOK[type];
  if (look) return sprite(`e:${type}:${d}:${extra}`, W, H, g => look.still(g, LOOK.map(type, d), extra), Math.max(W, H) > 5 ? 1.25 : Math.max(W, H) > 1 ? 1.5 : 2);
  return sprite(`e:${type}:${d}:${extra}`, W, H, g => {
    const kind = KD(type), tc = TIER[tierOf(type)];
    if (kind === 'chest' && !isCar(type)) { const c = {chest: ['#c98f4e', '#94602b', '#5a3615', '#6b4319'], iron_chest: ['#d3dcdf', '#8b9ba2', '#434f55', '#62717a'], steel_chest: ['#a9b8d6', '#5e6f92', '#2a3349', '#3c4a68'], provider: ['#ff8f7a', '#b8321e', '#521008', '#7d1f12'], storage: ['#ffe08a', '#c9921c', '#5a3c06', '#8a6410'], requester: ['#8fc4f0', '#2f6fb0', '#0f2c50', '#1c4a7d'], active: ['#d9a4f0', '#8a3fb0', '#38104d', '#5f2280'], buffer: ['#a5e39a', '#3f9a45', '#12401a', '#22692b']}[type]; body(g, .08, .1, .84, .82, .07, c[0], c[1], c[2]); g.strokeStyle = c[3]; g.lineWidth = .04; for (const y of [.33, .55]) { g.beginPath(); g.moveTo(.13, y); g.lineTo(.87, y); g.stroke(); } rr(g, .42, .4, .16, .2, .03, '#e6dcc4'); }
    if (kind === 'furnace') {
      if (type === 'electric_furnace') { body(g, .1, .1, 2.8, 2.8, .25, '#e6e0d2', '#9a9384', '#3b3730'); bolts(g, .34, .34, 2.32, 2.24); rr(g, .55, .5, 1.9, 1.75, .3, '#3b3730'); rr(g, .65, .58, 1.7, 1.55, .25, '#1b1613'); for (const x of [.35, 2.35]) rr(g, x, 2.42, .3, .14, .05, '#4fb0c8'); return; }
      if (type === 'furnace') body(g, .1, .08, 1.8, 1.82, .5, '#cbbd9f', '#8d7d61', '#51442f'); else body(g, .1, .08, 1.8, 1.82, .22, '#b3bfd2', '#5f6d86', '#2a3349');
      g.strokeStyle = '#6d5f4699'; g.lineWidth = .045;
      for (const [x, y, w] of [[.35, .45, .5], [1.05, .42, .55], [.25, .8, .35], [1.4, .8, .35]]) { rr(g, x, y - .16, w, .28, .08); g.stroke(); }
      circ(g, 1, .5, .27, '#4a3e2c'); circ(g, 1, .48, .19, '#1f1912');
      g.beginPath(); g.moveTo(.5, 1.62); g.lineTo(.5, 1.3); g.arc(1, 1.3, .5, Math.PI, 0); g.lineTo(1.5, 1.62); g.closePath(); g.fillStyle = '#3b3122'; g.fill();
      g.beginPath(); g.moveTo(.6, 1.58); g.lineTo(.6, 1.32); g.arc(1, 1.32, .4, Math.PI, 0); g.lineTo(1.4, 1.58); g.closePath(); g.fillStyle = '#17110b'; g.fill();
    }
    if (kind === 'assembler') {
      if (type === 'assembler') body(g, .1, .1, 2.8, 2.8, .22, '#8fa39a', '#566b63', '#2a3733'); else if (type === 'assembler2') body(g, .1, .1, 2.8, 2.8, .22, '#7fa6d8', '#3f659b', '#182c4a'); else body(g, .1, .1, 2.8, 2.8, .22, '#e6d271', '#a08626', '#453808'); bolts(g, .33, .33, 2.34, 2.24);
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
      if (extra) turned(g, type, d, g => { for (const [x, y, q] of BUILD.drill.ports) { g.save(); g.translate(x + .5, y + .5); g.rotate(q * Math.PI / 2); rr(g, -.28, -.52, .56, .7, .05, '#33261b'); rr(g, -.21, -.52, .42, .7, .04, '#8fbf3a'); g.restore(); } });
      body(g, .08, .08, 2.84, 2.84, .28, '#6fa3a8', '#3a6a72', '#17343a'); bolts(g, .32, .32, 2.36, 2.26);
      circ(g, 1.5, 1.5, 1.08, '#17343a'); circ(g, 1.5, 1.5, .98, '#0f2125');
      turned(g, type, d, g => { rr(g, 1.12, -.12, .76, .5, .08, '#17343a'); rr(g, 1.2, -.08, .6, .4, .05, '#6d6f68'); arrow(g, 1.5, .14, .16, '#ffd34d'); });
    }
    if (/inserter/.test(type)) {      // основание стоит прямо, поворачиваются только цветные полосы и стрелка
      const c = ARM[type]; body(g, .13, .14, .74, .72, .1, '#a5aea9', '#5f6965', '#262b28'); for (const x of [.2, .8]) for (const y of [.21, .75]) circ(g, x, y, .035, '#262b28');
      turned(g, type, d, g => { rr(g, .28, .17, .44, .1, .03, c[0]); rr(g, .28, .72, .44, .07, .03, c[1]); arrow(g, .5, .07, .09, '#fff'); });
    }
    if (type === 'pipe') {
      const m = extra, seg = (w, c, o) => { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) if (m >> i & 1) { g.beginPath(); g.moveTo(.5 + o, .5 + o); g.lineTo(.5 + DX[i] * .5 + (DX[i] ? 0 : o), .5 + DY[i] * .5 + (DY[i] ? 0 : o)); g.stroke(); } };
      seg(.56, '#33261b', 0); circ(g, .5, .5, .33, '#33261b'); seg(.42, '#9a7f66', 0); circ(g, .5, .5, .26, '#9a7f66'); seg(.1, '#dcc3a6', -.09); circ(g, .46, .46, .1, '#dcc3a6');
      for (let i = 0; i < 4; i++) if (m >> i & 1) { const h = DX[i]; rr(g, .5 + DX[i] * .43 - (h ? .06 : .32), .5 + DY[i] * .43 - (h ? .32 : .06), h ? .12 : .64, h ? .64 : .12, .03, '#5d4836'); }
    }
    if (BUILD[type].ports && /pumpjack|refinery|chem|tank/.test(type)) turned(g, type, d, g => { for (const [x, y, q] of BUILD[type].ports) { g.save(); g.translate(x + .5, y + .5); g.rotate(q * Math.PI / 2); rr(g, -.28, -.52, .56, .7, .05, '#33261b'); rr(g, -.21, -.52, .42, .7, .04, '#9a7f66'); rr(g, -.32, -.5, .64, .12, .03, '#5d4836'); g.restore(); } });
    if (type === 'heat_pipe') {
      const seg = (w, c) => { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) if (extra >> i & 1) { g.beginPath(); g.moveTo(.5, .5); g.lineTo(.5 + DX[i] * .5, .5 + DY[i] * .5); g.stroke(); } };
      seg(.62, '#3a1c0c'); rr(g, .16, .16, .68, .68, .14, '#3a1c0c'); seg(.5, '#c9703a'); rr(g, .22, .21, .56, .56, .1, '#c9703a'); seg(.2, '#5a2c12'); circ(g, .5, .5, .17, '#5a2c12');
    }
    if (type === 'beacon') { body(g, .2, .3, 2.6, 2.5, .5, '#8d97a6', '#4d5666', '#1f2530'); bolts(g, .5, .6, 2, 1.86); circ(g, 1.5, 1.5, .92, '#1f2530'); circ(g, 1.5, 1.5, .82, '#303a4a'); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; g.strokeStyle = '#1f2530'; g.lineWidth = .24; g.beginPath(); g.moveTo(1.5 + Math.cos(a) * .8, 1.5 + Math.sin(a) * .8); g.lineTo(1.5 + Math.cos(a) * .3, 1.2 + Math.sin(a) * .3); g.stroke(); g.strokeStyle = '#c9d3e6'; g.lineWidth = .12; g.stroke(); } }
    if (type === 'radar') { body(g, .2, .4, 2.6, 2.4, .25, '#a9b79d', '#66745b', '#2c3428'); bolts(g, .46, .66, 2.08, 1.84); circ(g, 1.5, 1.6, .75, '#2c3428'); circ(g, 1.5, 1.57, .64, '#53604a'); rr(g, .45, 2.4, .5, .16, .04, '#f0562e'); }
    if (type === 'centrifuge') { body(g, .12, .14, 2.76, 2.72, .3, '#cfd3c2', '#878d78', '#363a2c'); bolts(g, .38, .4, 2.24, 2.1); for (const [x, y] of [[.95, 1.05], [2.05, 1.05], [1.5, 2]]) { circ(g, x, y, .6, '#363a2c'); circ(g, x, y, .52, '#1a2414'); } g.fillStyle = '#e8ba22'; rr(g, .4, 2.5, .5, .16, .03, '#e8ba22'); }
    if (type === 'reactor') {
      body(g, .1, .1, 4.8, 4.8, .45, '#c3c8c2', '#7f867f', '#2f342f'); bolts(g, .42, .42, 4.16, 4.06);
      for (let q = 0; q < 4; q++) { g.save(); g.translate(2.5, 2.5); g.rotate(q * Math.PI / 2); rr(g, -1.7, -2.5, .7, .45, .05, '#3a1c0c'); rr(g, 1, -2.5, .7, .45, .05, '#3a1c0c'); rr(g, -1.6, -2.5, .5, .4, .04, '#c9703a'); rr(g, 1.1, -2.5, .5, .4, .04, '#c9703a'); g.restore(); }
      circ(g, 2.5, 2.45, 1.75, '#2f342f'); circ(g, 2.5, 2.45, 1.62, '#99a199'); circ(g, 2.5, 2.45, 1.4, '#2f342f'); circ(g, 2.5, 2.45, 1.28, '#11160f');
      for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + .2; circ(g, 2.5 + Math.cos(a) * 1.51, 2.45 + Math.sin(a) * 1.51, .07, '#e8ba22'); } for (const x of [.55, 3.65]) { rr(g, x, 4.35, .8, .18, .04, '#e8ba22'); rr(g, x + .2, 4.35, .2, .18, 0, '#1c1410'); rr(g, x + .55, 4.35, .2, .18, 0, '#1c1410'); }
    }
    if (type === 'tank') { body(g, .22, .22, 2.56, 2.56, 1.2, '#c3ccd0', '#6d7f88', '#2b373d'); circ(g, 1.5, 1.42, .95, '#2b373d'); circ(g, 1.5, 1.42, .87, '#93a4ac'); }
    if (type === 'pumpjack') { body(g, .2, .3, 2.6, 2.5, .2, '#8d7d6c', '#5a4d40', '#2a221a'); bolts(g, .42, .52, 2.16, 1.96); circ(g, 1.5, 1.5, .62, '#2a221a'); circ(g, 1.5, 1.5, .5, '#120d12'); }
    if (type === 'chem') { body(g, .14, .2, 2.72, 2.66, .3, '#d9d6c6', '#8f9384', '#3b4038'); bolts(g, .38, .44, 2.24, 2.08); for (const [x, y, r] of [[.98, 1.15, .52], [2.05, 1.2, .5], [1.5, 2.02, .48]]) { circ(g, x, y, r + .07, '#3b4038'); circ(g, x, y, r, '#23302f'); } }
    if (type === 'refinery') {
      body(g, .15, .25, 4.7, 4.6, .3, '#a9a493', '#6b6757', '#2f2c22'); bolts(g, .42, .52, 4.16, 4.02);
      g.strokeStyle = '#4a4538'; g.lineWidth = .26; g.beginPath(); g.moveTo(1.2, 3.6); g.lineTo(3.8, 3.6); g.moveTo(1.2, 1.6); g.lineTo(3.8, 1.6); g.stroke(); g.strokeStyle = '#c9bfa9'; g.lineWidth = .13; g.stroke();
      for (const [x, y, r, h, a, b] of [[1.25, 3.5, .62, 2.1, '#e8e0d0', '#9b907a'], [2.55, 3.7, .55, 2.6, '#d8765a', '#8e3520'], [3.8, 3.5, .62, 1.9, '#e8e0d0', '#9b907a']]) { rr(g, x - r + .12, y - h + .2, r * 2, h, r * .7, 'rgba(20,14,8,.35)'); rr(g, x - r, y - h, r * 2, h + .1, r * .7, '#2f2c22'); rr(g, x - r + .06, y - h + .05, r * 2 - .12, h - .05, r * .65, grad(g, x - r, 0, x + r, 0, a, b)); for (let q = .6; q < h - .3; q += .5) rr(g, x - r + .06, y - h + q, r * 2 - .12, .07, 0, '#2f2c2266'); circ(g, x, y - h + .32, .17, '#2f2c22'); }
    }
    if (type === 'silo') {
      body(g, .15, .15, 8.7, 8.7, .6, '#b9bcb2', '#7c8178', '#343832'); bolts(g, .6, .6, 7.8, 7.7); g.fillStyle = '#e8ba22'; g.save(); rr(g, .75, .75, 7.5, 7.4, .4); g.clip(); g.lineWidth = .3; g.strokeStyle = '#e8ba22'; rr(g, .75, .75, 7.5, 7.4, .4); g.stroke(); g.restore();
      circ(g, 4.5, 4.45, 3.3, '#343832'); circ(g, 4.5, 4.45, 3.1, '#5c615a'); circ(g, 4.5, 4.45, 2.6, '#1a1c19'); circ(g, 4.5, 4.6, 2.35, '#0c0d0c'); for (let q = 0; q < 12; q++) { const a = q / 12 * TAU; circ(g, 4.5 + Math.cos(a) * 2.85, 4.45 + Math.sin(a) * 2.85, .1, '#c9ccc4'); }
      for (const [x, y] of [[1.1, 1.1], [6.9, 1.1], [1.1, 6.8], [6.9, 6.8]]) { rr(g, x, y, 1, 1, .15, '#343832'); rr(g, x + .1, y + .08, .8, .75, .1, '#8b9086'); }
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
    if (type === 'solar') {
      body(g, .08, .16, 2.84, 2.76, .1, '#b9c2c4', '#7a8689', '#2b3437'); rr(g, .2, .27, 2.6, 2.36, .05, '#101c33');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = .25 + i * .635, y = .31 + j * .575; rr(g, x, y, .595, .535, .03, grad(g, x, y, x + .6, y + .53, '#3f6fb8', '#1d3a72')); g.strokeStyle = '#8fb4e855'; g.lineWidth = .02; g.beginPath(); g.moveTo(x, y + .18); g.lineTo(x + .595, y + .18); g.moveTo(x, y + .36); g.lineTo(x + .595, y + .36); g.stroke(); }
      g.save(); rr(g, .2, .27, 2.6, 2.36, .05); g.clip(); g.fillStyle = 'rgba(220,238,255,.16)'; g.beginPath(); g.moveTo(.9, .2); g.lineTo(1.5, .2); g.lineTo(.5, 2.7); g.lineTo(-.1, 2.7); g.moveTo(1.75, .2); g.lineTo(1.95, .2); g.lineTo(.95, 2.7); g.lineTo(.75, 2.7); g.fill(); g.restore();
    }
    if (type === 'roboport') {
      body(g, .1, .1, 3.8, 3.8, .3, '#b9b4a4', '#6f6b5e', '#2b2822'); bolts(g, .4, .4, 3.2, 3.1); rr(g, .6, .55, 2.8, 2.75, .5, '#2b2822'); rr(g, .7, .63, 2.6, 2.55, .45, '#45423a');
      circ(g, 2, 1.95, 1.05, '#1a1815'); circ(g, 2, 1.95, .95, '#33312b'); g.lineWidth = .1; g.strokeStyle = '#f3a33c'; circ(g, 2, 1.95, .8); g.stroke(); rr(g, 1.95, 1.2, .1, 1.5, 0, '#14120f'); for (const q of [0, 1, 2, 3]) { const a = q * Math.PI / 2 + Math.PI / 4; circ(g, 2 + Math.cos(a) * 1.42, 1.95 + Math.sin(a) * 1.42, .2, '#1c2620'); circ(g, 2 + Math.cos(a) * 1.42, 1.95 + Math.sin(a) * 1.42, .12, '#4fd0b8'); }
      rr(g, .3, -.3, .1, 1, .03, '#2a3349'); circ(g, .35, -.3, .11, '#f0562e'); for (const x of [1.1, 2.3]) rr(g, x, 3.42, .6, .22, .05, '#c4622a');
    }
    if (type === 'accumulator') { body(g, .12, .3, 1.76, 1.6, .16, '#c9b98d', '#8a7a52', '#3a301b'); for (const x of [.55, 1.45]) { rr(g, x - .27, .02, .54, 1.3, .12, '#3a301b'); rr(g, x - .22, .06, .44, 1.2, .1, grad(g, x - .22, 0, x + .22, 0, '#e9e4d2', '#9a937d')); rr(g, x - .22, .32, .44, .13, 0, '#c4622a'); rr(g, x - .12, -.1, .24, .18, .04, '#5d6b70'); } rr(g, .4, 1.45, 1.2, .24, .05, '#1c2620'); }
    if (type === 'lamp') { circ(g, .56, .62, .34, 'rgba(20,14,8,.3)'); circ(g, .5, .52, .36, '#2b3437'); circ(g, .5, .5, .3, '#8b989c'); circ(g, .5, .48, .22, '#e8ecdf'); circ(g, .44, .42, .07, '#fff'); }
    if (type === 'rail') drawTrack(g, extra);
    if (type === 'station') { body(g, .1, .5, 1.8, 1.4, .12, '#a9a493', '#6b6757', '#2f2c22'); bolts(g, .3, .72, 1.4, .92); rr(g, .93, -.2, .14, 1.4, .04, '#2a3349'); rr(g, .35, -.45, 1.3, .72, .1, '#14201d'); rr(g, .4, -.41, 1.2, .6, .08, '#d8351c'); }
    if (isAuto(type)) { g.save(); g.translate(W / 2, H / 2); if (type === 'spidertron') g.scale(.95, .95); drawAuto(g, type, 0); g.restore(); }
    if (isCar(type)) { g.save(); g.scale(.66, .66); g.drawImage(carSprite(type), -.48, 0, 4, 3); if (type === 'arty_wagon') LOOK.gunOf(g, {}, 1.5, MODELS.gun?.() ? .9 : 1.4, -.2); g.restore(); }
    if (type === 'laser') { body(g, .1, .16, 1.8, 1.74, .4, '#b3a09c', '#6d5a57', '#2a1618'); bolts(g, .34, .4, 1.32, 1.2); circ(g, 1, 1, .62, '#2a1618'); }
    if (type === 'turret') { body(g, .1, .16, 1.8, 1.74, .3, '#9aa88f', '#5f6c57', '#2c3428'); bolts(g, .32, .38, 1.36, 1.24); circ(g, 1, 1, .62, '#2c3428'); }
    if (isFloor(type)) { drawFloor(g, type, 0, 0); return; }
    if (type === 'gate') {      // extra: 1 — открыты, 2 — стена идёт сверху вниз
      if (extra & 2) { g.translate(1, 0); g.rotate(Math.PI / 2); }
      if (!(extra & 1)) { rr(g, .1, .3, .8, .52, .04, '#2a2620'); rr(g, .13, .3, .74, .42, .03, grad(g, 0, .3, 0, .7, '#c9d0cc', '#7d8783')); g.save(); g.beginPath(); g.rect(.13, .42, .74, .16); g.clip(); g.fillStyle = '#e8ba22'; g.fillRect(.13, .42, .74, .16); g.fillStyle = '#1c1410'; for (let x = 0; x < 1.1; x += .24) { g.beginPath(); g.moveTo(x, .6); g.lineTo(x + .12, .6); g.lineTo(x + .24, .4); g.lineTo(x + .12, .4); g.fill(); } g.restore(); rr(g, .48, .3, .04, .42, 0, '#2a2620'); }
      for (const x of [-.02, .82]) { rr(g, x, .12, .2, .78, .05, '#2a2620'); rr(g, x + .02, .12, .16, .68, .04, grad(g, 0, .1, 0, .8, '#a9b2ad', '#59625e')); circ(g, x + .1, .22, .05, extra & 1 ? '#6fe07a' : '#f0562e'); }
      return;
    }
    if (type === 'mover') turned(g, type, d, g => {
      for (const y of [-.02, 1.6]) { rr(g, .22, y, .56, .42, .05, '#33261b'); rr(g, .29, y, .42, .42, .04, '#9a7f66'); }
      body(g, .1, .3, .8, 1.4, .14, '#a9b2ad', '#59625e', '#262b28'); circ(g, .5, 1.05, .32, '#262b28'); circ(g, .5, 1.05, .26, '#3b4a52'); arrow(g, .5, .55, .16, '#ffd34d');
    });
    if (/signal/.test(type)) { rr(g, .3, .62, .4, .3, .05, '#262b28'); rr(g, .34, .62, .32, .22, .04, '#8b9590'); rr(g, .45, .1, .1, .6, .02, '#262b28'); rr(g, .24, -.32, .52, .62, .1, '#14181a'); if (type === 'chain_signal') { rr(g, .24, -.32, .52, .62, .1); g.strokeStyle = '#58b8ff'; g.lineWidth = .05; g.stroke(); } }
    if (type === 'substation') {
      body(g, .12, .5, 1.76, 1.4, .12, '#b9c0bb', '#6c7671', '#262d2a'); bolts(g, .28, .66, 1.44, 1.06); for (const x of [.5, 1, 1.5]) { rr(g, x - .13, .02, .26, 1.1, .06, '#262d2a'); for (let q = 0; q < 5; q++) rr(g, x - .17, .1 + q * .18, .34, .1, .04, q % 2 ? '#b8552c' : '#e0885a'); circ(g, x, -.02, .1, '#d5ece8'); }
      rr(g, .35, 1.36, 1.3, .32, .05, '#262d2a'); rr(g, .4, 1.4, .5, .24, .03, '#43564f'); for (const [x, c] of [[1.1, '#6fe07a'], [1.3, '#ffd34d'], [1.5, '#f0562e']]) circ(g, x, 1.52, .07, c);
    }
    if (type === 'wall') {
      const m = extra, on = q => m >> q & 1; rr(g, .12, .2, .9, .82, .1, 'rgba(20,14,8,.3)');
      for (let q = 0; q < 4; q++) if (on(q)) { const v = !(q & 1); g.fillStyle = '#5b4d36'; g.fillRect(v ? .16 : q === 1 ? .5 : 0, v ? (q ? .5 : 0) : .14, v ? .68 : .5, v ? .5 : .76); g.fillStyle = '#b9a582'; g.fillRect(v ? .2 : q === 1 ? .5 : 0, v ? (q ? .5 : 0) : .1, v ? .6 : .5, v ? .5 : .58); }
      rr(g, .06, .06, .88, .88, .1, '#5b4d36'); rr(g, .09, .02, .82, .74, .09, grad(g, 0, 0, 0, .8, '#d9c8a4', '#a08c68')); g.strokeStyle = '#8573557a'; g.lineWidth = .04; g.beginPath(); g.moveTo(.12, .38); g.lineTo(.88, .38); g.moveTo(.5, .06); g.lineTo(.5, .38); g.moveTo(.32, .38); g.lineTo(.32, .72); g.moveTo(.7, .38); g.lineTo(.7, .72); g.stroke();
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
    if (type === 'exchanger') turned(g, type, d, g => {
      rr(g, -.02, 1.22, 3.04, .56, .06, '#33261b'); rr(g, -.02, 1.3, 3.04, .4, .05, '#9a7f66'); rr(g, 1.22, -.02, .56, .5, .06, '#33261b'); rr(g, 1.3, -.02, .4, .5, .05, '#e8e0d0'); rr(g, 1.18, 1.6, .64, .42, .05, '#3a1c0c'); rr(g, 1.27, 1.6, .46, .42, .04, '#c9703a');
      body(g, .3, .22, 2.4, 1.6, .2, '#d8b48a', '#8a6238', '#3a2612'); for (const x of [.55, .85, 1.95, 2.25]) { rr(g, x, .42, .16, 1.05, .06, '#3a2612'); rr(g, x + .03, .44, .08, 1, .04, '#f0c89a'); } rr(g, 1.15, .6, .7, .72, .12, '#3a1c0c');
    });
    if (type === 'turbine') turned(g, type, d, g => {
      for (const y of [-.02, 4.52]) { rr(g, 1.22, y, .56, .5, .06, '#33261b'); rr(g, 1.3, y, .4, .5, .05, '#e8e0d0'); }
      body(g, .22, .3, 2.56, 4.4, .3, '#8fa9b8', '#4c6675', '#1c2c36'); bolts(g, .48, .58, 2.04, 3.8); rr(g, .6, .55, 1.8, 3.8, .7, '#1c2c36'); rr(g, .7, .62, 1.6, 3.62, .62, grad(g, .7, 0, 2.3, 0, '#e4edf2', '#7f97a5')); for (const y of [1.15, 3.55]) rr(g, .62, y, 1.76, .16, 0, '#e8ba22'); circ(g, 1.5, 2.45, .82, '#1c2c36');
    });
    if (type === 'pole') {
      g.strokeStyle = 'rgba(20,14,8,.3)'; g.lineWidth = .12; g.beginPath(); g.moveTo(.5, .85); g.lineTo(1.05, .62); g.stroke();
      rr(g, .42, -.38, .17, 1.28, .05, '#5b3517'); rr(g, .43, -.38, .09, 1.26, .04, '#b47a42'); rr(g, .12, -.27, .77, .12, .03, '#8d5a2a');
      for (const x of [.16, .84]) circ(g, x, -.3, .07, '#d5ece8');
    }
  });
}
const ARM = {inserter: ['#f2c33c', '#b9851a', '#5b3f08', '#ffd65a'], burner_inserter: ['#a89a8a', '#6c5f52', '#352d25', '#c2b3a1'], long_inserter: ['#ee6a4d', '#a3301a', '#4d1206', '#ff8f75'], fast_inserter: ['#6fb1ee', '#2f6db0', '#0f2f55', '#9dcdf9'], bulk_inserter: ['#8ee07a', '#3f9a35', '#123f12', '#c0f5ae']};
function drawArm(g, e) {
  const L = BUILD[e.type].reach && !e.short ? 1 : 0, big = e.type === 'bulk_inserter', w = big ? 1.22 : 1;
  const back = e.d * Math.PI / 2 + Math.PI / 2, t = e.a * e.a * (3 - 2 * e.a), a = back + t * Math.PI, r = .5 + (.2 + L) * Math.abs(Math.cos(t * Math.PI));
  const cx = e.x + .5, cy = e.y + .44, ux = Math.cos(a), uy = Math.sin(a), hx = cx + ux * r, hy = cy + uy * r, c = ARM[e.type];
  // Два звена одной длины: локоть всегда заметно согнут, вверх или вбок, чтобы рука не сливалась в прямую палку
  const len = .47 + L * .5, off = Math.sqrt(Math.max(.02, len * len - r * r / 4)), s = e.d ? -1 : 1, ex = cx + ux * r / 2 - (e.d & 1 ? 0 : uy * s * off), ey = cy + uy * r / 2 + (e.d & 1 ? -off : ux * s * off) - .06;
  g.save(); g.globalAlpha *= .28; limb(g, cx + .12, cy + .2, ex + .2, ey + .34, .14 * w, .12 * w, '#140e08'); limb(g, ex + .2, ey + .34, hx + .12, hy + .2, .1 * w, .16 * w, '#140e08'); g.restore();
  // Поворотная башня
  circ(g, cx, cy + .05, .35, '#1c1a17'); circ(g, cx, cy + .03, .31, c[2]); circ(g, cx, cy - .01, .3, c[1]); circ(g, cx - .03, cy - .05, .23, c[0]);
  // Плечо: толстая цветная балка с прорезью
  limb(g, cx, cy - .04, ex, ey, .2 * w, .165 * w, '#1c1a17'); limb(g, cx, cy - .04, ex, ey, .155 * w, .12 * w, c[1]); limb(g, cx - .02, cy - .075, ex - .02, ey - .035, .1 * w, .075 * w, c[0]);
  const mx = (cx * .55 + ex * .45), my = (cy * .55 + ey * .45) - .05, nx = (ex - cx) * .13, ny = (ey - cy) * .13; limb(g, mx - nx, my - ny, mx + nx, my + ny, .05, .045, c[2]);
  // Захват: запястье и две толстые клешни, предмет зажат между ними
  g.save(); g.translate(hx, hy - .04); g.rotate(a); const gap = (e.hold ? .19 : .13) * w;
  for (const q of [-1, 1]) for (const [d, col] of [[.045, '#1c1a17'], [0, q < 0 ? '#87938e' : '#66716c']]) { g.beginPath(); g.moveTo(-.08 - d, q * (.02 - d)); g.lineTo(-.02 - d, q * (gap + .1 + d)); g.lineTo(.2 + d * .6, q * (gap + .1 + d)); g.lineTo(.36 + d * 1.6, q * (gap - .06)); g.lineTo(.3, q * (gap - .1 - d)); g.lineTo(.17 - d * .4, q * (gap - d)); g.lineTo(.08, q * (gap - .02 - d)); g.closePath(); g.fillStyle = col; g.fill(); }
  g.restore();
  if (e.hold) { const n = Math.min(3, Math.ceil((e.many || 1) / 3)); for (let k = 0; k < n; k++) g.drawImage(itemIcon(e.hold), hx - .25 + ux * .2 + k * .05, hy - .29 + uy * .2 - k * .08, .5, .5); }
  // Предплечье: светлая сталь, на концах шарниры
  limb(g, ex, ey, hx, hy - .04, .135 * w, .115 * w, '#1c1a17'); limb(g, ex, ey, hx, hy - .04, .09 * w, .072 * w, '#98a49e'); limb(g, ex - .015, ey - .025, hx - .015, hy - .065, .04, .03, '#eef3f0');
  circ(g, hx, hy - .04, .15 * w, '#1c1a17'); circ(g, hx, hy - .04, .105 * w, c[0]); circ(g, ex, ey, .19 * w, '#1c1a17'); circ(g, ex, ey - .01, .145 * w, c[1]); circ(g, ex - .01, ey - .03, .1 * w, c[3]); circ(g, ex, ey - .01, .045, '#1c1a17');
}
// Звено: полоса, которая сужается от начала к концу
function limb(g, x, y, p, q, w, v, col) { const l = Math.hypot(p - x, q - y) || 1, a = (q - y) / l, b = -(p - x) / l; g.fillStyle = col; g.beginPath(); g.moveTo(x + a * w, y + b * w); g.lineTo(p + a * v, q + b * v); g.lineTo(p - a * v, q - b * v); g.lineTo(x - a * w, y - b * w); g.closePath(); g.fill(); circ(g, x, y, w, col); circ(g, p, q, v, col); }
// Подвижные части
function drawMoving(g, e, now) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2; if (e.on) e.spin = (e.spin || 0) + .09;
  const s = e.spin || 0, look = LOOK[e.type];
  if (look) return LOOK.move(g, e, now);
  if (e.type === 'burner_drill' || e.type === 'drill') {
    const r = e.type === 'drill' ? .86 : .52;
    gearPath(g, cx, cy, r, 6, s); g.fillStyle = e.type === 'drill' ? '#9fc4c6' : '#a59787'; g.fill();
    circ(g, cx, cy, r * .5, '#00000070'); circ(g, cx, cy, r * .3, '#e8e0d0');
    if (e.on) { g.globalAlpha = .5; for (let k = 0; k < 3; k++) { const q = (now / 900 + k / 3) % 1; g.globalAlpha = (1 - q) * .35; circ(g, e.type === 'drill' ? cx + .9 : e.x + 1.6 + q * .3, e.y + (e.type === 'drill' ? 2.4 : 1.5) - q * 1.1, .1 + q * .22, '#efe7da'); } g.globalAlpha = 1; }
  } else if (e.type === 'accumulator') { const q = e.charge / 5000; if (q > .01) rr(g, e.x + .44, e.y + 1.49, 1.12 * q, .16, .03, e.flow < -.01 ? '#f3a33c' : '#7fd67f'); }
  else if (e.type === 'station') { g.fillStyle = '#fff'; g.font = "700 .58px 'Exo 2',sans-serif"; g.textAlign = 'center'; g.fillText(e.no || '', cx, e.y + .1); }
  else if (/signal/.test(e.type)) { const c = ['#5a5f5c', '#5cf07a', '#ff4a35'][e.lit || 0]; circ(g, cx, e.y - .01, .19, c); circ(g, cx - .05, e.y - .06, .06, '#fff9'); if (e.r) { g.save(); g.translate(cx + DX[(e.d + 3) % 4] * .55, e.y + .6 + DY[(e.d + 3) % 4] * .5); g.rotate(e.d * Math.PI / 2); arrow(g, 0, 0, .13, c); g.restore(); } }
  else if (e.type === 'mover') { const a = moverEnd(e, 0), f = a && a.liq; if (f) { const t = e.d & 1 ? [e.d === 1 ? .95 : 1.05, .5] : [.5, e.d ? .95 : 1.05]; circ(g, e.x + t[0], e.y + t[1], .2, FLUIDS[f].c); if (e.on) for (let q = 0; q < 3; q++) { const w = s * .7 + q * 2.09; g.strokeStyle = '#fffb'; g.lineWidth = .05; g.beginPath(); g.moveTo(e.x + t[0], e.y + t[1]); g.lineTo(e.x + t[0] + Math.cos(w) * .19, e.y + t[1] + Math.sin(w) * .19); g.stroke(); } } }
  else if (e.type === 'lamp') { if (e.on) circ(g, cx, cy - .02, .24, '#fff2b0'); }
  else if (e.type === 'electric_furnace') { if (e.on) { g.globalAlpha = .75 + .25 * Math.sin(now / 160); rr(g, e.x + .75, e.y + .68, 1.5, 1.35, .2, grad(g, 0, e.y + .6, 0, e.y + 2, '#ff6a21', '#ffd36a')); g.globalAlpha = 1; } }
  else if (/^pipe/.test(e.type) || e.type === 'tank') {
    const n = e.nodes && e.nodes.p.net, f = n && (n.water ? 'water' : n.pool > 0 ? 'steam' : n.vol > .01 ? n.liq : null); if (e.type === 'tank') { circ(g, cx, cy - .08, .62, '#2b373d'); circ(g, cx, cy - .08, .55, '#e3eaea'); if (f) { const q = n.water ? 1 : Math.min(1, n.vol / n.lcap); g.save(); circ(g, cx, cy - .08, .55); g.clip(); g.fillStyle = FLUIDS[f].c; g.fillRect(cx - .6, cy + .47 - 1.1 * q, 1.2, 1.1 * q + .02); g.restore(); } } else if (f && e.type === 'pipe') { circ(g, cx, cy, .17, '#f4e6d2'); circ(g, cx, cy, .12, n.mix && now % 600 < 300 ? '#ff3a20' : FLUIDS[f].c); }
  } else if (e.type === 'pumpjack') {
    const a = Math.sin(s * .55) * .22; g.save(); g.translate(cx, cy - .1); g.strokeStyle = '#2a221a'; g.lineWidth = .2; g.beginPath(); g.moveTo(-.45, .9); g.lineTo(-.1, -.1); g.lineTo(.3, .9); g.stroke(); g.rotate(a); rr(g, -1.15, -.2, 2.2, .32, .06, '#4d1206'); rr(g, -1.12, -.19, 2.14, .22, .05, '#f0562e'); rr(g, .75, -.34, .42, .72, .14, '#4d1206'); rr(g, .79, -.31, .34, .62, .12, '#f0562e'); circ(g, -.95, 0, .3, '#2a221a'); circ(g, -.95, 0, .22, '#c9bfa9'); circ(g, -.05, -.05, .12, '#ffd34d'); g.restore();
  } else if (isHeat(e) && e.hn) {
    const T = e.hn.T, q = Math.max(0, Math.min(1, (T - 120) / 700)), glow = `rgba(255,${Math.round(70 + 150 * q)},${Math.round(30 + 70 * q)},${.25 + .7 * q})`;
    if (e.type === 'heat_pipe') { if (q) { circ(g, cx, cy, .17, glow); g.strokeStyle = glow; g.lineWidth = .16; for (let i = 0; i < 4; i++) if (e.mask >> i & 1) { g.beginPath(); g.moveTo(cx + DX[i] * .16, cy + DY[i] * .16); g.lineTo(cx + DX[i] * .5, cy + DY[i] * .5); g.stroke(); } } }
    else if (e.type === 'reactor') { const y = cy - .05; if (q) circ(g, cx, y, 1.28, `rgba(255,120,40,${q * .45})`); for (const [a, b] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]]) { circ(g, cx + a, y + b, .3, '#2f342f'); circ(g, cx + a, y + b, .23, e.on ? '#7dff3a' : '#3f4a38'); } if (e.on) { g.globalAlpha = .25 + .12 * Math.sin(now / 300); circ(g, cx, y, 1.28, '#9dff5a'); g.globalAlpha = 1; } }
    else { const [a, b] = rot('exchanger', 1, 0, e.d); if (q) circ(g, (e.x + a + .5 + cx) / 2, (e.y + b + .5 + cy) / 2, .24, glow); }
  } else if (e.type === 'beacon') {
    const m = e.mods || [], c = !m.length ? '#7d8a86' : m[0][0] === 's' ? '#6fc0ff' : '#8fe06a'; circ(g, cx, cy - .3, .36, '#1f2530'); circ(g, cx, cy - .3, .28, e.on && m.length ? c : '#59636b'); if (e.on && m.length) for (let k = 0; k < 2; k++) { const q = (now / 1600 + k / 2) % 1; g.globalAlpha = (1 - q) * .7; g.strokeStyle = c; g.lineWidth = .08; circ(g, cx, cy - .3, .3 + q * 1.1); g.stroke(); } g.globalAlpha = 1;
  } else if (e.type === 'radar') {
    g.save(); g.translate(cx, cy - .1); g.rotate(s * .35); g.beginPath(); g.moveTo(-1.15, -.32); g.quadraticCurveTo(0, .42, 1.15, -.32); g.lineTo(1.02, .1); g.quadraticCurveTo(0, .78, -1.02, .1); g.closePath(); g.fillStyle = '#2c3428'; g.fill(); g.beginPath(); g.moveTo(-1.08, -.24); g.quadraticCurveTo(0, .48, 1.08, -.24); g.lineTo(.98, .02); g.quadraticCurveTo(0, .68, -.98, .02); g.closePath(); g.fillStyle = '#e6ecd8'; g.fill(); g.strokeStyle = '#2c3428'; g.lineWidth = .08; g.beginPath(); g.moveTo(0, .2); g.lineTo(0, -.45); g.stroke(); circ(g, 0, -.45, .12, '#f0562e'); g.restore();
  } else if (e.type === 'centrifuge') {
    [[-.55, -.45], [.55, -.45], [0, .5]].forEach(([x, y], k) => { g.save(); g.translate(cx + x, cy + y); g.rotate(s * 2 + k); if (e.on) { g.globalAlpha = .6 + .3 * Math.sin(now / 200 + k); circ(g, 0, 0, .5, '#7dff3a'); g.globalAlpha = 1; } for (let q = 0; q < 3; q++) { g.rotate(TAU / 3); rr(g, .06, -.1, .36, .2, .06, '#dfe8d0'); } circ(g, 0, 0, .14, '#363a2c'); g.restore(); });
    if (e.rec) g.drawImage(itemIcon(e.rec), cx - .4, cy - .5, .8, .8);
  } else if (e.type === 'turbine') {
    e.spin = s + (e.load || 0) * .3; circ(g, cx, cy, .72, '#33454f'); g.save(); g.translate(cx, cy); g.rotate(e.spin); g.fillStyle = '#dfe8eb'; for (let k = 0; k < 9; k++) { g.rotate(TAU / 9); g.beginPath(); g.moveTo(.12, -.04); g.lineTo(.68, -.12); g.lineTo(.68, .08); g.lineTo(.12, .05); g.fill(); } g.restore(); circ(g, cx, cy, .17, e.load > .02 ? '#7fd67f' : '#f0562e');
  } else if (e.type === 'chem') {
    const R = e.rec && RECIPES[e.rec], fs = R ? [...Object.keys(R.fin || {}), ...Object.keys(R.fout || {})] : [], P = [[-.52, -.35], [.55, -.3], [0, .52]];
    P.forEach(([x, y], k) => { const f = fs[k % Math.max(1, fs.length)]; if (!f) return; g.globalAlpha = e.on ? 1 : .45; circ(g, cx + x, cy + y, .4, FLUIDS[f].c); if (e.on) for (let q = 0; q < 3; q++) { const t = (now / 900 + q / 3 + k * .2) % 1; circ(g, cx + x + Math.sin(q * 3 + k) * .2, cy + y + .25 - t * .5, .05 + t * .05, '#ffffff99'); } g.globalAlpha = 1; });
    if (e.rec) g.drawImage(itemIcon(e.rec), cx - .42, cy - .5, .84, .84);
  } else if (e.type === 'refinery') {
    if (e.on) { const f = .8 + .2 * Math.sin(now / 70); circ(g, e.x + 2.55, e.y + 1.05, .2 * f, '#ff8a2b'); circ(g, e.x + 2.55, e.y + .98, .12 * f, '#ffe48a'); for (let k = 0; k < 4; k++) { const q = (now / 2200 + k / 4) % 1; g.globalAlpha = (1 - q) * .35; circ(g, e.x + (k % 2 ? 1.25 : 3.8) + q * .5, e.y + 1.5 - q * 2, .16 + q * .4, '#d8d0c4'); } g.globalAlpha = 1; }
  } else if (KD(e.type) === 'furnace' && e.on) {
    const f = .8 + .2 * Math.sin(now / 90 + e.x);
    g.globalAlpha = f; g.beginPath(); g.moveTo(e.x + .62, e.y + 1.57); g.lineTo(e.x + .62, e.y + 1.35); g.arc(cx, e.y + 1.35, .38, Math.PI, 0); g.lineTo(e.x + 1.38, e.y + 1.57); g.closePath(); g.fillStyle = grad(g, 0, e.y + 1, 0, e.y + 1.6, '#ff6a21', '#ffe07a'); g.fill();
    for (let k = 0; k < 3; k++) { const q = (now / 1400 + k / 3) % 1; g.globalAlpha = (1 - q) * .35; circ(g, cx + q * .3, e.y + .45 - q * 1.2, .14 + q * .28, '#d8d0c4'); } g.globalAlpha = 1;
  } else if (e.type === 'laser') { g.save(); g.translate(cx, cy - .12); g.rotate(e.aim ?? -Math.PI / 2); laserHead(g, e.on); g.restore(); }
  else if (e.type === 'turret') {
    g.save(); g.translate(cx, cy - .12); g.rotate(e.aim ?? -Math.PI / 2);
    for (const y of [-.17, .09]) { rr(g, .3, y - .02, .8, .13, .04, '#22291f'); rr(g, .3, y - .01, .8, .05, .02, '#8b9ba2'); }
    rr(g, -.5, -.42, .95, .84, .22, '#2c3428'); rr(g, -.46, -.4, .87, .72, .2, grad(g, 0, -.4, 0, .35, '#c5d1b8', '#77866c')); rr(g, -.4, -.14, .3, .24, .06, e.stat ? '#7d8a86' : '#f0562e'); g.restore();
  } else if (e.type === 'lab') {
    const y = cy - .08; g.globalAlpha = e.on ? .5 + .3 * Math.sin(now / 250 + e.x) : .15; circ(g, cx, y, .85, '#58c7d8'); g.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { g.strokeStyle = '#bff0f5'; g.lineWidth = .05; g.beginPath(); g.ellipse(cx, y, .72, .26, k * Math.PI / 3 + s * .2, 0, TAU); g.stroke(); } circ(g, cx, y, .16, e.on ? '#ffd34d' : '#7d8a86');
    if (e.on) for (let k = 0; k < 3; k++) { const a = s * .9 + k * 2.1, q = k * Math.PI / 3 + s * .2, px = Math.cos(a) * .72, py = Math.sin(a) * .26; circ(g, cx + px * Math.cos(q) - py * Math.sin(q), y + px * Math.sin(q) + py * Math.cos(q), .08, '#fff'); }
  } else if (e.type === 'silo') {
    const q = Math.min(1, (e.parts || 0) / PARTS); if (q && e.launch === undefined) { g.save(); g.beginPath(); g.rect(e.x, e.y - 4, 9, 4 + 6.3); g.clip(); g.translate(cx, e.y + 6.2 + (1 - q) * 7.4); rocketShape(g); g.restore(); }
    rr(g, e.x + 2.5, e.y + 8.1, 4, .35, .1, '#1a1c19'); rr(g, e.x + 2.55, e.y + 8.15, Math.max(.05, 3.9 * q), .25, .08, q >= 1 ? '#8fd66a' : '#f0562e'); if (e.on) for (const [a, b] of [[1.6, 1.55], [7.4, 1.55]]) circ(g, e.x + a, e.y + b, .18, Math.floor(now / 300) % 2 ? '#ffd34d' : '#6b5a1a');
  } else if (KD(e.type) === 'assembler') {
    for (const [q, on] of e.rec ? [[0, RECIPES[e.rec].fin], [2, RECIPES[e.rec].fout]] : []) if (on) { g.save(); g.translate(cx, cy); g.rotate((e.d + q) * Math.PI / 2); rr(g, -.28, -1.52, .56, .5, .05, '#33261b'); rr(g, -.21, -1.52, .42, .5, .04, '#9a7f66'); g.restore(); }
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

// Ракета: ноль внизу по центру, высота семь клеток
function rocketShape(g) {
  g.fillStyle = '#8e3520'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .9, -2.2); g.lineTo(s * 1.75, -.7); g.lineTo(s * 1.65, 0); g.lineTo(s * .85, -.5); g.lineJoin = 'round'; g.strokeStyle = '#1c1a17'; g.lineWidth = .18; g.stroke(); g.fill(); }
  rr(g, -.65, -.45, 1.3, .45, .1, '#1c1a17');
  const hull = k => { g.beginPath(); g.moveTo(-1.05 * k, -.4); g.lineTo(-1.05 * k, -4.6); g.quadraticCurveTo(-1 * k, -6.3, 0, -7); g.quadraticCurveTo(1 * k, -6.3, 1.05 * k, -4.6); g.lineTo(1.05 * k, -.4); g.closePath(); };
  hull(1); g.strokeStyle = '#1c1a17'; g.lineWidth = .2; g.stroke(); hull(1); g.fillStyle = grad(g, -1, 0, 1, 0, '#fbf8ee', '#97a09a'); g.fill(); g.save(); hull(1); g.clip(); g.fillStyle = '#f0562e'; g.fillRect(-2, -7.2, 4, 1.3); g.fillRect(-2, -1.6, 4, .4); g.fillStyle = '#34383233'; g.fillRect(-2, -3.1, 4, .07); g.restore();
  circ(g, 0, -4.5, .5, '#343832'); circ(g, 0, -4.5, .39, '#7fd3dc'); circ(g, -.12, -4.62, .13, '#ffffffbb'); g.fillStyle = '#c24a2a'; g.strokeStyle = '#1c1a17'; g.lineWidth = .12; g.beginPath(); g.moveTo(0, -2.2); g.lineTo(.22, -.5); g.lineTo(0, .05); g.lineTo(-.22, -.5); g.closePath(); g.stroke(); g.fill();
}
const flightY = t => t < 2.2 ? 0 : (t - 2.2) ** 2 * .95;
function drawFlight(g, now) {
  const e = flight, t = e.launch, x = e.x + 4.5 + (t < 3 ? Math.sin(now / 25) * .05 : 0), y = e.y + 6.2 - flightY(t);
  if (!MODELS.blast?.(g, e.x + 4.5, e.y + 5.4, t)) for (let k = 0; k < 26; k++) { const q = (t * .7 + k / 26) % 1, a = k * 2.4; if (t < q) continue; g.globalAlpha = (1 - q) * .55 * Math.max(0, 1 - (t - 6) / 4); circ(g, e.x + 4.5 + Math.cos(a) * q * 6, e.y + 6 + Math.sin(a) * q * 2.6, .5 + q * 1.5, k % 3 ? '#e6e0d4' : '#b8ada0'); }
  g.globalAlpha = 1; g.save(); g.translate(x, y);
  if (!MODELS.jets?.(g, Math.max(0, Math.min(1, t - .8)), now) && t > .8) { const f = Math.min(1, t - .8) * (.85 + .15 * Math.sin(now / 30)); for (const [w, h, c] of [[.8, 4, '#ff6a21'], [.55, 2.9, '#ffb03a'], [.3, 1.8, '#fff3c0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-w, -.1); g.quadraticCurveTo(-w, h * f * .6, 0, h * f); g.quadraticCurveTo(w, h * f * .6, w, -.1); g.fill(); } }
  MODELS.rocket?.(g) || rocketShape(g); g.restore();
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
  const {x, y, w, h} = WRECK; if (!MODELS.wreck?.(g, x + w / 2, y + h / 2)) g.drawImage(wreckSprite(), x - .5, y - .5, w + 1, h + 1);
  for (let k = 0; k < 5; k++) { const q = (now / 3600 + k / 5) % 1; g.globalAlpha = Math.min(1, q * 4) * (1 - q) * .4; circ(g, x + 1.9 + q * .9 + Math.sin(k * 2 + q * 4) * .1, y + 1.05 - q * 2.4, .13 + q * .42, '#4a423a'); } g.globalAlpha = 1;
}

// ---------- земля ----------
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
events.chunk = c => { c.painted = false; };

// ---------- жуки, гнёзда, выстрелы ----------
const gateMask = e => (e.open ? 1 : 0) + ([0, 2].some(q => /^(wall|gate)$/.test(entAt(e.x, e.y + DY[q])?.type)) && ![1, 3].some(q => /^(wall|gate)$/.test(entAt(e.x + DX[q], e.y)?.type)) ? 2 : 0);      // открыты ли ворота и вверх ли идёт стена
const wallMask = e => { let m = 0; for (let q = 0; q < 4; q++) { const o = entAt(e.x + DX[q], e.y + DY[q]); if (o && (o.type === 'wall' || o.type === 'gate')) m |= 1 << q; } return m; };
const bar2 = (g, x, y, w, q) => { rr(g, x - .04, y - .04, w + .08, .2, .05, '#1c1410'); rr(g, x, y, Math.max(.02, w * q), .12, .03, q > .5 ? '#8fd66a' : q > .25 ? '#ffd34d' : '#f0562e'); };
function drawFoes(g, x0, y0, x1, y1, now) {
  for (const c of S.corpses) MODELS.fallen?.(g, c) || drawFallen(g, c);
  for (const n of S.nests) {
    const z = NEST[n.k].size; if (n.x + z < x0 - 1 || n.x > x1 + 1 || n.y + z < y0 - 1 || n.y > y1 + 1) continue;
    if (n.k === 'hive' ? MODELS.nest?.(g, n, now) : MODELS.worm?.(g, n, now));      // объёмная модель уже нарисована
    else if (n.k === 'hive') { const p = 1 + .02 * Math.sin(now / 400 + n.x); g.drawImage(nestSprite(), n.x + 1.5 - 2 * p, n.y + 1.5 - 2 * p, 4 * p, 4 * p); }
    else drawWorm(g, n, now);
    if (n.hp < NEST[n.k].hp - 1) bar2(g, n.x + .2, n.y - .5, z - .4, n.hp / NEST[n.k].hp);
  }
  for (const f of S.foes) {
    if (f.x < x0 - 2 || f.x > x1 + 2 || f.y < y0 - 2 || f.y > y1 + 2) continue;
    const s = FOES[f.k].r * 2.9, l = f.bite > 0 ? (f.bite--, .18) : 0; if (!MODELS.foe?.(g, f, now, f.x + Math.cos(f.a) * l, f.y + Math.sin(f.a) * l)) { g.save(); g.translate(f.x + Math.cos(f.a) * l, f.y + Math.sin(f.a) * l); g.rotate(f.a || 0); g.drawImage(foeSprite(f.k, f.go ? Math.floor(now / 55 + f.hx * 3) % GAIT : 0), -s, -s, s * 2, s * 2); g.restore(); }
    if (f.fire > 0 || f.slow > 0) drawPlight(g, f, now);
    if (f.hp < FOES[f.k].hp) bar2(g, f.x - .4, f.y - s * .6, .8, f.hp / FOES[f.k].hp);
  }
}
const fx = [];
events.shot = (a, b, c, d, k) => { if (fx.length < 200) fx.push({a, b, c, d, k, t: performance.now(), n: {gun: 90, pellet: 90, laser: 160, cannon: 110, acid: 380, nade: 300, flame: 260, spark: 130}[k]}); };
events.boom = (a, b, r, k) => { if (fx.length < 200) fx.push({a, b, r, k, t: performance.now(), n: k === 'goo' ? 700 : k === 'slow' ? 900 : k === 'nuke' ? 2600 : 520}); };
function drawFx(g, now, vis) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i], q = (now - f.t) / f.n; if (q >= 1) { fx.splice(i, 1); continue; } const p = Math.max(0, q);
    if (drawShotFx(g, f, p)) { g.globalAlpha = 1; continue; }
    if (f.k === 'laser') { g.globalAlpha = 1 - p; for (const [w, c] of [[.26, '#ff3a2a66'], [.12, '#ff5a4a'], [.05, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(f.a, f.b); g.lineTo(f.c, f.d); g.stroke(); } circ(g, f.c, f.d, .22, '#ff8a7a'); }
    else if (f.k === 'cannon') { const x = f.a + (f.c - f.a) * p, y = f.b + (f.d - f.b) * p; circ(g, f.a, f.b, .5 * (1 - p), '#ffe48a'); circ(g, x, y, .2, '#22301c'); circ(g, x, y, .12, '#ffd97a'); }
    else if (f.k === 'gun' || f.k === 'pellet') { g.globalAlpha = 1 - p; g.strokeStyle = '#ffe48a'; g.lineWidth = .07; g.beginPath(); g.moveTo(f.a + (f.c - f.a) * p * .6, f.b + (f.d - f.b) * p * .6); g.lineTo(f.c, f.d); g.stroke(); circ(g, f.a, f.b, .16 * (1 - p), '#fff3c0'); }
    else if (f.k === 'acid' || f.k === 'nade') { const x = f.a + (f.c - f.a) * p, y = f.b + (f.d - f.b) * p - Math.sin(p * Math.PI) * 1.4; circ(g, x, y, .2, f.k === 'acid' ? '#5f7a14' : '#22301c'); circ(g, x - .03, y - .04, .14, f.k === 'acid' ? '#d8f06a' : '#7d9a62'); }
    else if (f.k === 'goo') { g.globalAlpha = (1 - p) * .8; for (let j = 0; j < 7; j++) { const a = j * .9 + f.a, r = f.r * (1 + p * .8) * (.4 + (j % 3) * .3); circ(g, f.a + Math.cos(a) * r, f.b + Math.sin(a) * r, f.r * .28, j % 2 ? '#a5c23a' : '#7c9426'); } }
    else { g.globalAlpha = 1 - p; circ(g, f.a, f.b, f.r * (.4 + p * .7), '#ff8a2b'); circ(g, f.a, f.b, f.r * (.25 + p * .45), '#ffe48a'); g.globalAlpha = (1 - p) * .5; circ(g, f.a + .2, f.b - p * 1.5, f.r * (.3 + p * .6), '#4a423a'); }
    g.globalAlpha = 1;
  }
  for (const e of vis) if (e.hp !== undefined && e.hp < maxHp(e)) bar2(g, e.x + .05, e.y - .22, e.w - .1, e.hp / maxHp(e));
  if (S.hp < HP) bar2(g, S.me.x - .5, S.me.y - 1.65, 1, S.hp / HP);
}
// ---------- карта местности ----------
const MAPC = {1: [92, 140, 175], 2: [222, 110, 50], 3: [30, 28, 26], 4: [225, 208, 170], 5: [110, 255, 60]};
function mapChunk(c) {
  if (c.map) return c.map; const m = canvas(CH, CH), g = m.getContext('2d'), im = g.createImageData(CH, CH);
  for (let n = 0; n < CH * CH; n++) { const x = c.cx * CH + n % CH, y = c.cy * CH + Math.floor(n / CH), t = noise(x / 14, y / 14, 41), p = c.water[n] ? [34, 66, 76] : c.ore[n] ? MAPC[c.ore[n]] : c.tree[n] === CLIFF ? [70, 54, 40] : c.tree[n] ? isRock(c.tree[n]) ? [122, 116, 108] : [48, 64, 32] : [158 - t * 78, 128 - t * 36, 86 - t * 42]; im.data.set([...p, 255], n * 4); }
  g.putImageData(im, 0, 0); return c.map = m;
}
const wellSprite = () => sprite('well', 1, 1, g => {
  g.translate(.5, .5); for (const [x, y, r, c] of [[.1, .1, .95, 'rgba(30,18,30,.35)'], [0, 0, .74, '#2a1c2e'], [-.55, .35, .34, '#2a1c2e'], [.55, -.4, .3, '#2a1c2e'], [0, 0, .6, '#43304a'], [0, .02, .46, '#17101a']]) circ(g, x * .75, y * .75, r * .8, c);
  circ(g, -.12, -.12, .1, '#c79be0'); circ(g, .16, .1, .05, '#c79be0aa');
});
function drawMap(cv, z, mx, my) {      // mx, my: клетка в центре холста
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; }
  const g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); paintMap(g, w, h, z, mx, my, 4);
}
// Возвращает true, если за ms миллисекунд нарисовано не всё: новые участки готовятся постепенно
function paintMap(g, w, h, z, mx, my, ms) {
  const till = performance.now() + ms, wells = []; let more = false; g.imageSmoothingEnabled = false; g.fillStyle = '#1d2521'; g.fillRect(0, 0, w, h);
  const X = x => w / 2 + (x - mx) * z, Y = y => h / 2 + (y - my) * z, on = (x, y, m) => X(x) > -m && X(x) < w + m && Y(y) > -m && Y(y) < h + m;
  const part = [];      // открытые участки, попавшие в окно: вся карта может быть огромной
  for (let cy = Math.floor((my - h / 2 / z) / CH); cy * CH <= my + h / 2 / z; cy++) for (let cx = Math.floor((mx - w / 2 / z) / CH); cx * CH <= mx + w / 2 / z; cx++) if (S.seen.has(K(cx, cy))) part.push([cx, cy]);
  for (const [cx, cy] of part) { if (more) { const c = chunks.get(K(cx, cy)); if (!c || !c.map) continue; } const c = chunkAt(cx, cy); if (!c.map && performance.now() > till) { more = true; continue; } g.drawImage(mapChunk(c), X(cx * CH), Y(cy * CH), CH * z + .6, CH * z + .6); for (const q of c.wells) wells.push(q); }
  for (const q of wells) { circ(g, X(q.x + .5), Y(q.y + .5), Math.max(2.6, 1.3 * z), '#c79be0'); circ(g, X(q.x + .5), Y(q.y + .5), Math.max(1.8, z), '#1a0f1f'); }
  for (const [cx, cy] of part) { const v = S.pol.get(K(cx, cy)); if (!(v > .5)) continue; g.fillStyle = `rgba(216,40,20,${Math.min(.55, .06 + v / 200)})`; g.fillRect(X(cx * CH), Y(cy * CH), CH * z, CH * z); }
  for (const e of S.ents) if (on(e.x, e.y, 9)) { g.fillStyle = /^(turret|laser|flame_turret|arty)$/.test(e.type) ? '#7dff6a' : isLane(e) ? '#ffd34d' : '#f4f1e6'; g.fillRect(X(e.x), Y(e.y), Math.max(1.4, e.w * z), Math.max(1.4, e.h * z)); }
  for (const n of S.nests) if (S.seen.has(polKey(n.x, n.y))) circ(g, X(n.x + 1), Y(n.y + 1), Math.max(3, 1.8 * z), n.k === 'hive' ? '#ff2f5e' : '#ff8fb0');
  for (const f of S.foes) if (S.seen.has(polKey(f.x, f.y))) circ(g, X(f.x), Y(f.y), 1.8, '#ff2f5e');
  for (const c of S.corpses) { g.strokeStyle = '#fff'; g.lineWidth = 2; const x = X(c.x), y = Y(c.y); g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
  for (const e of S.ghosts.values()) if (on(e.x, e.y, 9)) { const [w, h] = dims(e.type, e.d); g.fillStyle = '#5aa8ff'; g.fillRect(X(e.x), Y(e.y), Math.max(1.4, w * z), Math.max(1.4, h * z)); }
  mapBase(g, X, Y, z);
  if (S.wreck) { circ(g, X(0), Y(0), 4, '#f0562e'); }
  for (const t of S.trains) { const k = headLoco(t), p = carPos(t, k); if (on(p.x, p.y, 8)) { g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a + (t.cars[k].back ? -1 : 1) * Math.PI / 2); arrow(g, 0, 0, 9, '#1c1410'); arrow(g, 0, .3, 6, '#4fd0b8'); g.restore(); } }
  for (const c of S.cars) { if (c.go) { g.strokeStyle = '#ff8a2b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(c.x), Y(c.y)); g.lineTo(X(c.go[0]), Y(c.go[1])); g.stroke(); } circ(g, X(c.x), Y(c.y), 5, '#1c1410'); circ(g, X(c.x), Y(c.y), 3.6, '#ff8a2b'); }
  for (const [x, y] of S.aims) { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.beginPath(); g.arc(X(x), Y(y), 6, 0, TAU); g.moveTo(X(x) - 9, Y(y)); g.lineTo(X(x) + 9, Y(y)); g.moveTo(X(x), Y(y) - 9); g.lineTo(X(x), Y(y) + 9); g.stroke(); }
  for (const s of S.shots) circ(g, X(s.x), Y(s.y), 3, '#ffd34d');
  if (mates) mapMates(g, X, Y);
  g.save(); g.translate(X(S.me.x), Y(S.me.y)); g.rotate(Math.atan2(S.me.fy, S.me.fx)); g.beginPath(); for (const [x, y] of [[8, 0], [-6, -6], [-3, 0], [-6, 6]]) g.lineTo(x, y); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1c1410'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();      // стрелка смотрит туда же, куда персонаж
  return more;
}
// Мини-карта в углу: центр там же, где камера, рамка показывает видимую часть мира, красное кольцо - место атаки
const MINIZ = .9;
function drawMini(cv, vw, vh, alarm, now) {      // vw, vh: сколько клеток видно на экране
  drawMap(cv, MINIZ, S.cam.x, S.cam.y); const g = cv.getContext('2d'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.55)'; g.strokeRect(w / 2 - vw * MINIZ / 2, h / 2 - vh * MINIZ / 2, vw * MINIZ, vh * MINIZ);
  if (alarm) { const lim = (v, m) => Math.max(8, Math.min(m - 8, v)), x = lim(w / 2 + (alarm.x - S.cam.x) * MINIZ, w), y = lim(h / 2 + (alarm.y - S.cam.y) * MINIZ, h); g.beginPath(); g.arc(x, y, 4 + now % 900 / 300, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = '#ff3b2a'; g.stroke(); }
}

// ---------- ночь: тёмный слой вчетверо меньше экрана, в котором свет прорезает дыры ----------
let dark = null, glow = null;
function drawNight(g, W, H, dpr, z, x0, y0) {
  const a = (1 - sunlight()) * ((mySuit() || {}).eyes ? .2 : .74); if (a < .02) return;
  if (!glow) { glow = canvas(128, 128); const q = glow.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, v] of [[0, 1], [.35, .9], [.7, .4], [1, 0]]) r.addColorStop(p, `rgba(0,0,0,${v})`); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
  const w = Math.ceil(W / 4), h = Math.ceil(H / 4); if (!dark || dark.width !== w || dark.height !== h) dark = canvas(w, h);
  const d = dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, w, h); d.fillStyle = `rgba(9,13,38,${a})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
  const k = z / 4, hole = (x, y, r, v) => { const X = (x - x0) * k, Y = (y - y0) * k, R = r * k; if (X < -R || X > w + R || Y < -R || Y > h + R) return; d.globalAlpha = v; d.drawImage(glow, X - R, Y - R, R * 2, R * 2); };
  hole(S.me.x, S.me.y - .4, 7.5, .85); { const c = driven(); if (c) for (const [l, r] of [[5, 6], [10, 7]]) hole(c.x + Math.cos(c.a) * l, c.y + Math.sin(c.a) * l, r, .85); }
  for (const t of S.trains) { const p = carPos(t, 0); hole(p.x + Math.cos(p.a) * 4, p.y + Math.sin(p.a) * 4, 7, .9); }
  for (const e of S.ents) if (e.on) { if (e.type === 'lamp') hole(e.x + .5, e.y + .5, 10, e.lit); else if (KD(e.type) === 'furnace' || e.type === 'boiler') hole(e.x + e.w / 2, e.y + e.h / 2, 3.2, .7); else if (e.type === 'lab') hole(e.x + 1.5, e.y + 1.5, 3, .5); }
  for (const f of fx) if (f.k === 'fire') hole(f.a, f.b, f.r * 2.5, .8); else if (f.k === 'gun' || f.k === 'laser') hole(f.a, f.b, 2, .6);
  if (flight) hole(flight.x + 4.5, flight.y + 4 - Math.min(40, flightY(flight.launch)), 16, 1);
  g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(dark, 0, 0, w * 4, h * 4); g.restore();
}

// ---------- кадр ----------
let used = [], digJob = null, wasX = 0, wasY = 0;
const KEEPCH = 3;           // сколько нарисованных кусков карты держим сверх видимых и соседних: каждый занимает 4 МБ
// Земля рисуется понемногу в каждом кадре: сначала то, что видно и ещё пусто, потом то, что изменилось, потом куда идём
function groundWork(x0, y0, x1, y1, now) {
  const dx = Math.sign(Math.round((x0 - wasX) * 50)), dy = Math.sign(Math.round((y0 - wasY) * 50)); wasX = x0; wasY = y0;
  let all = 0; const list = [], P = 10, a0 = Math.floor(x0 / CH), a1 = Math.floor(x1 / CH), b0 = Math.floor(y0 / CH), b1 = Math.floor(y1 / CH);
  for (let j = Math.floor((y0 - P) / CH); j <= Math.floor((y1 + P) / CH); j++) for (let i = Math.floor((x0 - P) / CH); i <= Math.floor((x1 + P) / CH); i++) {
    const c = chunkAt(i, j), see = i >= a0 && i <= a1 && j >= b0 && j <= b1; c.seen = now; all++; if (digJob && digJob.c === c) digJob.see = see; if (c.painted && (c.cv || digJob && digJob.c === c)) continue;
    list.push([see ? c.cv ? 1 : 0 : i < a0 && dx < 0 || i > a1 && dx > 0 || j < b0 && dy < 0 || j > b1 && dy > 0 ? 2 : 3, c]);
  }
  if (!list.length && !digJob) return all; list.sort((a, b) => a[0] - b[0]);
  if (digJob && digJob.c.seen !== now) { digJob.c.painted = false; digJob = null; }      // ушли далеко, кусок больше не нужен
  if (digJob && !digJob.see && list.length && list[0][0] === 0) { digJob.c.painted = false; digJob = null; }
  const hole = list.length && !list[0][0] || digJob && digJob.see && !digJob.c.cv, till = performance.now() + (!used.length ? 400 : hole ? 12 : list.length && list[0][0] === 1 || digJob && digJob.see ? 5 : 3);
  do {
    if (!digJob) { const q = list.shift(); if (!q) break; const c = q[1]; c.painted = true; digJob = {c, see: q[0] < 2, run: paintNature(c)}; }
    if (digJob.run.next().done) { if (!used.includes(digJob.c)) used.push(digJob.c); digJob = null; }
  } while (performance.now() < till);
  return all;
}
function drawWorld(g, W, H, dpr, now, ui) {
  const {x: cx, y: cy, z} = S.cam, x0 = cx - W / 2 / z, y0 = cy - H / 2 / z, x1 = x0 + W / z, y1 = y0 + H / z, k = z * dpr;
  g.setTransform(1, 0, 0, 1, 0, 0); let budget = 2, seen = 0; farK = k; const near = NAT.on ? groundWork(x0, y0, x1, y1, now) : 0;
  const ox = Math.round(-x0 * k), oy = Math.round(-y0 * k);
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) {
    const c = chunkAt(i, j), px = ox + Math.round(i * CH * k), py = oy + Math.round(j * CH * k), pw = ox + Math.round((i + 1) * CH * k) - px, ph = oy + Math.round((j + 1) * CH * k) - py;
    seen++; if (!NAT.on && !c.painted) { c.over = null; if (budget > 0) { budget--; paintChunk(c); } }
    if (c.cv) { g.drawImage(c.cv, px, py, pw, ph); c.seen = now; if (!used.includes(c)) used.push(c); } else { g.fillStyle = '#a58c58'; g.fillRect(px, py, pw, ph); }
  }
  seen = Math.max(seen, near) + KEEPCH;
  if (used.length > seen) { used.sort((a, b) => b.seen - a.seen); for (const c of used.splice(seen)) { keepSpare(c.cv); c.cv = null; c.painted = false; dropOver(c); } }
  g.setTransform(k, 0, 0, k, ox, oy);
  // Покрытие лежит прямо на земле, под рельсами и постройками, а руда и скважины видны поверх него
  if (S.floor.size) for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { const t = floorAt(x, y); if (t) g.drawImage(floorSprite(t, mod(x, 4), mod(y, 4)), 32, 32, 64, 64, x, y, 1.02, 1.02); }
  if (S.floor.size) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) { const l = oreOver(chunkAt(i, j)), px = ox + Math.round(i * CH * k), py = oy + Math.round(j * CH * k); if (l) g.drawImage(l, px, py, ox + Math.round((i + 1) * CH * k) - px, oy + Math.round((j + 1) * CH * k) - py); }
    g.setTransform(k, 0, 0, k, ox, oy);
  }
  const vis = S.ents.filter(e => e.x + e.w > x0 - 1 && e.x < x1 + 1 && e.y + e.h > y0 - 1 && e.y < y1 + 1);
  for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) for (const w of chunkAt(i, j).wells) g.drawImage(wellSprite(), w.x - .5, w.y - .5, 2, 2);
  drawFish(g, x0, y0, x1, y1, now); drawWaves(g, x0, y0, x1, y1, z, now);
  const stops = S.ents.filter(e => e.type === 'station' && e.rail && e.x > x0 - 6 && e.x < x1 + 4 && e.y > y0 - 6 && e.y < y1 + 5), atStop = f => { for (const e of stops) { g.save(); g.translate(e.x, e.y); f(e); g.restore(); } };
  atStop(e => LOOK.stop.pad(g, e.d));
  for (const e of vis) if (e.type === 'rail') g.drawImage(entSprite('rail', 0, e.lk ?? links(e)), e.x - .5, e.y - .5, 3, 3);
  if (S.ground.size) for (const [k, i] of S.ground) { const [x, y] = unK(k); if (x > x0 - 1 && x < x1 && y > y0 - 1 && y < y1) g.drawImage(itemIcon(i), x + .2, y + .2, .6, .6); }
  const far = k < 48 ? 2 : 1;
  const belts = vis.filter(isLane), rest = vis.filter(e => !isLane(e) && e.type !== 'rail').sort((a, b) => a.y + a.h - b.y - b.h || a.x - b.x), phase = v => Math.floor(S.t * DT * v * 16) % 8;
  const tilesOf = e => e.sub ? e.sub.map((s, i) => { const [a, b] = rot(e.type, i, 0, e.d); return [s, e.x + a, e.y + b]; }) : [[e, e.x, e.y]];
  for (const e of belts) for (const [, x, y] of tilesOf(e)) drawBelt(g, e.d, e.from ?? e.d, phase(BUILD[e.type].v), tierOf(e.type), x, y, 1.01);
  for (const e of belts) for (const [seg, x, y] of tilesOf(e)) for (let s = 0; s < 2; s++) for (const o of seg.l[s]) {
    if (e.io === 'in' ? o.p > .7 : e.io === 'out' && o.p < .3) continue;      // под землёй
    const [bx, by] = beltPoint(e.d, e.from ?? e.d, s ? -.21 : .21, o.p);
    g.drawImage(half(itemIcon(o.i), far), x + .5 + bx - .2, y + .5 + by - .2, .4, .4);
  }
  atStop(e => stationMark(g, 0, 0, e.d, e.any));
  for (const e of belts) if (e.io || e.sub) { g.drawImage(entSprite(e.type, e.d, e.io || 0), e.x - .5, e.y - .5, e.w + 1, e.h + 1); if (e.sub) drawMarks(g, e); }
  for (const e of rest) if (KD(e.type) !== 'pole') { g.drawImage(half(entSprite(e.type, BUILD[e.type].dir ? e.d : 0, /^(heat_)?pipe$|^pipe_inf$/.test(e.type) ? e.mask || 0 : e.ura ? 1 : e.type === 'station' && e.rail ? 'on' : e.type === 'wall' ? wallMask(e) : e.type === 'gate' ? gateMask(e) : 0), far), e.x - .5, e.y - .5, e.w + 1, e.h + 1); drawMoving(g, e, now); }
  drawTrains(g, x0, y0, x1, y1, now, ui); atStop(e => LOOK.stop.gate(g, e.d, e.no));
  drawCars(g, x0, y0, x1, y1, now);
  for (const e of rest) if (/inserter/.test(e.type)) drawArm(g, e);
  if (S.wreck) drawWreck(g, now);
  drawClouds(g, false, x0, y0, x1, y1, now); drawFoes(g, x0, y0, x1, y1, now); drawClouds(g, true, x0, y0, x1, y1, now);
  const my = Math.floor(S.me.y);
  for (let y = Math.floor(y0) - 1; y <= y1 + 1; y++) {
   if (y === my && !leaving() && !S.ride && !S.drive) drawMe(g, S.me, now, ui.mine); if (mates) drawMates(g, y, now);
   for (let x = Math.floor(x0) - 1; x <= x1 + 1; x++) { const t = tile(x, y); if (t.tree) { const s = t.tree === CLIFF ? 1 : 1 + (hash(x, y, 44) - .5) * .4; if (NAT.on && t.tree !== CLIFF) { drawWild(g, t.tree, Math.floor(hash(x, y, 45) * TREEV), x + .5, y + .78, s); continue; } g.drawImage(treeSprite(t.tree, Math.floor(hash(x, y, 45) * TREEV)), x + .5 - 1.5 * s, y + .3 - 1.7 * s, 3 * s, 3 * s); } }
  }
  for (const e of rest) if (KD(e.type) === 'pole') g.drawImage(entSprite(e.type, 0), e.x - .5, e.y - .5, e.w + 1, e.h + 1);
  g.lineWidth = .05; g.strokeStyle = '#c4622a';
  for (const [a, b] of S.wires) { if (a.dead || b.dead || Math.max(a.x, b.x) < x0 - 3 || Math.min(a.x, b.x) > x1 + 3 || Math.max(a.y, b.y) < y0 - 5 || Math.min(a.y, b.y) > y1 + 5) continue; const [ax, ay] = wireTop(a, b), [bx, by] = wireTop(b, a); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + .3 + Math.hypot(ax - bx, ay - by) * .04, bx, by); g.stroke(); }
  if (S.links.length) drawLinks(g, x0, y0, x1, y1);
  if (S.cars.length) drawSpiders(g, x0, y0, x1, y1, now); drawBots(g, x0, y0, x1, y1, now); drawSuit(g, now); if (mates) drawDue(g); drawPets(g, now); drawShots(g, now);
  drawFx(g, now, vis);
  if (ui.span && ui.ghost) { const e = ui.span.e, q = ui.ghost, w = BUILD[ui.build || e.type].w, ax = e.x + e.w / 2, ay = e.y - .28, bx = q.x + w / 2, by = q.y - .28; g.lineWidth = .07; g.strokeStyle = ui.span.far ? '#ff5a40' : '#ffd34d'; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + .3 + Math.hypot(ax - bx, ay - by) * .04, bx, by); g.stroke(); }
  if (flight) drawFlight(g, now);
  drawNight(g, W, H, dpr, z, x0, y0);
  drawOverlay(g, vis, now, ui);
}
// Настройки разделителя видны на нём самом: фильтр значком, главный вход и выход белой чертой
function drawMarks(g, e) {
  const at = (i, k) => { const [a, b] = rot(e.type, i, 0, e.d); return [e.x + a + .5 + DX[e.d] * k, e.y + b + .5 + DY[e.d] * k]; };
  for (const [i, k] of [[e.po, .3], [e.pi, -.3]]) if (i !== undefined) { const [x, y] = at(i, k); circ(g, x, y, .13, '#1c1410'); circ(g, x, y, .085, '#fff'); }
  if (e.flt) { const [x, y] = at(e.po || 0, 0); tag(g, e.flt, 0, x, y, .5, S.cam.z); }
}
// Режим подписей, как Alt в Factorio: что лежит внутри построек, что они делают и чем топятся
const heap = o => Object.keys(o || {}).filter(i => o[i] > 0).sort((a, b) => o[b] - o[a]).slice(0, 4).map(i => [i, o[i]]);
function insideOf(e) {
  const k = KD(e.type); if (isComb(k)) return (k === 'const_comb' ? (e.cc?.l || []).slice(0, 4).map(l => l[0]) : [e.cc?.o].filter(Boolean)).map(i => [i, 0]);
  if (k === 'chest') return e.req && !Object.keys(e.inv).length ? heap(e.req).map(([i]) => [i, 0]) : heap(e.inv);
  if (e.bag) return heap(e.bag); if (e.type === 'lab') return heap(e.inp);
  if (/drill/.test(e.type)) { if (e.out) return [[e.out.i, 0]]; if (e.oreSeen === undefined || S.t % 60 === 0) { const o = drillOre(e)[0]; e.oreSeen = o ? ORES[o[2]] : null; } return e.oreSeen ? [[e.oreSeen, 0]] : []; }
  if (k === 'furnace') { const i = e.out && e.out.n ? e.out.i : e.cur ? SMELT[e.cur].out : null, l = i ? [[i, e.out ? e.out.n : 0]] : []; if (e.in && e.in.n) l.push([e.in.i, e.in.n]); return l; }
  if (isAsm(e.type) && e.type !== 'silo') return e.rec ? [[RECIPES[e.rec].fout ? Object.keys(RECIPES[e.rec].fout)[0] : e.rec, e.out ? e.out.n : 0], ...(e.out2 && e.out2.n ? [[e.out2.i, e.out2.n]] : [])] : [];
  if (e.type === 'reactor') { const l = e.cell ? [[e.cell.i, e.cell.n]] : []; if (e.out && e.out.n) l.push([e.out.i, e.out.n]); return l; } if (e.type === 'silo') return [...(e.sat ? [['satellite', 0]] : []), ...(e.out && e.out.n ? [[e.out.i, e.out.n]] : [])];
  if (e.type === 'pumpjack') return [['crude', 0]]; if (e.type === 'turret' || e.type === 'arty') return e.ammo && e.ammo.n ? [[e.ammo.i, e.ammo.n]] : [];
  if (e.type === 'tank') { const n = e.nodes && e.nodes.p.net; return n && !n.water && n.vol > .01 ? [[n.liq, 0]] : []; }
  return [];
}
function tag(g, i, n, x, y, s, z) {      // значок на тёмной подложке; x, y — середина
  g.fillStyle = 'rgba(18,16,14,.72)'; rr(g, x - s * .56, y - s * .56, s * 1.12, s * 1.12, s * .2, 'rgba(18,16,14,.72)'); g.drawImage(itemIcon(i), x - s / 2, y - s / 2, s, s);
  if (n > 1 && s * z > 13) { g.font = `700 ${s * .46}px 'Exo 2',sans-serif`; g.textAlign = 'right'; g.lineWidth = s * .12; g.strokeStyle = '#000'; const t = n >= 10000 ? Math.floor(n / 1000) + 'к' : String(n); g.lineJoin = 'round'; g.strokeText(t, x + s * .54, y + s * .52); g.fillStyle = '#fff'; g.fillText(t, x + s * .54, y + s * .52); }
}
function tags(g, l, x, y, w, z) {      // до четырёх значков квадратом
  if (l.length === 1) return tag(g, ...l[0], x, y, Math.min(1.1, w * .62), z); const s = Math.min(.8, w * .4), q = s * .58;
  l.forEach(([i, n], k) => tag(g, i, n, x + (k % 2 ? q : -q), y + (l.length < 3 ? 0 : k < 2 ? -q : q), s, z));
}
function drawInfo(g, vis, x0, y0, x1, y1) {
  const z = S.cam.z; for (const e of vis) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (/inserter/.test(e.type)) { g.save(); g.translate(cx + DX[e.d] * .3, cy + DY[e.d] * .3); g.rotate(e.d * Math.PI / 2); arrow(g, 0, 0, .2, '#14120f'); arrow(g, 0, .01, .14, '#ffd34d'); g.restore(); if (e.hold) tag(g, e.hold, 0, cx - DX[e.d] * .15, cy - DY[e.d] * .15, .4, z); }
    else tags(g, insideOf(e), cx, cy - (e.fuel || e.mods ? .12 : 0), Math.min(e.w, e.h), z);
    if (e.fuel && e.fuel.n) tag(g, e.fuel.i, e.fuel.n, e.x + (e.w > 1 ? .36 : .22), e.y + e.h - (e.w > 1 ? .36 : .2), e.w > 1 ? .56 : .34, z);
    if (e.mods) e.mods.forEach((m, k) => tag(g, m, 0, cx + (k - (e.mods.length - 1) / 2) * .5, e.y + e.h - .3, .42, z));
  }
  for (const t of S.trains) t.cars.forEach((c, k) => { const p = carPos(t, k); if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) return; if (c.fuel && c.fuel.n) tag(g, c.fuel.i, c.fuel.n, p.x, p.y, .8, z); if (c.inv) tags(g, heap(c.inv), p.x, p.y, 2, z); });
}
function drawOverlay(g, vis, now, ui) {
  const type = ui.build, v = S.cam, sx = W / 2 / v.z + 14, sy = H / 2 / v.z + 14;
  if (ui.wire) drawPlugs(g, vis, now, ui);
  if (ui.info) drawInfo(g, vis, v.x - sx, v.y - sy, v.x + sx, v.y + sy);
  drawBase(g, v.x - sx, v.y - sy, v.x + sx, v.y + sy);
  if (S.ghosts.size) drawPlan(g, [...S.ghosts.values()].filter(e => Math.abs(e.x - v.x) < sx && Math.abs(e.y - v.y) < sy), 0, 0);
  if (type === 'roboport' || (ui.sel && ui.sel.type === 'roboport')) drawZones(g, [...ports, ...(ui.ghost ? [ui.ghost] : [])]);
  if (type === 'beacon' || (ui.sel && ui.sel.type === 'beacon')) { g.fillStyle = 'rgba(111,192,255,.1)'; g.strokeStyle = 'rgba(111,192,255,.8)'; g.lineWidth = .08; const l = [ui.ghost && type === 'beacon' ? ui.ghost : null, ui.sel].filter(Boolean); for (const q of l) { g.fillRect(q.x - 3, q.y - 3, 9, 9); g.strokeRect(q.x - 3, q.y - 3, 9, 9); for (const e of vis) if (beaconHits(q.x, q.y, e)) { rr(g, e.x + .05, e.y + .05, e.w - .1, e.h - .1, .15); g.stroke(); } } }
  for (const e of vis) if (e.mark) { g.strokeStyle = '#ff5a40'; g.lineWidth = .12; const [a, b] = midE(e), q = Math.min(e.w, e.h) * .35; g.beginPath(); g.moveTo(a - q, b - q); g.lineTo(a + q, b + q); g.moveTo(a + q, b - q); g.lineTo(a - q, b + q); g.stroke(); }
  if (S.fell.size) { g.strokeStyle = '#ff5a40'; g.lineWidth = .12; g.beginPath(); for (const {x, y} of S.fell.values()) if (Math.abs(x - v.x) < sx && Math.abs(y - v.y) < sy) { g.moveTo(x + .2, y + .2); g.lineTo(x + .8, y + .8); g.moveTo(x + .8, y + .2); g.lineTo(x + .2, y + .8); } g.stroke(); }
  if (ui.print && ui.sp) { drawPlan(g, ui.print.l, ui.sp[0], ui.sp[1], .7); g.strokeStyle = '#9fd0ff'; g.lineWidth = .08; g.strokeRect(ui.sp[0], ui.sp[1], ui.print.w, ui.print.h); }
  if (ui.box) { const [a, b, c, d] = ui.box, raze = ui.frame === 'raze'; g.fillStyle = raze ? 'rgba(255,80,50,.18)' : 'rgba(90,168,255,.2)'; g.strokeStyle = raze ? '#ff5a40' : '#9fd0ff'; g.lineWidth = .1; g.fillRect(a, b, c - a, d - b); g.strokeRect(a, b, c - a, d - b); }
  if (type && (KD(type) === 'pole' || BUILD[type].electric || /^(engine|turbine|solar|accumulator)$/.test(type))) { g.fillStyle = 'rgba(70,150,255,.2)'; for (const e of vis) if (KD(e.type) === 'pole') { const [a, b, s] = coverOf(e.type, e.x, e.y); g.fillRect(a, b, s, s); } }
  if (Math.floor(now / 600) % 2) for (const e of vis) if (e.stat === 'power') {
    const x = e.x + e.w / 2, y = e.y + e.h / 2, r = Math.min(.42, e.w * .3); circ(g, x, y, r * 1.15, '#fff'); circ(g, x, y, r, '#d8351c');
    if (e.type === 'turret' || e.type === 'arty') { g.fillStyle = '#fff'; for (const o of [-.4, 0, .4]) { rr(g, x + (o - .12) * r, y - .35 * r, .24 * r, .9 * r, .02, '#fff'); circ(g, x + o * r, y - .4 * r, .12 * r, '#fff'); } }
    else if (BUILD[e.type].electric) { g.fillStyle = '#fff'; g.beginPath(); for (const [a, b] of [[.15, -.75], [-.45, .12], [-.05, .12], [-.15, .75], [.45, -.12], [.05, -.12]]) g.lineTo(x + a * r, y + b * r); g.fill(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - r * .75); g.bezierCurveTo(x + r * .8, y, x + r * .55, y + r * .7, x, y + r * .7); g.bezierCurveTo(x - r * .55, y + r * .7, x - r * .8, y, x, y - r * .75); g.fill(); }
  }
  if (!S.creative && (type || ui.remove || ui.paste || ui.print || ui.frame === 'raze')) { g.setLineDash([.4, .3]); g.lineWidth = .07; g.strokeStyle = 'rgba(255,255,255,.5)'; circ(g, S.me.x, S.me.y, REACH); g.stroke(); g.setLineDash([]); }
  if (type === 'flame_turret') for (const e of [...vis.filter(e => e.type === type), ui.ghost].filter(Boolean)) { const [w, h] = dims(type, e.d ?? ui.dir), a = ((e.d ?? ui.dir) - 1) * Math.PI / 2, x = e.x + w / 2, y = e.y + h / 2; g.fillStyle = 'rgba(255,150,60,.13)'; g.lineWidth = .07; g.strokeStyle = 'rgba(255,150,90,.8)'; g.beginPath(); g.arc(x, y, 30, a - Math.PI / 3, a + Math.PI / 3); g.arc(x, y, 6, a + Math.PI / 3, a - Math.PI / 3, true); g.closePath(); g.fill(); g.stroke(); }
  if (type === 'laser') { g.lineWidth = .07; g.strokeStyle = 'rgba(255,120,90,.8)'; for (const e of [...vis.filter(e => e.type === 'laser'), ui.ghost].filter(Boolean)) { circ(g, e.x + 1, e.y + 1, 24); g.stroke(); } }
  if (type === 'turret') { g.lineWidth = .07; g.strokeStyle = 'rgba(255,120,90,.8)'; for (const e of [...vis.filter(e => e.type === 'turret'), ui.ghost].filter(Boolean)) { circ(g, e.x + 1, e.y + 1, 18); g.stroke(); } }
  if (ui.paste) { g.lineWidth = .1; for (const e of vis) if (canMake(e.type, ui.paste)) { g.strokeStyle = e.rec === ui.paste ? '#7fd67f' : '#f3a33c'; rr(g, e.x + .05, e.y + .05, e.w - .1, e.h - .1, .15); g.stroke(); } }
  const tr = ui.sheet === 'train' && S.trains.find(t => t.id === ui.train); if (tr) for (let k = 0; k < tr.cars.length; k++) { const p = carPos(tr, k); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = '#fff'; g.lineWidth = .08; rr(g, -1.6, -.95, 3.2, 1.9, .2); g.stroke(); g.restore(); }
  if (ui.path && ui.path.length) { const [a, b] = ui.path[ui.path.length - 1]; g.lineWidth = .08; g.strokeStyle = '#fff'; circ(g, a, b, .25 + .06 * Math.sin(now / 150)); g.stroke(); }
  if (ui.near && S.mode === 2 && !type) { const n = ui.near; g.strokeStyle = '#ffd34d'; g.lineWidth = .09; if (n.e) rr(g, n.e.x - .03, n.e.y - .03, n.e.w + .06, n.e.h + .06, .15); else rr(g, n.x + .03, n.y + .03, .94, .94, .2); g.stroke(); }
  if (ui.sel && !ui.sel.dead) { const e = ui.sel; g.strokeStyle = '#fff'; g.lineWidth = .08; rr(g, e.x - .04, e.y - .04, e.w + .08, e.h + .08, .15); g.stroke(); if (/drill/.test(e.type)) markOut(g, e.type, e.x, e.y, e.d); drawPorts(g, e.type, e.x, e.y, e.d, e.rec); }
  if (ui.ghost) {
    const {x, y, d, why} = ui.ghost, [w, h] = dims(type, d);
    if (KD(type) === 'pole') { const [a, b, s] = coverOf(type, x, y); g.fillStyle = 'rgba(70,150,255,.25)'; g.fillRect(a, b, s, s); }
    if (KD(type) === 'under') { const s = BUILD[type].span; g.fillStyle = 'rgba(255,211,77,.18)'; for (let k = 1; k <= s; k++) g.fillRect(x + DX[d] * k + .1, y + DY[d] * k + .1, .8, .8); }
    if (type === 'drill') { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 1, y - 1, 5, 5); }
    g.globalAlpha = .75; if (KD(type) === 'belt') drawBelt(g, d, d, 0, tierOf(type), x, y); else g.drawImage(entSprite(type, BUILD[type].dir ? d : 0, /^(heat_)?pipe$|^pipe_inf$/.test(type) ? 15 : KD(type) === 'under' ? ui.ghost.io || 'in' : 0), x - .5, y - .5, w + 1, h + 1);
    if (/inserter/.test(type)) drawArm(g, {type, x, y, d, a: 1});
    if (type === 'station' && ui.ghost.at) { g.globalAlpha = 1; stationMark(g, x, y, d); g.save(); g.translate(x, y); LOOK.stop.gate(g, d); g.restore(); } if (type === 'loco' && !why) { g.globalAlpha = 1; chevron(g, x + 1 + DX[d] * 1.6, y + 1 + DY[d] * 1.6, (d - 1) * Math.PI / 2, .4, '#5cf07a'); }
    g.globalAlpha = .35; g.fillStyle = why ? '#e0301a' : '#3fbf4a'; g.fillRect(x, y, w, h); g.globalAlpha = 1;
    g.strokeStyle = why ? '#ff5a40' : '#d8ffd8'; g.lineWidth = .06; g.strokeRect(x, y, w, h);
    if (/drill/.test(type)) markOut(g, type, x, y, d); drawPorts(g, type, x, y, d);
  }
  if (ui.mine) { const {x, y, q} = ui.mine; g.lineWidth = .16; g.strokeStyle = 'rgba(0,0,0,.45)'; circ(g, x + .5, y + .5, .62); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.arc(x + .5, y + .5, .62, -Math.PI / 2, -Math.PI / 2 + q * TAU); g.stroke(); }
}
// Входы синие, выходы жёлтые; у выходов нефтезавода видно, что из какого пойдёт
function drawPorts(g, type, x, y, d, rec) {
  if (/^assembler/.test(type) ? !(rec && (RECIPES[rec].fin || RECIPES[rec].fout) && BUILD[type].ports) : type === 'drill' ? !drillOre({type, x, y, d}).some(q => q[2] === URAN) : !/pumpjack|refinery|chem|boiler|exchanger|turbine|engine|tank|mover/.test(type)) return;
  if (type === 'exchanger') { const [a, b] = heatBack({type, x, y, d}); circ(g, a + .5, b + .5, .36, '#1c1410cc'); circ(g, a + .5, b + .5, .24, '#ff7a2b'); }
  for (const [lx, ly, pd, f] of BUILD[type].ports) {
    if (/^assembler/.test(type) && !RECIPES[rec][f === 'i0' ? 'fin' : 'fout']) continue;
    const [a, b] = rot(type, lx, ly, d), q = (pd + d) % 4, px = x + a + .5 + DX[q], py = y + b + .5 + DY[q], out = f[0] === 'o' || (/boiler|exchanger/.test(type) && f === 's');
    circ(g, px, py, .42, '#1c1410cc'); const fl = type === 'refinery' && out ? Object.keys(OUTPORT).find(k => OUTPORT[k] === f) : null; if (fl) { g.drawImage(itemIcon(fl), px - .45, py - .45, .9, .9); continue; }
    g.save(); g.translate(px, py); g.rotate((out ? q : q + 2) * Math.PI / 2); if (type === 'tank') circ(g, 0, 0, .18, '#fff'); else arrow(g, 0, 0, .24, out ? '#ffd34d' : '#6fd0ff'); g.restore();
  }
}
function markOut(g, type, x, y, d) { const [a, b] = drillOut({type, x, y, d}); g.fillStyle = 'rgba(255,211,77,.4)'; g.fillRect(a, b, 1, 1); g.strokeStyle = '#ffd34d'; g.lineWidth = .06; g.strokeRect(a, b, 1, 1); }
