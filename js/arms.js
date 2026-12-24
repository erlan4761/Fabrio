'use strict';
// Тяжёлое оружие: огнемёт, ракеты, атомная бомба, капсулы, боевые дроны, мины и артиллерия. Без рисования и интерфейса.
// Рецепты, урон и дальность как в Factorio. Свои постройки и персонажа взрывы не задевают.
const ROCKETS = {rkt: [200, 0, 0], erkt: [50, 100, 6.5], nuke: [400, 1000, 35]};      // урон в цель, урон взрыва, радиус
const FLAMES = {flame_ammo: 9}, OILS = {crude: 1, heavy: 1.05, light: 1.1};
Object.assign(GUNS, {launcher: {rate: 1, range: 36, set: ROCKETS, slot: 'rkt', clip: 1}, flamer: {rate: 10, range: 15, set: FLAMES, slot: 'flame', clip: 50}});
const CAPS = ['grenade', 'cluster', 'poison', 'slow', 'defender', 'distractor', 'destroyer', 'zap_remote'];
// n — сколько дронов из капсулы, life — секунды, follow — летит за хозяином
const PETS = {defender: {n: 1, life: 45, dmg: 8, rate: 3, range: 15, hp: 60, follow: true}, distractor: {n: 3, life: 60, dmg: 10, rate: 3, range: 15, hp: 90}, destroyer: {n: 5, life: 120, dmg: 20, rate: 3, range: 15, hp: 60, follow: true}};
const CLOUDS = {poison: {r: 11, life: 45}, fire: {r: 1.6, life: 12}, ash: {r: 14, life: 180}};
const ARTY = {auto: 224, hand: 560, min: 32, dmg: 1000, r: 4};
const steps = (k, l, each) => gain(k, l) + each * levelOf(k + '_inf');
const boomUp = () => steps('explo', [.25, .2, .2, .2, .2, .4], .4), flameUp = () => steps('flame', [.2, .2, .2, .3, .3, .4], .2), laserUp = () => steps('beam', [.2, .2, .3, .4, .5, .7], .7), laserRate = () => gain('beamrate', [.1, .2, .3, .3, .4, .4, .5]);
const petMax = () => 10 + [5, 5, 10, 10].reduce((a, v, i) => a + (S.tech['follow' + (i + 1)] ? v : 0), 0) + 10 * levelOf('follow_inf'), artyRange = m => m * (1 + .3 * levelOf('arty_range_inf'));

function armsInit(o) { angryAt = -1e9; S.clouds = o.clouds || []; S.shots = o.shots || []; S.pets = (o.pets || []).map(p => ({...p, cd: 0})); S.aims = o.aims || []; S.cap = o.cap || null; S.pick = o.pick || {}; S.rkt = o.rkt || null; S.flame = o.flame || null; suitInit(o); }
const armsSave = () => ({...suitSave(), cap: S.cap, pick: S.pick, rkt: S.rkt, flame: S.flame, aims: S.aims, clouds: S.clouds.map(c => ({...c, x: +c.x.toFixed(1), y: +c.y.toFixed(1), t: +c.t.toFixed(1)})),
  shots: S.shots.map(({k, i, x, y, tx, ty}) => ({k, i, x: +x.toFixed(1), y: +y.toFixed(1), tx: +tx.toFixed(1), ty: +ty.toFixed(1)})), pets: S.pets.map(({k, x, y, t, hp, o}) => ({k, o, x: +x.toFixed(1), y: +y.toFixed(1), t: +t.toFixed(1), hp}))});

// ---------- взрывы, огонь и облака ----------
const every = f => { for (const o of [...S.foes, ...S.nests]) if (!o.dead) f(o, ...mid(o)); };
const sizeOf = o => o.k in NEST ? NEST[o.k].size / 2 : FOES[o.k].r;
function blast(x, y, r, d) { every((o, p, q) => { if (Math.hypot(p - x, q - y) < r + sizeOf(o) * .7) hitFoe(o, d, true); }); events.boom(x, y, Math.min(9, r * .6), 'fire'); }
function clearTrees(x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j < r * r) cut(Math.floor(x + i), Math.floor(y + j)); }
function addCloud(k, x, y) {
  if (k === 'fire') { const o = S.clouds.find(c => c.k === k && Math.hypot(c.x - x, c.y - y) < 1); if (o) { o.t = CLOUDS.fire.life; o.n = Math.min(4, o.n + .25); return; } if (S.clouds.length > 150) return; }
  S.clouds.push({k, x, y, t: CLOUDS[k].life, n: 1});
}
function ignite(o) { if (!(o.k in NEST)) o.fire = 30; }
function burnFoes(dt) {      // подожжённый жук теряет 100 здоровья в секунду, лужа огня жжёт всех вокруг
  const up = flameUp();
  for (const f of [...S.foes]) if (f.fire > 0) { f.fire -= dt; hitFoe(f, 100 * dt * up, true); }
  for (const c of S.clouds) {
    c.t -= dt;
    if (c.k === 'fire') { every((o, p, q) => { if (Math.hypot(p - c.x, q - c.y) < CLOUDS.fire.r + sizeOf(o)) { hitFoe(o, 13 * c.n * dt * up, true); if (c.n > 1) ignite(o); } }); if (Math.random() < .1) clearTrees(c.x, c.y, 1); }
    else if (c.k === 'poison') every((o, p, q) => { if (o.k !== 'hive' && Math.hypot(p - c.x, q - c.y) < CLOUDS.poison.r) hitFoe(o, 16 * dt, true); });
  }
  S.clouds = S.clouds.filter(c => c.t > 0);
}

