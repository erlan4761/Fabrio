'use strict';
// Рельсы и поезда. Без рисования и интерфейса.
// Участок пути занимает 2 на 2 клетки и помнит, с какими соседями соединён (con, по биту на сторону).
// Поезд едет по списку участков tr от хвоста к голове; s — сколько клеток от начала списка до носа поезда.
// Сам поезд ездит только носом вперёд, как в Factorio: у паровоза back означает, что его нос смотрит к хвосту списка.
// Станция стоит справа от пути, e.d — сторона, в которую едет прибывающий поезд; any — старая станция, принимает с обеих сторон.
const CELLW = 2, CARLEN = 3.2, CAROFF = 1.6, VMAX = 20, BRAKE = 7;
// Условие отправки: w — вид, n — число (секунды или штуки), i — предмет, op — '<' или '>'. У остановки может быть второе условие p.and, а p.or значит «или»
const WAITS = [['idle', 'Без погрузки'], ['time', 'Прошло времени'], ['full', 'Поезд полон'], ['empty', 'Поезд пуст'], ['item', 'Сколько груза'], ['sig', 'Сигнал станции']], WAITN = {idle: 5, time: 30, item: 100};
const waitN = c => c.n ?? WAITN[c.w] ?? 0;
const condText = c => c.w === 'idle' ? waitN(c) + ' с без погрузки' : c.w === 'time' ? 'через ' + waitN(c) + ' с' : c.w === 'full' ? 'пока не заполнится' : c.w === 'empty' ? 'пока не опустеет' : c.w === 'sig' ? 'по сигналу станции' : c.i ? `${(ITEMS[c.i] || FLUIDS[c.i]).n}: ${c.op === '<' ? 'меньше' : 'не меньше'} ${waitN(c)}` : 'груз не выбран';
const waitText = p => condText(p) + (p.and ? (p.or ? ' или ' : ' и ') + condText(p.and) : '');
const isCar = t => t === 'loco' || t === 'wagon' || t === 'tanker' || t === 'arty_wagon', opp = d => (d + 2) % 4;
let docked = new Map(), dockT = true;      // клетка -> вагон стоящего поезда
const railAt = (x, y) => { const e = entAt(x, y); return e && e.type === 'rail' ? e : null; };
const railNext = (e, d) => railAt(e.x + DX[d] * 2, e.y + DY[d] * 2);
const links = e => { let m = 0; for (let d = 0; d < 4; d++) if (e.con >> d & 1) { const n = railNext(e, d); if (n && n.con >> opp(d) & 1) m |= 1 << d; } return m; };
const ways = m => [0, 1, 2, 3].filter(d => m >> d & 1);
const lenOf = t => t.cars.length * CARLEN - .2;

