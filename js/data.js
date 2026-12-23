'use strict';
// Предметы, постройки, рецепты и цели. Направления: 0 вверх, 1 вправо, 2 вниз, 3 влево.
const TPS = 30, DT = 1 / TPS;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

// fuel: энергия одной штуки в кДж
const ITEMS = {
  iron_ore: {n: 'Железная руда', stack: 50}, copper_ore: {n: 'Медная руда', stack: 50},
  coal: {n: 'Уголь', stack: 50, fuel: 4000}, stone: {n: 'Камень', stack: 50},
  wood: {n: 'Дерево', stack: 100, fuel: 2000},
  iron_plate: {n: 'Железная плита', stack: 100}, copper_plate: {n: 'Медная плита', stack: 100},
  brick: {n: 'Каменный кирпич', stack: 100}, gear: {n: 'Шестерёнка', stack: 100},
  cable: {n: 'Медный кабель', stack: 200}, circuit: {n: 'Зелёная схема', stack: 200},
  belt: {n: 'Конвейер', stack: 100}, burner_inserter: {n: 'Твердотопливный манипулятор', stack: 50},
  inserter: {n: 'Манипулятор', stack: 50}, burner_drill: {n: 'Твердотопливный бур', stack: 50},
  drill: {n: 'Электрический бур', stack: 50}, furnace: {n: 'Каменная печь', stack: 50},
  assembler: {n: 'Сборочный автомат', stack: 50}, chest: {n: 'Деревянный сундук', stack: 50},
  pump: {n: 'Береговой насос', stack: 20}, pipe: {n: 'Труба', stack: 100},
  boiler: {n: 'Бойлер', stack: 50}, engine: {n: 'Паровой двигатель', stack: 10},
  pole: {n: 'Деревянный столб', stack: 50},
  steel: {n: 'Стальная плита', stack: 100}, stick: {n: 'Железный прут', stack: 100},
  red: {n: 'Красная колба', stack: 200}, green: {n: 'Зелёная колба', stack: 200},
  lab: {n: 'Лаборатория', stack: 10},
  under: {n: 'Подземный конвейер', stack: 50}, splitter: {n: 'Разделитель', stack: 50},
  fast_belt: {n: 'Быстрый конвейер', stack: 100}, fast_under: {n: 'Быстрый подземный конвейер', stack: 50}, fast_splitter: {n: 'Быстрый разделитель', stack: 50},
  long_inserter: {n: 'Длинный манипулятор', stack: 50}, fast_inserter: {n: 'Быстрый манипулятор', stack: 50},
  iron_chest: {n: 'Железный сундук', stack: 50}, steel_chest: {n: 'Стальной сундук', stack: 50},
  medium_pole: {n: 'Средний столб', stack: 50}, big_pole: {n: 'Большой столб', stack: 50},
  pipe_under: {n: 'Подземная труба', stack: 50},
  assembler2: {n: 'Сборочный автомат 2', stack: 50}, steel_furnace: {n: 'Стальная печь', stack: 50},
  turret: {n: 'Пулемётная турель', stack: 50}, wall: {n: 'Каменная стена', stack: 100},
  mag: {n: 'Магазин патронов', stack: 100}, pmag: {n: 'Бронебойный магазин', stack: 100}, grenade: {n: 'Граната', stack: 100},
  pistol: {n: 'Пистолет', stack: 5}, smg: {n: 'Пистолет-пулемёт', stack: 5},
  light_armor: {n: 'Лёгкая броня', stack: 1}, heavy_armor: {n: 'Тяжёлая броня', stack: 1}, repair: {n: 'Ремкомплект', stack: 100},
};