// ---------- снаряды в полёте ----------
const SHOTV = {rkt: 24, erkt: 24, nuke: 18, shell: 60};
function tickShots() {
  for (const s of S.shots) {
    if (s.tg && !s.tg.dead) [s.tx, s.ty] = mid(s.tg);
    const dx = s.tx - s.x, dy = s.ty - s.y, l = Math.hypot(dx, dy), v = SHOTV[s.k] * DT; if (l > v) { s.x += dx / l * v; s.y += dy / l * v; continue; }
    s.x = s.tx; s.y = s.ty; s.done = true;
    if (s.k === 'shell') { events.sfx('boom', s.x, s.y); blast(s.x, s.y, ARTY.r, ARTY.dmg * boomUp()); clearTrees(s.x, s.y, 3); angry(s); continue; }
    const [hit, b, r] = ROCKETS[s.k], up = boomUp(); if (s.tg && !s.tg.dead) hitFoe(s.tg, hit * up, true); events.sfx(s.k === 'nuke' ? 'nuke' : 'boom', s.x, s.y);
    if (!r) events.boom(s.x, s.y, 1.2, 'fire'); else blast(s.x, s.y, r, b * up);
    if (s.k === 'nuke') { clearTrees(s.x, s.y, 30); addCloud('ash', s.x, s.y); events.nuke(s.x, s.y); }
  }
  S.shots = S.shots.filter(s => !s.done);
}
Object.assign(events, {nuke() {}});
// Обстрел будит соседей: они идут к орудию
let angryAt = -1e9;
function angry(s) {
  if (!S.war || S.t - angryAt < 300) return; angryAt = S.t; const g = S.ents.filter(e => e.type === 'arty').sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; if (!g) return;
  const n = S.nests.filter(n => n.k === 'hive' && Math.hypot(n.x - s.x, n.y - s.y) < 40)[0]; if (!n || S.foes.length > 80) return;
  const path = landPath(n.x + 1, n.y + 1, g.x, g.y); if (!path) return; for (let i = 0; i < 4 + 8 * S.evo; i++) spawn(pickFoe(), n, 'a').path = path.map(p => [p[0] + Math.random() * 3 - 1.5, p[1] + Math.random() * 3 - 1.5]);
}

// ---------- оружие в руках ----------
function fireSpecial(g, t, i) {
  const [x, y] = mid(t), a = Math.atan2(y - S.me.y, x - S.me.x);
  if (g === 'flamer') { spray(S.me.x + Math.cos(a) * .6, S.me.y - .3 + Math.sin(a) * .6, t, FLAMES[i] * flameUp()); return; }
  S.shots.push({k: i, x: S.me.x + Math.cos(a) * .7, y: S.me.y - .4 + Math.sin(a) * .7, tx: x, ty: y, tg: t}); events.sfx('launch');
}
function spray(x0, y0, t, d) { const [x, y] = mid(t); events.shot(x0, y0, x, y, 'flame'); hitFoe(t, d, true); ignite(t); addCloud('fire', x + Math.random() - .5, y + Math.random() - .5); }
// Бомбу бросают только издалека: взрыв бьёт на 35 клеток
function nukeTarget() { let b = null, bd = 54; every((o, p, q) => { const d = Math.hypot(p - S.me.x, q - S.me.y); if (d > 36 && d < bd && (o.k in NEST)) { bd = d; b = o; } }); return b; }
function nextAmmo() { const g = gun(); if (!g) return null; const l = Object.keys(loads(g)).filter(i => S.inv[i] > 0); if (!l.length) return null; S.pick[g] = l[(l.indexOf(ammoFor(g)) + 1) % l.length]; const s = slotFor(g); if (S[s] && S[s].n === (GUNS[g].clip || MAGSIZE)) give(S[s].i, 1); S[s] = null; return S.pick[g]; }

