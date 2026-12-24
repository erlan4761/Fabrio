'use strict';
// Управление, панели, сохранение и главный цикл.
// hush: идёт действие второго игрока, наш экран оно трогать не должно (js/duo.js)
let hush = false; const NOEL = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => '' : NOEL, set: () => true, apply: () => NOEL}), $ = id => hush ? NOEL : document.getElementById(id), cv = $('world'), G = cv.getContext('2d', {alpha: false});
const ui = {build: null, dir: 0, ghost: null, sel: null, mine: null, remove: false, paste: null, brec: null, sheet: null, path: null, near: null, act: false, fire: false, tab: 'log', rec: null, item: null, tech: null, want: null, page: '', map: null, mapz: 1.4, alarm: null};
const FAR = 'Слишком далеко, подойдите ближе';
const farEnt = e => distRect(e.x, e.y, e.w, e.h) > REACH, farPlace = (t, x, y, d) => distRect(x, y, ...dims(t, d)) > REACH;
let W, H, dpr, playing = false; const wide = () => W > 700 && H < 520;
// Поворот экрана кнопкой: нужен там, где приложение держит страницу вертикально
let turned90 = false, wantTurn = false; try { wantTurn = localStorage.getItem('fabrio-turn') === '1'; } catch {}
const tall = () => innerWidth < innerHeight, flipText = () => wantTurn ? 'Экран вертикально' : 'Экран горизонтально';
const px = e => turned90 ? e.clientY : e.clientX, py = e => turned90 ? innerWidth - e.clientX : e.clientY;      // касание в координатах игры
function flipScreen() { wantTurn = !wantTurn; try { localStorage.setItem('fabrio-turn', wantTurn ? '1' : '0'); } catch {} resize(); }
let sharp = 2;        // предел чёткости картинки, на слабом телефоне игра снижает его сама (keepPace)
function resize() {
  turned90 = wantTurn && tall(); W = turned90 ? innerHeight : innerWidth; H = turned90 ? innerWidth : innerHeight;
  const c = document.documentElement.classList; c.toggle('turned', turned90); c.toggle('short', H <= 480); c.toggle('wide', wide()); c.toggle('slim', W <= 350); if (turned90) { document.body.style.width = W + 'px'; document.body.style.height = H + 'px'; } else document.body.style.width = document.body.style.height = '';
  $('flip').hidden = !tall(); $('flip').textContent = flipText(); dpr = Math.min(sharp, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
}
addEventListener('resize', resize); resize();
const pic = {}, icon = i => pic[i] || (pic[i] = itemIcon(i).toDataURL());
const img = i => `<img src="${icon(i)}" alt="">`;
const num = n => n === LOTS ? '∞' : n >= 10000 ? Math.floor(n / 1000) + 'к' : String(n);

let toastT;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
const gains = new Map();
// Полученное касанием всплывает у пальца, остальное (крафт, роботы) копится в списке слева
let hand = null, catchBag = null, lastPop = null;      // hand: где палец в этом событии; между событиями и в кадре его нет
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'click']) addEventListener(t, e => { hand = e.isTrusted && (t !== 'click' || e.detail) ? [px(e), py(e)] : null; }, true);
events.gain = (i, n) => {
  if (!playing) return;
  if (!hand) { if (!S.creative) gains.set(i, {n: (gains.get(i)?.n || 0) + n, t: performance.now()}); return; }
  if (!catchBag) { const at = hand; catchBag = new Map(); queueMicrotask(() => { const m = catchBag; catchBag = null; popGain(m, ...at); }); }
  catchBag.set(i, (catchBag.get(i) || 0) + n);
};
function popGain(m, x, y) {
  const now = performance.now(), one = m.size === 1 && [...m.keys()][0];
  if (lastPop && one && lastPop.one === one && now - lastPop.t < 200) { m.set(one, m.get(one) + lastPop.m.get(one)); lastPop.el.remove(); }      // быстрый снос подряд складывается
  const el = document.createElement('div'), l = [...m], more = l.length - 5; el.className = 'pop';
  el.innerHTML = l.slice(0, 5).map(([i, n]) => `<div>${img(i)}+${num(n)} <i>(${num(S.inv[i] || 0)})</i></div>`).join('') + (more > 0 ? `<div><i>и ещё ${more}</i></div>` : '');
  el.onanimationend = () => el.remove(); $('pops').append(el); while ($('pops').children.length > 12) $('pops').firstChild.remove();
  const w = el.offsetWidth / 2 + 6, h = el.offsetHeight; el.style.left = Math.max(w, Math.min(W - w, x)) + 'px'; el.style.top = Math.max(84, y - 40 - h) + 'px';      // выше пальца, но не за краем экрана
  lastPop = {one, m, el, t: now};
}
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };

// ---------- касания: один палец действует, два меняют масштаб; камера всегда на персонаже ----------
const ptr = new Map(); let g1 = null, pinch = null;
const toTile = (x, y) => [S.cam.x + (x - W / 2) / S.cam.z, S.cam.y + (y - H / 2) / S.cam.z];
const clampZ = z => ui.map ? Math.max(FARZ, Math.min(NEARZ, z)) : Math.max(11, Math.min(90, z));
// Камеру двигают только на карте во весь экран (ui.map), в игре меняется один масштаб
function zoomAt(x, y, z) { const [a, b] = toTile(x, y); S.cam.z = clampZ(z); if (ui.map) { S.cam.x = a - (x - W / 2) / S.cam.z; S.cam.y = b - (y - H / 2) / S.cam.z; } }
const camToMe = () => { S.cam.x = S.me.x; S.cam.y = S.me.y; };
const onRails = b => b === 'rail' || b === 'station' || isCar(b), railCell = (x, y) => toTile(x, y).map(v => Math.floor(v / 2) * 2);
// Прокладка рельсов пальцем: участок за участком, по возможности прямо
function dragRails(x, y) {
  const [tx, ty] = railCell(x, y); let [a, b] = g1.rail, n = 0; if (a === tx && b === ty) return;
  const stop = why => { if (why) refuse(why); g1 = null; ui.ghost = null; }, lay = (p, q, j) => railAt(p, q) ? null : farPlace('rail', p, q, 0) ? FAR : layRail(p, q, j);
  ui.ghost = null; if (!g1.drawn) { const why = lay(a, b, true); if (why) return stop(why); g1.drawn = true; }
  while ((a !== tx || b !== ty) && n++ < 40) {
    const dx = tx - a, dy = ty - b, k = g1.rd, d = k !== undefined && dx * DX[k] + dy * DY[k] > 0 ? k : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), p = a, q = b;
    a += DX[d] * 2; b += DY[d] * 2; const why = lay(a, b); if (why) return stop(why); railTo(p, q, d); g1.rd = d; g1.rail = [a, b]; buzz();
  }
}
// Столбы тянутся как в Factorio: следующий встаёт сам, как только палец ушёл дальше длины провода.
// Вызывается и на каждом кадре: можно держать палец на месте и идти джойстиком
function dragPoles(x, y) {
  const b = ui.build, [w] = dims(b, 0), at = anchor(x, y); if (!g1.from) { const e = poleNear(...g1.last); if (e) g1.from = e; else { if (!tryPlace(...g1.first, 0)) { g1 = null; ui.ghost = null; return; } g1.from = justPut(b, ...g1.first); if (!g1.from) { g1 = null; return; } } }
  if (g1.from.dead) { g1 = null; ui.ghost = ui.span = null; return; }
  for (let n = 0; n < 20 && poleGap(b, g1.from, ...at) > 0; n++) {
    const q = nextPole(b, g1.from, ...at, (p, o) => !farPlace(b, p, o, 0)); if (!q) { if (!g1.told) { g1.told = true; toast(nextPole(b, g1.from, ...at, () => true) ? 'Не отпускайте палец и идите: столбы поставятся сами' : 'Здесь столб не поставить, обойдите препятствие'); } break; }
    if (!tryPlace(...q, 0)) { g1 = null; ui.ghost = ui.span = null; return; } g1.from = justPut(b, ...q); g1.told = false; if (!(S.inv[b] > 0)) { g1 = null; ui.ghost = ui.span = null; bar(); return; }
  }
  setGhost(x, y); ui.span = {e: g1.from, far: poleGap(b, g1.from, ...at) > 0}; if (ui.ghost && entAt(at[0], at[1]) === g1.from) ui.ghost = null;
}
const poleNear = (x, y) => { const e = entAt(x, y); return e && KD(e.type) === 'pole' ? e : null; };
function anchor(x, y) { const [w, h] = dims(ui.build, ui.dir), [a, b] = toTile(x, y); return [Math.round(a - w / 2), Math.round(b - h / 2)]; }
function setGhost(x, y) {
  let [a, b] = anchor(x, y), d = ui.dir;
  if (ui.build === 'station') {      // сама прилипает к ближайшим рельсам
    const s = stationSpot(...toTile(x, y), d); if (!s) { [a, b] = railCell(x, y); ui.ghost = {x: a, y: b, d, why: 'Станция крепится к прямым рельсам: нажмите рядом с ними'}; return; }
    ui.ghost = {...s, at: 1, why: cantPlace('station', s.x, s.y, s.d) || (S.mode !== 3 && farPlace('station', s.x, s.y, s.d) ? FAR : null)}; return;
  }
  if (onRails(ui.build)) { [a, b] = railCell(x, y); ui.ghost = {x: a, y: b, d: ui.build === 'loco' ? d : 0, why: isCar(ui.build) ? !railAt(a, b) && 'Ставится на рельсы' : cantPlace(ui.build, a, b, 0) || (S.mode !== 3 && farPlace(ui.build, a, b, 0) ? FAR : null)}; return; }
  // Насос сам поворачивается к берегу
  if (ui.build === 'pump' && cantPlace('pump', a, b, d)) { const [p, q] = toTile(x, y).map(Math.floor); out: for (const r of [0, 1]) for (let i = 0; i < 4; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (!cantPlace('pump', p + k, q + j, i)) { a = p + k; b = q + j; d = i; break out; } }
  // Вышка сама встаёт на ближайшую скважину
  if (ui.build === 'pumpjack') { const w = wellNear(a + 1, b + 1, 2); if (w) { a = w.x - 1; b = w.y - 1; } }
  const pair = dirty ? null : findPair(ui.build, a, b, d); if (pair && pair.d !== undefined) d = pair.d;
  ui.ghost = {x: a, y: b, d, io: pair?.io, why: cantPlace(ui.build, a, b, d) || (S.mode !== 3 && farPlace(ui.build, a, b, d) ? FAR : null)};
}
// Дойти до места и сделать дело (управление «касание ведёт»)
function goTo(near, then) { if (S.drive) { toast(FAR); return; } const p = findPath(near); if (!p) { toast('Туда не пройти'); return; } ui.path = p; ui.then = then; }
function tryPlace(x, y, d) {
  const b = ui.build;
  if (farPlace(b, x, y, d)) {
    if (S.mode === 3 && !cantPlace(b, x, y, d) && !(g1 && g1.mode === 'line')) { const [w, h] = dims(b, d); goTo((p, q) => Math.hypot(x + w / 2 - p, y + h / 2 - q) < REACH - 2, () => { newStep(); const why = putDown(b, x, y, d); if (why) refuse(why); bar(); }); return true; }
    refuse(FAR); return false;
  }
  const why = putDown(b, x, y, d); if (why) refuse(why); else buzz(); return !why;
}
// Вдвоём постройка появляется через миг после касания; пока её нет, отдаём её набросок
const justPut = (type, x, y) => { const e = entAt(x, y); if (e || !mates) return e; const [w, h] = dims(type, 0); return {type, x, y, w, h, d: 0}; };
function railEnd(x, y, d) { const e = railAt(x, y), n = e && railNext(e, d); if (n && ways(links(n)).length < 2) linkRails(e, d); }
function railTo(x, y, d) { const e = railAt(x, y); if (e) linkRails(e, d); }
function refuse(why) { toast(why); play('no'); }
// Если постройку взяли «Ещё такой», новая машина сразу получает тот же рецепт
function putDown(b, x, y, d) { const why = doPlace(b, x, y, d), e = !why && entAt(x, y), gh = e && S.ghosts.get(K(x, y)); if (gh && gh.type === b) finish(gh); if (e && ui.brec && !e.rec && canMake(e.type, ui.brec)) setRecipe(e, ui.brec); return why; }
const buzz = () => { if (!hush) try { navigator.vibrate?.(8); } catch {} };
// Нажали на поезд при сносе: снять последний вагон
function removeAt(x, y, tap) { removeOn(...toTile(x, y), !!tap); }
function removeOn(x, y, tap) {
  const hit = trainAt(x, y);
  if (hit) { if (!tap) return; const c = carPos(hit.t, hit.k); if (Math.hypot(c.x - S.me.x, c.y - S.me.y) > REACH) return refuse(FAR); if (hit.t.v) return refuse('Поезд едет, дождитесь остановки'); dropCar(hit.t, hit.k ? hit.t.cars.length - 1 : 0); play('remove'); return; }
  const [a, b] = [x, y].map(Math.floor), e = entAt(a, b), gh = !e && ghostAt(a, b); if (tap && inWreck(a, b)) { if (distRect(WRECK.x, WRECK.y, WRECK.w, WRECK.h) > REACH) refuse(FAR); else scrapWreck(); return; }
  if (gh) { dropGhost(gh); buzz(); return; }
  if (!e && tile(a, b).tree === CLIFF && !S.tech.cliffs && !S.creative) { if (tap) refuse(NOCLIFF); return; }
  if (!e && tile(a, b).tree) { const k = K(a, b); if (S.fell.has(k)) { if (tap) S.fell.delete(k); } else if (botsAt(a + .5, b + .5)) { fellTree(a, b); buzz(); } else if (tap) refuse('Рядом нет строительных роботов. Удерживайте палец, чтобы убрать самому'); return; }
  if (!e && floorAt(a, b)) { if (distTile(a, b) > REACH) { if (tap) refuse(FAR); } else if (!bagRoom(floorAt(a, b))) { if (tap) refuse(FULLBAG); } else if (takeFloor(a, b)) { play('remove'); buzz(); } return; }
  if (e && farEnt(e)) { if (!tap && e.mark) return; if (markFar(e)) buzz(); else refuse(FAR); return; } if (e) { const why = doRemove(e); if (why) { refuse(why); return; } if (ui.sel === e) closeSheet(); buzz(); }
}
// ---------- чертежи ----------
function printAt(x, y) { const p = ui.print, [a, b] = toTile(x, y); let q = [Math.round(a - p.w / 2), Math.round(b - p.h / 2)]; if (p.rails) q = q.map(v => Math.round(v / 2) * 2); return q; }
function boxTo(x, y) { const [a, b] = toTile(g1.x, g1.y).map(Math.floor), [c, d] = toTile(x, y).map(Math.floor); return [Math.min(a, c), Math.min(b, d), Math.max(a, c) + 1, Math.max(b, d) + 1]; }
function boxDone(q) {
  if (ui.frame === 'up') {
    const r = upgrade(S.ents.filter(e => { const [x, y] = midE(e); return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })), lack = Object.keys(r.lack); if (!r.n && !r.ghosts) return refuse('Улучшать здесь нечего'); buzz(); play('place');
    toast([r.n && `Улучшено: ${r.n}`, r.ghosts && `Отмечено: ${r.ghosts}`, lack.length && 'В инвентаре нет: ' + lack.map(i => ITEMS[i].n.toLowerCase()).join(', ')].filter(Boolean).join('. ')); return;
  }
  if (ui.frame === 'raze') {
    const P = ui.razer; let n = 0, m = 0, far = 0, full = 0, wild = 0, lost = 0; const inside = (x, y) => x > q[0] && x < q[2] && y > q[1] && y < q[3];
    for (const g of [...S.ghosts.values()]) { const [w, h] = dims(g.type, g.d); if (inside(g.x + w / 2, g.y + h / 2) && razes(P, g.type)) { dropGhost(g); n++; } }
    for (const e of S.ents.filter(e => inside(...midE(e)) && razes(P, e.type))) { if (!farEnt(e)) { const w = doRemove(e); if (!w) n++; else if (w === FULLBAG) full++; } else if (e.mark || markFar(e)) m++; else far++; }
    if (razes(P, 'tree') || razes(P, 'rock') || razes(P, 'cliff')) for (let y = q[1]; y < q[3]; y++) for (let x = q[0]; x < q[2]; x++) { const k = tile(x, y).tree; if (k && (k !== CLIFF || S.tech.cliffs) && razes(P, wildOf(k))) { if (botsAt(x + .5, y + .5)) { fellTree(x, y); wild++; } else lost++; } }
    if (n || m || far || full) lost = P ? lost : 0; if (!(n || m || far || full || wild || lost)) return refuse(P ? 'По этому плану здесь убирать нечего' : 'Сносить здесь нечего'); buzz();
    if (n) play('remove'); toast([full && `Нет места в инвентаре для ${full}`, n && `Снесено: ${n}`, m && `Снесут роботы: ${m}`, wild && `Деревьев и камней уберут роботы: ${wild}`, lost && `Нет строительных роботов рядом, не отмечено деревьев и камней: ${lost}`, far && `Не дотянуться: ${far}`].filter(Boolean).join('. ')); return;
  }
  const p = capture(...q); if (!p) return refuse('Здесь нет построек. Обведите кусок завода');
  usePrint(p); play('set'); toast('Скопировано. Теперь нажмите, где поставить');
}
function usePrint(p) { setBuild(null); closeSheet(); ui.print = p; if (ui.map) fitPrint(p); bar(); }
function printDown(x, y) {
  if (ui.map && !seenAt(x + ui.print.w / 2, y + ui.print.h / 2)) return refuse('Эта местность ещё не открыта');
  const {n, no} = layPrint(ui.print, x, y); if (!n) return refuse(no ? 'Здесь мешают другие постройки' : 'Здесь уже всё построено'); buzz(); play('place');
  const near = buildNear().n, left = n - near; toast((left ? `Призраков: ${left}. ` + (selfCovers(x, y) ? 'Личные роботы построят, если вещи есть в инвентаре' : covered(x, y) ? 'Роботы построят, если вещи есть в сундуках' : 'Подойдите ближе и нажмите «Построить»') : 'Построено') + (no ? `. Не поместилось: ${no}` : ''));
}
function tapGhost(g) {
  const [w, h] = dims(g.type, g.d); if (distRect(g.x, g.y, w, h) > REACH) return toast(`Призрак: ${ITEMS[g.type].n.toLowerCase()}. Подойдите ближе, чтобы построить`);
  if (!(S.inv[g.type] > 0)) return refuse(`Нет в инвентаре: ${ITEMS[g.type].n.toLowerCase()}`); newStep(); const why = doPlace(g.type, g.x, g.y, g.d); if (why) refuse(why); else { finish(g); buzz(); }
}
const reachable = () => { let n = 0; for (const g of S.ghosts.values()) { const [w, h] = dims(g.type, g.d); if (!g.bot && S.inv[g.type] > 0 && distRect(g.x, g.y, w, h) <= REACH) n++; } return n; };
$('raise').onclick = () => { newStep(); const n = buildNear().n; if (n) { buzz(); play('place'); } bar(); };
$('plans').onclick = () => ui.sheet === 'plans' ? closeSheet() : openSheet('plans');
$('keep').onclick = () => keepPrint();
function keepPrint() { if (S.prints.length >= 30) return refuse('Сохранено уже 30 чертежей, удалите лишний'); S.prints.push(ui.print); play('set'); toast('Чертёж сохранён. Он лежит в окне чертежей'); bar(); }
const pics = new Map(), picOf = p => { if (!pics.has(p)) pics.set(p, planPic(p)); return `<img src="${pics.get(p)}" alt="">`; };
const partsOf = m => `<div class="ing">${Object.keys(m).map(i => `<span class="${(S.inv[i] || 0) < m[i] ? 'no' : ''}">${img(i)}${m[i]}</span>`).join('')}</div>`, CROSS = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
// Список того, что должны приносить роботы: в сундук запроса или игроку
const stepOf = i => Math.max(1, Math.round(ITEMS[i].stack / 10));
function wantHTML(o) { return Object.keys(o).map(i => `<div class="rec"><div class="box">${img(i)}</div><div class="t"><strong>${ITEMS[i].n}</strong><span class="dim2">держать ${o[i]}</span></div><div class="btns"><button data-ri="${i}" data-rn="-1" aria-label="Меньше">−</button><button data-ri="${i}" data-rn="1" aria-label="Больше">+</button></div></div>`).join('') + '<div class="row"><button data-page="ask">Добавить предмет</button></div>'; }
// Норма предмета: всё, что сверх неё, роботы уносят в хранилище
const topRow = i => !S.tech.logistic_bots || S.creative ? '' : `<div class="amt even"><span>${S.tops[i] === undefined ? 'Лишнее не уносить' : 'Уносить всё, что больше ' + topOf(i)}</span>${S.tops[i] === undefined ? `<button data-top="${i}" data-tn="0">Уносить лишнее</button>` : `<button data-top="${i}" data-tn="-1" aria-label="Меньше">−</button><button data-top="${i}" data-tn="1" aria-label="Больше">+</button><button data-top="${i}" data-tn="x" aria-label="Не уносить">✕</button>`}</div>`;
function topClick(i, n) { if (n === 'x') delete S.tops[i]; else S.tops[i] = n === '0' ? Math.max(ITEMS[i].stack, S.wants[i] || 0) : Math.max(S.wants[i] || 0, topOf(i) + n * stepOf(i)); }
function topsHTML() { const l = Object.keys(S.tops); return `<h3>Роботы уносят лишнее</h3>${l.length ? l.map(i => `<div class="rec"><div class="box">${img(i)}</div><div class="t"><strong>${ITEMS[i].n}</strong>${topRow(i)}</div></div>`).join('') : ''}<p class="dim2">Норму задают в инвентаре: нажмите на предмет и выберите «Уносить лишнее». Роботы складывают излишек в хранилища, пока вы в оранжевой зоне.</p>`; }
function askHTML(o) { const ok = Object.keys(ITEMS).filter(i => !FLUIDS[i] && !o[i] && unlocked(i)); return `<div class="deep"><div class="slots8">${ok.map(i => `<button data-ri="${i}" data-rn="1" class="sl" aria-label="${ITEMS[i].n}">${img(i)}</button>`).join('')}</div></div><div class="row"><button data-page="">Назад</button></div>`; }
function wantClick(o, i, n) { const v = (o[i] || 0) + n * stepOf(i); if (v > 0) o[i] = v; else delete o[i]; if (ui.page) { ui.page = ''; $('body').scrollTop = 0; } }
function upHTML() {
  const rows = Object.keys(UPS).map(f => { const l = UPS[f][1].filter(unlocked), g = upGoal(f); return l.length < 2 ? '' : `<h3>${UPS[f][0]}</h3><div class="chips">${l.map(i => `<button data-up="${f}" data-ut="${i}" class="${g === i ? 'on' : ''}" aria-pressed="${g === i}" aria-label="${ITEMS[i].n}">${img(i)}<b>${S.inv[i] ? num(S.inv[i]) : ''}</b></button>`).join('')}<button data-up="${f}" data-ut="" class="${g ? '' : 'on'}" aria-pressed="${!g}" aria-label="Не трогать">✕</button></div>`; }).join('');
  return `<p class="dim2">Выберите, чем заменить старое. Крестик оставляет как есть.</p>${rows || '<p>Пока открыт только первый уровень построек. Следующие даёт наука.</p>'}<div class="row">${rows ? '<button data-a="up" class="go">Обвести участок</button>' : ''}<button data-page="">Назад</button></div><p class="dim2">Рядом с вами постройки меняются сразу, с тем же содержимым и настройками. Дальние отмечаются, их заменят роботы.</p>`;
}
function plansHTML() {
  if (ui.page in BOOKPAGES) return bookHTML(); if (ui.page === 'ask') return askHTML(S.wants); if (ui.page === 'up') return upHTML(); if (ui.page === 'razer') return razerHTML();
  const m = {}; for (const g of S.ghosts.values()) m[g.type] = (m[g.type] || 0) + 1;
  return `<div class="mlist"><button data-page="book" class="go">Книга чертежей: весь завод до ракеты</button><button data-page="imp">Вставить чертёж из Factorio</button><button data-a="grab">Скопировать участок</button><button data-page="up">Улучшить участок</button><button data-a="raze">Снести участок</button><button data-rz="wild">Убрать только деревья и камни</button></div>${marksHTML()}
  ${S.ghosts.size ? `<h3>Ждут постройки: ${S.ghosts.size}</h3>${partsOf(m)}<p class="dim2">Красным отмечено то, чего не хватает в инвентаре.</p><div class="row"><button data-a="noghost">Убрать призраков</button></div>` : ''}
  <h3>Сохранённые чертежи</h3>${S.prints.map((p, k) => `<div class="rec"><button class="pic" data-pu="${k}" aria-label="Поставить чертёж ${k + 1}">${picOf(p)}</button><div class="t"><strong>${p.name ? safe(p.name) : `Чертёж ${k + 1}, ${p.w} на ${p.h}`}</strong>${partsOf(needs(p))}</div><button data-pd="${k}" class="ic" aria-label="Удалить чертёж ${k + 1}">${CROSS}</button></div>`).join('') || '<p class="dim2">Скопируйте участок и нажмите «Сохранить», чтобы чертёж остался здесь.</p>'}
  ${razersHTML()}
  ${S.tech.logistic_bots ? `<h3>Роботы приносят мне</h3><p class="dim2">Работает в оранжевой зоне дронстанции, вещи берутся из сундуков снабжения и хранилищ.</p>${wantHTML(S.wants)}${S.creative ? '' : topsHTML()}` : ''}`;
}
function portHTML(e) {
  const n = e.bn; if (!n) return ''; const air = k => S.bots.filter(b => b.k === k).length;
  return `<div class="cells">${[...BOTS, 'repair'].map(i => cell('bag', {i, n: e.bag[i] || 0}, {build_bot: 'Стройка', logi_bot: 'Доставка', repair: 'Ремонт'}[i]).replace('<div class="box"></div>', `<div class="box dim">${img(i)}</div>`)).join('')}</div><ul class="dim2"><li>Станций в сети: ${n.ports.length}, сундуков для роботов: ${n.chests.length}</li><li>Дома роботов: ${botCount(n, 'build_bot')} строительных, ${botCount(n, 'logi_bot')} логистических</li><li>Сейчас летают: ${air('build_bot')} и ${air('logi_bot')}</li></ul>`;
}
function pasteAt(x, y, tap) { pasteOn(...toTile(x, y), !!tap); }
function pasteOn(x, y, tap) {
  const [a, b] = [x, y].map(Math.floor), e = entAt(a, b); if (!e || (!tap && !canMake(e.type, ui.paste))) return;
  if (farEnt(e)) { refuse(FAR); return; } const same = e.rec === ui.paste, why = pasteRecipe(e, ui.paste); if (why) refuse(why); else if (!same) buzz(); else if (tap) toast('Этот рецепт уже выбран');
}
function undoLast() {
  ui.ghost = null; const q = undo((x, y, w, h) => distRect(x, y, w, h) <= REACH); if (ui.sel) closeSheet();
  if (q.n) { play('undo'); buzz(); } if (q.why) refuse(q.why === 'far' ? 'Чтобы отменить, подойдите ближе к тому месту' : q.why); bar();
}

cv.addEventListener('pointerdown', ev => {
  if (!playing || leaving()) return; cv.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, [px(ev), py(ev)]);
  if (ptr.size === 2) { g1 = null; ui.ghost = ui.box = ui.sp = null; ui.mine = null; const [a, b] = [...ptr.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: S.cam.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; return; }
  if (ptr.size > 2) return;
  const x = px(ev), y = py(ev), [tx, ty] = toTile(x, y).map(Math.floor);
  g1 = {wired: !!ui.wire, x, y, lx: x, ly: y, moved: false, at: performance.now(), mode: ev.button > 0 ? 'pan' : ui.wire ? wirePlug(x, y) ? 'wire' : 'pan' : ui.frame ? 'frame' : ui.print ? 'print' : ui.remove ? 'remove' : ui.paste ? 'paste' : ui.build ? (ui.build === 'rail' ? 'rail' : KD(ui.build) === 'pole' ? 'pole' : BUILD[ui.build].line ? 'line' : 'place') : 'pan', last: [tx, ty], rail: railCell(x, y), drawn: false}; if (g1.mode === 'pole') g1.first = anchor(x, y); ui.span = null;
  newStep(); if (/place|line|rail|pole/.test(g1.mode)) setGhost(x, y); if (g1.mode === 'print') ui.sp = printAt(x, y); if (g1.mode === 'frame') ui.box = boxTo(x, y);
  if (g1.mode === 'pan' && ev.button === 0 && !ui.wire && !ui.map) { const t = tile(tx, ty); if (!entAt(tx, ty) && (handOre(t) || t.tree || inWreck(tx, ty) || fishAt(tx, ty, t))) g1.dig = [tx, ty]; }
  if (g1.mode !== 'remove') ui.then = null;
});
cv.addEventListener('pointermove', ev => {
  if (!playing) return; const x = px(ev), y = py(ev);
  if (!ptr.has(ev.pointerId)) { if (ev.pointerType === 'mouse') { if (ui.build) setGhost(x, y); if (ui.wire) ui.wireTo = toTile(x, y); } return; }
  ptr.set(ev.pointerId, [x, y]);
  if (pinch && ptr.size >= 2) {
    const [a, b] = [...ptr.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (ui.map) { S.cam.x -= (m[0] - pinch.m[0]) / S.cam.z; S.cam.y -= (m[1] - pinch.m[1]) / S.cam.z; } pinch.m = m;
    zoomAt(m[0], m[1], pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(30, pinch.d)); return;
  }
  if (!g1) return;
  if (!g1.moved && Math.hypot(x - g1.x, y - g1.y) > 9) { g1.moved = true; if (g1.mode === 'pan' && !ui.mine) g1.dig = null; g1.lx = x; g1.ly = y; }
  if (g1.mode === 'pan') {
    if (ui.map && g1.moved) { S.cam.x -= (x - g1.lx) / S.cam.z; S.cam.y -= (y - g1.ly) / S.cam.z; g1.lx = x; g1.ly = y; return; }
    if (ui.mine) { const [a, b] = toTile(x, y).map(Math.floor), t = tile(a, b); if ((a !== g1.dig[0] || b !== g1.dig[1]) && distTile(a, b) <= DIG && !entAt(a, b) && (handOre(t) || t.tree)) { g1.dig = [a, b]; ui.mine = {x: a, y: b, q: 0}; } return; }
  } else if (g1.mode === 'place') setGhost(x, y);
  else if (g1.mode === 'wire') { if (!g1.moved) return; if (!g1.led) { g1.led = true; ui.from = wirePlug(g1.x, g1.y); if (ui.from && farEnt(ui.from.e)) { refuse(FAR); g1 = ui.from = null; return; } } ui.wireTo = toTile(x, y); }
  else if (g1.mode === 'pole') { g1.lx = x; g1.ly = y; if (g1.moved) dragPoles(x, y); else setGhost(x, y); }
  else if (g1.mode === 'remove') { if (g1.moved) removeAt(x, y); }
  else if (g1.mode === 'print') ui.sp = printAt(x, y);
  else if (g1.mode === 'frame') ui.box = boxTo(x, y);
  else if (g1.mode === 'rail') { if (g1.moved) dragRails(x, y); }
  else if (g1.mode === 'paste') { if (g1.moved) pasteAt(x, y); }
  else if (g1.mode === 'line' && isFloor(ui.build)) {      // дорожку можно вести по чему угодно
    if (!g1.moved) return; const [tx, ty] = toTile(x, y).map(Math.floor); let [a, b] = g1.last, first = !g1.drawn;
    for (let k = 0; k < 40 && (first || a !== tx || b !== ty); k++) { if (first) first = false; else { a += Math.sign(tx - a); b += Math.sign(ty - b); } if (!farPlace(ui.build, a, b, 0) && !putDown(ui.build, a, b, 0)) buzz(); }
    g1.last = [a, b]; g1.drawn = true; ui.ghost = null; if (!(S.inv[ui.build] > 0)) { g1 = null; bar(); }
  }
  else if (g1.mode === 'line') {
    const [tx, ty] = toTile(x, y).map(Math.floor); let [a, b] = g1.last, guard = 0;
    while ((a !== tx || b !== ty) && guard++ < 60) {
      const dx = tx - a, dy = ty - b, d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), belt = KD(ui.build) === 'belt';
      const e = entAt(a, b);
      if (!g1.drawn || belt) { if (!(e && KD(e.type) !== KD(ui.build) && g1.drawn) && !(e && !belt)) { if (!tryPlace(a, b, belt ? d : 0)) { g1 = null; ui.ghost = null; return; } } }
      a += DX[d]; b += DY[d]; g1.drawn = true; if (belt) ui.dir = d;
      const q = entAt(a, b); g1.last = [a, b];
      if (q && KD(q.type) !== KD(ui.build) && !/inserter/.test(q.type)) { g1 = null; ui.ghost = null; return; }   // упёрлись в постройку
      if (!(q && q.type === ui.build) && !tryPlace(a, b, belt ? d : 0)) { g1 = null; ui.ghost = null; return; }
    }
    if (g1.drawn) ui.ghost = null;
  }
});
function up(ev) {
  if (!ptr.delete(ev.pointerId)) return;
  if (pinch) { if (ptr.size < 2) pinch = null; g1 = null; return; }
  const g = g1; g1 = null; const span = ui.span; ui.span = null; const dug = ui.mine; ui.mine = null;
  if (!g || ev.type === 'pointercancel') { ui.ghost = ui.box = ui.sp = null; return; }
  if (dug || (g.dig && ui.path && performance.now() - g.at > 220)) { bar(); return; }
  const [tx, ty] = toTile(px(ev), py(ev)).map(Math.floor);
  if (g.mode === 'pole' && g.from) { const q = ui.ghost; if (q && !q.why && span && !span.far && S.inv[ui.build] > 0) tryPlace(q.x, q.y, 0); }      // последний встаёт там, где отпустили
  else if (/place|pole/.test(g.mode) && ui.ghost) { const q = ui.ghost, e = entAt(tx, ty); if (e && e.type === ui.build && (q.why || e.type === 'station')) rotateSel(e); else if (ui.build === 'station' && !q.at) refuse(q.why); else tryPlace(q.x, q.y, q.d); }
  else if (g.mode === 'rail') {      // конец линии сам цепляется к свободному концу впереди
    if (!g.drawn) { const [a, b] = g.rail; if (farPlace('rail', a, b, 0)) refuse(FAR); else { const why = railAt(a, b) ? null : layRail(a, b, true); if (why) refuse(why); else buzz(); } }
    else railEnd(...g.rail, g.rd);
  }
  else if (g.mode === 'line' && !g.drawn) { const e = entAt(tx, ty); if (e && e.type === ui.build) rotateSel(e); else tryPlace(tx, ty, KD(ui.build) === 'belt' ? ui.dir : 0); }
  else if (g.mode === 'wire') { ui.wireTo = null; wireTap(px(ev), py(ev)); }
  else if (g.wired) { if (!g.moved) wireTap(px(ev), py(ev)); }
  else if (g.mode === 'print') { const [a, b] = ui.sp || printAt(px(ev), py(ev)); ui.sp = null; printDown(a, b); }
  else if (g.mode === 'frame') { const q = ui.box; ui.box = null; if (q) boxDone(q); }
  else if (g.mode === 'remove' && !g.moved) removeAt(px(ev), py(ev), true);
  else if (g.mode === 'paste' && !g.moved) pasteAt(px(ev), py(ev), true);
  else if (g.mode === 'pan' && !g.moved && ui.map) { tapMap(px(ev), py(ev)); return; }
  else if (g.mode === 'pan' && !g.moved && !dug) {
    const e = entAt(tx, ty), t = tile(tx, ty);
    const gh = !e && ghostAt(tx, ty); if (gh) { tapGhost(gh); bar(); return; }
    if (distTile(tx, ty) < REACH && S.ground.has(K(tx, ty)) && !bagRoom(S.ground.get(K(tx, ty)))) return refuse(FULLBAG);
    if (distTile(tx, ty) < REACH && pickUp(tx, ty)) { play('got'); buzz(); bar(); return; }
    if (S.mode === 3 && ui.tip?.walk && !e && !S.drive && (() => { const p = findPath(beside(ui.tip.at)); if (p) { closeSheet(); ui.path = p; ui.then = null; } return p; })()) return;      // обучение: идём прямо к цели
    if (inWreck(tx, ty)) { openSheet('story'); return; }
    const wh = carAt(...toTile(px(ev), py(ev))); if (wh) { openCar(wh); bar(); return; }
    if (S.drive && S.mode === 3 && !(e && !farEnt(e))) { closeSheet(); ui.goal = [...toTile(px(ev), py(ev)), 20]; return; }
    const hit = trainAt(...toTile(px(ev), py(ev))); if (hit) { openTrain(hit.t); bar(); return; }
    if (e) { if (!farEnt(e)) openEnt(e); else if (S.mode === 3) goTo((p, q) => Math.hypot(Math.max(e.x - p, 0, p - e.x - e.w), Math.max(e.y - q, 0, q - e.y - e.h)) < 2, () => { if (!e.dead) openEnt(e); }); else toast(FAR); }
    else if (S.mode === 3) { closeSheet(); goTo((p, q) => Math.hypot(tx + .5 - p, ty + .5 - q) < (t.water || t.tree ? 1.6 : .4)); }
    else { closeSheet(); const w = wellNear(tx, ty, 1); if (w) toast(`Нефтяная скважина, дебит ${Math.round(wellYield(w))}%. Нужна вышка`); else if (t.tree === CLIFF) toast(S.inv.cliff_bomb > 0 ? 'Обрыв: удерживайте палец, чтобы взорвать' : NOCLIFF); else if (t.tree) toast(isRock(t.tree) ? 'Камень: удерживайте палец, чтобы разбить' : 'Дерево: удерживайте палец, чтобы срубить'); else if (fishAt(tx, ty, t)) toast('Рыба: удерживайте палец, чтобы поймать'); else if (t.ore) toast(`${ITEMS[ORES[t.ore]].n}: осталось ${t.amt}. ${t.ore === URAN ? 'Нужен электрический бур и серная кислота' : 'Удерживайте палец, чтобы копать'}`); }
  }
  if (ev.pointerType !== 'mouse') ui.ghost = null;
  bar();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('touchend', e => e.preventDefault(), {passive: false});      // иначе то же касание нажмёт кнопку в окне, которое только что открылось под пальцем
cv.addEventListener('wheel', e => { e.preventDefault(); if (playing) zoomAt(px(e), py(e), S.cam.z * Math.exp(-e.deltaY * .0015)); }, {passive: false});
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault(); }, {passive: false});
const keys = new Set(); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
addEventListener('keydown', e => { if (!playing || e.target.tagName === 'TEXTAREA' || e.target.id === 'seed' || e.target.id === 'dcode') return; if (e.target.id === 'stname') { if (e.key === 'Enter' && ui.sel) { nameStation(ui.sel, e.target.value); drawSheet(true); } return; } if (e.target.id === 'say') { if (e.key === 'Enter') { logicClick('y', ui.sel); drawSheet(true); } return; } if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undoLast(); return; } keys.add(e.code); if (e.key === 'Alt') { e.preventDefault(); if (!e.repeat) flipInfo(true); } if (e.code === 'KeyR') turn(); if (e.code === 'Escape' || e.code === 'KeyQ') { if (ui.map && !ui.sheet && !ui.print && !ui.frame) closeMap(); setBuild(null); closeSheet(); } if (e.code === 'KeyE') openSheet('craft'); if (e.code === 'KeyM') { if (ui.map) closeMap(); else openMap(); } if (e.code === 'KeyB') openSheet('plans'); if (e.code === 'KeyP') openSheet('stat'); if (e.code === 'Space') e.preventDefault(); });
function scrapWreck() { if (!bagFits(SCRAP)) return refuse(FULLBAG); breakWreck(); play('remove'); toast('Обломки разобраны, материалы в инвентаре'); }
// Выкопать, срубить, поймать или взорвать то, что в клетке
function digUp(x, y) {
  const t = tile(x, y); if (inWreck(x, y)) scrapWreck(); else if (fishAt(x, y, t)) catchFish(x, y);
  else if (t.tree === CLIFF) { if (!(S.inv.cliff_bomb > 0)) return; S.inv.cliff_bomb--; events.shot(S.me.x, S.me.y - .4, x + .5, y + .5, 'nade'); blowCliff(x, y); }
  else if (t.tree) { const l = chop(x, y); for (const i in l) made(i, l[i]); } else if (handOre(t) && !entAt(x, y)) { const i = mineTile(x, y); give(i, 1); made(i, 1); }
}
function digging(dt) {
  if (S.drive) { ui.mine = null; if (g1 && g1.dig) { g1.dig = null; g1.moved = true; } return; }      // из машины не копают
  let x, y;
  if (ui.act) {           // кнопка действия
    if (!ui.mine) { const n = nearest(true); if (!n) return; ui.mine = {x: n.x, y: n.y, q: 0}; }
    ({x, y} = ui.mine);
  } else {
    if (!g1 || !g1.dig || (g1.moved && !ui.mine)) return;
    if (performance.now() - g1.at < 220) return;
    [x, y] = g1.dig;
  }
  if (distTile(x, y) > DIG) {
    ui.mine = null; if (ui.act || (ui.path && ui.path.length)) return;
    if (S.mode === 3) goTo((p, q) => Math.hypot(x + .5 - p, y + .5 - q) < DIG - .6); else { toast(FAR); g1.dig = null; g1.moved = true; }
    return;
  }
  if (!ui.mine) ui.mine = {x, y, q: 0};
  const t = tile(x, y); const scrap = inWreck(x, y); const fish = fishAt(x, y, t); if (!handOre(t) && !t.tree && !scrap && !fish) { ui.mine = null; if (g1) g1.dig = null; return; }
  const crag = !scrap && t.tree === CLIFF; if (crag && !(S.inv.cliff_bomb > 0)) { complain(NOCLIFF); ui.mine = null; if (g1) { g1.dig = null; g1.moved = true; } ui.act = false; return; }
  if (!scrap && !crag && !(bagRoom(fish ? 'fish' : t.tree ? isRock(t.tree) ? 'stone' : 'wood' : ORES[t.ore]) > 0)) { complain(FULLBAG); ui.mine = null; if (g1) { g1.dig = null; g1.moved = true; } ui.act = false; return; }
  if ((ui.mine.s = (ui.mine.s || 0) - dt) <= 0) { ui.mine.s = .3; play(isTree(t.tree) && !scrap ? 'chop' : 'pick', x, y); }
  if ((ui.mine.q += dt * (S.tech.axe ? 2 : 1) / (scrap ? 3 : crag ? .8 : t.tree ? isRock(t.tree) ? 1.6 : .5 : .65)) >= 1) { ui.mine.q = 0; hand = !ui.act && ptr.size ? [...ptr.values()][0] : [(x + .5 - S.cam.x) * S.cam.z + W / 2, (y - S.cam.y) * S.cam.z + H / 2 + 20]; digUp(x, y); if (crag) { ui.mine = null; if (g1) { g1.dig = null; g1.moved = true; } } hand = null; play('got'); buzz(); }
}

