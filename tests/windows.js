// Открывает окно каждой постройки в браузере и проверяет, что оно не падает и не пустое.
// Нужен playwright и сервер в папке игры: python3 -m http.server 8123, потом node tests/windows.js
const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), p = await c.newPage(); let bad = 0;
  p.setDefaultTimeout(5000); p.on('pageerror', e => { bad++; console.log('FAIL ошибка на странице:', e.message); });
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(700); await p.tap('#play'); await p.waitForTimeout(200); await p.tap('[data-mk="0"]'); await p.waitForTimeout(200); await p.tap('[data-a=go]');
  const r = await p.evaluate(() => {
    S.war = false; const out = []; let n = 0, O; for (let r = 60; !O; r += 2) { let g = 1; for (let y = -10; y < 14 && g; y++) for (let x = -10; x < 14; x++) { const t = tile(r + x, y); if (t.water || t.ore || wellAt(r + x, y)) { g = 0; break; } } if (g) O = r; }
    for (let j = -14; j < 20; j++) for (let i = -14; i < 20; i++) chop(O + i, j); S.me.x = O - 1.5; S.me.y = 1;
    const states = [['новая игра', () => {}], ['идёт исследование', () => { S.rq = ['automation']; }], ['вся наука, очередь пуста', () => { S.rq = []; for (const t in TECH) if (!endless(t)) S.tech[t] = true; }], ['бесконечное исследование', () => { S.rq = ['mining_inf']; }], ['всё в карманах', () => { S.rq = []; for (const i in ITEMS) S.inv[i] = 300; }], ['творческий режим', () => { S.creative = 1; creativeInit(); }]];
    const rail = () => { for (let k = -2; k < 4; k++) if (!railAt(O + k * 2, -2)) layRail(O + k * 2, -2, true); };
    for (const [name, f] of states) { f(); for (const t of Object.keys(BUILD)) {
      if (isCar(t) || isAuto(t) || isFloor(t)) continue; const near = /signal|station/.test(t); if (near) { S.inv.rail = 300; rail(); }
      const e = newEnt(t, O, 0, 0); attach(e); S.ents.push(e);
      for (const rec of [null, ...(isAsm(t) ? Object.keys(RECIPES).filter(r => canMake(t, r)) : [])]) try {
        if (rec) setRecipe(e, rec); for (const st of [null, 'input', 'power', 'full', '']) { tick(); if (st !== null) e.stat = st; openEnt(e); n++; if ($('sheet').hidden || !$('body').textContent.trim() || $('title').textContent !== ITEMS[t].n) out.push(`${name}: ${t} ${rec || ''} ${st}: окно пустое`); }
        for (const pg of e.type === 'splitter' || /^inf|_inf$/.test(t) ? ['filter'] : t === 'storage' ? ['filter'] : t === 'station' ? ['stname'] : /inserter/.test(t) ? ['only'] : []) { ui.page = pg; drawSheet(true); n++; ui.page = ''; }
      } catch (x) { out.push(`${name}: ${t} ${rec || ''}: ${x.message}`); }
      if (logicOf(e)) try {      // окна логической сети: соединить со столбом и открыть все страницы
        const L = logicOf(e), q = newEnt('pole', O + 7, 3, 0); attach(q); S.ents.push(q); S.wires = []; doLink('r', e, 0, q, 0); if (L.two) doLink('g', e, 1, q, 0); tick();
        for (const cc of [null, {}, {on: {a: 'coal', op: '<', b: 5}, go: {a: 'v:A', op: '>', b: 'v:B'}, read: 1, hue: 1, flt: 1, size: 1, tone: 'note', note: 'v:A', say: '<b>', l: [['v:A', 3], ['water', -7]], a: 'v:each', op: '<', b: 5, o: 'v:each'}]) { if (cc) e.cc = JSON.parse(JSON.stringify(cc)); else delete e.cc; dirty = true; tick(); tick(); openEnt(e); n++;
          for (const pg of ['', 'lgs', 'lgo', 'lgt', 'lgn']) { ui.lg = {p: '', f: 'a', v: '5'}; ui.page = pg; drawSheet(true); n++; if (!$('body').textContent.trim() || /undefined|NaN/.test($('body').textContent)) out.push(`${t}: сеть, страница ${pg}`); } ui.page = ''; }
        removeEnt(q);
      } catch (x) { out.push(`${name}: ${t}: сеть: ${x.message}`); }
      closeSheet(); if (!e.dead) removeEnt(e); if (near) for (const q of S.ents.filter(q => q.type === 'rail')) removeEnt(q);
    } }
    for (const s of ['menu', 'bag', 'sci', 'plans', 'stat']) for (const v of s === 'bag' ? ['log', 'prod', 'inter', 'war', 'more'] : s === 'menu' ? ['', 'set', 'help', 'dev', 'new'] : s === 'plans' ? ['', 'ask', 'up', 'book', 'bp', 'imp', 'imps'] : ['']) try { openSheet(s); if (s === 'bag') ui.tab = v; else ui.page = v; ui.bp = 'oil'; drawSheet(true); n++; for (const i of s === 'bag' ? Object.keys(ITEMS) : []) { ui.item = i; drawSheet(true); } if ($('sheet').hidden) out.push(s + ' ' + v + ' закрылось'); } catch (x) { out.push(`творческий, окно ${s} ${v}: ${x.message}`); } closeSheet(); ui.page = ''; ui.tab = 'log';
    try { for (const k of Object.keys(ARMOR)) { S.wear = k; ui.suit = null; openSheet('suit'); if (GRIDS[k]) for (const i in EQ) suitClick({eq: i}); tick(); drawSheet(true); n++; if ($('sheet').hidden || !$('body').textContent.trim()) out.push('броня ' + k + ': окно пустое'); while (GRIDS[k] && suitOf(k).l.length) suitClick({eqx: '0'}); }
      putCar('spidertron', O, 0); putCar('tank_car', O + 6, 0); S.inv.spider_remote = 1; for (const c of S.cars) { openCar(c); n++; if ($('sheet').hidden || $('title').textContent !== ITEMS[c.k].n) out.push(c.k + ': окно не то'); if (c.suit) { carClick({cr: 'eq'}); drawSheet(true); suitClick({eq: 'exo_eq'}); if (c.suit.l.length !== 1) out.push('модуль не встал в паукотрона'); suitClick({a: 'tocar'}); if (ui.sheet !== 'car') out.push('нет возврата к паукотрону'); } } openMap(); if (!/Паукотрон/.test($('mapacts').textContent)) out.push('на карте нет кнопки паукотрона'); closeMap(); } catch (x) { out.push('броня и паукотрон: ' + x.message); }
    return [n, [...new Set(out)]];
  });
  for (const l of r[1]) { bad++; console.log('FAIL', l); }
  // колба в лабораторию пальцем
  const at = await p.evaluate(() => { newGame(5); S.war = false; let O; for (let r = 12; !O; r++) { let g = 1; for (let y = -4; y < 8 && g; y++) for (let x = -4; x < 8; x++) { const t = tile(r + x, y); if (t.water || t.ore) { g = 0; break; } } if (g) O = r; } S.me.x = O - 2; S.me.y = 1; S.inv.lab = 1; S.inv.red = 7; place('lab', O, 0, 0); S.cam.x = O; S.cam.y = 2; S.cam.z = 40; window.LAB = entAt(O, 0); return new Promise(q => setTimeout(() => q([(O + 1.5 - S.cam.x) * S.cam.z + W / 2, (1.5 - S.cam.y) * S.cam.z + H / 2]), 400)); });
  await p.touchscreen.tap(...at); await p.waitForTimeout(300); const open = await p.evaluate(() => !$('sheet').hidden && $('title').textContent); if (!/лаборатор/i.test(open)) { bad++; console.log('FAIL лаборатория не открылась касанием:', open); }
  await p.tap('[data-p=red]'); await p.waitForTimeout(200); const red = await p.evaluate(() => LAB.inp.red); if (!(red > 0)) { bad++; console.log('FAIL колба не положилась'); }
  // ошибка в окне не должна останавливать игру
  const go = await p.evaluate(async () => { const f = status, t0 = S.t; status = () => { throw new Error('проверка'); }; await new Promise(q => setTimeout(q, 900)); const t1 = S.t; await new Promise(q => setTimeout(q, 500)); status = f; return [t1 - t0, S.t - t1]; }); if (!(go[1] > 5)) { bad++; console.log('FAIL игра застыла после ошибки в окне', go); }
  if (process.env.SHOT) await p.screenshot({path: process.env.SHOT});
  console.log(bad ? 'есть ошибки: ' + bad : `ok   окон открыто ${r[0]}, колб в лаборатории ${red}`); process.exitCode = bad ? 1 : 0; await b.close();
})();
