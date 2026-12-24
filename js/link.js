'use strict';
// Связь для игры вдвоём: телефоны соединяются напрямую (WebRTC). Сервер PeerJS только знакомит их по коду.
let peer = null, conn = null, inbox = null, lastWord = 0, pingAt = 0, redial = 0, tries = 0, lock = null;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PRE = 'fabrio-duo-', cleanCode = s => (/[#&]duo=([A-Za-z0-9]+)/.exec(s)?.[1] || s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(v => ABC[v % 32]).join('');
const tell = o => { try { if (conn && conn.open) conn.send(JSON.stringify(o)); } catch (e) { console.warn(e); } };
let libWait = null;
const loadPeer = () => window.Peer ? Promise.resolve() : libWait || (libWait = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/peerjs.js'; s.onload = ok; s.onerror = () => { libWait = null; no(new Error('net')); }; document.head.append(s); }));
const peerConf = () => ({debug: 0, ...(window.DUOTEST || {})});
const NETERR = {'peer-unavailable': 'Такого кода сейчас нет. Проверьте буквы и попросите друга держать игру открытой.', 'browser-incompatible': 'Этот браузер не умеет соединяться напрямую.'};
const netErr = t => NETERR[t] || 'Не получилось соединиться. Проверьте интернет и попробуйте ещё раз.';

function dropLink() { clearTimeout(redial); const c = conn, p = peer; conn = null; peer = null; inbox = null; if (c) { try { if (c.open) c.send('{"bye":1}'); } catch {} setTimeout(() => { try { c.close(); } catch {} }, 150); } if (p) setTimeout(() => p.destroy(), 200); try { lock?.release(); } catch {} lock = null; }
function awakeScreen() { navigator.wakeLock?.request('screen').then(l => { lock = l; }, () => {}); }
document.addEventListener('visibilitychange', () => { if (!duo.on) return; tell({hid: document.hidden ? 1 : 0}); if (!document.hidden) { awakeScreen(); if (duo.host && peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } });

// ---------- хозяин ----------
async function hostDuo() {
  if (duo.stage) return; duo.stage = 'open'; duo.err = ''; duo.host = true; duo.code = newCode(); showApp(true); if (playing) drawSheet(true);
  try { await loadPeer(); } catch { return failDuo('net'); } if (duo.stage === 'open') openHost();
}
function openHost() {
  const p = peer = new Peer(PRE + duo.code, peerConf());
  p.on('open', () => { if (peer !== p || duo.stage !== 'open') return; duo.stage = 'wait'; redrawDuo(); });
  p.on('connection', c => {
    c.on('open', () => {
      if (peer !== p) return c.close(); if (conn && conn.open && performance.now() - lastWord < 6000 && c.metadata?.id !== duo.guest) { c.send('{"full":1}'); setTimeout(() => c.close(), 500); return; }
      const old = conn; conn = c; if (old) try { old.close(); } catch {} duo.guest = c.metadata?.id; lastWord = performance.now(); inbox = null; bindLink(c); duo.stage = 'on'; duo.err = ''; shareWorld(); awakeScreen(); toast('Друг в игре'); closeSheet(); showDuo();
    });
  });
  p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 2000); });
  p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && duo.stage === 'open') { p.destroy(); duo.code = newCode(); openHost(); } else if (duo.stage === 'open') { p.destroy(); failDuo(e.type); } });
}
// ---------- гость ----------
const guestId = () => { try { return localStorage.getItem('fabrio-id') || (() => { const v = newCode() + newCode(); localStorage.setItem('fabrio-id', v); return v; })(); } catch { return duo.anon || (duo.anon = newCode()); } };
async function joinDuo(code) {
  code = cleanCode(code); if (code.length !== 6) { duo.err = 'В коде 6 букв и цифр.'; return redrawDuo(); } if (duo.stage) return; if (playing) save(true);
  duo.stage = 'call'; duo.err = ''; duo.host = false; duo.code = code; tries = 0; redrawDuo(); try { await loadPeer(); } catch { return failDuo('net'); } if (duo.stage === 'call') dial();
}
function dial() {
  const old = peer, p = peer = new Peer(peerConf()); conn = null; inbox = null; if (old) old.destroy(); let done = false;
  const again = t => { if (peer !== p || done) return; done = true; p.destroy(); if (!duo.on && (t || ++tries > 2)) return failDuo(t || 'net'); if (duo.on && ++tries > 40) return endDuo('Связь с другом потеряна'); clearTimeout(redial); redial = setTimeout(() => { if (duo.stage) dial(); }, 2500); };
  const slow = setTimeout(() => again(), 15000);
  p.on('open', () => {
    if (peer !== p) return; const c = p.connect(PRE + duo.code, {reliable: true, serialization: 'raw', metadata: {id: guestId()}});
    c.on('open', () => { clearTimeout(slow); if (peer !== p) return c.close(); conn = c; duo.early = []; tries = 0; done = true; lastWord = performance.now(); bindLink(c); duo.stage = 'on'; duo.wait = 'Получаю завод…'; awakeScreen(); redrawDuo(); showDuo(); });
  });
  p.on('error', e => { clearTimeout(slow); again(e.type === 'peer-unavailable' && !duo.on ? e.type : ''); });
}
function failDuo(t) { dropLink(); duo.stage = ''; duo.host = false; duo.err = netErr(t); redrawDuo(); }

