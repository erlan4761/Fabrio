'use strict';
// Постройки из объёмных моделей: картинки сняты в Blender (папка models) и лежат в img. Пока они не загрузились, видна старая рисовка из looks.js.
const MODELS = (() => {
  const v = /\?v=\d+/.exec(document.currentScript?.src || '')?.[0] || '';      // тот же номер версии, что у скрипта: новые картинки не берутся из старого кэша
  const load = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'img/' + f + v; });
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

  // ---------- первая партия ----------
  const C = 96, RAD = Math.PI / 2, up = 1 / Math.tan(52 * Math.PI / 180), api = {ready: null, belts: null};      // C — точек на клетку в листах, up — на сколько клеток вверх сдвигает высота
  // Клетка k листа с размером w×h клеток: левый верхний угол в (x, y) клеток от угла постройки
  const cell = (g, img, k, cols, w, h, x, y) => g.drawImage(img, k % cols * w * C, Math.floor(k / cols) * h * C, w * C, h * C, x, y, w, h);
  // Кадр движения: r — рамка [x, y, ширина, высота, столбцов, кадров] в точках от угла картинки
  const part = (g, img, r, k) => g.drawImage(img, k % r[4] * r[2], Math.floor(k / r[4]) * r[3], r[2], r[3], r[0] / C - .5, r[1] / C - .5, r[2] / C, r[3] / C);
  const turn = (s, v, n) => Math.floor((s * v / TAU % 1) * n);
  // Высокие постройки чуть уменьшены к нижнему краю, чтобы не закрывать то, что стоит сзади
  const fit = (g, w, h, k = .93) => { g.translate(w / 2, h + .1); g.scale(k, k); g.translate(-w / 2, -h - .1); };
  // Точка модели (x вправо, y от зрителя, z вверх, от центра) на картинке постройки, повёрнутой в сторону d
  const at = (w, h, d, x, y, z) => { const [a, b] = [[x, y], [y, -x], [-x, -y], [-y, x]][d]; return [w / 2 + a, h / 2 - b - z * up]; };
  const flick = now => .86 + .14 * Math.sin(now / 90) * Math.sin(now / 37);
  const GLOW = 'rgba(255,140,40,.55)';
  const set = (types, files, make) => Promise.all(files.map(f => load(f + '.webp'))).then(L => { make(...L); types.forEach(fresh); });
  const RUN = {'burner_rotor': [89, 48, 104, 105, 5, 10], 'lab-on': [60, 3, 319, 324, 7, 14], 'engine_h-run': [43, 36, 528, 264, 4, 16], 'engine_v-run': [63, 3, 278, 526, 4, 16], 'assembler1-run': [32, 15, 338, 319, 4, 16], 'assembler2-run': [28, 15, 352, 319, 4, 16], 'assembler3-run': [31, 4, 349, 330, 4, 16]};      // рамки кадров движения, их печатает models/sheets.py pack
  const jobs = [
    // Печи: холодная картинка и наложение с огнём
    ...[['furnace', 2, [0, .0, 1.05], [0, -.8, .24]], ['steel_furnace', 2, [0, .05, 1.1], [0, -.87, .32]], ['electric_furnace', 3, [0, 0, .95], null, .25]].map(([t, n, top, door, hi = 0]) => set([t], [t], img => {
      LOOK[t] = {
        quick: 1, still(g) { fit(g, n, n); cell(g, img, 0, 2, n + 1, n + 1 + hi, -.5, -.5 - hi); },
        live(g, e, now) {
          if (!e.on) return; g.save(); fit(g, n, n); g.globalAlpha *= flick(now); cell(g, img, 1, 2, n + 1, n + 1 + hi, -.5, -.5 - hi); g.restore();
          g.save(); fit(g, n, n); const p = at(n, n, 0, ...top); LOOK.shine(g, ...p, n === 3 ? 1 : .55, GLOW, flick(now) * .8); if (door) { LOOK.shine(g, ...at(n, n, 0, ...door), .5, GLOW, flick(now + 300)); LOOK.smoke(g, p[0], p[1] - .1, now, 3, '#cfc6b8', .9); } g.restore();
        }
      };
    })),
    // Угольный бур: 4 направления, 4 наложения с огнём, ротор
    set(['burner_drill'], ['burner_drill', 'burner_rotor'], (img, rotor) => {
      LOOK.burner_drill = {
        quick: 1, still(g, m) { fit(g, 2, 2); cell(g, img, m.d, 8, 3, 3.25, -.5, -.75); },
        live(g, e, now, m, s) {
          g.save(); fit(g, 2, 2); part(g, rotor, RUN.burner_rotor, turn(s, 1.6, 40) % 10); const f = m.d === 1 ? -1 : 1;
          if (e.on) { g.save(); g.globalAlpha *= flick(now); cell(g, img, m.d + 4, 8, 3, 3.25, -.5, -.75); g.restore(); LOOK.shine(g, ...at(2, 2, 0, .68 * f, .36, .24), .4, GLOW, flick(now)); LOOK.smoke(g, ...at(2, 2, 0, .7 * f, .68, 1.2), now, 3, '#8d857a', .8); }
          g.restore();
        }
      };
    }),
    // Автоматы: корпус, 16 кадров рук и шестерён, патрубки жидкости
    ...[1, 2, 3].map(q => { const t = 'assembler' + (q > 1 ? q : ''), f = 'assembler' + q; return set([t], [f, f + '-run'], (img, run) => {
      const R = [[1.4, -.1, 1.2, .8], [2.7, 1.2, 1.3, 1.3], [1.2, 2.7, 1.6, 1.3], [0, 1.2, 1.3, 1.3]];      // где на картинке патрубок каждой стороны
      const port = (g, k) => { const [x, y, w, h] = R[k]; g.drawImage(img, (4 + x) * C, Math.max(0, y) * C, w * C, h * C, x - .5, Math.max(0, y) - .5, w, h); };
      LOOK[t] = {
        quick: 1, still(g) { fit(g, 3, 3); cell(g, img, 0, 2, 4, 4, -.5, -.5); },
        live(g, e, now, m, s) {
          g.save(); fit(g, 3, 3); part(g, run, RUN[f + '-run'], turn(s, 1, 16));
          if (e.rec && BUILD[t].ports) { if (RECIPES[e.rec].fin) port(g, m.d); if (RECIPES[e.rec].fout) port(g, (m.d + 2) % 4); }
          if (e.rec) { const [x, y] = at(3, 3, 0, 0, .02, .83); circ(g, x, y, .47, 'rgba(18,16,14,.62)'); g.drawImage(itemIcon(e.rec), x - .42, y - .42, .84, .84); }
          g.restore();
        }
      };
    }); }),
    // Лаборатория: в работе крутятся кольца и светится шар
    set(['lab'], ['lab', 'lab-on'], (img, run) => {
      LOOK.lab = {
        quick: 1, still(g) { fit(g, 3, 3); cell(g, img, 0, 1, 4, 4, -.5, -.5); },
        live(g, e, now, m, s) { if (!e.on) return; g.save(); fit(g, 3, 3); part(g, run, RUN['lab-on'], turn(s, .9, 42) % 14); LOOK.shine(g, ...at(3, 3, 0, 0, .05, .98), .9, 'rgba(90,190,255,.4)', .75 + .25 * Math.sin(now / 160)); g.restore(); }
      };
    }),
    // Бойлер: листы для лежачего и стоячего положения, в каждом два направления и два огня
    set(['boiler'], ['boiler_h', 'boiler_v'], (h, v) => {
      const size = m => m.d & 1 ? [v, 2, 3] : [h, 3, 2];
      LOOK.boiler = {
        quick: 1, still(g, m) { const [i, a, b] = size(m); fit(g, a, b); cell(g, i, m.d >> 1, 4, a + 1, b + 1.25, -.5, -.75); },
        live(g, e, now, m) { if (!e.on) return; const [i, a, b] = size(m); g.save(); fit(g, a, b); g.save(); g.globalAlpha *= flick(now); cell(g, i, 2 + (m.d >> 1), 4, a + 1, b + 1.25, -.5, -.75); g.restore(); if (m.d !== 2) LOOK.shine(g, ...at(a, b, m.d, 0, -.8, .4), .6, GLOW, flick(now)); LOOK.smoke(g, ...at(a, b, m.d, .68, .3, 1.55), now, 4, '#a89f93'); g.restore(); }
      };
    }),
    // Паровой двигатель: маховик и шатуны, 16 кадров на оборот
    set(['engine'], ['engine_h', 'engine_h-run', 'engine_v', 'engine_v-run'], (h, hr, v, vr) => {
      LOOK.engine = {
        quick: 1, still(g, m) { const a = m.d & 1 ? 5 : 3; fit(g, a, 8 - a, .97); cell(g, m.d & 1 ? h : v, 0, 1, a + 1, 9 - a, -.5, -.5); },
        live(g, e, now, m, s) { const a = m.d & 1 ? 5 : 3; g.save(); fit(g, a, 8 - a, .97); part(g, m.d & 1 ? hr : vr, RUN[m.d & 1 ? 'engine_h-run' : 'engine_v-run'], turn(s, .5, 16)); g.restore(); }
      };
    }),
    // Турель: 24 поворота башни, между ними картинка доворачивается сама
    set(['turret'], ['turret_base', 'turret_head'], (img, head) => {
      LOOK.turret = { quick: 1, still(g) { cell(g, img, 0, 1, 3, 3, -.5, -.5); }, live(g, e) { spin(g, head, e.aim ?? -RAD, 3, 1, 1, .72 * up); } };
    }),
    set(['pole'], ['pole'], img => { LOOK.pole = {still(g) { cell(g, img, 0, 1, 2, 2, -.5, -.5); }}; }),
    set(['chest', 'iron_chest', 'steel_chest'], ['chests'], img => { ['chest', 'iron_chest', 'steel_chest'].forEach((t, k) => { LOOK[t] = {still(g) { cell(g, img, k, 3, 2, 2, -.5, -.5); }}; }); }),
    // Манипуляторы: общее основание и рука, снятая в 24 поворотах
    set(['burner_inserter', 'inserter', 'fast_inserter', 'long_inserter', 'bulk_inserter'], ['inserter_base', 'arm_burner_inserter', 'arm_inserter', 'arm_fast_inserter', 'arm_long', 'arm_bulk_inserter', 'arm_short'], (img, burner, plain, fast, long, bulk, short) => {
      const A = {burner_inserter: burner, inserter: plain, fast_inserter: fast, long_inserter: long, bulk_inserter: bulk}; Object.keys(A).forEach((t, k) => { LOOK[t] = {still(g) { cell(g, img, k, 5, 2, 2, -.5, -.5); }}; });
      drawArm = (g, e) => {
        const far = BUILD[e.type].reach && !e.short, t = e.a * e.a * (3 - 2 * e.a), a = (e.d + 1) * RAD + t * Math.PI, r = far ? 1.7 : .7, x = e.x + .5, y = e.y + .5, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r - .1;
        if (e.hold) { const n = Math.min(3, Math.ceil((e.many || 1) / 3)); for (let k = 0; k < n; k++) g.drawImage(itemIcon(e.hold), hx - .23 + k * .05, hy - .23 - k * .08, .46, .46); }
        spin(g, BUILD[e.type].reach && e.short ? short : A[e.type], a, far ? 4 : 2.2, x, y, .1);
      };
    }),
    // Лента: 8 фаз, по 12 клеток в ряду (4 направления: прямая и два поворота)
    set(['belt', 'fast_belt', 'express_belt'], ['belt0', 'belt1', 'belt2'], (...L) => {
      // край в одну точку не берём, иначе при сглаживании просвечивает соседняя клетка листа
      api.belts = (g, d, from, ph, tier, x, y, k) => g.drawImage(L[tier], (d * 3 + (from === d ? 0 : from === (d + 1) % 4 ? 1 : 2)) * C + 1, ph * C + 1, C - 2, C - 2, x, y, k, k);
    })
  ];
  // Поворотная часть под углом a (по экранным осям): ближайший из 24 снимков и небольшой доворот вокруг оси на высоте z
  function spin(g, img, a, size, x, y, z) {
    const n = 24, q = -a / TAU * n, k = Math.round(q), i = (k % n + n) % n, w = Math.round((size) * C); g.save(); g.translate(x, y - z); g.rotate((k - q) / n * TAU); g.drawImage(img, i % 6 * w, Math.floor(i / 6) * w, w, w, -size / 2, z - size / 2, size, size); g.restore();
  }
  api.ready = Promise.all([drill, ...jobs.map(j => j.catch(() => {}))]);
  return api;
})();
