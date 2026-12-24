'use strict';
// Окна логических сетей: условия, выбор сигнала, число с клавиш, провод в руке, динамик.
const CMPS = Object.keys(TESTS), CALC = Object.keys(MATHS), TONES = [['siren', 'Сирена'], ['bell', 'Колокол'], ['beep', 'Писк'], ['horn', 'Гудок'], ['note', 'Нота']];
SOUNDS.siren = [['tone', {f: [520, 940], d: .42, v: .22, w: 'sawtooth'}], ['tone', {t: .42, f: [940, 520], d: .42, v: .22, w: 'sawtooth'}]]; SOUNDS.bell = [['tone', {f: [1320, 1310], d: .9, v: .26}], ['tone', {f: [2640, 2620], d: .4, v: .1}], ['tone', {f: [3960, 3950], d: .2, v: .06}]];
SOUNDS.beep = [['tone', {f: [1500, 1500], d: .09, v: .2, w: 'square'}], ['tone', {t: .15, f: [1500, 1500], d: .09, v: .2, w: 'square'}]]; SOUNDS.note = [['tone', {f: [440, 440], d: .55, v: .32, w: 'triangle'}], ['tone', {f: [880, 880], d: .3, v: .09}]];
const sgn = n => String(n).replace('-', '−'), big = n => { const a = Math.abs(n); return sgn(a >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + 'Г' : a >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + 'М' : a >= 1e4 ? Math.floor(a / 1000) * Math.sign(n) + 'к' : n); };

// ---------- провод в руке ----------
function setWire(b) { setBuild(null); closeSheet(); ui.wire = b; ui.from = ui.wireTo = null; bar(); }
const wireHint = () => `${ITEMS[ui.wire].n}: ` + (ui.from ? 'теперь нажмите, к чему вести' : 'нажмите постройку, от которой вести');
function wirePlug(x, y) { const [a, b] = toTile(x, y), e = entAt(Math.floor(a), Math.floor(b)); return logicOf(e) ? {e, p: plugOf(e, a, b)} : null; }
function wireTap(x, y) {
  const t = wirePlug(x, y), f = ui.from && !ui.from.e.dead ? ui.from : null; if (!t) { ui.from = null; const [a, b] = toTile(x, y).map(Math.floor); if (entAt(a, b)) refuse('Сюда провод не подключить'); return bar(); } if (farEnt(t.e)) return refuse(FAR);
  if (!f) { ui.from = t; play('tap'); buzz(); } else if (f.e === t.e && f.p === t.p) ui.from = null;
  else { newStep(); const why = doLink(WIRE[ui.wire], f.e, f.p, t.e, t.p); if (why) refuse(why); else { play('place'); buzz(); ui.from = t; } }
  bar();
}

