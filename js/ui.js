'use strict';
// Управление, панели, сохранение и главный цикл.
const $ = id => document.getElementById(id), cv = $('world'), G = cv.getContext('2d', {alpha: false});
const ui = {build: null, dir: 0, ghost: null, sel: null, mine: null, remove: false, sheet: null};
let W, H, dpr, playing = false;
function resize() { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
addEventListener('resize', resize); resize();
const pic = {}, icon = i => pic[i] || (pic[i] = itemIcon(i).toDataURL());
const img = i => `<img src="${icon(i)}" alt="">`;
const num = n => n >= 10000 ? Math.floor(n / 1000) + 'к' : String(n);

let toastT;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
const gains = new Map();
events.gain = (i, n) => { if (playing) gains.set(i, {n: (gains.get(i)?.n || 0) + n, t: performance.now()}); };
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };

// ---------- касания: один палец действует, два двигают и масштабируют ----------
const ptr = new Map(); let g1 = null, pinch = null;
const toTile = (x, y) => [S.cam.x + (x - W / 2) / S.cam.z, S.cam.y + (y - H / 2) / S.cam.z];
const clampZ = z => Math.max(11, Math.min(90, z));
function zoomAt(x, y, z) { const [a, b] = toTile(x, y); S.cam.z = clampZ(z); S.cam.x = a - (x - W / 2) / S.cam.z; S.cam.y = b - (y - H / 2) / S.cam.z; }
function anchor(x, y) { const [w, h] = dims(ui.build, ui.dir), [a, b] = toTile(x, y); return [Math.round(a - w / 2), Math.round(b - h / 2)]; }
function setGhost(x, y) {
  let [a, b] = anchor(x, y), d = ui.dir;
  // Насос сам поворачивается к берегу
  if (ui.build === 'pump' && cantPlace('pump', a, b, d)) { const [p, q] = toTile(x, y).map(Math.floor); out: for (const r of [0, 1]) for (let i = 0; i < 4; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (!cantPlace('pump', p + k, q + j, i)) { a = p + k; b = q + j; d = i; break out; } }
  ui.ghost = {x: a, y: b, d, why: cantPlace(ui.build, a, b, d)};
}
function tryPlace(x, y, d) { const why = place(ui.build, x, y, d); if (why) toast(why); else buzz(); return !why; }
const buzz = () => { try { navigator.vibrate?.(8); } catch {} };
function removeAt(x, y) { const [a, b] = toTile(x, y).map(Math.floor), e = entAt(a, b); if (e) { if (ui.sel === e) closeSheet(); removeEnt(e); buzz(); } }

cv.addEventListener('pointerdown', ev => {
  if (!playing) return; cv.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, [ev.clientX, ev.clientY]);
  if (ptr.size === 2) { g1 = null; ui.ghost = null; ui.mine = null; const [a, b] = [...ptr.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: S.cam.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; return; }
  if (ptr.size > 2) return;
  const x = ev.clientX, y = ev.clientY, [tx, ty] = toTile(x, y).map(Math.floor);
  g1 = {x, y, lx: x, ly: y, moved: false, at: performance.now(), mode: ev.button > 0 ? 'pan' : ui.remove ? 'remove' : ui.build ? (BUILD[ui.build].line ? 'line' : 'place') : 'pan', last: [tx, ty], drawn: false};
  if (g1.mode === 'place' || g1.mode === 'line') setGhost(x, y);
  if (g1.mode === 'pan' && ev.button === 0) { const t = tile(tx, ty); if (!entAt(tx, ty) && (t.ore || t.tree)) g1.dig = [tx, ty]; }
});
cv.addEventListener('pointermove', ev => {
  if (!playing) return; const x = ev.clientX, y = ev.clientY;
  if (!ptr.has(ev.pointerId)) { if (ev.pointerType === 'mouse' && ui.build) setGhost(x, y); return; }
  ptr.set(ev.pointerId, [x, y]);
  if (pinch && ptr.size >= 2) {
    const [a, b] = [...ptr.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    S.cam.x -= (m[0] - pinch.m[0]) / S.cam.z; S.cam.y -= (m[1] - pinch.m[1]) / S.cam.z; pinch.m = m;
    zoomAt(m[0], m[1], pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(30, pinch.d)); return;
  }
  if (!g1) return;
  if (!g1.moved && Math.hypot(x - g1.x, y - g1.y) > 9) { g1.moved = true; if (g1.mode === 'pan' && !ui.mine) g1.dig = null; g1.lx = x; g1.ly = y; }
  if (g1.mode === 'pan') {
    if (ui.mine) { const [a, b] = toTile(x, y).map(Math.floor), t = tile(a, b); if ((a !== g1.dig[0] || b !== g1.dig[1]) && !entAt(a, b) && (t.ore || t.tree)) { g1.dig = [a, b]; ui.mine = {x: a, y: b, q: 0}; } return; }
    if (g1.moved) { S.cam.x -= (x - g1.lx) / S.cam.z; S.cam.y -= (y - g1.ly) / S.cam.z; g1.lx = x; g1.ly = y; }
  } else if (g1.mode === 'place') setGhost(x, y);
  else if (g1.mode === 'remove') { if (g1.moved) removeAt(x, y); }
  else if (g1.mode === 'line') {
    const [tx, ty] = toTile(x, y).map(Math.floor); let [a, b] = g1.last, guard = 0;
    while ((a !== tx || b !== ty) && guard++ < 60) {
      const dx = tx - a, dy = ty - b, d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), belt = ui.build === 'belt';
      const e = entAt(a, b);
      if (!g1.drawn || belt) { if (!(e && e.type !== ui.build && g1.drawn) && !(e && !belt)) { if (!tryPlace(a, b, belt ? d : 0)) { g1 = null; ui.ghost = null; return; } } }
      a += DX[d]; b += DY[d]; g1.drawn = true; if (belt) ui.dir = d;
      const q = entAt(a, b); g1.last = [a, b];
      if (q && q.type !== ui.build && !/inserter/.test(q.type)) { g1 = null; ui.ghost = null; return; }   // упёрлись в постройку
      if (!(q && q.type === ui.build) && !tryPlace(a, b, belt ? d : 0)) { g1 = null; ui.ghost = null; return; }
    }
    if (g1.drawn) ui.ghost = null;
  }
});
function up(ev) {
  if (!ptr.delete(ev.pointerId)) return;
  if (pinch) { if (ptr.size < 2) pinch = null; g1 = null; return; }
  const g = g1; g1 = null; const dug = ui.mine; ui.mine = null;
  if (!g || ev.type === 'pointercancel') { ui.ghost = null; return; }
  const [tx, ty] = toTile(ev.clientX, ev.clientY).map(Math.floor);
  if (g.mode === 'place' && ui.ghost) { const q = ui.ghost, e = entAt(tx, ty); if (e && e.type === ui.build && q.why) rotateSel(e); else tryPlace(q.x, q.y, q.d); }
  else if (g.mode === 'line' && !g.drawn) { const e = entAt(tx, ty); if (e && e.type === ui.build) rotateSel(e); else tryPlace(tx, ty, ui.build === 'belt' ? ui.dir : 0); }
  else if (g.mode === 'remove' && !g.moved) removeAt(ev.clientX, ev.clientY);
  else if (g.mode === 'pan' && !g.moved && !dug) {
    const e = entAt(tx, ty), t = tile(tx, ty);
    if (e) openEnt(e); else { closeSheet(); if (t.tree) toast('Дерево: удерживайте палец, чтобы срубить'); else if (t.ore) toast(`${ITEMS[ORES[t.ore]].n}: осталось ${t.amt}. Удерживайте палец, чтобы копать`); }
  }
  if (ev.pointerType !== 'mouse') ui.ghost = null;
  bar();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (playing) zoomAt(e.clientX, e.clientY, S.cam.z * Math.exp(-e.deltaY * .0015)); }, {passive: false});
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault(); }, {passive: false});
addEventListener('keydown', e => { if (!playing) return; if (e.code === 'KeyR') turn(); if (e.code === 'Escape' || e.code === 'KeyQ') { setBuild(null); closeSheet(); } if (e.code === 'KeyE') openSheet('craft'); });
function digging(dt) {
  if (!g1 || !g1.dig || (g1.moved && !ui.mine)) return;
  if (performance.now() - g1.at < 220) return;
  const [x, y] = g1.dig; if (!ui.mine) ui.mine = {x, y, q: 0};
  const t = tile(x, y); if (!t.ore && !t.tree) { ui.mine = null; g1.dig = null; return; }
  if ((ui.mine.q += dt / (t.tree ? .5 : .65)) >= 1) { ui.mine.q = 0; if (t.tree) { chop(x, y); made('wood', 4); } else { const i = mineTile(x, y); give(i, 1); made(i, 1); } buzz(); }
}