// ---------- прокладка ----------
function linkRails(a, d) {
  const b = railNext(a, d); if (!b) return; if (a.con >> d & 1 && b.con >> opp(d) & 1) return;
  for (const [e, q] of [[a, d], [b, opp(d)]]) if (!(e.con >> q & 1)) { note({k: 'con', type: 'rail', x: e.x, y: e.y, d: 0, con: e.con}); e.con |= 1 << q; }
  dirty = true;
}
// join: присоединить к свободным концам соседних путей
function layRail(x, y, join) {
  const was = railAt(x, y); if (was) return null;
  const why = doPlace('rail', x, y, 0); if (why) return why;
  const e = railAt(x, y); if (join) for (let d = 0; d < 4; d++) { const n = railNext(e, d); if (n && ways(links(n)).length < 2) linkRails(e, d); }
  return null;
}
function railRebuild() {
  let top = 0; for (const e of S.ents) if (e.type === 'station') top = Math.max(top, e.no || 0);
  for (const e of S.ents) if (e.type === 'rail') e.lk = links(e); else if (e.type === 'station') {
    if (!e.no) e.no = ++top; e.rail = null; if (S.oldRails) e.any = 1;
    if (e.any) { for (const d of [2, 0, 1, 3]) { const r = railNext(e, d); if (r && (!e.rail || links(r) & (1 << (d + 1) % 4 | 1 << (d + 3) % 4))) { e.rail = r; e.d = (d + 1) % 4; if (links(r) & (1 << (d + 1) % 4)) break; } } }
    else for (let k = 0; k < 4 && !e.rail; k++) { const d = (e.d + k) % 4, r = railNext(e, (d + 3) % 4); if (r && along(r, d)) { e.rail = r; e.d = d; } }
  }
  S.oldRails = false;
  signalRebuild();
  for (const t of S.trains) {        // путь впереди разобрали: остановиться у обрыва
    const k = t.tr.findIndex((c, i) => i && (!railAt(c.x, c.y) || !(railAt(c.x, c.y).lk >> c.a & 1)));
    if (k > 0 && k * 2 >= t.s) { t.tr.length = Math.min(k, t.res ?? k); t.res = undefined; t.go = null; const e = t.tr[t.tr.length - 1]; e.b = opp(e.a); t.halt = true; }
  }
}
// ---------- станция у рельсов ----------
const along = (r, d) => { const m = links(r); return !m || !!(m & (1 << d | 1 << opp(d))); };
const straight = (r, d) => { const m = links(r), w = ways(m); return along(r, d) && !(w.length === 2 && w[0] !== opp(w[1])); };
// Может ли поезд, который въехал на участок со стороны a, остановиться у станции носом по её стрелке
const arrives = (st, a) => !!st.any || a === opp(st.d) || (a !== st.d && !!(links(st.rail) >> st.d & 1));
const canArrive = st => ways(links(st.rail)).some(a => arrives(st, a));
// Ближайшее к точке место для станции: справа от прямого пути. dir — желаемая сторона, если подходят обе
function stationSpot(x, y, dir) {
  const a = Math.floor(x / 2) * 2, b = Math.floor(y / 2) * 2; let best = null, bd = 4.2;
  for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) {
    const r = railAt(a + i, b + j); if (!r || r.x !== a + i || r.y !== b + j) continue;
    for (let d = 0; d < 4; d++) {
      if (!straight(r, d)) continue; const q = (d + 1) % 4, p = {x: r.x + DX[q] * 2, y: r.y + DY[q] * 2, d}, no = !!cantPlace('station', p.x, p.y, d);
      const w = Math.hypot(p.x + 1 - x, p.y + 1 - y) - (d === dir ? .8 : 0) + (no ? 3 : 0) + (canArrive({rail: r, d}) ? 0 : 1.2); if (w < bd) { bd = w; best = p; }
    }
  }
  return best;
}
// Повернуть станцию: в другую сторону она смотрит, только если с той стороны тоже есть рельсы
function turnStation(e) {
  if (dirty) rebuild(); if (e.any) { e.any = 0; dirty = true; return null; }
  for (let k = 1; k < 4; k++) { const d = (e.d + k) % 4, r = railNext(e, (d + 3) % 4); if (r && along(r, d)) { e.d = d; dirty = true; return null; } }
  return 'Чтобы поезда приезжали с другой стороны, поставьте станцию по другую сторону рельсов';
}
const stationNo = n => S.ents.find(e => e.type === 'station' && e.no === n);
// Станции с одним названием взаимозаменяемы: поезд выбирает свободную. tmax — сколько поездов станция принимает сразу, считая едущие к ней
const stName = e => e.name || 'Станция ' + e.no;
const sameName = no => { const s = stationNo(no); return !s ? [] : s.name ? S.ents.filter(e => e.type === 'station' && e.name === s.name) : [s]; };
const nameNo = no => { const s = stationNo(no); return s ? stName(s) : 'Станция ' + no; };
const comers = (st, but) => S.trains.reduce((a, o) => a + (o !== but && (o.go || o.spot) === st.no), 0), isFull = (st, but) => st.tmax !== undefined && comers(st, but) >= st.tmax;
function goPlan(t, p) {
  const l = sameName(p.no); if (!l.length) return depart(t, null);
  const open = l.filter(e => !e.shut && !isFull(e, t)); if (!open.length) { t.lost = false; t.say = `«${nameNo(p.no)}» занята: поезд ждёт места`; return false; }
  const q = carPos(t, 0), d = new Map(open.map(e => [e, comers(e, t) * 1e4 + Math.hypot(e.x - q.x, e.y - q.y)])); open.sort((a, b) => d.get(a) - d.get(b));
  let say = '', lost = true; for (const e of open) { if (depart(t, e)) return true; if (!say || !t.lost) say = t.say; lost = lost && t.lost; }
  t.say = say; t.lost = lost; return false;
}