// Постройки: размеры для направления 0; kw — потребление; ports — выходы труб [x, y, сторона, жидкость]
const BUILD = {
  belt: {w: 1, h: 1, line: 1, dir: 1, v: 1.875, d: 'Возит предметы. Ведите пальцем, чтобы проложить линию.'},
  burner_inserter: {w: 1, h: 1, dir: 1, half: .83, kw: 94, burner: 1, d: 'Перекладывает предметы по стрелке. Работает на угле, берёт его сам, если перекладывает уголь.'},
  inserter: {w: 1, h: 1, dir: 1, half: .6, kw: 13, electric: 1, d: 'Перекладывает предметы по стрелке. Нужен ток.'},
  burner_drill: {w: 2, h: 2, dir: 1, area: 0, rate: .25, kw: 150, burner: 1, out: [0, 0], d: 'Копает руду под собой и выдаёт её по стрелке.'},
  drill: {w: 3, h: 3, dir: 1, area: 1, rate: .5, kw: 90, electric: 1, out: [1, 0], d: 'Копает вдвое быстрее, зона 5 на 5. Нужен ток.'},
  furnace: {w: 2, h: 2, kw: 90, burner: 1, d: 'Плавит руду в плиты, камень в кирпич.'},
  assembler: {w: 3, h: 3, kw: 75, electric: 1, speed: .5, d: 'Собирает предметы по выбранному рецепту. Нужен ток.'},
  chest: {w: 1, h: 1, slots: 16, d: 'Хранит 16 стопок предметов.'},
  pump: {w: 1, h: 2, dir: 1, ports: [[0, 0, 0, 'w']], d: 'Ставится на берег, даёт воду в трубу.'},
  pipe: {w: 1, h: 1, line: 1, ports: [[0, 0, 0, 'p'], [0, 0, 1, 'p'], [0, 0, 2, 'p'], [0, 0, 3, 'p']], d: 'Проводит воду или пар.'},
  boiler: {w: 3, h: 2, dir: 1, kw: 1800, burner: 1, ports: [[0, 1, 3, 'w'], [2, 1, 1, 'w'], [1, 0, 0, 's']], d: 'Вода входит с боков, пар выходит спереди. Хватает на 2 двигателя.'},
  engine: {w: 3, h: 5, dir: 1, power: 900, ports: [[1, 0, 0, 's'], [1, 4, 2, 's']], d: 'Превращает пар в ток, до 900 кВт.'},
  fast_belt: {kind: 'belt', w: 1, h: 1, line: 1, dir: 1, v: 3.75, d: 'Вдвое быстрее обычного. Можно провести поверх старого конвейера.'},
  under: {w: 1, h: 1, dir: 1, v: 1.875, span: 5, d: 'Поставьте вход, затем выход дальше по стрелке: между ними до 4 клеток.'},
  fast_under: {kind: 'under', w: 1, h: 1, dir: 1, v: 3.75, span: 7, d: 'Поставьте вход, затем выход дальше по стрелке: между ними до 6 клеток.'},
  splitter: {w: 2, h: 1, dir: 1, v: 1.875, d: 'Делит поток поровну на две ленты или соединяет две в одну.'},
  fast_splitter: {kind: 'splitter', w: 2, h: 1, dir: 1, v: 3.75, d: 'Делит поток поровну, вдвое быстрее обычного.'},
  long_inserter: {kind: 'inserter', w: 1, h: 1, dir: 1, half: .42, kw: 18, electric: 1, reach: 2, d: 'Берёт и кладёт через одну клетку. Нужен ток.'},
  fast_inserter: {kind: 'inserter', w: 1, h: 1, dir: 1, half: .216, kw: 46, electric: 1, d: 'Почти втрое быстрее обычного. Нужен ток.'},
  lab: {w: 3, h: 3, kw: 60, electric: 1, d: 'Изучает технологии и тратит колбы. Чем больше лабораторий, тем быстрее. Манипулятор может передавать колбы из одной в другую.'},
  iron_chest: {kind: 'chest', w: 1, h: 1, slots: 32, d: 'Хранит 32 стопки предметов.'},
  steel_chest: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Хранит 48 стопок предметов.'},
  steel_furnace: {kind: 'furnace', w: 2, h: 2, kw: 90, burner: 1, speed: 2, d: 'Плавит вдвое быстрее каменной и ест столько же топлива.'},
  assembler2: {kind: 'assembler', w: 3, h: 3, kw: 150, electric: 1, speed: .75, d: 'В полтора раза быстрее первого. Можно поставить поверх него, рецепт сохранится.'},
  medium_pole: {kind: 'pole', w: 1, h: 1, reach: 9, cover: 3.5, d: 'Питает зону 7 на 7, провод до 9 клеток.'},
  big_pole: {kind: 'pole', w: 2, h: 2, reach: 32, cover: 2, d: 'Для дальних линий: провод до 32 клеток, питает зону 4 на 4.'},
  pipe_under: {w: 1, h: 1, dir: 1, span: 10, ports: [[0, 0, 0, 'p']], d: 'Две такие трубы соединяются под землёй, до 9 клеток между ними.'},
  turret: {w: 2, h: 2, d: 'Сама стреляет по врагам в радиусе 18 клеток. Патроны можно положить рукой или манипулятором.'},
  wall: {w: 1, h: 1, line: 1, d: 'Задерживает жуков. Ведите пальцем, чтобы построить ряд.'},
  pole: {w: 1, h: 1, reach: 7.5, cover: 2.5, d: 'Питает постройки в зоне 5 на 5. Провод тянется сам на 7 клеток.'},
};

