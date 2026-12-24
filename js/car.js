'use strict';
// Машина и танк: езда, столкновения, багажник, оружие. Без рисования и интерфейса.
// Рецепты, прочность, защита, багажник и пушки как в Factorio; скорость ниже, чтобы на телефоне успевать рулить.
const CARS = {
  car: {hp: 450, v: 17, acc: 11, turn: 3, r: .8, kw: 150, slots: 80, ram: 7, phys: [0, 0], acid: [0, .2], range: 20},
  tank_car: {hp: 2000, v: 10, acc: 6, turn: 2, r: 1.15, kw: 600, slots: 80, ram: 40, phys: [15, .6], acid: [0, .7], hit: [50, .8], range: 30},
};
const CANNON = {ueshell: {dmg: 360, boom: 600, r: 6.5}, ucshell: {dmg: 2000, boom: 200, r: 2.5}, eshell: {dmg: 180, boom: 300, r: 4}, cshell: {dmg: 1000, boom: 100, r: 1.5}};
const isAuto = t => !!CARS[t], driven = () => S.drive ? S.cars.find(c => c.id === S.drive) : null;
Object.assign(events, {wreck() {}});

function carInit(o) { S.cars = (o.cars || []).map(c => ({...c, v: 0, ...(c.k === 'spidertron' ? {suit: c.suit || newSuit()} : {})}));      // после загрузки машины стоят
  S.drive = o.drive || 0; S.trip = o.trip || 0; }
const carSave = () => ({frail: S.frail, boost: S.boost, drive: S.drive || 0, trip: Math.round(S.trip || 0), cars: S.cars.map(({id, k, x, y, a, hp, fuel, burn, hot, inv, mag, shell, tank, gun, suit, go, tail, mute}) => ({suit: suit && packSuit(suit), go, tail, mute, id, k, x: +x.toFixed(2), y: +y.toFixed(2), a: +a.toFixed(3), hp: Math.round(hp), fuel, burn: Math.round(burn), hot, inv, mag, shell, tank, gun}))});
function putCar(k, x, y) {
  const why = cantPlace(k, x, y, 0); if (why) return why; if (!(S.inv[k] > 0)) return 'Нет в инвентаре';
  const {w, h} = BUILD[k], X = x + w / 2, Y = y + h / 2; if (S.cars.some(c => Math.hypot(c.x - X, c.y - Y) < 2)) return 'Место занято';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) chop(x + i, y + j);
  S.inv[k]--; S.cars.push({id: Math.max(0, ...S.cars.map(c => c.id)) + 1, k, x: X, y: Y, a: 0, v: 0, hp: CARS[k].hp, fuel: null, burn: 0, inv: {}, ...(k === 'spidertron' ? {suit: newSuit()} : {})}); return null;
}
const carAt = (x, y) => S.cars.find(c => c.k === 'spidertron' ? Math.hypot(c.x - x, c.y - .9 - y) < 1.4 : Math.hypot(c.x - x, c.y - y) < CARS[c.k].r + .3), nearCar = d => { let b = null, bd = d; for (const c of S.cars) { const l = Math.hypot(c.x - S.me.x, c.y - S.me.y); if (l < bd) { bd = l; b = c; } } return b; };
function getIn(c) { S.drive = c.id; S.me.x = c.x; S.me.y = c.y; S.me.go = false; }
function getOut() { const c = driven(); S.drive = 0; if (!c) return; c.v = 0; const r = CARS[c.k].r + .5; Object.assign(S.me, freeSpot(c.x - Math.sin(c.a) * r, c.y + Math.cos(c.a) * r)); }
const bulk = o => Object.keys(o).reduce((a, i) => a + Math.ceil(o[i] / ITEMS[i].stack), 0);
function trunkRoom(c, i) { const st = ITEMS[i].stack, n = c.inv[i] || 0; return Math.max(0, CARS[c.k].slots - bulk(c.inv)) * st + Math.ceil(n / st) * st - n; }
// Убрать машину в инвентарь вместе со всем, что в ней лежит
function packCar(c) { const k = driverOf(c); if (k >= 0) asMate(k, getOut); S.cars.splice(S.cars.indexOf(c), 1); stripSpider(c); give(c.k, 1); if (c.fuel) give(c.fuel.i, c.fuel.n); for (const i in c.inv) give(i, c.inv[i]); }

