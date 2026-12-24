'use strict';
// Игра как приложение: значок на экране «Домой», работа без интернета (sw.js в корне) и перенос завода между устройствами.
// На claude.ai работать без интернета нельзя, там остаётся только перенос завода.
const app = {state: 'none', pct: 0, reg: null, code: null, err: '', say: '', got: null, busy: false};
const onSite = !window.claude && self === top && /^https?:$/.test(location.protocol);
const asIcon = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;      // открыта со значка
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------- без интернета ----------
const appNote = () => app.state === 'load' ? `Скачиваю игру, чтобы работала без интернета: ${app.pct}%` : app.state === 'ready' ? 'Игра скачана и работает без интернета.' : app.state === 'fail' ? 'Не получилось скачать игру для работы без интернета. Откройте её ещё раз при хорошей связи.' : '';
function appState(s) { app.state = s; showApp(); }
// Новая версия включается только на стартовом экране, чтобы не прервать игру
const newVersion = () => !!(app.reg?.waiting && navigator.serviceWorker.controller);
// Браузер иногда так и держит новую версию в ожидании. Тогда один раз перечитываем страницу: после этого она включается
function applyNew() {
  const w = app.reg.waiting; if (!w || app.asked) return; app.asked = true; w.postMessage('go');
  setTimeout(() => {
    app.asked = false; if (!app.reg.waiting || playing && !app.restart || app.got || $('fpaste')?.value) return;
    try { if (sessionStorage.getItem('fabrio-again')) return; sessionStorage.setItem('fabrio-again', '1'); } catch { return; } location.reload();
  }, 2500);
}
async function startOffline() {
  if (!onSite || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker; let had = !!sw.controller;
  sw.addEventListener('message', e => { if (e.data?.pct !== undefined && !had) { app.pct = e.data.pct; appState('load'); } });
  sw.addEventListener('controllerchange', () => { try { sessionStorage.removeItem('fabrio-again'); } catch {} if (had && (!playing || app.restart)) location.reload(); had = true; });
  try {
    const reg = app.reg = await sw.register('sw.js', {updateViaCache: 'none'});
    const watch = w => w?.addEventListener('statechange', () => {
      if (w.state === 'activated') appState('ready'); else if (w.state === 'redundant' && !reg.active) appState('fail');
      else if (w.state === 'installed' && newVersion() && !playing) applyNew();
    });
    if (reg.active) appState('ready'); else appState('load');
    watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    if (newVersion() && !playing) applyNew();
    let seen = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - seen > 36e5) { seen = Date.now(); reg.update().catch(() => {}); } });
  } catch { appState('fail'); }
  if (asIcon) navigator.storage?.persist?.().catch(() => {});      // просим систему не стирать сохранения
}

