'use strict';
// Книга чертежей: страницы завода от шестерёнок до ракеты, разметка места под него и перенос чертежей из Factorio. Без рисования и интерфейса.
// Сами чертежи лежат в js/bookdata.js, их собирает программа tools/book.js.
const CHAPTERS = [
  ['Подготовка', ['mine', 'smelter', 'steam', 'labs']],
  ['Завод: ставьте по порядку', ['gear', 'circuit', 'mall1', 'red', 'green', 'mall2', 'engine', 'oil', 'adv', 'blue', 'circuit2', 'purple', 'robot', 'proc', 'lds', 'yellow', 'bots', 'fuel', 'silo', 'black']],
  ['Дополнительно', ['sun', 'guard', 'beton']]
];
const FACTORY = CHAPTERS[1][1];
const PAGES = {
  mine: ['Буровая', '12 буров на одну ленту, 6 руды в секунду. Поставьте на руду: буры, под которыми руды нет, пропустятся. Можно продолжать вверх такими же.'],
  smelter: ['Плавильня', 'Снизу руда и уголь, сверху плиты: 7 в секунду, а со стальными печами 13. Годится и для меди, и для кирпича. Для стали пустите вместо руды железные плиты.'],
  steam: ['Паровая станция', '10 бойлеров и 20 двигателей, 18 МВт. Слева подведите воду от берегового насоса и ленту с углём. Всему заводу нужно несколько таких станций.'],
  labs: ['Лаборатории', '12 лабораторий. Встают слева под началом шины, колбы всех цветов приходят сами.'],
  gear: ['1. Начало шины и шестерёнки', 'Сюда снизу приходят восемь лент: две железа, две меди, сталь, уголь, камень и кирпич. Значки показывают, где какая. Начать можно с железа и меди.'],
  circuit: ['2. Зелёные схемы', 'До 3 схем в секунду, а после улучшения автоматов до 5.'],
  mall1: ['3. Склад: ленты и машины', 'Конвейеры, туннели, разделители, манипуляторы, автоматы, буры и лаборатории в сундуках. Берите отсюда всё для следующих страниц.'],
  red: ['4. Красная наука', 'Красная колба каждые 2 секунды.'],
  green: ['5. Зелёная наука', 'Зелёная колба каждые 2 секунды. Манипуляторы и ленты для неё делаются тут же.'],
  mall2: ['6. Склад: сталь и нефть', 'Автоматы 2, подземные трубы, химзаводы, вышки, стальные сундуки, цистерны, средние столбы, стальные печи, стены и патроны.'],
  engine: ['7. Моторы', 'Моторы для синей науки и роботов.'],
  oil: ['8. Нефть', 'Справа подведите воду и сырую нефть. Делает пластик, серу, кислоту и смазку. После исследования полной переработки сама перейдёт на неё.'],
  adv: ['9. Красные схемы', 'До 1,5 красной схемы в секунду.'],
  blue: ['10. Синяя наука', 'Синяя колба примерно каждые 3 секунды.'],
  circuit2: ['11. Ещё зелёные схемы', 'До 7 схем в секунду: они нужны синим схемам.'],
  purple: ['12. Фиолетовая наука', 'Рельсы, электропечи и модули делаются тут же.'],
  robot: ['13. Батареи и каркасы роботов', 'Батареи, электромоторы и каркасы. Берёт кислоту и смазку с восьмой страницы.'],
  proc: ['14. Синие схемы', 'Синяя схема каждые 3–4 секунды.'],
  lds: ['15. Лёгкие конструкции', 'Одна конструкция каждые 4 секунды.'],
  yellow: ['16. Жёлтая наука', 'Собирает колбы из конструкций, синих схем и каркасов.'],
  bots: ['17. Склад: роботы и модули', 'Строительные и логистические роботы, сундуки для них, модули скорости и продуктивности.'],
  fuel: ['18. Ракетное топливо', 'Твёрдое топливо и ракетное топливо из лёгкой нефти.'],
  silo: ['19. Ракетная шахта', 'Конструкции, синие схемы и топливо приходят сами. Когда соберётся 100 частей, откройте шахту и запускайте. Потом она начнёт следующую ракету.'],
  black: ['20. Военная наука', 'Для ракеты не нужна. Открывает сильное оружие.'],
  sun: ['Солнечное поле', '24 панели и 18 аккумуляторов: около 1 МВт днём и ночью.'],
  guard: ['Оборона', 'Стена и четыре турели. Слева подведите ленту с патронами. Поверните чертёж стеной к жукам.'],
  beton: ['Бетон для шахты', 'Положите в верхний сундук 500 кирпичей, в нижний 100 железной руды и подведите воду: выйдет 1000 бетона на ракетную шахту.']
};

