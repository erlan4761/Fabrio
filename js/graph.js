'use strict';
// Окно «Графики»: линии производства, расхода и тока. Цвета проверены на различимость на тёмном фоне.
const HUES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181'];
const gr = {tab: 'item', k: 0, side: 'm', on: {}, at: null, seen: new Set()};      // on: предмет -> номер цвета
const isFluid = i => !!FLUIDS[i], perMin = v => v >= 1e4 ? Math.round(v / 1000) + 'к' : v >= 100 ? String(Math.round(v)) : v >= 9.95 ? v.toFixed(0) : v > 0 ? v.toFixed(1).replace('.', ',') : '0';
function grToggle(i) { if (i in gr.on) { delete gr.on[i]; return; } const used = new Set(Object.values(gr.on)); let c = HUES.findIndex((_, k) => !used.has(k)); if (c < 0) { const old = Object.keys(gr.on)[0]; c = gr.on[old]; delete gr.on[old]; } gr.on[i] = c; }
function grRows() {
  const m = statSum(gr.k, 'm'), u = statSum(gr.k, 'u'), side = gr.side === 'm' ? m : u, other = gr.side === 'm' ? u : m;
  return [...new Set([...Object.keys(m), ...Object.keys(u)])].filter(i => (ITEMS[i] || FLUIDS[i]) && isFluid(i) === (gr.tab === 'fluid')).sort((a, b) => (side[b] || 0) - (side[a] || 0) || (other[b] || 0) - (other[a] || 0)).map(i => [i, m[i] || 0, u[i] || 0]);
}
function grPick(rows) {      // первый раз сами выбираем три самых частых
  if (gr.seen.has(gr.tab) || !rows.length) return; gr.seen.add(gr.tab); for (const [i] of rows.slice(0, 3)) if (!(i in gr.on)) grToggle(i);
}
function grHTML() {
  const tabs = [['item', 'Предметы'], ['fluid', 'Жидкости'], ['amp', 'Ток'], ['war', 'Бой']], head = `<div class="tabs txt">${tabs.map(([k, n]) => `<button data-gt="${k}" class="${gr.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="amt even">${SPANN.map((n, k) => `<button data-gk="${k}" class="${gr.k === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (gr.tab === 'war') return head.slice(0, head.indexOf('<div class="amt even">')) + fightHTML();
  if (gr.tab === 'amp') {
    const use = Object.entries(statSum(gr.k, 'e')).sort((a, b) => b[1] - a[1]), src = Object.entries(statSum(gr.k, 's')).sort((a, b) => b[1] - a[1]), l = S.hist[0], b = l[l.length - 1] || blank(), top = Math.max(1, ...use.map(q => q[1]), ...src.map(q => q[1]));
    const list = l => l.map(([i, v]) => `<div class="gm">${img(i)}<span>${ITEMS[i].n}</span><b>${kw(v)}</b><i style="width:${(v / top * 100).toFixed(1)}%"></i></div>`).join('');
    return head + `<p class="key"><span><i style="background:${HUES[0]}"></i>Нужно: ${kw(b.n)}</span><span><i style="background:${HUES[1]}"></i>Можно дать: ${kw(b.c)}</span></p>${b.n > b.c + 1 ? '<p class="st bad">Тока не хватает: добавьте паровые двигатели или панели</p>' : ''}<canvas id="graph"></canvas><p id="grat" class="dim2"></p>${src.length ? `<h3>Откуда берётся</h3>${list(src)}` : ''}<h3>Куда уходит</h3>${use.length ? list(use) : '<p class="dim2">Ток пока никто не брал.</p>'}`;
  }
  const rows = grRows(); grPick(rows);
  return head + `<div class="amt even"><button data-gs="m" class="${gr.side === 'm' ? 'on' : ''}">Сделано</button><button data-gs="u" class="${gr.side === 'u' ? 'on' : ''}">Потрачено</button></div><canvas id="graph"></canvas><p id="grat" class="dim2"></p>
  ${rows.length ? `<div class="gh"><span>За минуту, в среднем</span><b>Сделано</b><b>Потрачено</b></div>${rows.map(([i, m, u]) => `<button data-gi="${i}" class="gl${i in gr.on ? ' lit' : ''}" aria-pressed="${i in gr.on}"><i style="background:${i in gr.on ? HUES[gr.on[i]] : 'transparent'}"></i>${img(i)}<span>${nameOf(i)}</span><b>${perMin(m)}</b><b>${perMin(u)}</b></button>`).join('')}<p class="dim2">Нажмите на строку, чтобы показать её линию. На графике помещается пять.</p>` : '<p>За это время завод ничего не сделал.</p>'}`;
}
// Круглая верхняя отметка: 1, 2, 3 и так далее
const nice = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 3, 4, 6, 8, 10].find(q => q * p >= v) * p; };
function drawGraph() {
  const cv = $('graph'); if (!cv || !cv.clientWidth) return; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; } const g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, h);
  const amp = gr.tab === 'amp', lines = amp ? [['Нужно', HUES[0], statLine(gr.k, 'n')], ['Можно дать', HUES[1], statLine(gr.k, 'c')]] : Object.entries(gr.on).filter(([i]) => isFluid(i) === (gr.tab === 'fluid')).map(([i, c]) => [nameOf(i), HUES[c], statLine(gr.k, gr.side, i)]);
  const top = nice(Math.max(amp ? 10 : 1, ...lines.flatMap(l => l[2]))), L = 8, R = w - 8, T = 18, B = h - 20, X = q => R - (SHOTS - 1 - q) / (SHOTS - 1) * (R - L), Y = v => B - v / top * (B - T), fmt = amp ? kw : v => perMin(v);
  g.font = "12px 'Exo 2',sans-serif"; g.lineWidth = 1; for (const q of [0, .5, 1]) { g.strokeStyle = q ? '#454345' : '#6b686b'; g.beginPath(); g.moveTo(L, Math.round(Y(top * q)) + .5); g.lineTo(R, Math.round(Y(top * q)) + .5); g.stroke(); if (q) { g.fillStyle = '#c4c0bb'; g.textAlign = 'left'; g.fillText(fmt(top * q) + (q === 1 && !amp ? ' в минуту' : ''), L, Y(top * q) - 4); } }
  g.fillStyle = '#c4c0bb'; g.textAlign = 'left'; g.fillText(['минуту назад', '10 минут назад', 'час назад', '10 часов назад'][gr.k], L, h - 5); g.textAlign = 'right'; g.fillText('сейчас', R, h - 5);
  const n = S.hist[gr.k].length; g.lineJoin = g.lineCap = 'round';
  for (const [, c, l] of lines) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); l.forEach((v, q) => g.lineTo(X(SHOTS - n + q), Y(v))); g.stroke(); if (n) { circ(g, X(SHOTS - 1), Y(l[n - 1]), 4, c); } }
  const say = $('grat'); if (gr.at === null || !n) { say.textContent = n < 2 ? 'График появится через ' + ['пару секунд', '20 секунд', 'две минуты', '20 минут'][gr.k] + ' работы завода.' : 'Проведите пальцем по графику, чтобы увидеть числа.'; return; }
  const q = Math.max(0, Math.min(n - 1, Math.round((gr.at - L) / (R - L) * (SHOTS - 1)) - SHOTS + n)), x = X(SHOTS - n + q), ago = (n - 1 - q) * STEP[gr.k]; g.strokeStyle = '#c4c0bb'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke(); for (const [, c, l] of lines) { circ(g, x, Y(l[q]), 6, '#201f20'); circ(g, x, Y(l[q]), 4, c); }
  say.textContent = (ago ? ago < 60 ? `${ago} с назад` : ago < 3600 ? `${Math.round(ago / 60)} мин назад` : `${(ago / 3600).toFixed(1).replace('.', ',')} ч назад` : 'Сейчас') + ': ' + (lines.map(([i, , l]) => `${i.toLowerCase()} ${fmt(l[q])}`).join(', ') || 'линии не выбраны');
}
function grClick(q) { if (q.gt) { gr.tab = q.gt; gr.at = null; } else if (q.gk) { gr.k = +q.gk; gr.at = null; } else if (q.gs) gr.side = q.gs; else if (q.gi) grToggle(q.gi); }