// ---------- перенос завода: сохранение сжимается в строку, её копируют и вставляют в другом месте ----------
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const pipe = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
async function packFarm(s) {
  const o = JSON.parse(s); delete o.hist; const u = new TextEncoder().encode(JSON.stringify(o));
  return window.CompressionStream ? 'FABRIO1:' + b64(await pipe(u, new CompressionStream('gzip'))) : 'FABRIO0:' + b64(u);
}
async function readFarm(t) {
  const m = /FABRIO([01]):([A-Za-z0-9+/=\s]+)/.exec(t); if (!m) throw new Error('Это не код завода. Он начинается со слова FABRIO.');
  let s, o; try { const u = Uint8Array.from(atob(m[2].replace(/\s/g, '')), c => c.charCodeAt(0)); s = new TextDecoder().decode(m[1] === '1' ? await pipe(u, new DecompressionStream('gzip')) : u); o = JSON.parse(s); } catch { throw new Error('Код скопирован не целиком. Скопируйте его ещё раз.'); }
  if (o.v !== 1 || !Array.isArray(o.ents) || o.creative) throw new Error('Этот код не подходит к игре.');
  return {s, n: o.ents.length, t: o.t || 0, at: o.at || 0};
}
const farmInfo = (n, t, at) => `построек ${n}, наиграно ${t < 108000 ? Math.max(1, Math.round(t / 1800)) + ' мин' : Math.round(t / 108000) + ' ч'}${at ? ', сохранён ' + new Date(at).toLocaleString('ru', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}) : ''}`;
const myFarm = () => playing && !S.creative ? saveData() : shelf[KEY];
function oldInfo() { try { const o = JSON.parse(myFarm()); return farmInfo(o.ents.length, o.t || 0, o.at || 0); } catch { return ''; } }
function takeFarm(s) {
  if (duo.on) throw new Error('Сначала закончите игру вдвоём.');
  const back = playing ? saveData() : null; if (playing) save(true);
  try { loadData(s); } catch (e) { console.error(e); if (back) loadData(back); else { newGame(7); S.war = false; demo(); } throw new Error('Этот завод не открылся. Прежний остался на месте.'); }
  shelf[KEY] = s; enter(false); save(true); toast('Завод перенесён');
}
function moveHTML() {
  if (app.got) return `<p>Найден завод: ${farmInfo(app.got.n, app.got.t, app.got.at)}.</p>${app.old ? `<p>Он заменит завод, который сейчас на этом устройстве: ${app.old}. Вернуть его будет нельзя.</p>` : ''}<div class="row"><button data-app="drop">Отмена</button><button data-app="take" class="${app.old ? 'danger' : 'go'}">${app.old ? 'Заменить' : 'Открыть завод'}</button></div>`;
  const out = playing || shelf[KEY] ? `<h3>Отсюда</h3><p>Скопируйте код завода, откройте игру в другом месте и вставьте его там на этой же странице.</p>${app.code ? '<button data-app="copy" class="go">Скопировать код завода</button>' : `<p class="dim2">${app.code === '' ? 'Обычного завода здесь пока нет.' : 'Готовлю код…'}</p>`}${app.show ? `<p>Скопировать сам не смог. Выделите весь текст и скопируйте:</p><textarea id="fcode" readonly rows="3">${app.code}</textarea>` : ''}` : '';
  return `${out}<h3>Сюда</h3><p>Скопируйте код завода там, где он сейчас, и вернитесь сюда.</p><textarea id="fpaste" rows="3" placeholder="FABRIO1:…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Код завода"></textarea><p class="no" role="alert">${app.err}</p><div class="row">${onSite && navigator.clipboard?.readText ? '<button data-app="paste" class="go">Вставить из буфера</button>' : ''}<button data-app="read">Проверить код</button></div><p class="dim2">Получится копия: дальше два завода живут отдельно.</p>`;
}
const homeHTML = () => `<ol>${iPhone ? '<li>В Safari нажмите «Поделиться». Если такой кнопки не видно, она под тремя точками рядом с адресом.</li><li>Выберите «На экран “Домой”». Если там есть переключатель «Открыть как веб-приложение», оставьте его включённым.</li><li>Нажмите «Добавить».</li>' : '<li>Откройте меню браузера.</li><li>Выберите «Установить» или «Добавить на главный экран».</li>'}<li>Откройте игру со значка один раз с интернетом и дождитесь надписи, что она скачана.</li></ol>${iPhone ? '<p>У значка своё хранилище. Если вы уже играли здесь, перенесите завод: он сам туда не попадёт.</p>' : ''}`;
function openMove() { app.err = ''; app.got = null; app.show = false; app.code = null; const s = myFarm(); if (!s) app.code = ''; else packFarm(s).then(c => { app.code = c; showApp(true); }, () => { app.code = ''; showApp(true); }); }
async function offerFarm(t) {
  if (app.busy) return; app.busy = true; app.err = '';
  try { app.got = await readFarm(t); app.old = myFarm() ? oldInfo() : ''; } catch (e) { app.err = e.message; }
  app.busy = false; showApp(true);
}
function appClick(a) {
  if (a.startsWith('duo-')) return duoClick(a.slice(4)); if (a === 'copy') { const done = ok => { app.show = !ok; showApp(true); if (ok) toast('Код завода скопирован'); }; try { navigator.clipboard.writeText(app.code).then(() => done(true), () => done(false)); } catch { done(false); } }
  else if (a === 'paste') navigator.clipboard.readText().then(offerFarm, () => { app.err = 'Не получилось прочитать буфер. Вставьте код в поле сами.'; showApp(true); });
  else if (a === 'read') offerFarm($('fpaste').value);
  else if (a === 'drop') { app.got = null; showApp(true); }
  else if (a === 'take') { const g = app.got; app.got = null; try { takeFarm(g.s); closeExtra(); } catch (e) { app.err = e.message; showApp(true); } }
  else if (a === 'new') { save(true); app.restart = true; if (newVersion()) applyNew(); }
  else if (a === 'move' || a === 'home') { if (a === 'move') openMove(); if (playing) { ui.page = a; drawSheet(true); $('body').scrollTop = 0; } else openExtra(a); }
  else if (a === 'back') closeExtra();
}

// ---------- те же страницы на стартовом экране ----------
let extra = '';
function openExtra(p) { extra = p; $('start').hidden = true; $('extra').hidden = false; $('intro').classList.add('making'); showApp(true); }
function closeExtra() { extra = ''; $('extra').hidden = true; $('start').hidden = false; $('intro').classList.remove('making'); }
function showApp(force) {
  if (playing) { if (force && ui.sheet) drawSheet(true); return; }
  $('offline').textContent = appNote();
  if (extra) setHTML($('extra'), `<div class="pagebox">${extra === 'duo' ? duoHTML() : extra === 'move' ? moveHTML() : homeHTML()}</div><button data-app="back">Назад</button>`);
}
const appButtons = () => (onSite || duo.test ? '<button data-app="duo-open">Играть вдвоём</button>' : '') + (newVersion() ? '<button data-app="new" class="go">Обновить игру</button>' : '') + (onSite && !asIcon ? '<button data-app="home">Поставить на экран «Домой»</button>' : '') + '<button data-app="move">Перенести завод</button>';
$('intro').addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (b) appClick(b.dataset.app); });
$('tohome').hidden = !onSite || asIcon; $('tomove').hidden = !onSite;
// iPhone, открыв игру со значка, не сразу знает размер экрана
if (asIcon) for (const t of [100, 400, 1200]) setTimeout(() => { if (innerWidth !== (turned90 ? H : W) || innerHeight !== (turned90 ? W : H)) resize(); }, t);
startOffline();