// ---------- положение на пути ----------
function railPos(t, d) {
  const i = Math.max(0, Math.min(t.tr.length - 1, Math.floor(d / 2))), c = t.tr[i], f = Math.max(0, Math.min(1, d / 2 - i)), cx = c.x + 1, cy = c.y + 1, {a, b} = c;
  if (b === opp(a)) return [cx + DX[a] * (1 - f * 2), cy + DY[a] * (1 - f * 2)];
  const px = cx + DX[a] + DX[b], py = cy + DY[a] + DY[b], u = Math.cos(f * Math.PI / 2), v = Math.sin(f * Math.PI / 2);
  return [px - DX[b] * u - DX[a] * v, py - DY[b] * u - DY[a] * v];
}
// Вагон k, считая от головы: центр и угол
function carPos(t, k) { const m = t.s - CARLEN * k - 1.5, [x, y] = railPos(t, m + 1), [p, q] = railPos(t, m - 1); return {x: (x + p) / 2, y: (y + q) / 2, a: Math.atan2(y - q, x - p)}; }
const headLoco = t => Math.max(0, t.cars.findIndex(c => c.type === 'loco'));
function trainAt(x, y) {
  for (const t of S.trains) for (let k = 0; k < t.cars.length; k++) { const p = carPos(t, k), dx = x - p.x, dy = y - p.y, u = Math.abs(dx * Math.cos(p.a) + dy * Math.sin(p.a)), v = Math.abs(dy * Math.cos(p.a) - dx * Math.sin(p.a)); if (u < 1.6 && v < 1) return {t, k}; }
  return null;
}
// Занято то, что поезд уже закрепил за собой: до ближайшего светофора, а без светофоров весь путь
const taken = (x, y, but) => S.trains.some(t => t !== but && t.tr.some((c, i) => i < (t.res ?? 1e9) && c.x === x && c.y === y));
function trim(t) { while ((t.s - lenOf(t)) >= 2 && t.tr.length > 1) { t.tr.shift(); t.s -= 2; if (t.res !== undefined) t.res--; } }
function flip(t) {
  const full = t.tr.length * 2, tail = t.s - lenOf(t);
  t.tr = t.tr.reverse().map(c => ({x: c.x, y: c.y, a: c.b, b: c.a})); t.s = full - tail; t.cars.reverse(); for (const c of t.cars) if (c.type === 'loco') c.back = !c.back; t.res = undefined; trim(t);
}
// Продлить путь назад под хвостом, чтобы хватило места на n клеток. Возвращает false, если рельсов нет
function backUp(t, need) {
  const add = []; let c = t.tr[0], room = t.s - lenOf(t);
  while (room < need - 1e-6) {
    const r = railAt(c.x, c.y), n = r && links(r) >> c.a & 1 ? railNext(r, c.a) : null; if (!n || taken(n.x, n.y, null)) return false;
    const b = opp(c.a), a = ways(links(n)).filter(d => d !== b).sort((p, q) => (q === opp(b)) - (p === opp(b)))[0] ?? opp(b);
    c = {x: n.x, y: n.y, a, b}; add.unshift(c); room += 2;
  }
  t.tr = [...add, ...t.tr]; t.s += add.length * 2; if (t.res !== undefined) t.res += add.length; return true;
}