// ---------- страницы ----------
const bookPrints = new Map();
// Постройки страницы в координатах завода: шина идёт вверх, начало в нуле
function rawPage(id) {
  const D = BOOKDATA[id], l = [], at = new Map();
  for (const [type, d, more, q] of D.g) for (let k = 0; k < q.length; k += type === 'belt' ? 3 : 2) for (let n = 0; n < (type === 'belt' ? q[k + 2] : 1); n++) { const e = {type, d, x: q[k] + DX[d] * n, y: q[k + 1] + DY[d] * n, ...(KD(type) === 'under' ? {io: 'in'} : {}), ...(more || {})}; at.set(K(e.x, e.y), l.length); l.push(e); }
  return {l, links: (D.w || []).map(([c, x, y, u, v]) => [c, at.get(K(x, y)), 0, at.get(K(u, v)), 0]), ins: (D.ins || []).map(([i, x, y, d]) => ({i, x, y, d}))};
}
function bookPrint(id) {
  if (bookPrints.has(id)) return bookPrints.get(id); const r = rawPage(id), a = Math.min(...r.l.map(e => e.x)), b = Math.min(...r.l.map(e => e.y)), p = normal(r.l);
  if (r.links.length) p.links = r.links; p.ins = r.ins.map(q => ({...q, x: q.x - a, y: q.y - b})); p.name = PAGES[id][0]; p.book = id; bookPrints.set(id, p); return p;
}
// Чего не хватает в науке, чтобы страница заработала целиком
function pageLocks(p) { const r = new Set(); for (const e of p.l) for (const i of [e.type, e.rec]) if (i && !unlocked(i)) r.add(LOCK[i]); return [...r]; }

// ---------- отложенный рецепт ----------
// Рецепт из чертежа, который ещё не изучен, ждёт своей науки
function wakeRecipes() { for (const e of S.ents) if (e.will && canMake(e.type, e.will)) { setRecipe(e, e.will); delete e.will; } }

