// Собирает книгу чертежей js/book.js: node tools/book.js
// Завод растёт снизу вверх. Слева шина: дорожки через каждые 3 клетки. Справа ряды машин. Страницы стыкуются друг с другом.
const fs = require('fs'), vm = require('vm'), dir = __dirname + '/../js/';
const G = vm.runInNewContext(['data', 'stats', 'sim', 'floor', 'oil', 'rocket', 'war', 'edit', 'train', 'robot', 'atom', 'car', 'arms', 'suit', 'logic', 'pack', 'creative'].map(f => fs.readFileSync(dir + f + '.js', 'utf8').replace("'use strict';", '')).join('\n') + '\n;({BUILD,RECIPES,ITEMS,LOCK,TECH,rot,dims,KD,madeIn,MODS})', {console, Math, performance});
const {BUILD, RECIPES, LOCK, rot, dims, KD} = G, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], UP = 0, RIGHT = 1, DOWN = 2, LEFT = 3;
let N, X0, M0; const FLASKS = ['red', 'green', 'blue', 'purple', 'yellow', 'black'];

// ---------- сетка ----------
class Grid {
  constructor() { this.m = new Map(); this.l = []; this.front = new Map(); this.links = []; }
  at(x, y) { return this.m.get(x + ',' + y); }
  put(type, x, y, d = 0, more = {}) {
    if (!BUILD[type]) throw new Error('нет постройки ' + type); const [w, h] = dims(type, d), e = {type, x, y, d, w, h, ...more};
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = this.at(x + i, y + j); if (o) throw new Error(`${type} ${x + i},${y + j}: занято ${o.type} ${o.x},${o.y} (страница ${this.page || ''})`); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.m.set((x + i) + ',' + (y + j), e); this.l.push(e); return e;
  }
  belt(x, y, d) { return this.put('belt', x, y, d); }
  row(x0, x1, y, d) { const s = Math.sign(x1 - x0) || 1; for (let x = x0; x !== x1 + s; x += s) this.belt(x, y, d); }
  col(x, y0, y1, d) { const s = Math.sign(y1 - y0) || 1; for (let y = y0; y !== y1 + s; y += s) this.belt(x, y, d); }
}
// Куда смотрят трубы постройки: [клетка перед выходом, сторона, метка]
const portsOf = e => (e.type === 'pipe' || !BUILD[e.type].ports ? [] : BUILD[e.type].ports).map(([a, b, p, f]) => { const [x, y] = rot(e.type, a, b, e.d), d = (p + e.d) % 4; return {x: e.x + x + DX[d], y: e.y + y + DY[d], ix: e.x + x, iy: e.y + y, d, f}; });

// ---------- прокладка труб ----------
// nets: {имя: [[x, y], ...]} — клетки, где должна быть труба этой сети
function plumb(g, nets, box) {
  const front = new Map(); for (const e of g.l) if (KD(e.type) !== 'pipe') { const real = !(KD(e.type) === 'assembler' && !(e.rec && RECIPES[e.rec].fin)); if (real) for (const p of portsOf(e)) { const k = p.x + ',' + p.y; if (!front.has(k)) front.set(k, []); front.get(k).push(e); } }
  const own = new Map(); for (const n in nets) for (const [x, y] of nets[n]) own.set(x + ',' + y, n);
  const free = (x, y) => !g.at(x, y) && x >= box[0] && y >= box[1] && x <= box[2] && y <= box[3];
  const okPipe = (n, x, y) => { const k = x + ',' + y, o = g.at(x, y); if (o) return o.net === n && o.type === 'pipe'; if (!free(x, y)) return false; if (own.has(k) ? own.get(k) !== n : front.has(k)) return false;
    for (let d = 0; d < 4; d++) { const q = g.at(x + DX[d], y + DY[d]); if (q && q.net !== n && (q.type === 'pipe' || q.type === 'pipe_under' && q.d === (d + 2) % 4)) return false; if (own.has((x + DX[d]) + ',' + (y + DY[d])) && own.get((x + DX[d]) + ',' + (y + DY[d])) !== n) return false; } return true; };
  // Не порвёт ли новая подземная труба чужую пару
  const breaks = (x, y, d) => { for (const s of [d, (d + 2) % 4]) for (let k = 1; k <= 10; k++) { const q = g.at(x + DX[s] * k, y + DY[s] * k); if (q && q.type === 'pipe_under' && q.d % 2 === d % 2) { if (q.d === s && q.mate && Math.abs(q.mate.x - x) + Math.abs(q.mate.y - y) < Math.abs(q.x - q.mate.x) + Math.abs(q.y - q.mate.y)) return true; break; } } return false; };
  const span = (x, y) => Math.abs(x) + Math.abs(y), order = Object.keys(nets).sort((a, b) => (nets[a].w || 0) - (nets[b].w || 0));
  for (const n of order) {
    const left = nets[n].slice(), tree = [], lay = (x, y) => { if (!g.at(x, y)) g.put('pipe', x, y, 0, {net: n}); if (!tree.some(t => t[0] === x && t[1] === y)) tree.push([x, y]); };
    const f = left.shift(); if (!okPipe(n, ...f)) throw new Error(`труба ${n}: нельзя ${f}`); lay(...f);
    while (left.length) {
      const dist = new Map(), prev = new Map(), heap = []; const push = (k, c, p) => { if (dist.has(k) && dist.get(k) <= c) return; dist.set(k, c); prev.set(k, p); heap.push([c, k]); };
      for (const [x, y] of tree) push(x + ',' + y, 0, null); let hit = null; const want = new Set(left.map(t => t.join(',')));
      while (heap.length) {
        let b = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[b][0]) b = i; const [c, k] = heap[b]; heap[b] = heap[heap.length - 1]; heap.pop(); if (dist.get(k) < c) continue; if (want.has(k)) { hit = k; break; }
        const [x, y] = k.split(',').map(Number);
        for (let d = 0; d < 4; d++) {
          const a = x + DX[d], q = y + DY[d]; if (okPipe(n, a, q)) push(a + ',' + q, c + 1, {k, d, j: 0});
          if (!free(a, q) || own.has(a + ',' + q) || breaks(a, q, d)) continue;
          for (let j = 1; j <= 10; j++) { const u = a + DX[d] * j, v = q + DY[d] * j, o = g.at(u, v); if (o && o.type === 'pipe_under' && o.d % 2 === d % 2) break; if (!free(u, v) || own.has(u + ',' + v) || breaks(u, v, d)) continue; const s = u + DX[d], t = v + DY[d]; if (okPipe(n, s, t)) push(s + ',' + t, c + 5 + j * .3, {k, d, j}); }
        }
      }
      if (!hit) throw new Error(`труба ${n}: не дотянуться до ${left.map(t => t.join(','))}`);
      for (let k = hit; ;) { const p = prev.get(k), [x, y] = k.split(',').map(Number); lay(x, y); if (!p) break; if (p.j) { const a = g.put('pipe_under', x - DX[p.d], y - DY[p.d], p.d, {net: n}), b = g.put('pipe_under', x - DX[p.d] * (p.j + 1), y - DY[p.d] * (p.j + 1), (p.d + 2) % 4, {net: n}); a.mate = b; b.mate = a; } k = p.k; }
      left.splice(left.findIndex(t => t.join(',') === hit), 1);
    }
  }
}