// ---------- капсулы ----------
const caps = () => CAPS.filter(i => S.inv[i] > 0), capNow = () => S.inv[S.cap] > 0 ? S.cap : caps()[0] || null;
function nextCap() { const l = caps(); if (l.length) S.cap = l[(l.indexOf(capNow()) + 1) % l.length]; return S.cap; }
function throwCap() {
  const i = capNow(); if (!i) return 'Нет капсул'; if (i === 'grenade') return grenade(); if (i === 'zap_remote') return zap();
  if (PETS[i]) {
    const P = PETS[i], {x, y} = S.me; if (P.follow && S.pets.filter(p => (p.o || 0) === who && PETS[p.k].follow).length + P.n > petMax()) return 'Больше дронов за вами не полетит';
    S.inv[i]--; for (let k = 0; k < P.n; k++) S.pets.push({k: i, x: x + Math.cos(k * 2.1) * 1.5 + S.me.fx * (P.follow ? 0 : 5), y: y + Math.sin(k * 2.1) * 1.5 + S.me.fy * (P.follow ? 0 : 5), t: P.life, hp: P.hp, cd: 0, o: who || undefined}); events.sfx('launch'); return null;
  }
  const t = nearestFoe(S.me.x, S.me.y, i === 'cluster' ? 20 : 25); if (!t) return 'Рядом нет врагов'; const [x, y] = mid(t); S.inv[i]--; events.shot(S.me.x, S.me.y - .4, x, y, 'nade');
  if (i === 'cluster') for (let k = 0; k < 8; k++) { const a = k * .8, r = k ? 2 + (k % 3) * 1.6 : 0; blast(x + Math.cos(a) * r, y + Math.sin(a) * r, 6.5, 35 * boomUp()); }
  else if (i === 'poison') { addCloud('poison', x, y); events.sfx('hiss'); }
  else { every((o, p, q) => { if (!(o.k in NEST) && Math.hypot(p - x, q - y) < 9) o.slow = 30; }); events.boom(x, y, 5, 'slow'); events.sfx('hiss'); } return null;
}
function tickPets() {
  let n = 0; for (const p of S.pets) {
    const P = PETS[p.k]; p.t -= DT; p.cd = Math.max(0, p.cd - DT); if (p.hp <= 0 || p.t <= 0) { p.dead = true; continue; }
    if (P.follow) { const a = S.t / 40 + n++ * 2.4, m = meOf(p.o || 0), gx = m.x + Math.cos(a) * 2.4, gy = m.y - .5 + Math.sin(a) * 1.8, k = Math.min(1, 5 * DT); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k; }
    if ((S.t + n * 3) % 6 === 0 || (p.tg && p.tg.dead)) p.tg = nearestFoe(p.x, p.y, P.range); if (!p.tg || p.tg.dead || p.cd > 0) continue;
    const [x, y] = mid(p.tg); p.cd = 1 / P.rate; events.shot(p.x, p.y, x, y, p.k === 'defender' ? 'gun' : p.k === 'destroyer' ? 'spark' : 'laser'); hitFoe(p.tg, P.dmg * (p.k === 'defender' ? dmgUp() : laserUp()), p.k !== 'defender');
  }
  S.pets = S.pets.filter(p => !p.dead);
}
// Отвлекающие дроны принимают жуков на себя
const lureFor = f => { for (const p of S.pets) if (p.k === 'distractor' && !p.dead && Math.hypot(p.x - f.x, p.y - f.y) < 16) { p.w = p.h = 0; p.pet = true; return p; } return null; };

