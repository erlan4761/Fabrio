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
  car: {n: 'Машина', stack: 1}, tank_car: {n: 'Танк', stack: 1}, explosives: {n: 'Взрывчатка', stack: 50}, cshell: {n: 'Снаряд', stack: 100}, eshell: {n: 'Фугасный снаряд', stack: 100},
  express_belt: {n: 'Экспресс-конвейер', stack: 100}, express_under: {n: 'Подземный экспресс-конвейер', stack: 50}, express_splitter: {n: 'Экспресс-разделитель', stack: 50}, bulk_inserter: {n: 'Пакетный манипулятор', stack: 50}, substation: {n: 'Подстанция', stack: 50},
  refined: {n: 'Железобетон', stack: 100}, hazard: {n: 'Сигнальный бетон', stack: 100}, rhazard: {n: 'Сигнальный железобетон', stack: 100}, landfill: {n: 'Насыпь', stack: 100}, gate: {n: 'Ворота', stack: 50}, active: {n: 'Сундук выгрузки', stack: 50}, buffer: {n: 'Буферный сундук', stack: 50},
  mover: {n: 'Насос для труб', stack: 50}, tanker: {n: 'Вагон-цистерна', stack: 5}, signal: {n: 'Светофор', stack: 50}, chain_signal: {n: 'Проходной светофор', stack: 50}, barrel: {n: 'Пустая бочка', stack: 10},
  umag: {n: 'Урановый магазин', stack: 100}, shell: {n: 'Патроны для дробовика', stack: 100}, pshell: {n: 'Бронебойная дробь', stack: 100}, shotgun: {n: 'Дробовик', stack: 5}, combat_shotgun: {n: 'Боевой дробовик', stack: 5}, laser: {n: 'Лазерная турель', stack: 50}, black: {n: 'Военная колба', stack: 200},
  pistol: {n: 'Пистолет', stack: 5}, smg: {n: 'Пистолет-пулемёт', stack: 5},
  light_armor: {n: 'Лёгкая броня', stack: 1}, heavy_armor: {n: 'Тяжёлая броня', stack: 1}, repair: {n: 'Ремкомплект', stack: 100},
  engine_unit: {n: 'Мотор', stack: 50}, plastic: {n: 'Пластик', stack: 100}, sulfur: {n: 'Сера', stack: 50}, solid: {n: 'Твёрдое топливо', stack: 50, fuel: 12000},
  adv_circuit: {n: 'Красная схема', stack: 200}, blue: {n: 'Синяя колба', stack: 200},
  pumpjack: {n: 'Нефтяная вышка', stack: 20}, refinery: {n: 'Нефтезавод', stack: 10}, chem: {n: 'Химзавод', stack: 10}, tank: {n: 'Цистерна', stack: 25},
  electric_furnace: {n: 'Электрическая печь', stack: 50},
  battery: {n: 'Батарея', stack: 200}, proc_unit: {n: 'Синяя схема', stack: 100}, lds: {n: 'Лёгкая конструкция', stack: 50}, rocket_fuel: {n: 'Ракетное топливо', stack: 20, fuel: 100000},
  electric_engine: {n: 'Электромотор', stack: 50}, robot_frame: {n: 'Каркас робота', stack: 50}, speed_module: {n: 'Модуль скорости', stack: 50}, prod_module: {n: 'Модуль продуктивности', stack: 50},
  rail: {n: 'Рельсы', stack: 100}, station: {n: 'Станция', stack: 10}, loco: {n: 'Паровоз', stack: 5}, wagon: {n: 'Грузовой вагон', stack: 5}, concrete: {n: 'Бетон', stack: 100}, purple: {n: 'Фиолетовая колба', stack: 200}, yellow: {n: 'Жёлтая колба', stack: 200},
  solar: {n: 'Солнечная панель', stack: 50}, accumulator: {n: 'Аккумулятор', stack: 50}, lamp: {n: 'Лампа', stack: 50},
  roboport: {n: 'Дронстанция', stack: 10}, build_bot: {n: 'Строительный робот', stack: 50}, logi_bot: {n: 'Логистический робот', stack: 50}, provider: {n: 'Сундук снабжения', stack: 50}, storage: {n: 'Сундук-хранилище', stack: 50}, requester: {n: 'Сундук запроса', stack: 50},
  speed_module2: {n: 'Модуль скорости 2', stack: 50}, speed_module3: {n: 'Модуль скорости 3', stack: 50}, prod_module2: {n: 'Модуль продуктивности 2', stack: 50}, prod_module3: {n: 'Модуль продуктивности 3', stack: 50},
  eff_module: {n: 'Модуль экономии', stack: 50}, eff_module2: {n: 'Модуль экономии 2', stack: 50}, eff_module3: {n: 'Модуль экономии 3', stack: 50}, beacon: {n: 'Маяк', stack: 20}, radar: {n: 'Радар', stack: 50},
  satellite: {n: 'Спутник', stack: 1}, space: {n: 'Космическая колба', stack: 2000},
  uranium_ore: {n: 'Урановая руда', stack: 50}, u235: {n: 'Уран-235', stack: 100}, u238: {n: 'Уран-238', stack: 100}, fuel_cell: {n: 'Урановый стержень', stack: 50}, spent_cell: {n: 'Отработанный стержень', stack: 50}, nuclear_fuel: {n: 'Ядерное топливо', stack: 1, fuel: 1210000},
  centrifuge: {n: 'Центрифуга', stack: 50}, reactor: {n: 'Атомный реактор', stack: 10}, heat_pipe: {n: 'Тепловая труба', stack: 50}, exchanger: {n: 'Теплообменник', stack: 50}, turbine: {n: 'Паровая турбина', stack: 10},
  launcher: {n: 'Ракетница', stack: 5}, flamer: {n: 'Огнемёт', stack: 5}, rkt: {n: 'Ракета', stack: 200}, erkt: {n: 'Фугасная ракета', stack: 200}, nuke: {n: 'Атомная бомба', stack: 10}, flame_ammo: {n: 'Баллон огнемёта', stack: 100},
  poison: {n: 'Капсула с ядом', stack: 100}, slow: {n: 'Замедляющая капсула', stack: 100}, cluster: {n: 'Кассетная граната', stack: 100}, cliff_bomb: {n: 'Взрывчатка для обрывов', stack: 20}, defender: {n: 'Капсула защитника', stack: 100}, distractor: {n: 'Капсула отвлекателя', stack: 100}, destroyer: {n: 'Капсула истребителя', stack: 100},
  ucshell: {n: 'Урановый снаряд', stack: 100}, ueshell: {n: 'Урановый фугасный снаряд', stack: 100}, landmine: {n: 'Мина', stack: 100}, flame_turret: {n: 'Огнемётная турель', stack: 50}, arty: {n: 'Артиллерийская турель', stack: 10}, arty_wagon: {n: 'Артиллерийский вагон', stack: 5}, arty_shell: {n: 'Артиллерийский снаряд', stack: 1}, arty_remote: {n: 'Пульт артиллерии', stack: 1},
  modular_armor: {n: 'Модульная броня', stack: 1}, power_armor: {n: 'Силовая броня', stack: 1}, power_armor2: {n: 'Силовая броня 2', stack: 1}, spidertron: {n: 'Паукотрон', stack: 1}, spider_remote: {n: 'Пульт паукотрона', stack: 1}, fish: {n: 'Сырая рыба', stack: 100},
  solar_eq: {n: 'Портативная солнечная панель', stack: 20}, fusion_eq: {n: 'Портативный термоядерный реактор', stack: 20}, battery_eq: {n: 'Личный аккумулятор', stack: 20}, battery_eq2: {n: 'Личный аккумулятор 2', stack: 20}, shield_eq: {n: 'Энергощит', stack: 20}, shield_eq2: {n: 'Энергощит 2', stack: 20},
  exo_eq: {n: 'Экзоскелет', stack: 20}, port_eq: {n: 'Личная дронстанция', stack: 20}, port_eq2: {n: 'Личная дронстанция 2', stack: 20}, laser_eq: {n: 'Личная лазерная защита', stack: 20}, zap_eq: {n: 'Разрядная защита', stack: 20}, zap_remote: {n: 'Пульт разрядной защиты', stack: 1}, night_eq: {n: 'Прибор ночного видения', stack: 20}, belt_eq: {n: 'Устойчивость к конвейерам', stack: 20},
  inf_chest: {n: 'Бесконечный сундук', stack: 50, dev: 1}, pipe_inf: {n: 'Бесконечная труба', stack: 50, dev: 1}, power_inf: {n: 'Бесконечный источник тока', stack: 50, dev: 1},      // только для творческого режима
  assembler3: {n: 'Сборочный автомат 3', stack: 50}, silo: {n: 'Ракетная шахта', stack: 1}, rocket_part: {n: 'Часть ракеты', stack: 5},
};

// Жидкости живут только в трубах, цистернах и машинах
const FLUIDS = {water: {n: 'Вода', c: '#4fb0c8'}, steam: {n: 'Пар', c: '#e8e8e0'}, crude: {n: 'Сырая нефть', c: '#3a2b3f'}, gas: {n: 'Нефтяной газ', c: '#b36ad6'}, light: {n: 'Лёгкая нефть', c: '#e8ab35'}, heavy: {n: 'Тяжёлая нефть', c: '#c4512a'}, acid: {n: 'Серная кислота', c: '#cfe03a'}, lube: {n: 'Смазка', c: '#3f9a4a'}};
const PACKS = ['red', 'green', 'blue', 'purple', 'yellow', 'space', 'black'];

