'use strict';
// Создание мира: вопрос про обучение, готовые наборы как в Factorio, свои настройки, зерно и карта заранее.
// В S.map попадает только то, что отличается от обычного мира; читает настройки функция gen из sim.js.
const PICKS = [
  ['Руда', [
    ['of', 'Месторождения', [[.33, 'Редко'], [1, 'Обычно'], [2, 'Часто'], [3, 'Очень часто']]],
    ['os', 'Размер', [[.5, 'Малый'], [1, 'Обычный'], [2, 'Большой'], [3, 'Огромный']]],
    ['or', 'Богатство', [[.5, 'Бедные'], [1, 'Обычные'], [2, 'Богатые'], [5, 'Очень']]]]],
  ['Местность', [
    ['wat', 'Вода', [[0, 'Одно озеро'], [.5, 'Мало'], [1, 'Обычно'], [2, 'Много']]],
    ['tree', 'Лес', [[.3, 'Мало'], [1, 'Обычно'], [2, 'Много']]],
    ['cliff', 'Обрывы', [[0, 'Нет'], [.5, 'Мало'], [1, 'Обычно'], [2, 'Много']]]]],
  ['Жуки', [
    ['hive', 'Гнёзда', [[0, 'Нет'], [.5, 'Мало'], [1, 'Обычно'], [2, 'Много']]],
    ['safe', 'Тихая зона у старта', [[.75, 'Малая'], [1, 'Обычная'], [2, 'Большая'], [3, 'Огромная']]],
    ['att', 'Нападения', [[2, 'Реже'], [1, 'Обычно'], [.5, 'Чаще']]],
    ['evo', 'Растут со временем', [[.5, 'Медленно'], [1, 'Обычно'], [5, 'Быстро']]],
    ['grow', 'Новые гнёзда', [[0, 'Не строят'], [1, 'Строят']]]]],
  ['Наука', [
    ['price', 'Цена исследований', [[1, '×1'], [2, '×2'], [4, '×4']]]]],
];
const WORLDS = [
  ['Обычный', 'Как в Factorio без изменений.', {}],
  ['Богатая руда', 'Руды в каждом месторождении вдвое больше.', {or: 2}],
  ['Железные дороги', 'Месторождения редкие, но огромные, воды больше. Жуки растут медленно и не строят новых гнёзд.', {of: .33, os: 3, wat: 2, evo: .5, grow: 0}],
  ['Марафон', 'Исследования в четыре раза дороже.', {price: 4}],
  ['Мир смерти', 'Гнёзд вдвое больше и они ближе, жуки быстро растут и чаще нападают.', {hive: 2, safe: .75, evo: 5, att: .5}],
  ['Без жуков', 'Никто не нападает, можно спокойно строить.', {hive: 0}],
];
const anySeed = () => Math.floor(Math.random() * 1e9);
let draft = null;
const newDraft = () => { draft = {seed: anySeed(), map: {}, open: false}; };
const sameMap = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(i => a[i] === b[i]); };
const presetOf = m => WORLDS.find(w => sameMap(w[2], m)), mapName = m => presetOf(m)?.[0].toLowerCase() || 'свой';

