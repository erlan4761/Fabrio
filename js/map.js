'use strict';
// Карта на весь экран. Пока она открыта, S.cam служит камерой карты, а камера игры ждёт в ui.map.cam,
// поэтому перетаскивание, масштаб, чертежи и рамка работают на карте теми же функциями, что и в игре.
// Мельче REALZ рисуется схема местности, крупнее - настоящий завод, как в Factorio.
const REALZ = 11, FARZ = .2, NEARZ = 60;
const LEGEND = [['#fff', 'вы'], ['#f0562e', 'обломки'], ['#ff2f5e', 'гнёзда и жуки'], ['#d82814aa', 'дым'], ['#6eff3c', 'уран'], ['#c79be0', 'нефть'], ['#5aa8ff', 'чертёж']];
const seenAt = (x, y) => S.seen.has(polKey(x, y));
function openMap(x = S.me.x, y = S.me.y, z) {      // z: масштаб, если нужен не прежний
  if (leaving()) return; if (ui.map) { closeSheet(); Object.assign(S.cam, {x, y, z: z || S.cam.z}); return; }
  if (ui.build || ui.wire || ui.remove || ui.paste) setBuild(null); closeSheet(); ui.aim = false; ui.path = ui.mine = null; ui.fire = false; joy.x = joy.y = 0; ptr.clear(); g1 = pinch = null;
  ui.map = {cam: S.cam, sig: ''}; S.cam = {x, y, z: z || ui.mapz}; if (ui.print) fitPrint(ui.print); showMap();
}
function closeMap() {
  if (!ui.map) return; if (S.cam.z < NEARZ) ui.mapz = S.cam.z; S.cam = ui.map.cam; ui.map = null; ui.aim = false; ptr.clear(); g1 = pinch = null; ui.ghost = ui.box = ui.sp = null; if (ui.sheet === 'plans') closeSheet(); showMap();
}
function showMap() { document.documentElement.classList.toggle('mapped', !!ui.map); $('mapui').hidden = !ui.map; if (ui.map) mapBar(); showMini(performance.now()); bar(); }
// Маленький чертёж на мелкой карте не разглядеть: приблизить так, чтобы он занял заметную часть экрана
function fitPrint(p) { S.cam.z = Math.max(S.cam.z, Math.min(16, Math.min(W, H) * .3 / Math.max(p.w, p.h))); }
// moveMe двигает камеру игры, а не карты
function onHomeCam(f) { if (!ui.map) return f(); const c = S.cam; S.cam = ui.map.cam; try { return f(); } finally { if (ui.map) { ui.map.cam = S.cam; S.cam = c; } } }
function mapBar() {
  const guns = S.inv.arty_remote > 0 && (has('arty') || S.trains.some(t => t.cars.some(c => c.type === 'arty_wagon')));
  findBar(ui.map);
  setHTML($('mapacts'), `<button data-mp="find" class="${ui.map.seekOn ? 'on' : ''}">Найти руду</button><button data-mp="plans">Чертежи</button><button data-mp="undo" ${undoSteps().length ? '' : 'disabled'}>Отменить</button>${guns ? `<button data-mp="aim" class="${ui.aim === true ? 'on' : ''}">Прицел</button>${S.aims.length ? `<button data-mp="unaim">Снять цели: ${S.aims.length}</button>` : ''}` : ''}${S.inv.spider_remote > 0 ? spiders().map((c, k, l) => `<button data-spi="${c.id}" class="${ui.aim === c.id ? 'on' : ''}">Паукотрон${l.length > 1 ? ' ' + (k + 1) : ''}</button>`).join('') : ''}`);
  $('maplegend').hidden = !$('tools').hidden || !!ui.sheet || !!ui.map.seekOn;
  setHTML($('maplegend'), LEGEND.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('') + (S.war ? `<span>Развитие жуков: ${Math.round(S.evo * 100)}%, убито ${S.kills}, гнёзд уничтожено ${S.hives}</span>` : ''));
}
function clearAims() { S.aims = []; }
$('mapui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !ui.map) return; const q = b.dataset; if (q.fo || q.fl) return;      // кнопки поиска руды: js/find.js
  if (q.mp === 'x') return closeMap(); if (q.mp === 'in' || q.mp === 'out') zoomAt(W / 2, H / 2, S.cam.z * (q.mp === 'in' ? 1.6 : 1 / 1.6));
  else if (q.mp === 'me') { S.cam.x = S.me.x; S.cam.y = S.me.y; } else if (q.mp === 'plans') { if (ui.sheet === 'plans') closeSheet(); else openSheet('plans'); }
  else if (q.mp === 'find') { const M = ui.map; M.seekOn = !M.seekOn; M.find = 0; M.pick = null; M.sig = ''; if (M.seekOn) { setBuild(null); closeSheet(); ui.aim = false; } }
  else if (q.mp === 'undo') undoLast(); else if (q.mp === 'unaim') clearAims();
  else { const id = q.mp === 'aim' ? true : +q.spi, on = ui.aim !== id; setBuild(null); closeSheet(); ui.aim = on && id; if (on) toast(id === true ? 'Нажмите на карту, куда стрелять' : 'Нажмите на карту, куда идти'); }
  mapBar();
});
// Касание карты без сдвига: прицел, паукотрон или подсказка, что здесь находится
function tapMap(x, y) {
  const [a, b] = toTile(x, y); closeSheet();
  if (ui.aim) { const why = ui.aim === true ? aimAt(a, b) : sendSpider(ui.aim, a, b); if (why) refuse(why); else { play('set'); buzz(); } mapBar(); return; }
  const M = ui.map; M.pick = null; M.sig = ''; if (!seenAt(a, b)) return mapBar(); const p = Math.floor(a), q = Math.floor(b), e = entAt(p, q), g = !e && ghostAt(p, q), t = tile(p, q);
  // Бур не закрывает руду под собой, а на мелкой карте залежь важнее построек рядом
  const l = !g && (!e || /^(drill|pumpjack)/.test(KD(e.type)) || S.cam.z < 4) && lodeNear(M, a, b); pickLode(M, l); if (!M.lodes && t.ore) M.pick = lumpKey(t.ore, p, q); mapBar(); if (l && (S.cam.z < REALZ || !t.ore)) return;
  if (e && !l) toast(ITEMS[e.type].n); else if (g) toast('Призрак: ' + ITEMS[g.type].n.toLowerCase()); else if (t.ore) toast(`${ITEMS[ORES[t.ore]].n}: здесь ${t.amt}`);
}
function drawBigMap(g, now) {
  const M = ui.map, c = S.cam; seekStep(M, now);
  if (c.z >= REALZ) {      // настоящий вид, но неоткрытые участки остаются тёмными
    M.sig = ''; drawWorld(g, W, H, dpr, now, ui); const k = c.z * dpr, x0 = c.x - W / 2 / c.z, y0 = c.y - H / 2 / c.z; g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.fillStyle = '#1d2521';
    for (let j = Math.floor(y0 / CH); j * CH < y0 + H / c.z; j++) for (let i = Math.floor(x0 / CH); i * CH < x0 + W / c.z; i++) if (!S.seen.has(K(i, j))) g.fillRect(i * CH - .02, j * CH - .02, CH + .04, CH + .04); drawLodes(g, M); return;
  }
  // Схема перерисовывается, когда что-то сдвинулось, и пять раз в секунду
  const sig = [c.x, c.y, c.z, W, H, dpr, ui.sp, ui.box, ui.print && ui.print.w, S.ghosts.size, M.lodesAt].join(); if (sig === M.sig && now - M.at < 200 && !M.more) return; M.sig = sig; M.at = now;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); M.more = paintMap(g, W, H, c.z, c.x, c.y, 12); g.setTransform(dpr * c.z, 0, 0, dpr * c.z, (W / 2 - c.x * c.z) * dpr, (H / 2 - c.y * c.z) * dpr); const line = 2 / c.z;
  g.strokeStyle = '#ff5a40'; g.lineWidth = line; for (const e of S.ents) if (e.mark) g.strokeRect(e.x, e.y, e.w, e.h);
  if (ui.print && ui.sp) { const [x, y] = ui.sp, l = ui.print.l; for (const e of l) { const [w, h] = dims(e.type, e.d); g.fillStyle = l.length < 500 && cantPlace(e.type, x + e.x, y + e.y, e.d) ? '#ff5a40' : '#9fd0ff'; g.fillRect(x + e.x, y + e.y, w, h); } g.strokeStyle = '#fff'; g.strokeRect(x, y, ui.print.w, ui.print.h); }
  if (ui.box) { const [x, y, u, v] = ui.box, raze = ui.frame === 'raze'; g.fillStyle = raze ? 'rgba(255,80,50,.25)' : 'rgba(90,168,255,.25)'; g.strokeStyle = raze ? '#ff5a40' : '#fff'; g.fillRect(x, y, u - x, v - y); g.strokeRect(x, y, u - x, v - y); }
  drawLodes(g, M);
}