// Постройки: размеры для направления 0; kw — потребление; ports — выходы труб [x, y, сторона, жидкость]
const BUILD = {
  belt: {w: 1, h: 1, line: 1, dir: 1, v: 1.875, d: 'Возит предметы. Ведите пальцем, чтобы проложить линию.'},
  burner_inserter: {w: 1, h: 1, dir: 1, half: .83, kw: 94, burner: 1, d: 'Перекладывает предметы по стрелке. Работает на угле, берёт его сам, если перекладывает уголь.'},
  inserter: {w: 1, h: 1, dir: 1, half: .6, kw: 13, electric: 1, d: 'Перекладывает предметы по стрелке. Нужен ток.'},
  burner_drill: {w: 2, h: 2, dir: 1, area: 0, rate: .25, kw: 150, burner: 1, out: [0, 0], d: 'Копает руду под собой и выдаёт её по стрелке.'},
  drill: {w: 3, h: 3, dir: 1, area: 1, rate: .5, kw: 90, electric: 1, mods: 3, out: [1, 0], ports: [[0, 1, 3, 'p'], [2, 1, 1, 'p'], [1, 2, 2, 'p']], d: 'Копает вдвое быстрее, зона 5 на 5. Нужен ток. Урану нужна ещё серная кислота: труба подходит сбоку или сзади.'},
  furnace: {w: 2, h: 2, kw: 90, burner: 1, d: 'Плавит руду в плиты, камень в кирпич.'},
  assembler: {w: 3, h: 3, kw: 75, electric: 1, speed: .5, d: 'Собирает предметы по выбранному рецепту. Нужен ток.'},
  chest: {w: 1, h: 1, slots: 16, d: 'Хранит 16 стопок предметов.'},
  pump: {w: 1, h: 2, dir: 1, ports: [[0, 0, 0, 'w']], d: 'Ставится на берег, даёт воду в трубу.'},
  pipe: {w: 1, h: 1, line: 1, ports: [[0, 0, 0, 'p'], [0, 0, 1, 'p'], [0, 0, 2, 'p'], [0, 0, 3, 'p']], d: 'Проводит воду, пар или нефть. Разные жидкости не смешивайте.'},
  boiler: {w: 3, h: 2, dir: 1, kw: 1800, burner: 1, ports: [[0, 1, 3, 'w'], [2, 1, 1, 'w'], [1, 0, 0, 's']], d: 'Вода входит с боков, пар выходит спереди. Хватает на 2 двигателя.'},
  engine: {w: 3, h: 5, dir: 1, power: 900, ports: [[1, 0, 0, 's'], [1, 4, 2, 's']], d: 'Превращает пар в ток, до 900 кВт.'},
  fast_belt: {kind: 'belt', w: 1, h: 1, line: 1, dir: 1, v: 3.75, d: 'Вдвое быстрее обычного. Можно провести поверх старого конвейера.'},
  under: {w: 1, h: 1, dir: 1, v: 1.875, span: 5, d: 'Поставьте вход, затем выход дальше по стрелке: между ними до 4 клеток.'},
  fast_under: {kind: 'under', w: 1, h: 1, dir: 1, v: 3.75, span: 7, d: 'Поставьте вход, затем выход дальше по стрелке: между ними до 6 клеток.'},
  splitter: {w: 2, h: 1, dir: 1, v: 1.875, d: 'Делит поток поровну на две ленты или соединяет две в одну.'},
  fast_splitter: {kind: 'splitter', w: 2, h: 1, dir: 1, v: 3.75, d: 'Делит поток поровну, вдвое быстрее обычного.'},
  long_inserter: {kind: 'inserter', w: 1, h: 1, dir: 1, half: .42, kw: 18, electric: 1, reach: 2, d: 'Берёт и кладёт через одну клетку. Нужен ток.'},
  fast_inserter: {kind: 'inserter', w: 1, h: 1, dir: 1, half: .216, kw: 46, electric: 1, d: 'Почти втрое быстрее обычного. Нужен ток.'},
  lab: {w: 3, h: 3, kw: 60, electric: 1, mods: 2, d: 'Изучает технологии и тратит колбы. Чем больше лабораторий, тем быстрее. Манипулятор может передавать колбы из одной в другую.'},
  inf_chest: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Без конца отдаёт выбранный предмет. Всё, что в него положат, исчезает.'},
  pipe_inf: {w: 1, h: 1, ports: [[0, 0, 0, 'p'], [0, 0, 1, 'p'], [0, 0, 2, 'p'], [0, 0, 3, 'p']], d: 'Держит линию труб полной выбранной жидкостью. Без выбора сливает её.'},
  power_inf: {w: 2, h: 2, power: 1e6, d: 'Даёт до 1000 МВт без топлива, днём и ночью. Нужен столб рядом.'},
  iron_chest: {kind: 'chest', w: 1, h: 1, slots: 32, d: 'Хранит 32 стопки предметов.'},
  steel_chest: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Хранит 48 стопок предметов.'},
  steel_furnace: {kind: 'furnace', w: 2, h: 2, kw: 90, burner: 1, speed: 2, d: 'Плавит вдвое быстрее каменной и ест столько же топлива.'},
  assembler2: {kind: 'assembler', w: 3, h: 3, dir: 1, kw: 150, electric: 1, speed: .75, mods: 2, ports: [[1, 0, 0, 'i0'], [1, 2, 2, 'o0']], d: 'В полтора раза быстрее первого и умеет работать с жидкостями. Можно поставить поверх него, рецепт сохранится.'},
  assembler3: {kind: 'assembler', w: 3, h: 3, dir: 1, kw: 375, electric: 1, speed: 1.25, mods: 4, ports: [[1, 0, 0, 'i0'], [1, 2, 2, 'o0']], d: 'Самый быстрый автомат, четыре места под модули. Можно поставить поверх второго.'},
  silo: {w: 9, h: 9, kw: 4000, electric: 1, speed: 1, mods: 4, d: 'Собирает ракету из 100 частей. Нужны лёгкие конструкции, синие схемы и ракетное топливо. Ест много тока.'},
  medium_pole: {kind: 'pole', w: 1, h: 1, reach: 9, cover: 3.5, d: 'Питает зону 7 на 7, провод до 9 клеток.'},
  big_pole: {kind: 'pole', w: 2, h: 2, reach: 32, cover: 2, d: 'Для дальних линий: провод до 32 клеток, питает зону 4 на 4.'},
  pipe_under: {w: 1, h: 1, dir: 1, span: 10, ports: [[0, 0, 0, 'p']], d: 'Две такие трубы соединяются под землёй, до 9 клеток между ними.'},
  electric_furnace: {kind: 'furnace', w: 3, h: 3, kw: 180, electric: 1, speed: 2, mods: 2, d: 'Плавит вдвое быстрее каменной и не ест уголь. Нужен ток.'},
  pumpjack: {w: 3, h: 3, dir: 1, kw: 90, electric: 1, mods: 2, ports: [[2, 0, 0, 'o0']], d: 'Качает нефть из скважины в трубу. Скважина понемногу слабеет, но не иссякает.'},
  refinery: {w: 5, h: 5, dir: 1, kw: 420, electric: 1, speed: 1, mods: 3, ports: [[0, 0, 0, 'o0'], [2, 0, 0, 'o1'], [4, 0, 0, 'o2'], [1, 4, 2, 'i0'], [3, 4, 2, 'i1']], d: 'Перерабатывает нефть. Входы снизу, выходы сверху: тяжёлая нефть, лёгкая, газ.'},
  chem: {w: 3, h: 3, dir: 1, kw: 210, electric: 1, speed: 1, mods: 3, ports: [[0, 0, 0, 'i0'], [2, 0, 0, 'i1'], [0, 2, 2, 'o0'], [2, 2, 2, 'o1']], d: 'Делает пластик, серу и топливо из жидкостей. Годится любой из двух входов и выходов.'},
  tank: {w: 3, h: 3, dir: 1, ports: [[0, 0, 0, 'p'], [0, 0, 3, 'p'], [2, 2, 1, 'p'], [2, 2, 2, 'p']], d: 'Хранит 25 000 единиц нефти или газа. Трубы подходят к двум противоположным углам.'},
  solar: {w: 3, h: 3, power: 60, d: 'Днём даёт до 60 кВт без топлива и дыма, ночью ничего. На 25 панелей нужен 21 аккумулятор, чтобы пережить ночь.'},
  accumulator: {w: 2, h: 2, power: 300, store: 5000, d: 'Копит лишний ток, до 5 МДж, и отдаёт его, когда остальных источников не хватает.'},
  lamp: {w: 1, h: 1, kw: 5, electric: 1, d: 'Сама загорается в темноте и освещает 10 клеток вокруг. Нужен ток.'},
  rail: {w: 2, h: 2, d: 'Ведите пальцем, чтобы проложить путь. Проведите поперёк или в сторону от старого пути, и получится развилка.'},
  station: {w: 2, h: 2, dir: 1, d: 'Сама прилипает к рельсам справа по ходу поезда. Стрелки на рельсах показывают, с какой стороны поезд приезжает, полоса — где встанет его нос.'},
  loco: {w: 2, h: 2, dir: 1, burner: 1, kw: 600, d: 'Ставится на рельсы носом по стрелке. Сам ездит только вперёд: для дороги без кольца прицепите второй паровоз с другого конца. Ест уголь и другое топливо.'},
  wagon: {kind: 'chest', w: 2, h: 2, slots: 40, d: 'Прицепляется к стоящему поезду. Хранит 40 стопок, грузится манипуляторами.'},
  roboport: {w: 4, h: 4, kw: 50, electric: 1, d: 'Дом роботов. Логистические летают в зоне 50 на 50, строительные в зоне 110 на 110. Соседние станции объединяются в сеть.'},
  provider: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Отсюда роботы берут вещи для стройки и доставки.'},
  storage: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Сюда роботы складывают снесённое и лишнее, отсюда же и берут.'},
  requester: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Роботы сами приносят сюда то, что вы запросили.'},
  beacon: {w: 3, h: 3, kw: 480, electric: 1, mods: 2, d: 'Раздаёт свои модули всем машинам в трёх клетках вокруг. Принимает модули скорости и экономии.'},
  radar: {w: 3, h: 3, kw: 300, electric: 1, d: 'Открывает карту: сразу рядом, а дальше по одному участку, до 14 участков во все стороны.'},
  centrifuge: {w: 3, h: 3, kw: 350, electric: 1, speed: 1, mods: 2, d: 'Делит урановую руду на уран-238 и редкий уран-235.'},
  reactor: {w: 5, h: 5, d: 'Стержень горит 200 секунд и даёт 40 МВт тепла. Реакторы вплотную друг к другу греют сильнее. Стержень горит, даже если тепло не нужно.'},
  heat_pipe: {w: 1, h: 1, line: 1, d: 'Проводит тепло от реактора к теплообменникам. Ведите пальцем.'},
  exchanger: {w: 3, h: 2, dir: 1, ports: [[0, 1, 3, 'w'], [2, 1, 1, 'w'], [1, 0, 0, 's']], d: 'Тепло входит сзади, вода с боков, пар выходит спереди. Работает от 500 градусов, на реактор нужно 4 штуки.'},
  turbine: {w: 3, h: 5, dir: 1, power: 5820, ports: [[1, 0, 0, 's'], [1, 4, 2, 's']], d: 'До 5,8 МВт на горячем паре теплообменника. От пара из бойлера только 1,8 МВт.'},
  express_belt: {kind: 'belt', w: 1, h: 1, line: 1, dir: 1, v: 5.625, d: 'Втрое быстрее обычного. Можно провести поверх старого конвейера.'},
  express_under: {kind: 'under', w: 1, h: 1, dir: 1, v: 5.625, span: 9, d: 'Поставьте вход, затем выход дальше по стрелке: между ними до 8 клеток.'},
  express_splitter: {kind: 'splitter', w: 2, h: 1, dir: 1, v: 5.625, d: 'Делит поток поровну, втрое быстрее обычного.'},
  bulk_inserter: {kind: 'inserter', w: 1, h: 1, dir: 1, half: .216, kw: 169, electric: 1, bulk: 1, d: 'Быстрый и берёт сразу несколько предметов. Исследования увеличивают горсть с 2 до 12.'},
  substation: {kind: 'pole', w: 2, h: 2, reach: 18, cover: 9, d: 'Питает зону 18 на 18, провод до 18 клеток.'},
  brick: {w: 1, h: 1, line: 1, d: 'Как дорожка ускоряет шаг на 30%. Ложится полосой в две клетки, строить поверх можно.'}, concrete: {w: 1, h: 1, line: 1, d: 'Как дорожка ускоряет шаг на 40%. Ложится полосой в две клетки, строить поверх можно.'}, refined: {w: 1, h: 1, line: 1, d: 'Лучшая дорожка: ускоряет шаг на 50%.'}, hazard: {w: 1, h: 1, line: 1, d: 'Бетон в жёлто-чёрную полоску: отметьте пути поездов и опасные места.'}, rhazard: {w: 1, h: 1, line: 1, d: 'Железобетон в жёлто-чёрную полоску, шаг быстрее на 50%.'}, landfill: {w: 1, h: 1, line: 1, d: 'Засыпает воду, потом на этом месте можно строить.'},
  gate: {w: 1, h: 1, line: 1, d: 'Ставится в стену. Открывается перед вами и вашей машиной, а жуков не пускает.'},
  active: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Роботы сами уносят отсюда всё в хранилища и туда, где это нужно.'}, buffer: {kind: 'chest', w: 1, h: 1, slots: 48, d: 'Роботы держат здесь запас, а строительные роботы и вы берёте из него.'},
  mover: {w: 1, h: 2, dir: 1, kw: 30, electric: 1, ports: [[0, 1, 2, 'i0'], [0, 0, 0, 'o0']], d: 'Гонит жидкость по стрелке, до 1200 в секунду. Вплотную к рельсам наливает и сливает вагон-цистерну.'},
  tanker: {w: 2, h: 2, d: 'Прицепляется к стоящему поезду. Возит 50 000 единиц жидкости, наливается насосом для труб.'},
  signal: {w: 1, h: 1, dir: 1, d: 'Ставится справа от пути по ходу поезда. Делит путь на участки: поезд ждёт у светофора, пока следующий участок занят. Против светофора поезда не ездят.'},
  chain_signal: {w: 1, h: 1, dir: 1, d: 'Ставится перед перекрёстком. Пускает поезд, только если свободен и перекрёсток, и участок за ним.'},
  car: {w: 2, h: 2, d: 'Едет туда, куда показывает джойстик. Багажник на 80 ячеек и пулемёт. Нужно топливо.'},
  spidertron: {w: 3, h: 3, d: 'Шагает поверх построек, деревьев и узкой воды, топливо не нужно. Сам стреляет ракетами из багажника, а в сетку встают модули от брони.'},
  tank_car: {w: 3, h: 3, d: 'Медленнее машины, зато ломает деревья, почти не боится жуков и стреляет снарядами.'},
  flame_turret: {w: 2, h: 3, dir: 1, ports: [[0, 2, 3, 'i0'], [1, 2, 1, 'i0']], d: 'Поджигает врагов перед собой на 6–30 клетках. Нужна сырая, лёгкая или тяжёлая нефть по трубе. Поверните её носом к врагу.'},
  landmine: {w: 1, h: 1, d: 'Взводится через 2 секунды и взрывается, когда жук подойдёт на 2–3 клетки. Вам и постройкам не вредит.'},
  arty: {w: 3, h: 3, d: 'Сама обстреливает разведанные гнёзда на 32–224 клетках. С пультом бьёт по точке на карте до 560 клеток.'},
  arty_wagon: {kind: 'chest', w: 2, h: 2, slots: 100, d: 'Орудие на рельсах: стреляет, когда поезд стоит. Вмещает 100 снарядов.'},
  laser: {w: 2, h: 2, kw: 24, electric: 1, d: 'Стреляет лучом на 24 клетки, патроны не нужны. В бою берёт 1,2 МВт.'},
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
  car: {t: 2, n: 1, in: {iron_plate: 20, steel: 5, engine_unit: 8}}, tank_car: {t: 5, n: 1, in: {steel: 50, gear: 15, engine_unit: 32, adv_circuit: 10}}, explosives: {t: 4, n: 2, in: {sulfur: 1, coal: 1}, fin: {water: 10}, by: 'chem'},
  cshell: {t: 8, n: 1, in: {steel: 2, plastic: 2, explosives: 1}}, eshell: {t: 8, n: 1, in: {steel: 2, plastic: 2, explosives: 2}},
  express_belt: {t: .5, n: 1, in: {gear: 10, fast_belt: 1}, fin: {lube: 20}, by: 'assembler'}, express_under: {t: 2, n: 2, in: {gear: 80, fast_under: 2}, fin: {lube: 40}, by: 'assembler'}, express_splitter: {t: 2, n: 1, in: {gear: 10, adv_circuit: 10, fast_splitter: 1}, fin: {lube: 80}, by: 'assembler'},
  bulk_inserter: {t: .5, n: 1, in: {gear: 15, circuit: 15, adv_circuit: 1, fast_inserter: 1}}, substation: {t: .5, n: 1, in: {steel: 10, adv_circuit: 5, cable: 6}}, hazard: {t: .25, n: 10, in: {concrete: 10}}, rhazard: {t: .25, n: 10, in: {refined: 10}}, refined: {t: 15, n: 10, in: {concrete: 20, stick: 8, steel: 1}, fin: {water: 100}, by: 'assembler'},
  landfill: {t: .5, n: 1, in: {stone: 50}}, gate: {t: .5, n: 1, in: {wall: 1, circuit: 2, steel: 2}}, active: {t: .5, n: 1, in: {steel_chest: 1, circuit: 3, adv_circuit: 1}}, buffer: {t: .5, n: 1, in: {steel_chest: 1, circuit: 3, adv_circuit: 1}},
  mover: {t: 2, n: 1, in: {engine_unit: 1, steel: 1, pipe: 1}}, tanker: {t: 1.5, n: 1, in: {gear: 10, steel: 16, pipe: 8, tank: 1}}, signal: {t: .5, n: 1, in: {circuit: 1, iron_plate: 5}}, chain_signal: {t: .5, n: 1, in: {circuit: 1, iron_plate: 5}}, barrel: {t: 1, n: 1, in: {steel: 1}},
  coal_oil: {t: 5, n: 0, in: {coal: 10}, fin: {heavy: 25, steam: 50}, fout: {heavy: 90, light: 20, gas: 10}, by: 'refinery', out: 'heavy', n2: 'Нефть из угля'},
  shotgun: {t: 10, n: 1, in: {iron_plate: 15, gear: 5, copper_plate: 10, wood: 5}}, combat_shotgun: {t: 10, n: 1, in: {steel: 15, gear: 5, copper_plate: 10, wood: 10}},
  shell: {t: 3, n: 1, in: {copper_plate: 2, iron_plate: 2}}, pshell: {t: 8, n: 2, in: {shell: 2, steel: 1, copper_plate: 2}}, umag: {t: 10, n: 1, in: {pmag: 1, u238: 1}},
  launcher: {t: 10, n: 1, in: {iron_plate: 5, gear: 5, circuit: 5}}, rkt: {t: 8, n: 1, in: {circuit: 1, explosives: 1, iron_plate: 2}}, erkt: {t: 8, n: 1, in: {rkt: 1, explosives: 2}}, nuke: {t: 50, n: 1, in: {explosives: 10, proc_unit: 10, u235: 30}},
  flamer: {t: 10, n: 1, in: {steel: 5, gear: 10}}, flame_ammo: {t: 6, n: 1, in: {steel: 5}, fin: {crude: 100}, by: 'chem'}, flame_turret: {t: 20, n: 1, in: {steel: 30, gear: 15, pipe: 10, engine_unit: 5}},
  poison: {t: 8, n: 1, in: {steel: 3, circuit: 3, coal: 10}}, slow: {t: 8, n: 1, in: {steel: 2, circuit: 2, coal: 5}}, cluster: {t: 8, n: 1, in: {grenade: 7, explosives: 5, steel: 5}}, cliff_bomb: {t: 8, n: 1, in: {explosives: 10, grenade: 1, steel: 1}},
  defender: {t: 8, n: 1, in: {circuit: 3, gear: 3, pmag: 3}}, distractor: {t: 15, n: 1, in: {defender: 4, adv_circuit: 3}}, destroyer: {t: 15, n: 1, in: {distractor: 4, speed_module: 1}},
  landmine: {t: 5, n: 4, in: {steel: 1, explosives: 2}}, ucshell: {t: 12, n: 1, in: {cshell: 1, u238: 1}}, ueshell: {t: 12, n: 1, in: {eshell: 1, u238: 1}},
  arty: {t: 40, n: 1, in: {steel: 60, concrete: 60, gear: 40, adv_circuit: 20}}, arty_wagon: {t: 4, n: 1, in: {engine_unit: 64, adv_circuit: 20, gear: 10, pipe: 16, steel: 40}}, arty_shell: {t: 15, n: 1, in: {eshell: 4, radar: 1, explosives: 8}}, arty_remote: {t: .5, n: 1, in: {proc_unit: 1, radar: 1}},
  modular_armor: {t: 15, n: 1, in: {adv_circuit: 30, steel: 50}}, power_armor: {t: 20, n: 1, in: {proc_unit: 40, electric_engine: 20, steel: 40}}, power_armor2: {t: 25, n: 1, in: {proc_unit: 60, electric_engine: 40, lds: 30, speed_module2: 25, eff_module2: 25}},
  solar_eq: {t: 10, n: 1, in: {solar: 1, adv_circuit: 2, steel: 5}}, fusion_eq: {t: 10, n: 1, in: {proc_unit: 200, lds: 50}}, battery_eq: {t: 10, n: 1, in: {battery: 5, steel: 10}}, battery_eq2: {t: 10, n: 1, in: {battery_eq: 10, proc_unit: 15, lds: 5}},
  shield_eq: {t: 10, n: 1, in: {adv_circuit: 5, steel: 10}}, shield_eq2: {t: 10, n: 1, in: {shield_eq: 10, proc_unit: 5, lds: 5}}, exo_eq: {t: 10, n: 1, in: {proc_unit: 10, electric_engine: 30, steel: 20}}, port_eq: {t: 10, n: 1, in: {adv_circuit: 10, gear: 40, steel: 20, battery: 45}}, port_eq2: {t: 20, n: 1, in: {port_eq: 5, proc_unit: 100, lds: 20}},
  laser_eq: {t: 10, n: 1, in: {proc_unit: 20, lds: 5, laser: 5}}, zap_eq: {t: 10, n: 1, in: {proc_unit: 5, laser: 10, steel: 20}}, zap_remote: {t: .5, n: 1, in: {circuit: 1}}, night_eq: {t: 10, n: 1, in: {adv_circuit: 5, steel: 10}}, belt_eq: {t: 10, n: 1, in: {adv_circuit: 5, steel: 10}},
  spidertron: {t: 10, n: 1, in: {fish: 1, fusion_eq: 2, exo_eq: 4, launcher: 4, radar: 2, eff_module3: 2, lds: 150, proc_unit: 16}}, spider_remote: {t: .5, n: 1, in: {proc_unit: 1, radar: 1}},
  laser: {t: 20, n: 1, in: {steel: 20, circuit: 20, battery: 12}}, black: {t: 10, n: 2, in: {pmag: 1, grenade: 1, wall: 2}},
  pistol: {t: 5, n: 1, in: {iron_plate: 5, copper_plate: 5}}, smg: {t: 10, n: 1, in: {iron_plate: 10, gear: 10, copper_plate: 5}},
  turret: {t: 8, n: 1, in: {iron_plate: 20, gear: 10, copper_plate: 10}}, wall: {t: .5, n: 1, in: {brick: 5}},
  light_armor: {t: 3, n: 1, in: {iron_plate: 40}}, heavy_armor: {t: 8, n: 1, in: {copper_plate: 100, steel: 50}}, repair: {t: .5, n: 1, in: {circuit: 2, gear: 2}},
  adv_circuit: {t: 6, n: 1, in: {circuit: 2, plastic: 2, cable: 4}}, blue: {t: 24, n: 2, in: {engine_unit: 2, adv_circuit: 3, sulfur: 1}},
  pumpjack: {t: 5, n: 1, in: {steel: 5, gear: 10, circuit: 5, pipe: 10}}, refinery: {t: 8, n: 1, in: {steel: 15, gear: 10, circuit: 10, pipe: 10, brick: 10}},
  chem: {t: 5, n: 1, in: {steel: 5, gear: 5, circuit: 5, pipe: 5}}, tank: {t: 3, n: 1, in: {iron_plate: 20, steel: 5}}, electric_furnace: {t: 5, n: 1, in: {steel: 10, adv_circuit: 5, brick: 10}},
  lds: {t: 15, n: 1, in: {copper_plate: 20, steel: 2, plastic: 5}}, robot_frame: {t: 20, n: 1, in: {battery: 2, electric_engine: 1, circuit: 3, steel: 1}},
  speed_module: {t: 15, n: 1, in: {adv_circuit: 5, circuit: 5}}, prod_module: {t: 15, n: 1, in: {adv_circuit: 5, circuit: 5}},
  solar: {t: 10, n: 1, in: {copper_plate: 5, circuit: 15, steel: 5}}, accumulator: {t: 10, n: 1, in: {iron_plate: 2, battery: 5}}, lamp: {t: .5, n: 1, in: {circuit: 1, cable: 3, iron_plate: 1}},
  station: {t: .5, n: 1, in: {circuit: 5, iron_plate: 6, stick: 6, steel: 3}}, loco: {t: 4, n: 1, in: {engine_unit: 20, circuit: 10, steel: 30}}, wagon: {t: 1, n: 1, in: {gear: 10, iron_plate: 20, steel: 20}},
  roboport: {t: 5, n: 1, in: {adv_circuit: 45, gear: 45, steel: 45}}, build_bot: {t: .5, n: 1, in: {robot_frame: 1, circuit: 2}}, logi_bot: {t: .5, n: 1, in: {robot_frame: 1, adv_circuit: 2}},
  provider: {t: .5, n: 1, in: {steel_chest: 1, circuit: 3, adv_circuit: 1}}, storage: {t: .5, n: 1, in: {steel_chest: 1, circuit: 3, adv_circuit: 1}}, requester: {t: .5, n: 1, in: {steel_chest: 1, circuit: 3, adv_circuit: 1}},
  eff_module: {t: 15, n: 1, in: {adv_circuit: 5, circuit: 5}}, speed_module2: {t: 30, n: 1, in: {speed_module: 4, adv_circuit: 5, proc_unit: 5}}, speed_module3: {t: 60, n: 1, in: {speed_module2: 4, adv_circuit: 5, proc_unit: 5}}, prod_module2: {t: 30, n: 1, in: {prod_module: 4, adv_circuit: 5, proc_unit: 5}}, prod_module3: {t: 60, n: 1, in: {prod_module2: 4, adv_circuit: 5, proc_unit: 5}}, eff_module2: {t: 30, n: 1, in: {eff_module: 4, adv_circuit: 5, proc_unit: 5}}, eff_module3: {t: 60, n: 1, in: {eff_module2: 4, adv_circuit: 5, proc_unit: 5}}, 
  beacon: {t: 15, n: 1, in: {adv_circuit: 20, circuit: 20, cable: 10, steel: 10}}, radar: {t: .5, n: 1, in: {circuit: 5, gear: 5, iron_plate: 10}}, satellite: {t: 5, n: 1, in: {accumulator: 100, lds: 100, proc_unit: 100, solar: 100, rocket_fuel: 50, radar: 5}},
  centrifuge: {t: 4, n: 1, in: {adv_circuit: 100, concrete: 100, gear: 100, steel: 50}}, reactor: {t: 8, n: 1, in: {adv_circuit: 500, concrete: 500, copper_plate: 500, steel: 500}}, heat_pipe: {t: 1, n: 1, in: {copper_plate: 20, steel: 10}},
  exchanger: {t: 3, n: 1, in: {copper_plate: 100, pipe: 10, steel: 10}}, turbine: {t: 3, n: 1, in: {copper_plate: 50, gear: 50, pipe: 20}}, fuel_cell: {t: 10, n: 10, in: {iron_plate: 10, u235: 1, u238: 19}},
  // rare — редкая вторая находка вместо основной, extra — что выходит вдобавок, cat — сколько из полученного было вложено
  uranium: {t: 12, n: 1, in: {uranium_ore: 10}, by: 'centrifuge', out: 'u238', rare: ['u235', .007], n2: 'Переработка урана'}, kovarex: {t: 60, n: 41, in: {u235: 40, u238: 5}, by: 'centrifuge', out: 'u235', extra: {u238: 2}, cat: 40, n2: 'Обогащение урана'},
  reprocess: {t: 60, n: 3, in: {spent_cell: 5}, by: 'centrifuge', out: 'u238', n2: 'Переработка стержней'}, nuclear_fuel: {t: 90, n: 1, in: {rocket_fuel: 1, u235: 1}, by: 'centrifuge'},
  rail: {t: .5, n: 2, in: {stone: 1, steel: 1, stick: 1}}, purple: {t: 21, n: 3, in: {rail: 30, electric_furnace: 1, prod_module: 1}}, yellow: {t: 21, n: 3, in: {lds: 3, proc_unit: 2, robot_frame: 1}},
  assembler3: {t: .5, n: 1, in: {assembler2: 2, speed_module: 4}}, silo: {t: 30, n: 1, in: {steel: 1000, concrete: 1000, pipe: 100, proc_unit: 200, electric_engine: 200}},
  // by — где делают, руками такое не собрать; fin и fout — жидкости; out — что получается, если имя рецепта другое
  engine_unit: {t: 10, n: 1, in: {steel: 1, gear: 1, pipe: 2}, by: 'assembler'},
  plastic: {t: 1, n: 2, in: {coal: 1}, fin: {gas: 20}, by: 'chem'}, sulfur: {t: 1, n: 2, in: {}, fin: {water: 30, gas: 30}, by: 'chem'},
  solid: {t: 1, n: 1, in: {}, fin: {gas: 20}, by: 'chem', n2: 'Топливо из газа'}, solid_light: {t: 1, n: 1, in: {}, fin: {light: 10}, by: 'chem', out: 'solid', n2: 'Топливо из лёгкой нефти'}, solid_heavy: {t: 1, n: 1, in: {}, fin: {heavy: 20}, by: 'chem', out: 'solid', n2: 'Топливо из тяжёлой нефти'},
  crack_heavy: {t: 2, n: 0, in: {}, fin: {heavy: 40, water: 30}, fout: {light: 30}, by: 'chem', out: 'light', n2: 'Тяжёлая нефть в лёгкую'}, crack_light: {t: 2, n: 0, in: {}, fin: {light: 30, water: 30}, fout: {gas: 20}, by: 'chem', out: 'gas', n2: 'Лёгкая нефть в газ'},
  acid: {t: 1, n: 0, in: {iron_plate: 1, sulfur: 5}, fin: {water: 100}, fout: {acid: 50}, by: 'chem'}, lube: {t: 1, n: 0, in: {}, fin: {heavy: 10}, fout: {lube: 10}, by: 'chem'},
  battery: {t: 4, n: 1, in: {iron_plate: 1, copper_plate: 1}, fin: {acid: 20}, by: 'chem'},
  electric_engine: {t: 10, n: 1, in: {engine_unit: 1, circuit: 2}, fin: {lube: 15}, by: 'assembler'}, proc_unit: {t: 10, n: 1, in: {circuit: 20, adv_circuit: 2}, fin: {acid: 5}, by: 'assembler'},
  rocket_fuel: {t: 15, n: 1, in: {solid: 10}, fin: {light: 10}, by: 'assembler'}, concrete: {t: 10, n: 10, in: {brick: 5, iron_ore: 1}, fin: {water: 100}, by: 'assembler'},
  rocket_part: {t: 3, n: 0, in: {lds: 10, proc_unit: 10, rocket_fuel: 10}, by: 'silo'},
  basic_oil: {t: 5, n: 0, in: {}, fin: {crude: 100}, fout: {gas: 45}, by: 'refinery', out: 'gas', n2: 'Простая переработка'}, adv_oil: {t: 5, n: 0, in: {}, fin: {crude: 100, water: 50}, fout: {heavy: 25, light: 45, gas: 55}, by: 'refinery', out: 'heavy', n2: 'Полная переработка'},
};
// Технологии: n порций, каждая t секунд и по одной колбе каждого цвета. made — открывается сама, когда предмет сделан столько раз
const TECH = {
  automation: {n: 'Автоматизация', cost: 10, t: 10, packs: ['red'], need: [], open: ['assembler', 'long_inserter']},
  logistics: {n: 'Логистика', cost: 20, t: 15, packs: ['red'], need: [], open: ['under', 'splitter']},
  fast_ins: {n: 'Быстрый манипулятор', cost: 30, t: 15, packs: ['red'], need: [], open: ['fast_inserter']},
  steel: {n: 'Выплавка стали', cost: 50, t: 5, packs: ['red'], need: [], open: ['steel', 'steel_chest']},
  turrets: {n: 'Турели', cost: 10, t: 10, packs: ['red'], need: [], open: ['turret']},
  walls: {n: 'Каменные стены', cost: 10, t: 10, packs: ['red'], need: [], open: ['wall']},
  military: {n: 'Военное дело', cost: 10, t: 15, packs: ['red'], need: [], open: ['smg', 'shotgun', 'shell']},
  green: {n: 'Зелёная наука', cost: 75, t: 5, packs: ['red'], need: [], open: ['green']},
  axe: {n: 'Стальная кирка', made: ['steel', 50], need: ['steel'], open: [], note: 'Ручная добыча вдвое быстрее'},
  heavy: {n: 'Тяжёлая броня', cost: 30, t: 30, packs: ['red'], need: ['military', 'steel'], open: ['heavy_armor']},
  military2: {n: 'Военное дело 2', cost: 20, t: 15, packs: ['red', 'green'], need: ['military', 'steel', 'green'], open: ['pmag', 'grenade']},
  black: {n: 'Военная наука', cost: 30, t: 15, packs: ['red', 'green'], need: ['military2', 'walls'], open: ['black']},
  cars: {n: 'Автомобили', cost: 100, t: 30, packs: ['red', 'green'], need: ['engines', 'logistics2'], open: ['car']}, explosives: {n: 'Взрывчатка', cost: 100, t: 15, packs: ['red', 'green'], need: ['sulfur'], open: ['explosives']}, cliffs: {n: 'Взрывчатка для обрывов', cost: 200, t: 15, packs: ['red', 'green'], need: ['explosives', 'military2'], open: ['cliff_bomb']},
  tank_car: {n: 'Танк', cost: 250, t: 30, packs: ['red', 'green', 'black', 'blue'], need: ['cars', 'explosives', 'military3'], open: ['tank_car', 'cshell', 'eshell']},
  military3: {n: 'Военное дело 3', cost: 100, t: 60, packs: ['red', 'green', 'black', 'blue'], need: ['black', 'blue'], open: ['pshell', 'poison', 'slow']}, military4: {n: 'Военное дело 4', cost: 150, t: 45, packs: ['red', 'green', 'black', 'blue', 'yellow'], need: ['military3', 'yellow'], open: ['combat_shotgun', 'cluster']},
  laser: {n: 'Лазерные турели', cost: 150, t: 30, packs: ['red', 'green', 'black', 'blue'], need: ['black', 'blue', 'battery', 'turrets'], open: ['laser']}, uranium_ammo: {n: 'Урановые патроны', cost: 1000, t: 45, packs: ['red', 'green', 'black', 'blue', 'yellow'], need: ['military4', 'uranium'], open: ['umag', 'ucshell', 'ueshell']},
  damage1: {n: 'Урон оружия 1', cost: 100, t: 30, packs: ['red'], need: ['military'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 10% сильнее, турели тоже'},
  rate1: {n: 'Темп стрельбы 1', cost: 100, t: 30, packs: ['red'], need: ['military'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 10% чаще'},
  damage2: {n: 'Урон оружия 2', cost: 200, t: 30, packs: ['red', 'green'], need: ['damage1', 'green'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 10% сильнее, турели тоже'},
  rate2: {n: 'Темп стрельбы 2', cost: 200, t: 30, packs: ['red', 'green'], need: ['rate1', 'green'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 20% чаще'},
  damage3: {n: 'Урон оружия 3', cost: 300, t: 60, packs: ['red', 'green', 'black'], need: ['damage2', 'black'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 20% сильнее, турели тоже'},
  rate3: {n: 'Темп стрельбы 3', cost: 300, t: 60, packs: ['red', 'green', 'black'], need: ['rate2', 'black'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 20% чаще'},
  damage4: {n: 'Урон оружия 4', cost: 400, t: 60, packs: ['red', 'green', 'black'], need: ['damage3'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 20% сильнее, турели тоже'},
  rate4: {n: 'Темп стрельбы 4', cost: 400, t: 60, packs: ['red', 'green', 'black'], need: ['rate3'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 30% чаще'},
  damage5: {n: 'Урон оружия 5', cost: 500, t: 60, packs: ['red', 'green', 'black', 'blue'], need: ['damage4', 'blue'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 20% сильнее, турели тоже, а снаряды танка на 90%'},
  rate5: {n: 'Темп стрельбы 5', cost: 500, t: 60, packs: ['red', 'green', 'black', 'blue'], need: ['rate4', 'blue'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 30% чаще'},
  damage6: {n: 'Урон оружия 6', cost: 600, t: 60, packs: ['red', 'green', 'black', 'blue', 'yellow'], need: ['damage5', 'yellow'], open: [], icon: 'pmag', note: 'Пули и дробь бьют на 40% сильнее, турели тоже, а снаряды танка на 130%'},
  rate6: {n: 'Темп стрельбы 6', cost: 600, t: 60, packs: ['red', 'green', 'black', 'blue', 'yellow'], need: ['rate5', 'yellow'], open: [], icon: 'turret', note: 'Оружие и турели стреляют на 40% чаще'},
  damage_inf: {n: 'Урон оружия', cost: 1000, twice: 1, t: 60, packs: ['red', 'green', 'black', 'blue', 'yellow', 'space'], need: ['damage6', 'space'], open: [], icon: 'umag', note: 'Каждый уровень даёт ещё 40% урона пулям и 100% снарядам танка. Уровней сколько угодно'},
  automation2: {n: 'Автоматизация 2', cost: 40, t: 15, packs: ['red', 'green'], need: ['automation', 'steel', 'green'], open: ['assembler2']},
  smelting: {n: 'Улучшенная плавка', cost: 75, t: 30, packs: ['red', 'green'], need: ['steel', 'green'], open: ['steel_furnace']},
  power: {n: 'Дальние линии', cost: 120, t: 30, packs: ['red', 'green'], need: ['steel', 'green'], open: ['medium_pole', 'big_pole']},
  engines: {n: 'Моторы', cost: 100, t: 15, packs: ['red', 'green'], need: ['steel', 'green'], open: ['engine_unit']},
  fluids: {n: 'Хранение жидкостей', cost: 50, t: 15, packs: ['red', 'green'], need: ['automation2', 'engines'], open: ['tank', 'mover', 'barrel']},
  oil: {n: 'Добыча нефти', cost: 100, t: 30, packs: ['red', 'green'], need: ['fluids'], open: ['pumpjack']},
  refining: {n: 'Переработка нефти', made: ['crude', 1], need: ['oil'], open: ['refinery', 'chem', 'basic_oil', 'solid']},
  plastics: {n: 'Пластик', cost: 200, t: 30, packs: ['red', 'green'], need: ['refining'], open: ['plastic']},
  sulfur: {n: 'Сера', cost: 150, t: 30, packs: ['red', 'green'], need: ['refining'], open: ['sulfur', 'acid']},
  adv_circuit: {n: 'Красные схемы', cost: 200, t: 15, packs: ['red', 'green'], need: ['plastics'], open: ['adv_circuit']},
  blue: {n: 'Синяя наука', cost: 75, t: 10, packs: ['red', 'green'], need: ['adv_circuit', 'sulfur'], open: ['blue']},
  adv_oil: {n: 'Полная переработка нефти', cost: 75, t: 30, packs: ['red', 'green', 'blue'], need: ['blue'], open: ['adv_oil', 'crack_heavy', 'crack_light', 'solid_light', 'solid_heavy']},
  smelting2: {n: 'Электрическая плавка', cost: 250, t: 30, packs: ['red', 'green', 'blue'], need: ['smelting', 'blue'], open: ['electric_furnace']},
  battery: {n: 'Батареи', cost: 150, t: 30, packs: ['red', 'green'], need: ['sulfur'], open: ['battery']},
  lamp: {n: 'Лампы', cost: 10, t: 15, packs: ['red'], need: [], open: ['lamp']},
  solar: {n: 'Солнечная энергия', cost: 250, t: 30, packs: ['red', 'green'], need: ['steel', 'green'], open: ['solar']},
  accumulator: {n: 'Аккумуляторы', cost: 150, t: 30, packs: ['red', 'green'], need: ['battery', 'power'], open: ['accumulator']},
  concrete: {n: 'Бетон', cost: 250, t: 30, packs: ['red', 'green'], need: ['smelting', 'automation2'], open: ['concrete', 'refined', 'hazard', 'rhazard']},
  railway: {n: 'Железная дорога', cost: 75, t: 30, packs: ['red', 'green'], need: ['engines', 'logistics2'], open: ['rail', 'loco', 'wagon']},
  autotrain: {n: 'Станции и расписание', cost: 200, t: 30, packs: ['red', 'green'], need: ['railway'], open: ['station', 'signal', 'chain_signal']},
  modules: {n: 'Модули', cost: 100, t: 30, packs: ['red', 'green'], need: ['adv_circuit'], open: [], note: 'Открывает исследования модулей для машин'},
  speed_module: {n: 'Модуль скорости', cost: 50, t: 30, packs: ['red', 'green'], need: ['modules'], open: ['speed_module']},
  prod_module: {n: 'Модуль продуктивности', cost: 50, t: 30, packs: ['red', 'green'], need: ['modules'], open: ['prod_module']},
  eff_module: {n: 'Модуль экономии', cost: 50, t: 30, packs: ['red', 'green'], need: ['modules'], open: ['eff_module']},
  speed_module2: {n: 'Модуль скорости 2', cost: 75, t: 30, packs: ['red', 'green', 'blue'], need: ['speed_module', 'proc_unit'], open: ['speed_module2']}, speed_module3: {n: 'Модуль скорости 3', cost: 300, t: 60, packs: ['red', 'green', 'blue', 'purple'], need: ['speed_module2', 'purple'], open: ['speed_module3']},
  prod_module2: {n: 'Модуль продуктивности 2', cost: 75, t: 30, packs: ['red', 'green', 'blue'], need: ['prod_module', 'proc_unit'], open: ['prod_module2']}, prod_module3: {n: 'Модуль продуктивности 3', cost: 300, t: 60, packs: ['red', 'green', 'blue', 'purple'], need: ['prod_module2', 'purple'], open: ['prod_module3']},
  eff_module2: {n: 'Модуль экономии 2', cost: 75, t: 30, packs: ['red', 'green', 'blue'], need: ['eff_module', 'proc_unit'], open: ['eff_module2']}, eff_module3: {n: 'Модуль экономии 3', cost: 300, t: 60, packs: ['red', 'green', 'blue', 'purple'], need: ['eff_module2', 'purple'], open: ['eff_module3']},
  beacon: {n: 'Маяки', cost: 75, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['proc_unit', 'purple', 'modules'], open: ['beacon']}, radar: {n: 'Радар', cost: 20, t: 10, packs: ['red'], need: [], open: ['radar']},
  uranium_mining: {n: 'Добыча урана', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['blue', 'concrete'], open: [], icon: 'uranium_ore', note: 'Электрический бур берёт урановую руду, если подвести к нему серную кислоту. На карте уран ярко-зелёный'},
  uranium: {n: 'Переработка урана', made: ['uranium_ore', 1], need: ['uranium_mining'], open: ['centrifuge', 'uranium']},
  nuclear_power: {n: 'Атомная энергия', cost: 800, t: 30, packs: ['red', 'green', 'blue'], need: ['uranium'], open: ['reactor', 'heat_pipe', 'exchanger', 'turbine', 'fuel_cell']},
  reprocess: {n: 'Переработка стержней', cost: 50, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['nuclear_power', 'purple'], open: ['reprocess']},
  kovarex: {n: 'Обогащение урана', cost: 1500, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['uranium', 'purple', 'rocket_fuel'], open: ['kovarex', 'nuclear_fuel']},
  mining1: {n: 'Продуктивность добычи', cost: 250, t: 60, packs: ['red', 'green'], need: ['steel', 'green'], open: [], icon: 'drill', note: 'Буры и вышки дают на 10% больше из той же руды'},
  mining2: {n: 'Продуктивность добычи 2', cost: 500, t: 60, packs: ['red', 'green', 'blue'], need: ['mining1', 'blue'], open: [], icon: 'drill', note: 'Ещё 10%'}, mining3: {n: 'Продуктивность добычи 3', cost: 1000, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['mining2', 'purple', 'yellow'], open: [], icon: 'drill', note: 'Ещё 10%'},
  space: {n: 'Космическая наука', made: ['space', 1], need: ['silo'], open: [], icon: 'space', note: 'Запустите ракету со спутником, и в шахте появится 1000 космических колб. Они открывают бесконечные исследования'},
  mining_inf: {n: 'Продуктивность добычи', cost: 2500, step: 2500, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow', 'space'], need: ['mining3', 'space'], open: [], icon: 'drill', note: 'Каждый уровень даёт ещё 10% руды и нефти. Уровней сколько угодно'},
  bot_speed_inf: {n: 'Скорость роботов', cost: 1000, twice: 1, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow', 'space'], need: ['bot_speed5', 'space'], open: [], icon: 'logi_bot', note: 'Каждый уровень ускоряет роботов на 65%. Уровней сколько угодно'},
  lube: {n: 'Смазка', cost: 50, t: 30, packs: ['red', 'green', 'blue'], need: ['adv_oil'], open: ['lube']},
  electric_engine: {n: 'Электромоторы', cost: 50, t: 30, packs: ['red', 'green', 'blue'], need: ['lube'], open: ['electric_engine']},
  robotics: {n: 'Робототехника', cost: 75, t: 30, packs: ['red', 'green', 'blue'], need: ['battery', 'electric_engine'], open: ['robot_frame']},
  construction: {n: 'Строительные роботы', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['robotics'], open: ['roboport', 'build_bot', 'provider', 'storage']},
  logistic_bots: {n: 'Логистические роботы', cost: 250, t: 30, packs: ['red', 'green', 'blue'], need: ['construction'], open: ['logi_bot'], note: 'Роботы приносят вещи и вам: закажите их в окне чертежей'},
  logistic_system: {n: 'Снабжение по запросу', cost: 500, t: 30, packs: ['red', 'green', 'blue', 'yellow'], need: ['logistic_bots', 'yellow'], open: ['requester', 'active', 'buffer']},
  bot_speed: {n: 'Скорость роботов', cost: 50, t: 30, packs: ['red', 'green', 'blue'], need: ['construction'], open: [], icon: 'logi_bot', note: 'Роботы летают на 35% быстрее'},
  bot_speed2: {n: 'Скорость роботов 2', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['bot_speed'], open: [], icon: 'logi_bot', note: 'Ещё на 40% быстрее'},
  bot_speed3: {n: 'Скорость роботов 3', cost: 150, t: 60, packs: ['red', 'green', 'blue', 'yellow'], need: ['bot_speed2', 'yellow'], open: [], icon: 'logi_bot', note: 'Ещё на 45% быстрее'},
  bot_speed4: {n: 'Скорость роботов 4', cost: 250, t: 60, packs: ['red', 'green', 'blue', 'yellow'], need: ['bot_speed3'], open: [], icon: 'logi_bot', note: 'Ещё на 55% быстрее'},
  bot_speed5: {n: 'Скорость роботов 5', cost: 500, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['bot_speed4', 'purple'], open: [], icon: 'logi_bot', note: 'Ещё на 65% быстрее'},
  bot_cargo: {n: 'Груз роботов', cost: 200, t: 30, packs: ['red', 'green', 'blue'], need: ['logistic_bots'], open: [], icon: 'logi_bot', note: 'Логистические роботы носят по 2 предмета'},
  bot_cargo2: {n: 'Груз роботов 2', cost: 300, t: 60, packs: ['red', 'green', 'blue', 'purple'], need: ['bot_cargo', 'purple'], open: [], icon: 'logi_bot', note: 'И по 3 предмета'},
  bot_cargo3: {n: 'Груз роботов 3', cost: 450, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['bot_cargo2', 'yellow'], open: [], icon: 'logi_bot', note: 'И по 4 предмета'},
  lds: {n: 'Лёгкие конструкции', cost: 300, t: 45, packs: ['red', 'green', 'blue'], need: ['smelting', 'blue'], open: ['lds']},
  proc_unit: {n: 'Синие схемы', cost: 300, t: 30, packs: ['red', 'green', 'blue'], need: ['blue'], open: ['proc_unit']},
  rocket_fuel: {n: 'Ракетное топливо', cost: 300, t: 45, packs: ['red', 'green', 'blue'], need: ['adv_oil'], open: ['rocket_fuel']},
  purple: {n: 'Фиолетовая наука', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['smelting2', 'prod_module', 'railway'], open: ['purple']},
  yellow: {n: 'Жёлтая наука', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['robotics', 'lds', 'proc_unit'], open: ['yellow']},
  automation3: {n: 'Автоматизация 3', cost: 150, t: 60, packs: ['red', 'green', 'blue', 'purple'], need: ['electric_engine', 'purple', 'speed_module'], open: ['assembler3']},
  silo: {n: 'Ракетная шахта', cost: 1000, t: 60, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['concrete', 'rocket_fuel', 'purple', 'yellow', 'speed_module'], open: ['silo', 'rocket_part', 'satellite']},
  logistics3: {n: 'Логистика 3', cost: 300, t: 15, packs: ['red', 'green', 'blue', 'purple'], need: ['logistics2', 'lube', 'purple'], open: ['express_belt', 'express_under', 'express_splitter']},
  bulk: {n: 'Пакетный манипулятор', cost: 150, t: 30, packs: ['red', 'green'], need: ['logistics2', 'adv_circuit', 'fast_ins'], open: ['bulk_inserter']}, power2: {n: 'Подстанции', cost: 100, t: 45, packs: ['red', 'green', 'blue'], need: ['power', 'blue'], open: ['substation']},
  landfill: {n: 'Насыпь', cost: 50, t: 30, packs: ['red', 'green'], need: ['green'], open: ['landfill']}, gate: {n: 'Ворота', cost: 100, t: 30, packs: ['red', 'green'], need: ['walls', 'military2'], open: ['gate']},
  hand1: {n: 'Горсть манипулятора 1', cost: 200, t: 30, packs: ['red', 'green'], need: ['bulk'], open: []},
  hand2: {n: 'Горсть манипулятора 2', cost: 250, t: 30, packs: ['red', 'green'], need: ['hand1'], open: []},
  hand3: {n: 'Горсть манипулятора 3', cost: 250, t: 30, packs: ['red', 'green', 'blue'], need: ['hand2', 'blue'], open: []},
  hand4: {n: 'Горсть манипулятора 4', cost: 250, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['hand3', 'purple'], open: []},
  hand5: {n: 'Горсть манипулятора 5', cost: 300, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['hand4', 'purple'], open: []},
  hand6: {n: 'Горсть манипулятора 6', cost: 400, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['hand5', 'purple'], open: []},
  hand7: {n: 'Горсть манипулятора 7', cost: 600, t: 30, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['hand6', 'yellow'], open: []},
  labs1: {n: 'Скорость лабораторий 1', cost: 100, t: 30, packs: ['red', 'green'], need: ['automation2'], open: []},
  labs2: {n: 'Скорость лабораторий 2', cost: 200, t: 30, packs: ['red', 'green'], need: ['labs1'], open: []},
  labs3: {n: 'Скорость лабораторий 3', cost: 250, t: 30, packs: ['red', 'green', 'blue'], need: ['labs2', 'blue'], open: []},
  labs4: {n: 'Скорость лабораторий 4', cost: 500, t: 30, packs: ['red', 'green', 'blue'], need: ['labs3', 'blue'], open: []},
  labs5: {n: 'Скорость лабораторий 5', cost: 500, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['labs4', 'purple'], open: []},
  labs6: {n: 'Скорость лабораторий 6', cost: 500, t: 30, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['labs5', 'yellow'], open: []},
  tanker: {n: 'Вагон-цистерна', cost: 200, t: 30, packs: ['red', 'green'], need: ['railway', 'fluids'], open: ['tanker']}, coal_oil: {n: 'Нефть из угля', cost: 200, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['adv_oil', 'purple'], open: ['coal_oil']},
  brakes1: {n: 'Тормоза поездов 1', cost: 100, t: 30, packs: ['red', 'green', 'blue'], need: ['railway', 'blue'], open: []},
  brakes2: {n: 'Тормоза поездов 2', cost: 200, t: 30, packs: ['red', 'green', 'blue'], need: ['brakes1'], open: []},
  brakes3: {n: 'Тормоза поездов 3', cost: 250, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['brakes2', 'purple'], open: []},
  brakes4: {n: 'Тормоза поездов 4', cost: 350, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['brakes3', 'purple'], open: []},
  brakes5: {n: 'Тормоза поездов 5', cost: 450, t: 30, packs: ['red', 'green', 'blue', 'purple'], need: ['brakes4', 'purple'], open: []},
  brakes6: {n: 'Тормоза поездов 6', cost: 550, t: 30, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['brakes5', 'yellow'], open: []},
  brakes7: {n: 'Тормоза поездов 7', cost: 650, t: 30, packs: ['red', 'green', 'blue', 'purple', 'yellow'], need: ['brakes6', 'yellow'], open: []},
  logistics2: {n: 'Логистика 2', cost: 200, t: 30, packs: ['red', 'green'], need: ['logistics', 'green'], open: ['fast_belt', 'fast_under', 'fast_splitter']},
};
// Бочки: на каждую жидкость предмет, рецепт налива и рецепт слива
const BARRELS = ['water', 'crude', 'gas', 'light', 'heavy', 'acid', 'lube'];
for (const f of BARRELS) {
  const n = FLUIDS[f].n.toLowerCase(); ITEMS['b_' + f] = {n: 'Бочка: ' + n, stack: 10};
  RECIPES['b_' + f] = {t: .2, n: 1, in: {barrel: 1}, fin: {[f]: 50}, by: 'assembler'}; RECIPES['u_' + f] = {t: .2, n: 1, in: {['b_' + f]: 1}, fout: {[f]: 50}, by: 'assembler', out: 'barrel', n2: 'Слить бочку: ' + n};
  TECH.fluids.open.push('b_' + f, 'u_' + f);
}
// Тяжёлое оружие. Наборы колб: военные, с синей, с жёлтой и бесконечные
{
  const A = ['red', 'green', 'black'], B = [...A, 'blue'], Y = [...B, 'yellow'], X = [...Y, 'space'], add = (id, n, cost, t, packs, need, open, more) => { TECH[id] = {n, cost, t, packs, need, open, ...more}; };
  add('flammables', 'Горючие смеси', 50, 30, ['red', 'green'], ['oil'], []); TECH.flammables.icon = 'flame_ammo'; TECH.flammables.note = 'Нужны для огнемётов и ракет';
  add('flamethrower', 'Огнемёты', 50, 30, A, ['flammables', 'black'], ['flamer', 'flame_ammo', 'flame_turret']);
  add('landmine', 'Мины', 100, 30, A, ['explosives', 'black'], ['landmine']);
  add('rocketry', 'Ракетницы', 120, 15, A, ['explosives', 'flammables', 'black'], ['launcher', 'rkt']);
  add('rocketry2', 'Фугасные ракеты', 100, 30, B, ['rocketry', 'military3'], ['erkt']);
  add('nuke', 'Атомная бомба', 5000, 45, [...B, 'purple', 'yellow'], ['rocketry2', 'military4', 'kovarex', 'proc_unit', 'purple'], ['nuke']);
  add('defender', 'Дроны-защитники', 100, 30, A, ['black'], ['defender']);
  add('distractor', 'Дроны-отвлекатели', 200, 30, B, ['defender', 'military3', 'laser', 'adv_circuit'], ['distractor']);
  add('destroyer', 'Дроны-истребители', 300, 30, Y, ['distractor', 'military4', 'speed_module'], ['destroyer']);
  add('artillery', 'Артиллерия', 2000, 30, Y, ['military4', 'tank_car', 'concrete', 'radar'], ['arty', 'arty_wagon', 'arty_shell', 'arty_remote']);
  const G = ['red', 'green'], C = [...G, 'blue'];
  add('modular_armor', 'Модульная броня', 100, 30, G, ['heavy', 'adv_circuit'], ['modular_armor']);
  add('solar_eq', 'Портативные солнечные панели', 100, 15, G, ['modular_armor', 'solar'], ['solar_eq']);
  add('battery_eq', 'Личный аккумулятор', 50, 15, G, ['solar_eq', 'battery'], ['battery_eq']);
  add('night_eq', 'Ночное видение', 50, 15, G, ['solar_eq'], ['night_eq']); add('belt_eq', 'Устойчивость к конвейерам', 50, 15, G, ['solar_eq'], ['belt_eq']);
  add('shield_eq', 'Энергощит', 150, 15, A, ['solar_eq', 'black'], ['shield_eq']);
  add('power_armor', 'Силовая броня', 200, 30, C, ['modular_armor', 'electric_engine', 'proc_unit'], ['power_armor']);
  add('exo_eq', 'Экзоскелет', 50, 30, C, ['solar_eq', 'electric_engine', 'proc_unit'], ['exo_eq']);
  add('port_eq', 'Личная дронстанция', 50, 30, C, ['solar_eq', 'construction'], ['port_eq']);
  add('laser_eq', 'Личная лазерная защита', 100, 30, [...B, 'yellow'], ['solar_eq', 'laser', 'military3', 'lds', 'yellow'], ['laser_eq']);
  add('zap_eq', 'Разрядная защита', 100, 30, B, ['solar_eq', 'laser', 'military3', 'proc_unit'], ['zap_eq', 'zap_remote']);
  add('fusion_eq', 'Портативный реактор', 200, 30, Y, ['power_armor', 'military3', 'lds', 'yellow'], ['fusion_eq']);
  add('shield_eq2', 'Энергощит 2', 200, 30, B, ['shield_eq', 'military3', 'lds', 'power_armor'], ['shield_eq2']);
  add('battery_eq2', 'Личный аккумулятор 2', 100, 30, [...C, 'yellow'], ['battery_eq', 'lds', 'power_armor', 'yellow'], ['battery_eq2']);
  add('port_eq2', 'Личная дронстанция 2', 250, 30, [...C, 'yellow'], ['port_eq', 'yellow'], ['port_eq2']);
  add('power_armor2', 'Силовая броня 2', 400, 30, Y, ['power_armor', 'military4', 'speed_module2', 'eff_module2', 'yellow'], ['power_armor2']);
  add('spidertron', 'Паукотрон', 2500, 30, [...B, 'purple', 'yellow'], ['fusion_eq', 'exo_eq', 'rocketry2', 'eff_module3', 'radar', 'purple'], ['spidertron', 'spider_remote']);
  const row = (id, n, icon, note, start, list) => list.forEach(([cost, packs, pct], i) => add(id + (i + 1), `${n} ${i + 1}`, cost, 30 + (packs.length > 3 ? 30 : 0), packs, [i ? id + i : start, ...(packs === B ? ['blue'] : packs === Y ? ['yellow'] : [])], [], {icon, note: note(pct)}));
  row('explo', 'Сила взрывов', 'grenade', p => `Гранаты, ракеты, мины и снаряды артиллерии взрываются на ${p}% сильнее`, 'black', [[100, A, 25], [200, B, 20], [300, B, 20], [400, Y, 20], [500, Y, 20], [600, Y, 40]]);
  row('flame', 'Жар огнемётов', 'flame_ammo', p => `Огонь жжёт на ${p}% сильнее`, 'flamethrower', [[100, A, 20], [200, A, 20], [300, B, 20], [400, Y, 30], [500, Y, 30], [600, Y, 40]]);
  row('beam', 'Урон лазеров', 'laser', p => `Лазерные турели и дроны бьют на ${p}% сильнее`, 'laser', [[100, B, 20], [200, B, 20], [300, B, 30], [400, B, 40], [500, Y, 50], [600, Y, 70]]);
  row('beamrate', 'Темп лазеров', 'laser', p => `Лазерные турели стреляют на ${p}% чаще`, 'laser', [[50, B, 10], [100, B, 20], [200, B, 30], [200, B, 30], [200, Y, 40], [350, Y, 40], [450, Y, 50]]);
  row('follow', 'Свита дронов', 'defender', p => `За вами летит на ${p} дронов больше`, 'defender', [[200, A, 5], [300, A, 5], [400, B, 10], [600, Y, 10]]);
  const inf = (id, n, icon, need, cost, note, k = {twice: 1}) => add(id, n, cost, 60, X, [need, 'space'], [], {icon, note: note + '. Уровней сколько угодно', ...k});
  inf('explo_inf', 'Сила взрывов', 'grenade', 'explo6', 1000, 'Каждый уровень даёт ещё 40% силы взрывов'); inf('flame_inf', 'Жар огнемётов', 'flame_ammo', 'flame6', 1000, 'Каждый уровень даёт ещё 20% урона огнём'); inf('beam_inf', 'Урон лазеров', 'laser', 'beam6', 1000, 'Каждый уровень даёт ещё 70% урона лазеров');
  inf('follow_inf', 'Свита дронов', 'destroyer', 'follow4', 1000, 'Каждый уровень даёт ещё 10 дронов', {step: 1000}); inf('arty_range_inf', 'Дальность артиллерии', 'arty', 'artillery', 2000, 'Каждый уровень даёт ещё 30% дальности'); inf('arty_rate_inf', 'Темп артиллерии', 'arty_shell', 'artillery', 2000, 'Каждый уровень даёт ещё 100% темпа');
}
// Логические сети. Рецепты и цена как в Factorio 1.1
Object.assign(ITEMS, {red_wire: {n: 'Красный провод', stack: 200}, green_wire: {n: 'Зелёный провод', stack: 200}, arith: {n: 'Арифметический комбинатор', stack: 50}, decider: {n: 'Решающий комбинатор', stack: 50}, const_comb: {n: 'Постоянный комбинатор', stack: 50}, power_switch: {n: 'Выключатель питания', stack: 50}, speaker: {n: 'Программируемый динамик', stack: 50}});
Object.assign(BUILD, {
  arith: {w: 1, h: 2, dir: 1, kw: 1, electric: 1, d: 'Складывает, умножает и делит сигналы. Сзади вход, спереди по стрелке выход.'}, decider: {w: 1, h: 2, dir: 1, kw: 1, electric: 1, d: 'Сравнивает сигналы и, если условие верно, выдаёт свой. Сзади вход, спереди по стрелке выход.'},
  const_comb: {w: 1, h: 1, dir: 1, d: 'Всё время выдаёт в провод сигналы, которые вы задали. Ток не нужен.'}, power_switch: {w: 2, h: 2, dir: 1, d: 'Ставится между двумя столбами и разрывает линию тока: кнопкой или по условию сети.'},
  speaker: {w: 1, h: 1, kw: 2, electric: 1, d: 'Звучит по условию сети и может вывести на экран ваше сообщение.'}
});
Object.assign(RECIPES, {
  red_wire: {t: .5, n: 1, in: {circuit: 1, cable: 1}}, green_wire: {t: .5, n: 1, in: {circuit: 1, cable: 1}}, arith: {t: .5, n: 1, in: {cable: 5, circuit: 5}}, decider: {t: .5, n: 1, in: {cable: 5, circuit: 5}},
  const_comb: {t: .5, n: 1, in: {cable: 5, circuit: 2}}, power_switch: {t: 2, n: 1, in: {iron_plate: 5, cable: 5, circuit: 2}}, speaker: {t: 2, n: 1, in: {iron_plate: 3, stick: 4, cable: 5, circuit: 4}}
});
TECH.circuits = {n: 'Логические сети', cost: 100, t: 15, packs: ['red', 'green'], need: ['green'], open: ['red_wire', 'green_wire', 'const_comb', 'arith', 'decider', 'power_switch', 'speaker'], icon: 'red_wire'};
TECH.toolbelt = {n: 'Пояс для инструментов', cost: 100, t: 30, packs: ['red', 'green'], need: ['green'], open: [], icon: 'steel_chest', note: 'Ещё 10 ячеек инвентаря'};
const LOCK = {}; for (const t in TECH) for (const i of TECH[t].open) LOCK[i] = t;
const KD = t => BUILD[t].kind || t;      // вид постройки без учёта уровня
const SMELT = {
  iron_ore: {out: 'iron_plate', need: 1, t: 3.2}, copper_ore: {out: 'copper_plate', need: 1, t: 3.2},
  stone: {out: 'brick', need: 2, t: 3.2}, iron_plate: {out: 'steel', need: 5, t: 16, tech: 'steel'},
};
const ORES = [null, 'iron_ore', 'copper_ore', 'coal', 'stone', 'uranium_ore'];

// История: первая ступень. Дальше цели приведут к ракете.
const STORY = ['Вы учёный с исследовательского корабля «Фабрио». На орбите неизвестной планеты корабль разрушился, и спасательный модуль рухнул сюда.',
  'Связи нет, помощи ждать неоткуда. Зато под ногами железо, медь и уголь, а в модуле уцелели бур и печь.',
  'Постройте завод, который однажды соберёт ракету, и улетите с этой планеты.'];
const FINALE = ['Ракета прошла облака, и планета стала маленькой. Впервые после крушения вы видите звёзды без атмосферы.',
  'Из обломков, одного бура и одной печи вы построили завод, который вернул вас в космос. Сигнал спасателям отправлен.',
  'Завод внизу продолжает работать. Можно вернуться к нему в посадочной капсуле и расширять его дальше.'];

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
  ['Найдите гнездо жуков на карте и уничтожьте его', () => S.hives >= 1 || !gen('hive')],
  ['Изучите моторы и соберите автоматом 10 штук', () => S.auto.engine_unit >= 10],
  ['Изучите добычу нефти, найдите чёрно-фиолетовые точки на карте и поставьте там вышку', () => S.made.crude >= 100],
  ['Подведите нефть к нефтезаводу и получите 500 нефтяного газа', () => S.made.gas >= 500],
  ['Изучите пластик и сделайте 20 штук на химзаводе', () => S.made.plastic >= 20],
  ['Сделайте 10 красных схем', () => S.made.adv_circuit >= 10],
  ['Изучите серу и синюю науку, сделайте 10 синих колб', () => S.made.blue >= 10],
  ['Изучите полную переработку нефти', () => S.tech.adv_oil],
  ['Сделайте серную кислоту и 10 батарей на химзаводах', () => S.made.battery >= 10],
  ['Получите смазку и соберите 10 электромоторов в автомате 2: труба подходит сверху', () => S.made.electric_engine >= 10],
  ['Сделайте модуль и вставьте его в машину', () => S.ents.some(e => e.mods && e.mods.length)],
  ['Сделайте 10 фиолетовых колб', () => S.made.purple >= 10],
  ['Сделайте 10 жёлтых колб', () => S.made.yellow >= 10],
  ['Изучите ракетную шахту', () => S.tech.silo],
  ['Постройте ракетную шахту', () => has('silo')],
  ['Соберите ракету: в шахте должно быть 100 частей', () => S.wins > 0 || S.ents.some(e => e.parts >= 100)],
  ['Подойдите к шахте, откройте её и улетайте с планеты', () => S.wins > 0],
  ['Изучите и поставьте радар: он откроет карту', () => has('radar')],
  ['Положите спутник в шахту и запустите ракету', () => S.sats > 0],
  ['Добудьте 10 урановой руды: она ярко-зелёная на карте', () => S.made.uranium_ore >= 10],
  ['Запустите атомный реактор', () => S.ents.some(e => e.type === 'reactor' && e.on)],
  ['Получите ток от паровой турбины', () => S.ents.some(e => e.type === 'turbine' && e.load > .02)],
  ['Поставьте маяк с модулями', () => S.ents.some(e => e.type === 'beacon' && e.on && e.mods)],
  ['Сделайте 10 военных колб', () => S.made.black >= 10],
  ['Поставьте лазерную турель и подведите ток', () => S.ents.some(e => e.type === 'laser' && e.on)],
  ['Соберите машину, сядьте в неё и проедьте 100 клеток', () => S.trip >= 100],
];