// ---------- персонаж: джойстик, кнопка действия, камера ----------
const joy = {id: null, x: 0, y: 0};
function joyMove(e) {
  const r = $('joy').getBoundingClientRect(), k = r.width * .36; const o = {clientX: r.left + r.width / 2, clientY: r.top + r.height / 2}; let x = (px(e) - px(o)) / k, y = (py(e) - py(o)) / k; const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; $('knob').style.transform = `translate(${x * k}px,${y * k}px)`;
}
$('joy').addEventListener('pointerdown', e => { joy.id = e.pointerId; $('joy').setPointerCapture(e.pointerId); joyMove(e); });
$('joy').addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joy').addEventListener(t, e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; } });
// Что рядом с персонажем, ближе всего к направлению взгляда
function nearest(onlyDig) {
  const m = S.me, ax = m.x + m.fx * .9, ay = m.y + m.fy * .9; let best = null, bs = 1e9;
  for (let y = Math.floor(m.y) - 2; y <= m.y + 2; y++) for (let x = Math.floor(m.x) - 2; x <= m.x + 2; x++) {
    const e = entAt(x, y), t = tile(x, y); if (e ? onlyDig || isLane(e) || /pipe/.test(e.type) : !handOre(t) && !(t.tree && (t.tree !== CLIFF || S.inv.cliff_bomb > 0)) && !inWreck(x, y) && !fishAt(x, y, t)) continue;
    const s = Math.hypot(x + .5 - ax, y + .5 - ay) - (e ? .5 : t.tree ? .3 : 0); if (s < bs) { bs = s; best = e ? {e} : {x, y}; }
  }
  return best;
}
$('act').addEventListener('pointerdown', e => { $('act').setPointerCapture(e.pointerId); const n = nearest(); if (n && n.e) openEnt(n.e); else if (n) ui.act = true; else toast('Рядом ничего нет: подойдите к руде, дереву или постройке'); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('act').addEventListener(t, () => { if (ui.act) { ui.act = false; ui.mine = null; } });
function moveMe(dt) {
  if (leaving()) { const e = flight, k = 1 - Math.exp(-3 * dt); S.cam.x += (e.x + 4.5 - S.cam.x) * k; S.cam.y += (e.y + 2 - Math.min(14, flightY(e.launch)) - S.cam.y) * k; S.me.go = false; return; }
  const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0, m = S.me;
  let vx = joy.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), vy = joy.y + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
  if (S.drive) {
    ui.path = ui.near = null; if (vx || vy) ui.goal = null;
    if (ui.goal) { const dx = ui.goal[0] - m.x, dy = ui.goal[1] - m.y, d = Math.hypot(dx, dy); if (d < 1.6 || (ui.goal[2] -= dt) < 0) ui.goal = null; else { const q = Math.min(1, .3 + d / 12); vx = dx / d * q; vy = dy / d * q; } }
    const why = drive(dt, vx, vy); if (why) complain(why); const c = driven(); camToMe();
    if (ui.sheet === 'car' && c && Math.abs(c.v) > 3) closeSheet(); return;
  }
  if (S.ride) {
    const t = rideTrain(); if ((vx || vy) && (!t || t.v < 1)) getOff(); else { if ((vx || vy) && t.v >= 1) complain('Выйти можно, когда поезд остановится'); carryMe(); camToMe(); ui.path = null; ui.near = null; return; }
  }
  if (vx || vy) { ui.path = null; ui.then = null; }
  else if (ui.path) {
    const p = ui.path[0];
    if (!p) { ui.path = null; const f = ui.then; ui.then = null; f?.(); }
    else { const dx = p[0] - m.x, dy = p[1] - m.y, d = Math.hypot(dx, dy); if (d < .15) ui.path.shift(); else { const v = Math.min(1, d / (WALK * dt)); vx = dx / d * v; vy = dy / d * v; } if (d === ui.lastD) { if (++ui.jam > 20) { ui.path = null; ui.then = null; } } else ui.jam = 0; ui.lastD = d; }
  }
  walk(dt, vx, vy); footsteps(); if (g1 && g1.mode === 'pole' && g1.from && m.go) dragPoles(g1.lx, g1.ly);
  camToMe();
  if (ui.mine && !m.go) { const dx = ui.mine.x + .5 - m.x, dy = ui.mine.y + .5 - m.y, l = Math.hypot(dx, dy) || 1; m.fx = dx / l; m.fy = dy / l; }
  if (ui.sel && distRect(ui.sel.x, ui.sel.y, ui.sel.w, ui.sel.h) > REACH + 2) closeSheet();
  ui.near = S.mode === 2 ? ui.act && ui.mine ? {x: ui.mine.x, y: ui.mine.y} : nearest() : null;
}
const MODES = [null, ['Джойстик и касания', 'Ходите джойстиком, постройки открывайте касанием, руду удерживайте пальцем.'], ['Джойстик и кнопка действия', 'Справа большая кнопка: копает и открывает то, что рядом. Касания тоже работают.'], ['Касание ведёт персонажа', 'Без джойстика: нажмите на место, и персонаж дойдёт сам. Нажмите на постройку, и он подойдёт и откроет её.']];

// ---------- бой ----------
let lastWhy = 0;
const complain = w => { if (w && performance.now() - lastWhy > 2500) { lastWhy = performance.now(); toast(w); } };
$('fire').addEventListener('pointerdown', e => { $('fire').setPointerCapture(e.pointerId); ui.fire = true; });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('fire').addEventListener(t, () => { ui.fire = false; });
$('ride').onclick = () => rideTap();
function rideTap() { const c = driven(); if (c) getOut(); else { const n = nearCar(4); if (n) hopOn(n); } bar(); }
// Короткое нажатие бросает капсулу, долгое меняет её
let capHold = 0, capLong = false;
$('nade').addEventListener('pointerdown', () => { capLong = false; clearTimeout(capHold); capHold = setTimeout(() => { if (caps().length < 2) return; capLong = true; buzz(); swapCap(); }, 420); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('nade').addEventListener(t, () => clearTimeout(capHold));
function swapCap() { toast('Капсула: ' + ITEMS[nextCap()].n.toLowerCase()); }
$('nade').onclick = () => { if (!capLong) complain(throwCap()); capLong = false; };
const tankGun = c => cannonOn(c) ? 'Пушка' : fireOn(c) ? 'Огнемёт' : 'Пулемёт';
const carLoad = c => { const s = cannonOn(c) ? ['shell', CANNON] : fireOn(c) ? ['tank', FLAMES] : ['mag', AMMO], q = c[s[0]]; return q && q.n ? q.i : carStock(c, s[1]); };
$('swap').onclick = () => swapGun();
function swapGun() { const c = driven(); if (c) { const was = tankGun(c); for (let k = 0; k < 3; k++) { nextTankGun(c); if (tankGun(c) !== was) break; } toast(tankGun(c) === was ? 'Для другого оружия нет снарядов' : 'Оружие танка: ' + tankGun(c).toLowerCase()); return; } const g = nextGun(); toast('В руках: ' + ITEMS[g].n.toLowerCase()); }
$('alarm').onclick = () => { if (ui.alarm) openMap(ui.alarm.x, ui.alarm.y); };
$('mapb').onclick = $('mini').onclick = () => openMap();
// Мини-карту можно убрать в настройках, выбор хранится на устройстве
ui.mini = true; try { ui.mini = localStorage.getItem('fabrio-mini') !== '0'; } catch {}
function setMini(on) { ui.mini = on; try { localStorage.setItem('fabrio-mini', on ? '1' : '0'); } catch {} showMini(performance.now()); }
function showMini(now) { const on = ui.mini && !ui.map; $('mini').hidden = !on; document.documentElement.classList.toggle('mini', ui.mini); if (on) drawMini($('minicv'), W / S.cam.z, H / S.cam.z, ui.alarm, now); }
events.hurt = e => { play('hit', e.x, e.y); if (playing && !ui.alarm) play('alarm'); ui.alarm = {x: e.x, y: e.y, t: performance.now()}; };
events.lost = e => { if (ui.sel === e) closeSheet(); if (playing) toast('Жуки уничтожили: ' + ITEMS[e.type].n.toLowerCase()); };
events.feat = l => { play('tech'); toast(l.length > 1 ? `Получено достижений: ${l.length}. Список в меню` : 'Достижение: ' + l[0][2]); };
events.died = by => { closeMap(); play('dead'); ui.path = null; ui.mine = null; closeSheet(); setBuild(null); camToMe(); toast(S.creative ? (by === 'train' ? 'Вас сбил поезд' : 'Вас съели') + '. Вы очнулись в центре карты' : (by === 'train' ? 'Вас сбил поезд. Вы' : 'Вы погибли и') + ' очнулись на месте крушения. Вещи остались на месте гибели, оно отмечено крестом на карте'); };
events.wreck = c => { if (ui.sheet === 'car') closeSheet(); if (playing) toast((c.k === 'car' ? 'Машина разбита' : c.k === 'spidertron' ? 'Паукотрон уничтожен' : 'Танк уничтожен') + (Object.keys(c.inv).length ? '. Груз остался на месте, оно отмечено крестом на карте' : '')); };
events.orbit = () => { if (playing) { play('win'); toast('Спутник на орбите: в шахте 1000 космических колб'); } };
events.win = () => { if (playing) { closeMap(); play('win'); save(); camToMe(); openSheet('win'); } };
events.found = () => { if (playing) toast('Вы вернули свои вещи'); };
function combat(dt, now) {
  if (ui.fire || keys.has('Space')) complain(shoot(dt)); else if (!mates) S.gcd = Math.max(0, S.gcd - dt);
  const g = S.drive ? null : gun(), i = g && ammoFor(g), near = S.war && !!nearestFoe(S.me.x, S.me.y, S.drive ? carRange(driven()) + 2 : i === 'nuke' ? 54 : Math.max(24, g ? GUNS[g].range + 2 : 0)), car = driven(), sh = !near && !ui.fire && !car, cap = car ? null : capNow();      // за рулём кнопка видна всегда
  if ($('fire').hidden !== sh) $('fire').hidden = sh;
  $('nade').hidden = sh || !cap; if (cap && !sh) setHTML($('nade'), `${img(cap)}<b>${num(S.inv[cap])}</b>`);
  const tk = car && car.k === 'tank_car', shot = car && (car.k === 'spidertron' ? spiderAmmo(car) : carLoad(car)); $('fire').classList.toggle('off', !!car && !shot);
  $('swap').hidden = tk ? false : sh || !g || guns().length < 2; if (tk) setHTML($('swap'), `<span>${tankGun(car)}</span>` + (shot ? img(shot) : '')); else if (g && !sh) setHTML($('swap'), img(g) + (i ? img(i) : '')); if (ui.alarm && now - ui.alarm.t > 6000) ui.alarm = null; $('alarm').hidden = !ui.alarm; $('toast').classList.toggle('low', !!ui.alarm);
}
// ---------- нижняя панель ----------
const ORDER = ['inf_chest', 'pipe_inf', 'power_inf', 'turret', 'laser', 'flame_turret', 'arty', 'landmine', 'wall', 'gate', 'belt', 'fast_belt', 'express_belt', 'under', 'fast_under', 'express_under', 'splitter', 'fast_splitter', 'express_splitter', 'burner_inserter', 'inserter', 'long_inserter', 'fast_inserter', 'bulk_inserter', 'burner_drill', 'drill', 'pumpjack', 'furnace', 'steel_furnace', 'electric_furnace', 'assembler', 'assembler2', 'assembler3', 'refinery', 'chem', 'tank', 'centrifuge', 'beacon', 'silo', 'lab', 'chest', 'iron_chest', 'steel_chest', 'pole', 'medium_pole', 'big_pole', 'substation', 'pump', 'pipe', 'pipe_under', 'mover', 'boiler', 'engine', 'reactor', 'heat_pipe', 'exchanger', 'turbine', 'solar', 'accumulator', 'lamp', 'radar', 'roboport', 'provider', 'storage', 'requester', 'active', 'buffer', 'rail', 'station', 'signal', 'chain_signal', 'loco', 'wagon', 'tanker', 'arty_wagon', 'car', 'tank_car', 'spidertron', 'landfill', 'brick', 'concrete', 'hazard', 'refined', 'rhazard', 'red_wire', 'green_wire', 'const_comb', 'arith', 'decider', 'power_switch', 'speaker'];
function bar() {
  if (ui.build && !g1 && !(S.inv[ui.build] > 0)) { ui.build = ui.ghost = ui.brec = null; }      // закончилось: убрать из рук
  if (ui.wire && !(S.inv[ui.wire] > 0)) ui.wire = ui.from = null;
  const own = [...S.pins, ...ORDER.filter(i => !S.pins.includes(i) && (S.inv[i] > 0 || i === ui.build))];
  setHTML($('slots'), own.map(i => `<button data-b="${i}" class="slot${ui.build === i || ui.wire === i ? ' on' : ''}${S.pins.includes(i) ? ' pin' : ''}${S.inv[i] > 0 ? '' : ' none'}" aria-label="${ITEMS[i].n}">${img(i)}<b>${num(S.inv[i] || 0)}</b></button>`).join('') + '<div class="slot empty"></div>'.repeat(Math.max(0, 12 - own.length)));
  $('tools').hidden = !ui.build && !ui.wire && !ui.remove && !ui.paste && !ui.print && !ui.frame; $('keep').hidden = !ui.print || S.prints.includes(ui.print); $('undo').disabled = !undoSteps().length; $('turn').hidden = !ui.print && (!ui.build || !BUILD[ui.build].dir);
  $('remove').classList.toggle('on', ui.remove);
  $('hint').textContent = ui.wire ? wireHint() : ui.frame ? (ui.frame === 'raze' ? razeName(ui.razer) : ui.frame === 'up' ? 'Улучшение' : 'Копирование') + ': обведите участок пальцем' : ui.print ? 'Чертёж: нажмите, где поставить' : ui.remove ? 'Снос: нажмите или проведите по постройкам' : ui.paste ? `${nameOf(ui.paste)}: нажмите на машины или проведите по ним` : ui.build ? ITEMS[ui.build].n + (ui.build === 'loco' ? ': нажмите на рельсы, нос по стрелке' : ui.build === 'station' ? ': нажмите у рельсов, поезд приедет по стрелке' : isCar(ui.build) ? ': нажмите на рельсы' : KD(ui.build) === 'pole' ? ': нажмите или ведите пальцем' : BUILD[ui.build].line || ui.build === 'rail' ? ': ведите пальцем' : ': нажмите, где поставить') : '';
  $('joy').hidden = S.mode === 3; $('act').hidden = S.mode !== 2 || !!ui.build || !!ui.wire || ui.remove || !!ui.paste || !!ui.print || !!ui.frame;
  setHTML($('act'), !ui.near ? 'Действие' : ui.near.e ? 'Открыть' : inWreck(ui.near.x, ui.near.y) ? 'Разобрать' : tile(ui.near.x, ui.near.y).tree === CLIFF ? 'Взорвать' : tile(ui.near.x, ui.near.y).tree ? isRock(tile(ui.near.x, ui.near.y).tree) ? 'Разбить' : 'Рубить' : fishAt(ui.near.x, ui.near.y) ? 'Ловить' : 'Копать'); $('act').classList.toggle('off', !ui.near);
  $('turnarrow').style.transform = `rotate(${ui.dir * 90}deg)`;
}
function setBuild(b, rec) { if (WIRE[b]) return setWire(b); ui.wire = ui.from = ui.wireTo = null; ui.build = b; ui.brec = rec || null; ui.paste = null; ui.remove = false; ui.ghost = ui.frame = ui.print = ui.box = ui.sp = null; if (b) closeSheet(); bar(); }
function turn() { if (ui.print) { ui.print = spin(ui.print); ui.sp = null; bar(); } else if (ui.build) { ui.dir = (ui.dir + 1) % 4; if (ui.build === 'station') ui.ghost = null; if (ui.ghost) ui.ghost = {...ui.ghost, d: ui.dir, why: cantPlace(ui.build, ui.ghost.x, ui.ghost.y, ui.dir) || (S.mode !== 3 && farPlace(ui.build, ui.ghost.x, ui.ghost.y, ui.dir) ? FAR : null)}; bar(); } else if (ui.sel) rotateSel(ui.sel); }
function rotateSel(e) { newStep(); const why = doRotate(e); if (why) refuse(why); else buzz(); }
// Долгое нажатие закрепляет предмет на панели или открепляет. Сдвиг пальца значит прокрутку, а не удержание
let pinHold = 0, pinLong = false, pinAt = null;
function doPin(i) { const had = S.pins.includes(i), why = pin(i); if (why) return refuse(why); buzz(); toast(ITEMS[i].n + (had ? ': откреплено' : ': закреплено на панели')); bar(); }
$('slots').addEventListener('pointerdown', e => { const b = e.target.closest('[data-b]'); pinLong = false; clearTimeout(pinHold); if (!b) return; pinAt = [e.clientX, e.clientY]; const i = b.dataset.b; pinHold = setTimeout(() => { pinLong = true; doPin(i); }, 500); });
$('slots').addEventListener('pointermove', e => { if (pinAt && Math.hypot(e.clientX - pinAt[0], e.clientY - pinAt[1]) > 8) clearTimeout(pinHold); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('slots').addEventListener(t, () => clearTimeout(pinHold));
$('slots').addEventListener('contextmenu', e => e.preventDefault());
$('slots').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (pinLong) { pinLong = false; return; } if (b && !(S.inv[b.dataset.b] > 0)) return refuse(ITEMS[b.dataset.b].n + ': закончилось'); if (b) setBuild(ui.build === b.dataset.b || ui.wire === b.dataset.b ? null : b.dataset.b); });
$('turn').onclick = turn; $('stop').onclick = () => setBuild(null);
$('remove').onclick = () => { const r = !ui.remove; setBuild(null); closeSheet(); ui.remove = r; bar(); };
$('craft').onclick = () => ui.sheet === 'craft' ? closeSheet() : openSheet('craft');
$('sci').onclick = $('study').onclick = () => ui.sheet === 'sci' ? closeSheet() : openSheet('sci');
$('bag').onclick = () => ui.sheet === 'bag' ? closeSheet() : openSheet('bag');
$('menu').onclick = () => ui.sheet === 'menu' ? closeSheet() : openSheet('menu');
$('undo').onclick = undoLast;
$('flip').onclick = flipScreen;
// Подписи на постройках: кнопка на экране или клавиша Alt
try { ui.info = localStorage.getItem('fabrio-info') === '1'; } catch {}
function flipInfo(say) { if (say) { ui.info = !ui.info; try { localStorage.setItem('fabrio-info', ui.info ? '1' : '0'); } catch {} toast(ui.info ? 'Показываю, что внутри построек' : 'Подписи скрыты'); } $('info').classList.toggle('on', !!ui.info); $('info').setAttribute('aria-pressed', !!ui.info); }
flipInfo(); $('info').onclick = () => flipInfo(true);
$('close').onclick = () => closeSheet();

// ---------- панели ----------
let held = false;
$('sheet').addEventListener('pointerdown', () => { held = true; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { held = false; }, 60));
function openSheet(k, e) { if (k === 'map') return openMap(); ui.sheet = k; ui.page = ''; ui.aim = false; ui.sel = e || null; ui.picking = false; ui.remove = false; ui.paste = ui.frame = ui.print = ui.wire = ui.from = null; if (k !== 'ent') ui.build = null; $('body').scrollTop = 0; $('sheet').hidden = false; bar(); drawSheet(true); $('body').scrollTop = 0; }
function openTrain(t) { ui.wait = ui.pickc = null; const p = carPos(t, headLoco(t)); if (S.ride !== t.id && !t.cars.some((c, k) => { const q = carPos(t, k); return Math.hypot(q.x - S.me.x, q.y - S.me.y) < REACH; })) return refuse(FAR); ui.train = t.id; openSheet('train'); }
function openCar(c) { if (Math.hypot(c.x - S.me.x, c.y - S.me.y) > REACH) return refuse(FAR); ui.car = c.id; openSheet('car'); }
function closeSheet() { ui.sheet = null; ui.sel = null; $('sheet').hidden = true; }
function openEnt(e) { openSheet('ent', e); }
const bagList = f => Object.keys(ITEMS).filter(i => S.inv[i] > 0 && (!f || f(i)));
const slot = (s, label) => `<div class="cell"><span>${label}</span><div class="box">${s && s.n ? img(s.i) + `<b>${num(s.n)}</b>` : ''}</div></div>`;
// Ячейка постройки: нажатие забирает столько, сколько выбрано в ряду «Сколько»
const cell = (g, s, label) => s && s.n ? `<button class="cell" data-t="${s.i}" data-g="${g}" aria-label="Забрать: ${ITEMS[s.i].n}"><span>${label}</span><div class="box">${img(s.i)}<b>${num(s.n)}</b></div></button>` : slot(null, label);
const AMT = [['1', '1'], ['10', '10'], ['half', 'Половина'], ['all', 'Всё']];
try { const v = localStorage.getItem('fabrio-amount'); ui.amt = AMT.some(a => a[0] === v) ? v : 'all'; } catch { ui.amt = 'all'; }
const amount = n => ui.amt === 'all' ? n : ui.amt === 'half' ? Math.ceil(n / 2) : Math.min(n, +ui.amt);
const amtHTML = () => `<div class="amt"><span>Сколько</span>${AMT.map(([k, t]) => `<button data-am="${k}" class="${ui.amt === k ? 'on' : ''}" aria-pressed="${ui.amt === k}">${t}</button>`).join('')}</div>`;
function setAmt(k) { ui.amt = k; try { localStorage.setItem('fabrio-amount', k); } catch {} }
function takeOut(e, g, i) {
  const o = e[g]; if (!o) return; const one = /^(fuel|in|out|out2|cell|ammo)$/.test(g), have = one ? o.i === i ? o.n : 0 : o[i] || 0, n = Math.min(amount(have), bagRoom(i)); if (!n) return have ? refuse(FULLBAG) : undefined;
  if (one) { if (!(o.n -= n)) e[g] = null; } else if (!(o[i] -= n)) delete o[i]; give(i, n);
}
// Стороны разделителя словами, как они видны на экране
function sieveHTML(e) { const l = e.only || [], g = handful(e); return `${g > 1 ? `<p>Берёт за раз: ${g}</p>` : ''}<h3>Фильтр</h3><div class="chips">${l.map(i => `<button data-oi="${i}" aria-label="Убрать: ${ITEMS[i].n}">${img(i)}</button>`).join('')}${l.length < 5 ? '<button data-page="only" aria-label="Добавить предмет"><b>+</b></button>' : ''}</div>${l.length ? `<div class="amt even"><span>Брать</span><button data-ob="" class="${e.not ? '' : 'on'}">Только это</button><button data-ob="1" class="${e.not ? 'on' : ''}">Всё, кроме этого</button></div>` : '<p class="dim2">Фильтра нет: манипулятор берёт всё подряд.</p>'}`; }
const storeHTML = e => `<h3>Только этот предмет</h3><div class="chips"><button data-page="filter" aria-label="Выбрать предмет">${e.flt ? img(e.flt) : '<b>+</b>'}</button>${e.flt ? '<button data-fl="" aria-label="Убрать фильтр">✕</button>' : ''}</div><p class="dim2">${e.flt ? `Роботы несут сюда только «${ITEMS[e.flt].n}», и сюда в первую очередь.` : 'Фильтра нет: роботы складывают сюда что угодно.'}</p>`;
const sourceHTML = e => `<h3>${e.type === 'pipe_inf' ? 'Какой жидкостью наполнять' : 'Что отдавать'}</h3><div class="chips"><button data-page="filter" aria-label="Выбрать">${e.flt ? img(e.flt) : '<b>+</b>'}</button>${e.flt ? '<button data-fl="" aria-label="Убрать выбор">✕</button>' : ''}</div>`;
function splitHTML(e) {
  const w = [['Слева', 'Справа'], ['Сверху', 'Снизу'], ['Справа', 'Слева'], ['Снизу', 'Сверху']][e.d], l = [[w[0], 0], ['Поровну', ''], [w[1], 1]]; if (e.d > 1) l.reverse();
  const row = (n, k) => `<div class="amt even"><span>${n}</span>${l.map(([t, v]) => `<button data-po="${k}" data-v2="${v}" class="${(e[k] ?? '') === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  return `<h3>Что пропускать первым</h3>${row('Выход', 'po')}${row('Вход', 'pi')}<h3>Фильтр</h3><div class="chips"><button data-page="filter" aria-label="Выбрать предмет">${e.flt ? img(e.flt) : '<b>+</b>'}</button>${e.flt ? '<button data-fl="" aria-label="Убрать фильтр">✕</button>' : ''}</div><p class="dim2">${e.flt ? `${ITEMS[e.flt].n} идёт только на выход «${w[e.po || 0].toLowerCase()}», остальное на другой.` : 'Выбранный предмет пойдёт только на один выход, остальное на другой.'}</p>`;
}
const fits = (e, i) => MODS[i] && !(e.type === 'beacon' && MODS[i].prod);
const kw = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' МВт' : Math.round(v) + ' кВт';
const SIDES = ['снизу вверх', 'слева направо', 'сверху вниз', 'справа налево'];
function status(e) {
  const lg = logicStatus(e); if (lg) return lg;
  const el = BUILD[e.type].electric;
  if (e.type === 'boiler') return !hasWater(e.wn) ? ['bad', 'Нет воды: подведите трубу от насоса к боковому входу'] : e.sn?.water ? ['bad', 'Вода попала в паровую трубу: разделите трубы'] : e.on ? ['ok', 'Греет воду'] : !e.fuel && e.burn < 60 ? ['bad', 'Нет топлива'] : ['ok', 'Пара достаточно'];
  if (e.type === 'engine') return e.sn?.water ? ['bad', 'В двигатель идёт вода, а нужен пар из бойлера'] : !(e.sn?.pool > 1) ? ['bad', 'Нет пара: соедините с выходом бойлера'] : !e.net ? ['bad', 'Поставьте рядом столб, чтобы забрать ток'] : ['ok', `Выдаёт ${kw(e.load * 900)} из 900 кВт`];
  if (e.type === 'turbine') return e.sn?.water ? ['bad', 'В турбину идёт вода, а нужен пар из теплообменника'] : !(e.sn?.pool > 1) ? ['bad', 'Нет пара: соедините с выходом теплообменника'] : !e.net ? ['bad', 'Поставьте рядом столб, чтобы забрать ток'] : ['ok', `Выдаёт ${kw(e.load * topPower(e))} из ${kw(topPower(e))}${e.sn.hot ? '' : '. Пар из бойлера слабый'}`];
  if (e.type === 'exchanger') return {water: ['bad', 'Нет воды: подведите трубу от насоса к боковому входу'], wet: ['bad', 'Вода попала в паровую трубу: разделите трубы'], cold: ['', `Греется: ${Math.round(e.hn?.T || COLD)} из 500 градусов. Сзади нужен реактор или тепловая труба`], full: ['ok', `Пара достаточно, ${Math.round(e.hn?.T || COLD)} градусов`]}[e.stat] || ['ok', `Делает пар, ${Math.round(e.hn?.T || COLD)} градусов`];
  if (e.type === 'heat_pipe') return ['', `Температура ${Math.round(e.hn?.T || COLD)} градусов`];
  if (e.type === 'reactor') { const T = `${Math.round(e.hn?.T || COLD)} градусов`; return e.on ? ['ok', `Даёт ${kw(reactorPower(e))} тепла, ${T}. Стержня хватит на ${Math.ceil(e.burn)} с`] : e.stat === 'full' ? ['bad', 'Заберите отработанные стержни'] : ['bad', `Нет стержней: положите урановый стержень. Сейчас ${T}`]; }
  if (e.type === 'radar' && e.on) return ['ok', e.done ? 'Вся округа открыта' : `Открывает следующий участок: ${Math.round((e.prog || 0) * 100)}%`];
  if (e.type === 'beacon' && e.on) { const n = S.ents.filter(q => beaconHits(e.x, e.y, q)).length; return e.mods ? n ? ['ok', `Действует на машины: ${n}`] : ['bad', 'В трёх клетках вокруг нет машин с модулями'] : ['bad', 'Вставьте модули скорости или экономии']; }
  if (e.stat === 'tech') return ['bad', 'Сначала изучите добычу урана']; if (e.stat === 'acid') return ['bad', 'Для урана нужна серная кислота: подведите трубу сбоку или сзади'];
  if (e.type === 'pump') return e.mask ? ['ok', 'Качает воду'] : ['bad', 'Подключите трубу к выходу насоса'];
  if (e.type === 'mover') return e.stat === 'power' ? ['bad', 'Нет тока: поставьте рядом столб'] : e.stat === 'input' ? ['', 'Ждёт жидкость на входе. У рельсов сливает стоящую цистерну'] : e.stat === 'full' ? ['', 'Ждёт места на выходе'] : ['ok', 'Качает: ' + FLUIDS[moverEnd(e, 0)?.liq || 'water'].n.toLowerCase()];
  if (/signal/.test(e.type)) return !e.r ? ['bad', 'Рядом нет рельсов'] : e.lit === 2 ? ['bad', 'Красный: участок впереди занят'] : ['ok', 'Зелёный: участок впереди свободен'];
  if (e.type === 'wall') return ['', 'Задерживает жуков'];
  if (e.type === 'roboport' && e.on) return botCount(e.bn || {ports: [e]}, 'build_bot') + botCount(e.bn || {ports: [e]}, 'logi_bot') + S.bots.length ? e.net.sat < .99 ? ['bad', `Мало энергии: заряжает на ${Math.round(e.net.sat * 100)}%`] : ['ok', 'Работает'] : ['bad', 'Положите роботов'];
  if (LOGCHEST.test(e.type) && !e.bn) return ['bad', 'Не в зоне дронстанции: роботы сюда не летают'];
  if (e.type === 'laser' && e.on) return e.net.sat < .99 ? ['bad', `Мало энергии: ${Math.round(e.net.sat * 100)}%`] : ['ok', e.tg && !e.tg.dead ? 'Стреляет' : 'На страже'];
  if (e.type === 'flame_turret') return e.stat ? ['bad', 'Нет нефти: подведите трубу с сырой, лёгкой или тяжёлой нефтью'] : ['ok', e.on ? 'Жжёт' : 'На страже'];
  if (e.type === 'arty') return e.stat ? ['bad', 'Нет снарядов'] : ['ok', e.busy ? 'Стреляет' : 'Ждёт цель: разведанное гнездо или точку с пульта'];
  if (e.type === 'landmine') return (e.arm || 0) < 60 ? ['', 'Взводится'] : ['ok', 'Взведена'];
  if (e.type === 'turret') return e.stat ? ['bad', 'Нет патронов: положите магазин'] : ['ok', e.tg ? 'Стреляет' : 'На страже'];
  if (e.type === 'station') return e.rail ? !canArrive(e) ? ['bad', `Станция ${e.no}. Поезд должен приехать ${SIDES[e.d]}, но рельсов оттуда нет. Продолжите путь или поставьте станцию по другую сторону рельсов`] : ['ok', `${e.name ? `«${safe(e.name)}», №${e.no}` : 'Станция ' + e.no}. ${isFull(e) ? 'Мест больше нет. ' : ''}${e.any ? 'Старая станция: принимает поезда с обеих сторон. «Повернуть» сделает её односторонней' : `Поезд приезжает по стрелке, ${SIDES[e.d]}`}. Поездов в расписании: ${S.trains.filter(t => t.plan.some(p => p.no === e.no)).length}`] : ['bad', 'Рядом нет рельсов: поставьте вплотную к пути'];
  if (e.type === 'rail') { const n = ways(links(e)).length; return ['', n > 2 ? 'Развилка' : n === 2 ? 'Участок пути' : 'Конец пути']; }
  if (e.type === 'solar') return !e.net ? ['bad', 'Поставьте рядом столб, чтобы забрать ток'] : [sunlight() > 0 ? 'ok' : '', `Сейчас ${dayPart()}: даёт до ${kw(60 * sunlight())} из 60`];
  if (e.type === 'accumulator') return !e.net ? ['bad', 'Поставьте рядом столб'] : ['ok', `Заряд ${Math.floor(e.charge / 50)}%${e.flow > .01 ? ', заряжается' : e.flow < -.01 ? ', отдаёт ' + kw(-e.flow * TPS) : ''}`];
  if (e.type === 'lamp' && e.stat !== 'power') return [e.on ? 'ok' : '', e.on ? 'Светит' : 'Загорится, когда стемнеет'];
  if (KD(e.type) === 'pole') { const n = e.net; return !n ? ['bad', 'Подключается'] : n.cap || n.suns || n.accs.length ? [n.need && n.sat < 1 ? 'bad' : 'ok', `Нужно ${kw(n.need)}, доступно ${kw(n.cap)}`] : ['bad', 'В сети нет источника тока']; }
  if (e.type === 'pipe_under' && !e.pair) return ['bad', 'Нет второго конца: поставьте такую же трубу напротив, до 9 клеток между ними'];
  if (/^pipe|^tank/.test(e.type) && e.nodes?.p.net.mix) return ['bad', 'Соединились разные жидкости: ' + e.nodes.p.net.mix.map(f => FLUIDS[f].n.toLowerCase()).join(', ') + '. Уберите лишнюю трубу или слейте'];
  if (/^pipe|^tank/.test(e.type) && e.nodes?.p.net.vol > .01) { const s = e.nodes.p.net; return ['ok', `${FLUIDS[s.liq].n}: ${Math.round(s.vol)} из ${s.lcap} во всей линии`]; }
  if (e.type === 'pipe_inf') return ['', e.flt ? 'Наполняет линию' : 'Жидкость не выбрана: труба сливает линию'];
  if (e.type === 'tank') return e.nodes?.p.net.water ? ['ok', 'Подключена вода, её запасать не нужно'] : ['', 'Цистерна пустая'];
  if (e.type === 'silo') { const n = e.parts || 0; if (n >= PARTS) return ['ok', e.launch !== undefined ? 'Ракета взлетает' : e.sat ? 'Ракета со спутником готова к старту' : 'Ракета готова к старту']; if (e.stat === 'input') return ['', `Собрано частей: ${n} из ${PARTS}. Ждёт сырьё`]; if (e.on && e.net.sat > .99) return ['ok', `Собрано частей: ${n} из ${PARTS}`]; }
  if (e.type === 'pumpjack' && e.stat !== 'power') { const w = wellAt(e.x + 1, e.y + 1), y = w ? wellYield(w) : 0; return e.stat === 'full' ? ['bad', e.mask ? 'Некуда качать: труба полна или в ней другая жидкость' : 'Подключите трубу к выходу вышки'] : ['ok', `Качает ${(y / 10).toFixed(1).replace('.', ',')} нефти в секунду, дебит ${Math.round(y)}%`]; }
  if (e.stat === 'fluid') return ['bad', 'Нет жидкости на входе: ' + lacks(e).map(f => FLUIDS[f].n.toLowerCase()).join(', ')];
  if (e.stat === 'full' && e.rec && RECIPES[e.rec].fout) return ['bad', 'Выход занят: ' + blocked(e).map(f => FLUIDS[f].n.toLowerCase()).join(', ') + '. Отведите трубой или в цистерну'];
  if (/^pipe/.test(e.type)) return e.nodes?.p.net.water ? ['ok', 'В трубе вода'] : e.nodes?.p.net.pool > 0 ? ['ok', 'В трубе пар'] : ['', 'Труба пустая'];
  if (KD(e.type) === 'under' && !e.pair) return ['bad', e.io === 'in' ? 'Это вход. Поставьте выход дальше по стрелке' : 'Это выход, но входа позади нет'];
  if (isLane(e)) return ['', `Две полосы, ${BUILD[e.type].v * 8} предметов в секунду`];
  if (e.type === 'inf_chest') return e.flt ? ['ok', `Отдаёт без конца: ${ITEMS[e.flt].n.toLowerCase()}`] : ['', 'Предмет не выбран: всё, что сюда положат, исчезает'];
  if (e.type === 'power_inf') return e.net ? ['ok', `Питает сеть. Сейчас расходуется ${kw(e.net.need)}`] : ['bad', 'Поставьте рядом столб'];
  if (KD(e.type) === 'chest') return ['', `Занято ${Object.keys(e.inv).reduce((a, i) => a + Math.ceil(e.inv[i] / ITEMS[i].stack), 0)} из ${e.lim ?? BUILD[e.type].slots} ячеек`];
  const slow = el && e.net && e.net.sat < .99 && e.on;
  return {power: ['bad', el ? (e.net ? 'В сети нет тока' : 'Нет тока: поставьте рядом столб') : 'Нет топлива: положите уголь или дерево'], full: /drill/.test(e.type) && KD(entAt(...drillOut(e))?.type || 'chest') === 'burner_drill' ? ['ok', 'Соседний бур заполнен, ждёт'] : ['bad', /inserter/.test(e.type) ? 'Ждёт места, куда положить' : /drill/.test(e.type) ? 'Некуда класть: поставьте впереди конвейер, сундук или печь' : 'Некуда выдавать: заберите готовое'], input: ['', /inserter/.test(e.type) ? 'Ждёт предмет' : e.type === 'lab' ? 'Ждёт колбы: ' + (TECH[S.rq[0]]?.packs || []).map(p => ITEMS[p].n.toLowerCase()).join(', ') : 'Ждёт сырьё'], empty: ['bad', 'Руда под буром закончилась'], recipe: ['bad', 'Выберите рецепт'], study: ['bad', 'Выберите, что изучать'], target: ['bad', 'По стрелке нет постройки']}[e.stat] || (slow ? ['bad', `Мало энергии: работает на ${Math.round(e.net.sat * 100)}%`] : ['ok', 'Работает']);
}
// Наука: сверху выбранная технология, ниже плитки. Зелёные изучены, жёлтые доступны, красные закрыты
const techIcon = i => TECH[i].icon || TECH[i].open[0] || (TECH[i].made || ['speed_module'])[0];
function sciHTML() {
  const labs = S.ents.filter(e => e.type === 'lab'), cur = S.rq[0], all = Object.keys(TECH), rank = i => S.rq.includes(i) ? 0 : canStudy(i) ? 1 : S.tech[i] ? 3 : 2;
  const i = ui.tech && TECH[ui.tech] ? ui.tech : cur || all.find(canStudy) || all[0], T = TECH[i], k = S.rq.indexOf(i), miss = T.need.filter(q => !S.tech[q]), ok = canStudy(i);
  const cost = T.cost ? `${T.packs.map(p => `<span>${img(p)}1</span>`).join('')}<span class="clock">${T.t} с</span><span>× ${num(costOf(i))}</span>` : `<span>${img(T.made[0])}Получите ${T.made[1]}: готово ${Math.floor(Math.min(T.made[1], S.made[T.made[0]] || 0))}</span>`;
  const btn = S.tech[i] ? '<span class="ok">Изучено</span>' : k >= 0 ? `<button data-s="${i}">${k ? `Убрать из очереди (${k + 1})` : 'Отменить'}</button>` : T.cost ? `<button data-s="${i}" class="go" ${ok ? '' : 'disabled'}>${S.rq.length ? 'В очередь' : 'Начать исследование'}</button>` : '';
  const card = q => `<button data-h="${q}" class="tc ${S.tech[q] ? 'done' : canStudy(q) || S.rq.includes(q) ? 'can' : 'lock'}${q === i ? ' sel' : ''}" aria-label="${TECH[q].n}">${img(techIcon(q))}${S.rq.includes(q) ? `<b>${S.rq.indexOf(q) + 1}</b>` : ''}<span>${TECH[q].n}</span><u>${(TECH[q].packs || []).map(p => `<i class="${p}"></i>`).join('')}</u>${S.rp[q] || q === cur ? `<em style="width:${studyPct(q)}%"></em>` : ''}</button>`;
  return `<div class="tip"><strong>${T.n}${endless(i) ? ', уровень ' + (levelOf(i) + (i === 'mining_inf' ? 4 : 3)) : ''}</strong><div class="ing">${cost}</div><p>Открывает:</p><div class="opens">${T.open.map(q => `<span>${img(q)}${nameOf(q)}</span>`).join('')}${T.note || ''}</div>${miss.length && !S.tech[i] ? `<div class="no">Сначала изучите: ${miss.map(q => TECH[q].n.toLowerCase()).join(', ')}</div>` : ''}${S.rp[i] || k === 0 ? `<div class="prog"><i style="width:${studyPct(i)}%"></i></div>` : ''}<div class="row">${btn}</div></div>
  <p class="st ${cur && labs.some(e => e.on) ? 'ok' : 'bad'}">${!labs.length ? 'Сделайте и поставьте лабораторию' : !cur ? 'Выберите, что изучать' : `Работает лабораторий: ${labs.filter(e => e.on).length} из ${labs.length}`}</p>
  <div class="techs">${all.map((q, n) => [rank(q), n, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => card(q[2])).join('')}</div>`;
}
// Доля изученного вместе с тем, что лаборатории делают прямо сейчас
const studyPct = i => Math.min(100, Math.round(((S.rp[i] || 0) + S.ents.reduce((a, e) => a + (e.type === 'lab' && e.cur === i ? e.prog : 0), 0)) / (costOf(i) || 1) * 100));
events.tech = t => { if (playing) play('tech'); if (playing) toast(`Изучено: ${TECH[t].n}`); };
function recipeRow(i, attr, count) {
  const R = RECIPES[i];
  return `<div class="rec"><div class="box">${img(i)}</div><div class="t"><strong>${nameOf(i)}${R.n > 1 ? ' ×' + R.n : ''}</strong><div class="ing">${Object.keys(R.in).map(q => `<span class="${count && (S.inv[q] || 0) < R.in[q] ? 'no' : ''}">${img(q)}${R.in[q]}</span>`).join('')}${Object.keys(R.fin || {}).map(f => `<span>${img(f)}${R.fin[f]}</span>`).join('')}${R.fout ? '<span>→</span>' + Object.keys(R.fout).map(f => `<span>${img(f)}${R.fout[f]}</span>`).join('') : ''}${R.extra ? '<span>→</span>' + `<span>${img(R.out)}${R.n}</span>` + Object.keys(R.extra).map(q => `<span>${img(q)}${R.extra[q]}</span>`).join('') : ''}${R.rare ? `<span>→</span><span>${img(R.out)}1</span><span>или ${img(R.rare[0])}1, шанс ${String(R.rare[1] * 100).replace('.', ',')}%</span>` : ''}</div></div>${attr}</div>`;
}
// Вкладки крафта; внутри каждой ряды по смыслу
const TABS = [['log', 'Логистика', 'belt', [['chest', 'iron_chest', 'steel_chest', 'tank'], ['belt', 'under', 'splitter', 'fast_belt', 'fast_under', 'fast_splitter', 'express_belt', 'express_under', 'express_splitter'], ['burner_inserter', 'inserter', 'long_inserter', 'fast_inserter', 'bulk_inserter'], ['pole', 'medium_pole', 'big_pole', 'substation', 'lamp', 'pipe', 'pipe_under', 'mover'], ['concrete', 'hazard', 'refined', 'rhazard', 'landfill'], ['rail', 'station', 'signal', 'chain_signal', 'loco', 'wagon', 'tanker'], ['red_wire', 'green_wire', 'const_comb', 'arith', 'decider', 'power_switch', 'speaker'], ['car', 'tank_car'], ['roboport', 'build_bot', 'logi_bot', 'provider', 'storage', 'requester', 'active', 'buffer']]],
  ['prod', 'Производство', 'assembler', [['repair', 'boiler', 'engine', 'pump', 'solar', 'accumulator'], ['reactor', 'heat_pipe', 'exchanger', 'turbine'], ['burner_drill', 'drill', 'pumpjack'], ['furnace', 'steel_furnace', 'electric_furnace'], ['assembler', 'assembler2', 'assembler3', 'refinery', 'chem', 'centrifuge', 'lab'], ['speed_module', 'speed_module2', 'speed_module3', 'prod_module', 'prod_module2', 'prod_module3', 'eff_module', 'eff_module2', 'eff_module3', 'beacon'], ['silo', 'satellite']]],
  ['inter', 'Детали', 'gear', [['stick', 'gear', 'cable', 'circuit', 'adv_circuit', 'proc_unit'], ['barrel', ...BARRELS.map(f => 'b_' + f)], ['plastic', 'sulfur', 'explosives', 'battery', 'solid', 'rocket_fuel'], ['engine_unit', 'electric_engine', 'robot_frame', 'lds'], ['uranium', 'fuel_cell', 'reprocess', 'kovarex', 'nuclear_fuel'], ['red', 'green', 'black', 'blue', 'purple', 'yellow']]],
  ['war', 'Бой', 'turret', [['pistol', 'smg', 'shotgun', 'combat_shotgun', 'launcher', 'flamer'], ['mag', 'pmag', 'umag', 'shell', 'pshell', 'rkt', 'erkt', 'nuke', 'flame_ammo'], ['grenade', 'cluster', 'cliff_bomb', 'poison', 'slow', 'defender', 'distractor', 'destroyer'], ['tank_car', 'cshell', 'eshell', 'ucshell', 'ueshell'], ['spidertron', 'spider_remote'], ['light_armor', 'heavy_armor', 'modular_armor', 'power_armor', 'power_armor2'], ['solar_eq', 'fusion_eq', 'battery_eq', 'battery_eq2', 'shield_eq', 'shield_eq2'], ['exo_eq', 'port_eq', 'port_eq2', 'laser_eq', 'zap_eq', 'zap_remote', 'night_eq', 'belt_eq'], ['turret', 'laser', 'flame_turret', 'landmine', 'wall', 'gate', 'radar'], ['arty', 'arty_wagon', 'arty_shell', 'arty_remote']]]];
const MAKER = {chem: 'в химзаводе', refinery: 'на нефтезаводе', silo: 'в шахте', centrifuge: 'в центрифуге', assembler: 'в сборочном автомате'};
// Сколько раз хватит материалов; считаем не чаще двух раз в секунду
const maxMemo = new Map(); let maxAt = 0;
function craftMax(i) {
  if (performance.now() - maxAt > 500) { maxMemo.clear(); maxAt = performance.now(); } if (maxMemo.has(i)) return maxMemo.get(i);
  let lo = 0, hi = 1; while (hi <= 512 && planCraft(i, hi)) { lo = hi; hi *= 2; } while (hi - lo > 1) { const m = (lo + hi) >> 1; if (planCraft(i, m)) lo = m; else hi = m; }
  maxMemo.set(i, lo); return lo;
}
function craftHTML() {
  const T = TABS.find(t => t[0] === ui.tab) || TABS[0], rows = T[3].map(r => r.filter(unlocked)).filter(r => r.length), flat = rows.flat(); if (!flat.includes(ui.rec)) ui.rec = null;
  const i = ui.rec, R = RECIPES[i]; let tip = '<div class="tip"><p>Выберите рецепт</p></div>';
  if (R) { const m = R.by ? 0 : craftMax(i), b = (n, t) => `<button data-c="${i}" data-n="${n}" ${m >= n && n ? '' : 'disabled'}>${t}</button>`;
    tip = `<div class="tip">${recipeRow(i, '', true)}<p class="dim2">${R.t} с${BUILD[i] ? '. ' + BUILD[i].d : ''}</p>${R.by ? `<p class="no">Делается только ${MAKER[R.by]}${(R.fin || R.fout) && R.by === 'assembler' ? ' второго уровня' : ''}</p>` : `<div class="row">${b(1, '+' + R.n)}${b(5, '+' + R.n * 5)}${b(Math.min(m, 100), 'Всё: ' + Math.min(m, 100) * R.n)}</div>`}</div>`; }
  return `<div class="tabs">${TABS.map(t => `<button data-tab="${t[0]}" class="${t === T ? 'on' : ''}" aria-label="${t[1]}">${img(t[2])}<span>${t[1]}</span></button>`).join('')}</div><div class="deep">${rows.map(r => `<div class="slots8">${r.map(q => { const m = RECIPES[q].by ? 0 : craftMax(q); return `<button data-k="${q}" class="sl${m ? '' : ' red'}${q === i ? ' sel' : ''}" aria-label="${nameOf(q)}">${img(q)}${m ? `<b>${num(m * RECIPES[q].n)}</b>` : ''}</button>`; }).join('')}</div>`).join('') || '<p>Рецепты этой вкладки открывает наука.</p>'}</div>${tip}`;
}
// Инвентарь ячейками: предмет занимает столько ячеек, сколько в нём стопок
const ABOUT = {
  red_wire: 'Возьмите в руку, нажмите одну постройку, потом другую. Повторное соединение снимает провод. Красный и зелёный несут сигналы отдельно, условия их складывают.', green_wire: 'То же, что красный, но вторая независимая линия: на одной постройке могут быть оба.',
  modular_armor: 'Внутри сетка 5 на 5 для модулей. Ещё 10 ячеек инвентаря.', power_armor: 'Внутри сетка 7 на 7 для модулей. Ещё 20 ячеек инвентаря.', power_armor2: 'Внутри сетка 10 на 10 для модулей. Ещё 30 ячеек инвентаря.', fish: 'Плавает в озёрах, ловится пальцем. Лечит 80 здоровья. Нужна паукотрону.',
  solar_eq: 'Модуль брони. Днём даёт 30 кВт.', fusion_eq: 'Модуль брони. Всегда даёт 750 кВт, топливо не нужно.', battery_eq: 'Модуль брони. Запасает 20 МДж.', battery_eq2: 'Модуль брони. Запасает 100 МДж.', shield_eq: 'Модуль брони. Держит 50 урона, заряжается сам.', shield_eq2: 'Модуль брони. Держит 150 урона, заряжается сам.',
  exo_eq: 'Модуль брони. На 30% быстрее шаг, на ходу берёт 200 кВт.', port_eq: 'Модуль брони. До 10 строительных роботов из инвентаря строят призраки, чинят и сносят вокруг вас на 15 клеток.', port_eq2: 'Модуль брони. До 25 строительных роботов из инвентаря на 20 клеток вокруг.', laser_eq: 'Модуль брони. Сам бьёт жуков лазером на 15 клеток.',
  zap_eq: 'Модуль брони. По кнопке с молнией бьёт током и отбрасывает жуков вокруг. Нужны пульт и 4 МДж.', zap_remote: 'Включает разрядную защиту. Выбирается как капсула, рядом с кнопкой огня.', night_eq: 'Модуль брони. Ночью видно почти как днём.', belt_eq: 'Модуль брони. Конвейеры больше не везут вас.', spider_remote: 'Откройте карту, нажмите «Паукотрон» и укажите, куда ему идти.',
  rkt: 'Урон 200 в одну цель. Нужна ракетница.', erkt: 'Урон 50 и взрыв 100 на 6,5 клетки. Нужна ракетница.', nuke: 'Взрыв на 35 клеток стирает гнёзда. Летит в гнездо за 36–54 клетки, только если выбрать её патроном к ракетнице.', flame_ammo: 'Баллон для огнемёта и танка, хватает на 5 секунд огня.',
  grenade: 'Взрыв 35 урона. Бросает кнопка с капсулой рядом с огнём.', cliff_bomb: 'Убирает кусок обрыва. Удерживайте палец на обрыве или отметьте его на снос: роботы взорвут сами.', cluster: 'Семь взрывов вокруг цели, накрывает толпу.', poison: 'Облако на 45 секунд травит жуков и червей. Гнёздам, вам и постройкам не вредит.', slow: 'Жуки вокруг цели полминуты идут вчетверо медленнее.',
  defender: 'Дрон 45 секунд летит за вами и стреляет.', distractor: 'Три дрона минуту висят на месте и отвлекают жуков на себя.', destroyer: 'Пять дронов две минуты летят за вами и бьют током.',
  cshell: 'Пробивает врагов на прямой, 1000 урона. Для пушки танка.', eshell: 'Урон 180 и взрыв 300. Для пушки танка.', ucshell: 'Пробивает врагов на прямой, 2000 урона. Для пушки танка.', ueshell: 'Урон 360 и взрыв 600 на 6,5 клетки. Для пушки танка.',
  arty_shell: 'Взрыв 1000 урона на 4 клетки. Для артиллерийской турели и вагона.', arty_remote: 'Откройте карту, включите прицел и нажмите, куда стрелять.'
};
// Чем стрелять и что бросать: кнопки есть, когда выбор больше одного
function pickRow() {
  const g = gun(), l = g ? Object.keys(loads(g)).filter(i => S.inv[i] > 0) : [], a = g && ammoFor(g), c = caps(), b = [];
  if (l.length > 1 || (l.length && !a)) b.push(`<button data-a="ammo">${a ? img(a) : ''}${a ? ITEMS[a].n : 'Выбрать патрон'}</button>`); if (c.length > 1) b.push(`<button data-a="cap">${img(capNow())}${ITEMS[capNow()].n}</button>`);
  return b.length ? `<div class="row picks">${b.join('')}</div>` : '';
}
const aboutItem = q => { const d = ITEMS[q], a = []; if (BUILD[q]) a.push(BUILD[q].d); if (d.fuel) a.push(`Топливо: ${d.fuel / 1000} МДж.`); if (ARMOR[q]) a.push(`Гасит ${ARMOR[q][0]} урона и ещё ${ARMOR[q][1] * 100}%. Лучшая броня надета сама.`); if (GUNS[q]) a.push(`Стреляет на ${GUNS[q].range} клеток.${GUNS[q].shot ? ' Бьёт веером, лучше всего вблизи.' : ''} Кнопка огня появится рядом с врагами.`); if (SHELLS[q]) a.push(`${SHELLS[q][0]} дробин по ${SHELLS[q][1]} урона. Подходит к дробовикам.`); if (AMMO[q]) a.push(`Урон ${AMMO[q]}. Подходит к оружию и турелям.`); if (MODS[q]) a.push('Вставляется в машины.'); if (ABOUT[q]) a.push(ABOUT[q]); const to = Object.keys(RECIPES).filter(r => RECIPES[r].in[q] && unlocked(r)).slice(0, 8); return `<p class="dim2">${a.join(' ')}</p>${to.length ? `<div class="opens"><span>Нужен для:</span>${to.map(r => img(r)).join('')}</div>` : ''}`; };
function bagHTML() {
  const cells = []; for (const i of bagList()) { let n = S.inv[i]; const st = ITEMS[i].stack; for (let k = 0; n > 0 && k < 40; k++) { const q = k === 39 ? n : Math.min(n, st); cells.push([i, q]); n -= q; } }
  const size = bagSize(), used = bagUsed(), total = Math.max(size, cells.length), i = S.inv[ui.item] > 0 ? ui.item : null; ui.item = i;
  const wear = [['Броня', worn()], ['Оружие', gun()], ['Патроны', gun() && ammoFor(gun())]];
  return `<div class="worn">${wear.map(([n, q]) => { const arm = n === 'Броня' && q && (GRIDS[q] || armors().length > 1), pick = arm || n === 'Оружие' && guns().length > 1; return `<div><${pick ? arm ? 'button data-a="suit" aria-label="Открыть броню"' : 'button data-a="gun" aria-label="Сменить оружие"' : 'div'} class="sl${q ? '' : ' empty'}">${q ? img(q) : ''}</${pick ? 'button' : 'div'}><span>${arm ? GRIDS[q] ? 'Модули' : 'Сменить' : pick ? 'Сменить' : n}</span></div>`; }).join('')}<div class="hp"><span>Здоровье ${Math.ceil(S.hp)} из ${HP}</span><div class="prog"><i style="width:${S.hp / HP * 100}%"></i></div></div></div>${pickRow()}
  <div class="tip about">${i ? `<strong>${ITEMS[i].n}: ${S.inv[i]}</strong>${aboutItem(i)}${i === 'fish' ? `<div class="row"><button data-a="eat" class="go" ${S.hp < HP ? '' : 'disabled'}>Съесть</button></div>` : ''}${GRIDS[i] && !BUILD[i] && i === worn() ? '<div class="row"><button data-a="suit" class="go">Модули</button></div>' : ''}${BUILD[i] || WIRE[i] ? `<div class="row"><button data-put="${i}" class="go">${WIRE[i] ? 'Соединять' : 'Строить'}</button><button data-pin="${i}">${S.pins.includes(i) ? 'Открепить' : 'Закрепить на панели'}</button></div>` : ''}${topRow(i)}` : `<p>${cells.length ? 'Нажмите на предмет, чтобы узнать о нём. Второе нажатие берёт постройку в руку.' : 'Пусто. Удерживайте палец на руде или дереве, чтобы собрать ресурсы.'}</p>`}</div>
  <p class="${used > size ? 'no' : 'dim2'}">Занято ${used} из ${size} ячеек${used > size ? '. Уберите лишнее в сундуки, иначе новое не взять' : ''}</p>
  <div class="deep"><div class="slots8">${cells.map(([q, n]) => `<button class="sl${q === i ? ' sel' : ''}" data-i="${q}" aria-label="${ITEMS[q].n}">${img(q)}<b>${num(n)}</b></button>`).join('')}${'<div class="sl empty"></div>'.repeat(total - cells.length)}</div></div>${plansRow()}`;
}
// Каталог творческого режима: все предметы по вкладкам, каждого сколько угодно
function allHTML() {
  const known = new Set(TABS.flatMap(t => t[3].flat())), solid = i => ITEMS[i], more = ['more', 'Прочее', 'iron_ore', [Object.keys(ITEMS).filter(i => !known.has(i) && !ITEMS[i].dev)]], tabs = [...TABS, more], T = tabs.find(t => t[0] === ui.tab) || TABS[0];
  const rows = [...(T === TABS[0] ? [Object.keys(ITEMS).filter(i => ITEMS[i].dev)] : []), ...T[3]].map(r => r.filter(solid)).filter(r => r.length), i = ITEMS[ui.item] && rows.flat().includes(ui.item) ? ui.item : null;
  return `<div class="tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${t === T ? 'on' : ''}" aria-label="${t[1]}">${img(t[2])}<span>${t[0] === 'prod' ? 'Машины' : t[1]}</span></button>`).join('')}</div>${T[0] === 'war' && gun() ? `<div class="row picks"><button data-a="suit">${img(worn())}Модули брони</button><button data-a="gun">${img(gun())}${ITEMS[gun()].n}</button></div>${pickRow()}` : ''}
  <div class="tip about">${i ? `<strong>${ITEMS[i].n}</strong>${aboutItem(i)}${BUILD[i] || WIRE[i] ? `<div class="row"><button data-put="${i}" class="go">${WIRE[i] ? 'Соединять' : 'Строить'}</button></div>` : ''}` : '<p>Все предметы бесконечны. Второе нажатие берёт постройку в руку, остальное кладите прямо в окнах машин и сундуков.</p>'}</div>
  <div class="deep">${rows.map(r => `<div class="slots8">${r.map(q => `<button class="sl${q === i ? ' sel' : ''}" data-i="${q}" aria-label="${ITEMS[q].n}">${img(q)}</button>`).join('')}</div>`).join('')}</div>${plansRow()}`;
}
const PACE = [1, 2, 5, 10]; let pace = 1;      // во сколько раз ускорено время, только в творческом режиме
function devHTML() {
  const hours = [['Утро', 380], ['День', 0], ['Вечер', 250], ['Ночь', 300]], kinds = FOES.map((f, k) => [k, f.n]);
  return `<h3>Скорость времени</h3><div class="amt even">${PACE.map(n => `<button data-pace="${n}" class="${pace === n ? 'on' : ''}">×${n}</button>`).join('')}</div>
  <h3>Время суток: ${dayPart()}</h3><div class="amt even">${hours.map(([n, q]) => `<button data-hour="${q}">${n}</button>`).join('')}</div>
  <h3>Жуки</h3><p class="dim2">Отряд из десяти появится рядом и пойдёт к вам. Постройки они ломают по-настоящему.</p><div class="amt even"><span>Вы и ваша машина</span><button data-a="frail" class="${S.frail ? '' : 'on'}">Неуязвимы</button><button data-a="frail" class="${S.frail ? 'on' : ''}">Получаете урон</button></div><div class="amt even"><span>Усиления оружия</span>${[[0, 'Нет'], [3, 'Часть'], [9, 'Все']].map(([v, n]) => `<button data-boost="${v}" class="${(S.boost || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div><p class="dim2">Исследования ускоряют стрельбу и увеличивают урон. «Нет» — оружие как в начале игры, «Все» — как в самом конце.</p><div class="mods">${kinds.map(([k, n]) => `<button data-swarm="${k}">${n}</button>`).join('')}</div><div class="row"><button data-a="nest">Гнездо в 45 клетках</button></div>${S.war ? '<div class="row"><button data-a="war">Убрать жуков и включить мир</button></div>' : ''}<div class="row"><button data-page="">Назад</button></div>`;
}
function menuHTML() {
  const p = ui.page, back = '<div class="row"><button data-page="">Назад</button></div>';
  if (p === 'set') return `<h3>Звук</h3><div class="vol">${VOLN.map((n, i) => `<button data-v="${i}" class="${snd.vol === i ? 'on' : ''}" aria-pressed="${snd.vol === i}">${n}</button>`).join('')}</div><p class="dim2">На iPhone звук молчит, если включён беззвучный режим.</p><h3>Управление</h3><div class="modes">${[1, 2, 3].map(i => `<button data-m="${i}" class="${S.mode === i ? 'on' : ''}" aria-pressed="${S.mode === i}"><strong>${MODES[i][0]}</strong><span>${MODES[i][1]}</span></button>`).join('')}</div><h3>Мини-карта</h3><div class="amt even">${[[1, 'Показывать'], [0, 'Скрыть']].map(([v, n]) => `<button data-mini="${v}" class="${+ui.mini === v ? 'on' : ''}" aria-pressed="${+ui.mini === v}">${n}</button>`).join('')}</div><h3>Враги</h3><p>${S.war ? 'Жуки нападают, когда до их гнёзд доходит дым завода.' : 'Мирный режим: жуки не нападают.'}</p><button data-a="war">${S.war ? 'Включить мирный режим' : 'Включить врагов'}</button>` + back;
  if (p === 'help') return '<ul><li>Камера всегда держится на персонаже. Два пальца меняют масштаб, дальние места смотрите на карте.</li><li>Строить можно в пределах 10 клеток от персонажа, копать в пределах 3.</li><li>Удерживайте палец на руде или дереве, чтобы добывать.</li><li>Нажмите на постройку, чтобы открыть её. Ряд «Сколько» задаёт, по сколько предметов класть и забирать за одно нажатие. Кнопка с буквой i под меню показывает значками, что лежит внутри всех построек, на клавиатуре это Alt.</li><li>Красный и зелёный провод берутся в руку, как постройка: нажмите одну машину, потом другую. После этого в окне машины появятся условия сети.</li><li>Бур кладёт руду туда, куда смотрит стрелка: на землю, конвейер, в сундук, печь или другой бур. С земли руда подбирается, когда вы подходите или нажимаете на неё.</li><li>Корабль у места крушения можно разобрать на материалы: удерживайте на нём палец.</li><li>Нажмите на мини-карту, и карта откроется на весь экран: один палец двигает, два меняют масштаб, вблизи видно сам завод. Чертёж можно поставить, скопировать или снести прямо на карте.</li><li>Когда выбрана постройка, один палец строит, а ходить можно джойстиком.</li><li>Столбы тоже можно вести пальцем: следующий встаёт сам на длину провода и соединяется с прежним. Чтобы тянуть линию далеко, держите палец на карте и идите джойстиком.</li><li>Рядом с врагами появляются кнопки. Красная стреляет. Круглая с капсулой бросает её, а долгое нажатие меняет капсулу. Кнопка над ними меняет оружие. Патроны выбирают в инвентаре.</li><li>Артиллерия сама бьёт по гнёздам, которые уже видны на карте. С пультом откройте карту, нажмите «Прицел» и укажите точку.</li><li>Рельсы ведите пальцем. Поставьте паровоз и вагоны на путь, станции рядом с ним, потом нажмите на поезд и составьте расписание. Поезд сам ждёт, пока путь освободится, и умеет ехать задним ходом.</li><li>Сутки длятся 7 минут. Ночью солнечные панели не работают, а лампы светят.</li><li>Кнопка с корзиной включает снос, а кнопка со стрелкой отменяет последнее действие, до 50 подряд.</li><li>В окне машины «Копировать рецепт» переносит рецепт на другие машины.</li><li>Кнопка с квадратами открывает чертежи: обведите кусок завода и поставьте его копию. Сначала появятся синие призраки. Их строите вы сами, когда подойдёте с нужными вещами, или роботы.</li><li>Роботы живут в дронстанции. Они берут вещи из красных и жёлтых сундуков, строят призраков, чинят, сносят и носят грузы.</li><li>Конвейер и трубы ведите пальцем, линия поворачивает сама.</li></ul>' + back;
  if (p === 'duo') return duoHTML() + back; if (duo.on && !/^(set|help|feats)$/.test(p)) return duoMenu();
  if (p === 'move' || p === 'home') return (p === 'move' ? moveHTML() : homeHTML()) + back; if (p === 'feats') return featsHTML(); if (p === 'dev') return devHTML(); if (p === 'make') return `<div class="mlist">${makeHTML()}</div><div class="row"><button data-page="">Оставить завод</button></div>`;
  if (p === 'new') return S.creative ? '<p>Творческий мир будет удалён, вместо него появится пустой. Обычный завод не изменится. Продолжить?</p><div class="row"><button data-page="">Оставить мир</button><button data-page="make" class="danger">Да, начать заново</button></div>' : '<p>Текущий завод будет удалён без возможности вернуть. Точно начать заново?</p><div class="row"><button data-page="">Оставить завод</button><button data-page="make" class="danger">Да, начать заново</button></div>';
  return `<div class="mlist"><button data-a="go" class="go">Продолжить игру</button>${S.creative ? '<button data-page="dev">Инструменты</button><button data-a="home">Вернуться на обычный завод</button>' : '<button data-a="lab">Творческий режим</button>'}<button data-a="stat">Графики производства</button><button data-page="feats">Достижения</button><button data-a="save">Сохранить игру</button>${tall() ? `<button data-a="flip">${flipText()}</button>` : ''}<button data-page="set">Настройки</button><button data-page="help">Как играть</button>${appButtons()}<button data-a="story">История</button><button data-page="new">Новая карта</button></div><p class="dim2">${saveNote()} ${appNote()}</p>`;
}
// Условие отправки: k — первое 'a' или второе 'b'
const waitHTML = (c, k) => `<div class="cond"><div class="row">${WAITS.map(w => `<button data-tc="${k}" data-cw="${w[0]}" class="${c.w === w[0] ? 'on' : ''}">${w[1]}</button>`).join('')}</div>${c.w === 'item' ? `<div class="row"><div class="chips"><button data-tc="${k}" data-ci="?" aria-label="Выбрать груз">${c.i ? img(c.i) : '<b>+</b>'}</button></div><button data-tc="${k}" data-co="1">${c.op === '<' ? 'меньше' : 'не меньше'}</button></div>` : ''}${WAITN[c.w] ? `<div class="amt even"><span>${waitN(c)} ${c.w === 'item' ? 'шт.' : 'с'}</span>${(c.w === 'item' ? [-100, -10, 10, 100] : [-10, -1, 1, 10]).map(n => `<button data-tc="${k}" data-cn="${n}">${n < 0 ? '−' : '+'}${Math.abs(n)}</button>`).join('')}</div>` : ''}</div>`;
const cargoPick = c => `<div class="deep"><div class="slots8">${[...Object.keys(ITEMS), ...Object.keys(FLUIDS)].filter((i, k, l) => l.indexOf(i) === k && (FLUIDS[i] || unlocked(i))).map(i => `<button data-tc="${ui.pickc}" data-ci="${i}" class="sl${c.i === i ? ' sel' : ''}" aria-label="${nameOf(i)}">${img(i)}</button>`).join('')}</div></div><div class="row"><button data-tc="${ui.pickc}" data-ci="">Назад</button></div>`;
function condClick(p, q) {
  const c = q.tc === 'b' ? p.and : p; if (!c) return;
  if (q.cw) { c.w = q.cw; delete c.n; }
  else if (q.cn) c.n = Math.max(1, Math.min(99999, (waitN(c) === 1 && +q.cn > 1 ? 0 : waitN(c)) + +q.cn));
  else if (q.co) c.op = c.op === '<' ? '>' : '<';
  else if (q.ci === '?') ui.pickc = q.tc; else { if (q.ci) c.i = q.ci; ui.pickc = null; }
}
const stationHTML = e => `<div class="row"><button data-page="stname">${e.name ? 'Переименовать' : 'Дать название'}</button></div><div class="amt even"><span>${e.tmax === undefined ? 'Поездов сразу: сколько угодно' : 'Поездов сразу: ' + e.tmax}</span><button data-sm="-1">−</button><button data-sm="1">+</button>${e.tmax === undefined ? '' : '<button data-sm="x">Без лимита</button>'}</div><p class="dim2">Станции с одинаковым названием работают вместе: поезд сам едет к свободной.</p>`;
const stNameHTML = e => `<input id="stname" maxlength="24" placeholder="Например: разгрузка железа" value="${safe(e.name || '')}" enterkeyhint="done"><div class="chips">${[...new Set(S.ents.filter(q => q.type === 'station' && q.name && q !== e).map(q => q.name))].map(n => `<button data-sn="${safe(n)}">${safe(n)}</button>`).join('')}</div><div class="row"><button data-a="stname" class="go">Готово</button><button data-page="">Назад</button></div>`;
function nameStation(e, v) { v = v.trim(); if (v) e.name = v; else delete e.name; ui.page = ''; }
function trainHTML(t) {
  const pp = t.plan[ui.wait], pc = ui.pickc && pp && (ui.pickc === 'b' ? pp.and : pp); if (pc) return cargoPick(pc);
  const stops = S.ents.filter(e => e.type === 'station').sort((a, b) => a.no - b.no), bad = /топлива|дороги|разобран|нет рельсов|снесли|задом|смотрит/.test(t.say || ''), fuel = bagList(FUEL), can = !t.v;
  const cars = t.cars.map((c, k) => c.type === 'loco' ? `<div class="cell"><span>Топливо</span><div class="box">${c.fuel ? img(c.fuel.i) + `<b>${c.fuel.n}</b>` : ''}</div></div>` : '').join('');
  const inv = {}; for (const c of t.cars) for (const i in c.inv || {}) inv[i] = (inv[i] || 0) + c.inv[i]; const used = t.cars.reduce((a, c) => a + Object.keys(c.inv || {}).reduce((x, i) => x + Math.ceil(c.inv[i] / ITEMS[i].stack), 0), 0), more = t.cars.length > 1, liq = t.cars.map((c, k) => c.type === 'tanker' ? `<div class="rec"><div class="box">${c.liq ? img(c.liq) : img('tanker')}</div><div class="t"><strong>${c.liq ? FLUIDS[c.liq].n : 'Цистерна пустая'}</strong><span class="dim2">${Math.round(c.vol)} из ${TANKER}</span></div>${c.liq ? `<button data-tz="${k}" ${can ? '' : 'disabled'}>Слить</button>` : ''}</div>` : '').join('');
  return `<p class="st ${bad ? 'bad' : t.v ? 'ok' : ''}">${t.say || (t.plan.length ? 'Стоит' : 'Добавьте в расписание хотя бы две станции')}</p>
  <div class="row"><button data-tr="auto" class="${t.auto ? '' : 'go'}" ${t.plan.length > 1 || t.auto ? '' : 'disabled'}>${t.auto ? 'Остановить' : 'Отправить по расписанию'}</button><button data-tr="ride" ${S.ride === t.id && t.v >= 1 ? 'disabled' : ''}>${S.ride === t.id ? 'Выйти' : 'Сесть в поезд'}</button></div>
  <h3>Расписание</h3>${t.plan.map((p, k) => `<div class="rec"><div class="t"><strong>${t.at === k && t.auto ? '▶ ' : ''}${safe(nameNo(p.no))}</strong><button data-tw="${k}" class="${ui.wait === k ? 'on' : ''}">Ехать дальше: ${waitText(p)}</button></div><button data-tx="${k}" class="ic" aria-label="Убрать из расписания"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${ui.wait === k ? waitHTML(p, 'a') + (p.and ? `<div class="amt even"><button data-tj="and" class="${p.or ? '' : 'on'}">и ещё</button><button data-tj="or" class="${p.or ? 'on' : ''}">или</button><button data-tj="x">Убрать второе</button></div>` + waitHTML(p.and, 'b') : '<div class="row"><button data-tj="and">Добавить второе условие</button></div>') : ''}`).join('')}
  ${stops.length ? `<p class="dim2">Добавить остановку:</p><div class="row">${stops.filter((e, k) => !e.name || stops.findIndex(q => q.name === e.name) === k).map(e => `<button data-ta="${e.no}">${safe(stName(e))}</button>`).join('')}</div><p class="dim2">Поехать сейчас, один раз:</p><div class="row">${stops.map(e => `<button data-tg="${e.no}" ${can ? '' : 'disabled'}>${safe(stName(e))}${e.name ? ' №' + e.no : ''}</button>`).join('')}</div>` : '<p>Поставьте станции вплотную к рельсам, и они появятся здесь.</p>'}
  ${t.cars.some(c => c.type === 'arty_wagon') ? `<h3>Артиллерия</h3><p class="dim2">Стреляет, когда поезд стоит. ${S.inv.arty_shell > 0 ? '' : 'Снарядов в инвентаре нет.'}</p>${S.inv.arty_shell > 0 ? `<div class="chips"><button data-ts="arty_shell" aria-label="Зарядить">${img('arty_shell')}<b>${num(S.inv.arty_shell)}</b></button></div>` : ''}` : ''}
  ${fuel.length || Object.keys(inv).length || t.cars.some(c => c.type === 'arty_wagon') ? amtHTML() : ''}<div class="cells">${cars}</div>${fuel.length ? `<h3>Положить топливо</h3><div class="chips">${fuel.map(i => `<button data-tf="${i}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>` : ''}
  ${liq ? `<h3>Цистерны</h3>${liq}<p class="dim2">Наливает и сливает насос для труб, поставленный вплотную к рельсам.</p>` : ''}<h3>Груз: занято ${used} из ${t.cars.reduce((a, c) => a + (c.inv ? BUILD[c.type].slots : 0), 0)} ячеек</h3>${Object.keys(inv).length ? `<div class="chips">${Object.keys(inv).map(i => `<button data-tt="${i}" aria-label="Забрать">${img(i)}<b>${num(inv[i])}</b></button>`).join('')}</div><p class="dim2">Нажмите на груз, чтобы забрать.</p>` : ''}
  <div class="row"><button data-tr="drop" ${can ? '' : 'disabled'}>${more ? 'Отцепить вагон' : 'Снять с рельсов'}</button><button data-tr="turn" ${can ? '' : 'disabled'}>Развернуть</button></div><p class="dim2">${t.cars.some(c => c.type === 'loco' && c.back) && t.cars.some(c => c.type === 'loco' && !c.back) ? 'Паровозы смотрят в обе стороны: поезд ездит туда и обратно.' : 'Поезд ездит только носом вперёд. Чтобы он возвращался, замкните рельсы в кольцо или поставьте второй паровоз у другого конца.'}</p>`;
}
function carHTML(c) {
  const C = CARS[c.k], on = S.drive === c.id, fuel = bagList(FUEL), stuff = bagList(i => trunkRoom(c, i) > 0), tank = c.k !== 'car', set = cannonOn(c) ? CANNON : fireOn(c) ? FLAMES : AMMO, n = Object.keys(set).reduce((a, i) => a + (S.inv[i] || 0) + (c.inv[i] || 0), 0);
  return `<p class="st ${c.fuel || c.burn > 0 ? 'ok' : 'bad'}">${c.fuel || c.burn > 0 ? 'Готова ехать' : 'Нет топлива: положите уголь или другое топливо'}</p><p>Прочность ${Math.ceil(c.hp)} из ${C.hp}</p>
  <div class="row"><button data-cr="ride" class="go">${on ? 'Выйти' : 'Сесть за руль'}</button>${tank ? `<button data-cr="gun">Оружие: ${c.gun === 'mg' ? 'пулемёт' : c.gun === 'fire' ? 'огнемёт' : 'пушка'}</button>` : ''}${c.hp < C.hp ? `<button data-cr="fix" ${S.inv.repair > 0 ? '' : 'disabled'}>Починить${S.inv.repair > 0 ? '' : ': нужен ремкомплект'}</button>` : ''}<button data-cr="pack">Убрать в инвентарь</button></div>
  <p class="dim2">${n ? `${cannonOn(c) ? 'Снарядов' : fireOn(c) ? 'Баллонов огнемёта' : 'Магазинов к пулемёту'}: ${n}. ` : tank ? 'Нет снарядов и магазинов. ' : 'К пулемёту нет магазинов. '}Берутся из инвентаря и багажника.</p>${amtHTML()}<div class="cells">${cell('fuel', c.fuel, 'Топливо')}</div>${fuel.length ? `<h3>Заправить</h3><div class="chips">${fuel.map(i => `<button data-cf="${i}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>` : ''}
  <h3>Багажник: занято ${bulk(c.inv)} из ${C.slots} ячеек</h3>${Object.keys(c.inv).length ? `<div class="chips">${Object.keys(c.inv).map(i => `<button data-ct="${i}" aria-label="Забрать: ${ITEMS[i].n}">${img(i)}<b>${num(c.inv[i])}</b></button>`).join('')}</div>` : '<p class="dim2">Пусто</p>'}${stuff.length ? `<h3>Положить в багажник</h3><div class="chips">${stuff.map(i => `<button data-cp="${i}" aria-label="Положить: ${ITEMS[i].n}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>` : ''}`;
}
// Сетка модулей брони или паукотрона: нажатие на модуль вынимает его, на запас снизу вставляет
const suitCtx = () => { if (ui.suit) { const c = S.cars.find(o => o.id === ui.suit); return c && Math.hypot(c.x - S.me.x, c.y - S.me.y) < REACH + 2 ? [c.k, c.suit] : null; } const k = worn(); return k ? [k, GRIDS[k] ? suitOf(k) : null] : null; };
const mj = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' МДж' : Math.round(v) + ' кДж';
function suitHTML([k, s]) {
  const own = ui.suit ? [] : armors(), pick = own.length > 1 ? `<h3>Надеть</h3><div class="chips">${own.map(i => `<button data-wear="${i}" class="${i === k ? 'on' : ''}" aria-label="${ITEMS[i].n}">${img(i)}</button>`).join('')}</div>` : ''; if (!s) return '<p>В этой броне нет места для модулей.</p>' + pick;
  const [W, H] = GRIDS[k], cap = eqSum(s, 'buf'), hp = eqSum(s, 'hp'), have = Object.keys(EQ).filter(i => S.inv[i] > 0), pct = v => (v * 100).toFixed(3) + '%';
  return `<div class="grid" style="--w:${W};--h:${H}">${s.l.map((o, n) => `<button data-eqx="${n}" aria-label="Вынуть: ${ITEMS[o.i].n}" style="left:${pct(o.x / W)};top:${pct(o.y / H)};width:${pct(EQ[o.i].w / W)};height:${pct(EQ[o.i].h / H)}">${img(o.i)}</button>`).join('')}</div>
  <div class="cells2"><div><span>Энергия ${mj(s.q)} из ${mj(cap)}</span><div class="prog"><i style="width:${cap ? s.q / cap * 100 : 0}%"></i></div></div><div><span>Щит ${Math.floor(s.sh)} из ${hp}</span><div class="prog sh"><i style="width:${hp ? s.sh / hp * 100 : 0}%"></i></div></div></div><p class="dim2">Выработка ${kw(s.make || 0)}.${s.l.length ? ' Нажмите на модуль в сетке, чтобы вынуть его.' : ''}</p>
  <h3>Вставить модуль</h3>${have.length ? `<div class="chips">${have.map(i => `<button data-eq="${i}" aria-label="Вставить: ${ITEMS[i].n}, ${EQ[i].w} на ${EQ[i].h}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>${ui.eq && EQ[ui.eq] ? `<p class="dim2"><strong>${ITEMS[ui.eq].n}, ${EQ[ui.eq].w} на ${EQ[ui.eq].h}.</strong> ${ABOUT[ui.eq]}</p>` : ''}` : '<p class="dim2">В инвентаре нет модулей. Они открываются исследованиями после модульной брони.</p>'}${pick}<div class="row"><button data-a="${ui.suit ? 'tocar' : 'tobag'}">Назад</button></div>`;
}
function suitClick(q) {
  const c = suitCtx(); if (!c) return closeSheet(); const [k, s] = c;
  if (q.eq) { ui.eq = q.eq; const why = addEq(s, k, q.eq); if (why) refuse(why); else play('set'); } else if (q.eqx) { ui.eq = s.l[+q.eqx].i; dropEq(s, +q.eqx); play('got'); }
  else if (q.wear) S.wear = q.wear; else if (q.a === 'tocar') { ui.car = ui.suit; openSheet('car'); } else if (q.a === 'tobag') openSheet('bag');
}
function spiderHTML(c) {
  const C = CARS[c.k], on = S.drive === c.id, stuff = bagList(i => trunkRoom(c, i) > 0), n = (c.inv.rkt || 0) + (c.inv.erkt || 0);
  return `<p class="st ${n ? 'ok' : 'bad'}">${n ? `Ракет в багажнике: ${n}` : 'Нет ракет: положите их в багажник'}</p><p>Прочность ${Math.ceil(c.hp)} из ${C.hp}${eqSum(c.suit, 'hp') ? `, щит ${Math.floor(c.suit.sh)} из ${eqSum(c.suit, 'hp')}` : ''}</p>
  <div class="row"><button data-cr="ride" class="go">${on ? 'Выйти' : 'Сесть'}</button><button data-cr="eq">Модули ${c.suit.l.length}</button>${on ? '' : `<button data-cr="tail" class="${c.tail ? 'on' : ''}">Идти за мной</button>`}<button data-cr="mute">Стрелять самому: ${c.mute ? 'нет' : 'да'}</button>${c.hp < C.hp ? `<button data-cr="fix" ${S.inv.repair > 0 ? '' : 'disabled'}>Починить${S.inv.repair > 0 ? '' : ': нужен ремкомплект'}</button>` : ''}<button data-cr="pack">Убрать в инвентарь</button></div>
  ${amtHTML()}<h3>Багажник: занято ${bulk(c.inv)} из ${C.slots} ячеек</h3>${Object.keys(c.inv).length ? `<div class="chips">${Object.keys(c.inv).map(i => `<button data-ct="${i}" aria-label="Забрать: ${ITEMS[i].n}">${img(i)}<b>${num(c.inv[i])}</b></button>`).join('')}</div>` : '<p class="dim2">Пусто</p>'}${stuff.length ? `<h3>Положить в багажник</h3><div class="chips">${stuff.sort((a, b) => /rkt/.test(b) - /rkt/.test(a)).map(i => `<button data-cp="${i}" aria-label="Положить: ${ITEMS[i].n}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>` : ''}`;
}
events.coupled = () => { if (playing) toast('Паровоз прицеплен к поезду'); };
events.spared = () => { if (playing) toast('Вас сбил поезд, но в творческом режиме вы неуязвимы. Урон включается в меню, «Инструменты»'); };
events.lostWay = c => { if (playing) toast('Паукотрон остановился: впереди широкая вода'); };
function hopOn(c) { if (S.ride) return refuse('Сначала выйдите из поезда'); if (driverOf(c) >= 0) return refuse('За рулём уже сидит друг'); getIn(c); setBuild(null); closeSheet(); ui.goal = ui.path = null; toast(S.mode === 3 ? 'Вы за рулём: нажимайте, куда ехать. «Огонь» стреляет' : 'Рулите джойстиком. «Огонь» стреляет, прицел сам находит врага'); }
const nextTankGun = c => { c.gun = {mg: 'fire', fire: 'cannon'}[c.gun] || 'mg'; };
function carClick(q) {
  const c = S.cars.find(o => o.id === ui.car); if (!c) return; if (Math.hypot(c.x - S.me.x, c.y - S.me.y) > REACH) return refuse(FAR);
  if (q.am) setAmt(q.am);
  else if (q.cr === 'eq') { ui.suit = c.id; ui.sheet = 'suit'; $('body').scrollTop = 0; } else if (q.cr === 'mute') c.mute = !c.mute; else if (q.cr === 'tail') { c.tail = c.tail ? false : who + 1; c.go = null; }
  else if (q.cr === 'ride') { if (S.drive === c.id) { getOut(); closeSheet(); } else hopOn(c); }
  else if (q.cr === 'gun') nextTankGun(c);
  else if (q.cr === 'fix') { if (S.inv.repair > 0) { S.inv.repair--; c.hp = Math.min(CARS[c.k].hp, c.hp + 600); } }
  else if (q.cr === 'pack' && !bagFits({...c.inv, [c.k]: 1})) refuse(FULLBAG);
  else if (q.cr === 'pack') { packCar(c); play('remove'); closeSheet(); }
  else if (q.t) takeOut(c, 'fuel', q.t);
  else if (q.cf) { const n = Math.min(amount(S.inv[q.cf] || 0), slotRoom(c.fuel, q.cf, ITEMS[q.cf].stack)); if (n > 0) { S.inv[q.cf] -= n; c.fuel = {i: q.cf, n: (c.fuel ? c.fuel.n : 0) + n}; } else if (c.fuel && c.fuel.i !== q.cf) refuse('Сначала заберите прежнее топливо'); }
  else if (q.ct) { const n = Math.min(amount(c.inv[q.ct] || 0), bagRoom(q.ct)); if (!n && c.inv[q.ct]) refuse(FULLBAG); if (n > 0) { give(q.ct, n); if (!(c.inv[q.ct] -= n)) delete c.inv[q.ct]; } }
  else if (q.cp) { const n = Math.min(amount(S.inv[q.cp] || 0), trunkRoom(c, q.cp)); if (n > 0) { S.inv[q.cp] -= n; c.inv[q.cp] = (c.inv[q.cp] || 0) + n; } }
}
function trainClick(q) {
  const t = S.trains.find(o => o.id === ui.train); if (!t) return; const near = t.cars.some((c, k) => { const p = carPos(t, k); return Math.hypot(p.x - S.me.x, p.y - S.me.y) < REACH; });
  if ((q.tf || q.ts || q.tt || q.tr === 'turn' || q.tr === 'ride' || q.tr === 'drop') && !near) return refuse(FAR);
  if (q.tc) return condClick(t.plan[ui.wait] || {}, q);
  if (q.tj) { const p = t.plan[ui.wait]; if (!p) return; if (q.tj === 'x') { delete p.and; delete p.or; } else { p.and = p.and || {w: 'idle'}; if (q.tj === 'or') p.or = 1; else delete p.or; } return; }
  if (q.ta) t.plan.push({no: +q.ta, w: 'idle'});
  else if (q.tx) { t.plan.splice(+q.tx, 1); ui.wait = null; if (t.at >= t.plan.length) t.at = 0; if (t.plan.length < 2) t.auto = false; }
  else if (q.tw) ui.wait = ui.wait === +q.tw ? null : +q.tw;
  else if (q.tg) { if (!pulls(t).length) refuse('Нет топлива'); else { const why = sendTo(t, +q.tg); if (why) refuse(why); } }
  else if (q.tf) { for (const c of t.cars) if (c.type === 'loco') { const n = Math.min(amount(S.inv[q.tf] || 0), room(c, q.tf, true)); if (n > 0) { S.inv[q.tf] -= n; put(c, q.tf, n); break; } } }
  else if (q.am) setAmt(q.am);
  else if (q.ts) { let n = amount(S.inv[q.ts] || 0); for (const c of t.cars) if (n > 0 && c.type === 'arty_wagon') { const m = Math.min(n, room(c, q.ts, true)); if (m > 0) { n -= m; S.inv[q.ts] -= m; put(c, q.ts, m); } } }
  else if (q.tt) { let n = Math.min(bagRoom(q.tt), amount(t.cars.reduce((a, c) => a + (c.inv && c.inv[q.tt] || 0), 0))); if (!n) refuse(FULLBAG); for (const c of t.cars) if (n > 0 && c.inv && c.inv[q.tt]) { const m = Math.min(n, c.inv[q.tt]); n -= m; give(q.tt, m); if (!(c.inv[q.tt] -= m)) delete c.inv[q.tt]; } }
  else if (q.tz) { const c = t.cars[+q.tz]; if (c && !t.v) { c.vol = 0; c.liq = null; } }
  else if (q.tr === 'turn') { const why = turnTrain(t); if (why) refuse(why); else play('turn'); }
  else if (q.tr === 'auto') { t.auto = !t.auto; t.once = false; t.try = 0; }
  else if (q.tr === 'ride') { if (S.ride === t.id) getOff(); else { if (S.drive) getOut(); getOn(t); closeSheet(); toast('Вы в поезде. Чтобы выйти на остановке, двиньте джойстик'); } }
  else if (q.tr === 'drop') { const k = Math.max(...t.cars.map((c, i) => c.type === 'loco' ? 0 : i)); if (!bagFits({...(t.cars[k].inv || {}), [t.cars[k].type]: 1})) return refuse(FULLBAG); dropCar(t, k); play('remove'); }
}
function drawSheet(force) {
  if (!ui.sheet || (held && !force)) return;
  let t = '', h = ''; const e = ui.sel;
  $('sheet').className = ui.sheet;
  if (ui.sheet === 'craft' || ui.sheet === 'bag') {      // одно окно персонажа: слева инвентарь, справа крафт
    if (S.creative) { t = 'Все предметы'; h = allHTML(); } else { t = 'Персонаж'; h = `<div class="switch"><button data-go="bag" class="${ui.sheet === 'bag' ? 'on' : ''}">Инвентарь</button><button data-go="craft" class="${ui.sheet === 'craft' ? 'on' : ''}">Крафт</button></div><div class="two"><div class="${ui.sheet === 'bag' ? '' : 'off'}">${wide() || ui.sheet === 'bag' ? bagHTML() : ''}</div><div class="${ui.sheet === 'craft' ? '' : 'off'}">${wide() || ui.sheet === 'craft' ? craftHTML() : ''}</div></div>`; }
  } else if (ui.sheet === 'sci') {
    t = 'Исследования'; h = sciHTML();
  } else if (ui.sheet === 'plans') {
    t = ui.page === 'razer' ? 'План сноса' : ui.page in BOOKPAGES ? BOOKPAGES[ui.page] || PAGES[ui.bp][0] : ui.page === 'up' ? 'Улучшение' : ui.page ? 'Что приносить' : 'Чертежи'; h = plansHTML();
  } else if (ui.sheet === 'car') {
    const c = S.cars.find(o => o.id === ui.car); if (!c || Math.hypot(c.x - S.me.x, c.y - S.me.y) > REACH + 2) return closeSheet(); t = ITEMS[c.k].n; h = c.k === 'spidertron' ? spiderHTML(c) : carHTML(c);
  } else if (ui.sheet === 'suit') {
    const c = suitCtx(); if (!c) return closeSheet(); t = ITEMS[c[0]].n; h = suitHTML(c);
  } else if (ui.sheet === 'train') {
    const q = S.trains.find(t => t.id === ui.train); if (!q) return closeSheet(); t = 'Поезд'; h = trainHTML(q);
  } else if (ui.sheet === 'stat') {
    t = 'Графики'; h = grHTML();
  } else if (ui.sheet === 'goal') {
    t = ui.page === 'done' ? 'Обучение пройдено' : S.goal < GOALS.length ? `Цель ${S.goal + 1} из ${GOALS.length}` : 'Цели'; h = goalHTML();
  } else if (ui.sheet === 'win') {
    const time = s => { const m = Math.floor(s / 60); return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${m % 60} мин`; };
    t = 'Вы улетели!'; h = FINALE.map(p => `<p>${p}</p>`).join('') + `<h3>Итоги</h3><ul><li>Время до первой ракеты: ${time(S.wonAt / TPS)}</li><li>Запущено ракет: ${S.wins}</li><li>Построек на заводе: ${S.ents.length}</li><li>Убито жуков: ${S.kills}, уничтожено гнёзд: ${S.hives}</li></ul><div class="row"><button data-a="go" class="go">Вернуться к заводу</button></div>`;
  } else if (ui.sheet === 'story') {
    t = 'Крушение'; h = STORY.map(p => `<p>${p}</p>`).join('') + `<div class="row"><button data-a="go" class="go">За работу</button>${S.wreck && distRect(WRECK.x, WRECK.y, WRECK.w, WRECK.h) < REACH && S.ents.length ? '<button data-a="scrap">Разобрать корабль</button>' : ''}</div>`;
  } else if (ui.sheet === 'menu') {
    t = {set: 'Настройки', help: 'Как играть', new: 'Новая карта', make: 'Новая карта', feats: 'Достижения', move: 'Перенести завод', home: 'Значок на экране «Домой»', duo: 'Игра вдвоём'}[ui.page] || 'Меню'; h = menuHTML();
  } else if (e) {
    if (e.dead) return closeSheet();
    const b = BUILD[e.type], [c, s] = status(e); t = ITEMS[e.type].n;
    if (/^lg/.test(ui.page)) [t, h] = logicPage(e);
    else if (ui.page === 'ask') { t = 'Что приносить'; h = askHTML(e.req); }
    else if (ui.page === 'only') { t = 'Фильтр'; h = `<div class="deep"><div class="slots8">${Object.keys(ITEMS).filter(i => unlocked(i) && !(e.only || []).includes(i)).map(i => `<button data-oi="${i}" class="sl" aria-label="${ITEMS[i].n}">${img(i)}</button>`).join('')}</div></div><div class="row"><button data-page="">Назад</button></div>`; }
    else if (ui.page === 'stname') { t = 'Название станции'; h = stNameHTML(e); }
    else if (ui.page === 'filter') { t = /inf/.test(e.type) ? 'Выбор' : 'Фильтр'; h = `<div class="deep"><div class="slots8">${(e.type === 'pipe_inf' ? Object.keys(FLUIDS) : Object.keys(ITEMS).filter(i => unlocked(i))).map(i => `<button data-fl="${i}" class="sl${e.flt === i ? ' sel' : ''}" aria-label="${nameOf(i)}">${img(i)}</button>`).join('')}</div></div><div class="row"><button data-page="">Назад</button></div>`; }
    else if (ui.picking) {
      const l = Object.keys(RECIPES).filter(i => canMake(e.type, i)), ord = TABS.flatMap(t => t[3].flat()), at = i => { const k = ord.indexOf(i); return k < 0 ? 999 : k; }; l.sort((a, b) => at(a) - at(b));
      if (!l.includes(ui.want)) ui.want = l.includes(e.rec) ? e.rec : null;
      t = 'Выбор рецепта'; h = `<div class="deep"><div class="slots8">${l.map(i => `<button data-q="${i}" class="sl${i === ui.want ? ' sel' : ''}" aria-label="${nameOf(i)}">${img(i)}</button>`).join('')}</div></div><div class="tip">${ui.want ? recipeRow(ui.want, '') + `<div class="row"><button data-r="${ui.want}" class="go">Выбрать</button></div>` : '<p>Нажмите на рецепт, чтобы увидеть состав.</p>'}</div>`;
    }
    else {
      h = `<p class="st ${c}">${s}</p>`; const cells = [];
      if (b.burner) cells.push(cell('fuel', e.fuel, 'Топливо'));
      if (e.hp !== undefined && e.hp < maxHp(e)) h += `<p>Прочность ${Math.ceil(e.hp)} из ${maxHp(e)}</p>`;
      if (e.type === 'arty') cells.push(cell('ammo', e.ammo, 'Снаряды'));
      if (e.type === 'turret') cells.push(cell('ammo', e.ammo, 'Магазины'), `<div class="cell"><span>Патроны</span><div class="box">${e.rounds || 0}</div></div>`);
      if (KD(e.type) === 'furnace') cells.push(cell('in', e.in, 'Сырьё')); if (e.type === 'reactor') cells.push(cell('cell', e.cell, 'Стержни'), cell('out', e.out, 'Отработано'));
      if (e.type === 'lab') for (const i of PACKS) if (i === 'red' || S.tech[i]) cells.push(cell('inp', {i, n: e.inp[i] || 0}, {red: 'Красные', green: 'Зелёные', blue: 'Синие', purple: 'Фиолетовые', yellow: 'Жёлтые', space: 'Космос', black: 'Военные'}[i]).replace('<div class="box"></div>', `<div class="box dim">${img(i)}</div>`));
      if (e.rec && (RECIPES[e.rec].fin || RECIPES[e.rec].fout)) h += recipeRow(e.rec, '');
      if (isAsm(e.type) && e.rec) for (const i in RECIPES[e.rec].in) cells.push(cell('inp', {i, n: e.inp[i] || 0}, 'Нужно ' + RECIPES[e.rec].in[i]).replace('<div class="box"></div>', `<div class="box dim">${img(i)}</div>`));
      if (KD(e.type) === 'chest' && e.type !== 'inf_chest') for (const i in e.inv) cells.push(cell('inv', {i, n: e.inv[i]}, 'Забрать'));
      else if (/furnace|assembler|drill|chem/.test(e.type) && !(e.rec && !RECIPES[e.rec].n)) cells.push(cell('out', e.out, 'Готово'));
      if (e.type === 'centrifuge') { cells.push(cell('out', e.out, 'Готово'), cell('out2', e.out2, 'И ещё')); }
      if (e.type === 'silo') cells.push(e.sat ? slot({i: 'satellite', n: 1}, 'Спутник') : slot(null, 'Спутник').replace('<div class="box"></div>', `<div class="box dim">${img('satellite')}</div>`), ...(e.out ? [cell('out', e.out, 'Готово')] : []));
      const acc = e.type === 'inf_chest' ? [] : bagList(i => room(e, i, true) > 0); if (acc.length || cells.some(c => c.includes('data-t='))|| (e.bag && heap(e.bag).length)) h += amtHTML();
      if (cells.length) h += `<div class="cells">${cells.join('')}</div>`;
      if (/furnace|assembler|lab|chem|refinery|centrifuge/.test(e.type)) h += `<div class="prog"><i style="width:${Math.round((e.cur ? e.prog : 0) * 100)}%"></i></div>`;
      if (e.type === 'reactor' || e.type === 'heat_pipe' || e.type === 'exchanger') h += `<div class="prog"><i style="width:${(e.hn?.T || 0) / 10}%"></i></div>`;
      if (e.type === 'accumulator') h += `<div class="prog"><i style="width:${e.charge / 50}%"></i></div>`;
      if (KD(e.type) === 'pole' && e.net) { const n = e.net, q = n.accs.reduce((a, o) => a + o.charge, 0); h += `<ul class="dim2"><li>Пар: до ${kw(n.steam)}</li><li>Солнце: ${kw(n.sun)} из ${kw(n.suns * 60)}, сейчас ${dayPart()}</li><li>Аккумуляторы: ${n.accs.length ? `${(q / 1000).toFixed(1).replace('.', ',')} из ${n.accs.length * 5} МДж` : 'нет'}</li></ul><div class="row"><button data-a="amp">График тока</button></div>`; }
      if (e.type === 'silo') h += `<div class="prog"><i style="width:${Math.min(100, e.parts || 0)}%"></i></div>`;
      if (modSlots(e) && (e.mods || e.bcs || bagList(i => fits(e, i)).length)) { const m = e.mods || [], f = modEff(e), free = m.length < modSlots(e); h += `<h3>Модули ${m.length} из ${modSlots(e)}</h3><div class="chips">${m.map((i, k) => `<button data-u="${k}" class="on" aria-label="Вынуть: ${ITEMS[i].n}">${img(i)}</button>`).join('')}${free ? bagList(i => fits(e, i)).map(i => `<button data-w="${i}" aria-label="Вставить: ${ITEMS[i].n}">${img(i)}<b>+</b></button>`).join('') : ''}</div>${(m.length || e.bcs) && e.type !== 'beacon' ? `<p class="dim2">${e.bcs ? `Маяков рядом: ${e.bcs.length}. ` : ''}Скорость ${Math.round(f.speed * 100)}%, расход тока ${Math.round(f.kw * 100)}%${f.prod ? `, бесплатная продукция ${Math.round(f.prod * 100)}%` : m.some(i => MODS[i].prod) ? '. На этот рецепт продуктивность не действует' : ''}</p>` : ''}`; }
      if (e.type === 'station') h += stationHTML(e);
      if (KD(e.type) === 'splitter') h += splitHTML(e); if (/^(inf_chest|pipe_inf)$/.test(e.type)) h += sourceHTML(e); else if (KD(e.type) === 'chest') h += (e.type === 'storage' ? storeHTML(e) : '') + `<div class="amt even"><span>Ячеек для машин: ${e.lim ?? b.slots}</span><button data-li="-5">−5</button><button data-li="-1">−1</button><button data-li="1">+1</button><button data-li="5">+5</button></div>`;
      if (e.type === 'roboport') h += portHTML(e); if (e.req) h += '<h3>Роботы приносят сюда</h3>' + wantHTML(e.req); if (b.electric && KD(e.type) === 'inserter') h += sieveHTML(e);
      const lh = logicHTML(e), solo = isComb(e.type) || e.type === 'speaker' || e.type === 'power_switch'; if (solo) h += lh;
      if (acc.length) h += `<h3>Положить из инвентаря</h3><div class="chips">${acc.map(i => `<button data-p="${i}">${img(i)}<b>${num(S.inv[i])}</b></button>`).join('')}</div>`;
      else if (b.burner && !e.fuel) h += '<p>В инвентаре нет угля и дерева.</p>';
      if (!solo) h += lh;
      h += '<div class="row">' + (e.out && e.out.n ? '<button data-a="take" class="go">Забрать готовое</button>' : '') + (e.type === 'lab' ? `<button data-a="sci" class="${S.rq.length ? '' : 'go'}">${S.rq.length ? 'Изучается: ' + TECH[S.rq[0]].n.toLowerCase() : 'Выбрать исследование'}</button>` : '') + (/^pipe|^tank/.test(e.type) && (e.nodes?.p.net.mix || e.nodes?.p.net.vol > .01) ? '<button data-a="flush">Слить линию</button>' : '') + (e.type === 'silo' && e.parts >= PARTS ? `<button data-a="fly" class="go">${e.sat ? 'Запустить спутник' : 'Улететь с планеты'}</button>` : '') + (e.sat && e.launch === undefined ? '<button data-a="unsat">Достать спутник</button>' : '') + (e.type === 'silo' && (e.sat || S.sats) ? `<button data-a="auto" class="${e.auto ? 'on' : ''}">Спутники запускать сразу: ${e.auto ? 'да' : 'нет'}</button>` : '') + (isAsm(e.type) && e.type !== 'silo' ? `<button data-a="pick" class="${e.rec ? '' : 'go'}">${e.rec ? 'Сменить рецепт' : 'Выбрать рецепт'}</button>` : '') + (e.hp < maxHp(e) ? `<button data-a="fix" ${S.inv.repair > 0 ? '' : 'disabled'}>Починить${S.inv.repair > 0 ? '' : ': нужен ремкомплект'}</button>` : '') + (b.dir ? '<button data-a="rot">Повернуть</button>' : '') + (e.rec && e.type !== 'silo' ? '<button data-a="copy">Копировать рецепт</button>' : '') + (S.inv[e.type] > 0 ? '<button data-a="same">Ещё такой же</button>' : '') + '<button data-a="del">Снести</button></div>' + `<p class="dim2">${b.d}</p>`;
    }
  }
  $('title').textContent = t; setHTML($('body'), h); if ($('peek')) drawPeek(); if (ui.sheet === 'stat') drawGraph();
}
let grHeld = false;      // палец на графике показывает числа под ним
function grMove(e) { const m = $('graph'); if (!m) return; const r = m.getBoundingClientRect(); gr.at = px(e) - (turned90 ? r.top : r.left); drawGraph(); }
$('body').addEventListener('pointerdown', e => { if (e.target.id === 'graph') { grHeld = true; grMove(e); } });
addEventListener('pointermove', e => { if (grHeld || (e.pointerType === 'mouse' && e.target.id === 'graph')) grMove(e); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { grHeld = false; });
$('body').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; held = false; sheetClick({...b.dataset}, b.classList.contains('on'));
});
// Текст из поля ввода; у действия друга он пришёл вместе с действием
let wrote = null; const said = id => wrote ?? $(id).value;
function sheetClick(q, on) {
  const e = ui.sel;
  if (q.app) return appClick(q.app);
  if (q.bk || q.bi || q.ba) return bookClick(q);
  if (q.lg && e) { logicClick(q.lg, e); bar(); drawSheet(true); return; }
  if (q.rz) { razeClick(q.rz); return; }
  if (ui.sheet === 'car') { carClick(q); bar(); if (ui.sheet) drawSheet(true); return; }
  if (ui.sheet === 'suit') { suitClick(q); bar(); if (ui.sheet) drawSheet(true); return; }
  if (ui.sheet === 'stat') { grClick(q); drawSheet(true); return; }
  if (ui.sheet === 'train') { trainClick(q); bar(); drawSheet(true); return; }
  if (q.m) { S.mode = +q.m; ui.path = null; toast('Управление: ' + MODES[S.mode][0].toLowerCase()); }
  else if (q.c) { craft(q.c, +q.n); maxAt = 0; }
  else if (q.go) { ui.sheet = q.go; $('body').scrollTop = 0; }
  else if (q.tab) ui.tab = q.tab;
  else if (q.k) ui.rec = q.k;
  else if (q.h) { ui.tech = q.h; $('body').scrollTop = 0; }
  else if (q.q) ui.want = q.q;
  else if (q.put) return setBuild(q.put);
  else if (q.sm) { if (q.sm === 'x' || (q.sm === '-1' && e.tmax === 1)) delete e.tmax; else e.tmax = Math.max(1, Math.min(20, (e.tmax || 0) + +q.sm)); }
  else if (q.sn) nameStation(e, q.sn); else if (q.a === 'stname') nameStation(e, said('stname'));
  else if (q.pin) doPin(q.pin);
  else if (q.top) topClick(q.top, q.tn);
  else if (q.page !== undefined) { ui.page = q.page; $('body').scrollTop = 0; }
  else if (q.i) { if (ui.item !== q.i) ui.item = q.i; else if (BUILD[q.i] || WIRE[q.i]) return setBuild(q.i); }
  else if (q.w) addMod(e, q.w);
  else if (q.u) dropMod(e, +q.u);
  else if (q.a === 'fly') { if (blastOff(e)) { closeSheet(); setBuild(null); ui.path = null; bar(); return; } }
  else if (q.a === 'unsat') { if (e.sat && e.launch === undefined) { e.sat = 0; give('satellite', 1); } }
  else if (q.a === 'auto') { if (e.auto) delete e.auto; else e.auto = 1; }
  else if (q.mini) { setMini(q.mini === '1'); play('set'); }
  else if (q.v) { setVolume(+q.v); play('set'); }
  else if (q.a === 'copy') { const r = e.rec; setBuild(null); closeSheet(); ui.paste = r; bar(); return; }
  else if (q.a === 'same') { ui.dir = e.d; return setBuild(e.type, e.rec); }
  else if (q.r) { newStep(); doRecipe(e, q.r); ui.picking = false; $('body').scrollTop = 0; }
  else if (q.am) setAmt(q.am);
  else if (q.p) { const have = S.inv[q.p] || 0, n = Math.min(amount(have), room(e, q.p, true), ui.amt !== 'all' || KD(e.type) === 'chest' || e.type === 'reactor' || FUEL(q.p) && BUILD[e.type].burner ? 1e9 : Math.max(20, e.rec && RECIPES[e.rec].in[q.p] || 0)); if (n > 0) { S.inv[q.p] -= n; put(e, q.p, n); } }
  else if (q.t) takeOut(e, q.g, q.t);
  else if (q.ri) wantClick(ui.sheet === 'plans' ? S.wants : e.req, q.ri, +q.rn);
  else if (q.pu) return usePrint(S.prints[+q.pu]);
  else if (q.pd) { S.prints.splice(+q.pd, 1); toast('Чертёж удалён'); }
  else if (q.a === 'grab' || q.a === 'raze' || q.a === 'up') { setBuild(null); closeSheet(); ui.frame = q.a === 'grab' ? 'copy' : q.a; ui.razer = null; bar(); return; }
  else if (q.up) S.ups[q.up] = q.ut;
  else if (q.a === 'noghost') { for (const g of [...S.ghosts.values()]) dropGhost(g); toast('Призраки убраны'); }
  else if (q.a === 'take') { for (const k of ['out', 'out2']) if (e[k]) { const n = Math.min(e[k].n, bagRoom(e[k].i)); if (!n) { refuse(FULLBAG); break; } give(e[k].i, n); if (!(e[k].n -= n)) e[k] = null; } }
  else if (q.a === 'pick') { ui.picking = true; $('body').scrollTop = 0; }
  else if (q.a === 'rot') rotateSel(e);
  else if (q.a === 'flush') flushNet(e.nodes.p.net);
  else if (q.a === 'del') { newStep(); const why = doRemove(e); if (why) refuse(why); else closeSheet(); }
  else if (q.a === 'flip') { flipScreen(); closeSheet(); }
  else if (q.a === 'scrap') { scrapWreck(); closeSheet(); }
  else if (q.a === 'go') closeSheet();
  else if (q.a === 'war') setWar(!S.war); else if (q.a === 'frail') { if (on) return; S.frail = S.frail ? 0 : 1; if (S.hp > HP) S.hp = HP; toast(S.frail ? 'Теперь жуки и поезда ранят вас и машину' : 'Вы снова неуязвимы'); }
  else if (q.a === 'gun') { const g = nextGun(); toast('В руках: ' + ITEMS[g].n.toLowerCase()); }
  else if (q.a === 'suit') { ui.suit = null; ui.eq = null; return openSheet('suit'); } else if (q.a === 'eat') { const why = eatFish(); if (why) refuse(why); else play('got'); }
  else if (q.a === 'ammo') nextAmmo(); else if (q.a === 'cap') nextCap();
  else if (q.po) { const k = q.po, v = q.v2; if (v === '') delete e[k]; else e[k] = +v; }
  else if (q.fl !== undefined) { if (q.fl) e.flt = q.fl; else delete e.flt; ui.page = ''; if (e.type === 'pipe_inf' && e.nodes) flushNet(e.nodes.p.net); }
  else if (q.oi) { const l = e.only || []; e.only = l.includes(q.oi) ? l.filter(i => i !== q.oi) : [...l, q.oi].slice(0, 5); if (!e.only.length) { delete e.only; delete e.not; } ui.page = ''; }
  else if (q.ob !== undefined) { if (q.ob) e.not = 1; else delete e.not; }
  else if (q.li) { const m = BUILD[e.type].slots, v = Math.max(0, Math.min(m, (e.lim ?? m) + +q.li)); if (v === m) delete e.lim; else e.lim = v; }
  else if (q.a === 'fix') { if (S.inv.repair > 0) { S.inv.repair--; e.hp = Math.min(maxHp(e), e.hp + 600); if (e.hp === maxHp(e)) delete e.hp; } }
  else if (q.s) study(q.s);
  else if (q.a === 'sci') return openSheet('sci'); else if (q.a === 'stat' || q.a === 'amp') { if (q.a === 'amp') gr.tab = 'amp'; return openSheet('stat'); }
  else if (q.a === 'story') return openSheet('story');
  else if (q.a === 'save') { save(true); }
  else if (q.a === 'wipe') { const c = S.creative; newGame(undefined, c); settleIn(); save(true); if (!c) openSheet('story'); }
  else if (q.a === 'lab' || q.a === 'home') { save(true); return enter(q.a === 'lab'); }
  else if (q.pace) pace = +q.pace;
  else if (q.a === 'nest') toast(farNest() ? 'Гнездо появилось, оно отмечено на карте' : 'Рядом нет места для гнезда');
  else if (q.hour) setHour(+q.hour);
  else if (q.boost) S.boost = +q.boost;
  else if (q.swarm) { const n = swarm(+q.swarm, 10); toast(n ? `Идут к вам: ${FOES[q.swarm].n.toLowerCase()}, ${n}` : 'Жуков уже слишком много'); }
  bar(); drawSheet(true);
}
function hud(now) {
  const done = S.goal >= GOALS.length; if (S.creative) { $('goalt').textContent = 'Творческий режим' + (pace > 1 ? ` ×${pace}` : ''); $('goal').textContent = S.war ? 'Предметы бесконечны, жуки включены' : 'Предметы бесконечны, вся наука открыта'; }
  else $('goalt').textContent = done ? 'Завод работает' : `Цель ${S.goal + 1} из ${GOALS.length}`; if (!S.creative) $('goal').textContent = done ? 'Все цели выполнены. Завод можно развивать дальше' : GOALS[S.goal][0];
  const rc = S.ride ? null : driven() || nearCar(4); $('ride').hidden = !rc || (!S.drive && !!ui.build); if (rc) $('ride').textContent = (S.drive ? {car: 'Выйти из машины', tank_car: 'Выйти из танка', spidertron: 'Выйти из паукотрона'} : {car: 'Сесть в машину', tank_car: 'Сесть в танк', spidertron: 'Сесть в паукотрона'})[rc.k];
  guideTick(); const q = S.queue[0];
  $('queue').hidden = !q; if (q) { setHTML($('queue'), `${img(q.item)}<span>${q.wait ? 'нет места' : S.queue.length > 1 ? 'ещё ' + (S.queue.length - 1) : ''}</span><i></i>`); $('queue').lastChild.style.width = Math.round((1 - q.left / q.time) * 100) + '%'; }
  const r = S.rq[0]; $('study').hidden = !r; $('sci').classList.toggle('hint', !r && !S.creative && has('lab') && ui.sheet !== 'sci');      // лаборатория простаивает: кнопка подсвечена
  if (r) { setHTML($('study'), `${img(techIcon(r))}<span>${TECH[r].n}</span><i></i>`); $('study').lastChild.style.width = studyPct(r) + '%'; }
  const rn = S.ghosts.size ? reachable() : 0; $('raise').hidden = !rn; if (rn) $('raise').textContent = `Построить: ${rn}`;
  for (const [i, g] of gains) if (now - g.t > 1800) gains.delete(i);
  setHTML($('gains'), [...gains].slice(-4).map(([i, g]) => `<div>${img(i)}+${num(g.n)} (${num(S.inv[i] || 0)})</div>`).join(''));
}
$('queue').onclick = () => dropCraft();
function dropCraft() { cancelCraft(S.queue.length - 1); toast('Последний крафт отменён'); }

// ---------- сохранение: в браузере и, если доступно, в аккаунте ----------
// Два мира хранятся отдельно: обычный завод и творческий. В аккаунт уходит только обычный
const KEY = 'fabrio-save', DEVKEY = 'fabrio-creative', shelf = {}; let cloud = null, cloudBusy = false, localOK = true, lastCloud = 0, cloudState = 'wait';
const readLocal = k => { try { return localStorage.getItem(k); } catch { return null; } };
const stamp = s => { try { return JSON.parse(s).at || 0; } catch { return 0; } };
function saveNote() { return S.creative ? 'Творческий мир хранится отдельно и только на этом устройстве. Обычный завод ждёт вас таким, каким вы его оставили.' : cloudState === 'ok' ? 'Игра сохраняется сама: на этом устройстве и в вашем аккаунте.' : localOK ? 'Игра сохраняется сама на этом устройстве.' : 'Этот браузер не даёт сохранять игру. Прогресс пропадёт, если закрыть страницу.'; }
async function save(loud) {
  if (!playing) return; if (duo.on) return duoSave(loud); const s = saveData(), k = S.creative ? DEVKEY : KEY; shelf[k] = s;
  try { localStorage.setItem(k, s); localOK = true; } catch { localOK = false; }
  if (loud) toast(localOK || cloud ? 'Сохранено' : 'Сохранить не получилось');
  if (cloud && !S.creative && !cloudBusy && (loud || Date.now() - lastCloud > 45000)) {
    cloudBusy = true; lastCloud = Date.now();
    // графики остаются на устройстве
    try { const o = JSON.parse(s); delete o.hist; await cloud.set({at: o.at, data: JSON.stringify(o)}); cloudState = 'ok'; } catch { cloudState = 'err'; }
    cloudBusy = false;
  }
}
setInterval(() => save(), 15000);
setInterval(() => { if (playing) tickFeats(); }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', () => save());
shelf[KEY] = readLocal(KEY); shelf[DEVKEY] = readLocal(DEVKEY);
function offer() { const had = shelf[KEY]; $('play').textContent = had ? 'Продолжить' : 'Начать игру'; $('play').disabled = false; $('fresh').hidden = !had; }
(async () => {
  let settled = false; const settle = () => { if (!settled) { settled = true; $('wait').textContent = ''; offer(); } };
  setTimeout(settle, shelf[KEY] ? 2500 : 8000);
  if (!window.claude?.use) return settle();
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id();
    if (!id) return settle();
    const doc = db.doc(`data/users/${id}/save`), snap = await doc.get();
    if (snap.metadata?.fromCache && !snap.exists) return settle();
    const c = snap.exists ? snap.data().data : null, newer = c && stamp(c) > stamp(shelf[KEY]);
    // Если игра уже идёт, а в аккаунте лежит более свежий завод, его не трогаем
    if (playing && !S.creative && newer) { toast('В аккаунте есть более новый завод. Перезагрузите страницу, чтобы открыть его'); return; }
    if (newer) shelf[KEY] = c;
    cloud = doc; cloudState = 'ok';
  } catch { cloudState = 'err'; }
  settle();
})();
$('fresh').onclick = () => { $('start').hidden = true; $('sure').hidden = false; };
$('no').onclick = () => { $('start').hidden = false; $('sure').hidden = true; };
// Старый завод стирается только тогда, когда новый мир уже выбран
const askNew = () => { $('start').hidden = $('sure').hidden = true; $('make').hidden = false; setHTML($('make'), makeHTML() + (draft.open ? '' : '<button id="back">Назад</button>')); $('intro').classList.toggle('gening', draft.open); $('intro').classList.add('making'); if (!draft.open) $('back').onclick = () => { $('make').hidden = true; $('start').hidden = false; $('intro').classList.remove('making'); }; };
$('yes').onclick = askNew;
$('play').onclick = () => shelf[KEY] ? enter(false) : askNew();
$('dev').onclick = () => enter(true);
// Начать показ загруженного или нового мира с чистого листа
function settleIn() {
  closeMap(); closeSheet(); setBuild(null); for (const c of used) { if (c.cv) keepSpare(c.cv); c.cv = null; dropOver(c); } used = []; digJob = null; pace = 1; ptr.clear(); g1 = pinch = null; gains.clear(); $('pops').innerHTML = ''; maxMemo.clear();
  Object.assign(ui, {path: null, mine: null, alarm: null, fire: false, item: null, tech: null, train: null, car: null, remove: false, paste: null, frame: null, print: null});
  camToMe(); $('craft').hidden = !!S.creative; bar();
}
function enter(dev) {
  const k = dev ? DEVKEY : KEY, had = shelf[k]; let ok = false;
  if (had) try { loadData(had); ok = true; } catch (e) { console.error(e); try { localStorage.setItem(k + '-broken', had); } catch {} toast('Сохранение не открылось, начинаем новую карту'); }
  if (!ok) { if (!playing) S.mode = 1; newGame(undefined, dev); }
  playing = true; $('intro').hidden = true; $('hud').hidden = false; settleIn();
  if (dev) toast(ok ? 'Творческий режим' : 'Творческий режим: берите в инвентаре что угодно'); else if (!ok) openSheet('story');
}

// ---------- главный цикл ----------
newGame(7); S.war = false; demo();       // живая сцена за стартовым экраном
function demo() {
  const inv = {...S.inv}; for (const i in ITEMS) S.inv[i] = 500;
  const p = start[0], x = Math.round(p.x), y = Math.round(p.y), P = (t, a, b, d = 0) => { place(t, x + a, y + b, d); return entAt(x + a, y + b); };
  for (let i = -5; i < 7; i++) P('belt', i, 0, 1); for (let i = 0; i < 7; i++) P('belt', 7, i, 2);
  for (let i = -5; i < 4; i += 2) { const a = P('burner_drill', i, -2, 2), b = P('burner_drill', i, 1, 0); for (const e of [a, b]) if (e) put(e, 'coal', 50); }
  for (let i = 1; i < 7; i += 2) { const a = P('burner_inserter', 8, i, 1), f = P('furnace', 9, i - 1); if (a) put(a, 'coal', 5); if (f) put(f, 'coal', 50); }
  S.inv = inv; Object.assign(S.me, freeSpot(x + 4.5, y + 3), {fx: -.6, fy: .8}); S.cam = {x: x + 3, y: y + 1.5, z: Math.max(30, Math.min(52, W / 11))}; for (let i = 0; i < 900; i++) tick();
}
let last = performance.now(), acc = 0, uiT = 0;
// Следующий кадр заказан заранее: если что-то упадёт, игра не застынет
let oops = 0;
// Если кадры идут реже 40 в секунду, картинка становится чуть менее чёткой. Не помогло — возвращаем как было и больше не трогаем
const pacer = {t: 0, n: 0, was: 0, skip: 180, off: false};
function keepPace(ms) {
  if (pacer.off || !playing || ui.map || ms > 250) return; if (pacer.skip > 0) { pacer.skip--; return; }
  pacer.t += ms; if (++pacer.n < 90) return; const avg = pacer.t / pacer.n; pacer.t = pacer.n = 0;
  if (pacer.was) { if (avg > pacer.was * .9) { sharp = pacer.old; pacer.off = true; resize(); return; } pacer.was = 0; }
  if (avg > 25 && dpr > 1.25) { pacer.was = avg; pacer.old = sharp; sharp = Math.max(1.25, dpr - .35); pacer.skip = 20; resize(); }
}
function frame(now) {
  hand = null;
  requestAnimationFrame(frame); keepPace(now - last);
  const dt = Math.min(.25, (now - last) / 1000); last = now; const k = S.creative ? pace : 1, till = now + 40; acc += dt * k;
  if (duo.on) { acc = 0; duoFrame(dt, now); } else for (let i = 0; acc >= DT && i < 8 * k && (i < 8 || performance.now() < till); i++) { tick(); acc -= DT; }
  if (acc > .25 * k) acc = .25 * k;
  if (playing) { onHomeCam(() => moveMe(dt)); digging(dt); combat(dt, now); }
  if (dirty) rebuild();
  if (ui.map) drawBigMap(G, now); else drawWorld(G, W, H, dpr, now, ui); if (playing) guideFrame(G, now);
  if (playing && now - uiT > 200) { uiT = now; hud(now); showMini(now); if (ui.map) mapBar(); hum(true); bugTalk(); speakers(now); bar(); try { drawSheet(); } catch (e) { console.error(e); closeSheet(); if (now - oops > 5000) { oops = now; toast('Окно не открылось из-за ошибки в игре. Остальное работает'); } } }
}
requestAnimationFrame(frame);
