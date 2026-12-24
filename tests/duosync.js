// Одинаково ли считают мир два браузера: большой завод из книги, жуки, роботы и действия двух игроков.
// node tests/duosync.js [минут игры]; нужны playwright и сервер: python3 -m http.server 8123
const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(), page = async () => { const p = await b.newPage({viewport: {width: 390, height: 844}}); await p.addInitScript(() => { window.DUOTEST = {}; }); p.on('pageerror', e => console.log('FAIL', e.message)); p.on('console', m => m.type() === 'error' && console.log('     ', m.text().slice(0, 400))); await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(400); return p; };
  const [A, B] = await Promise.all([page(), page()]);
  const made = await A.evaluate(() => {      // первая страница уже поиграла и построила завод
    requestAnimationFrame = () => 0; newGame(11, false); playing = true; S.war = true; S.inv = {}; for (const i in ITEMS) if (!ITEMS[i].dev) S.inv[i] = 9000; for (const t in TECH) if (!endless(t)) S.tech[t] = true; S.goal = GOALS.length;
    for (let r = 0; r < 400 && !S.base; r += 40) S.base = findBase(S.me.x + r, S.me.y); S.inv.landfill = 1e5; for (const id of FACTORY) layPage(id); let n = 0; REACH = 1e5;
    for (const g of [...S.ghosts.values()]) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (tile(g.x + i, g.y + j).tree) cut(g.x + i, g.y + j); if (!doPlace(g.type, g.x, g.y, g.d)) { finish(g); n++; } }
    S.ghosts.clear(); for (const e of S.ents) { for (const i of ['coal', 'iron_plate', 'mag', 'circuit', 'gear', 'copper_plate', 'red', 'green', 'uranium']) if (ITEMS[i] && KD(e.type) !== 'chest' && room(e, i, true) > 0) put(e, i, Math.min(20, room(e, i, true))); if (e.type === 'roboport') e.bag = {build_bot: 20, logi_bot: 20, repair: 10}; }
    REACH = 10; S.rq = ['mining_inf']; for (let i = 0; i < 2000; i++) tick(); swarm(1, 30); for (let i = 0; i < 300; i++) tick(); S.wants = {gear: 60}; S.inv.gear = 5; S.friend = null; return {ents: n, foes: S.foes.length, kinds: new Set(S.ents.map(e => e.type)).size, s: saveData()};
  });
  console.log(`     построек ${made.ents}, видов ${made.kinds}, жуков ${made.foes}, сохранение ${Math.round(made.s.length / 1024)} КБ`);
  const start = ([s, host]) => { requestAnimationFrame = () => 0; duo.host = host; playing = true; $('intro').hidden = true; openWorld(s, true, 777); }; await Promise.all([A.evaluate(start, [made.s, true]), B.evaluate(start, [made.s, false])]);
  const run = async n => { const r = p => p.evaluate(n => {
    const cmd = (k, n, a, u) => [k, {n, a, u, i: 0}], bug = []; let ms = 0; storeFarm = () => {}; compare = () => {};
    // одинаковый для обоих сценарий, свои кости
    window.sd ??= 5; const rd = m => { sd = Math.imul(sd, 1103515245) + 12345 & 0x7fffffff; return (sd >> 8) % m; };
    for (let i = 0; i < n; i++) {
      const l = [], T = duo.t; if (T % 3 === 0) for (const k of [0, 1]) { const m = mates[k]; const o = window['w' + k] ??= {x: 0, y: 0}; o.x = (k ? 1 : -1) * Math.sin(T / 200) * 12; o.y = Math.cos(T / 170) * 9; l.push([k, {m: [r3(o.x), r3(o.y), 1, 0, 1, T / 9, m.jump || 0]}]); }
      if (T % 7 === 0) { const k = rd(2), x = rd(30) - 15, y = rd(24) - 12, t = ['belt', 'pole', 'inserter', 'chest', 'assembler', 'turret', 'burner_drill', 'lamp', 'pipe', 'wall', 'brick', 'rail', 'spidertron', 'tank_car'][rd(14)]; l.push(cmd(k, rd(4) ? 'putDown' : 'removeOn', rd(4) && 0 || 1 ? [t, x, y, rd(4)] : 0)); if (l.at(-1)[1].n === 'removeOn') l.at(-1)[1].a = [x + .5, y + .5, true]; }
      if (T % 90 === 0) l.push(cmd(rd(2), 'sheetClick', [{c: ['gear', 'belt', 'circuit'][rd(3)], n: '1'}], {sheet: 'bag'})); if (T % 131 === 0) l.push(cmd(rd(2), 'undoLast', [])); if (T % 60 === 0) l.push([rd(2), {k: [rd(3) - 1, rd(3) - 1, rd(2)]}]); if (T % 77 === 0) l.push(cmd(rd(2), 'throwCap', [])); if (T % 211 === 0) l.push(cmd(rd(2), 'rideTap', []));
      if (T % 900 === 5) l.push(cmd(0, 'sheetClick', [{swarm: String(rd(8))}], {sheet: 'menu'})); if (T % 97 === 0) l.push(cmd(rd(2), 'swapGun', [])); if (T === 1500) l.push([1, {j: 0}]); if (T === 1800) l.push([1, {j: 1}]);
      const q = performance.now(); try { step(l); } catch (e) { bug.push(e.stack.slice(0, 300)); } ms += performance.now() - q;
    }
    stepIn(); const s = saveData().replace(/"at":\d{13},/, ''); stepOut(); return {t: duo.t, s, dice, ms: ms / n, bug: [...new Set(bug)].slice(0, 3), kills: S.kills, foes: S.foes.length, me: mates.map(m => m.deaths)};
  }, n); return Promise.all([r(A), r(B)]); };
  let bad = 0; const total = (+process.argv[2] || 3) * 1800; for (let t = 0; t < total; t += 300) {
    const [x, y] = await run(300); for (const e of [...x.bug, ...y.bug]) { bad++; console.log('FAIL', e); }
    if (x.s !== y.s || x.dice !== y.dice) { bad++; const p = JSON.parse(x.s), q = JSON.parse(y.s), d = []; const cmp = (a, b, w) => { if (d.length > 8) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) cmp(a[k], b[k], w + '.' + k); } else if (a !== b) d.push(`${w}: ${JSON.stringify(a)?.slice(0, 60)} / ${JSON.stringify(b)?.slice(0, 60)}`); }; cmp(p, q, ''); console.log(`FAIL к такту ${x.t} миры разошлись; кости ${x.dice === y.dice ? 'те же' : 'разные'}\n      ${d.join('\n      ')}`); break; }
    if (t + 300 >= total) console.log(`ok   ${x.t} тактов одинаковы, такт ${x.ms.toFixed(2)} мс, убито ${x.kills}, жуков ${x.foes}`);
  }
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