// ---------- столбы ----------
// Жадно накрыть все электрические постройки так, чтобы столбы были соединены. from — уже стоящие столбы
function wire(g, ents, type, from, inBox) {
  const b = BUILD[type], h = b.w / 2, need = new Set(ents.filter(e => BUILD[e.type].electric || BUILD[e.type].power)), poles = from.slice(), mine = [];
  const hits = (x, y) => { const r = [], x0 = x + h - b.cover, y0 = y + h - b.cover, x1 = x + h + b.cover, y1 = y + h + b.cover; for (const e of need) if (e.x < x1 && e.x + e.w > x0 && e.y < y1 && e.y + e.h > y0) r.push(e); return r; };
  const xs = ents.map(e => e.x), ys = ents.map(e => e.y), cand = []; for (let y = Math.min(...ys) - 1; y <= Math.max(...ys) + 5; y++) for (let x = Math.min(...xs) - 1; x <= Math.max(...xs) + 5; x++) { let ok = inBox(x, y) && inBox(x + b.w - 1, y + b.w - 1); for (let j = 0; j < b.w && ok; j++) for (let i = 0; i < b.w; i++) if (g.at(x + i, y + j) || g.keep && g.keep.has((x + i) + ',' + (y + j))) ok = false; if (ok) cand.push([x, y]); }
  const near = (x, y) => { let m = 1e9; for (const p of poles) { const w = BUILD[p.type].w / 2, l = Math.hypot(p.x + w - x - h, p.y + w - y - h) - Math.min(b.reach, BUILD[p.type].reach); if (l < m) m = l; } return m; };
  const add = ([x, y]) => { const e = g.put(type, x, y, 0); poles.push(e); mine.push(e); for (const q of hits(x, y)) need.delete(q); };
  while (need.size) {
    let best = null, bs = 0; for (const c of cand) { if (g.at(...c) || b.w > 1 && (g.at(c[0] + 1, c[1]) || g.at(c[0], c[1] + 1) || g.at(c[0] + 1, c[1] + 1))) continue; if (poles.length && near(...c) > 0) continue; const s = hits(...c).length; if (s > bs || !best && s) { bs = s; best = c; } }
    if (best) { add(best); continue; }
    // никого рядом: кратчайшая цепочка столбов до места, откуда виден хоть кто-то
    const ok = cand.filter(c => ![0, 1].some(j => [0, 1].some(i => i < b.w && j < b.w && g.at(c[0] + i, c[1] + j)))), from = new Map(), q = ok.filter(c => near(...c) <= 0); for (const c of q) from.set(c, null); let end = null;
    for (let i = 0; i < q.length && !end; i++) { if (hits(...q[i]).length) { end = q[i]; break; } for (const c of ok) if (!from.has(c) && Math.hypot(c[0] - q[i][0], c[1] - q[i][1]) <= b.reach) { from.set(c, q[i]); q.push(c); } }
    if (!end) throw new Error('столбы: не дотянуться до ' + [...need].slice(0, 5).map(e => `${e.type} ${e.x},${e.y}`).join('; ')); for (let c = end; c; c = from.get(c)) add(c);
  }
  return mine;
}