// ---------- разметка завода на карте ----------
// S.base: {x, y, r, off}. r — сколько раз повернуть на четверть, off — зазоры под страницами, чтобы обойти воду
const spinCell = (r, x, y, w, h) => { for (; r > 0; r--) [x, y, w, h] = [-(y + h), x, h, w]; return [x, y]; };
const gapUnder = (B, id) => (B.off || {})[id] || 0;
function liftOf(B, id) { let s = 0; for (const q of FACTORY) { s += gapUnder(B, q); if (q === id) return s; } return 0; }
// Продолжить шину через зазор под страницей: ленты, трубы и столбы
function bridge(id, n) {
  const l = [], k = FACTORY.indexOf(id); if (!n || !k) return l; const low = rawPage(FACTORY[k - 1]).l, me = rawPage(id).l, top = BOOKDATA[FACTORY[k - 1]].y[0], bot = BOOKDATA[id].y[1];
  for (const e of low) if (e.y === top && e.x >= 0 && e.x < BOOKBUS && e.x % 3 === 0 && (e.type === 'belt' && e.d === 0 || e.type === 'pipe')) for (let j = 1; j <= n; j++) l.push({type: e.type, d: 0, x: e.x, y: bot + j});
  for (const e of me) if (e.y === bot && e.x < -1 && e.type === 'belt' && e.d === 2) for (let j = 1; j <= n; j++) l.push({type: 'belt', d: 2, x: e.x, y: bot + j});
  const isP = e => KD(e.type) === 'pole', from = low.filter(isP).map(e => [e.x, e.y + n]), to = me.filter(isP), R = 7, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= R; let q = from.map(c => ({c, p: null})), seen = new Set(), end = null;
  for (let i = 0; i < q.length && !end; i++) {
    const v = q[i]; if (to.some(e => near(v.c, [e.x, e.y]))) { end = v; break; }
    for (let y = bot + n; y > bot; y--) for (let x = BOOKBUS + 1; x < BOOKBUS + 26; x++) { const key = K(x, y); if (!seen.has(key) && near(v.c, [x, y])) { seen.add(key); q.push({c: [x, y], p: v}); } }
  }
  for (let v = end; v && v.p; v = v.p) l.push({type: 'pole', d: 0, x: v.c[0], y: v.c[1]}); return l;
}
// Страница на своём месте по разметке: чертёж и левый верхний угол на карте
function planned(id, B = S.base) {
  const raw = rawPage(id), l = raw.l.concat(bridge(id, gapUnder(B, id))), up = liftOf(B, id);
  const move = (e, w, h) => { const [x, y] = spinCell(B.r, e.x, e.y - up, w, h); return {...e, x: B.x + x, y: B.y + y}; };
  const m = l.map(e => { const q = move(e, ...dims(e.type, e.d)); q.d = BUILD[e.type].dir ? (e.d + B.r) % 4 : 0; return q; }), a = Math.min(...m.map(e => e.x)), b = Math.min(...m.map(e => e.y)), p = normal(m);
  if (raw.links.length) p.links = raw.links; p.ins = raw.ins.map(q => { const v = move(q, 1, 1); return {i: q.i, x: v.x - a, y: v.y - b, d: (q.d + B.r) % 4}; }); p.name = PAGES[id][0]; p.book = id; return {p, x: a, y: b};
}
const pageBoxes = new Map();
function pageBox(id) { if (!pageBoxes.has(id)) { const l = rawPage(id).l; pageBoxes.set(id, [Math.min(...l.map(e => e.x)), Math.min(...l.map(e => e.y)), Math.max(...l.map(e => e.x + dims(e.type, e.d)[0])), Math.max(...l.map(e => e.y + dims(e.type, e.d)[1]))]); } return pageBoxes.get(id); }
// Прямоугольник страницы на карте: [x, y, ширина, высота]
function boxOnMap(id, B = S.base) { const [a, b, c, d] = pageBox(id), w = c - a, h = d - b, [x, y] = spinCell(B.r, a, b - liftOf(B, id), w, h); return [B.x + x, B.y + y, B.r & 1 ? h : w, B.r & 1 ? w : h]; }
// Сколько насыпи нужно под постройки
function wetUnder(l, x, y) { const r = []; for (const e of l) { const [w, h] = dims(e.type, e.d); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (tile(x + e.x + i, y + e.y + j).water) r.push([x + e.x + i, y + e.y + j]); } return r; }
// Найти ровное место рядом с (px, py): карта сжимается в клетки 4 на 4, страницы ставятся одна над другой, где мешает вода — с зазором
function findBase(px, py) {
  const G = 4, R = 420, N = R * 2 / G, X = Math.floor(px / G) * G - R, Y = Math.floor(py / G) * G - R, cost = new Float32Array(N * N), add = (x, y, r, v) => { for (let j = Math.max(0, Math.floor((y - r - Y) / G)); j <= Math.min(N - 1, (y + r - Y) / G); j++) for (let i = Math.max(0, Math.floor((x - r - X) / G)); i <= Math.min(N - 1, (x + r - X) / G); i++) cost[j * N + i] = Math.max(cost[j * N + i], v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (waterField(X + i * G + 2, Y + j * G + 2) > -.02) cost[j * N + i] = 16;
  // Обрывы: перепад высоты между углами клетки. Лучше обойти, а что останется под страницей, уберёт clearCliffs
  if (S.cliffs && gen('cliff')) { let row = null; for (let j = 0; j <= N; j++) { const now = Array.from({length: N + 1}, (_, i) => highAt(X + i * G, Y + j * G)); if (row) for (let i = 0; i < N; i++) if ((now[i] !== now[i + 1] || row[i] !== row[i + 1] || now[i] !== row[i]) && [0, 1, 2, 3].some(q => cliffy(X + i * G + (q & 1) * 3, Y + j * G - G + (q >> 1) * 3))) cost[(j - 1) * N + i] = Math.max(cost[(j - 1) * N + i], 5); row = now; } }
  for (const p of start.slice(0, 4)) add(p.x, p.y, p.r + 1, 8); for (let b = Math.floor(Y / CELL) - 1; b <= (Y + R * 2) / CELL; b++) for (let a = Math.floor(X / CELL) - 1; a <= (X + R * 2) / CELL; a++) { const p = patch(a, b); if (p) add(p.x, p.y, p.r, 3); }
  for (const n of S.nests) add(n.x + 2, n.y + 2, 14, 60); for (const e of S.ents) add(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, 40); if (S.wreck) add(0, -2, 4, 40);
  const top = FACTORY.map(id => { const [a, b, c] = pageBox(id); return [Math.ceil((c + 8) / G), BOOKDATA[id].y[1] - BOOKDATA[id].y[0] + 1]; }), bus = Math.ceil((BOOKBUS + 10) / G), wide = Math.max(...top.map(q => q[0])), all = top.reduce((s, q) => s + q[1], 0); let best = null;
  for (let r = 0; r < 4; r++) {
    // a — поперёк шины, b — вдоль неё, начало в левом нижнем углу завода
    const M = N + 1, P = new Float64Array(M * M), look = (a, b) => r === 0 ? cost[(N - 1 - b) * N + a] : r === 1 ? cost[a * N + b] : r === 2 ? cost[b * N + N - 1 - a] : cost[(N - 1 - a) * N + N - 1 - b];
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) P[(b + 1) * M + a + 1] = look(a, b) + P[b * M + a + 1] + P[(b + 1) * M + a] - P[b * M + a];
    const sum = (a, b, c, d) => { b = Math.min(N, b); d = Math.min(N, d); return P[d * M + c] - P[b * M + c] - P[d * M + a] + P[b * M + a]; };
    for (let a = 0; a + wide <= N; a += 2) for (let b0 = 12; b0 * G + all < N * G; b0 += 2) {
      const mid = [a * G + wide * G / 2 - R, b0 * G + all / 2 - R]; let c = Math.hypot(...mid) * .6 + sum(a, b0 - 11, a + 3, b0) * 3, y = b0 * G; const off = {}; if (best && c >= best.c) continue;
      for (let k = 0; k < top.length; k++) { const [w, h] = top[k]; let bc = 1e9, bg = 0; for (let g = 0; g <= (k ? 6 : 0); g++) { const f = Math.floor((y + g * G) / G), v = sum(a, f, a + w, Math.ceil((y + g * G + h) / G)) * 3 + (g ? sum(a, Math.floor(y / G), a + bus, f) * 3 + g * 5 : 0); if (v < bc) { bc = v; bg = g; } if (!v) break; } c += bc; if (bg) off[FACTORY[k]] = bg * G; y += bg * G + h; if (best && c >= best.c) break; }
      if (y > N * G || best && c >= best.c) continue; best = {c, r, a, b0, off};
    }
  }
  if (!best) return null; const {r, a, b0, off} = best, u = a * G + 8, v = b0 * G, S2 = N * G;       // начало завода в координатах поиска, потом назад на карту
  const [x, y] = r === 0 ? [X + u, Y + S2 - v] : r === 1 ? [X + v, Y + u] : r === 2 ? [X + S2 - u, Y + v] : [X + S2 - v, Y + S2 - u];
  return {x, y, r, off};
}
// Завод по книге строят раньше, чем открывают взрывчатку, поэтому обрывы под страницей и на шаг вокруг убираются сами
function clearCliffs(p, x, y) { for (let j = -2; j < p.h + 2; j++) for (let i = -2; i < p.w + 2; i++) if (tile(x + i, y + j).tree === CLIFF) cut(x + i, y + j); }
// Поставить страницу призраками по разметке. Воду под ней засыпать насыпью из инвентаря
function layPage(id) {
  const {p, x, y} = planned(id), wet = wetUnder(p.l, x, y), have = S.inv.landfill || 0; if (wet.length > have) return {need: wet.length, have};
  for (const [a, b] of wet) putFloor('landfill', a, b); clearCliffs(p, x, y); newStep(); return {...layPrint(p, x, y), p, x, y, wet: wet.length};
}

// ---------- перенос из Factorio ----------
const FROMF = {
  'transport-belt': 'belt', 'fast-transport-belt': 'fast_belt', 'express-transport-belt': 'express_belt', 'underground-belt': 'under', 'fast-underground-belt': 'fast_under', 'express-underground-belt': 'express_under', splitter: 'splitter', 'fast-splitter': 'fast_splitter', 'express-splitter': 'express_splitter',
  'burner-inserter': 'burner_inserter', inserter: 'inserter', 'long-handed-inserter': 'long_inserter', 'fast-inserter': 'fast_inserter', 'filter-inserter': 'fast_inserter', 'stack-inserter': 'bulk_inserter', 'bulk-inserter': 'bulk_inserter', 'stack-filter-inserter': 'bulk_inserter',
  'burner-mining-drill': 'burner_drill', 'electric-mining-drill': 'drill', 'stone-furnace': 'furnace', 'steel-furnace': 'steel_furnace', 'electric-furnace': 'electric_furnace', 'assembling-machine-1': 'assembler', 'assembling-machine-2': 'assembler2', 'assembling-machine-3': 'assembler3',
  'wooden-chest': 'chest', 'iron-chest': 'iron_chest', 'steel-chest': 'steel_chest', 'logistic-chest-passive-provider': 'provider', 'passive-provider-chest': 'provider', 'logistic-chest-storage': 'storage', 'storage-chest': 'storage', 'logistic-chest-requester': 'requester', 'requester-chest': 'requester', 'logistic-chest-active-provider': 'active', 'active-provider-chest': 'active', 'logistic-chest-buffer': 'buffer', 'buffer-chest': 'buffer',
  'small-electric-pole': 'pole', 'medium-electric-pole': 'medium_pole', 'big-electric-pole': 'big_pole', substation: 'substation', pipe: 'pipe', 'pipe-to-ground': 'pipe_under', pump: 'mover', boiler: 'boiler', 'steam-engine': 'engine', 'storage-tank': 'tank', 'oil-refinery': 'refinery', 'chemical-plant': 'chem', pumpjack: 'pumpjack',
  lab: 'lab', 'solar-panel': 'solar', accumulator: 'accumulator', 'small-lamp': 'lamp', radar: 'radar', beacon: 'beacon', roboport: 'roboport', 'rocket-silo': 'silo', centrifuge: 'centrifuge', 'nuclear-reactor': 'reactor', 'heat-pipe': 'heat_pipe', 'heat-exchanger': 'exchanger', 'steam-turbine': 'turbine',
  'gun-turret': 'turret', 'laser-turret': 'laser', 'flamethrower-turret': 'flame_turret', 'artillery-turret': 'arty', 'stone-wall': 'wall', gate: 'gate', 'land-mine': 'landmine'
};
const ITEMF = {
  'iron-gear-wheel': 'gear', 'copper-cable': 'cable', 'electronic-circuit': 'circuit', 'advanced-circuit': 'adv_circuit', 'processing-unit': 'proc_unit', 'iron-stick': 'stick', 'steel-plate': 'steel', 'stone-brick': 'brick', 'automation-science-pack': 'red', 'logistic-science-pack': 'green', 'chemical-science-pack': 'blue', 'production-science-pack': 'purple', 'utility-science-pack': 'yellow', 'military-science-pack': 'black', 'space-science-pack': 'space',
  'engine-unit': 'engine_unit', 'electric-engine-unit': 'electric_engine', 'flying-robot-frame': 'robot_frame', 'low-density-structure': 'lds', 'rocket-fuel': 'rocket_fuel', 'plastic-bar': 'plastic', 'solid-fuel': 'solid', 'solid-fuel-from-petroleum-gas': 'solid', 'solid-fuel-from-light-oil': 'solid_light', 'solid-fuel-from-heavy-oil': 'solid_heavy', 'heavy-oil-cracking': 'crack_heavy', 'light-oil-cracking': 'crack_light', 'basic-oil-processing': 'basic_oil', 'advanced-oil-processing': 'adv_oil', 'coal-liquefaction': 'coal_oil', 'sulfuric-acid': 'acid', lubricant: 'lube',
  'speed-module': 'speed_module', 'speed-module-2': 'speed_module2', 'speed-module-3': 'speed_module3', 'productivity-module': 'prod_module', 'productivity-module-2': 'prod_module2', 'productivity-module-3': 'prod_module3', 'effectivity-module': 'eff_module', 'effectivity-module-2': 'eff_module2', 'effectivity-module-3': 'eff_module3', 'efficiency-module': 'eff_module', 'efficiency-module-2': 'eff_module2', 'efficiency-module-3': 'eff_module3',
  'construction-robot': 'build_bot', 'logistic-robot': 'logi_bot', 'firearm-magazine': 'mag', 'piercing-rounds-magazine': 'pmag', 'uranium-rounds-magazine': 'umag', 'repair-pack': 'repair', 'refined-concrete': 'refined', 'hazard-concrete-left': 'hazard', 'uranium-processing': 'uranium', 'kovarex-enrichment-process': 'kovarex', 'nuclear-fuel-reprocessing': 'reprocess', 'uranium-fuel-cell': 'fuel_cell', 'nuclear-fuel': 'nuclear_fuel', 'uranium-235': 'u235', 'uranium-238': 'u238', 'cannon-shell': 'cshell', 'explosive-cannon-shell': 'eshell', 'artillery-shell': 'arty_shell',
  rail: 'rail', 'train-stop': 'station', 'rail-signal': 'signal', 'rail-chain-signal': 'chain_signal', locomotive: 'loco', 'cargo-wagon': 'wagon', 'fluid-wagon': 'tanker', 'offshore-pump': 'pump', 'defender-capsule': 'defender', 'distractor-capsule': 'distractor', 'destroyer-capsule': 'destroyer', 'poison-capsule': 'poison', 'slowdown-capsule': 'slow', 'cluster-grenade': 'cluster'
};
const itemF = n => { if (n && typeof n === 'object') n = n.name; const i = Object.hasOwn(ITEMF, n) ? ITEMF[n] : Object.hasOwn(FROMF, n) ? FROMF[n] : String(n || '').replace(/-/g, '_'); return Object.hasOwn(RECIPES, i) || Object.hasOwn(ITEMS, i) ? i : null; };
// Строка чертежа: «0», дальше base64, внутри сжатый JSON
async function readF(str) {
  str = str.trim(); if (str[0] === '{') return JSON.parse(str); if (str[0] !== '0') throw new Error('Это не строка чертежа Factorio: она начинается с нуля');
  let bin; try { bin = Uint8Array.from(atob(str.slice(1).replace(/\s+/g, '')), c => c.charCodeAt(0)); } catch (e) { throw new Error('Строка скопирована не полностью'); }
  try {
    const rd = new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), parts = []; let n = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; if ((n += value.length) > 6e7) throw new Error('big'); parts.push(value); }
    const all = new Uint8Array(n); let k = 0; for (const p of parts) { all.set(p, k); k += p.length; } return JSON.parse(new TextDecoder().decode(all));
  } catch (e) { throw new Error(e.message === 'big' ? 'Чертёж слишком большой' : 'Строка скопирована не полностью'); }
}
// Один чертёж Factorio в чертёж игры. lost — что перенести не вышло
function fromF(b) {
  const l = [], lost = {}, ver = Math.floor((b.version || 0) / 2 ** 48), quarter = ver >= 2 ? 4 : 2, busy = new Set();
  for (const e of b.entities || []) {
    const type = Object.hasOwn(FROMF, e.name) ? FROMF[e.name] : null; if (!type || !e.position) { lost[e.name] = (lost[e.name] || 0) + 1; continue; }
    let d = Math.floor((e.direction || 0) / quarter) % 4; if (/inserter/.test(type)) d = (d + 2) % 4;         // у манипулятора там записано, откуда он берёт
    if (!BUILD[type].dir) d = 0; const [w, h] = dims(type, d), r = {type, d, x: Math.round(e.position.x - w / 2), y: Math.round(e.position.y - h / 2)}, cells = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cells.push(K(r.x + i, r.y + j)); if (cells.some(c => busy.has(c))) { lost[e.name] = (lost[e.name] || 0) + 1; continue; } cells.forEach(c => busy.add(c));
    if (KD(type) === 'under') r.io = e.type === 'output' ? 'out' : 'in';
    if (e.recipe) { const i = itemF(e.recipe); if (i && RECIPES[i] && madeIn(i) === KD(type)) r.rec = i; else lost[e.recipe] = (lost[e.recipe] || 0) + 1; }
    if (KD(type) === 'splitter') { const side = v => v === 'left' ? 0 : v === 'right' ? 1 : undefined; if (side(e.output_priority) !== undefined) r.po = side(e.output_priority); if (side(e.input_priority) !== undefined) r.pi = side(e.input_priority); const i = e.filter && itemF(e.filter); if (i) r.flt = i; }
    if (KD(type) === 'inserter' && Array.isArray(e.filters)) { const o = e.filters.map(f => itemF(f)).filter(Boolean); if (o.length) { r.only = o; if (e.filter_mode === 'blacklist') r.not = 1; } }
    if (KD(type) === 'chest' && e.bar > 0) r.lim = Math.min(BUILD[type].slots, e.bar - (ver >= 2 ? 0 : 1)); l.push(r);
  }
  if (!l.length) return null; const p = normal(l); p.name = String(b.label || '').slice(0, 60); if (Object.keys(lost).length) p.lost = lost; return p;
}
async function importF(str) {
  const o = await readF(str), out = []; const walk = q => { if (!q || out.length >= 300) return; if (q.blueprint) { const p = fromF(q.blueprint); if (p) out.push(p); } else if (q.blueprint_book) for (const b of q.blueprint_book.blueprints || []) walk(b); }; walk(o);
  if (!out.length) throw new Error('В этой строке нет построек, которые есть в игре'); return out;
}