// ---------- нижняя панель ----------
const ORDER = ['belt', 'burner_inserter', 'inserter', 'burner_drill', 'drill', 'furnace', 'assembler', 'chest', 'pole', 'pump', 'pipe', 'boiler', 'engine'];
function bar() {
  const own = ORDER.filter(i => S.inv[i] > 0 || i === ui.build);
  setHTML($('slots'), own.map(i => `<button data-b="${i}" class="slot${ui.build === i ? ' on' : ''}" aria-label="${ITEMS[i].n}">${img(i)}<b>${num(S.inv[i] || 0)}</b></button>`).join('') || '<p>Постройки, которые вы сделаете, появятся здесь</p>');
  $('tools').hidden = !ui.build && !ui.remove; $('turn').hidden = !ui.build || !BUILD[ui.build].dir;
  $('remove').classList.toggle('on', ui.remove);
  $('hint').textContent = ui.remove ? 'Снос: нажмите или проведите по постройкам' : ui.build ? ITEMS[ui.build].n + (BUILD[ui.build].line ? ': ведите пальцем' : ': нажмите, где поставить') : '';
  $('turnarrow').style.transform = `rotate(${ui.dir * 90}deg)`;
}
function setBuild(b) { ui.build = b; ui.remove = false; ui.ghost = null; if (b) closeSheet(); bar(); }
function turn() { if (ui.build) { ui.dir = (ui.dir + 1) % 4; if (ui.ghost) ui.ghost = {...ui.ghost, d: ui.dir, why: cantPlace(ui.build, ui.ghost.x, ui.ghost.y, ui.dir)}; bar(); } else if (ui.sel) rotateSel(ui.sel); }
function rotateSel(e) { const why = rotateEnt(e); if (why) toast(why); else buzz(); }
$('slots').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) setBuild(ui.build === b.dataset.b ? null : b.dataset.b); });
$('turn').onclick = turn; $('stop').onclick = () => setBuild(null);
$('remove').onclick = () => { const r = !ui.remove; setBuild(null); closeSheet(); ui.remove = r; bar(); };
$('craft').onclick = () => ui.sheet === 'craft' ? closeSheet() : openSheet('craft');
$('bag').onclick = () => ui.sheet === 'bag' ? closeSheet() : openSheet('bag');
$('menu').onclick = () => ui.sheet === 'menu' ? closeSheet() : openSheet('menu');
$('home').onclick = () => { S.cam.x = 0; S.cam.y = 0; };
$('close').onclick = () => closeSheet();

