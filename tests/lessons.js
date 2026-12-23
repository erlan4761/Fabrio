// Проходит обучение с нуля настоящими касаниями: делает только то, на что указывает стрелка или рамка.
// Нужен playwright и сервер в папке игры: python3 -m http.server 8123, потом node tests/lessons.js [зерно] [ширина] [высота] [управление 1–3]
const {chromium} = require('playwright');
(async () => {
  const [seed, w, h, mode] = [5, 390, 844, 1].map((v, i) => +(process.argv[i + 2] || v));
  const b = await chromium.launch(), c = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: 1}), p = await c.newPage(); let bad = 0; const errs = new Set();
  p.on('pageerror', e => { bad++; errs.add(e.message); }); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { bad++; errs.add(m.text().slice(0, 300)); } });
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700);
  const cdp = await c.newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
  
  await p.tap('#play'); await p.waitForTimeout(150); await p.evaluate(s => { draft.seed = s; }, seed); await p.tap('[data-mk="1"]'); await p.waitForTimeout(200); await p.tap('[data-a=go]'); await p.evaluate(m => { S.mode = m; }, mode);
  const look = () => p.evaluate(() => { guideTick(); guideFrame(G, performance.now()); const T = ui.tip, m = mark.hidden ? null : mark.getBoundingClientRect(), s = T && T.at && !ui.sheet ? toScreen(T.at[0] + T.at[2] / 2, T.at[1] + T.at[3] / 2) : null, q = safeBox();
    const w = T?.walk && !ui.sheet ? wayTo(T.at, performance.now()) : [], n = w[Math.min(w.length - 1, 1)]; return {next: n && toScreen(...n), pos: [S.me.x.toFixed(1), S.me.y.toFixed(1), ...(T?.at || [])].join(' '), box: q, goal: S.goal, n: S.t, t: T?.t, wait: T?.wait, hold: T?.hold, walk: T?.walk, m: m && [m.x + m.width / 2, m.y + m.height / 2, T.el], s, seen: s && s[0] > q[0] && s[0] < q[2] && s[1] > q[1] && s[1] < q[3], to: T?.to && toScreen(T.to[0] + .5, T.to[1] + .5), me: toScreen(S.me.x, S.me.y), mode: S.mode, done: ui.sheet === 'goal' && ui.page === 'done', build: ui.build, sheet: ui.sheet}; });
  let last = '', same = 0, steps = 0, goal = -1, taps = 0, from = 0; const log = [];
  const LIM = +process.env.LIM || 2500; for (; steps < LIM; steps++) {
    const q = await look(); if (q.done) { console.log(`ok   обучение пройдено: касаний ${taps}, игрового времени ${Math.round(q.n / 1800)} мин`); break; }
    if (q.goal !== goal) { if (goal >= 0) console.log(`     урок ${goal + 1}: шагов ${steps - from}, минута ${(q.n / 1800).toFixed(1)}`); goal = q.goal; from = steps; }
    const key = [q.t, q.m, q.s && q.s.map(Math.round), q.me.map(v => Math.round(v))].join(); same = key === last ? same + 1 : 0; last = key; log.push(q.t + (q.m ? ' → ' + q.m[2] : '') + (q.walk ? ' ' + q.pos : ''));
    if (process.env.SHOT && log[log.length - 1] !== log[log.length - 2]) await p.screenshot({path: `${process.env.SHOT}-${String(steps).padStart(4, '0')}.png`});
    const lap = log.slice(-70).map(l => l.replace(/[-\d. ]+$/, '')); if (same > 40 || (steps - from > 70 && !q.wait && new Set(lap).size <= 3)) {      // стоит на месте или ходит по кругу
      bad++; console.log(`FAIL застряли на уроке ${q.goal + 1}:`, JSON.stringify(q), '\n', log.slice(-12).join('\n ')); console.log(await p.evaluate(() => JSON.stringify({inv: {...S.inv}, rq: S.rq, rp: S.rp, ents: S.ents.map(e => [e.type, e.x, e.y, e.stat, e.fuel && e.fuel.n, e.inp, e.out, e.net && [e.net.sat, e.net.make, e.net.need], e.sn && e.sn.pool, e.cur]), plan: S.tut})).then(t => t.slice(0, 4000))); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT + '-stuck.png'}); break; }
    if (q.m && q.hold) { taps++; await touch('touchStart', q.m[0], q.m[1]); await p.waitForTimeout(1500); await touch('touchEnd'); continue; }      // кнопка действия справа
    if (q.m) { taps++; await p.touchscreen.tap(q.m[0], q.m[1]); await p.waitForTimeout(90); continue; }
    if (q.wait || !q.s) { await p.evaluate(() => { for (let i = 0; i < 60; i++) tick(); }); await p.waitForTimeout(30); continue; }
    if (q.walk || !q.seen) {
      const to = q.next || q.s, a = Math.atan2(to[1] - q.me[1], to[0] - q.me[0]);      // по тропинке из точек taps++;
      if (q.mode === 3) { const u = await p.evaluate(([a, B, me]) => { for (let k = 0; k < 40; k++) { const t = a + (k % 2 ? 1 : -1) * Math.floor(k / 6) * .5, R = 100 - (k % 6) * 12, x = Math.min(B[2], Math.max(B[0], me[0] + Math.cos(t) * R)), y = Math.min(B[3], Math.max(B[1], me[1] + Math.sin(t) * R)); if (!entAt(...toTile(x, y).map(Math.floor))) return [x, y]; } return me; }, [a, q.box, q.me]);      // в землю, а не в постройку
        await p.touchscreen.tap(...u); await p.waitForTimeout(500); continue; }
      const j = await p.evaluate(() => { const r = $('joy').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), o = same > 3 ? (same % 2 ? 1 : -1) * (.6 + same * .06) : 0;      // упёрлись: обойти
      await touch('touchStart', ...j); await touch('touchMove', j[0] + Math.cos(a + o) * 60, j[1] + Math.sin(a + o) * 60); await p.waitForTimeout(o ? 450 : 260); await touch('touchEnd'); continue;
    }
    taps++;
    if (q.hold) { await touch('touchStart', ...q.s); await p.waitForTimeout(1500); await touch('touchEnd'); }
    else if (q.to) { await touch('touchStart', ...q.s); for (let k = 1; k <= 12; k++) await touch('touchMove', q.s[0] + (q.to[0] - q.s[0]) * k / 12, q.s[1] + (q.to[1] - q.s[1]) * k / 12); await touch('touchEnd'); }
    else await p.touchscreen.tap(...q.s);
    await p.waitForTimeout(90);
  }
  if (steps >= LIM) { bad++; console.log('FAIL не хватило шагов', log.slice(-(process.env.LIM ? 40 : 8)).join('\n ')); }
  for (const e of errs) console.log('FAIL', e); console.log(bad ? `есть ошибки: ${bad}` : 'ошибок нет'); await b.close(); process.exit(bad ? 1 : 0);
})();