// Рецепты для рук и автомата: t — секунды, n — сколько получается
const RECIPES = {
  gear: {t: .5, n: 1, in: {iron_plate: 2}}, cable: {t: .5, n: 2, in: {copper_plate: 1}},
  circuit: {t: .5, n: 1, in: {iron_plate: 1, cable: 3}},
  belt: {t: .5, n: 2, in: {iron_plate: 1, gear: 1}},
  burner_inserter: {t: .5, n: 1, in: {iron_plate: 1, gear: 1}},
  inserter: {t: .5, n: 1, in: {iron_plate: 1, gear: 1, circuit: 1}},
  burner_drill: {t: 2, n: 1, in: {iron_plate: 3, gear: 3, furnace: 1}},
  drill: {t: 2, n: 1, in: {iron_plate: 10, gear: 5, circuit: 3}},
  furnace: {t: .5, n: 1, in: {stone: 5}},
  assembler: {t: .5, n: 1, in: {iron_plate: 9, gear: 5, circuit: 3}},
  chest: {t: .5, n: 1, in: {wood: 2}},
  pump: {t: .5, n: 1, in: {gear: 2, pipe: 3}}, pipe: {t: .5, n: 1, in: {iron_plate: 1}},
  boiler: {t: .5, n: 1, in: {furnace: 1, pipe: 4}},
  engine: {t: .5, n: 1, in: {iron_plate: 10, gear: 8, pipe: 5}},
  pole: {t: .5, n: 2, in: {wood: 1, cable: 2}},
  stick: {t: .5, n: 2, in: {iron_plate: 1}},
  red: {t: 5, n: 1, in: {copper_plate: 1, gear: 1}}, green: {t: 6, n: 1, in: {inserter: 1, belt: 1}},
  lab: {t: 2, n: 1, in: {gear: 10, circuit: 10, belt: 4}},
  under: {t: 1, n: 2, in: {iron_plate: 10, belt: 5}}, splitter: {t: 1, n: 1, in: {circuit: 5, iron_plate: 5, belt: 4}},
  fast_belt: {t: .5, n: 1, in: {gear: 5, belt: 1}}, fast_under: {t: 2, n: 2, in: {gear: 40, under: 2}}, fast_splitter: {t: 2, n: 1, in: {splitter: 1, gear: 10, circuit: 10}},
  long_inserter: {t: .5, n: 1, in: {iron_plate: 1, gear: 1, inserter: 1}}, fast_inserter: {t: .5, n: 1, in: {iron_plate: 2, circuit: 2, inserter: 1}},
  iron_chest: {t: .5, n: 1, in: {iron_plate: 8}}, steel_chest: {t: .5, n: 1, in: {steel: 8}},
  medium_pole: {t: .5, n: 1, in: {cable: 2, stick: 4, steel: 2}}, big_pole: {t: .5, n: 1, in: {cable: 4, stick: 8, steel: 5}},
  pipe_under: {t: .5, n: 2, in: {pipe: 10, iron_plate: 5}},
  assembler2: {t: .5, n: 1, in: {assembler: 1, circuit: 3, gear: 5, steel: 2}}, steel_furnace: {t: 3, n: 1, in: {steel: 6, brick: 10}},
  mag: {t: 1, n: 1, in: {iron_plate: 4}}, pmag: {t: 6, n: 2, in: {mag: 2, steel: 1, copper_plate: 2}}, grenade: {t: 8, n: 1, in: {iron_plate: 5, coal: 10}},
  pistol: {t: 5, n: 1, in: {iron_plate: 5, copper_plate: 5}}, smg: {t: 10, n: 1, in: {iron_plate: 10, gear: 10, copper_plate: 5}},
  turret: {t: 8, n: 1, in: {iron_plate: 20, gear: 10, copper_plate: 10}}, wall: {t: .5, n: 1, in: {brick: 5}},
  light_armor: {t: 3, n: 1, in: {iron_plate: 40}}, heavy_armor: {t: 8, n: 1, in: {copper_plate: 100, steel: 50}}, repair: {t: .5, n: 1, in: {circuit: 2, gear: 2}},
};
// Технологии: n порций, каждая t секунд и по одной колбе каждого цвета. made — открывается сама, когда предмет сделан столько раз
const TECH = {
  automation: {n: 'Автоматизация', cost: 10, t: 10, packs: ['red'], need: [], open: ['assembler', 'long_inserter']},
  logistics: {n: 'Логистика', cost: 20, t: 15, packs: ['red'], need: [], open: ['under', 'splitter']},
  fast_ins: {n: 'Быстрый манипулятор', cost: 30, t: 15, packs: ['red'], need: [], open: ['fast_inserter']},
  steel: {n: 'Выплавка стали', cost: 50, t: 5, packs: ['red'], need: [], open: ['steel', 'steel_chest']},
  turrets: {n: 'Турели', cost: 10, t: 10, packs: ['red'], need: [], open: ['turret']},
  walls: {n: 'Каменные стены', cost: 10, t: 10, packs: ['red'], need: [], open: ['wall']},
  military: {n: 'Военное дело', cost: 10, t: 15, packs: ['red'], need: [], open: ['smg']},
  green: {n: 'Зелёная наука', cost: 75, t: 5, packs: ['red'], need: [], open: ['green']},
  axe: {n: 'Стальная кирка', made: ['steel', 50], need: ['steel'], open: [], note: 'Ручная добыча вдвое быстрее'},
  heavy: {n: 'Тяжёлая броня', cost: 30, t: 30, packs: ['red'], need: ['military', 'steel'], open: ['heavy_armor']},
  military2: {n: 'Военное дело 2', cost: 20, t: 15, packs: ['red', 'green'], need: ['military', 'steel', 'green'], open: ['pmag', 'grenade']},
  automation2: {n: 'Автоматизация 2', cost: 40, t: 15, packs: ['red', 'green'], need: ['automation', 'steel', 'green'], open: ['assembler2']},
  smelting: {n: 'Улучшенная плавка', cost: 75, t: 30, packs: ['red', 'green'], need: ['steel', 'green'], open: ['steel_furnace']},
  power: {n: 'Дальние линии', cost: 120, t: 30, packs: ['red', 'green'], need: ['steel', 'green'], open: ['medium_pole', 'big_pole', 'stick']},
  logistics2: {n: 'Логистика 2', cost: 200, t: 30, packs: ['red', 'green'], need: ['logistics', 'green'], open: ['fast_belt', 'fast_under', 'fast_splitter']},
};
const LOCK = {}; for (const t in TECH) for (const i of TECH[t].open) LOCK[i] = t;
const KD = t => BUILD[t].kind || t;      // вид постройки без учёта уровня
const SMELT = {
  iron_ore: {out: 'iron_plate', need: 1, t: 3.2}, copper_ore: {out: 'copper_plate', need: 1, t: 3.2},
  stone: {out: 'brick', need: 2, t: 3.2}, iron_plate: {out: 'steel', need: 5, t: 16, tech: 'steel'},
};
const ORES = [null, 'iron_ore', 'copper_ore', 'coal', 'stone'];