// ---------- панели ----------
let held = false;
$('sheet').addEventListener('pointerdown', () => { held = true; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { held = false; }, 60));
function openSheet(k, e) { ui.sheet = k; ui.sel = e || null; ui.picking = false; ui.remove = false; if (k !== 'ent') ui.build = null; $('body').scrollTop = 0; $('sheet').hidden = false; ui.ask = false; bar(); drawSheet(true); }
function closeSheet() { ui.sheet = null; ui.sel = null; $('sheet').hidden = true; }
function openEnt(e) {
  openSheet('ent', e);     // сдвинуть карту, чтобы панель не закрыла постройку
  const top = $('sheet').getBoundingClientRect().top, y = H / 2 + (e.y + e.h - S.cam.y) * S.cam.z;
  if (y > top - 16) S.cam.y += (y - top + 16) / S.cam.z;
}
const bagList = f => Object.keys(ITEMS).filter(i => S.inv[i] > 0 && (!f || f(i)));
const slot = (s, label) => `<div class="cell"><span>${label}</span><div class="box">${s && s.n ? img(s.i) + `<b>${num(s.n)}</b>` : ''}</div></div>`;
const kw = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' МВт' : Math.round(v) + ' кВт';
function status(e) {
  const el = BUILD[e.type].electric;
  if (e.type === 'boiler') return !e.wn?.water ? ['bad', 'Нет воды: подведите трубу от насоса к боковому входу'] : e.sn?.water ? ['bad', 'Вода попала в паровую трубу: разделите трубы'] : e.on ? ['ok', 'Греет воду'] : !e.fuel && e.burn < 60 ? ['bad', 'Нет топлива'] : ['ok', 'Пара достаточно'];
  if (e.type === 'engine') return e.sn?.water ? ['bad', 'В двигатель идёт вода, а нужен пар из бойлера'] : !(e.sn?.pool > 1) ? ['bad', 'Нет пара: соедините с выходом бойлера'] : !e.net ? ['bad', 'Поставьте рядом столб, чтобы забрать ток'] : ['ok', `Выдаёт ${kw(e.load * 900)} из 900 кВт`];
  if (e.type === 'pump') return e.mask ? ['ok', 'Качает воду'] : ['bad', 'Подключите трубу к выходу насоса'];
  if (e.type === 'pole') { const n = e.net; return !n ? ['bad', 'Подключается'] : n.cap ? [n.sat < 1 ? 'bad' : 'ok', `Нужно ${kw(n.need)}, доступно ${kw(n.cap)}`] : ['bad', 'В сети нет работающего двигателя']; }
  if (e.type === 'pipe') return e.nodes?.p.net.water ? ['ok', 'В трубе вода'] : e.nodes?.p.net.pool > 0 ? ['ok', 'В трубе пар'] : ['', 'Труба пустая'];
  if (e.type === 'belt') return ['', 'Две полосы, 15 предметов в секунду'];
  if (e.type === 'chest') return ['', `Занято ${Object.keys(e.inv).reduce((a, i) => a + Math.ceil(e.inv[i] / ITEMS[i].stack), 0)} из 16 ячеек`];
  const slow = el && e.net && e.net.sat < .99 && e.on;
  return {power: ['bad', el ? (e.net ? 'В сети нет тока' : 'Нет тока: поставьте рядом столб') : 'Нет топлива: положите уголь или дерево'], full: ['bad', /inserter/.test(e.type) ? 'Ждёт места, куда положить' : 'Некуда выдавать: заберите готовое'], input: ['', /inserter/.test(e.type) ? 'Ждёт предмет' : 'Ждёт сырьё'], empty: ['bad', 'Руда под буром закончилась'], recipe: ['bad', 'Выберите рецепт'], target: ['bad', 'По стрелке нет постройки']}[e.stat] || (slow ? ['bad', `Мало энергии: работает на ${Math.round(e.net.sat * 100)}%`] : ['ok', 'Работает']);
}
function recipeRow(i, attr, count) {
  const R = RECIPES[i];
  return `<div class="rec"><div class="box">${img(i)}</div><div class="t"><strong>${ITEMS[i].n}${R.n > 1 ? ' ×' + R.n : ''}</strong><div class="ing">${Object.keys(R.in).map(q => `<span class="${count && (S.inv[q] || 0) < R.in[q] ? 'no' : ''}">${img(q)}${R.in[q]}</span>`).join('')}</div></div>${attr}</div>`;
}
const SECTIONS = [['Детали', ['gear', 'cable', 'circuit']], ['Добыча и плавка', ['burner_drill', 'drill', 'furnace']], ['Логистика', ['belt', 'burner_inserter', 'inserter', 'chest']], ['Сборка', ['assembler']], ['Электричество', ['pole', 'pump', 'pipe', 'boiler', 'engine']]];
function drawSheet(force) {
  if (!ui.sheet || (held && !force)) return;
  let t = '', h = ''; const e = ui.sel;
  if (ui.sheet === 'craft') {
    t = 'Крафт';
    h = SECTIONS.map(([n, l]) => `<h3>${n}</h3>` + l.map(i => { const a = !!planCraft(i, 1), b = !!planCraft(i, 5); return recipeRow(i, `<div class="btns"><button data-c="${i}" data-n="1" ${a ? '' : 'disabled'}>+${RECIPES[i].n}</button><button data-c="${i}" data-n="5" ${b ? '' : 'disabled'}>+${RECIPES[i].n * 5}</button></div>`, true); }).join('')).join('');
  } else if (ui.sheet === 'bag') {
    t = 'Инвентарь'; const l = bagList();
    h = l.length ? `<div class="grid">${l.map(i => `<button class="item" data-i="${i}">${img(i)}<b>${num(S.inv[i])}</b><span>${ITEMS[i].n}</span></button>`).join('')}</div>` : '<p>Пусто. Удерживайте палец на руде или дереве, чтобы собрать ресурсы.</p>';
  } else if (ui.sheet === 'menu') {
    t = 'Меню';
    h = `<p>${saveNote()}</p><div class="stack"><button data-a="save">Сохранить сейчас</button>${ui.ask ? '<p>Текущий завод будет удалён без возможности вернуть. Точно начать заново?</p><button data-a="wipe" class="danger">Да, начать заново</button><button data-a="keep">Оставить завод</button>' : '<button data-a="ask">Начать новую карту</button>'}</div>
    <h3>Управление</h3><ul><li>Один палец двигает карту, два пальца меняют масштаб.</li><li>Удерживайте палец на руде или дереве, чтобы добывать.</li><li>Нажмите на постройку, чтобы открыть её.</li><li>Когда выбрана постройка, один палец строит, а два пальца двигают карту.</li><li>Конвейер и трубы ведите пальцем, линия поворачивает сама.</li></ul>`;
  } else if (e) {
    if (e.dead) return closeSheet();
    const b = BUILD[e.type], [c, s] = status(e); t = ITEMS[e.type].n;
    if (ui.picking) { t = 'Выберите рецепт'; h = Object.keys(RECIPES).map(i => recipeRow(i, `<div class="btns"><button data-r="${i}">Выбрать</button></div>`)).join(''); }
    else {
      h = `<p class="st ${c}">${s}</p>`; const cells = [];
      if (b.burner) cells.push(slot(e.fuel || (e.burn > 0 ? null : null), 'Топливо'));
      if (e.type === 'furnace') cells.push(slot(e.in, 'Сырьё'));
      if (e.type === 'assembler' && e.rec) for (const i in RECIPES[e.rec].in) cells.push(slot({i, n: e.inp[i] || 0}, 'Нужно ' + RECIPES[e.rec].in[i]).replace('<div class="box"></div>', `<div class="box dim">${img(i)}</div>`));
      if (e.type === 'chest') for (const i in e.inv) cells.push(`<button class="cell" data-t="${i}"><span>Забрать</span><div class="box">${img(i)}<b>${num(e.inv[i])}</b></div></button>`);
      else if (/furnace|assembler|drill/.test(e.type)) cells.push(slot(e.out, 'Готово'));
      if (cells.length) h += `<div class="cells">${cells.join('')}</div>`;
      if (/furnace|assembler/.test(e.type)) h += `<div class="prog"><i style="width:${Math.round((e.cur ? e.prog : 0) * 100)}%"></i></div>`;
      const acc = bagList(i => room(e, i, true) > 0);
      if (acc.length) h += `<h3>Положить из инвентаря</h3><div class="chips">${acc.map(i => `<button data-p="${i}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>`;
      else if (b.burner && !e.fuel) h += '<p>В инвентаре нет угля и дерева.</p>';
      h += '<div class="row">' + (e.out && e.out.n ? '<button data-a="take" class="go">Забрать готовое</button>' : '') + (e.type === 'assembler' ? `<button data-a="pick" class="${e.rec ? '' : 'go'}">${e.rec ? 'Сменить рецепт' : 'Выбрать рецепт'}</button>` : '') + (b.dir ? '<button data-a="rot">Повернуть</button>' : '') + '<button data-a="del">Снести</button></div>' + `<p class="dim2">${b.d}</p>`;
    }
  }
  $('title').textContent = t; setHTML($('body'), h);
}
$('body').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const q = b.dataset, e = ui.sel; held = false;
  if (q.c) craft(q.c, +q.n);
  else if (q.i) { if (BUILD[q.i]) return setBuild(q.i); toast(ITEMS[q.i].n); }
  else if (q.r) { setRecipe(e, q.r); ui.picking = false; $('body').scrollTop = 0; }
  else if (q.p) { const n = Math.min(S.inv[q.p] || 0, room(e, q.p, true), e.type === 'chest' ? 1e9 : FUEL(q.p) && BUILD[e.type].burner ? 5 : 20); if (n > 0) { S.inv[q.p] -= n; put(e, q.p, n); } }
  else if (q.t) { const n = e.inv[q.t]; if (n) { delete e.inv[q.t]; give(q.t, n); } }
  else if (q.a === 'take') { if (e.out) { give(e.out.i, e.out.n); e.out = null; } }
  else if (q.a === 'pick') { ui.picking = true; $('body').scrollTop = 0; }
  else if (q.a === 'rot') rotateSel(e);
  else if (q.a === 'del') { removeEnt(e); closeSheet(); }
  else if (q.a === 'save') { save(true); }
  else if (q.a === 'ask' || q.a === 'keep') ui.ask = q.a === 'ask';
  else if (q.a === 'wipe') { newGame(); closeSheet(); used = []; save(true); toast('Новая карта готова'); }
  bar(); drawSheet(true);
});
function hud(now) {
  const done = S.goal >= GOALS.length;
  $('goalt').textContent = done ? 'Завод работает' : `Цель ${S.goal + 1} из ${GOALS.length}`; $('goal').textContent = done ? 'Все цели выполнены, дальше растите его как хотите' : GOALS[S.goal][0];
  const q = S.queue[0];
  $('queue').hidden = !q; if (q) { setHTML($('queue'), `${img(q.item)}<span>${S.queue.length > 1 ? 'ещё ' + (S.queue.length - 1) : ''}</span><i></i>`); $('queue').lastChild.style.width = Math.round((1 - q.left / q.time) * 100) + '%'; }
  for (const [i, g] of gains) if (now - g.t > 1800) gains.delete(i);
  setHTML($('gains'), [...gains].slice(-4).map(([i, g]) => `<div>${img(i)}+${num(g.n)}</div>`).join(''));
}
$('queue').onclick = () => { cancelCraft(S.queue.length - 1); toast('Последний крафт отменён'); };