// ---------- окно постройки ----------
const ccOf = e => e.cc || (e.cc = {}), partOf = (e, p, make) => { const c = make ? ccOf(e) : e.cc || {}; return p ? c[p] || (make ? c[p] = {op: '<', b: 0} : {}) : c; };
const sigCell = (v, d, name) => `<button class="sl" data-lg="${d}" aria-label="${name}: ${typeof v === 'number' ? v : v ? sigName(v) : 'не выбрано'}">${typeof v === 'number' ? `<em>${big(v)}</em>` : v ? img(v) : '<em>+</em>'}</button>`;
function condHTML(e, p, name, ok) {
  const q = partOf(e, p); if (p && !q.a) return `<div class="row"><button data-lg="s|${p}|a">${name}…</button></div>`;
  return `<h3>${name}</h3><div class="lgr">${sigCell(q.a, `s|${p}|a`, 'Сигнал')}<button class="lgop" data-lg="o|${p}" aria-label="Сравнение">${q.op || '<'}</button>${sigCell(q.b ?? 0, `b|${p}`, 'С чем сравнить')}<span class="st ${ok ? 'ok' : ''}">${ok === undefined ? 'Нет сети' : ok ? 'Верно' : 'Неверно'}</span>${p ? `<button class="ic" data-lg="x|${p}" aria-label="Убрать условие">${CROSS}</button>` : ''}</div>`;
}
const flag = (k, name, on) => `<button data-lg="t|${k}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${name}</button>`;
function netHTML(sig, name, cls) { const l = Object.keys(sig).sort((a, b) => Math.abs(sig[b]) - Math.abs(sig[a])); return `<div class="lgn"><span class="${cls}">${name}</span>${l.length ? `<div class="chips">${l.slice(0, 24).map(i => `<div class="sl" title="${sigName(i)}">${img(i)}<b>${big(sig[i])}</b></div>`).join('')}</div>` : '<span class="dim2">сигналов нет</span>'}</div>`; }
function wiresHTML(e) {
  if (!e.lw) return ''; const L = logicOf(e), one = p => ['r', 'g'].map(c => e.lw[c][p] ? netHTML(e.lw[c][p].sig, c === 'r' ? 'Красный провод' : 'Зелёный провод', c) : '').join('');
  if (L.two) { const a = one(0), b = one(1); return (a ? `<h3>На входе</h3>${a}` : '') + (b ? `<h3>На выходе</h3>${b}` : ''); } const a = one(0); return a ? `<h3>В проводах</h3>${a}` : '';
}
function logicHTML(e) {
  const L = logicOf(e); if (!L) return ''; const c = e.cc || {}, wired = !!(e.lw && (e.lw.r[0] || e.lw.g[0] || e.lw.r[1] || e.lw.g[1])), k = KD(e.type), comb = isComb(k); let h = '';
  const plug = '<p class="dim2">Возьмите красный или зелёный провод и соедините с другими постройками.</p>';
  if (k === 'arith') h += `<h3>Посчитать</h3><div class="lgr">${sigCell(c.a, 'b||a', 'Первое')}<button class="lgop" data-lg="o|">${c.op || '+'}</button>${sigCell(c.b, 'b||b', 'Второе')}<span>=</span>${sigCell(c.o, 's||o', 'Результат')}</div>`;
  if (k === 'decider') h += condHTML(e, '', 'Если', e.lw && c.a ? judge({op: '<', b: 0, ...c}, sigsAt(e)) || (c.a === WILD.each && !!e.sout) : undefined) + `<h3>То выдать</h3><div class="lgr">${sigCell(c.o, 's||o', 'Результат')}${flag('one', c.one ? 'Единицу' : 'Столько, сколько на входе')}</div>`;
  if (k === 'const_comb') h += `<h3>Сигналы</h3><div class="chips">${(c.l || []).map(([i, n], q) => `<button class="sl" data-lg="c|${q}" aria-label="${sigName(i)}: ${n}">${img(i)}<b>${big(n)}</b></button>`).join('')}${(c.l || []).length < 20 ? '<button data-lg="s||new" aria-label="Добавить сигнал"><b>+</b></button>' : ''}</div><div class="row">${flag('off', c.off ? 'Выключен' : 'Включён', !c.off)}</div>`;
  if (k === 'power_switch') h += `<div class="row"><button data-lg="t|pw" class="${e.pw ? '' : 'go'}" ${e.yes === undefined ? '' : 'disabled'}>${e.pw ? 'Выключить' : 'Включить'}</button></div>`;
  if (wired && L.on) h += condHTML(e, 'on', L.on, judge(c.on, sigsAt(e))); if (wired && L.go) h += condHTML(e, 'go', 'Отпускает поезд, когда', judge(c.go, sigsAt(e)));
  if (k === 'speaker') h += `<h3>Звук</h3><div class="amt even">${TONES.map(([i, n]) => `<button data-lg="v|${i}" class="${(c.tone || 'siren') === i ? 'on' : ''}">${n}</button>`).join('')}</div>${c.tone === 'note' ? `<div class="lgr">${sigCell(c.note, 's||note', 'Высота')}<span>Высота ноты, от 1 до 48</span></div>` : ''}<div class="row">${flag('glob', 'Слышно везде', c.glob)}<button data-lg="w">${c.say ? 'Сообщение: ' + safe(c.say) : 'Сообщение на экран'}</button></div>`;
  if (wired && L.read) h += L.pulse ? `<h3>${L.read}</h3><div class="amt even">${[['Нет', 0], ['Всегда', 1], ['Один раз', 2]].map(([n, v]) => `<button data-lg="r|${v}" class="${(c.read || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div>` : `<div class="row">${flag('read', L.read, c.read)}</div>`;
  const more = []; if (wired && L.flt && BUILD[e.type].electric) more.push(flag('flt', 'Фильтр из сети', c.flt), flag('size', 'Горсть по сигналу S', c.size)); if (wired && L.hue) more.push(flag('hue', 'Цвет из сети', c.hue)); if (wired && e.req) more.push(flag('req', 'Запрос из сети', c.req)); if (wired && L.bots) more.push(flag('bots', c.bots ? 'Сообщает число роботов' : 'Сообщает запасы', c.bots)); if (more.length) h += `<div class="row">${more.join('')}</div>`;
  if (wired && L.auto && !c.req) h += `<p class="dim2">${L.auto}.</p>`; if (L.ln && S.tech.logistic_bots && zoneOf(e)) h += condHTML(e, 'ln', 'Когда в сундуках роботов', e.lnok);
  if (!wired && (comb || k === 'speaker' || k === 'power_switch')) h += plug;
  return h + wiresHTML(e);
}
const safe = t => t.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function logicStatus(e) {
  if (e.stat === 'shut') return ['', KD(e.type) === 'belt' ? 'Стоит по условию сети' : 'Выключено условием сети']; const c = e.cc || {}; if (e.stat === 'power') return null;
  if (e.type === 'const_comb') return c.off ? ['', 'Выключен'] : c.l && c.l.length ? ['ok', 'Выдаёт сигналы: ' + c.l.length] : ['', 'Сигналы не заданы'];
  if (e.type === 'arith' || e.type === 'decider') return !c.o || (e.type === 'decider' && !c.a) ? ['', 'Не настроен'] : e.sout ? ['ok', 'Выдаёт сигналы: ' + Object.keys(e.sout).length] : ['', 'На выходе пусто'];
  if (e.type === 'power_switch') { const [a, b] = e.ends || []; return !a || !b ? ['bad', `Нет столба ${e.d % 2 ? a ? 'снизу' : 'сверху' : a ? 'справа' : 'слева'}`] : e.pw ? ['ok', 'Включён, ток проходит'] : ['', 'Выключен, линия разорвана']; }
  if (e.type === 'speaker') return e.ring ? ['ok', 'Звучит'] : c.on ? ['', 'Молчит, условие неверно'] : ['', 'Задайте условие']; if (e.type === 'lamp' && e.yes === false) return ['', 'Погашена условием сети'];
  if (e.type === 'station' && e.shut) return ['', 'Выключена условием сети, поезда проезжают мимо']; if (e.type === 'signal' && e.shut) return ['bad', 'Красный по условию сети']; return null;
}