// ---------- сообщения ----------
function bindLink(c) {
  c.on('data', d => { if (c !== conn) return; lastWord = performance.now(); if (typeof d !== 'string') return takePart(d); let o; try { o = JSON.parse(d); } catch { return; } hear(o); });
  c.on('close', () => { if (c === conn) lostLink(); }); c.on('error', () => {});
}
function lostLink() {
  if (!duo.stage) return; conn = null; if (duo.host) { if (duo.on && mates[1].on) pend.push([1, {j: 0}]); duo.stage = 'wait'; duo.wait = ''; showDuo(); return; }
  if (!duo.on) return failDuo('net'); duo.stage = 'call'; duo.wait = 'Связь пропала, подключаюсь снова…'; showDuo(); tries = 0; dial();
}
function hear(o) {
  if (o.p !== undefined) return tell({q: o.p}); if (o.q !== undefined) { const v = performance.now() - o.q; duo.ping = duo.ping ? duo.ping * .7 + v * .3 : v; return showDuo(); }
  if (o.bye) return duo.host ? lostLink() : endDuo('Друг закончил игру'); if (o.full) return failFull(); if (o.hid !== undefined) { duo.wait = o.hid ? duo.host ? '' : 'Друг свернул игру, ждём его' : ''; return showDuo(); }
  if (duo.host) {
    if (o.again !== undefined) { if (o.again === duo.epoch && performance.now() - (duo.shared || -1e9) > 20000) { duo.shared = performance.now(); shareWorld(); } return; }
    if (o.c && o.e === duo.epoch) for (const c of o.c) if (c && typeof c === 'object' && c.j === undefined) pend.push([1, c]); return;
  }
  if (o.world) { inbox = {...o, parts: [], got: 0}; return; }
  if (o.f && o.e === duo.epoch) { for (const l of o.f) feed.push(l); if (o.h) { duo.theirs = o.h; compare(); } } else if (o.f && o.e !== duo.epoch) (duo.early ??= []).push(o);      // такты обогнали сам мир: подождут, пока он откроется
}
function failFull() { dropLink(); duo.stage = ''; duo.err = 'Там уже играют вдвоём.'; redrawDuo(); }
const PART = 15000;
let sending = Promise.resolve();
async function sendWorld(s, seed) {
  const c = conn, e = duo.epoch; const text = new TextEncoder().encode(s), zip = !!window.CompressionStream, hold = []; duo.hold = hold;
  const u = zip ? await pipe(text, new CompressionStream('gzip')) : text; if (c !== conn || e !== duo.epoch) return;
  c.send(JSON.stringify({world: e, size: u.length, zip, seed}));
  for (let i = 0; i < u.length; i += PART) { while (c.dataChannel && c.dataChannel.bufferedAmount > 4e5) await new Promise(r => setTimeout(r, 15)); if (c !== conn || e !== duo.epoch || !c.open) return; c.send(u.slice(i, i + PART).buffer); }
}
async function takePart(d) {
  const q = inbox; if (!q) return; const u = new Uint8Array(d instanceof ArrayBuffer ? d : d.buffer || await d.arrayBuffer()); q.parts.push(u); q.got += u.length; duo.wait = `Получаю завод… ${Math.round(q.got / q.size * 100)}%`; showDuo(); if (q.got < q.size) return;
  inbox = null; duo.opening = q.world; const all = new Uint8Array(q.size); let n = 0; for (const p of q.parts) { all.set(p, n); n += p.length; }
  const s = new TextDecoder().decode(q.zip ? await pipe(all, new DecompressionStream('gzip')) : all); if (duo.opening !== q.world || !duo.stage) return;
  const first = !duo.on, z = first ? 34 : S.cam.z;
  try { openWorld(s, true, q.seed); } catch (e) { console.error(e); return endDuo('Завод друга не открылся. Обновите игру на обоих телефонах'); }
  duo.epoch = q.world; duo.wait = ''; playing = true; $('intro').hidden = true; $('hud').hidden = false; settleIn(); S.cam.z = z; const early = duo.early || []; duo.early = []; duo.opening = 0; for (const o of early) if (o.e === q.world) hear(o); if (first) toast('Вы на заводе друга'); showDuo();
}
function watchLink(now) {
  if (duo.stage !== 'on') return; if (now - pingAt > 2000) { pingAt = now; tell({p: performance.now()}); }
  const quiet = now - lastWord; if (quiet > 12000) { const c = conn; lostLink(); try { c.close(); } catch {} } else if (!duo.host && quiet > 2500 && !duo.wait) { duo.wait = 'Нет связи с другом, ждём…'; duo.dull = true; showDuo(); } else if (duo.dull && quiet < 1000) { duo.dull = false; duo.wait = ''; showDuo(); }
}