// ---------- поставить и снять ----------
// Второй паровоз у конца стоящего поезда прицепляется носом наружу: такой поезд ездит в обе стороны
function couple(r, car) {
  let best = null, bd = 4.5, head = false;
  for (const t of S.trains) if (!t.v) for (const h of [false, true]) { const [p, q] = railPos(t, h ? t.s : t.s - lenOf(t)), d = Math.hypot(p - r.x - 1, q - r.y - 1); if (d < bd) { bd = d; best = t; head = h; } }
  if (!best) return null; best.tr.length = Math.min(best.tr.length, Math.max(1, Math.ceil(best.s / 2 - 1e-6))); best.res = undefined; best.go = null;
  if (head) flip(best); const ok = backUp(best, CARLEN); if (ok) { best.cars.push(car); car.back = true; trim(best); } if (head) flip(best); return ok ? best : null;
}
// Развернуть весь стоящий поезд на месте
function turnTrain(t) {
  if (t.v) return 'Поезд едет, дождитесь остановки'; const cars = [...t.cars], back = cars.map(c => c.back);
  t.tr.length = Math.min(t.tr.length, Math.max(1, Math.ceil(t.s / 2 - 1e-6))); flip(t); t.cars = cars; cars.forEach((c, i) => { if (c.type === 'loco') c.back = back[i]; });
  t.go = null; t.here = undefined; t.try = 0; t.lost = false; t.say = ''; dockT = true; return null;
}
function addCar(type, x, y, dir) {
  const r = railAt(x, y); if (!r) return 'Ставится на рельсы'; if (dirty) rebuild();
  if (!(S.inv[type] > 0)) return 'Закончилось: ' + ITEMS[type].n.toLowerCase();
  const car = type === 'loco' ? {type, fuel: null, burn: 0} : type === 'tanker' ? {type, liq: null, vol: 0} : {type, inv: {}};
  if (type === 'loco') {
    const mate = couple(r, car); if (mate) { S.inv[type]--; dockT = true; note({k: 'car', type, x: r.x, y: r.y, d: 0, id: mate.id, car}); events.coupled(mate); return null; }
    if (taken(r.x, r.y)) return 'Здесь уже стоит поезд';
    const want = dir !== undefined && r.lk & (1 << dir | 1 << opp(dir)) ? [dir] : [];      // нос туда, куда повернул игрок
    for (const b of [...new Set([...want, ...ways(r.lk), 0, 1, 2, 3])]) {
      const a = r.lk >> opp(b) & 1 || !r.lk ? opp(b) : ways(r.lk).find(d => d !== b) ?? opp(b), t = {id: 1 + Math.max(0, ...S.trains.map(q => q.id)), cars: [car], tr: [{x: r.x, y: r.y, a, b}], s: 2, v: 0, plan: [], at: 0, auto: false, wait: 0};
      if (backUp({...t, s: 2, cars: []}, 0) && backUp2(t)) { S.trains.push(t); S.inv[type]--; dockT = true; note({k: 'car', type, x: r.x, y: r.y, d: 0, id: t.id, car}); return null; }
    }
    return 'Нужен прямой путь хотя бы из двух рельсов';
  }
  let best = null, bd = 7;
  for (const t of S.trains) { if (t.v) continue; const [p, q] = railPos(t, t.s - lenOf(t)), d = Math.hypot(p - r.x - 1, q - r.y - 1); if (d < bd) { bd = d; best = t; } const h = railPos(t, t.s), e = Math.hypot(h[0] - r.x - 1, h[1] - r.y - 1); if (e < bd) { bd = e; best = t; } }
  if (!best) return 'Вагон прицепляют к стоящему поезду: нажмите на рельсы рядом с ним';
  if (best.cars.every(c => c.type !== 'loco' || c.back)) flip(best);
  if (!backUp(best, CARLEN)) return 'За поездом не хватает рельсов';
  let at = best.cars.length; while (at > 1 && best.cars[at - 1].type === 'loco' && best.cars[at - 1].back) at--;      // задний паровоз остаётся последним
  best.cars.splice(at, 0, car); trim(best); S.inv[type]--; dockT = true; note({k: 'car', type, x: r.x, y: r.y, d: 0, id: best.id, car}); return null;
}
function backUp2(t) { const n = {...t, cars: []}; n.s = 2; if (!backUp(n, lenOf(t))) return false; t.tr = n.tr; t.s = n.s; trim(t); return true; }
function dropCar(t, k = t.cars.length - 1) {
  const c = t.cars[k]; if (!c) return; const r = contents(c); for (const i in r) give(i, r[i]); give(c.type, 1);
  if (k === 0) t.s -= CARLEN; t.cars.splice(k, 1); t.go = null; dockT = true;
  if (!t.cars.length || !t.cars.some(q => q.type === 'loco')) { while (t.cars.length) dropCar(t, t.cars.length - 1); const n = S.trains.indexOf(t); if (n >= 0) S.trains.splice(n, 1); eachMate(() => { if (S.ride === t.id) getOff(); }); return; }
  t.tr.length = Math.min(t.tr.length, Math.max(1, Math.ceil(t.s / 2 - 1e-6))); t.res = undefined; trim(t);
}

