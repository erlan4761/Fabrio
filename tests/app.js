// Игра как приложение: работа без интернета, обновление, перенос завода кодом.
// Сам поднимает сервер на временной копии игры. Нужен playwright: node tests/app.js
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), {execSync} = require('child_process');
(async () => {
  const src = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fabrio-')); let bad = 0, hits = [];
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'release.sh', 'js', 'img', 'font', 'icon']) fs.cpSync(path.join(src, f), path.join(dir, f), {recursive: true});
  const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; }, release = () => execSync('./release.sh', {cwd: dir});
  const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'};
  // Как на сайте: игра лежит в подпапке, файлы держатся в кэше браузера 10 минут
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); let f = u.pathname.replace(/^\/Fabrio\//, '') || 'index.html'; hits.push(f); try { const b = fs.readFileSync(path.join(dir, f)); r.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'text/plain', 'Cache-Control': 'max-age=600'}); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(q => srv.listen(0, q)); const url = `http://localhost:${srv.address().port}/Fabrio/`; release();
  const b = await chromium.launch(), open = async () => { const c = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}); return [c, await c.newPage()]; };
  const [c, p] = await open(), watch = (p, n) => p.on('pageerror', e => ok(false, n + ': ' + e.message)); watch(p, 'ошибка на странице');
  const start = async p => { await p.tap('#play'); await p.tap('[data-mk="0"]'); await p.waitForFunction(() => playing); await p.evaluate(() => closeSheet()); };
  const ready = p => p.waitForFunction(() => app.state === 'ready', null, {timeout: 60000});

  await p.goto(url); await ready(p); ok(true, 'игра скачалась целиком');
  if (process.env.SHOT) await p.screenshot({path: process.env.SHOT + '-intro.png'});
  // без сети: сервер гаснет совсем
  await c.setOffline(true); hits = []; await p.reload(); await p.waitForFunction(() => NAT.on && document.fonts.check("16px 'Exo 2'", 'Ж'), null, {timeout: 15000}).catch(() => {});
  const off = await p.evaluate(async () => { await document.fonts.load("16px 'Exo 2'", 'Ж'); return [NAT.on, [...document.fonts].some(f => f.status === 'loaded'), !!LOOK.drill?.quick]; });
  ok(off.every(Boolean) && !hits.length, 'без интернета открывается с картинками и шрифтом: ' + off);
  await start(p); await p.evaluate(() => { S.inv.coal = 777; save(); }); await p.reload(); await p.tap('#play'); ok(await p.evaluate(() => S.inv.coal === 777), 'завод без интернета сохраняется');

  // обновление: во время игры не мешает, при следующем запуске встаёт само и докачивает только изменённое
  fs.appendFileSync(path.join(dir, 'js/stats.js'), '\nvar isNew = 1;\n'); release(); await c.setOffline(false); hits = [];
  await p.evaluate(() => app.reg.update()); await p.waitForFunction(() => newVersion(), null, {timeout: 30000}); await p.waitForTimeout(300);
  ok(await p.evaluate(() => playing && !window.isNew), 'обновление не прерывает игру'); const extra = [...new Set(hits)].filter(f => /^(img|font|icon)\//.test(f)); ok(!extra.length, 'картинки заново не качаются ' + extra.slice(0, 3));
  await p.evaluate(() => openSheet('menu')); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT + '-menu.png'});
  await p.reload(); await p.waitForFunction(() => window.isNew, null, {timeout: 15000}).then(() => ok(true, 'новая версия включилась при запуске'), () => ok(false, 'новая версия не включилась')); await p.waitForTimeout(500);

  // повреждённый файл не принимается
  fs.appendFileSync(path.join(dir, 'js/sim.js'), '\n// другое\n'); await p.evaluate(() => app.reg.update()); await p.waitForTimeout(500); fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync(path.join(dir, 'sw.js'), 'utf8').replace(/('js\/sim\.js':')\w+/, '$1' + 'f'.repeat(16)));
  await p.evaluate(() => app.reg.update().catch(() => {})); await p.waitForTimeout(3000); ok(!await p.evaluate(() => newVersion()), 'версия с несовпавшим файлом не ставится'); await p.reload(); await p.waitForFunction(() => window.isNew && !$('play').disabled); ok(true, 'и прежняя продолжает работать'); release();

  // перенос завода
  const code = await p.evaluate(async () => { enter(false); return packFarm(saveData()); }); const [c2, p2] = await open(); watch(p2, 'ошибка при переносе'); await p2.goto(url); await p2.waitForFunction(() => !$('play').disabled, null, {timeout: 15000});
  await p2.tap('#tomove'); await p2.fill('#fpaste', 'ерунда'); await p2.tap('[data-app=read]'); await p2.waitForFunction(() => app.err); ok(await p2.locator('#extra .no').innerText().then(t => /FABRIO/.test(t)), 'чужой текст не принимается');
  await p2.fill('#fpaste', code.slice(0, code.length >> 1)); await p2.tap('[data-app=read]'); await p2.waitForFunction(() => /целиком/.test(app.err)); ok(true, 'обрезанный код не принимается');
  if (process.env.SHOT) await p2.screenshot({path: process.env.SHOT + '-move.png'});
  await p2.fill('#fpaste', ' ' + code + '\n'); await p2.tap('[data-app=read]'); await p2.waitForSelector('[data-app=take]'); await p2.tap('[data-app=take]'); await p2.waitForFunction(() => playing); ok(await p2.evaluate(() => S.inv.coal === 777 && JSON.parse(localStorage.getItem('fabrio-save')).inv.coal === 777), 'завод перенёсся и сохранился');
  // поверх идущей игры, с битым заводом внутри
  const back = await p2.evaluate(async () => { S.inv.coal = 5; const o = JSON.parse(saveData()); o.ents = [null]; let e = ''; try { takeFarm(JSON.stringify(o)); } catch (x) { e = x.message; } return [e, S.inv.coal, playing]; }); ok(/остался/.test(back[0]) && back[1] === 5 && back[2], 'битый завод не портит прежний');
  await p2.evaluate(() => { openSheet('menu'); }); await p2.tap('#body [data-app=move]'); await p2.waitForSelector('#body [data-app=copy]'); if (process.env.SHOT) await p2.screenshot({path: process.env.SHOT + '-move2.png'});
  await p2.fill('#fpaste', code); await p2.waitForTimeout(600); ok(await p2.inputValue('#fpaste') === code, 'вставленный код не стирается'); await p2.tap('#body [data-app=read]'); await p2.waitForSelector('#body .danger'); await p2.tap('#body .danger'); ok(await p2.evaluate(() => S.inv.coal === 777), 'замена завода во время игры');
  await p2.setViewportSize({width: 844, height: 390}); await p2.reload(); await p2.waitForFunction(() => !$('play').disabled); if (process.env.SHOT) { await p2.screenshot({path: process.env.SHOT + '-wide.png'}); await p2.tap('#tohome'); await p2.screenshot({path: process.env.SHOT + '-home.png'}); }
  console.log(bad ? 'есть ошибки: ' + bad : 'всё в порядке'); process.exitCode = bad ? 1 : 0; await b.close(); srv.close(); fs.rmSync(dir, {recursive: true, force: true});
})().catch(e => { console.error(e); process.exit(1); });
