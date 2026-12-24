// Игра вдвоём в двух настоящих браузерах: node tests/duo.js
// Нужны playwright, npm-пакет peer (NODE_PATH) и сервер в папке игры: python3 -m http.server 8123
const {chromium} = require('playwright'), {PeerServer} = require('peer');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
(async () => {
  const srv = PeerServer({port: 9000, host: '127.0.0.1', path: '/'}), b = await chromium.launch(), page = async n => {
    const c = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), p = await c.newPage(); p.setDefaultTimeout(8000);
    await c.addInitScript(() => { window.DUOTEST = {host: '127.0.0.1', port: 9000, path: '/', secure: false, config: {iceServers: []}}; });
    p.on('pageerror', e => ok(false, n + ': ' + e.message)); p.on('console', m => { if (/error|warning/.test(m.type())) console.log('     ' + n + ':', m.text().slice(0, 300)); }); await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700); return p;
  };
  const A = await page('хозяин'), B = await page('гость'), both = f => Promise.all([A.evaluate(f), B.evaluate(f)]), until = async (p, f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await p.evaluate(f)) return true; await sleep(60); } return false; };
  await A.tap('#play'); await A.waitForTimeout(200); await A.tap('[data-mk="0"]'); await A.waitForTimeout(300);
  await A.evaluate(() => { closeSheet(); for (const i of ['belt', 'inserter', 'pole', 'chest', 'furnace', 'coal', 'car', 'rail', 'iron_ore', 'assembler', 'gear', 'iron_plate', 'burner_drill']) S.inv[i] = 60; for (const t in TECH) if (!endless(t)) S.tech[t] = true; openSheet('menu'); ui.page = 'duo'; drawSheet(true); });
  await A.tap('[data-app=duo-host]'); ok(await until(A, () => duo.stage === 'wait'), 'код получен'); const code = await A.evaluate(() => duo.code);
  if (process.env.SHOT) await A.screenshot({path: process.env.SHOT + '-code.png'});
  await B.tap('#toduo'); await B.fill('#dcode', code.toLowerCase()); if (process.env.SHOT) await B.screenshot({path: process.env.SHOT + '-join.png'}); const t0 = Date.now(); await B.tap('[data-app=duo-join]');
  ok(await until(B, () => duo.on && duo.t > 30), 'друг вошёл, мс: ' + (Date.now() - t0));
  // оба ставят ленты, сундуки, крафтят и ходят
  const place = (p, t, dx, n) => p.evaluate(([t, dx, n]) => { const x = Math.round(S.me.x) + dx, y0 = Math.round(S.me.y) - 3; let k = 0; const r = []; for (let y = y0; y < y0 + 8 && k < n; y++) if (!putDown(t, x, y, 1)) { k++; r.push([x, y]); } return r; }, [t, dx, n]);
  const pa = await place(A, 'chest', 3, 3), pb = await place(B, 'burner_drill', 4, 1); await sleep(400);
  ok(pa.length === 3 && await B.evaluate(l => l.every(([x, y]) => entAt(x, y)?.type === 'chest'), pa), 'постройки хозяина видны другу'); console.log('     друг поставил бур:', JSON.stringify(pb));
  // друг кладёт и забирает из сундука, у хозяина вещи не меняются
  const n0 = await A.evaluate(() => JSON.stringify(S.inv)); await B.evaluate(([x, y]) => { Object.assign(own, freeSpot(x + 1.5, y + .5)); openEnt(entAt(x, y)); }, pa[0]); await sleep(200);
  await B.tap('[data-p=iron_plate]'); await sleep(400); const chest = await A.evaluate(([x, y]) => entAt(x, y).inv.iron_plate, pa[0]); ok(chest === 8, 'друг положил 8 плит: ' + chest); ok(n0 === await A.evaluate(() => JSON.stringify(S.inv)), 'инвентарь хозяина не тронут');
  await B.tap('[data-t=iron_plate]'); await sleep(400); ok(await B.evaluate(() => S.inv.iron_plate) === 8, 'и забрал обратно'); await B.evaluate(() => closeSheet());
  const g0 = await A.evaluate(() => S.inv.gear); await B.evaluate(() => { ui.sheet = 'bag'; sheetClick({c: 'gear', n: '1'}); closeSheet(); }); await A.evaluate(() => { ui.sheet = 'bag'; sheetClick({c: 'gear', n: '2'}); closeSheet(); }); await sleep(2500);
  ok(await B.evaluate(() => S.inv.gear) === 1, 'друг скрафтил себе шестерню'); ok(await A.evaluate(() => S.inv.gear) > g0, 'хозяин скрафтил себе');
  // ходьба: свой персонаж сразу, чужой чуть позже
  await B.evaluate(() => { for (let r = 0; r < 40; r++) { let g = 1; for (let i = 0; i < 9; i++) if (stuck(own.x - i, own.y + r)) g = 0; if (g) { own.y += r; break; } } }); await sleep(100); const x0 = await B.evaluate(() => own.x); await B.keyboard.down('KeyA'); await sleep(900); await B.keyboard.up('KeyA'); await sleep(400); const [x1, xa] = [await B.evaluate(() => own.x), await A.evaluate(() => mates[1].me.x)];
  ok(Math.abs(x1 - x0) > .3 && Math.abs(x1 - xa) < .02, `друг прошёл ${(x1 - x0).toFixed(1)}, у хозяина он там же`);
  // машина у хозяина, друг в неё сесть не может
  await A.evaluate(() => { for (let r = 3; r < 9; r++) for (let q = -5; q < 6; q++) if (!putDown('car', Math.round(own.x) + r, Math.round(own.y) + q, 0)) return; }); await sleep(300); await A.evaluate(() => { const c = S.cars[0]; Object.assign(own, {x: c.x + 1.2, y: c.y + 1.2}); rideTap(); }); await sleep(400);
  ok(await B.evaluate(() => mates[0].drive > 0), 'друг видит, что хозяин за рулём'); await A.evaluate(() => rideTap()); await sleep(300);
  // бой
  await both(() => 0); await A.evaluate(() => sheetClick({a: 'war'})); await sleep(200); await A.evaluate(() => { if (!S.war) sheetClick({a: 'war'}); }); await sleep(300); ok((await both(() => S.war)).every(v => v), 'враги включены у обоих');
  await A.evaluate(() => { ui.sheet = 'menu'; sheetClick({swarm: '0'}); closeSheet(); }); await sleep(300); const f = await both(() => S.foes.length); ok(f[0] === f[1] && f[0] > 0, 'жуки у обоих: ' + f); await B.keyboard.down('Space'); await A.keyboard.down('Space'); await sleep(6000); await B.keyboard.up('Space'); await A.keyboard.up('Space');
  const k = await both(() => [S.kills, S.foes.length]); ok(k[0][0] > 0, 'убито: ' + JSON.stringify(k));
  if (process.env.SHOT) { await B.evaluate(() => Object.assign(own, freeSpot(mates[0].me.x + 1.5, mates[0].me.y))); await sleep(500); await A.screenshot({path: process.env.SHOT + '-host.png'}); await B.screenshot({path: process.env.SHOT + '-guest.png'}); }
  // сверка миров
  await until(B, () => duo.checks >= 1, 20000); const q = await B.evaluate(() => [duo.checks, duo.splits || 0, Math.round(duo.ping), late]); ok(q[0] >= 1 && !q[1], `миры совпали: сверок ${q[0]}, расхождений ${q[1]}, задержка ${q[2]} мс, запас ${q[3]}`);
  if (q[1]) { const [x, y] = (await both(() => duo.dump[450])).map(JSON.parse), d = []; const cmp = (a, b, w) => { if (d.length > 8) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) cmp(a[k], b[k], w + '.' + k); } else if (a !== b) d.push(`${w}: ${JSON.stringify(a)?.slice(0, 80)} / ${JSON.stringify(b)?.slice(0, 80)}`); }; cmp(x, y, ''); console.log('      ' + d.join('\n      ')); }
  // обрыв и возвращение
  const inv = await B.evaluate(() => JSON.stringify(S.inv)); await A.evaluate(() => conn.close()); await sleep(300); ok(await until(B, () => duo.stage === 'on' && !duo.wait, 25000), 'после обрыва связь вернулась'); await sleep(500); ok(inv === await B.evaluate(() => JSON.stringify(S.inv)), 'вещи друга на месте'); ok(await A.evaluate(() => mates[1].on), 'хозяин его видит');
  await B.evaluate(() => duoClick('stop')); await sleep(700); ok(await A.evaluate(() => !mates[1].on), 'друг вышел'); await A.evaluate(() => duoClick('stop')); await sleep(500);
  ok(await A.evaluate(() => { const t = S.t; return !duo.on && !mates && !!S.friend && S.friend.inv.gear === 1 && JSON.parse(localStorage.getItem('fabrio-save')).friend.inv.gear === 1; }), 'хозяин играет дальше один, вещи друга в сохранении'); const t1 = await A.evaluate(() => S.t); await sleep(500); ok(await A.evaluate(() => S.t) > t1, 'время идёт');
  await b.close(); srv.close?.(); console.log(bad ? 'есть ошибки: ' + bad : 'всё в порядке'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
