'use strict';
// Окно книги чертежей, разметка завода на карте и окно переноса из Factorio
const PAGEICON = {mine: 'drill', smelter: 'furnace', steam: 'engine', labs: 'lab', gear: 'gear', circuit: 'circuit', mall1: 'belt', red: 'red', green: 'green', mall2: 'assembler2', engine: 'engine_unit', oil: 'refinery', adv: 'adv_circuit', blue: 'blue', circuit2: 'circuit', purple: 'purple', robot: 'robot_frame', proc: 'proc_unit', lds: 'lds', yellow: 'yellow', bots: 'build_bot', fuel: 'rocket_fuel', silo: 'silo', black: 'black', sun: 'solar', guard: 'turret', beton: 'concrete'};
const inPlan = id => id === 'labs' || FACTORY.includes(id);
// Сколько страницы уже построено по разметке, от 0 до 1. Считается не чаще раза в секунду
let doneOf = {base: null, at: 0, m: {}, l: {}};
function pageDone(id) {
  if (!S.base || !inPlan(id)) return 0; const now = performance.now(); if (doneOf.base !== S.base) doneOf = {base: S.base, at: now, m: {}, l: {}}; if (now - doneOf.at > 1000) { doneOf.at = now; doneOf.m = {}; }
  if (doneOf.m[id] === undefined) { const q = doneOf.l[id] = doneOf.l[id] || planned(id); let n = 0; for (const e of q.p.l) { const o = entAt(q.x + e.x, q.y + e.y); if (o && KD(o.type) === KD(e.type) && o.x === q.x + e.x && o.y === q.y + e.y) n++; } doneOf.m[id] = n / q.p.l.length; } return doneOf.m[id];
}
const pageState = id => { const v = pageDone(id); return v > .995 ? '<span class="ok">построено</span>' : v > 0 ? `<span class="dim2">построено ${Math.max(1, Math.floor(v * 100))}%</span>` : ''; };

// ---------- картинка страницы ----------
function drawMark(g, q, ox, oy, s = 1.5) { const x = ox + q.x + .5 - DX[q.d] * 1.4, y = oy + q.y + .5 - DY[q.d] * 1.4; circ(g, x, y, s * .56, '#14201d'); circ(g, x, y, s * .5, '#f2c33c'); g.drawImage(itemIcon(q.i), x - s * .4, y - s * .4, s * .8, s * .8); }
const bookPics = new Map();
function bookPic(p) {
  if (bookPics.has(p)) return bookPics.get(p); const m = 2.5, W = 680, z = Math.min(W / (p.w + m * 2), 900 / (p.h + m * 2), 44), c = canvas(Math.ceil((p.w + m * 2) * z), Math.ceil((p.h + m * 2) * z)), g = c.getContext('2d'); g.setTransform(z, 0, 0, z, m * z, m * z);
  g.fillStyle = '#26352f'; g.fillRect(-m, -m, p.w + m * 2, p.h + m * 2); drawPlan(g, p.l, 0, 0, .95); for (const q of p.ins || []) drawMark(g, q, 0, 0, 2.4); const u = c.toDataURL(); bookPics.set(p, u); return u;
}