// ---------- страницы выбора ----------
// ui.lg = {p: часть настроек, f: поле}. Число набирается кнопками, чтобы не открывать клавиатуру телефона
function logicPage(e) {
  const back = '<div class="row"><button data-page="">Назад</button></div>', q = ui.lg || {}, grid = l => `<div class="deep"><div class="slots8">${l.map(i => `<button class="sl" data-lg="i|${i}" aria-label="${sigName(i)}">${img(i)}</button>`).join('')}</div></div>`;
  if (ui.page === 'lgs') {
    const wild = q.p === 'ln' || q.f === 'b' && e.type !== 'arith' || q.f === 'new' || q.f === 'note' ? [] : e.type === 'arith' ? [WILD.each] : e.type === 'decider' ? q.f === 'a' ? [WILD.each, WILD.any, WILD.every] : e.cc && e.cc.a === WILD.each ? [WILD.each] : [WILD.any, WILD.every] : [WILD.any, WILD.every];
    const num = q.f === 'b' || (q.f === 'a' && e.type === 'arith'), names = {[WILD.each]: 'Каждый: по очереди все сигналы', [WILD.any]: 'Любой: хватит одного', [WILD.every]: q.f === 'o' ? 'Все, что есть на входе' : 'Все: верно для всех сразу'};
    return ['Сигнал', `${num ? '<div class="row"><button data-lg="n" class="go">Обычное число</button></div>' : ''}${wild.length ? `<h3>Особые</h3><div class="mlist">${wild.map(i => `<button class="lgw" data-lg="i|${i}">${img(i)}${names[i]}</button>`).join('')}</div>` : ''}${q.p === 'ln' ? '' : `<h3>Знаки и цвета</h3>${grid(VIRT)}<h3>Жидкости</h3>${grid(Object.keys(FLUIDS))}`}<h3>Предметы</h3>${grid(sigItems())}${back}`];
  }
  if (ui.page === 'lgo') return ['Действие', `<div class="lgk">${(e.type === 'arith' ? CALC : CMPS).map(o => `<button data-lg="p|${o.replace('<', '&lt;').replace('>', '&gt;')}">${{AND: 'И', OR: 'ИЛИ', XOR: 'ИСКЛ. ИЛИ'}[o] || o.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</button>`).join('')}</div>${e.type === 'arith' ? '<p class="dim2">% остаток от деления, ^ степень, &lt;&lt; и &gt;&gt; сдвиг битов.</p>' : ''}${back}`];
  if (ui.page === 'lgt') return ['Сообщение', `<input id="say" maxlength="60" placeholder="Например: кончился уголь" value="${safe((e.cc || {}).say || '')}" enterkeyhint="done"><p class="dim2">Пока динамик звучит, надпись видна на экране. Нажатие на неё покажет, где он стоит.</p><div class="row"><button data-lg="y" class="go">Готово</button></div>`];
  const v = q.v ?? '0', row = q.p === 'c' ? e.cc.l[q.f] : null;
  return ['Число', `<div class="lgv">${row ? img(row[0]) : ''}<strong>${v === '-' ? '−0' : sgn(v)}</strong></div><div class="lgk three">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '±', '0', '⌫'].map(d => `<button data-lg="d|${d}">${d}</button>`).join('')}</div><div class="row"><button data-lg="z" class="go">Готово</button>${row ? '<button data-lg="q">Убрать сигнал</button>' : '<button data-lg="g">Взять сигнал вместо числа</button>'}</div>`];
}
function openNum(v) { ui.lg.v = String(typeof v === 'number' ? v : 0); ui.lg.fresh = 1; ui.page = 'lgn'; }
const LOOKS = ['s', 'b', 'c', 'n', 'g', 'o', 'd', 'w'];      // только листают страницы, постройку не меняют
function logicClick(s, e) {
  const [k, a, b] = s.split('|'), look = LOOKS.includes(k), c = look ? e.cc || {} : ccOf(e), q = ui.lg || {}, go = (p, f) => { ui.lg = {p, f}; $('body').scrollTop = 0; }, done = () => { ui.page = ''; $('body').scrollTop = 0; };
  if (k === 's') { go(a, b); ui.page = 'lgs'; }
  else if (k === 'b') { const f = b || 'b'; go(a, f); const v = partOf(e, a)[f]; if (typeof v === 'number' || v === undefined && f === 'b') openNum(v); else ui.page = 'lgs'; }
  else if (k === 'c') { go('c', +a); openNum(c.l[+a][1]); }
  else if (k === 'n') openNum(partOf(e, q.p)[q.f]); else if (k === 'g') ui.page = 'lgs';
  else if (k === 'o') { go(a, 'op'); ui.page = 'lgo'; } else if (k === 'p') { partOf(e, q.p, true).op = a; done(); }
  else if (k === 'i') {
    if (q.f === 'new') { const l = c.l || (c.l = []); let n = l.findIndex(r => r[0] === a); if (n < 0) n = l.push([a, 1]) - 1; go('c', n); openNum(l[n][1]); } else { partOf(e, q.p, true)[q.f] = a; if (e.type === 'decider' && !c.o && q.f === 'a') c.o = a; if (e.type === 'decider' && (c.a === WILD.each ? c.o === WILD.any || c.o === WILD.every : c.o === WILD.each)) c.o = c.a === WILD.each ? WILD.each : WILD.every; if (c.b === undefined && e.type === 'arith') c.b = 1; if (e.type === 'arith' && !c.o) c.o = a; done(); }
  } else if (k === 'd') { let v = q.fresh && /\d/.test(a) ? '' : q.v; q.fresh = 0; if (a === '⌫') v = v.slice(0, -1); else if (a === '±') v = v[0] === '-' ? v.slice(1) : '-' + v; else v = (v === '0' ? '' : v === '-0' ? '-' : v) + a; q.v = v && v !== '-' ? String(whole(+v)) === v || +v === 0 ? v : String(whole(+v)) : v || '0'; }
  else if (k === 'z') { const n = whole(+q.v || 0); if (q.p === 'c') c.l[q.f][1] = n; else partOf(e, q.p, true)[q.f] = n; done(); }
  else if (k === 'q') { c.l.splice(q.f, 1); done(); } else if (k === 'x') delete c[a]; else if (k === 'v') c.tone = a; else if (k === 'r') { if (+a) c.read = +a; else delete c.read; }
  else if (k === 't') { if (a === 'pw') { e.pw = e.pw ? 0 : 1; play('set'); } else if (c[a]) delete c[a]; else c[a] = 1; }
  else if (k === 'w') ui.page = 'lgt'; else if (k === 'y') { const t = said('say').trim(); if (t) c.say = t; else delete c.say; done(); }
  if (look) return; e.lnok = undefined; if (!Object.keys(c).length) delete e.cc; dirty = true;
}

// ---------- динамики ----------
let callAt = null;
function speakers(now) {
  let n = 0, call = null; for (const e of cirs) if (e.type === 'speaker') {
    const c = e.cc || {}; if (!e.ring) { e.rang = 0; e.last = null; continue; } if (c.say && !call) call = e; if (n++ > 5) continue; const t = c.tone || 'siren', at = c.glob ? [] : [e.x + .5, e.y + .5];
    if (t === 'note') { if (e.last === e.tune) continue; e.last = e.tune; if (e.tune < 1) continue; const f = 130.81 * 2 ** ((Math.min(48, e.tune) - 1) / 12); SOUNDS.note[0][1].f = [f, f]; SOUNDS.note[1][1].f = [f * 2, f * 2]; play('note', ...at); }
    else if (now - (e.rang || 0) > 1300) { e.rang = now; play(t, ...at); }
  }
  callAt = call; const b = $('call'); if (b.hidden !== !call) b.hidden = !call; if (call && b.textContent !== call.cc.say) b.textContent = call.cc.say;
}
$('call').onclick = () => { if (callAt) openMap(callAt.x, callAt.y); };