// История: первая ступень. Дальше цели приведут к ракете.
const STORY = ['Вы учёный с исследовательского корабля «Фабрио». На орбите неизвестной планеты корабль разрушился, и спасательный модуль рухнул сюда.',
  'Связи нет, помощи ждать неоткуда. Зато под ногами железо, медь и уголь, а в модуле уцелели бур и печь.',
  'Постройте завод, который однажды соберёт ракету, и улетите с этой планеты.'];

const has = t => S.ents.some(e => KD(e.type) === t);
const GOALS = [
  ['Подойдите к чёрной руде и накопайте 10 угля: удерживайте на ней палец', () => S.made.coal >= 10],
  ['Поставьте бур на железную руду, нажмите на него и положите уголь', () => S.ents.some(e => e.type === 'burner_drill' && e.burn > 0)],
  ['Поставьте печь у стрелки бура, добавьте уголь и выплавьте 10 железных плит', () => S.made.iron_plate >= 10],
  ['Накопайте камня и сделайте ещё одну печь', () => S.made.furnace >= 1],
  ['Проложите конвейер из 5 клеток и поставьте рядом манипулятор', () => S.ents.filter(e => KD(e.type) === 'belt').length >= 5 && (has('burner_inserter') || has('inserter'))],
  ['Выплавьте 10 медных плит', () => S.made.copper_plate >= 10],
  ['Сделайте 5 зелёных схем', () => S.made.circuit >= 5],
  ['Поставьте насос на берегу, соедините с бойлером и двигателем, дайте бойлеру уголь', () => S.ents.some(e => e.type === 'engine' && e.sn && e.sn.pool > 0)],
  ['Нарубите дерева, сделайте столбы и проведите ток к электрической постройке', () => S.ents.some(e => BUILD[e.type].electric && e.net && e.net.sat > 0)],
  ['Сделайте лабораторию и 10 красных колб', () => S.made.lab >= 1 && S.made.red >= 10],
  ['Подключите лабораторию к току, положите колбы и изучите автоматизацию', () => S.tech.automation],
  ['Соберите автоматом 20 шестерёнок', () => S.auto.gear >= 20],
  ['Соберите автоматом 20 зелёных схем', () => S.auto.circuit >= 20],
  ['Соберите автоматом 20 красных колб', () => S.auto.red >= 20],
  ['Изучите логистику и поставьте разделитель', () => S.tech.logistics && has('splitter')],
  ['Изучите выплавку стали и выплавьте 10 стальных плит', () => S.made.steel >= 10],
  ['Изучите зелёную науку и сделайте 10 зелёных колб', () => S.made.green >= 10],
  ['Изучите автоматизацию 2', () => S.tech.automation2],
  ['Изучите турели, поставьте одну у завода и положите в неё патроны', () => S.ents.some(e => e.type === 'turret' && (e.ammo || e.rounds))],
  ['Изучите стены и поставьте 10 штук', () => S.ents.filter(e => e.type === 'wall').length >= 10],
  ['Найдите гнездо жуков на карте и уничтожьте его', () => S.hives >= 1],
];
