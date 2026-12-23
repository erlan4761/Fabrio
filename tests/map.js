// Карта на весь экран настоящими касаниями: открыть, сдвинуть, приблизить, скопировать участок, поставить чертёж, закрыть.
// Нужен playwright и сервер в папке игры: python3 -m http.server 8123, потом node tests/map.js
const {chromium} = require('playwright');
(async () => {
  let bad = 0; const b = await chromium.launch(), SHOT = process.env.SHOT;
  await Promise.all([[390, 844, 0], [844, 390, 0], [320, 568, 0], [390, 844, 1]].map(async ([w, h, turn]) => {
    const name = `${w}x${h}${turn ? ' боком' : ''}`, ok = (v, t) => { if (!v) { bad++; console.log('FAIL', name, t); } };
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1}), p = await c.newPage(); p.on('pageerror', e => ok(0, e.message));
    if (turn) await p.addInitScript(() => localStorage.setItem('fabrio-turn', '1'));
    await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700); const cdp = await c.newCDPSession(p);
    const real = (x, y) => turn ? [w - y, x] : [x, y], send = (type, l) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: l.map(([x, y], id) => { [x, y] = real(x, y); return {x, y, id}; })});
    const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}-${w}x${h}${turn ? 't' : ''}-${n}.png`}); }, look = () => p.evaluate(() => ({map: !!ui.map, x: S.cam.x, y: S.cam.y, z: S.cam.z, g: S.ghosts.size, W, H}));
    const drag = async (a, d) => { await send('touchStart', [a]); for (let k = 1; k < 7; k++) await send('touchMove', [[a[0] + (d[0] - a[0]) * k / 6, a[1] + (d[1] - a[1]) * k / 6]]); await send('touchEnd', []); await p.waitForTimeout(60); };
    await p.evaluate(() => { enter(false); closeSheet(); for (let j = -5; j < 6; j++) for (let i = -5; i < 6; i++) S.seen.add(K(i, j)); demo(); S.cam.x = S.me.x; S.cam.y = S.me.y; S.cam.z = 36; }); await p.waitForTimeout(300);
    const s0 = await look(); await p.tap('#mini'); await p.waitForTimeout(900); const s1 = await look(); ok(s1.map && s1.z < 11, 'карта не открылась'); await shot('1-map');
    const m = [s1.W / 2, s1.H / 2]; await drag(m, [m[0] + 60, m[1] + 40]); const s2 = await look(); ok(Math.abs(s1.x - s2.x - 60 / s1.z) < 12 && s2.x < s1.x - 20, 'карта не двигается');
    await send('touchStart', [[m[0] - 20, m[1]], [m[0] + 20, m[1]]]); for (let k = 1; k < 9; k++) await send('touchMove', [[m[0] - 20 - k * 10, m[1]], [m[0] + 20 + k * 10, m[1]]]); await send('touchEnd', []); const s3 = await look(); ok(s3.z > s2.z * 3, 'пальцы не меняют масштаб');
    await p.tap('[data-mp=out]'); ok((await look()).z < s3.z, 'кнопка «дальше» не работает');
    // Обвести завод и поставить копию правее на схеме
    await p.tap('[data-mp=me]'); await p.evaluate(() => { S.cam.z = 8; }); await p.tap('[data-mp=plans]'); await p.waitForTimeout(250); ok(await p.evaluate(() => ui.map && ui.sheet === 'plans'), 'чертежи не открылись над картой'); await shot('2-plans'); await p.tap('[data-a=grab]');
    await p.evaluate(() => { const l = S.ents, x = (Math.min(...l.map(e => e.x)) + Math.max(...l.map(e => e.x))) / 2, y = (Math.min(...l.map(e => e.y)) + Math.max(...l.map(e => e.y))) / 2; S.cam.x = x; S.cam.y = y; });
    await drag([m[0] - 80, m[1] - 65], [m[0] + 85, m[1] + 65]); ok(await p.evaluate(() => ui.print && ui.map), 'участок не скопирован на карте');
    await p.evaluate(() => { let best = 1e9; for (let j = -60; j < 60; j += 4) for (let i = -60; i < 60; i += 4) { if (Math.hypot(i, j) < 35) continue; const x = Math.round(S.me.x) + i, y = Math.round(S.me.y) + j, n = ui.print.l.filter(e => cantPlace(e.type, x + e.x, y + e.y, e.d)).length + Math.hypot(i, j) / 1e3; if (n < best) { best = n; S.cam.x = x + ui.print.w / 2; S.cam.y = y + ui.print.h / 2; } } S.cam.z = 7; });
    await send('touchStart', [m]); await p.waitForTimeout(150); await shot('3-print'); await send('touchEnd', []); await p.waitForTimeout(300); const s4 = await look(); ok(s4.g > 5, 'чертёж не встал: ' + s4.g); await shot('4-ghosts');
    await p.tap('#stop'); await p.tap('[data-mp=undo]'); ok((await look()).g === 0, 'чертёж не отменился'); await p.evaluate(() => { S.cam.z = 24; }); await p.waitForTimeout(400); await shot('5-real');
    const sv = await p.evaluate(() => JSON.parse(onHomeCam(saveData)).cam); ok(sv.z === s0.z, 'в сохранение попала камера карты');
    await p.evaluate(() => { S.cam.x = 32 * 9; S.cam.y = 0; }); const far = await p.evaluate(() => { usePrint({w: 1, h: 1, l: [{type: 'belt', x: 0, y: 0, d: 0}]}); printDown(32 * 9, 0); const n = S.ghosts.size; setBuild(null); return n; }); ok(far === 0, 'чертёж встал в неоткрытой местности');
    await p.tap('#mapx'); const s5 = await look(); ok(!s5.map && Math.abs(s5.x - s0.x) < 1 && s5.z === s0.z, 'камера игры не вернулась');
    const found = await p.evaluate(() => { openSheet('plans'); ui.page = 'book'; bookClick({ba: 'find'}); bookClick({ba: 'show'}); const [x, y, w, h] = boxOnMap('gear'), r = ui.map && !ui.sheet && Math.hypot(S.cam.x - x - w / 2, S.cam.y - y - h / 2) < 1; closeMap(); return r; }); ok(found, 'книга не показала место завода на карте');
    ok(await p.evaluate(() => { openMap(); events.died(); return !ui.map && S.cam.z >= 11 && !document.documentElement.classList.contains('mapped'); }), 'после гибели карта осталась открытой');
  }));
  console.log(bad ? `есть ошибки: ${bad}` : 'ok   карта на весь экран'); await b.close(); process.exit(bad ? 1 : 0);
})();