// ---------- езда ----------
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Что мешает проехать: вода, постройки, гнёзда. Деревья танк ломает, а машина сбивает только на скорости
function blockedAt(c, x, y, soft) {
  const r = CARS[c.k].r;
  for (const o of S.cars) if (o !== c && o.k !== 'spidertron') { const d = Math.hypot(o.x - x, o.y - y); if (d < r + CARS[o.k].r && d < Math.hypot(o.x - c.x, o.y - c.y)) return true; }      // другая машина не пускает, но отъехать от неё можно
  for (let q = 0; q < 9; q++) {
    const p = Math.floor(x + (q < 8 ? Math.cos(q * Math.PI / 4) * r : 0)), w = Math.floor(y + (q < 8 ? Math.sin(q * Math.PI / 4) * r : 0)), t = tile(p, w), e = entAt(p, w);
    if (t.water || t.tree === CLIFF || (e && !STEP_OVER.test(e.type)) || nestGrid.has(K(p, w)) || inWreck(p, w)) return true;
    if (t.tree && !soft) {
      if (c.k === 'car' && Math.abs(c.v) < 6) return true; events.sfx(isRock(t.tree) ? 'pick' : 'chop', p, w); cut(p, w);
      if (c.k === 'car') { c.v *= .55; hurtCar(c, 4); if (c.dead) return true; }
    }
  }
  return false;
}
function drive(dt, vx, vy) {      // vx, vy — куда показывает джойстик; машина сама доворачивает туда нос
  const c = driven(); if (!c) { S.drive = 0; return null; } if (c.k === 'spidertron') return rideSpider(c, dt, vx, vy); const C = CARS[c.k], len = Math.min(1, Math.hypot(vx, vy)); let gas = 0, why = null;
  if (len > .1) {
    const d = wrap(Math.atan2(vy, vx) - c.a), back = Math.abs(d) > 2.1; gas = back ? c.v > 1 ? -1 : -.45 * len : len * (Math.abs(d) > 1.2 ? .45 : 1);
    if (!(c.burn > 0)) { if (c.fuel && c.fuel.n) { const i = c.fuel.i; if (!--c.fuel.n) c.fuel = null; c.burn = ITEMS[i].fuel; c.hot = i === 'nuclear_fuel' ? 1.5 : i === 'rocket_fuel' ? 1.2 : 1; } else { gas = 0; why = 'Нет топлива: откройте машину и положите уголь'; } }
    if (gas) { c.burn = Math.max(0, c.burn - C.kw * dt * Math.abs(gas)); const t = C.turn * dt * (c.k === 'tank_car' ? 1 : Math.min(1, (Math.abs(c.v) + 1.5) / 5)); c.a = wrap(c.a + Math.max(-t, Math.min(t, d))); }
  }
  const top = C.v * (c.hot || 1) * (.6 + .4 * paceAt(c.x, c.y)), goal = top * len, drag = 10 * dt;
  if (gas > 0 && c.v > goal) c.v = Math.max(goal, c.v - drag); else if (gas > 0) c.v = Math.min(goal, c.v + gas * C.acc * dt * (c.v < 0 ? 2.5 : 1)); else if (gas) c.v = Math.max(-top * .4, c.v + gas * C.acc * dt * (c.v > 0 ? 2.5 : 1)); else c.v = Math.abs(c.v) <= drag ? 0 : c.v - Math.sign(c.v) * drag;
  const n = Math.max(1, Math.ceil(Math.abs(c.v) * dt / .2)), x0 = c.x, y0 = c.y;
  for (let i = 0; i < n && c.v; i++) {
    const sx = Math.cos(c.a) * c.v * dt / n, sy = Math.sin(c.a) * c.v * dt / n, free = blockedAt(c, c.x, c.y, true);
    if (free || !blockedAt(c, c.x + sx, c.y + sy)) { c.x += sx; c.y += sy; continue; }
    if (c.dead) return null;
    const st = Math.hypot(sx, sy) * .35;      // вдоль препятствия скользит, в лоб останавливается
    if (Math.abs(sx) > st && !blockedAt(c, c.x + sx, c.y)) { c.x += sx; c.v *= .94; } else if (Math.abs(sy) > st && !blockedAt(c, c.x, c.y + sy)) { c.y += sy; c.v *= .94; }
    else { const hit = Math.abs(c.v); if (hit > 6) { events.sfx('hit', c.x, c.y); if (c.k === 'car') hurtCar(c, hit * 1.5); } c.v *= -.15; break; }
  }
  if (c.dead) return null;
  S.trip = (S.trip || 0) + Math.hypot(c.x - x0, c.y - y0); ramFoes(c); if (c.dead) return null;
  S.me.x = c.x; S.me.y = c.y; S.me.fx = Math.cos(c.a); S.me.fy = Math.sin(c.a); S.me.go = false; return why;
}
function ramFoes(c) {
  const v = Math.abs(c.v), C = CARS[c.k]; if (v < 3) return;
  for (const f of [...S.foes]) if (!f.dead && !(f.ram > S.t) && Math.hypot(f.x - c.x, f.y - c.y) < C.r + FOES[f.k].r) {
    f.ram = S.t + 8; const h = f.hp; hitFoe(f, v * C.ram, true); f.mad = 300; c.v *= f.dead ? .95 : .5; events.sfx('hit', f.x, f.y); hurtCar(c, C.hit ? soak(Math.min(h, v * C.ram), C.hit) : Math.min(h, v * C.ram) * .12);      // удар бьёт и по самому танку, его гасит защита от столкновений, как в Factorio
    if (c.dead) return;
  }
}