// ---------- постройки ----------
function tickMine(e) {      // взводится через две секунды, срабатывает от жука ближе 2,5 клетки
  if ((e.arm = (e.arm || 0) + 1) < 60 || (S.t + e.x) % 4) return; const x = e.x + .5, y = e.y + .5;
  if (!S.foes.some(f => !f.dead && Math.hypot(f.x - x, f.y - y) < 2.5 + FOES[f.k].r)) return;
  detach(e); S.ents.splice(S.ents.indexOf(e), 1); e.dead = true; if (S.tech.construction && covered(x, y)) addGhost(pick(e, e.x, e.y)); events.sfx('boom', x, y); blast(x, y, 6, 250 * boomUp());
}
const flameNet = e => portNets(e, 'i').find(s => s && !s.mix && OILS[s.liq] && s.vol >= .1);
function tickFlameTurret(e) {      // бьёт вперёд в пределах 120 градусов, не ближе 6 клеток
  const net = flameNet(e); e.stat = net ? '' : 'power'; e.on = false; if (!net) return; const x0 = e.x + e.w / 2, y0 = e.y + e.h / 2, face = (e.d - 1) * Math.PI / 2;
  const good = (o, p, q) => { const d = Math.hypot(p - x0, q - y0) - sizeOf(o); return d < 30 && d > 5 && Math.abs(wrap(Math.atan2(q - y0, p - x0) - face)) < Math.PI / 3; };
  if ((S.t + e.x) % 6 === 0 || (e.tg && (e.tg.dead || !good(e.tg, ...mid(e.tg))))) { e.tg = null; let bd = 1e9; every((o, p, q) => { const d = Math.hypot(p - x0, q - y0) + (o.k in NEST ? 100 : 0); if (d < bd && good(o, p, q)) { bd = d; e.tg = o; } }); }
  if (!e.tg || e.tg.dead) return; const [x, y] = mid(e.tg); e.aim = Math.atan2(y - y0, x - x0); e.on = true; const oil = net.liq; takePipe(net, .1);      // 3 в секунду
  if ((S.t + e.x) % 3 === 0) spray(x0 + Math.cos(face) * .55 + Math.cos(e.aim) * 1.22, y0 - .78 + Math.sin(face) * .55 + Math.sin(e.aim) * 1.22, e.tg, 9 * OILS[oil] * sq(flameUp()));
}
// Орудие само обстреливает разведанные гнёзда, а по карте бьёт куда укажут
function artyTarget(x0, y0) {
  let k = -1, bd = artyRange(ARTY.hand); S.aims.forEach((a, i) => { const d = Math.hypot(a[0] - x0, a[1] - y0); if (d < bd && d >= ARTY.min) { bd = d; k = i; } }); if (k >= 0) return S.aims.splice(k, 1)[0];
  let b = null; bd = artyRange(ARTY.auto); for (const n of S.nests) { const [p, q] = mid(n), d = Math.hypot(p - x0, q - y0); if (d < bd && d >= ARTY.min && S.seen.has(polKey(n.x, n.y)) && !S.shots.some(s => s.k === 'shell' && Math.hypot(s.tx - p, s.ty - q) < ARTY.r)) { bd = d; b = [p, q]; } } return b;
}
function fireArty(e, x0, y0, take) {      // e хранит паузу и поворот ствола
  e.cd = Math.max(0, (e.cd || 0) - DT); if (e.cd > 0 || (S.t + Math.floor(x0)) % 10) return false; const t = artyTarget(x0, y0); if (!t) { e.busy = false; return false; }
  e.busy = true; e.aim = Math.atan2(t[1] - y0, t[0] - x0); e.cd = 1 / .3 / (1 + levelOf('arty_rate_inf')); take(); const [far, high] = e.type === 'arty' ? [2.3, 1.7] : [1.45, 1.45], mx = x0 + Math.cos(e.aim) * far, my = y0 - high + Math.sin(e.aim) * far;      // конец ствола на картинке
  S.shots.push({k: 'shell', x: mx, y: my, tx: t[0], ty: t[1]}); events.sfx('cannon', x0, y0); events.boom(mx, my, .9, 'fire'); return true;
}
function tickArms() {
  tickShots(); tickSuits(); if (S.t % 6 === 0) burnFoes(6 * DT); if (S.pets.length) tickPets();
  for (const f of S.foes) if (f.slow > 0) f.slow -= DT;
  for (let i = S.ents.length; i--;) {      // с конца: мина при взрыве убирает себя из списка
    const e = S.ents[i]; if (e.type === 'landmine') tickMine(e); else if (e.type === 'flame_turret') tickFlameTurret(e);
    else if (e.type === 'arty') { e.stat = e.ammo && e.ammo.n ? '' : 'power'; if (!e.stat) fireArty(e, e.x + 1.5, e.y + 1.5, () => { if (!--e.ammo.n) e.ammo = null; }); }
  }
  for (const t of S.trains) if (!t.v) t.cars.forEach((c, k) => { if (c.type === 'arty_wagon' && c.inv.arty_shell > 0) { const p = carPos(t, k); fireArty(c, p.x, p.y, () => { if (!--c.inv.arty_shell) delete c.inv.arty_shell; }); } });
}
// Прицел с карты. Возвращает причину отказа
function aimAt(x, y) {
  if (!(S.inv.arty_remote > 0)) return 'Нужен пульт артиллерии'; const g = []; for (const e of S.ents) if (e.type === 'arty') g.push([e.x + 1.5, e.y + 1.5]); for (const t of S.trains) t.cars.forEach((c, k) => { if (c.type === 'arty_wagon') { const p = carPos(t, k); g.push([p.x, p.y]); } });
  if (!g.length) return 'Сначала поставьте артиллерийскую турель'; const far = artyRange(ARTY.hand), d = g.map(([p, q]) => Math.hypot(p - x, q - y)); if (!d.some(l => l < far)) return 'Слишком далеко для орудий'; if (!d.some(l => l < far && l >= ARTY.min)) return 'Слишком близко к орудию'; if (S.aims.length > 20) return 'Очередь целей заполнена'; S.aims.push([x, y]); return null;
}