// ---------- сохранение: в браузере и, если доступно, в аккаунте ----------
const KEY = 'fabrio-save'; let cloud = null, cloudBusy = false, localOK = true, lastCloud = 0, cloudState = 'wait';
const readLocal = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const stamp = s => { try { return JSON.parse(s).at || 0; } catch { return 0; } };
function saveNote() { return cloudState === 'ok' ? 'Игра сохраняется сама: на этом устройстве и в вашем аккаунте.' : localOK ? 'Игра сохраняется сама на этом устройстве.' : 'Этот браузер не даёт сохранять игру. Прогресс пропадёт, если закрыть страницу.'; }
async function save(loud) {
  if (!playing) return; const s = saveData();
  try { localStorage.setItem(KEY, s); localOK = true; } catch { localOK = false; }
  if (loud) toast(localOK || cloud ? 'Сохранено' : 'Сохранить не получилось');
  if (cloud && !cloudBusy && (loud || Date.now() - lastCloud > 45000)) {
    cloudBusy = true; lastCloud = Date.now();
    try { await cloud.set({at: JSON.parse(s).at, data: s}); cloudState = 'ok'; } catch { cloudState = 'err'; }
    cloudBusy = false;
  }
}
setInterval(() => save(), 8000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', () => save());
let best = readLocal();
function offer() { $('play').textContent = best ? 'Продолжить' : 'Начать игру'; $('play').disabled = false; }
(async () => {
  let settled = false; const settle = () => { if (!settled) { settled = true; $('wait').textContent = ''; offer(); } };
  setTimeout(settle, best ? 2500 : 8000);
  if (!window.claude?.use) return settle();
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id();
    if (!id) return settle();
    const doc = db.doc(`data/users/${id}/save`), snap = await doc.get();
    if (snap.metadata?.fromCache && !snap.exists) return settle();
    const c = snap.exists ? snap.data().data : null, newer = c && stamp(c) > stamp(best);
    // Если игра уже идёт, а в аккаунте лежит более свежий завод, его не трогаем
    if (playing && newer) { toast('В аккаунте есть более новый завод. Перезагрузите страницу, чтобы открыть его'); return; }
    if (newer) best = c;
    cloud = doc; cloudState = 'ok';
  } catch { cloudState = 'err'; }
  settle();
})();
$('play').onclick = () => {
  let ok = false; if (best) try { loadData(best); ok = true; } catch (e) { console.error(e); try { localStorage.setItem(KEY + '-broken', best); } catch {} toast('Сохранение не открылось, начинаем новую карту'); }
  if (!ok) newGame(); used = []; playing = true; $('intro').hidden = true; $('hud').hidden = false; bar();
};

