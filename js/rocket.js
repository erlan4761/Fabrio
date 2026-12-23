'use strict';
// Модули в машинах, ракетная шахта и запуск. Без рисования и интерфейса.
const mds = (speed, kw, prod = 0) => ({speed, kw, prod}), MODS = {speed_module: mds(.2, .5), speed_module2: mds(.3, .6), speed_module3: mds(.5, .7), prod_module: mds(-.05, .4, .04), prod_module2: mds(-.1, .6, .06), prod_module3: mds(-.15, .8, .1), eff_module: mds(0, -.3), eff_module2: mds(0, -.4), eff_module3: mds(0, -.5)}, PLAIN = {speed: 1, kw: 1, prod: 0};
// Продуктивность действует только на детали, колбы и переработку, не на готовые постройки
const canProd = e => !isAsm(e.type) || (!!e.rec && !BUILD[e.rec] && !/module|^wall|mag$|armor|_eq2?$|spider|shell$|^e?rkt$|^nuke$|launcher|flame|poison|^slow$|cluster|^d(efend|istract|estroy)|_remote$|grenade|pistol|smg|repair|^rail|^concrete|^satellite|barrel|^[bu]_|refined|landfill/.test(e.rec));
function modEff(e) {
  const b = e.bcs; if (e.type === 'beacon' || ((!e.mods || !e.mods.length) && !b)) return PLAIN;
  const r = {speed: 1, kw: 1, prod: 0}, add = (i, k) => { r.speed += MODS[i].speed * k; r.kw += MODS[i].kw * k; r.prod += MODS[i].prod * k; }; for (const i of e.mods || []) add(i, 1);
  if (b) { let n = 0; for (const q of b) if (q.on && q.mods) n++; if (n) { const k = 1.5 / Math.sqrt(n); for (const q of b) if (q.on && q.mods) for (const i of q.mods) add(i, k); } }
  r.speed = Math.max(.2, r.speed); r.kw = Math.max(.2, r.kw); if (!canProd(e)) r.prod = 0; return r;
}
// Маяк действует на машины с местом под модули, если они хоть краем в трёх клетках от него
const beaconHits = (x, y, e) => BUILD[e.type].mods && e.type !== 'beacon' && e.x < x + 6 && e.x + e.w > x - 3 && e.y < y + 6 && e.y + e.h > y - 3;
function beaconRebuild() { const l = S.ents.filter(e => e.type === 'beacon'); for (const e of S.ents) { if (e.bcs) e.bcs = undefined; if (l.length && BUILD[e.type].mods) { const b = l.filter(q => beaconHits(q.x, q.y, e)); if (b.length) e.bcs = b; } } }
const modSlots = e => BUILD[e.type].mods || 0;
function addMod(e, i) { if (!MODS[i] || !(S.inv[i] > 0) || (e.mods || []).length >= modSlots(e) || (e.type === 'beacon' && MODS[i].prod)) return false; S.inv[i]--; (e.mods = e.mods || []).push(i); return true; }
function dropMod(e, k) { const i = e.mods.splice(k, 1)[0]; if (i) give(i, 1); if (!e.mods.length) delete e.mods; }
// Сколько раз выдать готовое: один и иногда ещё раз, когда накопился бонус
const mineBonus = () => .1 * ((S.tech.mining1 ? 1 : 0) + (S.tech.mining2 ? 1 : 0) + (S.tech.mining3 ? 1 : 0) + levelOf('mining_inf'));
function yieldOf(e) { const p = modEff(e).prod + (/drill|pumpjack/.test(e.type) ? mineBonus() : 0); if (!p) return 1; e.bonus = (e.bonus || 0) + p; const k = Math.floor(e.bonus + 1e-9); e.bonus = Math.max(0, e.bonus - k); return 1 + k; }

const PARTS = 100, FLY = 10;
let flight = null;               // шахта, из которой сейчас взлетает ракета
events.win = () => {}; events.orbit = () => {};
const leaving = () => !!flight && !flight.sat;      // улетает сам игрок, а не спутник
function blastOff(e) {
  if (flight || e.type !== 'silo' || !((e.parts || 0) >= PARTS)) return false;
  flight = e; e.launch = 0; events.sfx('boom'); return true;
}
function tickFlight() {
  if (flight.dead) { flight = null; return; }
  if ((flight.launch += DT) < FLY) return;
  const e = flight; e.parts -= PARTS; delete e.launch; flight = null;
  if (e.sat) { e.sat = 0; S.sats = (S.sats || 0) + 1; addOut(e, 'space', 1000); made('space', 1000, 1); events.orbit(e); return; }
  S.wins = (S.wins || 0) + 1; if (!S.wonAt) S.wonAt = S.t; events.win();
}