// ---------- светофоры ----------
// Светофор стоит справа от пути и относится к соседнему участку; sg[d] — вид светофора для поезда, который едет в сторону d
let signals = [];
const brake = () => BRAKE * [.1, .15, .15, .15, .15, .15, .15].reduce((a, v, i) => a + (S.tech['brakes' + (i + 1)] ? v : 0), 1);
function signalRebuild() {
  signals = S.ents.filter(e => /signal/.test(e.type)); for (const e of S.ents) if (e.type === 'rail') e.sg = null;
  for (const e of signals) {
    e.r = null; for (let k = 0; k < 4 && !e.r; k++) { const d = (e.d + k) % 4, n = railAt(e.x + DX[(d + 3) % 4], e.y + DY[(d + 3) % 4]); if (n && (!n.lk || n.lk & (1 << d | 1 << opp(d)))) { e.r = n; e.d = d; } }
    if (e.r) (e.r.sg = e.r.sg || {})[e.d] = e.type;
  }
  // Участок за светофором: всё до следующих светофоров
  for (const e of signals) { e.blk = []; if (!e.r) continue; const seen = new Set([e.r]), q = []; const add = (r, d) => { const n = r.lk >> d & 1 ? railNext(r, d) : null; if (n && !seen.has(n)) { seen.add(n); q.push([n, opp(d)]); } }; for (const d of ways(e.r.lk)) if (d !== opp(e.d) && (d === e.d || !(e.r.lk >> e.d & 1))) add(e.r, d); for (let i = 0; i < q.length && i < 400; i++) { const [r, from] = q[i]; e.blk.push(K(r.x, r.y)); if (!r.sg) for (const d of ways(r.lk)) if (d !== from) add(r, d); } }
}
function lightSignals() { if (!signals.length) return; const busy = new Set(); for (const t of S.trains) t.tr.forEach((c, i) => { if (i < (t.res ?? 1e9)) busy.add(K(c.x, c.y)); }); for (const e of signals) e.lit = !e.r ? 0 : e.blk && e.blk.some(k => busy.has(k)) || e.shut ? 2 : 1; }
const signOf = c => { const r = railAt(c.x, c.y), g = r && r.sg; return g ? g[c.b] || g[opp(c.a)] || null : null; };
// Навстречу одинокому светофору ехать нельзя
const wrongWay = (r, a, b) => !!r.sg && !!(r.sg[a] || r.sg[opp(b)]) && !(r.sg[b] || r.sg[opp(a)]);
// Клетка впереди занята поездом, который едет туда же: без светофоров можно подъехать к нему сзади, иначе на кольце все встанут
const sameWay = (c, t) => S.trains.some(u => u !== t && u.tr.some((q, i) => i < (u.res ?? 1e9) && q.x === c.x && q.y === c.y && q.a === c.a));
// Закрепить путь до следующего светофора. Через проходной светофор поезд едет, только если свободно и за следующим
function claim(t) {
  let j = t.res; const open = !signOf(t.tr[j - 1]); let more = signOf(t.tr[j - 1]) === 'chain_signal';
  for (;;) {
    const sg = signOf(t.tr[j - 1]); if (sg && sg.shut) return false;      // красный по условию сети
    do { const c = t.tr[j]; if (taken(c.x, c.y, t)) { if (!open || !sameWay(c, t) || j - 1 <= t.res) return false; t.res = j - 1; return true; } j++; } while (j < t.tr.length && !signOf(t.tr[j - 1]));
    if (j >= t.tr.length || !more) break; more = signOf(t.tr[j - 1]) === 'chain_signal';
  }
  t.res = j >= t.tr.length ? undefined : j; return true;
}