// ---------- окно ----------
function showDuo() { const e = $('duo'), t = duo.wait || (duo.on && duo.stage === 'on' ? `Вдвоём${duo.ping ? ` · ${Math.round(duo.ping)} мс` : ''}` : duo.on && duo.host ? 'Жду друга' : ''); e.hidden = !t; e.classList.toggle('bad', !!duo.wait); if (e.textContent !== t) e.textContent = t; }
const redrawDuo = () => { showApp(true); if (playing && ui.sheet === 'menu') drawSheet(true); };
const duoLink = () => location.origin + location.pathname + '#duo=' + duo.code;
function duoHTML() {
  if (!onSite && !duo.test) return '<p>Играть вдвоём можно на сайте игры или в игре со значка на экране «Домой». Здесь, внутри claude.ai, соединение с другим телефоном закрыто.</p>';
  const err = duo.err ? `<p class="no">${duo.err}</p>` : '';
  if (duo.stage === 'open' || duo.stage === 'call') return `<p>${duo.host ? 'Готовлю код…' : 'Соединяюсь с другом…'}</p><div class="row"><button data-app="duo-stop">Отмена</button></div>`;
  if (duo.host && duo.stage === 'wait') return `<p>Отправьте другу ссылку или назовите код:</p><div class="code">${duo.code}</div><div class="row"><button data-app="duo-share" class="go">Отправить ссылку</button><button data-app="duo-stop">${duo.on ? 'Закончить игру вдвоём' : 'Отмена'}</button></div><p class="dim2">Друг открывает ссылку или нажимает «Играть вдвоём» и вводит код. Не закрывайте игру, пока ждёте. Завод хранится у вас.</p>`;
  if (duo.stage === 'on') return `<p class="st ok">Вы играете вдвоём${duo.ping ? `, задержка ${Math.round(duo.ping)} мс` : ''}</p>${duo.host ? `<p class="dim2">Завод сохраняется у вас. Если друг выйдет, он сможет вернуться по тому же коду: ${duo.code}.</p>` : '<p class="dim2">Завод сохраняется у друга. Ваш собственный завод ждёт вас на этом телефоне.</p>'}<div class="row"><button data-app="duo-stop" class="danger">${duo.host ? 'Закончить игру вдвоём' : 'Выйти на свой завод'}</button></div>`;
  return `${err}<p>Двое на одном заводе: у каждого свой персонаж и инвентарь, наука и постройки общие.</p><h3>Позвать друга к себе</h3><button data-app="duo-host" class="go">Открыть мой завод для друга</button><h3>Прийти к другу</h3><input id="dcode" maxlength="80" placeholder="КОД" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="Код друга" value="${safe(duo.typed || '')}"><div class="row"><button data-app="duo-join" class="go">Войти</button></div>`;
}
const duoMenu = () => `<div class="mlist"><button data-a="go" class="go">Продолжить игру</button><button data-page="duo">Игра вдвоём</button><button data-a="stat">Графики производства</button><button data-page="feats">Достижения</button><button data-a="save">Сохранить игру</button>${tall() ? `<button data-a="flip">${flipText()}</button>` : ''}<button data-page="set">Настройки</button><button data-page="help">Как играть</button></div>`;
function duoClick(a) {
  if (a === 'open') { duo.err = ''; if (playing) { ui.page = 'duo'; drawSheet(true); $('body').scrollTop = 0; } else openExtra('duo'); }
  else if (a === 'host') { if (!playing) { if (!shelf[KEY]) { closeExtra(); toast('Сначала начните свой завод, потом позовите друга через меню'); return askNew(); } closeExtra(); enter(false); openSheet('menu'); ui.page = 'duo'; } hostDuo(); }
  else if (a === 'join') { duo.typed = cleanCode($('dcode').value); joinDuo(duo.typed); }
  else if (a === 'share') { const url = duoLink(); if (navigator.share) navigator.share({title: 'Фабрио', text: `Строим завод вдвоём. Код: ${duo.code}`, url}).catch(() => {}); else navigator.clipboard.writeText(url).then(() => toast('Ссылка скопирована'), () => toast('Код: ' + duo.code)); }
  else if (a === 'stop') { if (duo.on) { closeSheet(); endDuo(duo.host ? 'Игра вдвоём закончена' : ''); } else { dropLink(); duo.stage = ''; duo.host = false; redrawDuo(); } }
}
// Пришли по ссылке друга
function byLink() { const m = /[#&]duo=([A-Za-z0-9]+)/.exec(location.hash); if (!m || playing) return; duo.typed = cleanCode(m[1]); history.replaceState(null, '', location.pathname + location.search); openExtra('duo'); }
$('toduo').hidden = !onSite && !duo.test; addEventListener('hashchange', byLink); byLink();
try { const s = sessionStorage.getItem('fabrio-said'); if (s) { sessionStorage.removeItem('fabrio-said'); toast(s); } } catch {}
