'use strict';
// Модули в машинах, ракетная шахта и запуск. Без рисования и интерфейса.
const MODS = {speed_module: {speed: .2, kw: .5, prod: 0}, prod_module: {speed: -.05, kw: .4, prod: .04}}, PLAIN = {speed: 1, kw: 1, prod: 0};
// Продуктивность действует только на детали, колбы и переработку, не на готовые постройки
const canProd = e => !isAsm(e.type) || (!!e.rec && !BUILD[e.rec] && !/module|^wall|mag$|armor|grenade|pistol|smg|repair|^rail|^concrete/.test(e.rec));
function modEff(e) {
  if (!e.mods || !e.mods.length) return PLAIN;
  const r = {speed: 1, kw: 1, prod: 0}; for (const i of e.mods) { r.speed += MODS[i].speed; r.kw += MODS[i].kw; r.prod += MODS[i].prod; }
  r.speed = Math.max(.2, r.speed); if (!canProd(e)) r.prod = 0; return r;
}
const modSlots = e => BUILD[e.type].mods || 0;
function addMod(e, i) { if (!MODS[i] || !(S.inv[i] > 0) || (e.mods || []).length >= modSlots(e)) return false; S.inv[i]--; (e.mods = e.mods || []).push(i); return true; }
function dropMod(e, k) { const i = e.mods.splice(k, 1)[0]; if (i) give(i, 1); if (!e.mods.length) delete e.mods; }
// Сколько раз выдать готовое: один и иногда ещё раз, когда накопился бонус
function yieldOf(e) { const p = modEff(e).prod; if (!p) return 1; e.bonus = (e.bonus || 0) + p; if (e.bonus < 1 - 1e-9) return 1; e.bonus = Math.max(0, e.bonus - 1); return 2; }

const PARTS = 100, FLY = 10;
let flight = null;               // шахта, из которой сейчас взлетает ракета
events.win = () => {};
function blastOff(e) {
  if (flight || e.type !== 'silo' || !((e.parts || 0) >= PARTS)) return false;
  flight = e; e.launch = 0; events.sfx('boom'); return true;
}
function tickFlight() {
  if (flight.dead) { flight = null; return; }
  if ((flight.launch += DT) < FLY) return;
  flight.parts -= PARTS; delete flight.launch; flight = null; S.wins = (S.wins || 0) + 1; if (!S.wonAt) S.wonAt = S.t; events.win();
}