// ---------- завод ----------
function factory(uses, n) {
  N = n; X0 = N * 3; M0 = X0 + 3;
  const g = new Grid(); g.keep = new Set(); const lanes = {}, live = [], count = {}, pages = []; let Y = 0;       // Y — первая свободная строка сверху
  const isLast = n => { count[n] = (count[n] || 0) + 1; return uses && count[n] === uses[n]; };
  const NAMES = {};
  function lane(name, col, y, fluid) { const L = {name, col, y, fluid, end: null, nodes: [y]}; lanes[name] = L; live.push(L); return L; }
  function freeCol(y) { for (let c = N - 1; c >= 0; c--) if (!live.some(L => L.col === c && (L.end === null || L.end <= y + 1))) return c; throw new Error('нет места на шине, строка ' + y + ': ' + live.filter(L => L.end === null).map(L => L.name)); }
  // Ответвление от дорожки name в строке y до правого края шины
  function tap(name, y) {
    const L = lanes[name]; if (!L) throw new Error('нет дорожки ' + name); const c = L.col * 3, last = isLast(name);
    if (L.fluid) return tapPipe(L, y, last);
    if (last) { L.end = y; g.belt(c, y, RIGHT); } else g.put('splitter', c, y + 1, UP);
    g.belt(c + 1, y, RIGHT); let x = c + 2;
    while (x + 1 < X0) { const o = x + 4 < X0 ? x + 5 : x + 2; g.put('under', x, y, RIGHT, {io: 'in'}); g.put('under', o, y, RIGHT, {io: 'out'}); x = o + 1; }
    for (; x <= X0; x++) g.belt(x, y, RIGHT);
  }
  function hopPipes(x, to, y, net) {       // от клетки x вправо до клетки to, вход и выход в промежутках шины
    while (x <= to) { if (x === to) { g.put('pipe', x, y, 0, {net}); break; } let o = Math.min(x + 10, to); while (o < to && o % 3 === 0) o--; while (o < to && (o + 1) % 3 === 0) o--; if (o - x < 1) throw new Error('труба на шине'); const a = g.put('pipe_under', x, y, LEFT, {net}), b = g.put('pipe_under', o, y, RIGHT, {net}); a.mate = b; b.mate = a; x = o + 1; }
  }
  function tapPipe(L, y, last) { const c = L.col * 3; L.nodes.push(y); if (last) L.end = y; hopPipes(c + 1, X0 - 1, y, L.name); }
  // Выход ряда: из клетки (X0, y) влево на новую дорожку
  function send(name, y, fluid) {
    const c = freeCol(y), L = lane(name, c, y, fluid); if (fluid) { hopPipes(c * 3 + 1, X0 - 1, y, name); return L; }
    let x = X0; for (; x % 3 !== 1 || x > X0 - 2; x--) { if (x === c * 3) return L; g.belt(x, y, LEFT); }
    while (x > c * 3 + 1) { const o = x - 3 > c * 3 + 1 ? x - 5 : x - 2; g.put('under', x, y, LEFT, {io: 'in'}); g.put('under', o, y, LEFT, {io: 'out'}); x = o - 1; }
    if (x === c * 3 + 1) g.belt(x, y, LEFT); return L;
  }
  // Колбы уходят влево через всю шину к своей колонке и вниз к лабораториям
  function sendFlask(k, y) {
    const cx = -2 - FLASKS.indexOf(k); let x = X0; for (; x > X0 - 2; x--) g.belt(x, y, LEFT); while (x >= 1) { const o = Math.max(x - 5, -1); g.put('under', x, y, LEFT, {io: 'in'}); g.put('under', o, y, LEFT, {io: 'out'}); x = o - 1; }
    for (; x > cx; x--) if (!g.at(x, y)) g.belt(x, y, LEFT); flask[k] = [cx, y];
  }
  const flask = {};
  // Подать предметы на ленту ряда yt. Возвращает последнюю занятую строку ответвлений
  function bring(items, yt, first, far) {
    const cx = far ? X0 + 2 : X0 + 1; let y;
    if (items.length === 1) { tap(items[0], first); y = first; g.belt(X0 + 1, y, y === yt ? RIGHT : far ? RIGHT : UP); if (y !== yt && far) { g.col(X0 + 2, y, yt + 1, UP); g.belt(X0 + 2, yt, RIGHT); } else if (y === yt) g.belt(X0 + 2, yt, RIGHT); return first; }
    tap(items[0], first); tap(items[1], first + 2); g.belt(X0 + 1, first, DOWN); g.belt(X0 + 1, first + 2, UP); y = first + 1; g.belt(X0 + 1, y, RIGHT); if (y === yt) g.belt(X0 + 2, y, RIGHT); else { g.col(X0 + 2, y, yt + 1, UP); g.belt(X0 + 2, yt, RIGHT); } return first + 2;
  }
  const speedOf = t => BUILD[t].speed || 1, INS = {inserter: .8, fast_inserter: 2.2, long_inserter: 1.15};
  const has = (belt, r) => belt && belt.some(n => NAMESOF(n).some(i => RECIPES[r].in[i]));
  const NAMESOF = n => (NAMES[n] || n).split('|');
  const load = (belt, r, t, slow) => { if (slow) return .1; let s = 0; for (const n of belt) for (const i of NAMESOF(n)) s += RECIPES[r].in[i] || 0; return s * speedOf(t) / RECIPES[r].t; };
  /* Ряд машин. A — дальняя лента сверху, B — ближняя, C — снизу. Каждая: список из одной или двух дорожек (две ложатся по сторонам ленты).
     groups: [{m: [рецепты], out: дорожка | {flask} | 'chest', link: [[откуда, куда]]}] */
  function rowS({A, B, C, type = 'assembler', groups, fast = false, pair, lim}) {
    let mach = groups.reduce((a, q) => a + q.m.length, 0);
    // высота: считаем строки от верхней ленты ya
    const ra = A.length === 2 ? 1 : 0, lastA = A.length === 2 ? 1 : 0, bFirst = lastA + 2, lastB = B ? bFirst + (B.length === 2 ? 2 : 0) : lastA, U = C ? 8 : 7, chest = groups.every(q => q.out === 'chest');
    const two = C && C.length === 2, base = two ? 10 : C ? 9 : 7, outs = chest ? 0 : groups.length, bottom = Math.max(chest ? 7 : base + (pair ? 2 : outs - 1), lastB + 1, C ? 8 : 0), ya = Y - bottom - 1 + 0;
    if (lastB + 1 > base - 1 && !chest && lastB >= base) throw new Error('ряд: выход мешает входу');
    bring(A, ya, ya - ra); if (B) bring(B, ya + 1, ya + bFirst, true); if (C) { bring(C, ya + 7, two ? ya + 6 : ya + 7); }
    let x = M0; const spots = []; for (const [k, q] of groups.entries()) { if (k && q.out !== 'chest') x++; q.x0 = x; q.pos = []; for (const [i, r] of q.m.entries()) { if (i && (q.link || []).some(([a, b]) => a === i - 1 && b === i || a === i && b === i - 1)) x++; q.pos.push(x); spots.push([x, r, q, i]); x += 3; } q.x1 = x - 1; }
    const xe = x - 1; g.row(M0, xe, ya, RIGHT); if (B) g.row(M0, xe, ya + 1, RIGHT); if (C) g.row(M0, xe, ya + 7, RIGHT);
    for (const [mx, r, q, i] of spots) {
      const t = q.type || type, slow = q.out === 'chest'; g.put(t, mx, ya + 3, 0, {rec: r}); let k = 0; const top = [0, 1, 2];
      if (has(A, r)) { let s = load(A, r, t, slow); if (!B) { while (s > 0 && top.length) { const f = 'long_inserter'; g.put(f, mx + top.shift(), ya + 2, DOWN); s -= INS[f]; } } else { while (s > 0 && top.length > 1) { g.put('long_inserter', mx + top.shift(), ya + 2, DOWN); s -= INS.long_inserter; } } }
      if (B && has(B, r)) { let s = load(B, r, t, slow); while (s > 0 && top.length) { const f = fast && s > .5 ? 'fast_inserter' : 'inserter'; g.put(f, mx + top.shift(), ya + 2, DOWN); s -= INS[f]; } if (s > .05) console.log('  мало манипуляторов', r, s.toFixed(2)); }
      if (C && has(C, r)) g.put(fast && load(C, r, t) > .5 ? 'fast_inserter' : 'inserter', mx, ya + 6, UP);
      for (const [a, b] of q.link || []) if (a === i) { const o = q.pos[b]; g.put('inserter', o > mx ? mx + 3 : mx - 1, ya + 4, o > mx ? RIGHT : LEFT); }
      if (q.out === 'chest' && !(q.hide || []).includes(i)) { g.put(C ? 'long_inserter' : 'inserter', mx + 1, ya + 6, DOWN); g.put(q.box || 'chest', mx + 1, ya + U, 0, {lim: (q.lim || {})[r] || 1}); }
      else if (q.out !== 'chest' && !(q.hide || []).includes(i)) { let s = RECIPES[r].n * speedOf(t) / RECIPES[r].t; const bot = [1, 2, 0]; if (C) bot.pop(); while (s > 0 && bot.length) { const f = C ? 'long_inserter' : fast && s > .5 ? 'fast_inserter' : 'inserter'; g.put(f, mx + bot.shift(), ya + 6, DOWN); s -= INS[f]; } if (s > .05) console.log('  мало манипуляторов на выходе', r, s.toFixed(2)); }
    }
    if (!chest) for (const [k, q] of groups.entries()) {
      const R = ya + base + (pair ? k * 2 : k), u = ya + U; if (u === R) { g.row(q.x1, X0 + 2, u, LEFT); } else if (two) { g.row(q.x1, X0 + 3, u, LEFT); g.col(X0 + 2, u, R - 1, DOWN); g.belt(X0 + 2, R, LEFT); } else { g.row(q.x1, q.x0 + 1, u, LEFT); g.col(q.x0, u, R - 1, DOWN); g.row(q.x0, X0 + 2, R, LEFT); }
      if (pair) { g.belt(X0 + 1, R, k ? UP : DOWN); } else { g.belt(X0 + 1, R, LEFT); if (q.out.flask) sendFlask(q.out.flask, R); else { send(q.out, R); if (q.as) NAMES[q.out] = q.as; } }
    }
    if (pair) { g.belt(X0 + 1, ya + base + 1, LEFT); send(pair, ya + base + 1); NAMES[pair] = pair; }
    Y = ya - ra; return ya;
  }
  // Ряд с одной жидкостью снизу: сверху дальняя лента увозит готовое, ближняя привозит детали
  function rowF({B, fluid, type = 'assembler2', m, out, feed}) {
    const lastB = B ? 2 + (B.length === 2 ? 2 : 0) : 0, ya = Y - 8; if (B) bring(B, ya + 1, ya + 1 + (B.length === 2 ? 1 : 0) + (B.length === 2 ? 0 : 1), true);
    let x = M0; const xe = M0 + (m.length + (feed ? feed.n : 0)) * 3 - 1; g.row(xe, X0 + 1, ya, LEFT); send(out, ya); if (feed) g.row(xe, M0, ya + 1, LEFT); else g.row(M0, xe, ya + 1, RIGHT);
    const pins = [];
    for (const r of m) { const t = RECIPES[r].by === 'chem' ? 'chem' : type, e = g.put(t, x, ya + 3, DOWN, {rec: r}); g.put(load(feed ? [feed.r] : B, r, t) > .5 ? 'fast_inserter' : 'inserter', x, ya + 2, DOWN); g.put('long_inserter', x + 1, ya + 2, UP); x += 3; }
    if (feed) for (let k = 0; k < feed.n; k++, x += 3) { g.put('chem', x, ya + 3, DOWN, {rec: feed.rec}); g.put('fast_inserter', x + 1, ya + 2, UP); }
    tap(fluid, ya + 6); for (let i = X0; i <= xe; i++) g.put('pipe', i, ya + 6, 0, {net: fluid}); Y = ya; return ya;
  }
  // Зелёные схемы: автомат кабеля кладёт прямо в автомат схем
  function rowCircuit({n, type, copper, iron, out, fast}) {
    const ya = Y - 13, i = fast ? 'fast_inserter' : 'inserter', step = fast ? 3 : 4, gap = fast ? 0 : 1; tap(copper, ya); g.row(X0 + 1, M0 + n * step - 1 + gap, ya, RIGHT); tap(iron, ya + 11); g.row(X0 + 1, M0 + n * step - 1 + gap, ya + 11, RIGHT);
    for (let k = 0; k < n; k++) { const x = M0 + gap + k * step; g.put(type, x, ya + 2, 0, {rec: 'cable'}); g.put(type, x, ya + 6, 0, {rec: 'circuit'}); g.put(i, x, ya + 1, DOWN); if (!fast) g.put(i, x + 1, ya + 1, DOWN); for (let q = 0; q < (fast ? 2 : 3); q++) g.put(i, x + q, ya + 5, DOWN); g.put('long_inserter', x, ya + 9, UP); g.put(i, x + 1, ya + 9, DOWN); }
    g.row(M0 + n * step - 1 + gap, X0 + 1, ya + 10, LEFT); send(out, ya + 10); Y = ya;
  }
  const page = (id, pole, f) => { const p = {id, y1: Y - 1, pole, from: g.l.length, ins: []}; g.page = id; f(p); p.y0 = Y; p.to = g.l.length; pages.push(p); };

  // Начало шины
  const COLS = {iron: 0, iron2: 1, copper: 2, copper2: 3, steel: 4, coal: 5, sb: 6}; NAMES.sb = 'stone|brick'; NAMES.iron2 = 'iron_plate'; NAMES.iron = 'iron_plate'; NAMES.copper = NAMES.copper2 = 'copper_plate';
  page('gear', 'pole', p => {
    for (const n in COLS) lane(n, COLS[n], n === 'sb' ? Y - 2 : Y - 1);
    const s = COLS.sb * 3; g.belt(s - 1, Y - 1, UP); g.belt(s + 1, Y - 1, UP); g.belt(s - 1, Y - 2, RIGHT); g.belt(s + 1, Y - 2, LEFT);
    p.ins = [['iron_plate', 0], ['iron_plate', 3], ['copper_plate', 6], ['copper_plate', 9], ['steel', 12], ['coal', 15], ['stone', s - 1], ['brick', s + 1]].map(([i, x]) => ({i, x, y: Y - 1, d: 0})); Y -= 3;
    rowS({A: ['iron'], groups: [{m: ['pipe']}, {m: ['gear', 'gear', 'gear', 'gear']}], pair: 'gear|pipe'});
  });
  page('circuit', 'pole', () => rowCircuit({n: 5, type: 'assembler', copper: 'copper', iron: 'iron2', out: 'circuit'}));
  page('mall1', 'pole', () => rowS({A: ['gear|pipe'], B: ['iron', 'circuit'], groups: [{out: 'chest', m: ['under', 'belt', 'splitter'], link: [[1, 0], [1, 2]], lim: {belt: 4, under: 1, splitter: 1}}, {out: 'chest', m: ['long_inserter', 'inserter', 'fast_inserter'], link: [[1, 0], [1, 2]]}, {out: 'chest', m: ['assembler']}, {out: 'chest', m: ['drill']}, {out: 'chest', m: ['lab', 'belt'], hide: [1], link: [[1, 0]]}]}));
  page('red', 'pole', () => rowS({A: ['gear|pipe'], B: ['copper'], groups: [{m: Array(5).fill('red'), out: {flask: 'red'}}]}));
  page('green', 'pole', () => {
    rowS({A: ['gear|pipe'], B: ['iron', 'circuit'], groups: [{m: ['inserter'], out: 'inserter'}, {m: ['belt'], out: 'belt'}]});
    rowS({A: ['inserter'], B: ['belt'], groups: [{m: Array(6).fill('green'), out: {flask: 'green'}}]});
  });
  page('mall2', 'pole', () => {
    rowS({A: ['gear|pipe'], B: ['steel', 'circuit'], C: ['iron2'], groups: [{out: 'chest', m: ['assembler', 'assembler2'], hide: [0], link: [[0, 1]]}, {out: 'chest', m: ['pipe_under']}, {out: 'chest', m: ['chem']}, {out: 'chest', m: ['pumpjack']}, {out: 'chest', m: ['steel_chest']}, {out: 'chest', m: ['tank']}]});
    rowS({A: ['copper2'], B: ['iron', 'steel'], C: ['sb'], groups: [{out: 'chest', m: ['cable', 'medium_pole', 'stick'], hide: [0, 2], link: [[0, 1], [2, 1]], lim: {medium_pole: 2}}, {out: 'chest', m: ['steel_furnace'], lim: {steel_furnace: 2}}, {out: 'chest', m: ['wall'], lim: {wall: 2}}, {out: 'chest', m: ['mag'], lim: {mag: 2}}]});
  });
  page('engine', 'medium_pole', () => rowS({A: ['gear|pipe'], B: ['steel'], type: 'assembler2', groups: [{m: Array(4).fill('engine_unit'), out: 'engine_unit'}]}));
  page('oil', 'medium_pole', p => oil(p));
  page('adv', 'medium_pole', () => {
    rowS({A: ['copper'], type: 'assembler2', fast: true, groups: [{m: ['cable', 'cable'], out: 'cable'}]});
    rowS({A: ['plastic|sulfur'], B: ['circuit', 'cable'], type: 'assembler2', fast: true, groups: [{m: Array(12).fill('adv_circuit'), out: 'adv_circuit'}]});
  });
  page('blue', 'medium_pole', () => rowS({A: ['plastic|sulfur'], B: ['adv_circuit', 'engine_unit'], type: 'assembler2', groups: [{m: Array(6).fill('blue'), out: {flask: 'blue'}}]}));
  page('circuit2', 'medium_pole', () => rowCircuit({n: 7, type: 'assembler2', copper: 'copper2', iron: 'iron', out: 'circuit2', fast: true})); NAMES.circuit2 = 'circuit';
  page('purple', 'medium_pole', () => {
    rowS({A: ['iron2'], B: ['sb'], C: ['steel'], type: 'assembler2', fast: true, groups: [{m: ['stick', 'rail'], hide: [0], link: [[0, 1]], out: 'rail'}]});
    rowS({A: ['sb'], B: ['adv_circuit', 'circuit2'], C: ['steel', 'rail'], type: 'assembler2', fast: true, groups: [{m: ['prod_module', 'purple', 'electric_furnace', 'purple', 'prod_module'], hide: [0, 2, 4], link: [[0, 1], [2, 1], [2, 3], [4, 3]], out: {flask: 'purple'}}]});
  });
  page('robot', 'medium_pole', () => {
    rowF({B: ['iron2', 'copper2'], fluid: 'acid', m: ['battery'], out: 'battery'});
    rowF({B: ['engine_unit', 'circuit2'], fluid: 'lube', m: ['electric_engine', 'electric_engine'], out: 'electric_engine'});
    rowS({A: ['battery', 'electric_engine'], B: ['circuit2', 'steel'], type: 'assembler2', groups: [{m: ['robot_frame', 'robot_frame', 'robot_frame'], out: 'robot_frame'}]});
  });
  page('proc', 'medium_pole', () => rowF({B: ['circuit2', 'adv_circuit'], fluid: 'acid', m: Array(4).fill('proc_unit'), out: 'proc_unit'}));
  page('lds', 'medium_pole', () => rowS({A: ['plastic|sulfur'], B: ['steel', 'copper'], type: 'assembler2', fast: true, groups: [{m: Array(5).fill('lds'), out: 'lds'}]}));
  page('yellow', 'medium_pole', () => rowS({A: ['lds', 'proc_unit'], B: ['robot_frame'], type: 'assembler2', groups: [{m: ['yellow', 'yellow'], out: {flask: 'yellow'}}]}));
  page('bots', 'medium_pole', () => rowS({A: ['robot_frame', 'adv_circuit'], B: ['circuit2', 'steel'], type: 'assembler2', groups: [{out: 'chest', m: ['build_bot']}, {out: 'chest', m: ['logi_bot']}, {out: 'chest', m: ['storage', 'steel_chest', 'provider'], hide: [1], link: [[1, 0], [1, 2]]}, {out: 'chest', m: ['speed_module']}, {out: 'chest', m: ['prod_module']}]}));
  page('fuel', 'medium_pole', () => rowF({fluid: 'light', m: Array(5).fill('rocket_fuel'), out: 'rocket_fuel', feed: {n: 3, r: 'solid', rec: 'solid_light'}}));
  page('silo', 'medium_pole', p => {
    const ya = Y - 14; bring(['lds', 'proc_unit'], ya, ya - 1); bring(['rocket_fuel'], ya + 1, ya + 3, true); g.row(M0, M0 + 9, ya, RIGHT); g.row(M0, M0 + 9, ya + 1, RIGHT);
    g.put('silo', M0 + 1, ya + 3, 0, {rec: 'rocket_part'}); g.put('long_inserter', M0 + 2, ya + 2, DOWN); g.put('long_inserter', M0 + 3, ya + 2, DOWN); g.put('long_inserter', M0 + 5, ya + 2, DOWN); g.put('inserter', M0 + 6, ya + 2, DOWN); Y = ya - 1;
  });
  page('black', 'medium_pole', () => {
    rowS({A: ['iron', 'coal'], B: ['copper2', 'steel'], C: ['sb'], type: 'assembler2', groups: [{m: ['mag', 'pmag'], hide: [0], link: [[0, 1]], out: 'pmag'}, {m: Array(3).fill('grenade'), out: 'grenade'}, {m: ['wall'], out: 'wall'}]});
    rowS({A: ['pmag', 'grenade'], B: ['wall'], type: 'assembler2', groups: [{m: Array(3).fill('black'), out: {flask: 'black'}}]});
  });

  // ---------- нефть ----------
  function oil(p) {
    const net = {water: [], crude: [], heavy: [], light: [], gas: [], acid: [], lube: [], heavy2: [], light2: []}, pins = (e, list) => { const l = portsOf(e); for (const [k, f] of Object.entries(list)) { const q = l.filter(v => v.f === k)[0]; net[f].push([q.x, q.y]); } };
    const R = Y - 11, right = M0 + 38;                                     // верх нефтезаводов
    for (let k = 0; k < 4; k++) { const e = g.put('refinery', M0 + 3 + k * 8, R, 0, {rec: 'basic_oil', will: 'adv_oil'}); pins(e, {i0: 'water', i1: 'crude', o0: 'heavy', o1: 'light', o2: 'gas'}); }
    // ряд крекинга и цистерны
    const Q = R - 13, ch = [['crack_heavy', 'heavy2', 'light'], ['crack_heavy', 'heavy2', 'light'], ['crack_light', 'light2', 'gas'], ['crack_light', 'light2', 'gas'], ['crack_light', 'light2', 'gas'], ['crack_light', 'light2', 'gas'], ['lube', 'heavy', 'lube']];
    const made = ch.map(([r, i, o], k) => { const e = g.put('chem', M0 + 3 + k * 5, Q, DOWN, {rec: r}); const l = portsOf(e); pins(e, r === 'lube' ? {i0: i, o0: o} : {i0: i, i1: 'water', o0: o}); return e; });
    // ряд пластика: лента P вывозит, лента P+1 привозит уголь и железо
    const P = Q - 13; bring(['coal', 'iron2'], P + 1, P + 2, true); g.row(M0, M0 + 20, P + 1, RIGHT); g.row(M0 + 20, X0 + 1, P, LEFT); send('plastic|sulfur', P);
    for (let k = 0; k < 3; k++) { const e = g.put('chem', M0 + 7 + k * 5, P + 3, DOWN, {rec: 'plastic'}); pins(e, {i0: 'gas'}); g.put('inserter', e.x, P + 2, DOWN); g.put('long_inserter', e.x + 1, P + 2, UP); g.put('long_inserter', e.x + 2, P + 2, UP); }
    const su = g.put('chem', M0 + 17, P - 4, 0, {rec: 'sulfur'}); pins(su, {i0: 'water', i1: 'gas'}); g.put('fast_inserter', M0 + 18, P - 1, DOWN);
    const ac = g.put('chem', M0 + 6, P - 4, RIGHT, {rec: 'acid'}); pins(ac, {i0: 'water', o0: 'acid'}); g.put('fast_inserter', M0 + 6, P - 1, UP); g.put('long_inserter', M0 + 7, P - 1, UP);
    const top = P - 8;
    const th = g.put('tank', M0 + 35, R - 6, 0), tl = g.put('tank', M0 + 35, Q - 6, 0); pins(th, {}); const tp = (t, f, k) => { const q = portsOf(t)[k]; net[f].push([q.x, q.y]); }; tp(th, 'heavy', 1); tp(tl, 'light', 1);
    // выходы на шину
    for (const [f, y] of [['lube', Q - 4], ['light', Q - 6], ['acid', P - 6]]) { send(f, y, true); net[f].push([X0, y]); }
    net.water.push([right, R + 8]); net.crude.push([right, R + 6]); p.ins.push({i: 'water', x: right, y: R + 8, d: 3}, {i: 'crude', x: right, y: R + 6, d: 3});
    Object.assign(net.crude, {w: 1}); Object.assign(net.heavy, {w: 2}); Object.assign(net.light, {w: 3}); Object.assign(net.gas, {w: 4}); Object.assign(net.water, {w: 5}); net.acid.w = 0; net.lube.w = 0;
    // крекинг получает только лишнее: насос включается, когда в цистерне много
    for (const [t, f, n] of [[th, 'heavy', 3000], [tl, 'light', 6000]]) { const e = g.put('mover', t.x - 3, t.y + 2, UP, {cc: {on: {a: f, op: '>', b: n}}}); pins(e, {i0: f, o0: f + '2'}); g.links.push(['r', t, e]); }
    net.heavy2.w = 1.5; net.light2.w = 2.5; if (uses) plumb(g, net, [X0, top, right, Y - 1]); Y = top;
  }

  const height = Y;
  // дорожки шины
  for (const L of live) {
    const c = L.col * 3, end = L.end ?? height;
    if (!L.fluid) { for (let y = L.y; y >= end; y--) if (!g.at(c, y)) g.belt(c, y, UP); continue; }
    for (const p of pages) for (const y of [p.y0, p.y1]) if (y <= L.y && y >= end) L.nodes.push(y);      // на стыках страниц обычная труба: между ними можно вставить зазор
    const ns = [...new Set(L.nodes)].sort((a, b) => b - a); for (const y of ns) g.put('pipe', c, y, 0, {net: L.name});
    for (let k = 1; k < ns.length; k++) { let a = ns[k - 1] - 1; const b = ns[k] + 1; while (a >= b) { if (a === b) { g.put('pipe', c, a, 0, {net: L.name}); break; } const o = Math.max(a - 10, b); const u = g.put('pipe_under', c, a, DOWN, {net: L.name}), v = g.put('pipe_under', c, o, UP, {net: L.name}); u.mate = v; v.mate = u; a = o - 1; } }
  }
  for (const k in flask) { const [x, y] = flask[k]; for (let q = y; q <= -1; q++) if (!g.at(x, q)) g.belt(x, q, DOWN); }
  // столбы страница за страницей
  if (!uses) return {count};
  // ток для лабораторий: столбы между дорожками в самом начале шины
  let last = []; for (let x = 2; x < X0 + 3; x += 6) last.push(g.put('pole', x, -1));
  for (const p of pages) { const l = g.l.filter(e => e.y >= p.y0 && e.y <= p.y1); const m = wire(g, l, p.pole, last.slice(-60), (x, y) => y >= p.y0 && y <= p.y1 && x > X0); last = last.concat(m);
    // у краёв страницы нужен столб, чтобы ток перешёл через зазор
    for (const top of [true, false]) { const edge = e => top ? e.y - p.y0 : p.y1 - e.y, own = last.filter(e => e.y >= p.y0 && e.y <= p.y1 && e.x > X0); if (own.some(e => edge(e) <= 3 && e.x < X0 + 24)) continue;
      let best = null, bd = 1e9; for (let y = p.y0; y <= p.y1; y++) for (let x = X0 + 1; x < X0 + 24; x++) if (edge({y}) <= 3 && !g.at(x, y)) { const d = Math.min(...own.map(e => Math.hypot(e.x - x, e.y - y) - Math.min(BUILD[p.pole].reach, BUILD[e.type].reach))); if (d <= 0 && x < bd) { bd = x; best = [x, y]; } } if (!best) throw new Error('нет столба у края: ' + p.id); last.push(g.put(p.pole, ...best)); } }
  return {g, pages, lanes, count, flask, height};
}