function makeHTML() {
  if (!draft) newDraft(); if (draft.open) return genHTML(); const set = `<button data-gn="open">Настройки мира: ${mapName(draft.map)}</button>`;
  if (playing && S.creative) return `${set}<button data-mk="0" class="danger">Удалить старый мир и начать</button>`;
  return `<p>Вы уже играли в Factorio?</p><button data-mk="1" class="go">Нет, научите меня</button><button data-mk="0">Да, начать без обучения</button>${set}<p class="dim2">Обучение занимает около получаса и идёт в вашем настоящем мире. Пока вы учитесь, жуки не нападают.</p>`;
}
function genHTML() {
  const m = draft.map, w = presetOf(m);
  const key = [['#8fb0d0', 'железо'], ['#e08a4a', 'медь'], ['#2b2a2c', 'уголь'], ['#cdb98a', 'камень'], ['#7dff5a', 'уран'], ['#c79be0', 'нефть'], ['#ff2f5e', 'гнёзда']];
  return `<div class="gen"><canvas id="peek" role="img" aria-label="Карта окрестностей старта"></canvas><div class="opts"><p class="dim2 leg"><span>Корабль в середине</span>${key.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</p>
  <div class="mods">${WORLDS.map((q, i) => `<button data-gn="w${i}" class="${q === w ? 'on' : ''}">${q[0]}</button>`).join('')}</div><p class="dim2">${w ? w[1] : 'Свои настройки.'}</p>
  ${PICKS.map(([h, l]) => `<h3>${h}</h3>${l.map(([k, n, o]) => `<div class="pick"><span>${n}</span><div class="amt even">${o.map(([v, t]) => `<button data-gn="${k}:${v}" class="${(m[k] ?? 1) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('')}`).join('')}
  <h3>Зерно карты</h3><p class="dim2">Одинаковое зерно и настройки дают одинаковую карту.</p><div class="seed"><input id="seed" inputmode="numeric" maxlength="9" aria-label="Зерно карты" value="${draft.seed}"><button data-gn="dice">Другое</button></div></div></div><button data-gn="done" class="go">Готово</button>`;
}
function makeWorld(novice) {
  const dev = playing && !!S.creative; if (!draft) newDraft(); newGame(draft.seed, dev, draft.map); S.guide = S.novice = dev ? undefined : novice; draft = null;
  playing = true; $('intro').hidden = true; $('hud').hidden = false; settleIn(); save(true); lastGoal = -1; if (!dev) openSheet('story');
}
function redrawMake() {
  const f = document.querySelector('.gen'), top = f ? f.scrollTop : 0, b = $('body').scrollTop;
  if (playing) { drawSheet(true); $('body').scrollTop = draft.open ? b : 0; } else askNew(); const g = document.querySelector('.gen'); if (g) g.scrollTop = top; drawPeek();
}
document.addEventListener('click', ev => {
  const d = ev.target.closest('[data-mk],[data-gn]')?.dataset; if (!d) return; if (d.mk !== undefined) return makeWorld(+d.mk); const q = d.gn;
  if (q === 'open' || q === 'done') draft.open = q === 'open'; else if (q === 'dice') draft.seed = anySeed(); else if (/^w\d/.test(q)) draft.map = {...WORLDS[+q.slice(1)][2]};
  else { const [k, v] = q.split(':'); if (+v === 1) delete draft.map[k]; else draft.map[k] = +v; }
  redrawMake();
});
document.addEventListener('input', ev => { if (ev.target.id !== 'seed') return; const v = ev.target.value.replace(/\D/g, ''); if (v !== ev.target.value) ev.target.value = v; draft.seed = +v || 0; drawPeek(); });

// ---------- карта заранее ----------
// На время расчёта подставляется пустой мир с выбранными настройками, потом текущая игра возвращается как была
const PEEKORE = [null, '#8fb0d0', '#e08a4a', '#2b2a2c', '#cdb98a', '#7dff5a'];
const PEEK = 240;      // клеток от старта до края картинки
function inWorld(seed, map, f) {
  const keep = [S, chunks, cells, start, CELL];
  try { S = {seed, map, mined: new Map(), fill: new Set(), wells: new Map(), ents: []}; chunks = new Map(); cells = new Map(); CELL = 48 / Math.sqrt(gen('of')); start = startPatches(); return f(); }
  finally { [S, chunks, cells, start, CELL] = keep; }
}
function drawPeek() {
  const cv = $('peek'); if (!cv || !cv.clientWidth) return; const sig = JSON.stringify([draft.seed, draft.map, cv.clientWidth]); if (cv.sig === sig) return; cv.sig = sig;
  const w = 220, h = Math.round(w * cv.clientHeight / cv.clientWidth), k = 2 * PEEK / w, x0 = -PEEK, y0 = -h * k / 2; cv.width = w * 3; cv.height = h * 3; const g = cv.getContext('2d'), im = document.createElement('canvas'); im.width = w; im.height = h;
  const ig = im.getContext('2d'), D = ig.createImageData(w, h);
  inWorld(draft.seed, draft.map, () => {
    const lim = .62 + .08 * (1 - gen('tree'));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + (i + .5) * k, y = y0 + (j + .5) * k, wet = waterField(x, y) > 0, crag = !wet && gen('cliff') && highAt(x, y) !== highAt(x + k, y + k) && cliffy(x, y), wood = !wet && Math.hypot(x, y) > 14 && noise(x / 14, y / 14, 41) > lim, c = wet ? [44, 98, 128] : crag ? [84, 60, 42] : wood ? [62, 92, 44] : [122, 128, 74], n = (j * w + i) * 4;
      D.data[n] = c[0]; D.data[n + 1] = c[1]; D.data[n + 2] = c[2]; D.data[n + 3] = 255;
    }
    ig.putImageData(D, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(im, 0, 0, w * 3, h * 3); const z = 3 / k, X = x => (x - x0) * z, Y = y => (y - y0) * z, R = Math.ceil(PEEK / CELL) + 1, ores = [...start.slice(0, 4)];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const p = patch(i, j); if (p) ores.push(p); }
    const far = new Set(); for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) for (const p of uraniumAround(a * 220 + 1, b * 220 + 1)) far.add(p); ores.push(...far);
    for (const p of ores) if (waterField(p.x, p.y) <= 0) circ(g, X(p.x), Y(p.y), Math.max(4, p.r * z), PEEKORE[p.t]);
    const wells = [...firstField()]; for (let j = -3; j < 3; j++) for (let i = -3; i < 3; i++) wells.push(...oilField(i, j)); for (const q of wells) circ(g, X(q.x), Y(q.y), 4.5, '#c79be0');
    for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) { const c = campAt(i, j); if (c && waterField(c.x, c.y) <= 0) { circ(g, X(c.x), Y(c.y), 10, '#1a0f12'); circ(g, X(c.x), Y(c.y), 7.5, '#ff2f5e'); } }
    circ(g, X(0), Y(0), 9, '#1a0f0a'); circ(g, X(0), Y(0), 6, '#ffb03a');
  });
}