// ---------- дорога ----------
// Кратчайший путь до участка: вперёд от головы. free — обходить занятые другими поездами
function findRoute(t, st, free, side = true) {      // side: приехать по стрелке станции
  const goal = st.rail;
  const h = t.tr[t.tr.length - 1], q = [[railAt(h.x, h.y), h.a, null]], seen = new Set();
  for (let i = 0; i < q.length && i < 30000; i++) {
    const [r, a] = q[i]; if (!r) continue;
    if (i && r === goal && (!side || arrives(st, a))) { const l = []; for (let n = q[i]; n; n = n[2]) l.unshift(n); return l; }
    for (const b of ways(r.lk)) { if (b === a || (i && wrongWay(r, a, b))) continue; const n = railNext(r, b), k = K(n.x, n.y) * 4 + b; if (seen.has(k) || (free && taken(n.x, n.y, t))) continue; seen.add(k); q.push([n, opp(b), q[i]]); }
  }
  return null;
}
// Объяснить игроку, почему дороги нет
function whyLost(t, st) {
  const go = side => { const a = !!findRoute(t, st, false, side); flip(t); const b = !!findRoute(t, st, false, side); flip(t); return [a, b]; };
  const [a, b] = go(true), has = q => t.cars.some(c => c.type === 'loco' && !!c.back === q), n = st.no;
  if ((a && has(false)) || (b && has(true))) return `Нет топлива в паровозе, который смотрит к станции ${n}`;
  if (a || b) return `К станции ${n} пришлось бы ехать задом. Замкните рельсы в кольцо, прицепите второй паровоз с другого конца или разверните поезд`;
  if (go(false).some(Boolean)) return `Станция ${n} смотрит в другую сторону: с этой стороны поезд к ней не подъедет. Поставьте её по другую сторону рельсов`;
  return 'Нет дороги до станции ' + n;
}
function depart(t, st) {
  if (!st || !st.rail) { t.say = st ? 'У станции нет рельсов' : 'Станцию снесли'; return false; }
  const cut = Math.max(1, Math.ceil(t.s / 2 - 1e-6)); t.tr.length = Math.min(t.tr.length, cut); t.res = undefined;
  const h = t.tr[t.tr.length - 1], fuelled = pulls(t), fw = fuelled.some(c => !c.back), bw = fuelled.some(c => c.back); t.lost = false;
  if (h.x === st.rail.x && h.y === st.rail.y && arrives(st, h.a)) { t.go = st.no; t.spot = undefined; return true; }
  const w = t.tr[0]; if (bw && w.x === st.rail.x && w.y === st.rail.y && arrives(st, w.b)) { flip(t); t.go = st.no; t.spot = undefined; dockT = true; return true; }      // станция у хвоста: просто развернуться
  let best = null, back = false; const any = {};
  for (const f of [true, false]) { const a = fw && findRoute(t, st, f); flip(t); const b = bw && findRoute(t, st, f); flip(t); if (a || b) { back = !a || (!!b && b.length < a.length); best = back ? b : a; any.busy = !f; break; } }
  if (!best) { t.lost = true; t.say = whyLost(t, st); return false; }
  if (back) { flip(t); t.tr.length = Math.min(t.tr.length, Math.max(1, Math.ceil(t.s / 2 - 1e-6))); }
  for (let i = 1; i < best.length; i++) { t.tr[t.tr.length - 1].b = opp(best[i][1]); t.tr.push({x: best[i][0].x, y: best[i][0].y, a: best[i][1], b: opp(best[i][1])}); }
  if (!st.any && best.length > 1) { const e = t.tr[t.tr.length - 1]; if (e.a !== st.d) e.b = st.d; }
  const own = Math.max(1, Math.ceil(t.s / 2 - 1e-6)); t.res = own;
  if (t.tr.length > own && !claim(t)) { t.tr.length = own; const e = t.tr[own - 1]; e.b = opp(e.a); t.res = undefined; t.say = 'Ждёт свободный путь'; return false; }      // путь занят
  t.go = st.no; t.spot = undefined; t.say = ''; dockT = true; const p = carPos(t, 0); events.sfx('horn', p.x, p.y); return true;
}
const cargo = t => t.cars.reduce((a, c) => { a += c.vol || 0; for (const i in c.inv || {}) a += c.inv[i]; return a; }, 0);
const packed = t => t.cars.every(c => c.type === 'tanker' ? c.vol > TANKER - 1 : c.type === 'arty_wagon' ? c.inv.arty_shell >= 100 : c.type !== 'wagon' || Object.keys(c.inv).reduce((a, i) => a + Math.ceil(c.inv[i] / ITEMS[i].stack), 0) >= BUILD.wagon.slots);
const carries = (t, i) => t.cars.reduce((a, c) => a + (c.inv?.[i] || 0) + (c.liq === i ? c.vol : 0), 0);
function condMet(t, c) {
  if (c.w === 'sig') { const e = stationNo(t.here); return !e || e.go === true; }
  if (c.w === 'item') { if (!c.i) return false; const n = carries(t, c.i); return c.op === '<' ? n < waitN(c) : n >= waitN(c); }
  return c.w === 'full' ? packed(t) : c.w === 'empty' ? !cargo(t) : c.w === 'time' ? t.wait >= waitN(c) : t.idle >= waitN(c);
}
function ready(t, p) {         // пора ли ехать дальше
  const n = cargo(t); if (n !== t.had) { t.had = n; t.idle = 0; } else t.idle = (t.idle || 0) + DT;
  t.wait += DT; const a = condMet(t, p); return !p.and ? a : p.or ? a || condMet(t, p.and) : a && condMet(t, p.and);
}
const pulls = t => t.cars.filter(c => c.type === 'loco' && (c.burn > 0 || (c.fuel && c.fuel.n)));
function tickTrain(t) {
  const was = t.v;
  if (!t.go) {
    t.v = 0;
    if (t.auto && t.plan.length) {
      const p = t.plan[t.at %= t.plan.length];
      if (!pulls(t).length) { t.say = 'Нет топлива'; t.lost = true; }
      else if (t.here !== undefined && (t.here === p.no || sameName(p.no).some(e => e.no === t.here))) { if (ready(t, p)) { t.at = (t.at + 1) % t.plan.length; t.here = undefined; t.try = 0; } else t.say = 'Стоит: ' + nameNo(t.here); }
      else if (stationNo(p.no) && sameName(p.no).every(e => e.shut)) { t.at = (t.at + 1) % t.plan.length; t.say = nameNo(p.no) + ': выключена сетью'; }
      else if (!((t.try = (t.try || 0) - DT) > 0)) { t.try = t.lost ? 3 : 1; goPlan(t, p); }
    } else t.say = '';
  } else {
    if (t.res !== undefined && t.res * 2 - t.s < t.v * t.v / 2 / brake() + 2.5) claim(t);
    const L = pulls(t).filter(c => !c.back), last = t.res === undefined, stop = (t.res ?? t.tr.length) * 2 - .1, rem = stop - t.s;
    if (rem < .03 && !last) { t.s = stop; t.v = 0; t.say = signOf(t.tr[t.res - 1]) ? 'Ждёт у светофора' : 'Ждёт свободный путь'; }
    else if (rem < .03) { t.s = stop; t.v = 0; t.here = t.spot = t.go; t.go = null; t.wait = 0; t.idle = 0; t.had = cargo(t); if (t.once) { t.once = false; t.auto = false; } const p = carPos(t, 0); events.sfx('brake', p.x, p.y); }
    else {
      let on = 0; for (const c of L) if (burn(c, 600 * DT)) on++;
      const cap = Math.sqrt(2 * brake() * rem) + .05, acc = on ? 7 * on / (1 + .35 * (t.cars.length - 1)) : -1;
      t.v = Math.max(on ? .3 : 0, Math.min(VMAX, cap, t.v + acc * DT)); t.s = Math.min(stop, t.s + t.v * DT); trim(t);
      t.say = on ? 'Едет: ' + nameNo(t.go) : 'Нет топлива';
    }
  }
  if (t.halt) { t.halt = false; t.v = 0; t.say = 'Путь разобран'; }
  if ((was > 0) !== (t.v > 0)) dockT = true;
  if (t.v > .5) runOver(t);
  if (t.v > 4 && S.t % 3 === 0) { const [x, y] = railPos(t, t.s); for (const f of S.foes) if (Math.hypot(f.x - x, f.y - y) < 1.5) hitFoe(f, 40 * t.v, true); }
}
// Движущийся поезд бьёт носом персонажа и машины, а вагоны просто отталкивают вбок
const RUNOVER = 25, inCar = (p, x, y, r) => { const dx = x - p.x, dy = y - p.y, u = dx * Math.cos(p.a) + dy * Math.sin(p.a), v = dy * Math.cos(p.a) - dx * Math.sin(p.a); return Math.abs(u) < 1.6 + r && Math.abs(v) < .85 + r ? [u, v] : null; };
function runOver(t) {
  for (let k = 0; k < t.cars.length; k++) {
    const p = carPos(t, k), aside = (o, h, r, no) => { for (const q of h[1] < 0 ? [-1, 1] : [1, -1]) { const w = q * (.95 + r) - h[1], x = o.x - Math.sin(p.a) * w, y = o.y + Math.cos(p.a) * w; if (!no(x, y)) { o.x = x; o.y = y; return true; } } return false; };
    eachMate(() => {
    const h = !S.ride && !S.drive && !leaving() && inCar(p, S.me.x, S.me.y, .2);
    if (h) {
      if (!aside(S.me, h, .2, stuck)) { for (let r = 1.2; r < 6; r += .4) { const q = freeSpot(S.me.x - Math.sin(p.a) * r, S.me.y + Math.cos(p.a) * r); if (!inCar(p, q.x, q.y, .2)) { Object.assign(S.me, q); break; } } }
      if (!k && h[0] > .3 && !(S.t < t.hitMe)) { t.hitMe = S.t + 15; events.sfx('hit', p.x, p.y); if (S.creative && !S.frail) events.spared(); else hitMe(RUNOVER * t.v, false, 'train'); }
    }
    });
    for (const c of [...S.cars]) {
      if (c.k === 'spidertron') continue; const dr = driverOf(c), r = CARS[c.k].r * .8, o = inCar(p, c.x, c.y, r); if (!o) continue;
      if (!k && o[0] > .3 && !(S.t < c.struck)) { c.struck = S.t + 15; events.sfx('hit', c.x, c.y); if (dr >= 0 && S.creative && !S.frail) events.spared(); hurtCar(c, soak(RUNOVER * t.v, CARS[c.k].phys)); }
      if (c.dead) continue; c.v = 0; c.go = null; aside(c, o, r, (x, y) => blockedAt(c, x, y)); if (dr >= 0) { const m = meOf(dr); m.x = c.x; m.y = c.y; }
    }
  }
}
function tickTrains() {
  if (S.t % 10 === 0) lightSignals();
  for (const t of S.trains) tickTrain(t);
  if (dockT) {
    dockT = false; docked = new Map();
    for (const t of S.trains) if (!t.v) for (let k = 0; k < t.cars.length; k++) { const p = carPos(t, k), c = Math.cos(p.a), s = Math.sin(p.a); for (let u = -1.4; u <= 1.41; u += .35) for (const v of [-.5, .5]) { const q = K(Math.floor(p.x + u * c - v * s), Math.floor(p.y + u * s + v * c)); if (!docked.has(q)) docked.set(q, t.cars[k]); } }
  }
}
// Что под рукой манипулятора: у рельсов это вагон стоящего поезда
const graspAt = (x, y) => { const e = entAt(x, y); return e && e.type === 'rail' ? (docked.get(K(x, y)) || {}).type === 'tanker' ? null : docked.get(K(x, y)) || null : e; };

