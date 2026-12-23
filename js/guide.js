'use strict';
// Обучение: подсказка каждый раз выводится заново из состояния мира, поэтому не ломается, если игрок сделал шаг по-своему.
// Первые LESSONS целей ведёт стрелка, дальше окно цели словами объясняет, что и зачем делать.
const LESSONS = ['Первый уголь', 'Бур на железе', 'Первая печь', 'Ещё одна печь', 'Конвейер', 'Медь', 'Зелёные схемы', 'Паровая электростанция', 'Ток', 'Колбы для науки', 'Первое исследование', 'Сборочный автомат'];
const learning = () => !!S.guide && !S.creative && S.goal < LESSONS.length;
const memo = {}, remember = (k, sig, f) => { const o = memo[k]; if (o && o.s === S && o.sig === sig) return o.v; const v = f(); memo[k] = {s: S, sig, v}; return v; };
const oneOf = (n, a, b, c) => { const q = n % 100, d = n % 10; return q > 10 && q < 15 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
const HAVE = i => Math.floor(S.inv[i] || 0), low = i => ITEMS[i].n.toLowerCase();
const DIGNAME = {coal: ['уголь', 'угле'], iron_ore: ['железная руда', 'железной руде'], copper_ore: ['медная руда', 'медной руде'], stone: ['камень', 'камне']};

// ---------- куда показать ----------
const vis = q => { const e = document.querySelector(q); return e && !e.disabled && e.getClientRects().length ? q : null; };
const shut = () => ui.map ? {t: 'Закройте карту крестиком, дальше работа рядом с персонажем.', el: '#mapx'} : ui.sheet ? {t: 'Закройте окно крестиком, дальше работа на карте.', el: '#close'} : null;
const free = () => shut() || (ui.build || ui.remove || ui.paste || ui.print || ui.frame || ui.wire ? {t: 'Уберите постройку из рук: кнопка с крестиком.', el: '#stop'} : null);
// Видимая часть карты: между верхними плашками и нижней панелью
const safeBox = () => { const s = H <= 480; return [16, Math.min(H * .42, Math.max(s ? 66 : 150, $('top').offsetTop + $('card').offsetHeight + 12)), W - 16, $('bottom').offsetTop - (s ? 8 : S.mode === 3 ? 20 : 30)]; };
const toScreen = (x, y) => [(x - S.cam.x) * S.cam.z + W / 2, (y - S.cam.y) * S.cam.z + H / 2];
const boxOf = e => { const r = e.getBoundingClientRect(); return turned90 ? [r.top, innerWidth - r.right, r.height, r.width] : [r.left, r.top, r.width, r.height]; };
// Кнопка или табличка поверх карты, которая закрывает точку
const lidAt = (a, b, m) => { for (const id of ['joy', 'act', 'hint', 'keep', 'turn', 'stop', 'fire', 'swap', 'ride', 'info', 'sci']) { const e = $(id); if (!e || !e.getClientRects().length) continue; const [x, y, w, h] = boxOf(e); if (w && a > x - m && a < x + w + m && b > y - m && b < y + h + m) return [x, y, w, h]; } return null; };
const onView = (x, y, m = 0) => { const [a, b] = toScreen(x, y), q = safeBox(); return a > q[0] + m && a < q[2] - m && b > q[1] + m && b < q[3] - m && !lidAt(a, b, 10); };
const hid = {r: '', at: 0};
// Подойти к месту; null, если дотянуться уже можно: карту к нему подвинет uncover
function reach(r, far, name) {
  const [a, b] = toScreen(S.me.x, S.me.y), q = safeBox(), d = distRect(...r), now = performance.now();
  if (d <= far) {      // место рядом, но не помещается на экран вместе с персонажем: подойти ближе
    if (d <= 4 || onView(r[0] + r[2] / 2, r[1] + r[3] / 2)) { hid.r = ''; return null; } if (hid.r !== r + '') { hid.r = r + ''; hid.at = now; } if (now - hid.at < 1500) return null;
  }
  if (a < 0 || a > W || b < q[1] - 40 || b > q[3] + 30) return {t: 'Верните камеру к персонажу: эта кнопка сверху.', el: '#home'};
  return {t: `Идите ${name}. ${S.mode === 3 ? 'Нажимайте на землю, персонаж придёт сам' : 'Тяните джойстик слева в сторону стрелки'}.`, at: r, walk: 1};
}

// ---------- простые действия ----------
function openIt(e, why) {
  if (ui.sheet === 'ent' && ui.sel === e) return null; const f = free(); if (f) return f; const r = [e.x, e.y, e.w, e.h];
  return reach(r, REACH - .5, 'к постройке') || {t: why || `Нажмите на постройку: ${low(e.type)}.`, at: r};
}
function fill(e, i, all) {      // положить предмет i в постройку e
  if (!HAVE(i)) return need(i, i === 'coal' ? 10 : 1); const o = openIt(e, i === 'coal' ? `${ITEMS[e.type].n}: нужно топливо. Нажмите на постройку.` : `Нажмите сюда, чтобы положить: ${low(i)}.`); if (o) return o;
  if (all && ui.amt !== 'all') return {t: 'Выберите «Всё», чтобы класть сразу всю стопку.', el: '[data-am=all]'};
  if (!all && ui.amt === 'all' && HAVE(i) > 3) return {t: 'Выберите «Половина»: остаток пригодится для других построек.', el: '[data-am=half]'};
  return {t: i === 'coal' ? 'Нажмите на уголь в нижнем ряду, и он ляжет внутрь. Уголь здесь топливо.' : `Нажмите в нижнем ряду: ${low(i)}.`, el: `[data-p=${i}]`};
}
const hot = e => !!e.fuel || (e.burn > (e.type === 'boiler' ? 60 : 4) && e.stat !== 'power');      // остаток меньше порции не горит
const heat = e => hot(e) ? null : fill(e, 'coal');
// Поставить постройку на выбранное место или повернуть уже стоящую
function set(t, x, y, d = 0, say) {
  const e = entAt(x, y), [w, h] = dims(t, d);
  if (e && e.type === t) { if (!BUILD[t].dir || e.d === d) return null; return openIt(e, 'Постройка смотрит не туда. Нажмите на неё.') || {t: 'Нажмите «Повернуть», пока стрелка не посмотрит в нужную сторону.', el: '[data-a=rot]'}; }
  const n = need(t, 1); if (n) return n; if (ui.sheet) return shut();
  const far = reach([x, y, w, h], REACH - .5, 'к месту постройки'); if (far) return far;
  if (ui.build !== t) return {t: `Возьмите в руку внизу: ${low(t)}.`, el: `#slots [data-b=${t}]`};
  if (BUILD[t].dir && ui.dir !== d) return {t: 'Поверните постройку этой кнопкой, пока стрелка на ней не совпадёт с нужной.', el: '#turn', at: [x, y, w, h], d};
  return {t: say || `Нажмите на светящееся место, чтобы поставить: ${low(t)}.`, at: [x, y, w, h], d: BUILD[t].dir ? d : undefined};
}
// Ближайшая клетка, которую можно копать
function digSpot(i) {
  const ok = (x, y) => { const t = tile(x, y); return !entAt(x, y) && !inWreck(x, y) && (i === 'wood' ? t.tree && !isRock(t.tree) : t.ore && ORES[t.ore] === i); }, m = ui.mine; if (m && ok(m.x, m.y)) return [m.x, m.y];
  const o = memo['d' + i]; if (o && o.s === S && ok(...o.v) && performance.now() - o.at < 1500) return o.v;
  let best = null, bd = 1e9; const X = Math.floor(S.me.x), Y = Math.floor(S.me.y);
  for (let r = 0; r < 90 && r < bd + 1; r++) for (let q = -r; q <= r; q++) for (const [x, y] of [[X + q, Y - r], [X + q, Y + r], [X - r, Y + q], [X + r, Y + q]]) if (ok(x, y)) { const d = distTile(x, y); if (d < bd) { bd = d; best = [x, y]; } }
  if (best) memo['d' + i] = {s: S, v: best, at: performance.now()}; return best;
}
function dig(i, n) {
  const p = digSpot(i), f = free(); if (f) return f; if (!p) return {t: i === 'wood' ? 'Найдите дерево.' : `Найдите на карте: ${low(i)}.`}; const [x, y] = p, wood = i === 'wood', far = distTile(x, y) > DIG - .2 && reach([x, y, 1, 1], 0, wood ? 'к дереву' : 'к месту, где лежит ' + DIGNAME[i][0]), got = `Есть ${Math.min(HAVE(i), n)} из ${n}.`;
  if (far && distTile(x, y) > DIG - .2) return {...far, t: far.walk ? far.t + ` Нужно: ${low(i)}. ${got}` : far.t};
  // Кнопка действия берёт ближайшее: если это не то, что нужно, копаем пальцем по карте
  const c = S.mode === 2 && nearest(), k = c && !c.e && tile(c.x, c.y), act = k && (wood ? k.tree && !isRock(k.tree) : !k.tree && ORES[k.ore] === i);
  return {t: act ? `Держите кнопку действия справа. ${got}` : `Держите палец на ${wood ? 'дереве' : DIGNAME[i][1]}, не отпуская. ${got}`, at: [x, y, 1, 1], hold: 1, el: act ? '#act' : null};
}
function craftIt(i, runs) {
  const T = TABS.find(t => t[3].flat().includes(i)), b = ui.rec === i && [...document.querySelectorAll(`[data-c=${i}]`)].filter(e => !e.disabled && e.getClientRects().length && +e.dataset.n <= runs).pop(), nm = ITEMS[i].n;
  if (b) return {t: `Нажмите, чтобы сделать: ${low(i)}. Нужные детали персонаж сделает сам.`, el: `[data-c=${i}][data-n="${b.dataset.n}"]:enabled`};
  if (vis(`[data-k=${i}]`)) return {t: ui.rec === i ? 'Не хватает материалов.' : `Выберите рецепт: ${nm}.`, el: ui.rec === i ? null : `[data-k=${i}]`};
  if (vis(`[data-tab=${T[0]}]`)) return {t: `Откройте вкладку «${T[1]}».`, el: `[data-tab=${T[0]}]`};
  if (vis('[data-go=craft]')) return {t: 'Перейдите в «Крафт».', el: '[data-go=craft]'}; if (ui.sheet) return shut();
  return {t: `Пора сделать: ${low(i)}. Откройте «Крафт».`, el: '#craft'};
}
// Добыть или сделать предмет: разбирает рецепт до руды и плит и ведёт за первым, чего не хватает
function need(i, n) {
  const have = HAVE(i), R = RECIPES[i]; if (have >= n) return null;
  if (S.queue.some(q => q.item === i || q.get[i])) return {t: `Делается: ${low(i)}. Подождите несколько секунд.`, wait: 1};
  if (!R) return SMELT_OF[i] ? plates(i, n) : dig(i, n);
  const runs = Math.ceil((n - have) / R.n); if (planCraft(i, runs)) return craftIt(i, runs);
  const v = {...S.inv}, lack = {}, open = (q, m) => { const r = RECIPES[q]; if (!r) { lack[q] = (lack[q] || 0) + m; return; } const k = Math.ceil(m / r.n); for (const p in r.in) { const w = r.in[p] * k, own = Math.min(v[p] || 0, w); v[p] = (v[p] || 0) - own; if (w > own) open(p, w - own); } v[q] = (v[q] || 0) + k * r.n - m; }; open(i, n - have);
  const q = ['stone', 'wood', 'coal', 'copper_plate', 'iron_plate'].find(q => lack[q]) || Object.keys(lack)[0], h = need(q, HAVE(q) + lack[q]); return h && (h.deep ? h : {...h, deep: 1, t: `${ITEMS[i].n}: не хватает ${lack[q]}, ${low(q)}. ${h.t}`});      // длинную цепочку показываем с последнего звена
}
const SMELT_OF = {iron_plate: 'iron_ore', copper_plate: 'copper_ore'};
function plates(i, n) {
  const lack = n - HAVE(i), F = S.ents.filter(e => KD(e.type) === 'furnace' && e.out && e.out.i === i && e.out.n > 0).sort((a, b) => b.out.n - a.out.n), sum = F.reduce((a, e) => a + e.out.n, 0), f = F[0];
  if (f && (ui.sel === f || f.out.n >= lack || f.out.n >= 15 || sum >= lack)) return openIt(f, `В печи ${f.out.n} готовых плит. Нажмите на неё.`) || {t: 'Заберите готовые плиты.', el: '[data-a=take]'};
  const h = i === 'iron_plate' ? ironLine(lack) : copperLine(); if (h) return h;
  if (ui.sheet) return shut(); return {t: `Печь плавит. Готово ${sum + HAVE(i)} из ${n}.`, wait: 1};
}

// ---------- расстановка ----------
// 2 — такая постройка уже стоит на месте, 1 — место свободно, 0 — нельзя
function fitAt(t, x, y, d) {
  const e = entAt(x, y); if (e && e.x === x && e.y === y && e.type === t && (t === 'belt' || !BUILD[t].dir || e.d === d)) return 2;
  const [w, h] = dims(t, d); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (entAt(x + i, y + j)) return 0; return cantPlace(t, x, y, d) ? 0 : 1;
}
const cross = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const home = k => (S.tut ??= {})[k] ??= digSpot(k);      // место запоминается, чтобы план не прыгал за игроком
const oresUnder = (x, y, i) => [0, 1, 2, 3].filter(q => { const t = tile(x + (q & 1), y + (q >> 1)); return t.ore && ORES[t.ore] === i; }).length;
const frontOf = (x, y, d) => drillOut({type: 'burner_drill', x, y, d});
// Бур на руде и печь за ним: вплотную или через конвейер из пяти клеток с манипулятором
function minePlan(ore, line) {
  const at = home(ore); if (!at) return null;
  return remember('m' + ore + line, S.ents.length + '|' + S.mined.size, () => {
    let best = null, bs = 1e9; for (let y = at[1] - 12; y <= at[1] + 12; y++) for (let x = at[0] - 12; x <= at[0] + 12; x++) if (oresUnder(x, y, ore) > 3) for (let d = 0; d < 4; d++) {
      const a = fitAt('burner_drill', x, y, d); if (!a || (!line && a === 2)) continue; let s = Math.hypot(x - at[0], y - at[1]) + (d ? 1.5 : 0) - (a === 2 ? 30 : 0), [p, q] = frontOf(x, y, d); if (s >= bs + (line ? 30 : 0)) continue; const belts = []; let ins = null;
      if (line) { let ok = true; for (let k = 0; k < 5 && ok; k++, p += DX[d], q += DY[d]) { const f = fitAt('belt', p, q, d); if (!f) ok = false; else { belts.push([p, q]); if (f === 2) s -= 5; } } const f = ok && fitAt('burner_inserter', p, q, d); if (!f) continue; if (f === 2) s -= 8; ins = [p, q]; p += DX[d]; q += DY[d]; }
      for (const o of [0, -1]) { const fx = d & 1 ? d === 1 ? p : p - 1 : p + o, fy = d & 1 ? q + o : d === 2 ? q : q - 1, f = fitAt('furnace', fx, fy, 0); if (!f || cross([x, y, 2, 2], [fx, fy, 2, 2])) continue; const r = s - (f === 2 ? 8 : 0) + oresUnder(fx, fy, ore) * .2; if (r < bs) { bs = r; best = {x, y, d, belts, ins, f: [fx, fy]}; } }
    }
    return best;
  });
}
const drillsOn = ore => S.ents.filter(e => e.type === 'burner_drill' && oresUnder(e.x, e.y, ore));
// Рабочая пара бур и печь на железе; если плит нужно много, предлагает вторую
function ironLine(lack = 0) {
  const D = drillsOn('iron_ore'); let ready = 0;
  for (const e of D) {
    const [p, q] = frontOf(e.x, e.y, e.d), o = entAt(p, q);
    if (!o) { const l = []; for (const [i, j] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (!cross([p + i, q + j, 2, 2], [e.x, e.y, 2, 2]) && fitAt('furnace', p + i, q + j, 0) === 1) l.push([p + i, q + j]); if (!l.length) continue; return set('furnace', ...l[0], 0, 'Поставьте печь сюда, прямо перед стрелкой бура: он сам будет класть в неё руду.'); }
    const h = heat(e) || (KD(o.type) === 'furnace' ? heat(o) : null); if (h) return h; ready++;
  }
  const more = ready === 1 && (HAVE('burner_drill') > 0 || (lack > 20 && HAVE('iron_plate') >= 9)); if (ready && !more) return null;
  const P = minePlan('iron_ore'); if (!P) return ready ? null : {t: 'Поставьте бур на железную руду, а перед его стрелкой печь.'}; const h = set('burner_drill', P.x, P.y, P.d, 'Нажмите на светящееся место, и бур встанет на руду. Стрелка показывает, куда он кладёт добычу.');
  return h && more ? {...h, t: 'Плит нужно много, поэтому поставим второй бур с печью. ' + h.t} : h;
}
function copperLine() {
  const P = minePlan('copper_ore', 1); if (!P) return S.ents.some(e => KD(e.type) === 'furnace' && e.in?.i === 'copper_ore') ? null : {t: 'Поставьте бур на медную руду и подведите её к печи.'};
  const last = P.belts[4], miss = P.belts.find(b => entAt(...b)?.type !== 'belt'), D = entAt(P.x, P.y);
  let h = set('burner_drill', P.x, P.y, P.d, 'Второй бур ставим на медь.'); if (h) return h;
  if (miss) {
    const left = P.belts.filter(b => entAt(...b)?.type !== 'belt').length; h = need('belt', left) || shut() || reach([miss[0], miss[1], 1, 1], REACH - .5, 'к буру на меди'); if (h) return h; if (ui.build !== 'belt') return {t: 'Возьмите в руку конвейер.', el: '#slots [data-b=belt]'};
    return {t: 'Ведите пальцем от бура по светящимся клеткам, не отпуская. Конвейер ляжет следом и повезёт руду.', at: [...miss, 1, 1], to: last};
  }
  for (const b of P.belts) { h = set('belt', ...b, P.d); if (h) return h; }
  return set('burner_inserter', ...P.ins, P.d, 'Манипулятор берёт предмет позади себя и кладёт вперёд, по стрелке. Поставьте его в конец конвейера.') || set('furnace', ...P.f, 0, 'Печь ставим за манипулятором.') || heat(D) || heat(entAt(...P.ins)) || heat(entAt(...P.f));
}
// Насос на берегу, бойлер вплотную к нему, двигатель вплотную к бойлеру, рядом место под столб, лабораторию и автомат
function portsOf(t, x, y, d) { return BUILD[t].ports.map(([lx, ly, q, f]) => { const [a, b] = rot(t, lx, ly, d); return [x + a, y + b, (q + d) % 4, f]; }); }
function joinTo(t, p, f, use) { const x = p[0] + DX[p[2]], y = p[1] + DY[p[2]], l = []; for (let d = 0; d < 4; d++) for (const [a, b, q, g] of portsOf(t, 0, 0, d)) if (g === f && q === (p[2] + 2) % 4) { const s = fitAt(t, x - a, y - b, d); if (s) l.push([x - a, y - b, d, s]); } return l; }
const spanOf = (t, [x, y, d]) => [x, y, ...dims(t, d)];
const lit = ([x, y, w, h], [p, q]) => x < p + 3 && x + w > p - 2 && y < q + 3 && y + h > q - 2;
function basePlan(eng, others) {      // столб, под ним лаборатория и автомат; столб достаёт до двигателя
  const E = spanOf('engine', eng), busy = [E, ...others], ok = r => !busy.some(b => cross(b, r)), L = {lab: [], assembler: []}; let best = null, bs = 1e9;
  for (const t of ['lab', 'assembler']) for (let y = E[1] - 7; y < E[1] + E[3] + 5; y++) for (let x = E[0] - 7; x < E[0] + E[2] + 5; x++) if (ok([x, y, 3, 3])) { const s = fitAt(t, x, y, 0); if (s) L[t].push([x, y, s]); }
  for (let q = E[1] - 2; q < E[1] + E[3] + 2; q++) for (let p = E[0] - 2; p < E[0] + E[2] + 2; p++) if (ok([p, q, 1, 1]) && lit(E, [p, q])) { const s = fitAt('pole', p, q, 0); if (!s) continue;
    const near = t => L[t].filter(([x, y]) => lit([x, y, 3, 3], [p, q]) && !cross([x, y, 3, 3], [p, q, 1, 1])); const A = near('lab'), B = near('assembler');
    for (const a of A) for (const b of B) { if (cross([a[0], a[1], 3, 3], [b[0], b[1], 3, 3])) continue; let ore = 0; for (const [x, y] of [a, b]) for (let k = 0; k < 9; k++) if (tile(x + k % 3, y + Math.floor(k / 3)).ore) ore++; const r = Math.hypot(a[0] - b[0], a[1] - b[1]) + ore - (s === 2 ? 40 : 0) - (a[2] === 2 ? 40 : 0) - (b[2] === 2 ? 40 : 0); if (r < bs) { bs = r; best = {pole: [p, q], lab: a, assembler: b}; } } }
  return best;
}
function shore() { return (S.tut ??= {}).w ??= (() => { let best = null, bd = 1e9; const X = Math.floor(S.me.x), Y = Math.floor(S.me.y); for (let r = 1; r < 110 && r < bd + 1; r++) for (let q = -r; q <= r; q++) for (const [x, y] of [[X + q, Y - r], [X + q, Y + r], [X - r, Y + q], [X + r, Y + q]]) if (tile(x, y).water) { const d = distTile(x, y); if (d < bd) { bd = d; best = [x, y]; } } return best; })(); }
function powerPlan() {
  const at = shore(); if (!at) return null; return remember('p', S.ents.length, () => {
    const l = []; for (let y = at[1] - 14; y <= at[1] + 14; y++) for (let x = at[0] - 14; x <= at[0] + 14; x++) for (let d = 0; d < 4; d++) {
      const s = fitAt('pump', x, y, d); if (!s) continue; const pump = [x, y, d], r = Math.hypot(x - at[0], y - at[1]) + d * .2 - (s === 2 ? 60 : 0);
      for (const bo of joinTo('boiler', portsOf('pump', x, y, d)[0], 'w')) { const B = spanOf('boiler', bo); if (cross(B, spanOf('pump', pump))) continue; for (const en of joinTo('engine', portsOf('boiler', ...bo).find(p => p[3] === 's'), 's')) { const E = spanOf('engine', en); if (cross(E, spanOf('pump', pump)) || cross(E, B)) continue; l.push([r + bo[2] * .2 - (bo[3] === 2 ? 60 : 0) - (en[3] === 2 ? 60 : 0), pump, bo.slice(0, 3), en.slice(0, 3)]); } }
    }
    l.sort((a, b) => a[0] - b[0]); for (const [, pump, boiler, engine] of l.slice(0, 60)) { const base = basePlan(engine, [spanOf('pump', pump), spanOf('boiler', boiler)]); if (base) return {pump, boiler, engine, ...base}; } return null;
  });
}
const NOROOM = {t: 'Поставьте насос на берег, вплотную к нему бойлер боком, к выходу бойлера двигатель. Рядом нужен столб.'};
function station() {
  const P = powerPlan(); if (!P) return S.ents.some(e => e.type === 'engine' && e.sn && e.sn.pool > 0) ? null : NOROOM;
  return set('pump', ...P.pump, 'Насос ставят на берег: он качает воду, ток ему не нужен.') || set('boiler', ...P.boiler, 'Бойлер греет воду и делает пар. Ставим вплотную к насосу, тогда трубы не нужны.') || set('engine', ...P.engine, 'Паровой двигатель превращает пар в ток. Ставим у выхода бойлера.') || heat(entAt(P.boiler[0], P.boiler[1]));
}
const wired = (t, say) => { const P = powerPlan(); if (!P) return NOROOM; const [x, y] = P[t]; return set(t, x, y, 0, say) || set('pole', ...P.pole, 0, 'Столб питает всё в пяти клетках вокруг себя. Поставьте его между двигателем и постройкой.'); };

// ---------- уроки ----------
const left = (i, n) => Math.max(0, n - Math.floor(S.made[i] || 0));
const COURSE = [
  () => dig('coal', HAVE('coal') + left('coal', 10)),
  () => ironLine(),
  () => ironLine() || (Math.abs(Math.log(S.cam.z / ((S.tut ??= {}).z ??= S.cam.z))) > .15 && (S.tut.zd = 1), shut()) || {t: `Печь плавит руду в плиты: ${Math.min(10, S.made.iron_plate || 0)} из 10. ${S.tut.zd ? 'Подождите немного.' : 'Пока ждёте, разведите или сведите два пальца: так меняется масштаб.'}`, wait: 1},
  () => need('furnace', HAVE('furnace') + 1),
  () => copperLine() || shut(),
  () => copperLine() || shut() || {t: `Линия работает сама: бур, конвейер, манипулятор, печь. Медных плит ${Math.min(10, S.made.copper_plate || 0)} из 10.`, wait: 1},
  () => need('circuit', HAVE('circuit') + left('circuit', 5)),
  () => station() || shut() || {t: 'Вода греется, сейчас пойдёт пар.', wait: 1},
  () => station() || wired('lab', 'Поставьте лабораторию здесь: столб рядом даст ей ток.') || shut() || {t: 'Ток пошёл. Секунду.', wait: 1},
  () => S.made.lab ? need('red', HAVE('red') + left('red', 10)) : need('lab', 1),
  () => {
    const l = S.ents.find(e => e.type === 'lab'); if (!l) return wired('lab'); if (!S.rq.length) {
      if (ui.sheet === 'sci') return vis('[data-s=automation]') ? {t: 'Начните исследование. Лаборатория будет тратить колбы.', el: '[data-s=automation]'} : {t: 'Выберите «Автоматизация».', el: '[data-h=automation]'};
      return (l.inp.red || 0) < 1 && HAVE('red') ? fill(l, 'red', true) : openIt(l) || {t: 'Теперь выберем, что изучать.', el: '[data-a=sci]'};
    }
    const rest = costOf('automation') - Math.round(((S.rp.automation || 0) + (l.cur ? l.prog : 0)) * 10) / 10; if (HAVE('red') && (l.inp.red || 0) < Math.min(10, rest)) return fill(l, 'red', true);
    if (!(l.inp.red > 0) && !l.cur) return need('red', Math.max(1, Math.ceil(rest))); if (!l.net) return wired('lab'); if (!(l.net.sat > 0)) return station() || shut();
    return shut() || {t: `Идёт исследование: ${studyPct('automation')}%. Оно откроет сборочный автомат.`, wait: 1};
  },
  () => {
    const a = S.ents.find(e => isAsm(e.type) && e.rec === 'gear') || S.ents.find(e => e.type === 'assembler'); if (!a) return wired('assembler', 'Автомат сам собирает предметы, пока есть детали и ток. Ставим рядом со столбом.'); if (!a.net) return wired('assembler');
    if (a.rec !== 'gear') return openIt(a) || (ui.picking ? vis('[data-r=gear]') ? {t: 'Подтвердите выбор.', el: '[data-r=gear]'} : {t: 'Выберите шестерню.', el: '[data-q=gear]'} : {t: 'Скажите автомату, что собирать.', el: '[data-a=pick]'});
    const n = 20 - Math.floor(S.auto.gear || 0), have = a.inp.iron_plate || 0; if (a.stat === 'full' && a.out) return openIt(a, `В автомате лежит ${a.out.n} готовых, и он остановился: место занято. Нажмите на него.`) || {t: 'Заберите шестерни, и автомат продолжит. Позже их будет вынимать манипулятор.', el: '[data-a=take]'};
    if (have < 2 && !a.cur) return HAVE('iron_plate') >= Math.min(10, n * 2) ? fill(a, 'iron_plate', true) : need('iron_plate', Math.min(20, n * 2)); if (!(a.net.sat > 0)) return station() || shut();
    return shut() || {t: `Автомат собирает шестерни: ${20 - n} из 20. Дальше плиты к нему повезёт конвейер, а класть их будет манипулятор.`, wait: 1};
  }
];
let coachBad = 0;
function coach() {
  if (!learning()) return null; if (/^(goal|story|train|car|suit)$/.test(ui.sheet || '')) return {t: 'Закройте окно, и подсказка вернётся.', el: '#close'}; if (/^(menu|map|stat|plans|win|train|car|suit)$/.test(ui.sheet || '')) return {t: 'Подсказка вернётся, когда вы закроете окно.'};
  try { return COURSE[S.goal]() || {t: GOALS[S.goal][0], wait: 1}; } catch (e) { if (!coachBad++) console.error(e); return {t: GOALS[S.goal][0]}; }
}

// ---------- стрелки ----------
const mark = document.createElement('div'); mark.id = 'mark'; mark.hidden = true; document.body.append(mark);
let markEl = null, lastGoal = -1;
function guideTick() {      // раз в 0,2 секунды вместе с верхней плашкой
  const on = learning(); ui.tip = on ? coach() : null; const c = $('card'); c.classList.toggle('ask', !S.creative);
  if (on) { $('goalt').textContent = `Урок ${S.goal + 1} из ${LESSONS.length}. ${LESSONS[S.goal]}`; $('goal').textContent = ui.tip.t; }
  if (S.guide && !S.creative && lastGoal === LESSONS.length - 1 && S.goal === LESSONS.length) { play('win'); openSheet('goal'); ui.page = 'done'; drawSheet(true); } else if (on && lastGoal >= 0 && S.goal === lastGoal + 1) { play('set'); toast(`Урок пройден: ${LESSONS[lastGoal].toLowerCase()}`); }
  lastGoal = playing ? S.goal : -1; const e = ui.tip?.el && document.querySelector(ui.tip.el);
  if (e !== markEl) { markEl = e || null; if (e && e.closest('.scroll')) e.scrollIntoView({block: 'nearest', inline: 'nearest'}); }
}
// Дорога к цели в обход воды и построек; если она дальше поиска, стрелка показывает напрямую
const beside = ([x, y, w, h], gap = w * h < 2 ? 1.6 : 2.5) => (p, q) => Math.hypot(Math.max(x - p, 0, p - x - w), Math.max(y - q, 0, q - y - h)) < gap;
let trail = {key: '', at: 0, l: null};
function wayTo(r, now) {
  const key = r + '|' + Math.floor(S.me.x) + ',' + Math.floor(S.me.y); if (key !== trail.key && (now - trail.at > 500 || r + '' !== trail.r)) trail = {key, r: r + '', at: now, l: findPath(beside(r))};
  const l = trail.l || []; let k = 0, b = 1e9; l.forEach(([x, y], i) => { const d = Math.hypot(x - S.me.x, y - S.me.y); if (d < b) { b = d; k = i; } }); return l.slice(k + 1);
}
// Место, куда надо нажать, спряталось под плашкой или кнопкой: карта сама плавно отъезжает
function uncover([x, y, w, h]) {
  if (ptr.size || S.drive || distRect(x, y, w, h) > REACH) return; const z = S.cam.z, [a, b] = toScreen(x + w / 2, y + h / 2), q = safeBox(), lim = (v, l, r) => Math.max(l, Math.min(r, v)), top = q[1] + 26;
  let u = lim(a, q[0] + 26, q[2] - 26), v = lim(b, top, Math.max(top, q[3] - 26)); for (let k = 0; k < 3; k++) { const o = lidAt(u, v, 24); if (!o) break; if (o[1] - 26 >= top) v = o[1] - 26; else u = o[0] + o[2] / 2 < W / 2 ? o[0] + o[2] + 26 : o[0] - 26; }
  if (Math.abs(a - u) + Math.abs(b - v) < 2) return; S.cam.x += (a - u) / z * .14; S.cam.y += (b - v) / z * .14;
}
// Место из подсказки попало под мини-карту: она бледнеет и пропускает касания
function miniAside(T) {
  let off = false; if (playing && T && T.at && !T.walk && !ui.sheet && !$('mini').hidden) {
    const [x, y, w, h] = T.at, [p, q] = T.to || [x, y], [l, t] = toScreen(Math.min(x, p), Math.min(y, q)), [r, b] = toScreen(Math.max(x, p) + w, Math.max(y, q) + h), [a, c, u, v] = boxOf($('mini')); off = r > a && l < a + u && b > c && t < c + v;
  } $('mini').classList.toggle('aside', off);
}
function guideFrame(g, now) {
  miniAside(ui.tip);
  let e = markEl; if (e && !e.isConnected) e = markEl = ui.tip?.el ? document.querySelector(ui.tip.el) : null; const r = e && playing && e.getClientRects().length ? e.getBoundingClientRect() : null; mark.hidden = !r;
  if (r) { const [x, y, w, h] = boxOf(e); mark.style.transform = `translate(${x - 4}px,${y - 4}px)`; mark.style.width = w + 8 + 'px'; mark.style.height = h + 8 + 'px'; mark.className = y < 70 ? 'below' : ''; }
  const T = ui.tip; if (!playing || !T || !T.at || ui.sheet || ui.map) return; if (!T.walk) uncover(T.at); const z = S.cam.z, pulse = .5 + .5 * Math.sin(now / 260), [x, y, w, h] = T.at, [a, b] = toScreen(x + w / 2, y + h / 2), q = safeBox(), way = T.walk ? wayTo(T.at, now) : []; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = g.lineCap = 'round';
  const arrow = (u, v, t, s) => { g.save(); g.translate(u, v); g.rotate(t); g.beginPath(); for (const [i, j] of [[0, 0], [-15, -15], [-15, -6], [-34, -6], [-34, 6], [-15, 6], [-15, 15]]) g.lineTo(i * s, j * s); g.closePath(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffc23c'; g.fill(); g.restore(); };
  for (let i = 1; i < way.length; i += 2) { const [u, v] = toScreen(...way[i]); if (u < 0 || v < 0 || u > W || v > H) break; circ(g, u, v, 5, INK); circ(g, u, v, 3.2, '#ffd766'); }      // тропинка из точек
  if (a > q[0] && a < q[2] && b > q[1] && b < q[3]) {
    const cells = T.to ? Math.max(Math.abs(T.to[0] - x), Math.abs(T.to[1] - y)) : 0, sx = T.to ? Math.sign(T.to[0] - x) : 0, sy = T.to ? Math.sign(T.to[1] - y) : 0;
    for (let k = 0; k <= cells; k++) { const [l, t] = toScreen(x + sx * k, y + sy * k), m = 2 - pulse * 3; rr(g, l + m, t + m, w * z - m * 2, h * z - m * 2, 5, `rgba(255,194,60,${.16 + pulse * .16})`); g.lineWidth = 5; g.strokeStyle = 'rgba(20,16,12,.75)'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#ffd766'; g.stroke(); }
    if (T.d !== undefined) { g.save(); g.translate(a, b); g.rotate(T.d * Math.PI / 2); g.beginPath(); g.moveTo(0, 9); g.lineTo(0, -9); g.moveTo(-7, -2); g.lineTo(0, -9); g.lineTo(7, -2); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
    if (T.to) { const u = (now / 1500) % 1.25, k = Math.min(1, u) * cells, [i, j] = toScreen(x + sx * k + .5, y + sy * k + .5); circ(g, i, j, 15, 'rgba(255,255,255,.35)'); circ(g, i, j, 8, '#fff'); }
    else if (T.hold) { g.beginPath(); g.arc(a, b, 20 + pulse * 5, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); }
    const up = b - h * z / 2 - 10 - pulse * 8; if (up > q[1] + 34) arrow(a, up, Math.PI / 2, 1); else arrow(a, b + h * z / 2 + 10 + pulse * 8, -Math.PI / 2, 1);
  } else {      // цель за краем экрана: стрелка от персонажа и расстояние
    const [mx, my] = toScreen(S.me.x, S.me.y - .5), n = way[Math.min(way.length - 1, 4)], [ax, ay] = n ? toScreen(...n) : [a, b], t = Math.atan2(ay - my, ax - mx), R = 78 + pulse * 8, u = mx + Math.cos(t) * R, v = my + Math.sin(t) * R; arrow(u, v, t, 1.15);
    const s = Math.round(Math.hypot(x + w / 2 - S.me.x, y + h / 2 - S.me.y)), tx = mx + Math.cos(t) * 118, ty = my + Math.sin(t) * 118; g.font = "700 15px 'Exo 2',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = INK; const l = `${s} ${oneOf(s, 'клетка', 'клетки', 'клеток')}`; g.strokeText(l, tx, ty); g.fillStyle = '#fff'; g.fillText(l, tx, ty);
  }
  g.restore();
}

// ---------- окно цели ----------
// Зачем нужна цель и как к ней подойти; вторым идёт предмет, рецепт которого стоит показать
const HOW = [
  ['Уголь горит в бурах, печах и бойлерах. Копать можно в трёх клетках от себя.'],
  ['Бур копает руду, на которой стоит, и кладёт её туда, куда смотрит стрелка. Ему нужен уголь.', 'burner_drill'],
  ['Печь переплавляет руду в плиты. Если стоит прямо у стрелки бура, руда попадёт в неё сама. Уголь положите и в печь.', 'furnace'],
  ['Одна печь делает плиту примерно за три секунды. Чем больше печей, тем быстрее растёт завод.', 'furnace'],
  ['Конвейер везёт предметы, манипулятор перекладывает их с конвейера в машину. Из этих двух вещей строится весь завод.', 'burner_inserter'],
  ['Всё как с железом: бур на медной руде, печь, уголь в обе постройки.'],
  ['Схемы нужны почти для всего электрического. Медные провода персонаж скрутит сам.', 'circuit'],
  ['Насос даёт воду, бойлер на угле делает из неё пар, двигатель из пара делает ток. Постройки можно ставить вплотную, без труб. Одного бойлера хватает на два двигателя.', 'engine'],
  ['Деревянный столб питает пять на пять клеток вокруг себя, провода между столбами тянутся сами на семь клеток. Возьмите столб и ведите пальцем, чтобы протянуть линию.', 'pole'],
  ['Колбы это топливо для науки. Лаборатория тратит их и открывает новые постройки.', 'red'],
  ['Положите красные колбы в лабораторию и нажмите «Наука». Автоматизация откроет сборочные автоматы.', 'lab'],
  ['Поставьте автомат рядом со столбом и выберите рецепт. Плиты можно положить руками, но лучше привезти конвейером и поставить манипулятор.', 'gear'],
  ['Одному автомату на схемы нужен другой, который крутит медные провода. Передавать их можно манипулятором из автомата в автомат.', 'circuit'],
  ['Колбе нужны медная плита и шестерня. Автомат с шестернями поставьте рядом, а готовые колбы пусть манипулятор кладёт прямо в лабораторию.', 'red'],
  ['Разделитель делит одну линию на две или сводит две в одну. Подземный конвейер проходит под другими линиями.', 'splitter'],
  ['Сталь плавится из железных плит: пять плит на одну стальную. Поставьте за железной печью вторую и передавайте плиты манипулятором.', 'steel'],
  ['Зелёной колбе нужны манипулятор и конвейер. Удобно собрать для них отдельные автоматы.', 'green'],
  ['Автомат 2 работает в полтора раза быстрее и умеет брать жидкости.', 'assembler2'],
  ['До этой цели жуки не нападают, если вы начали игру с обучением. Дальше их привлекает дым завода. Ставьте турели со стороны гнёзд, они отмечены на карте красным.', 'turret'],
  ['Стены держат жуков под огнём турелей. Кирпич для них плавится из камня.', 'wall'],
  ['Возьмите автомат или дробовик, запас патронов и броню. Можно подносить турели поближе к гнезду. Подходите по одному гнезду.', 'smg'],
  ['Мотор собирается только в автомате: нужны сталь, шестерня и две трубы.', 'engine_unit'],
  ['Нефть бывает далеко от старта, радар и прогулки открывают карту. Вышка ставится прямо на скважину, ей нужен ток.', 'pumpjack'],
  ['Нефть идёт по трубам, на дальнее расстояние её удобно возить поездом. Нефтезаводу нужны ток и сырая нефть на вход.', 'refinery'],
  ['Химзавод берёт нефтяной газ по трубе и уголь.', 'plastic'],
  ['Красной схеме нужны две зелёные, два пластика и четыре провода. Делается медленно, ставьте сразу несколько автоматов.', 'adv_circuit'],
  ['Сера делается на химзаводе из газа и воды. Синей колбе нужны ещё моторы и красные схемы.', 'blue'],
  ['Полная переработка даёт сразу три продукта. Лишнюю тяжёлую и лёгкую нефть перегоняйте в газ, иначе завод встанет.'],
  ['Кислота делается из серы, железа и воды. Батарее нужны кислота, железо и медь.', 'battery'],
  ['Смазка делается из тяжёлой нефти на химзаводе. Автомату 2 подведите её трубой.', 'electric_engine'],
  ['Модуль ускоряет машину, экономит ток или даёт лишнюю продукцию. Вставляется в окне машины.', 'speed_module'],
  ['Фиолетовой колбе нужны рельсы, электропечь и модуль продуктивности.', 'purple'],
  ['Жёлтой колбе нужны корпус робота, лёгкая конструкция и синие схемы.', 'yellow'],
  ['Для шахты нужны почти все цвета колб. Поставьте побольше лабораторий.'],
  ['Шахта большая, девять на девять клеток. Приготовьте место у главных линий.', 'silo'],
  ['Каждой из ста частей нужны лёгкая конструкция, ракетное топливо и синие схемы. Модули продуктивности в шахте сильно экономят сырьё.', 'lds'],
  ['Откройте шахту и нажмите кнопку старта.'],
  ['Радар понемногу открывает карту вокруг себя и показывает гнёзда. Ему нужно много тока.', 'radar'],
  ['Спутник принесёт 1000 космических колб для бесконечных исследований.', 'satellite'],
  ['Уран копает только электрический бур, к которому подведена серная кислота.', 'uranium'],
  ['Реактору нужны урановые стержни. Он только греет, ток дают турбины.', 'fuel_cell'],
  ['Тепловая труба ведёт тепло к теплообменнику, тот делает горячий пар, пар крутит турбину.', 'turbine'],
  ['Маяк раздаёт действие своих модулей машинам вокруг.', 'beacon'],
  ['Военной колбе нужны бронебойные патроны, граната и стены.', 'black'],
  ['Лазеру патроны не нужны, только ток. Поставьте рядом аккумуляторы.', 'laser'],
  ['Положите в машину топливо. С грузом она возит вещи вместо инвентаря.', 'car']
];
function goalHTML() {
  const n = S.goal, G0 = GOALS[n];
  if (ui.page === 'done') return `<p>Вы построили то, из чего состоит любой завод: добыча, конвейеры, ток, наука и автоматы.</p><p>Дальше стрелок не будет. Цели останутся сверху: нажмите на плашку, и здесь появится объяснение и рецепт.</p><p>${S.novice ? 'Пока вы не поставите первую турель, жуки не нападут.' : ''}</p><h3>Что стоит сделать сейчас</h3><ul><li>Подведите железные плиты к автомату конвейером.</li><li>Поставьте два бура на уголь стрелками друг к другу: они будут топить сами себя.</li><li>Держите запас угля в бойлере, от него зависит весь ток.</li></ul><div class="row"><button data-a="go" class="go">Играть дальше</button></div>`;
  if (!G0) return '<p>Все цели выполнены. Завод можно развивать дальше.</p>';
  const [t, i] = HOW[n] || [''], R = i && RECIPES[i];
  return `<p><strong>${G0[0]}</strong></p><p>${t}</p>${R ? `<h3>Рецепт</h3>${recipeRow(i, '', !R.by)}${unlocked(i) ? '' : `<p class="no">Сначала изучите: ${TECH[LOCK[i]]?.n.toLowerCase()}</p>`}` : ''}
  ${n < LESSONS.length ? `<div class="row"><button data-gd="${S.guide ? 0 : 1}" class="${S.guide ? '' : 'go'}">${S.guide ? 'Убрать стрелки' : 'Показывать стрелками, что делать'}</button></div>` : ''}<div class="row"><button data-gd="help">Как играть</button><button data-a="go" class="go">Понятно</button></div>`;
}
$('card').addEventListener('click', () => { if (!S.creative) ui.sheet === 'goal' ? closeSheet() : openSheet('goal'); });
$('body').addEventListener('click', ev => {
  const q = ev.target.closest('button')?.dataset.gd; if (q === undefined) return; if (q === 'help') { openSheet('menu'); ui.page = 'help'; return drawSheet(true); }
  S.guide = +q; toast(S.guide ? 'Идите за стрелками' : 'Стрелки убраны. Вернуть их можно в окне цели'); if (S.guide) closeSheet(); else drawSheet(true);
});
