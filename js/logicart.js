'use strict';
// Вид логических сетей: комбинаторы, выключатель, динамик, провода и значки сигналов.
const LOGH = {r: '#ee3f2f', g: '#37cf55'};      // цвета проводов
const OPS = [...new Set([...Object.keys(TESTS), ...Object.keys(MATHS)])];
{
  const L = LOOK, K = L.K, C = L.C, box = L.box, led = (g, x, y, col, r = .05) => { circ(g, x, y, r + .035, K); circ(g, x, y, r, col); };
  const word = (g, t, x, y, s, col) => { g.fillStyle = col; g.font = `700 ${s}px 'Exo 2',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; };
  // Пара гнёзд для проводов на конце комбинатора
  const plugs = (g, m, y) => { for (const [x, c] of [[.3, LOGH.r], [.7, LOGH.g]]) { const [a, b] = m.P(x, y); circ(g, a, b - .06, .115, K); circ(g, a, b - .06, .08, C.copper[0]); circ(g, a, b - .06, .045, c); } };
  const comb = (c, col) => ({
    still(g, m) { const [x, y, w, h] = m.B(.08, .12, .84, 1.76); box(g, x, y, w, h, .2, .13, c); const [u, v] = m.P(.5, 1); rr(g, u - .33, v - .3, .66, .42, .06, K); rr(g, u - .28, v - .25, .56, .32, .04, '#16231d'); plugs(g, m, 1.68); plugs(g, m, .42); const [a, b] = m.P(.5, .2); g.save(); g.translate(a, b - .06); g.rotate(m.d * Math.PI / 2); arrow(g, 0, .02, .15, K); arrow(g, 0, .015, .1, '#ffd34d'); g.restore(); },
    live(g, e, now, m) { const [u, v] = m.P(.5, 1), q = e.cc && e.cc.op || (col === '#ffb648' ? '<' : '+'); word(g, q, u, v - .085, q.length > 1 ? .2 : .32, e.on || !e.w ? col : '#4d5f52'); led(g, u + (m.vert ? .3 : .02), v + (m.vert ? .3 : .22), e.sout && e.on ? '#8dff6a' : '#3a4a3c', .045); }
  });
  L.arith = comb(C.blue, '#8dffb0'); L.decider = comb(C.yellow, '#ffb648');
  L.const_comb = {
    still(g, m) { box(g, .1, .14, .8, .76, .18, .12, C.red); rr(g, .23, .24, .54, .34, .05, K); rr(g, .27, .28, .46, .26, .03, '#16231d'); const [x, y] = m.P(.5, .1); g.save(); g.translate(x, y); g.rotate(m.d * Math.PI / 2); arrow(g, 0, .02, .13, K); arrow(g, 0, .015, .085, '#ffd34d'); g.restore(); },
    live(g, e) { const n = e.cc && e.cc.l && !e.cc.off ? e.cc.l.length : e.w ? 0 : 5; for (let k = 0; k < 8; k++) rr(g, .3 + k % 4 * .105, .315 + (k > 3 ? .11 : 0), .075, .075, .015, k < n ? '#8dff6a' : '#33463a'); }
  };
  // Два изолятора и перемычка между ними
  const posts = m => [m.P(.38, 1), m.P(1.62, 1)];
  L.power_switch = {
    still(g, m) { box(g, .12, .3, 1.76, 1.56, .34, .16, C.dark); for (const [x, y] of [[.32, .46], [1.68, .46], [.32, 1.36], [1.68, 1.36]]) { circ(g, x, y, .06, K); circ(g, x, y, .035, C.steel[0]); } for (const [x, y] of posts(m)) { circ(g, x, y, .27, K); circ(g, x, y, .22, C.brown[1]); circ(g, x - .02, y - .05, .19, C.brown[0]); circ(g, x, y - .1, .15, K); circ(g, x, y - .1, .11, C.copper[0]); } },
    live(g, e, now, m) { const [[a, b], [c, d]] = posts(m), on = e.pw, q = m.vert ? on ? c : a + (c - a) * .72 : on ? c : c + .62, w = m.vert ? on ? d : b - .72 : on ? d : b + (d - b) * .72; limb(g, a, b - .12, q, w - .12, .1, .1, K); limb(g, a, b - .12, q, w - .12, .055, .055, on ? '#ffd34d' : C.copper[1]); circ(g, a, b - .12, .1, K); circ(g, a, b - .12, .06, C.steel[0]); led(g, 1, m.vert ? 1.7 : 1.68, on ? '#8dff6a' : '#ff5a40', .06); }
  };
  L.speaker = {
    still(g) { rr(g, .24, .76, .56, .2, .08, 'rgba(20,14,8,.3)'); box(g, .28, .62, .44, .3, .12, .07, C.dark); limb(g, .5, .7, .5, .32, .08, .07, K); limb(g, .5, .7, .5, .32, .045, .04, C.steel[1]); },
    live(g, e, now) { const q = e.ring ? Math.sin(now / 28) * .025 : 0; for (const s of [-1, 1]) { g.save(); g.translate(.5 + s * .06, .32 + q); g.scale(s * .92, .92); g.beginPath(); g.moveTo(0, -.09); g.lineTo(.36, -.27); g.lineTo(.36, .27); g.lineTo(0, .09); g.closePath(); g.lineJoin = 'round'; g.lineWidth = .1; g.strokeStyle = K; g.stroke(); g.fillStyle = grad(g, 0, -.27, 0, .27, C.orange[0], C.orange[1]); g.fill(); g.beginPath(); g.ellipse(.36, 0, .07, .25, 0, 0, TAU); g.fillStyle = '#2a1408'; g.fill(); g.restore(); } circ(g, .5, .32 + q, .1, K); circ(g, .5, .32 + q, .06, e.ring ? '#fff2a0' : C.dark[0]); if (e.ring) { g.strokeStyle = 'rgba(255,220,120,.8)'; g.lineWidth = .05; const r = .55 + now / 500 % .4; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(.5, .32, r, s - .5, s + .5); g.stroke(); } } }
  };
  // Лампа светит цветом сигнала
  const plain = L.lamp.live, tint = new Set(['white', 'yellow']);
  L.lamp.live = (g, e, now, m, s) => { if (!e.on || !e.hue || tint.has(e.hue)) return plain(g, e, now, m, s); const c = HUES9[e.hue][1]; g.globalAlpha = .4; circ(g, .5, .48, .5, c); g.globalAlpha = 1; circ(g, .5, .48, .27, K); circ(g, .5, .48, .23, c); circ(g, .44, .41, .07, '#ffffffb0'); };
  const coil = c => g => { for (let k = 0; k < 4; k++) { const y = .2 - k * .13; g.beginPath(); g.ellipse(0, y, .34, .14, 0, 0, TAU); g.lineWidth = .15; g.strokeStyle = K; g.stroke(); g.lineWidth = .09; g.strokeStyle = c; g.stroke(); } g.beginPath(); g.moveTo(.33, .2); g.quadraticCurveTo(.46, .32, .3, .44); for (const [w, q] of [[.14, K], [.075, c]]) { g.lineWidth = w; g.strokeStyle = q; g.stroke(); } circ(g, .3, .43, .08, K); circ(g, .3, .43, .05, C.copper[0]); };
  GEAR.red_wire = coil(LOGH.r); GEAR.green_wire = coil(LOGH.g);
}
// Значок знакового сигнала: буква или цифра на плашке, цвет квадратом, особые знаки
function sigIcon(i) {
  return sprite('i:' + i, 0, 0, g => {
    const k = i.slice(2), h = HUES9[k], w = {each: ['✱', '#d8a21c'], any: ['∃', '#3f9a4a'], every: ['∀', '#c4432b']}[k]; rr(g, -.44, -.44, .88, .88, .14, INK); if (h) { rr(g, -.37, -.37, .74, .74, .09, h[1]); rr(g, -.37, -.37, .74, .16, .08, '#ffffff40'); return; }
    rr(g, -.38, -.38, .76, .76, .1, w ? w[1] : /\d/.test(k) ? '#4d6f86' : '#5b5e63'); g.fillStyle = '#fff'; g.font = "700 .6px 'Exo 2',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w ? w[0] : k, 0, .04);
  });
}
// ---------- провода ----------
// Провод тока цепляется к своему изолятору выключателя
function wireTop(e, to) { if (e.type !== 'power_switch') return [e.x + e.w / 2, e.y - .28]; const s = e.d % 2 ? Math.sign(to.y + to.h / 2 - e.y - 1) || 1 : Math.sign(to.x + to.w / 2 - e.x - 1) || 1; return e.d % 2 ? [e.x + 1, e.y + 1 + s * .62 - .1] : [e.x + 1 + s * .62, e.y + .9]; }
function linkEnd(e, p, c) {
  const s = c === 'r' ? -1 : 1; if (KD(e.type) === 'pole') return [e.x + e.w / 2 + s * .2, e.y - .1]; if (e.type === 'speaker') return [e.x + .5 + s * .1, e.y + .7];
  if (!logicOf(e)?.two) return [e.x + e.w / 2 + s * .12, e.y + e.h / 2 + .05]; const [x, y] = LOOK.map(e.type, e.d).P(s < 0 ? .3 : .7, p ? .42 : 1.68); return [e.x + x, e.y + y - .06];
}
function cord(g, a, b, c, w = .05) { const [ax, ay] = a, [bx, by] = b, l = Math.hypot(ax - bx, ay - by); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + .15 + l * .06, bx, by); g.lineWidth = w + .05; g.strokeStyle = 'rgba(20,14,10,.75)'; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
function drawLinks(g, x0, y0, x1, y1) {
  g.lineCap = 'round'; for (const [c, x, y, p, u, v, q] of S.links) {
    if (Math.max(x, u) < x0 - 3 || Math.min(x, u) > x1 + 3 || Math.max(y, v) < y0 - 3 || Math.min(y, v) > y1 + 3) continue; const a = plugAt(x, y), b = plugAt(u, v); if (!a || !b) continue;
    if (a === b) { const s = linkEnd(a, p, c), t = linkEnd(b, q, c), k = c === 'r' ? -.55 : .55; g.beginPath(); g.moveTo(...s); g.bezierCurveTo(s[0] + (a.d % 2 ? 0 : k), s[1] + (a.d % 2 ? k : 0), t[0] + (a.d % 2 ? 0 : k), t[1] + (a.d % 2 ? k : 0), ...t); g.lineWidth = .1; g.strokeStyle = 'rgba(20,14,10,.75)'; g.stroke(); g.lineWidth = .05; g.strokeStyle = LOGH[c]; g.stroke(); }
    else cord(g, linkEnd(a, p, c), linkEnd(b, q, c), LOGH[c]);
  }
  g.lineCap = 'butt';
}
// Провод в руке: кружками отмечено всё, к чему его можно подключить
function drawPlugs(g, vis, now, ui) {
  const c = WIRE[ui.wire], col = LOGH[c], f = ui.from; g.lineWidth = .07;
  for (const e of vis) { const L = logicOf(e); if (!L) continue; for (const p of L.two ? [0, 1] : [0]) { const [x, y] = plugXY(e, p), me = f && f.e === e && f.p === p; g.strokeStyle = me ? '#fff' : f && !me && linkWhy(f.e, f.p, e, p) ? 'rgba(255,255,255,.25)' : col; circ(g, x, y, me ? .3 + Math.sin(now / 160) * .05 : .27, 'rgba(18,16,14,.35)'); g.stroke(); if (L.two) { g.fillStyle = '#fff'; g.font = "700 .34px 'Exo 2',sans-serif"; g.textAlign = 'center'; g.fillText(p ? 'вых' : 'вх', x, y + .11, .46); } } }
  if (f && !f.e.dead) { const [x, y] = plugXY(f.e, f.p), r = wireLen(f.e); g.strokeStyle = 'rgba(255,255,255,.35)'; g.setLineDash([.3, .25]); g.beginPath(); g.arc(f.e.x + f.e.w / 2, f.e.y + f.e.h / 2, r, 0, TAU); g.stroke(); g.setLineDash([]); if (ui.wireTo) cord(g, [x, y], ui.wireTo, col, .07); }
}
