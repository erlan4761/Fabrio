'use strict';
// Достижения и счёт в боях. Симуляция только считает (S.slain, S.byHand, S.deaths, S.lostN), здесь проверка раз в секунду и окна.
// S.feats: достижение -> такт, в который оно получено. В творческом мире достижений нет
const HOUR = 3600 * TPS, bySlain = l => l.reduce((a, k) => a + (S.slain[k] || 0), 0), allSlain = () => S.kills;
const FEATS = [
  ['drill', 'burner_drill', 'Первые шаги', 'Поставьте бур', () => has('burner_drill') || has('drill')],
  ['light', 'engine', 'Да будет свет', 'Получите ток от парового двигателя', () => S.ents.some(e => e.type === 'engine' && e.net && e.net.users.length && e.net.steam > 0)],
  ['auto', 'assembler', 'Само делается', 'Автоматы сделали 100 предметов', () => Object.entries(S.auto).reduce((a, [i, n]) => a + (/ore|plate|coal|stone|steel|brick/.test(i) ? 0 : n), 0) >= 100, () => Object.entries(S.auto).reduce((a, [i, n]) => a + (/ore|plate|coal|stone|steel|brick/.test(i) ? 0 : n), 0), 100],
  ['circ1', 'circuit', 'Электронщик', 'Сделайте 1000 зелёных микросхем', null, () => S.made.circuit || 0, 1e3],
  ['circ2', 'circuit', 'Массовое производство', 'Сделайте 10 тысяч зелёных микросхем', null, () => S.made.circuit || 0, 1e4],
  ['circ3', 'proc_unit', 'Массовое производство 2', 'Сделайте 100 тысяч зелёных микросхем', null, () => S.made.circuit || 0, 1e5],
  ['iron', 'iron_plate', 'Железный трон', 'Выплавьте 100 тысяч железных плит', null, () => S.made.iron_plate || 0, 1e5],
  ['train', 'loco', 'На рельсах', 'Запустите поезд по расписанию из двух станций', () => S.trains.some(t => t.auto && !t.once && t.plan.length > 1 && t.v > 3)],
  ['trains', 'station', 'Начальник дороги', 'Пусть по расписанию ездят 5 поездов', null, () => S.trains.filter(t => t.auto && t.plan.length > 1).length, 5],
  ['bots', 'build_bot', 'Чужими руками', 'Выпустите в воздух 10 роботов сразу', null, () => S.bots.length, 10],
  ['bots2', 'logi_bot', 'Рой', 'Выпустите в воздух 100 роботов сразу', null, () => S.bots.length, 100],
  ['sun', 'solar', 'Солнечная сторона', 'Поставьте 100 солнечных панелей', null, () => S.ents.filter(e => e.type === 'solar').length, 100],
  ['atom', 'reactor', 'Мирный атом', 'Разогрейте реактор до 500 градусов', () => S.ents.some(e => e.type === 'reactor' && e.hn && e.hn.T >= 500)],
  ['kill1', 'mag', 'Дератизация', 'Убейте 100 жуков', null, allSlain, 100],
  ['kill2', 'pmag', 'Большая охота', 'Убейте 1000 жуков', null, allSlain, 1e3],
  ['giant', 'arty_shell', 'Давид и Голиаф', 'Убейте гигантского жука или плевуна', () => bySlain([3, 7]) > 0],
  ['nest', 'grenade', 'Выселение', 'Уничтожьте гнездо', () => S.hives >= 1],
  ['nest2', 'arty', 'Чистая земля', 'Уничтожьте 50 гнёзд', null, () => S.hives, 50],
  ['tank', 'tank_car', 'Бронированный аргумент', 'Сядьте за руль танка', () => S.cars.some(c => c.id === S.drive && c.k === 'tank_car')],
  ['spider', 'spidertron', 'Восемь ног', 'Соберите паукотрона', () => (S.made.spidertron || 0) > 0],
  ['tech', 'lab', 'Всезнайка', 'Откройте все исследования, кроме бесконечных', null, () => Object.keys(TECH).filter(t => !endless(t) && S.tech[t]).length, () => Object.keys(TECH).filter(t => !endless(t)).length],
  ['rocket', 'silo', 'Домой', 'Запустите ракету', () => S.wins > 0],
  ['fast', 'rocket_fuel', 'Некогда болтать', 'Запустите ракету за 15 часов игры', () => S.wonAt > 0 && S.wonAt <= 15 * HOUR],
  ['faster', 'satellite', 'Ложки не существует', 'Запустите ракету за 8 часов игры', () => S.wonAt > 0 && S.wonAt <= 8 * HOUR],
  ['lazy', 'gear', 'Лентяй', 'Запустите ракету, сделав руками не больше 111 предметов', () => S.wins > 0 && S.byHand !== undefined && S.byHand <= 111],
  ['alive', 'power_armor', 'Ни царапины', 'Запустите ракету, ни разу не погибнув', () => S.wins > 0 && S.deaths === 0]
];
const featGoal = f => typeof f[6] === 'function' ? f[6]() : f[6], featDone = f => f[4] ? f[4]() : f[5]() >= featGoal(f), featIcon = f => ITEMS[f[1]] ? f[1] : 'gear';
events.feat = () => {};
function tickFeats() { if (S.creative) return; const l = FEATS.filter(f => S.feats[f[0]] === undefined && featDone(f)); for (const f of l) S.feats[f[0]] = S.t; if (l.length) events.feat(l); }
const playTime = t => { const m = Math.floor(t / TPS / 60); return m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч ' + m % 60 + ' мин'; };
function featsHTML() {
  if (S.creative) return '<p>В творческом режиме достижений нет: они ждут на обычном заводе.</p><div class="row"><button data-page="">Назад</button></div>';
  const n = FEATS.filter(f => S.feats[f[0]] !== undefined).length, l = [...FEATS].sort((a, b) => (S.feats[a[0]] === undefined) - (S.feats[b[0]] === undefined));
  return `<p>Получено ${n} из ${FEATS.length}</p>${l.map(f => {
    const at = S.feats[f[0]], goal = f[5] && featGoal(f), v = f[5] && Math.min(goal, Math.floor(f[5]()));
    return `<div class="rec feat${at === undefined ? '' : ' won'}"><div class="box">${img(featIcon(f))}</div><div class="t"><strong>${f[2]}</strong><span class="dim2">${f[3]}</span>${at !== undefined ? `<span class="got">Получено на ${playTime(at)} игры</span>` : f[5] ? `<div class="prog"><i style="width:${v / goal * 100}%"></i></div><span class="dim2">${num(v)} из ${num(goal)}</span>` : ''}</div></div>`;
  }).join('')}<div class="row"><button data-page="">Назад</button></div>`;
}
// Вкладка «Бой» в графиках
const NESTNAME = {hive: 'Гнездо', worm: 'Малый червь', worm2: 'Средний червь', worm3: 'Большой червь', worm4: 'Гигантский червь'};
function fightHTML() {
  const l = [...Object.keys(NEST), ...FOES.keys()].map(k => [k in NEST ? NESTNAME[k] : FOES[k].n, S.slain[k] || 0]).filter(q => q[1]).sort((a, b) => b[1] - a[1]), top = Math.max(1, ...l.map(q => q[1])), rest = S.kills - bySlain([...FOES.keys()]);
  return `<div class="cells sum"><div><b>${num(S.kills)}</b><span>жуков убито</span></div><div><b>${num(S.hives)}</b><span>гнёзд уничтожено</span></div><div><b>${num(S.lostN || 0)}</b><span>построек потеряно</span></div><div><b>${num(S.deaths || 0)}</b><span>раз вы погибли</span></div></div>
  ${l.length ? l.map(([n, v]) => `<div class="gm kl"><span>${n}</span><b>${num(v)}</b><i style="width:${(v / top * 100).toFixed(1)}%"></i></div>`).join('') : '<p class="dim2">Здесь появится список убитых врагов по видам.</p>'}${rest > 0 && l.length ? `<p class="dim2">Ещё ${num(rest)} убито до того, как игра начала считать по видам.</p>` : ''}`;
}