// ---------- урон и оружие ----------
function hurtCar(c, d) {
  if (c.dead || (S.creative && !S.frail && driverOf(c) >= 0) || (c.hp -= absorb(c.suit, d)) > 0) return; c.dead = true; S.cars.splice(S.cars.indexOf(c), 1); stripSpider(c);
  const inv = {...c.inv}; if (c.fuel) inv[c.fuel.i] = (inv[c.fuel.i] || 0) + c.fuel.n; if (Object.keys(inv).length) S.corpses.push({x: c.x, y: c.y, inv});      // груз остаётся на месте
  events.boom(c.x, c.y, 2.2, 'fire'); events.sfx('boom', c.x, c.y); const k = driverOf(c); if (k >= 0) asMate(k, () => { S.drive = 0; Object.assign(S.me, freeSpot(c.x + 2, c.y + 1)); }); events.wreck(c); if (k >= 0) asMate(k, () => hitMe(60));
}
function hitDriver(d, acid) { const c = driven(); if (!c) return false; S.calm = 0; events.sfx('hit', c.x, c.y); hurtCar(c, soak(d, CARS[c.k][acid ? 'acid' : 'phys'])); return true; }
const meSize = () => { const c = driven(); return c ? CARS[c.k].r * .8 : 0; };
// Патроны берутся из инвентаря, потом из багажника
const carStock = (c, set) => Object.keys(set).find(i => S.inv[i] > 0 || c.inv[i] > 0);
function carTake(c, i) { if (S.inv[i] > 0) S.inv[i]--; else if (!--c.inv[i]) delete c.inv[i]; }
const hasShell = c => !!(c.shell && c.shell.n) || !!carStock(c, CANNON);
const fireOn = c => c.k === 'tank_car' && c.gun === 'fire' && !!((c.tank && c.tank.n) || carStock(c, FLAMES));      // огнемёт танка
const cannonOn = c => c.k === 'tank_car' && (!c.gun || c.gun === 'cannon') && hasShell(c), carRange = c => c.k === 'spidertron' ? 36 : cannonOn(c) ? 30 : fireOn(c) ? 9 : 20;
// У снарядов свои усиления: они начинаются только с пятого уровня науки, как в Factorio
const shellUp = () => gain('damage', [0, 0, 0, 0, .9, 1.3]) + levelOf('damage_inf'), shellRate = () => gain('rate', [0, 0, 0, 0, .8, 1.5]);
function carShoot(dt) {
  const c = driven(); if (c.k === 'spidertron') return spiderFire(c, true); S.gcd -= dt; const big = cannonOn(c), t = nearestFoe(c.x, c.y, carRange(c)), ahead = big ? 22 : fireOn(c) ? 9 : 16;      // врагов нет: выстрел вперёд, куда смотрит нос
  const [x, y] = t ? mid(t) : [c.x + Math.cos(c.a) * ahead, c.y + Math.sin(c.a) * ahead], a = c.aim = Math.atan2(y - c.y, x - c.x); if (S.gcd > 0) return null; const jet = fireOn(c), slot = big ? 'shell' : jet ? 'tank' : 'mag', set = big ? CANNON : jet ? FLAMES : AMMO;
  if (!c[slot] || !c[slot].n) { const i = carStock(c, set); if (!i) return c.k === 'tank_car' ? 'Стрелять нечем: положите снаряды или магазины в танк' : 'Стрелять нечем: положите магазины в машину'; carTake(c, i); c[slot] = {i, n: big ? 1 : jet ? 50 : MAGSIZE}; }
  const i = c[slot].i; c[slot].n--; S.gcd = Math.max(S.gcd, -dt) + 1 / (big ? .67 * shellRate() : jet ? 10 : 15 * rateUp());
  if (jet && !t) { events.shot(c.x + Math.cos(a) * 1.8, c.y - .9 + Math.sin(a) * 1.8, x, y, 'flame'); return null; }
  if (jet) { spray(c.x + Math.cos(a) * 1.8, c.y - .9 + Math.sin(a) * 1.8, t, FLAMES[i] * flameUp()); return null; }
  if (!big) { events.shot(c.x + Math.cos(a) * (c.k === 'car' ? .7 : 1.8), c.y - .9 + Math.sin(a) * (c.k === 'car' ? .7 : 1.8), x, y, 'gun'); if (t) hitFoe(t, AMMO[i] * dmgUp()); return null; }
  // Снаряд пробивает врагов на прямой, пока не потратит весь урон, и взрывается на последнем
  const G = CANNON[i], u = Math.cos(a), v = Math.sin(a), far = Math.hypot(x - c.x, y - c.y), row = [...S.foes, ...S.nests].map(o => { const [p, q] = mid(o); return [o, (p - c.x) * u + (q - c.y) * v, Math.abs((p - c.x) * v - (q - c.y) * u), p, q]; }).filter(([o, l, w]) => l > 0 && l < 31 && w < (o.k in NEST ? NEST[o.k].size / 2 : FOES[o.k].r) + .3).sort((p, q) => p[1] - q[1]);
  let left = G.dmg * shellUp(), ex = x, ey = y; for (const [o, l, , p, q] of row) { if (/eshell$/.test(i) && l > far + .5) break; const h = o.hp; hitFoe(o, left); ex = p; ey = q; if ((left -= h) <= 0 || /eshell$/.test(i)) break; }
  events.shot(c.x + u * 1.8, c.y - .9 + v * 1.8, ex, ey, 'cannon'); events.boom(ex, ey, G.r * .7, 'fire'); events.sfx('boom', ex, ey);
  for (const o of [...S.foes, ...S.nests]) { const [p, q] = mid(o); if (Math.hypot(p - ex, q - ey) < G.r + (o.k in NEST ? 1 : FOES[o.k].r)) hitFoe(o, G.boom * shellUp(), true); } return null;
}