// ---------- отдельные чертежи ----------
const single = (f, pole) => { const g = new Grid(), ins = []; f(g, ins); if (pole) wire(g, g.l.slice(), pole, g.l.filter(e => e.type === 'pole'), () => true); return {g, ins}; };
const mark = (g, ins, i, x, y, d) => ins.push({i, x, y, d});
// Лаборатории стоят ниже и левее начала шины. Колбы попарно ложатся на три ленты
const labs = () => single((g, ins) => {
  const T = 8, L = 12, H = T + L * 3 - 1; FLASKS.forEach((k, i) => mark(g, ins, k, -2 - i, 0, DOWN));
  g.put('pole', -1, 4); g.belt(-2, 0, RIGHT); g.belt(-1, 0, DOWN); g.belt(-1, 1, LEFT); g.belt(-3, 0, DOWN); g.belt(-3, 1, RIGHT); g.col(-2, 1, H, DOWN);
  g.col(-4, 0, 1, DOWN); g.belt(-4, 2, RIGHT); g.belt(-3, 2, DOWN); g.belt(-3, 3, LEFT); g.col(-5, 0, 2, DOWN); g.belt(-5, 3, RIGHT); g.belt(-4, 3, DOWN); g.belt(-4, 4, RIGHT); g.col(-3, 4, H, DOWN);
  g.col(-6, 0, 3, DOWN); g.belt(-6, 4, RIGHT); g.belt(-5, 4, DOWN); g.belt(-5, 5, LEFT); g.col(-7, 0, 4, DOWN); g.belt(-7, 5, RIGHT); g.belt(-6, 5, DOWN); g.row(-6, -8, 6, LEFT); g.col(-9, 6, H, DOWN);
  for (let k = 0; k < L; k++) { const y = T + k * 3; g.put('lab', -7, y); g.put('inserter', -4, y, LEFT); g.put('long_inserter', -4, y + 1, LEFT); g.put('inserter', -8, y, RIGHT); }
}, 'pole');
// Руда и уголь входят снизу, плиты выходят сверху
const smelter = () => single((g, ins) => {
  mark(g, ins, 'iron_ore', 5, 30, UP); mark(g, ins, 'coal', 2, 30, UP); g.col(5, 30, 27, UP); g.put('splitter', 5, 26, UP); g.row(5, 1, 25, LEFT); g.row(6, 9, 25, RIGHT);
  g.belt(2, 30, UP); g.put('splitter', 2, 29, UP); g.row(2, 0, 28, LEFT); g.col(-1, 28, 26, UP); g.belt(-1, 25, RIGHT); g.belt(3, 28, RIGHT); g.put('under', 4, 28, RIGHT, {io: 'in'}); g.put('under', 6, 28, RIGHT, {io: 'out'}); g.row(7, 10, 28, RIGHT); g.col(11, 28, 26, UP); g.belt(11, 25, LEFT);
  g.col(0, 25, 0, UP); g.col(10, 25, 0, UP); g.col(5, 23, 0, UP); for (let k = 0; k < 12; k++) { const y = k * 2; g.put('furnace', 2, y); g.put('furnace', 7, y); g.put('inserter', 1, y, RIGHT); g.put('inserter', 4, y, RIGHT); g.put('inserter', 9, y, LEFT); g.put('inserter', 6, y, LEFT); }
}, 'pole');
const mine = () => single(g => { g.col(3, 19, 0, UP); for (const y of [0, 3, 7, 10, 14, 17]) { g.put('drill', 0, y, RIGHT); g.put('drill', 4, y, LEFT); } }, 'pole');
const steam = () => single((g, ins) => {
  let x = 1; mark(g, ins, 'water', 0, 12, RIGHT); mark(g, ins, 'coal', 0, 14, RIGHT); g.put('pipe', 0, 12);
  for (let k = 0; k < 10; k++) { if (k && k % 2 === 0) g.put('pipe', x++, 12); g.put('boiler', x, 11, UP); g.put('engine', x, 6, UP); g.put('engine', x, 1, UP); g.put('burner_inserter', x + 1, 13, UP); x += 3; } g.row(0, x - 1, 14, RIGHT);
}, 'pole');
const sun = () => single(g => { for (const x of [0, 3, 7, 10, 14, 17]) for (let k = 0; k < 4; k++) g.put('solar', x, k * 3); for (const x of [0, 2, 4, 7, 9, 11, 14, 16, 18]) for (const y of [12, 14]) g.put('accumulator', x, y); }, 'medium_pole');
const guard = () => single((g, ins) => { mark(g, ins, 'mag', 0, 6, RIGHT); g.row(0, 23, 6, RIGHT); for (let x = 0; x < 24; x++) for (const y of [0, 1]) g.put('wall', x, y); for (const x of [2, 8, 14, 20]) { g.put('turret', x, 3); g.put('inserter', x, 5, UP); } }, 'pole');
const beton = () => single((g, ins) => { mark(g, ins, 'water', 4, 4, UP); g.put('assembler2', 3, 0, DOWN, {rec: 'concrete'}); g.put('pipe', 4, 3); g.put('pipe', 4, 4); g.put('steel_chest', 1, 0); g.put('steel_chest', 1, 2); g.put('inserter', 2, 0, RIGHT); g.put('inserter', 2, 2, RIGHT); g.put('inserter', 6, 1, RIGHT); g.put('steel_chest', 7, 1); }, 'medium_pole');