// ---------- главный цикл ----------
newGame(7); demo();       // живая сцена за стартовым экраном
function demo() {
  const inv = S.inv; for (const i in ITEMS) S.inv[i] = 500;
  const p = start[0], x = Math.round(p.x), y = Math.round(p.y), P = (t, a, b, d = 0) => { place(t, x + a, y + b, d); return entAt(x + a, y + b); };
  for (let i = -5; i < 7; i++) P('belt', i, 0, 1); for (let i = 0; i < 7; i++) P('belt', 7, i, 2);
  for (let i = -5; i < 4; i += 2) { const a = P('burner_drill', i, -2, 2), b = P('burner_drill', i, 1, 0); for (const e of [a, b]) if (e) put(e, 'coal', 50); }
  for (let i = 1; i < 7; i += 2) { const a = P('burner_inserter', 8, i, 1), f = P('furnace', 9, i - 1); if (a) put(a, 'coal', 5); if (f) put(f, 'coal', 50); }
  S.inv = inv; S.cam = {x: x + 3, y: y + 1.5, z: Math.max(30, Math.min(52, W / 11))}; for (let i = 0; i < 900; i++) tick();
}
let last = performance.now(), acc = 0, uiT = 0;
function frame(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now; acc += dt;
  for (let i = 0; acc >= DT && i < 8; i++) { tick(); acc -= DT; }
  if (playing) digging(dt);
  if (dirty) rebuild();
  drawWorld(G, W, H, dpr, now, ui);
  if (playing && now - uiT > 200) { uiT = now; hud(now); bar(); drawSheet(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