// ---------- окно ----------
function bookHTML() {
  if (ui.page === 'imp') return `<p>Скопируйте в Factorio или на сайте с чертежами строку, которая начинается с нуля, и вставьте сюда. Подходят и отдельные чертежи, и книги.</p><textarea id="fstr" rows="5" placeholder="0eNq..." autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Строка чертежа"></textarea>${ui.impErr ? `<p class="no">${safe(ui.impErr)}</p>` : ''}<div class="row"><button data-ba="read" class="go">Прочитать</button><button data-page="">Назад</button></div><p class="dim2">Рельсы, поезда, береговые насосы, модули и провода логической сети не переносятся: добавьте их сами.</p>`;
  if (ui.page === 'imps') return `<p class="dim2">Нажмите на картинку, чтобы поставить. Понравившийся чертёж можно потом сохранить кнопкой внизу.</p>${(ui.imp || []).slice(0, 40).map((p, k) => `<div class="rec"><button class="pic" data-bi="${k}" aria-label="Поставить">${picOf(p)}</button><div class="t"><strong>${safe(p.name || 'Чертёж ' + (k + 1))}</strong><span class="dim2">${p.w} на ${p.h}, построек: ${p.l.length}</span>${p.lost ? `<span class="dim2"><br>Не перенеслось: ${safe(Object.keys(p.lost).slice(0, 6).map(i => i + ' ×' + p.lost[i]).join(', '))}</span>` : ''}</div></div>`).join('')}${(ui.imp || []).length > 40 ? `<p class="dim2">Показаны первые 40 из ${ui.imp.length}.</p>` : ''}<div class="row"><button data-page="imp">Назад</button></div>`;
  if (ui.page === 'bp') {
    const id = ui.bp, p = bookPrint(id), lock = pageLocks(p), plan = inPlan(id) && S.base, ins = [...new Set((p.ins || []).map(q => q.i))];
    return `<p>${PAGES[id][1]}</p><img class="big" src="${bookPic(p)}" alt="">${ins.length ? `<h3>Что подвести</h3><div class="ing">${ins.map(i => `<span>${img(i)}${nameOf(i)}</span>`).join('')}</div>` : ''}
    ${lock.length ? `<h3>Сначала изучите</h3><p class="no">${lock.map(t => TECH[t].n).join(', ')}</p><p class="dim2">Поставить можно и раньше: рецепты включатся сами, когда наука будет готова.</p>` : ''}
    <h3>Что нужно, ${p.l.length} построек</h3>${partsOf(needs(p))}<div class="row">${plan ? '<button data-ba="lay" class="go">Поставить по разметке</button>' : ''}<button data-ba="hand" class="${plan ? '' : 'go'}">Поставить вручную</button><button data-page="book">Назад</button></div>`;
  }
  const row = id => `<button class="rec pagerow" data-bk="${id}"><div class="box">${img(PAGEICON[id])}</div><div class="t"><strong>${PAGES[id][0]}</strong>${pageState(id) || `<span class="dim2">${bookPrint(id).w} на ${bookPrint(id).h}</span>`}</div></button>`;
  return `<p>Готовый завод от первых шестерёнок до ракеты. Страницы ставятся одна за другой и сами соединяются общей шиной из лент.</p>
  <div class="mlist">${S.base ? '<button data-ba="show">Показать место завода</button><button data-ba="find">Выбрать другое место рядом со мной</button>' : '<button data-ba="find" class="go">Найти место для завода</button>'}</div><p class="dim2">${S.base ? 'Место размечено рамками на земле и на карте. Откройте страницу и нажмите «Поставить по разметке».' : 'Игра найдёт рядом ровную землю без воды и разметит, где стоять каждой странице.'}</p>
  ${CHAPTERS.map(([n, l]) => `<h3>${n}</h3>${l.map(row).join('')}`).join('')}<div class="row"><button data-page="">Назад</button></div>`;
}
const BOOKPAGES = {book: 'Книга чертежей', bp: '', imp: 'Чертёж из Factorio', imps: 'Чертежи из Factorio'};
function bookClick(q) {
  const top = () => { $('body').scrollTop = 0; };
  if (q.bk) { ui.bp = q.bk; ui.page = 'bp'; drawSheet(true); top(); return; }
  if (q.bi) return usePrint(ui.imp[+q.bi]);
  if (q.ba === 'read') { const v = $('fstr').value; ui.impErr = ''; importF(v).then(l => { ui.imp = l; if (ui.sheet === 'plans' && ui.page === 'imp') { ui.page = 'imps'; drawSheet(true); top(); } }).catch(e => { ui.impErr = /[а-я]/i.test(e.message) ? e.message : 'Не получилось прочитать строку'; if (ui.sheet === 'plans' && ui.page === 'imp') { drawSheet(true); $('fstr').value = v; } }); return; }
  if (q.ba === 'find') { if (S.base && FACTORY.some(id => pageDone(id) > 0)) return refuse('Завод уже начат. Сначала снесите старые страницы'); const b = findBase(S.me.x, S.me.y); if (!b) return refuse('Рядом нет подходящего места. Отойдите дальше и попробуйте снова'); S.base = b; play('set'); q = {ba: 'show', fresh: 1}; }
  if (q.ba === 'show') { const [x, y, w, h] = boxOnMap('gear'), far = Math.round(Math.hypot(x + w / 2 - S.me.x, y + h / 2 - S.me.y)); let wet = 0; if (q.fresh) for (const id of ['labs', ...FACTORY]) { const v = planned(id); wet += wetUnder(v.p.l, v.x, v.y).length; } openSheet('map'); ui.mapx = x + w / 2 - S.me.x; ui.mapy = y + h / 2 - S.me.y; ui.mapz = .8; drawSheet(true); toast(`Начало завода в ${far} клетках от вас` + (wet ? `. Воды под заводом: ${wet}, столько понадобится насыпи` : '')); return; }
  if (q.ba === 'hand') { usePrint(bookPrint(ui.bp)); S.cam.z = Math.min(S.cam.z, 16); return; }
  if (q.ba === 'lay') {
    const r = layPage(ui.bp); if (r.need) return refuse(`Под страницей вода: нужно насыпи ${r.need}, у вас ${r.have}`); if (!r.n) return refuse(r.no ? 'Здесь мешают другие постройки' : 'Эта страница уже стоит');
    const near = buildNear().n; closeSheet(); play('place'); S.cam.x = r.x + r.p.w / 2; S.cam.y = r.y + r.p.h / 2; S.cam.z = Math.min(S.cam.z, 14); toast(r.n === near ? 'Построено' : `Призраков: ${r.n - near}. Подойдите к ним и нажимайте «Построить», или пусть строят роботы` + (r.no ? `. Не поместилось: ${r.no}` : ''));
  }
}

