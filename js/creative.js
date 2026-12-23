'use strict';
// Творческий режим: отдельный мир для проверок. Предметы не кончаются, вся наука открыта, ничто не мешает строить.
const LOTS = 1e6;                 // столько «есть» каждого предмета; на экране это ∞

// Рюкзак без дна: спросить можно про любой предмет, а записать в него ничего нельзя
const bottomless = () => new Proxy({}, {
  get: (_, i) => Object.hasOwn(ITEMS, i) ? LOTS : undefined, set: () => true, deleteProperty: () => true,
  has: (_, i) => Object.hasOwn(ITEMS, i), ownKeys: () => Object.keys(ITEMS),
  getOwnPropertyDescriptor: (_, i) => Object.hasOwn(ITEMS, i) ? {value: LOTS, writable: true, enumerable: true, configurable: true} : undefined
});
// Зовётся и для нового мира, и после загрузки: наука, появившаяся в новой версии игры, тоже откроется
function creativeInit() {
  REACH = S.creative ? 1e5 : 10; if (!S.creative) return;
  S.inv = bottomless(); S.hp = HP; S.queue = []; S.goal = GOALS.length; S.rq = []; S.rp = {}; S.wreck = false;
  for (const t in TECH) if (!endless(t)) S.tech[t] = true;
}
// Бесконечный сундук отдаёт выбранный предмет, а всё, что в него положили, исчезает
function tickSource(e) { const n = e.flt ? 1 : 0, k = Object.keys(e.inv); if (k.length !== n || (n && e.inv[e.flt] !== LOTS)) e.inv = n ? {[e.flt]: LOTS} : {}; }
// Бесконечная труба держит всю линию полной, а без выбора сливает её
function tickTap(e) {
  const s = e.nodes && e.nodes.p.net; if (!s || s.mix || s.water) return;
  if (!e.flt) { if (s.vol > 0) { s.vol = 0; s.liq = null; } return; }
  if (e.flt === 'steam') { if (s.members.length) s.pool = s.cap; return; }
  if (!s.members.length && (!s.liq || s.liq === e.flt)) { s.liq = e.flt; s.vol = s.lcap; }
}
// Отряд жуков для проверки обороны: встаёт поодаль и идёт к игроку
function swarm(k, n) {
  if (!S.war) setWar(true); const a = Math.random() * Math.PI * 2; let made = 0;
  for (let i = 0; i < n && S.foes.length < 200; i++) {
    let x, y, t = 0; do { const b = a + (Math.random() - .5) * .9 + t * .4, r = 18 + Math.random() * 5; x = S.me.x + Math.cos(b) * r; y = S.me.y + Math.sin(b) * r; } while (++t < 12 && (tile(Math.floor(x), Math.floor(y)).water || entAt(Math.floor(x), Math.floor(y))));
    S.foes.push({k, x, y, hp: FOES[k].hp, m: 'a', hx: x, hy: y, a: 0, path: [[S.me.x, S.me.y]]}); made++;
  }
  return made;
}
// Перевести часы на утро или на ночь, не трогая остального счёта времени
function setHour(q) { const d = Math.round(((q - dayTime() + DAY) % DAY) * TPS); S.t += d; }
// Гнездо для проверки ракет, бомбы и артиллерии: в 45 клетках, сразу на карте
function farNest() {
  if (!S.war) setWar(true); const a0 = Math.random() * 6.28;
  for (let k = 0; k < 40; k++) {
    const a = a0 + k * .7, x = Math.round(S.me.x + Math.cos(a) * 45), y = Math.round(S.me.y + Math.sin(a) * 45), z = NEST.hive.size; let ok = true;
    for (let j = -1; j <= z && ok; j++) for (let i = -1; i <= z; i++) if (tile(x + i, y + j).water || entAt(x + i, y + j) || nestGrid.has(K(x + i, y + j))) { ok = false; break; }
    if (!ok) continue; const n = {k: 'hive', x, y, hp: NEST.hive.hp, ab: 0}; S.nests.push(n); nestTiles(n, true); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) S.seen.add(polKey(x + i * CH, y + j * CH)); return n;
  }
  return null;
}
