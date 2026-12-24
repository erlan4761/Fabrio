// Поиск руды на карте: запас залежи по касанию, все залежи выбранной руды, список, нефть, скрытая местность.
// Нужен playwright и сервер в папке игры: python3 -m http.server 8123, потом node tests/find.js
const {chromium} = require('playwright');
(async () => {
  let bad = 0; const b = await chromium.launch(), SHOT = process.env.SHOT;
  await Promise.all([[390, 844, 0], [844, 390, 0], [320, 568, 0], [390, 844, 1]].map(async ([w, h, turn]) => {
    const name = `${w}x${h}${turn ? ' боком' : ''}`, ok = (v, t) => { if (!v) { bad++; console.log('FAIL', name, t); } };
    const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1}), p = await c.newPage(); p.on('pageerror', e => ok(0, e.message));
    if (turn) await p.addInitScript(() => localStorage.setItem('fabrio-turn', '1'));
    await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700);
    const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}-${w}x${h}${turn ? 't' : ''}-${n}.png`}); }, ready = () => p.waitForFunction(() => ui.map && ui.map.lodes, null, {timeout: 60000});
    const tap = async (x, y) => { const [X, Y] = await p.evaluate(([x, y]) => [W / 2 + (x - S.cam.x) * S.cam.z, H / 2 + (y - S.cam.y) * S.cam.z], [x, y]); await p.touchscreen.tap(...(turn ? [w - Y, X] : [X, Y])); await p.waitForTimeout(120); };
    await p.evaluate(() => { newGame(777, false, {}); enter(false); closeSheet(); for (let j = -7; j < 7; j++) for (let i = -7; i < 7; i++) S.seen.add(K(i, j)); openMap(0, 0, 3); }); await ready();
    // Сумма по залежам равна сумме по клеткам открытых участков
    ok(await p.evaluate(() => { const a = {}, l = {}; for (const k of S.seen) { const c = chunks.get(k); for (let n = 0; n < CH * CH; n++) if (c.ore[n]) a[c.ore[n]] = (a[c.ore[n]] || 0) + c.amt[n]; } for (const d of ui.map.lodes.list) if (d.o !== OIL) l[d.o] = (l[d.o] || 0) + d.n; return Object.keys(a).length >= 4 && Object.keys(a).every(o => a[o] === l[o]); }), 'запасы не сходятся с клетками');
    // Касание стартовой залежи угля и пустого места
    const [x, y] = await p.evaluate(() => { const s = start.find(q => q.t === 3); return [s.x, s.y]; }); await tap(x, y);
    ok(await p.evaluate(() => { const d = pickedLode(ui.map); return d && d.o === 3 && d.n > 1000; }), 'касание не показало запас угля'); await shot('1-tap');
    const [ex, ey] = await p.evaluate(() => { for (let r = 12; r < 60; r++) for (let a = 0; a < 6.28; a += .2) { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.abs(x) < 45 && Math.abs(y) < 25 && ui.map.lodes.list.every(d => Math.hypot(d.x - x, d.y - y) > d.r + 10)) return [x, y]; } }); await tap(ex, ey); ok(await p.evaluate(() => !pickedLode(ui.map)), 'подпись не убралась');
    // Поиск угля: подписи, список по расстоянию, переход к залежи
    await p.tap('[data-mp=find]'); await p.waitForTimeout(250); await shot('2-open'); await p.tap('[data-fo="3"]'); await p.waitForTimeout(250); await p.evaluate(() => { S.cam.z = 1.2; }); await p.waitForTimeout(300); await shot('3-coal'); ok(await p.evaluate(() => ui.aim === false && !$('toast').classList.contains('on')), 'выбор руды включил прицел');
    ok(await p.evaluate(() => { const l = ui.map.rows; return l.length > 1 && l.every((d, k) => d.o === 3 && (!k || farOf(l[k - 1]) <= farOf(d))) && document.querySelectorAll('[data-fl]').length === l.length; }), 'список угля неверный');
    ok(await p.evaluate(() => { const r = $('mapfind').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }), 'окно поиска не помещается');
    await p.tap('[data-fl="1"]'); await p.waitForTimeout(250); ok(await p.evaluate(() => { const d = ui.map.rows[1]; return pickedLode(ui.map) === d && Math.hypot(S.cam.x - d.x, S.cam.y - d.y) < .01; }), 'карта не перешла к залежи'); await shot('4-go');
    // Добыча уменьшает запас при следующем подсчёте
    ok(await p.evaluate(async () => { const s = start.find(q => q.t === 3), k = lumpKey(3, Math.floor(s.x), Math.floor(s.y)), n = ui.map.lodes.at.get(k).n; for (let i = 0; i < 50; i++) mineTile(Math.floor(s.x), Math.floor(s.y)); await new Promise(r => setTimeout(r, 4500)); return ui.map.lodes.at.get(k).n === n - 50; }), 'запас не уменьшился после добычи');
    await p.tap('[data-fo="6"]'); await p.evaluate(() => { S.cam.x = S.cam.y = 0; S.cam.z = 1.2; }); await p.waitForTimeout(300); await shot('5-oil'); ok(await p.evaluate(() => ui.map.rows.length > 0 && ui.map.rows.every(d => d.o === OIL && d.n > 0)), 'нефть не нашлась');
    await p.tap('[data-fo="3"]'); await p.evaluate(() => { const s = start.find(q => q.t === 3); Object.assign(S.cam, {x: s.x, y: s.y, z: 20}); }); await p.waitForTimeout(900); await tap(x, y); await shot('6-real'); ok(await p.evaluate(() => pickedLode(ui.map)?.o === 3), 'в крупном виде запас не показан');
    // Неоткрытое не выдаётся
    ok(await p.evaluate(() => ui.map.lodes.list.every(d => seenAt(d.x, d.y) || d.r > 8)), 'видны залежи с неоткрытой местности');
    await p.tap('[data-mp=find]'); await p.waitForTimeout(250); ok(await p.evaluate(() => $('mapfind').hidden && !$('maplegend').hidden), 'поиск не закрылся');
    if (w === 390 && !turn) console.log('     кадр подсчёта, самый долгий, мс:', await p.evaluate(() => { for (let j = -40; j < 40; j++) for (let i = -40; i < 40; i++) S.seen.add(K(i, j)); const M = {}; let m = 0, n = 0; const a = performance.now(); while (!M.lodes) { const t = performance.now(); seekStep(M, 0); m = Math.max(m, performance.now() - t); n++; } const all = performance.now() - a; M.lodesAt = -9e9; const q = performance.now(); while (M.lodesAt < 0) seekStep(M, 9e9); return `${m.toFixed(1)}; 6400 участков: первый раз ${Math.round(all)} мс за ${n} кадров, повтор ${Math.round(performance.now() - q)} мс`; }));
  }));
  console.log(bad ? `есть ошибки: ${bad}` : 'ok   поиск руды'); await b.close(); process.exit(bad ? 1 : 0);
})();