// ---------- запись ----------
// Группы одинаковых построек: [тип, сторона, настройки, координаты]. Конвейеры пишутся отрезками: x, y, длина
function pack(ents, links, ins) {
  const l = ents.slice().sort((a, b) => a.y - b.y || a.x - b.x), m = new Map(), done = new Set(), key = (x, y) => x + ',' + y, belts = new Map(l.filter(e => e.type === 'belt').map(e => [key(e.x, e.y), e]));
  const group = e => { const o = {}; for (const k of ['rec', 'will', 'io', 'lim', 'cc']) if (e[k] !== undefined && !(k === 'io' && e.io === 'in')) o[k] = e[k]; const k = JSON.stringify([e.type, BUILD[e.type].dir ? e.d : 0, Object.keys(o).length ? o : 0]); if (!m.has(k)) m.set(k, []); return m.get(k); };
  for (const e of l) {
    if (e.type !== 'belt') { group(e).push(e.x, e.y); continue; } if (done.has(e)) continue;
    let a = e; for (let q; (q = belts.get(key(a.x - DX[a.d], a.y - DY[a.d]))) && q.d === a.d; ) a = q; let n = 0; for (let q = a; q && q.d === a.d && !done.has(q); q = belts.get(key(q.x + DX[a.d], q.y + DY[a.d]))) { done.add(q); n++; } group(a).push(a.x, a.y, n);
  }
  return {g: [...m].map(([k, v]) => [...JSON.parse(k), v]), ...(links && links.length ? {w: links.map(([c, a, b]) => [c, a.x, a.y, b.x, b.y])} : {}), ...(ins.length ? {ins: ins.map(q => [q.i, q.x, q.y, q.d])} : {})};
}

