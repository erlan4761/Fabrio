'use strict';
// Постройки из объёмных моделей: картинки сняты в Blender (папка models) и лежат в img. Пока они не загрузились, видна старая рисовка из looks.js.
const forgetIcon = t => { if (typeof pic !== 'undefined') delete pic[t]; };      // значок в меню: внутри MODELS имя pic занято
const MODELS = (() => {
  const v = /\?v=\d+/.exec(document.currentScript?.src || '')?.[0] || '';      // тот же номер версии, что у скрипта: новые картинки не берутся из старого кэша
  const load = f => picLoad(f + v).then(i => { i.box = BOX[f.replace('.webp', '')]; return i; });
  const fresh = t => { for (const k of [...cache.keys()]) if (k === 'i:' + t || k.startsWith(`e:${t}:`)) cache.delete(k); forgetIcon(t); };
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
  const C = 96, RAD = Math.PI / 2, up = 1 / Math.tan(52 * Math.PI / 180), api = {ready: null, belts: null, rail: null, car: null, me: null, foe: null, worm: null, nest: null, fallen: null, wreck: null, auto: null, gun: null};      // C — точек на клетку в листах, up — на сколько клеток вверх сдвигает высота
  // Клетка k листа с размером w×h клеток: левый верхний угол в (x, y) клеток от угла постройки
  const cell = (g, img, k, cols, w, h, x, y) => g.drawImage(img, k % cols * w * C, Math.floor(k / cols) * h * C, w * C, h * C, x, y, w, h);
  // Кадр движения: r — рамка [x, y, ширина, высота, столбцов, кадров] в точках от угла картинки
  // Кадр i плотного листа: рамки лежат в js/boxes.js, сдвиг считан от точки (x, y) на земле
  const pic = (g, img, i, x, y, k = 1) => { const b = img.box, c = b[0], j = 1 + i * 6, w = b[j + 2], h = b[j + 3]; g.drawImage(img, b[j], b[j + 1], w, h, x + b[j + 4] / c * k, y + b[j + 5] / c * k, w / c * k, h / c * k); };
  const part = (g, img, r, k, hi = 0) => g.drawImage(img, k % r[4] * r[2], Math.floor(k / r[4]) * r[3], r[2], r[3], r[0] / C - .5, r[1] / C - .5 - hi, r[2] / C, r[3] / C);
  const turn = (s, v, n) => Math.floor((s * v / TAU % 1) * n);
  // Высокие постройки чуть уменьшены к нижнему краю, чтобы не закрывать то, что стоит сзади
  const fit = (g, w, h, k = .93) => { g.translate(w / 2, h + .1); g.scale(k, k); g.translate(-w / 2, -h - .1); };
  // Точка модели (x вправо, y от зрителя, z вверх, от центра) на картинке постройки, повёрнутой в сторону d
  const at = (w, h, d, x, y, z) => { const [a, b] = [[x, y], [y, -x], [-x, -y], [-y, x]][d]; return [w / 2 + a, h / 2 - b - z * up]; };
  const flick = now => .86 + .14 * Math.sin(now / 90) * Math.sin(now / 37);
  const GLOW = 'rgba(255,140,40,.55)';
  const set = (types, files, make) => Promise.all(files.map(f => load(f + '.webp'))).then(L => { make(...L); types.forEach(fresh); });
  const RUN = {'burner_rotor': [89, 48, 104, 105, 5, 10], 'lab-on': [60, 3, 319, 324, 7, 14], 'engine_h-run': [43, 36, 528, 264, 4, 16], 'engine_v-run': [63, 3, 278, 526, 4, 16], 'assembler1-run': [32, 15, 338, 319, 4, 16], 'assembler2-run': [28, 15, 352, 319, 4, 16], 'assembler3-run': [31, 4, 349, 330, 4, 16], 'chem-run': [83, 46, 157, 123, 4, 8], 'pumpjack-run': [54, 81, 284, 222, 4, 16]};      // рамки кадров движения, их печатает models/sheets.py pack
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
      LOOK.turret = { quick: 1, still(g) { cell(g, img, 0, 1, 3, 3, -.5, -.5); }, live(g, e) { spin(g, head, e.aim ?? -RAD, 1, 1, .72 * up); } };
    }),
    set(['pole'], ['pole'], img => { LOOK.pole = {still(g) { cell(g, img, 0, 1, 2, 2, -.5, -.5); }}; }),
    set(['chest', 'iron_chest', 'steel_chest'], ['chests'], img => { ['chest', 'iron_chest', 'steel_chest'].forEach((t, k) => { LOOK[t] = {still(g) { cell(g, img, k, 3, 2, 2, -.5, -.5); }}; }); }),
    // Манипуляторы: общее основание и рука, снятая в 24 поворотах
    set(['burner_inserter', 'inserter', 'fast_inserter', 'long_inserter', 'bulk_inserter'], ['inserter_base', 'arm_burner_inserter', 'arm_inserter', 'arm_fast_inserter', 'arm_long', 'arm_bulk_inserter', 'arm_short'], (img, burner, plain, fast, long, bulk, short) => {
      const A = {burner_inserter: burner, inserter: plain, fast_inserter: fast, long_inserter: long, bulk_inserter: bulk}; Object.keys(A).forEach((t, k) => { LOOK[t] = {still(g) { cell(g, img, k, 5, 2, 2, -.5, -.5); }}; });
      drawArm = (g, e) => {
        const far = BUILD[e.type].reach && !e.short, t = e.a * e.a * (3 - 2 * e.a), a = (e.d + 1) * RAD + t * Math.PI, r = far ? 1.7 : .7, x = e.x + .5, y = e.y + .5, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r - .1;
        if (e.hold) { const n = Math.min(3, Math.ceil((e.many || 1) / 3)); for (let k = 0; k < n; k++) g.drawImage(itemIcon(e.hold), hx - .23 + k * .05, hy - .23 - k * .08, .46, .46); }
        spin(g, BUILD[e.type].reach && e.short ? short : A[e.type], a, x, y, .1);
      };
    }),
    // Лента: 8 фаз, по 12 клеток в ряду (4 направления: прямая и два поворота)
    set(['belt', 'fast_belt', 'express_belt'], ['belt0', 'belt1', 'belt2'], (...L) => {
      // край в одну точку не берём, иначе при сглаживании просвечивает соседняя клетка листа
      api.belts = (g, d, from, ph, tier, x, y, k) => g.drawImage(L[tier], (d * 3 + (from === d ? 0 : from === (d + 1) % 4 ? 1 : 2)) * C + 1, ph * C + 1, C - 2, C - 2, x, y, k, k);
    })
  ];
  // ---------- вторая партия ----------
  const liquid = e => { const n = e.nodes && e.nodes.p.net; return n && (n.water ? 'water' : n.pool > 0 ? 'steam' : n.vol > .01 ? n.liq : null); };
  const TINT = (g, x, y, r, c, a) => { g.save(); g.globalAlpha *= a; circ(g, x, y, r, c); g.restore(); };
  jobs.push(
    // Трубы: 16 сочетаний сторон, в глазке цвет жидкости
    set(['pipe'], ['pipe'], img => {
      LOOK.pipe = {still(g, m, x) { cell(g, img, x || 0, 8, 2, 2, -.5, -.5); }, live(g, e, now) { const f = liquid(e); if (!f) return; circ(g, .5, .22, .1, '#1c1a17'); circ(g, .5, .22, .07, e.nodes.p.net.mix && now % 600 < 300 ? '#ff3a20' : FLUIDS[f].c); }};
    }),
    set(['pipe_under'], ['pipe_under'], img => { LOOK.pipe_under = {still(g, m) { cell(g, img, m.d, 4, 2, 2, -.5, -.5); }}; }),
    // Спуски под землю: выезд — та же крышка, развёрнутая назад
    set(['under', 'fast_under', 'express_under'], ['hood'], img => { ['under', 'fast_under', 'express_under'].forEach((t, k) => { LOOK[t] = {still(g, m, io) { cell(g, img, k * 4 + (io === 'out' ? (m.d + 2) % 4 : m.d), 4, 2, 2.25, -.5, -.75); }}; }); }),
    set(['splitter', 'fast_splitter', 'express_splitter'], ['bridge'], img => { ['splitter', 'fast_splitter', 'express_splitter'].forEach((t, k) => { LOOK[t] = {still(g, m) { const v = m.d & 1; cell(g, img, k * 4 + m.d, 4, 3, 3, v ? -1 : -.5, v ? -.5 : -1); }}; }); }),
    set(['medium_pole'], ['poles1'], img => { LOOK.medium_pole = {still(g) { cell(g, img, 0, 1, 2, 2.25, -.5, -.75); }}; }),
    set(['big_pole', 'substation'], ['poles2'], img => { ['big_pole', 'substation'].forEach((t, k) => { LOOK[t] = {still(g) { fit(g, 2, 2); cell(g, img, k, 2, 3, 3.25, -.5, -.75); }}; }); }),
    // Цистерна: в окошке виден уровень
    set(['tank'], ['tank'], img => {
      LOOK.tank = {
        quick: 1, still(g, m) { fit(g, 3, 3); cell(g, img, m.d & 1, 2, 4, 4.25, -.5, -.75); },
        live(g, e) { const f = liquid(e); if (!f) return; const n = e.nodes.p.net, q = n.water ? 1 : Math.max(0, Math.min(1, n.vol / n.lcap)), h = .58 * up; g.save(); fit(g, 3, 3); const [x, y] = at(3, 3, 0, -.2, -1.265, .33); g.fillStyle = FLUIDS[f].c; g.fillRect(x - .1, y - h * q, .2, h * q); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - .1, y - h * q, .2, .03); g.fillRect(x - .075, y - h, .03, h); g.restore(); }
      };
    }),
    set(['pump', 'mover'], ['pumps_v', 'pumps_h'], (v, h) => {
      ['pump', 'mover'].forEach((t, k) => { LOOK[t] = {
        quick: 1, still(g, m) { const o = m.d & 1; cell(g, o ? h : v, k * 2 + (m.d >> 1), 4, o ? 3 : 2, o ? 2.25 : 3.25, -.5, -.75); },
        live(g, e) { const a = k && e.nodes ? moverEnd(e, 0) : null; if (a && a.liq) { const [x, y] = at(e.d & 1 ? 2 : 1, e.d & 1 ? 1 : 2, e.d, .2, -.42, .42); circ(g, x, y, .08, '#1c1a17'); circ(g, x, y, .055, FLUIDS[a.liq].c); } }
      }; });
    }),
    set(['refinery'], ['refinery'], img => {
      LOOK.refinery = {
        quick: 1, still(g, m) { fit(g, 5, 5, .96); cell(g, img, m.d, 5, 6, 6.25, -.5, -.75); },
        live(g, e, now) { if (!e.on) return; g.save(); fit(g, 5, 5, .96); g.save(); g.globalAlpha *= flick(now); cell(g, img, 4, 5, 6, 6.25, -.5, -.75); g.restore(); LOOK.shine(g, ...at(5, 5, 0, -1.35, -1.83, .42), .8, GLOW, flick(now)); LOOK.smoke(g, ...at(5, 5, 0, -1.75, -1, 1.85), now, 4, '#8d857a', 1.1); LOOK.smoke(g, ...at(5, 5, 0, .35, 1.1, 2.1), now + 700, 3, '#e6ded1', 1); g.restore(); }
      };
    }),
    // Химзавод: крутится мешалка, раствор цвета жидкости из рецепта
    set(['chem'], ['chem', 'chem-run'], (img, run) => {
      LOOK.chem = {
        quick: 1, still(g, m) { fit(g, 3, 3); cell(g, img, m.d & 1, 2, 4, 4, -.5, -.5); },
        live(g, e, now, m, s) {
          g.save(); fit(g, 3, 3); part(g, run, RUN['chem-run'], turn(s, .9, 24) % 8); const R = e.rec && RECIPES[e.rec], [x, y] = at(3, 3, 0, -.32, .25, .8);
          if (R) {
            const f = Object.keys(R.fout || {})[0] || Object.keys(R.fin || {})[0]; if (f) TINT(g, x, y, .62, FLUIDS[f].c, e.on ? .5 : .3);
            if (e.on) for (let k = 0; k < 5; k++) { const q = (now / 1100 + k / 5) % 1; TINT(g, x + Math.sin(k * 2.4) * .42, y + Math.cos(k * 2.4) * .4, .03 + q * .07, '#ffffff', .5 * (1 - q)); }
            circ(g, x, y, .36, 'rgba(18,16,14,.6)'); g.drawImage(itemIcon(e.rec), x - .32, y - .32, .64, .64);
          }
          g.restore();
        }
      };
    }),
    set(['pumpjack'], ['pumpjack', 'pumpjack-run'], (img, run) => {
      LOOK.pumpjack = {quick: 1, still(g, m) { fit(g, 3, 3); cell(g, img, m.d, 4, 4, 4.25, -.5, -.75); }, live(g, e, now, m, s) { g.save(); fit(g, 3, 3); part(g, run, RUN['pumpjack-run'], turn(s, .45, 16), .25); g.restore(); }};
    }),
    // Путь: щебень, шпалы и рельсы отдельными слоями, чтобы развилки складывались из простых кусков
    set(['rail'], ['rail'], img => {
      const P = {'02': 0, '13': 1, '01': 2, '12': 3, '23': 4, '03': 5};
      api.rail = (g, l) => { for (const k of [0, 1, 2]) for (const [a, b] of l) g.drawImage(img, P[a < b ? '' + a + b : '' + b + a] * 2 * C + 1, k * 2 * C + 1, 2 * C - 2, 2 * C - 2, 0, 0, 2, 2); };
    }),
    // Поезда: снимки под разными углами, между ними картинка доворачивается сама
    set(['loco', 'wagon', 'tanker'], ['loco', 'wagon', 'tanker'], (...L) => {
      const V = {loco: L[0], wagon: L[1], tanker: L[2]};
      const draw = (g, t, a, x, y) => { const n = t === 'loco' ? 32 : 16, q = -a / TAU * 32, k = Math.round(q), i = (k % n + n) % n; g.save(); g.translate(x, y); g.rotate((k - q) / 32 * TAU); pic(g, V[t], i, 0, 0); g.restore(); };
      api.car = (g, t, a, x, y) => V[t] ? (draw(g, t, a, x, y), true) : t === 'arty_wagon' && api.gun() ? (flat(g, a, x, y), true) : false;
      for (const t in V) { LOOK.cars[t] = g => { g.save(); g.translate(1.5, 1.3); g.scale(.9, .9); draw(g, t, 0, 0, 0); g.restore(); }; cache.delete('car:' + t); }
    })
  );
  // Поворотная часть под углом a (по экранным осям): ближайший из 24 снимков и небольшой доворот вокруг оси на высоте z
  function spin(g, img, a, x, y, z) {
    const n = 24, q = -a / TAU * n, k = Math.round(q); g.save(); g.translate(x, y - z); g.rotate((k - q) / n * TAU); pic(g, img, (k % n + n) % n, 0, z); g.restore();
  }
  // ---------- третья партия: персонаж, жуки, черви, гнездо, корабль ----------
  // Листы тяжёлые, поэтому грузятся, когда понадобятся: броня — когда надета, крупные жуки — когда встретились. До загрузки рисуется прежний вид
  // Лист, который минуту не был нужен, выгружается, чтобы не занимать память телефона
  const RIDE = {car: 'car', car_gun: 'car', tank_car: 'tank_car', tank_head: 'tank_car', arty_wagon: 'arty_wagon', arty_head: 'arty_wagon'};      // чей значок перерисовать, когда лист загрузился
  const got = {}, seen = {}, keep = 60000; let swept = 0;
  const lazy = n => { seen[n] = performance.now(); if (got[n] === undefined) { got[n] = null; load(n + '.webp').then(i => i.decode ? i.decode().then(() => i, () => i) : i).then(i => { got[n] = i; if (RIDE[n]) { cache.delete('car:' + RIDE[n]); fresh(RIDE[n]); } }, () => {}); } return got[n]; };
  const sweep = now => { if (now - swept < 10000) return; swept = now; for (const n in got) if (got[n] && now - seen[n] > keep) { got[n].src = ''; delete got[n]; } };
  const put = (g, n, i, x, y, k = 1) => { const img = lazy(n); if (!img) return false; pic(g, img, i, x, y, k); return true; };
  // Номер снимка для угла a и остаток, на который картинку надо довернуть
  const facing = (a, n) => { const q = a / TAU * n, k = Math.round(q); return [(k % n + n) % n, (q - k) / n * TAU]; };
  let look = 0, side = 0;
  api.me = (g, m, now, dig, armed) => {
    sweep(performance.now()); const n = 'hero-' + (worn() || 'base').replace('_armor', ''), key = BOX[n] ? n : 'hero-base', want = dig ? Math.atan2(dig.y + .5 - m.y, dig.x + .5 - m.x) : Math.atan2(m.fy, m.fx);
    look = m.look ?? want; side = m.side ?? Math.round(look / TAU * 8); const d = Math.atan2(Math.sin(want - look), Math.cos(want - look)); look = m.look = look + d * .3; const q = look / TAU * 8; if (Math.abs(((q - side) % 8 + 12) % 8 - 4) > .6) side = Math.round(q); m.side = side;      // на границе двух сторон не мигает
    const w = Math.floor((m.step || 0) / TAU * 8 + .5) % 8, row = dig ? 18 + Math.round(Math.abs(Math.sin(now / 150)) * 5) : (armed ? 9 : 0) + (m.go ? 1 + w : 0), i = row * 8 + (side % 8 + 8) % 8;
    return put(g, key, i, m.x, m.y + .1) || key !== 'hero-base' && put(g, 'hero-base', i, m.x, m.y + .1);
  };
  api.foe = (g, f, now, x, y) => {
    const n = (f.k > 3 ? 'spitter' : 'biter') + f.k % 4; if (!lazy(n)) return false; const [i, r] = facing(f.a || 0, 16), t = f.go ? Math.floor(now / 65 + f.hx * 3) % 6 : 0;
    if (S.foes.length > 40 || S.cam.z < 26) return put(g, n, t * 16 + i, x, y, FOES[f.k].r * 1.6);      // в толпе и издали доворот не виден, а без него рисуется быстрее
    g.save(); g.translate(x, y); g.rotate(r); put(g, n, t * 16 + i, 0, 0, FOES[f.k].r * 1.6); g.restore(); return true;
  };
  api.worm = (g, w, now) => {
    const lv = +w.k.slice(4) || 1, n = 'worm' + (lv - 1); if (!lazy(n)) return false; const k = [1, 1.15, 1.35, 1.6][lv - 1] * .95, [i] = facing(w.a ?? 1, 24);
    g.save(); g.translate(w.x + 1, w.y + 1.2); g.transform(1, 0, Math.sin(now / 520 + w.x) * .07, 1 + Math.sin(now / 370 + w.y) * .015, 0, 0); put(g, n, i, 0, 0, k); g.restore(); return true;
  };
  api.nest = (g, n, now) => { const p = Math.sin(now / 480 + n.x); if (!lazy('nest')) return false; g.save(); g.translate(n.x + 1.5, n.y + 2.4); g.scale(1 - p * .008, 1 + p * .016); put(g, 'nest', Math.abs(n.x * 7 + n.y * 13) % 3, 0, -.9); g.restore(); return true; };
  api.fallen = (g, c) => put(g, 'fallen', Math.floor(Math.abs(c.x * 5 + c.y * 3)) % 4, c.x, c.y);
  api.wreck = (g, x, y) => put(g, 'wreck', 0, x, y);
  // ---------- четвёртая партия: шахта, станция, светофоры, лазер, роботы, энергия, радар, маяк, стены ----------
  // Поздние постройки грузятся, когда впервые понадобились; до этого виден прежний вид
  const late = (types, files, make) => {
    let job = null; const go = () => { job = job || set(types, files, make).catch(() => {}); };
    for (const t of types) { const o = LOOK[t]; LOOK[t] = {...o, still(...a) { go(); o.still(...a); }}; if (o.live) LOOK[t].live = (...a) => { go(); o.live(...a); }; }
  };
  const whole = (g, img, i, w, h) => pic(g, img, i, w / 2, h / 2);
  // Спрайт постройки кончается в полуклетке над ней. То, что выше, дорисовывается из того же кадра
  const tops = (g, img, i, w, h) => { const b = img.box, c = b[0], j = 1 + i * 6, y = h / 2 + b[j + 5] / c, n = Math.min(b[j + 3], Math.ceil((-.5 - y) * c) + 1); if (n > 1) g.drawImage(img, b[j], b[j + 1], b[j + 2], n, w / 2 + b[j + 4] / c, y, b[j + 2] / c, n / c); };
  const simple = (t, img, i, w, h) => { LOOK[t] = {quick: 1, still(g) { whole(g, img, i, w, h); }, live(g) { tops(g, img, i, w, h); }}; };
  const INKY = '#1c1a17';
  // Значок: постройка целиком с высоким верхом, high — на сколько клеток она выше своего места. Центр значка в нуле
  const badge = (t, w, h, high, f) => { LOOK[t].icon = g => { const k = .96 / Math.max(w, h + high); g.scale(k, k); g.translate(-w / 2, (high - h) / 2); f ? f(g) : LOOK[t].still(g, LOOK.map(t, 0), 0); }; };
  late(['provider', 'storage', 'requester', 'active', 'buffer'], ['lchests'], img => ['provider', 'storage', 'requester', 'active', 'buffer'].forEach((t, k) => { simple(t, img, k, 1, 1); badge(t, 1, 1, .42); }));
  late(['solar'], ['solar'], img => { simple('solar', img, 0, 3, 3); badge('solar', 3, 3, .7); });
  late(['accumulator'], ['accumulator'], img => {
    LOOK.accumulator = {quick: 1, still(g) { whole(g, img, 0, 2, 2); }, live(g, e) {
      tops(g, img, 0, 2, 2); const q = Math.min(1, (e.charge || 0) / 5000); if (q < .01) return; const [x, y] = at(2, 2, 0, 0, -.37, .33), h = .62 * up * q, c = e.flow < -.01 ? '#ffb04a' : '#6fd8ff';
      g.fillStyle = c; g.fillRect(x - .055, y - h, .11, h); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x - .035, y - h, .025, h); if (Math.abs(e.flow || 0) > .01) LOOK.shine(g, x, y - h, .35, c, .6);
    }}; badge('accumulator', 2, 2, .7);
  });
  late(['wall'], ['walls'], img => { LOOK.wall = {quick: 1, still(g, m, x) { whole(g, img, x & 15, 1, 1); }, live(g, e) { tops(g, img, wallMask(e), 1, 1); }}; badge('wall', 1, 1, .5, g => whole(g, img, 10, 1, 1)); });
  late(['gate'], ['gates'], img => { LOOK.gate = {quick: 1, still(g, m, x) { whole(g, img, x & 3, 1, 1); }, live(g, e) { tops(g, img, gateMask(e), 1, 1); }}; badge('gate', 1, 1, .5); });
  // Светофор: линзы 0 и 2 — зелёная и красная
  late(['signal', 'chain_signal'], ['signals'], img => ['signal', 'chain_signal'].forEach((t, k) => {
    LOOK[t] = {quick: 1, still(g) { whole(g, img, k, 1, 1); }, live(g, e) {
      tops(g, img, k, 1, 1); const c = ['#5a5f5c', '#5cf07a', '#ff4a35'][e.lit || 0]; if (e.lit) { const [x, y] = at(1, 1, 0, 0, -.13, e.lit === 1 ? 1.02 : 1.48); circ(g, x, y, .085, c); circ(g, x, y, .045, '#fff'); LOOK.shine(g, x, y, .4, c, .75); }
      if (e.r) { g.save(); g.translate(.5 + DX[(e.d + 3) % 4] * .5 + DX[e.d] * .45, .6 + DY[(e.d + 3) % 4] * .5 + DY[e.d] * .45); g.rotate(e.d * RAD); arrow(g, 0, .02, .18, INKY); arrow(g, 0, 0, .12, c); g.restore(); }
    }}; badge(t, 1, 1, .95);
  }));
  // Станция: будка, плиты под путём и балка с номером над ним
  late(['station'], ['station', 'slab', 'beam'], (img, slab, beam) => {
    LOOK.station = {still(g) { whole(g, img, 0, 2, 2); }}; badge('station', 2, 2, .3);
    const side = [[-1, 0], [0, -1], [1, 0], [0, 1]], fore = [[0, -1], [1, 0], [0, 1], [-1, 0]];      // где путь и куда едет поезд, по экрану
    LOOK.stop = {
      pad(g, d) { pic(g, slab, d & 1 ? 0 : 1, 1 + side[d][0] * 2, 1 + side[d][1] * 2); }, clamps() {},
      gate(g, d, no) {
        pic(g, beam, d, 1, 1); if (!no) return; const f = d === 2 ? -.72 : .72, x = 1 + side[d][0] * 1.86 + fore[d][0] * f, y = 1 + side[d][1] * 1.86 + fore[d][1] * f + .21 - 2.42 * up;
        g.save(); g.translate(x, y); g.scale(1, 1.15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${String(no).length > 2 ? .34 : .5}px 'Exo 2',sans-serif`; g.fillStyle = '#ffc27a'; g.fillText(no, 0, .03); g.textBaseline = 'alphabetic'; g.restore();
      }
    };
  });
  late(['laser'], ['laser_base', 'laser_head'], (img, head) => {
    LOOK.laser = {quick: 1, still(g) { whole(g, img, 0, 2, 2); }, live(g, e, now) { const a = e.aim ?? -RAD; spin(g, head, a, 1, 1, 1.02 * up); if (e.on) LOOK.shine(g, 1 + Math.cos(a) * 1.13, 1 - 1.02 * up + Math.sin(a) * 1.13, .4, 'rgba(255,90,60,.9)', .6 + .25 * Math.sin(now / 170)); }};
    badge('laser', 2, 2, .65, g => { whole(g, img, 0, 2, 2); spin(g, head, -.55, 1, 1, 1.02 * up); });
  });
  late(['radar'], ['radar_base', 'radar_head'], (img, head) => { LOOK.radar = {quick: 1, still(g) { whole(g, img, 0, 3, 3); }, live(g, e, now, m, s) { spin(g, head, s * .35 - .9, 1.5, 1.5, 1.2 * up); }}; badge('radar', 3, 3, 1.15, g => { whole(g, img, 0, 3, 3); spin(g, head, 1.05, 1.5, 1.5, 1.2 * up); }); });
  // Маяк: светится, когда в нём есть модули и ток; цветные пластины показывают модули
  late(['beacon'], ['beacon'], img => {
    LOOK.beacon = {quick: 1, still(g) { whole(g, img, 0, 3, 3); }, live(g, e, now) {
      const l = e.mods || [], hue = q => !q ? '#23282a' : q[0] === 's' ? '#4aa3ff' : q[0] === 'e' ? '#63d86a' : '#ff8a3a'; tops(g, img, 0, 3, 3);
      if (e.on && l.length) { g.save(); g.globalAlpha *= .75 + .25 * Math.sin(now / 260); whole(g, img, 1, 3, 3); g.restore(); const [x, y] = at(3, 3, 0, 0, 0, 1.95); for (let k = 0; k < 2; k++) { const q = (now / 1800 + k / 2) % 1; g.save(); g.globalAlpha *= (1 - q) * .55; g.strokeStyle = hue(l[0]); g.lineWidth = .07; circ(g, x, y, .35 + q * 1.1); g.stroke(); g.restore(); } }
      [-.32, .32].forEach((q, k) => { const [x, y] = at(3, 3, 0, q, -1.12, .53); rr(g, x - .12, y - .09, .24, .18, .03, hue(l[k])); });
    }}; badge('beacon', 3, 3, .65, g => { whole(g, img, 0, 3, 3); whole(g, img, 1, 3, 3); });
  });
  // Роботы: 8 сторон, два положения винтов
  const path = new WeakMap();
  const drone = (g, k, a, now, x, y, s = 1) => put(g, 'bots', (k === 'logi_bot' ? 0 : 16) + (Math.floor(now / 40) & 1) * 8 + facing(a, 8)[0], x, y, s);
  api.bot = (g, b, now, y) => { let p = path.get(b); if (!p) path.set(b, p = {x: b.x, y: b.y, a: 1.2}); const dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy > .0004) { p.a = Math.atan2(dy, dx); p.x = b.x; p.y = b.y; } return drone(g, b.k, p.a, now, b.x, y, .95); };
  // База: люк открывается, когда рядом робот; свободные роботы стоят на зарядке
  late(['roboport'], ['roboport'], img => {
    const hatch = new WeakMap();
    LOOK.roboport = {quick: 1, still(g) { whole(g, img, 0, 4, 4); }, live(g, e, now) {
      const x = 2, y = 2 - 1.17 * up; let o = hatch.get(e) || 0; const near = e.on && S.bots.some(b => Math.abs(b.x - e.x - 2) < 1.8 && Math.abs(b.y - e.y - 2) < 1.8); o = Math.max(0, Math.min(1, o + (near ? .08 : -.03))); if (e.bag || o) hatch.set(e, o);
      const k = Math.round(o * 4); if (k) { pic(g, img, k, 2, 2); LOOK.shine(g, x, y, .5 + o * .5, 'rgba(110,240,215,.7)', .5 + .3 * o); } tops(g, img, 0, 4, 4);
      if (e.bag) { if (e.bag.logi_bot > 0) drone(g, 'logi_bot', 1.2, 0, .6, 3.4 - .85 * up, .95); if (e.bag.build_bot > 0) drone(g, 'build_bot', 1.9, 0, 3.4, .6 - .85 * up, .95); }
      if (e.on && now % 1200 < 600) LOOK.shine(g, 3.62, 1.9 - 2.64 * up, .25, '#ff6a4a', .9);
    }}; badge('roboport', 4, 4, .3);
  });
  // Шахта: корпус, руки и башня по четвертям; корабль поднимается из ствола по мере сборки
  const LIMB = [[-3.35, 3.05, 6, .9], [3.35, 3.05, -6, .5], [-3.35, -3.05, -9, .3], [3.35, -3.05, 9, .6]];      // те же числа, что ARMS в models/wave4.py
  late(['silo'], ['silo', 'rocket'], (img, ship) => {
    LOOK.silo = {quick: 1, still(g) { whole(g, img, 0, 9, 9); }, live(g, e, now, m, s) {
      const go = e.on && e.launch === undefined, f = Math.floor((s * .9 / TAU % 1) * 6), q = Math.min(1, (e.parts || 0) / PARTS), quad = k => pic(g, img, 1 + f * 4 + k, 4.5, 4.5);
      quad(0); quad(1);
      if (q && e.launch === undefined) { g.save(); g.beginPath(); g.rect(0, -4, 9, 7.68); g.arc(4.5, 3.68, 2.57, 0, Math.PI); g.clip(); if (!put(g, 'rocket', 0, 4.5, 4.5 + (1 - q) * 7.7)) { g.translate(4.5, 6.2 + (1 - q) * 7.4); rocketShape(g); } g.restore(); }
      quad(2); quad(3);
      if (go) LIMB.forEach(([x, y, a, b], k) => { if (Math.sin(now / 90 + k * 2.3) * Math.sin(now / 410 + k * 1.7) < .25) return; const t = f / 6 * TAU + k * 1.7, w = Math.atan2(-y, -x) + (a + 11 * Math.sin(t)) * Math.PI / 180, [u, v] = at(9, 9, 0, x + Math.cos(w) * 2.27, y + Math.sin(w) * 2.27, 1.17 + (b + .3 * Math.cos(t)) * .5); LOOK.shine(g, u, v, .5, '#fff3b0'); circ(g, u, v, .07, '#fff'); });
      rr(g, 2.7, 8.6, 3.6, .2, .06, INKY); rr(g, 2.74, 8.64, Math.max(.04, 3.52 * q), .12, .04, q >= 1 ? '#8fd66a' : '#f0862e');
    }}; badge('silo', 9, 9, .9, g => { whole(g, img, 0, 9, 9); pic(g, ship, 0, 4.5, 4.5); });
  });
  api.rocket = g => put(g, 'rocket', 0, 0, -1.7);
  // Старт: мягкий дым вокруг шахты и огонь из сопел. t — секунд с начала, ноль огня — место rocketShape
  const puff = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.55, `rgba(${c},${a * .6})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  api.blast = (g, x, y, t) => { if (!lazy('rocket')) return false; const far = Math.max(0, 1 - (t - 6) / 4); if (far) for (let k = 0; k < 34; k++) { const q = (t * .6 + k / 34) % 1, a = k * 2.4; if (t < q) continue; puff(g, x + Math.cos(a) * q * 6, y + Math.sin(a) * q * 2.8, .9 + q * 2.1, k % 3 ? '214,205,190' : '150,140,128', (1 - q) * .75 * far); } return true; };
  api.jets = (g, f, now) => {
    if (!lazy('rocket')) return false; if (f <= 0) return true; g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, y, k] of [[0, -1.05, 1.3], [-.81, -.9, 1], [.81, -.9, 1]]) { const h = (2.6 + .35 * Math.sin(now / 23 + x * 9)) * f * k; for (const [w, l, c] of [[.34, 1, '255,96,24'], [.22, .72, '255,170,60'], [.12, .45, '255,244,205']]) { const q = g.createLinearGradient(0, y, 0, y + h * l); q.addColorStop(0, `rgba(${c},.95)`); q.addColorStop(.5, `rgba(${c},.55)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x - w * k * .7, y); g.quadraticCurveTo(x - w * k * 1.5, y + h * l * .4, x, y + h * l); g.quadraticCurveTo(x + w * k * 1.5, y + h * l * .4, x + w * k * .7, y); g.fill(); } }
    puff(g, 0, -.4, 2.2 * f, '255,150,60', .4); g.restore(); return true;
  };
  // ---------- пятая партия: атом, огнемёт, артиллерия, машина, танк, лампа, динамик, мина ----------
  const heat = e => e.hn ? Math.max(0, Math.min(1, (e.hn.T - 120) / 700)) : 0, fade = (g, a, f) => { g.save(); g.globalAlpha *= a; f(); g.restore(); };
  late(['reactor'], ['reactor'], img => {
    LOOK.reactor = {quick: 1, still(g) { whole(g, img, 0, 5, 5); }, live(g, e, now) {
      tops(g, img, 0, 5, 5); const q = heat(e), [x, y] = at(5, 5, 0, 0, 0, 1.5); if (e.on) fade(g, .85 + .15 * Math.sin(now / 300), () => whole(g, img, 1, 5, 5));
      if (q) for (const [a, b] of [[-1.35, -2.4], [1.35, -2.4], [-2.4, -1.35], [2.4, -1.35], [-2.4, 1.35], [2.4, 1.35]]) LOOK.shine(g, ...at(5, 5, 0, a, b, .3), .3, 'rgba(255,130,50,.6)', q); if (e.on) LOOK.shine(g, x, y, 1.9, 'rgba(120,255,70,.4)', .6 + .15 * Math.sin(now / 300));
    }}; badge('reactor', 5, 5, .9, g => { whole(g, img, 0, 5, 5); whole(g, img, 1, 5, 5); });
  });
  late(['heat_pipe'], ['heat_pipe'], img => {
    LOOK.heat_pipe = {quick: 1, still(g, m, x) { whole(g, img, x & 15, 1, 1); }, live(g, e) { const q = heat(e); if (!q) return; const y = .5 - .37 * up; circ(g, .5, y, .13, `rgba(255,${Math.round(90 + 140 * q)},${Math.round(40 + 90 * q)},${.35 + .65 * q})`); LOOK.shine(g, .5, y, .42, 'rgba(255,140,50,.6)', q); }};
    badge('heat_pipe', 1, 1, 0, g => whole(g, img, 10, 1, 1));
  });
  // Теплообменник: рёбра раскаляются вместе с теплотрубой
  late(['exchanger'], ['exchanger'], img => {
    LOOK.exchanger = {quick: 1, still(g, m) { whole(g, img, m.d, m.W, m.H); }, live(g, e, now, m) { tops(g, img, m.d, m.W, m.H); const q = heat(e); if (q) fade(g, q * (.92 + .08 * Math.sin(now / 240)), () => whole(g, img, 4 + m.d, m.W, m.H)); }}; badge('exchanger', 3, 2, .3);
  });
  // Турбина: у лежачей и стоячей по корпусу и пять положений лопаток
  late(['turbine'], ['turbine'], img => {
    LOOK.turbine = {quick: 1, still(g, m) { whole(g, img, (m.d & 1) * 6, m.W, m.H); }, live(g, e, now, m, s) { const i = (m.d & 1) * 6, k = Math.floor(s * 1.2) % 6; if (k > 0) whole(g, img, i + k, m.W, m.H); tops(g, img, i, m.W, m.H); }};
    badge('turbine', 5, 3, .2, g => whole(g, img, 6, 5, 3));
  });
  late(['centrifuge'], ['centrifuge'], img => {
    LOOK.centrifuge = {quick: 1, still(g) { whole(g, img, 0, 3, 3); }, live(g, e, now, m, s) {
      tops(g, img, 0, 3, 3); if (e.on) { whole(g, img, 1 + turn(s, 2, 8), 3, 3); for (const a of [90, 210, 330]) LOOK.shine(g, ...at(3, 3, 0, Math.cos(a / 180 * Math.PI) * .68, Math.sin(a / 180 * Math.PI) * .68, 1.2), .6, 'rgba(120,255,70,.4)', .6 + .2 * Math.sin(now / 200 + a)); }
      if (e.rec) { const [x, y] = at(3, 3, 0, 0, -.5, 1); circ(g, x, y, .42, 'rgba(18,16,14,.66)'); g.drawImage(itemIcon(e.rec), x - .38, y - .38, .76, .76); }
    }}; badge('centrifuge', 3, 3, .75, g => { whole(g, img, 0, 3, 3); whole(g, img, 1, 3, 3); });
  });
  late(['flame_turret'], ['flame_base', 'flame_head'], (img, head) => {
    const gun = (g, m, a) => { const [x, y] = at(m.W, m.H, m.d, 0, .55, 0); spin(g, head, a, x, y, up); return [x + Math.cos(a) * 1.22, y - up + Math.sin(a) * 1.22]; };
    LOOK.flame_turret = {quick: 1, still(g, m) { whole(g, img, m.d, m.W, m.H); }, live(g, e, now, m) { tops(g, img, m.d, m.W, m.H); const [x, y] = gun(g, m, e.aim ?? (m.d - 1) * RAD); if (e.on) LOOK.shine(g, x, y, .6, 'rgba(255,170,60,.95)', .8 + Math.sin(now / 40) * .2); }};
    badge('flame_turret', 2, 3, 1, g => { whole(g, img, 0, 2, 3); gun(g, {W: 2, H: 3, d: 0}, -1); });
  });
  // Орудие: одно на турель и вагон; при выстреле откатывается назад. x, y — земля под осью, z — высота оси, k — размер
  const cannon = (g, img, e, a, x, y, z, k) => {
    const b = Math.min(1, Math.max(0, ((e.cd || 0) - 2.6) / .75)) * .24 * k, q = -a / TAU * 24, i = Math.round(q);
    g.save(); g.translate(x - Math.cos(a) * b, y - z - Math.sin(a) * b); g.scale(k, k); g.rotate((i - q) / 24 * TAU); pic(g, img, (i % 24 + 24) % 24, 0, 1.18 * up); g.restore();
  };
  late(['arty'], ['arty_base', 'arty_head'], (img, head) => {
    LOOK.arty = {quick: 1, still(g) { whole(g, img, 0, 3, 3); }, live(g, e) { cannon(g, head, e, e.aim ?? -RAD / 2, 1.5, 1.5, 1.18 * up, 1); }}; badge('arty', 3, 3, 1.5, g => { whole(g, img, 0, 3, 3); cannon(g, head, {}, -.8, 1.5, 1.5, 1.18 * up, 1); });
  });
  api.gun = () => { const a = lazy('arty_wagon'), b = lazy('arty_head'); return !!(a && b); };
  const flat = (g, a, x, y) => { const q = -a / TAU * 32, k = Math.round(q); g.save(); g.translate(x, y); g.rotate((k - q) / 32 * TAU); put(g, 'arty_wagon', (k % 16 + 16) % 16, 0, 0); g.restore(); };
  // Машина и танк: корпус в 32 поворотах, оружие отдельно в 24, водитель в 16. a — куда смотрит нос, aim — оружие относительно носа
  api.auto = (g, k, x, y, a, aim, me, v = 0, now = 0) => {
    if (k !== 'car' && k !== 'tank_car') return false; const tank = k === 'tank_car', arms = tank ? 'tank_head' : 'car_gun', A = lazy(k), B = lazy(arms); if (!A || !B) return false;
    if (Math.abs(v) > 1) y += Math.sin(now / 45) * (tank ? .008 : .014); const q = -a / TAU * 32, i = Math.round(q); g.save(); g.translate(x, y); g.rotate((i - q) / 32 * TAU); pic(g, A, (i % 32 + 32) % 32, 0, 0); g.restore();
    const w = a + aim, u = Math.cos(a), t = Math.sin(a), o = tank ? -.08 : -.25, gx = x + u * o, gy = y + t * o, man = (px, py, r) => { put(g, 'driver', facing(-r, 16)[0], px, py); };
    if (me && !tank) man(x - u * .3, y - t * .3 - .62 * up, a); spin(g, B, w, gx, gy - (tank ? .94 : 1.07) * up, 0); if (me && tank) man(gx - Math.cos(w) * .18 + Math.sin(w) * .14, gy - Math.sin(w) * .18 - Math.cos(w) * .14 - 1.4 * up, w); return true;
  };
  for (const k of ['car', 'tank_car']) { const o = LOOK.autos[k]; LOOK.autos[k] = (g, aim, me) => { if (!api.auto(g, k, 0, k === 'car' ? .2 : .1, 0, aim, me)) o(g, aim, me); }; }
  { const o = LOOK.cars.arty_wagon, f = LOOK.gunOf; LOOK.cars.arty_wagon = g => { if (!api.gun()) return o(g); g.save(); g.translate(1.5, 1.3); g.scale(.9, .9); flat(g, 0, 0, 0); g.restore(); }; LOOK.gunOf = (g, c, x, y, a) => api.gun() ? cannon(g, got.arty_head, c, a, x, y + .9, 1.215 * up, .63) : f(g, c, x, y, a); }
  late(['lamp'], ['lamp'], img => {
    LOOK.lamp = {quick: 1, still(g) { whole(g, img, 0, 1, 1); }, live(g, e) {
      tops(g, img, 0, 1, 1); if (!e.on) return; whole(g, img, 1, 1, 1); const y = .5 - .62 * up, c = e.hue && !/white|yellow/.test(e.hue) ? HUES9[e.hue][1] : null; if (c) { circ(g, .5, y, .19, c); circ(g, .44, y - .07, .06, '#ffffffb0'); } LOOK.shine(g, .5, y, .65, c || 'rgba(255,225,140,.75)', c ? .5 : .8);
    }}; badge('lamp', 1, 1, .3, g => { whole(g, img, 0, 1, 1); whole(g, img, 1, 1, 1); });
  });
  late(['speaker'], ['speaker'], img => {
    LOOK.speaker = {quick: 1, still(g) { whole(g, img, 0, 1, 1); }, live(g, e, now) { tops(g, img, 0, 1, 1); if (!e.ring) return; const y = .5 - .96 * up, r = .55 + now / 500 % .4; g.strokeStyle = 'rgba(255,220,120,.85)'; g.lineWidth = .05; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(.5, y, r, s - .5, s + .5); g.stroke(); } }}; badge('speaker', 1, 1, .5);
  });
  late(['landmine'], ['landmine'], img => {
    LOOK.landmine = {quick: 1, still(g) { whole(g, img, 0, 1, 1); }, live(g, e, now) { const ok = (e.arm || 0) >= 60, y = .5 - .25 * up; if (ok && now % 1000 >= 500) return; const c = ok ? '#ff4a2a' : '#ffd34d'; circ(g, .5, y, .055, c); LOOK.shine(g, .5, y, .25, c, .7); }}; badge('landmine', 1, 1, 0);
  });
  jobs.push(...['hero-base', 'wreck'].map(n => load(n + '.webp').then(i => { got[n] = i; seen[n] = performance.now(); })));
  api.ready = Promise.all([drill, ...jobs.map(j => j.catch(() => {}))]);
  return api;
})();
