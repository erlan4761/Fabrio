// Камера прикреплена к персонажу: ни палец, ни колесо, ни окна её не сдвигают.
// Нужен playwright и сервер в папке игры: python3 -m http.server 8123, потом node tests/camera.js
const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1}), p = await c.newPage(); let bad = 0;
  const ok = (v, t) => { console.log((v ? 'ok   ' : 'FAIL ') + t); if (!v) bad++; };
  p.on('pageerror', e => ok(false, e.message));
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700);
  const cdp = await c.newCDPSession(p), touch = (type, ...l) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: l.map(([x, y], id) => ({x, y, id}))}), rest = () => p.waitForTimeout(150);
  await p.tap('#play'); await rest(); await p.tap('[data-mk="0"]').catch(() => {}); await p.tap('[data-a=go]'); await rest();
  await p.evaluate(() => { S.guide = false; S.war = false; closeSheet(); }); await rest();
  const off = () => p.evaluate(() => Math.hypot(S.cam.x - S.me.x, S.cam.y - S.me.y)), zoom = () => p.evaluate(() => S.cam.z), at = () => p.evaluate(() => [S.me.x, S.me.y]);
  await touch('touchStart', [200, 300]); for (let k = 1; k < 9; k++) await touch('touchMove', [200 + k * 18, 300 + k * 10]); ok(await off() < .01, 'один палец не сдвигает камеру'); await touch('touchEnd'); await rest(); ok(await off() < .01, 'и после отпускания тоже');
  let z = await zoom(); await touch('touchStart', [120, 300], [220, 300]); for (let k = 1; k < 9; k++) await touch('touchMove', [120 + k * 6, 300 + k * 9], [220 + k * 12, 300 + k * 9]); await rest(); ok(await off() < .01, 'два пальца не сдвигают камеру'); ok(await zoom() > z * 1.2, 'два пальца меняют масштаб'); await touch('touchEnd'); await rest();
  z = await zoom(); await p.mouse.move(60, 250); await p.mouse.wheel(0, 300); await rest(); ok(await zoom() < z && await off() < .01, 'колесо меняет масштаб вокруг персонажа');
  const j = await p.evaluate(() => { const r = $('joy').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), was = await at(); let far = 0;
  for (const [dx, dy] of [[50, 0], [-50, 0], [0, 50], [0, -50]]) { await touch('touchStart', j); await touch('touchMove', [j[0] + dx, j[1] + dy]); for (let k = 0; k < 4; k++) { await p.waitForTimeout(80); far = Math.max(far, await off()); } if (dx === 50) { const q = await at(); ok(Math.hypot(q[0] - was[0], q[1] - was[1]) > .5, 'персонаж идёт'); } await touch('touchEnd'); }
  ok(far < .01, 'на ходу камера не отстаёт');
  await p.evaluate(() => { const [x, y] = [Math.floor(S.me.x), Math.floor(S.me.y)]; S.inv.chest = 1; for (let r = 1; r < 9; r++) for (const d of [-1, 0, 1]) if (S.inv.chest && !entAt(x + d, y + r)) place('chest', x + d, y + r, 0); openEnt(S.ents.find(e => e.type === 'chest')); }); await rest(); ok(await off() < .01, 'окно постройки не сдвигает камеру'); await p.evaluate(() => closeSheet());
  ok(await p.evaluate(() => { ui.alarm = {x: S.me.x + 50, y: S.me.y, t: performance.now()}; $('alarm').onclick(); const far = !!ui.map && Math.round(S.cam.x - S.me.x) === 50; closeMap(); return far; }), 'тревога открывает карту на месте атаки'); await rest(); ok(await off() < .01, 'после закрытия карты камера снова на персонаже');
  console.log(bad ? `есть ошибки: ${bad}` : 'ошибок нет'); await b.close(); process.exit(bad ? 1 : 0);
})();