module.exports = {factory, Grid, plumb, wire, portsOf, G, FLASKS, build};
function build() { const a = factory(null, 34); for (let n = 12; ; n++) try { return Object.assign(factory(a.count, n), {n}); } catch (e) { if (!/нет места на шине/.test(e.message)) throw e; } }
if (require.main === module) {
  const b = build(), out = {}; for (const p of b.pages) { const l = b.g.l.filter(e => e.y >= p.y0 && e.y <= p.y1), has = new Set(l); out[p.id] = pack(l, b.g.links.filter(q => has.has(q[1])), p.ins); out[p.id].y = [p.y0, p.y1]; }
  const lab = labs(); out.labs = pack(lab.g.l, [], lab.ins); out.labs.y = [0, 43];
  for (const [k, f] of Object.entries({mine, smelter, steam, sun, guard, beton})) { const q = f(); out[k] = pack(q.g.l, [], q.ins); }
  const txt = `'use strict';\n// Собрано программой tools/book.js, руками не править\nconst BOOKBUS = ${b.n * 3}, BOOKDATA = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`).join(',\n')}\n};\n`;
  fs.writeFileSync(dir + 'bookdata.js', txt); console.log('страниц', Object.keys(out).length, 'построек', b.g.l.length, 'высота', -b.height, 'дорожек', b.n, 'байт', txt.length);
}