// ---------- разметка на земле и на карте ----------
let baseBoxes = {base: null, l: []};
function boxesOfBase() { if (baseBoxes.base !== S.base) baseBoxes = {base: S.base, l: S.base ? ['labs', ...FACTORY].map(id => [id, boxOnMap(id)]) : []}; return baseBoxes.l; }
function drawBase(g, x0, y0, x1, y1) {
  if (ui.print && ui.print.ins && ui.sp) for (const q of ui.print.ins) drawMark(g, q, ui.sp[0], ui.sp[1]);
  if (!S.base) return; g.save(); g.lineWidth = .14; g.setLineDash([1, .7]); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [id, [x, y, w, h]] of boxesOfBase()) {
    if (x > x1 || y > y1 || x + w < x0 || y + h < y0) continue; const v = pageDone(id); if (id === 'gear' || id === 'oil') { const q = doneOf.l[id]; if (q) for (const m of q.p.ins) drawMark(g, m, q.x, q.y); }
    if (v > 0) continue; g.strokeStyle = 'rgba(159,208,255,.8)'; g.strokeRect(x, y, w, h); g.fillStyle = 'rgba(200,228,255,.9)'; const n = PAGES[id][0]; g.font = `600 ${Math.min(3, w / n.length * 1.5, h * .4)}px 'Exo 2', sans-serif`; g.fillText(n, x + w / 2, y + h / 2);
  }
  g.restore();
}
function mapBase(g, X, Y, z) { for (const [id, [x, y, w, h]] of boxesOfBase()) { g.strokeStyle = id === 'gear' ? '#ffd34d' : '#9fd0ff'; g.lineWidth = id === 'gear' ? 2 : 1; g.strokeRect(X(x), Y(y), w * z, h * z); } }
