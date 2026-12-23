'use strict';
// Постройки из объёмных моделей: картинки сняты в Blender (папка models) и лежат в img. Пока они не загрузились, видна старая рисовка из looks.js.
const MODELS = (() => {
  const load = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'img/' + f; });
  const fresh = t => { for (const k of [...cache.keys()]) if (k === 'i:' + t || k.startsWith(`e:${t}:`)) cache.delete(k); if (typeof pic !== 'undefined') delete pic[t]; };
  // Бур «Краб»: корпус 4×4 клетки на каждое направление (с трубами для урана и без), ротор — 12 кадров на 60 градусов
  const drill = Promise.all([load('drill.webp'), load('drill-rotor.webp')]).then(([body, rotor]) => {
    const fit = g => { g.translate(1.5, 3.1); g.scale(.93, .93); g.translate(-1.5, -3.1); };      // чуть меньше, чтобы верх не закрывал конвейер сзади
    const B = body.height, R = rotor.height, r = R / (B / 4) / 2, cy = 1.5 - .92 / Math.tan(52 * Math.PI / 180), lamp = (g, x, c) => { const y = 1.5 + 1.13 - .5 * .78; if (c[1] !== '3') { g.save(); g.globalAlpha *= .3; circ(g, x, y, .12, c); g.restore(); } circ(g, x, y, .042, c); };
    LOOK.drill = {
      quick: 1,                                    // рисуется тремя картинками, готовые кадры для дальнего вида не нужны
      still(g, m, x) { fit(g); g.drawImage(body, (m.d + (x ? 4 : 0)) * B, 0, B, B, -.5, -.5, 4, 4); },
      live(g, e, now, m, s) {
        g.save(); fit(g); const k = Math.floor((s * .4 % (TAU / 6)) / (TAU / 6) * 12); g.drawImage(rotor, k * R, 0, R, R, 1.5 - r, cy - r, r * 2, r * 2);
        lamp(g, 1.37, e.on ? '#5cf07a' : '#30332f'); lamp(g, 1.63, e.on ? '#30332f' : '#ff4a35');
        if (e.on) for (let i = 0; i < 3; i++) { const q = (now / 1700 + i / 3) % 1; g.save(); g.globalAlpha *= (1 - q) * .3; circ(g, 1.5 + (i - 1) * .35 + q * .4, cy + .1 - q * 1.1, .12 + q * .3, '#cbb591'); g.restore(); }
        g.restore();
      }
    };
    fresh('drill');
  }).catch(() => {});
  return {ready: drill};
})();