// ---------- поездка ----------
const rideTrain = () => S.ride ? S.trains.find(t => t.id === S.ride) : null;
function getOn(t) { S.ride = t.id; }
function getOff() { S.ride = 0; Object.assign(S.me, freeSpot(S.me.x, S.me.y + 1.6)); }
function carryMe() { const t = rideTrain(); if (!t) { S.ride = 0; return; } const p = carPos(t, headLoco(t)); S.me.x = p.x; S.me.y = p.y; const f = t.cars[headLoco(t)]?.back ? -1 : 1; S.me.fx = Math.cos(p.a) * f; S.me.fy = Math.sin(p.a) * f; S.me.go = false; }
function sendTo(t, no) { t.auto = true; t.once = true; t.plan2 = null; t.here = undefined; t.try = 0; if (!depart(t, stationNo(no))) { t.auto = t.once = false; return t.say; } return null; }

const trainSave = () => ({nose: 1, ride: S.ride || 0, trains: S.trains.map(t => ({id: t.id, tr: t.tr, s: Math.round(t.s * 1e3) / 1e3, v: Math.round(t.v * 100) / 100, plan: t.plan, at: t.at, auto: t.auto, once: t.once, go: t.go, res: t.res, here: t.here, spot: t.spot, wait: Math.round(t.wait), cars: t.cars.map(c => c.type === 'loco' ? {type: 'loco', back: c.back ? 1 : undefined, fuel: c.fuel, burn: Math.round(c.burn)} : c.type === 'tanker' ? {type: 'tanker', liq: c.liq, vol: Math.round(c.vol)} : {type: c.type, inv: c.inv})}))});
function trainInit(o) {
  S.trains = o.trains || []; for (const t of S.trains) t.spot ??= t.here; S.ride = o.ride || 0; docked = new Map(); dockT = true; if (!o.ents || o.nose) { S.oldRails = false; return; }
  // Старое сохранение: паровоз в хвосте толкал поезд. Теперь он смотрит наружу, а станции принимают с обеих сторон, пока их не повернут
  S.oldRails = true; for (const t of S.trains) { let k = t.cars.length; while (k && t.cars[k - 1].type === 'loco') k--; if (k) for (const c of t.cars.slice(k)) c.back = true; if (t.go && !t.cars.some(c => c.type === 'loco' && !c.back)) { t.go = null; t.v = 0; t.tr.length = Math.min(t.tr.length, Math.max(1, Math.ceil(t.s / 2 - 1e-6))); t.res = undefined; } }
}
