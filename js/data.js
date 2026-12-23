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
};

// Постройки: размеры для направления 0; kw — потребление; ports — выходы труб [x, y, сторона, жидкость]
const BUILD = {
  belt: {w: 1, h: 1, line: 1, dir: 1, d: 'Возит предметы. Ведите пальцем, чтобы проложить линию.'},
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
  pole: {w: 1, h: 1, reach: 7.5, cover: 2, d: 'Питает постройки в зоне 5 на 5. Провод тянется сам на 7 клеток.'},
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
};
const SMELT = {
  iron_ore: {out: 'iron_plate', n: 1, t: 3.2}, copper_ore: {out: 'copper_plate', n: 1, t: 3.2},
  stone: {out: 'brick', n: 1, t: 3.2},
};
const ORES = [null, 'iron_ore', 'copper_ore', 'coal', 'stone'];

// История: первая ступень. Дальше цели приведут к ракете.
const STORY = ['Вы учёный с исследовательского корабля «Фабрио». На орбите неизвестной планеты корабль разрушился, и спасательный модуль рухнул сюда.',
  'Связи нет, помощи ждать неоткуда. Зато под ногами железо, медь и уголь, а в модуле уцелели бур и печь.',
  'Постройте завод, который однажды соберёт ракету, и улетите с этой планеты.'];

const has = t => S.ents.some(e => e.type === t);
const GOALS = [
  ['Подойдите к чёрной руде и накопайте 10 угля: удерживайте на ней палец', () => S.made.coal >= 10],
  ['Поставьте бур на железную руду, нажмите на него и положите уголь', () => S.ents.some(e => e.type === 'burner_drill' && e.burn > 0)],
  ['Поставьте печь у стрелки бура, добавьте уголь и выплавьте 10 железных плит', () => S.made.iron_plate >= 10],
  ['Накопайте камня и сделайте ещё одну печь', () => S.made.furnace >= 1],
  ['Проложите конвейер из 5 клеток и поставьте рядом манипулятор', () => S.ents.filter(e => e.type === 'belt').length >= 5 && (has('burner_inserter') || has('inserter'))],
  ['Выплавьте 10 медных плит', () => S.made.copper_plate >= 10],
  ['Сделайте 5 зелёных схем', () => S.made.circuit >= 5],
  ['Поставьте насос на берегу, соедините с бойлером и двигателем, дайте бойлеру уголь', () => S.ents.some(e => e.type === 'engine' && e.sn && e.sn.pool > 0)],
  ['Нарубите дерева, сделайте столбы и проведите ток к электрической постройке', () => S.ents.some(e => BUILD[e.type].electric && e.net && e.net.sat > 0)],
  ['Соберите автоматом 20 шестерёнок', () => S.auto.gear >= 20],
  ['Соберите автоматом 20 зелёных схем', () => S.auto.circuit >= 20],
];
