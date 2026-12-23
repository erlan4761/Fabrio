'use strict';
// Звук. Все звуки считаются кодом, готовых записей нет.
const SOUNDS = {          // [что, параметры]: noise — шум через фильтр, tone — тон. t — задержка, f — частота от и до, d — длина, v — громкость
  pick: [['noise', {f: [2600, 900], q: 2, d: .07, v: .5}], ['tone', {f: [1500, 700], d: .05, v: .16, w: 'triangle'}]],
  chop: [['noise', {f: [900, 350], q: 1.5, d: .11, v: .7}], ['tone', {f: [330, 170], d: .09, v: .4, w: 'triangle'}]],
  got: [['tone', {f: [620, 930], d: .08, v: .22}]],
  place: [['noise', {f: [1400, 400], q: 1, d: .1, v: .6}], ['tone', {f: [420, 180], d: .13, v: .45, w: 'triangle'}], ['tone', {t: .05, f: [2100, 1900], d: .05, v: .07}]],
  remove: [['noise', {f: [500, 2200], q: 1.2, d: .14, v: .45}], ['tone', {f: [260, 520], d: .11, v: .25, w: 'triangle'}]],
  turn: [['noise', {f: [3000, 2200], q: 4, d: .035, v: .5}], ['noise', {t: .06, f: [2200, 1700], q: 4, d: .035, v: .5}]],
  set: [['tone', {f: [660, 660], d: .07, v: .2}], ['tone', {t: .07, f: [990, 990], d: .1, v: .2}]],
  undo: [['tone', {f: [780, 420], d: .16, v: .25, w: 'triangle'}], ['noise', {f: [2200, 700], q: 1.5, d: .12, v: .25}]],
  tap: [['noise', {f: [3400, 2600], q: 3, d: .022, v: .3}]],
  no: [['tone', {f: [240, 200], d: .13, v: .22, w: 'square'}]],
  craft: [['tone', {f: [1050, 1050], d: .07, v: .16}], ['noise', {f: [2600, 1800], q: 3, d: .05, v: .3}]],
  horn: [0, .02].flatMap((t, i) => [['tone', {t, f: [[392, 494][i], [388, 490][i]], d: .75, v: .3, w: 'sawtooth'}]]),
  brake: [['noise', {f: [3200, 2400], q: 6, d: .5, v: .25}], ['noise', {t: .1, f: [900, 300], q: 1, d: .6, v: .3}]],
  tech: [523, 659, 784, 1047].map((f, i) => ['tone', {t: i * .1, f: [f, f], d: .3, v: .24, w: 'triangle'}]),
  win: [392, 523, 659, 784, 1047, 1319].map((f, i) => ['tone', {t: i * .17, f: [f, f], d: .6, v: .24, w: 'triangle'}]),
  gun: [['noise', {f: [3200, 500], q: .7, d: .07, v: .55}], ['tone', {f: [380, 110], d: .06, v: .35, w: 'square'}]],
  acid: [['noise', {t: .22, f: [2600, 700], q: 1.5, d: .16, v: .3}], ['noise', {t: .27, f: [4200, 3000], q: 1.2, d: .35, v: .1}]],      // кислота долетела и шипит
  laser: [['tone', {f: [1500, 420], d: .13, v: .16, w: 'sawtooth'}]],
  blast: [['noise', {f: [1800, 180], q: .5, d: .2, v: .8}], ['tone', {f: [220, 60], d: .14, v: .4, w: 'square'}]],
  cannon: [['noise', {f: [900, 90], q: .5, d: .35, v: 1}], ['tone', {f: [150, 40], d: .28, v: .6}]],
  nade: [['noise', {f: [600, 1500], q: 2, d: .2, v: .25}]],
  launch: [['noise', {f: [500, 2600], q: 1, d: .4, v: .7}], ['tone', {f: [160, 90], d: .2, v: .4, w: 'sawtooth'}]],
  flame: [['noise', {f: [700, 420], q: .8, d: .28, v: .4}]],
  hiss: [['noise', {f: [3600, 2400], q: 1.5, d: .9, v: .35}]],
  spark: [['noise', {f: [5200, 2600], q: 4, d: .08, v: .4}], ['tone', {f: [900, 1700], d: .07, v: .12, w: 'square'}]],
  nuke: [['noise', {f: [900, 50], q: .4, d: 2.6, v: 1}], ['tone', {f: [110, 28], d: 2.2, v: .9}], ['noise', {t: .35, f: [260, 40], q: .5, d: 3, v: .9}]],
  boom: [['noise', {f: [1500, 120], q: .5, d: .75, v: 1}], ['tone', {f: [190, 45], d: .5, v: .7}]],
  goo: [['noise', {f: [1300, 260], q: 3, d: .2, v: .4}], ['noise', {t: .05, f: [500, 180], q: 2, d: .16, v: .45}]],
  hit: [['noise', {f: [1900, 700], q: 2, d: .06, v: .45}], ['tone', {f: [410, 395], d: .16, v: .14}], ['tone', {f: [1130, 1100], d: .09, v: .07}]],      // погнутый металл
  ouch: [['tone', {f: [170, 75], d: .15, v: .5, w: 'triangle'}], ['noise', {f: [800, 300], q: 1, d: .09, v: .45}]],
  // Голоса жуков и шаги рисует voice.js
  bite: [['voice', {v: .5}]], spit: [['voice', {v: .4}]], squeal: [['voice', {v: .3}]], hush: [['voice', {v: .3}]], growl: [['voice', {v: .4}]], die: [['voice', {v: .5}]], nest: [['voice', {v: .35}]],
  grass: [['voice', {v: .16}]], sand: [['voice', {v: .16}]], stone: [['voice', {v: .17}]], metal: [['voice', {v: .15}]],
  alarm: [0, .22, .44].map(t => ['tone', {t, f: [880, 660], d: .17, v: .22, w: 'square'}]),
  dead: [440, 349, 262, 175].map((f, i) => ['tone', {t: i * .2, f: [f, f * .97], d: .4, v: .3, w: 'triangle'}]),
};
const PAUSE = {gun: .06, laser: .07, hit: .15, goo: .05, acid: .12, boom: .08, craft: .12, tap: .03, place: .04, remove: .04, no: .3, alarm: 9, ouch: .15, flame: .16, spark: .08, launch: .1, bite: .07, spit: .1, die: .06, squeal: .3, growl: .3, hush: .3, grass: .1, sand: .1, stone: .1, metal: .1};      // не чаще, секунды
const VOL = [0, .25, .6, 1], VOLN = ['Выкл', 'Тихо', 'Средне', 'Громко'];
const snd = {ac: null, out: null, noise: null, loops: {}, last: {}, live: 0, vol: 2};
try { const v = localStorage.getItem('fabrio-sound'); if (v !== null && VOL[+v] !== undefined) snd.vol = +v; } catch {}

// ---------- гул машин: петли по две секунды, которые звучат без стыка ----------
const LOOPS = {
  drill: (t, r) => (r(.12) * 1.6 + .25 * saw(t * 92)) * (.55 + .45 * saw(t * 9)) + beat(t, 2, 60) * r(.7) * .7,
  fire: (t, r, soft) => soft(.1) * (.8 + .2 * Math.sin(TAU2 * .5 * t)),      // ровный глухой гул, без треска и шипения
  asm: (t, r) => (Math.sin(TAU2 * 220 * t) * .3 + Math.sin(TAU2 * 331 * t) * .2) * (.7 + .3 * Math.sin(TAU2 * 4 * t)) + beat(t, 4, 90) * r(.6) * .8,
  steam: (t, r) => (r(1) - r(.3)) * .5 * beat(t, 3, 9) + Math.sin(TAU2 * 120 * t) * .3 * beat(t, 3, 14),
  chem: (t, r) => Math.sin(TAU2 * 150 * t) * .22 + r(.03) * 1.4 + Math.sin(TAU2 * (380 * t + 9 * Math.sin(TAU2 * 2 * t))) * .22 * beat(t + .17, 2.5, 16),
  motor: (t, r) => saw(t * 48) * .3 + saw(t * 96.5) * .18 + r(.08) * 1.6 + beat(t, 24, 40) * r(.5) * .5,
  legs: (t, r) => (r(.9) - r(.25)) * (beat(t, 11, 90) + beat(t + .031, 14.5, 110) * .8 + beat(t + .017, 8.5, 80) * .7),      // топот лап
  rocket: (t, r) => r(.06) * 3 + r(.4) * .6,
};
const LOUD = {drill: .2, fire: .1, asm: .13, steam: .17, chem: .13, motor: .16, legs: .12, rocket: 1}, TAU2 = Math.PI * 2;
const saw = x => 2 * (x - Math.floor(x)) - 1, beat = (t, hz, k) => Math.exp(-k * (t * hz - Math.floor(t * hz)) / hz);
const loopOf = t => /drill/.test(t) || t === 'pumpjack' ? 'drill' : t === 'electric_furnace' ? 'asm' : /furnace/.test(t) ? 'fire' : /^assembler|^silo|^centrifuge/.test(t) ? 'asm' : /^(boiler|engine|turbine|exchanger|reactor)$/.test(t) ? 'steam' : t === 'chem' || t === 'refinery' ? 'chem' : null;
function loopBuffer(ac, k) {
  const sr = ac.sampleRate, n = sr * 2, f = Math.floor(sr * .15), raw = new Float32Array(n + f), low = {};
  const r = a => { low[a] = (low[a] || 0) + a * (Math.random() * 2 - 1 - (low[a] || 0)); return low[a]; };
  const soft = a => { let v = Math.random() * 2 - 1; for (let j = 0; j < 3; j++) v = low['s' + j] = (low['s' + j] || 0) + a * (v - (low['s' + j] || 0)); return v; };      // шум через три фильтра подряд
  for (let i = 0; i < n + f; i++) raw[i] = LOOPS[k](i / sr, r, soft);
  const b = ac.createBuffer(1, n, sr), o = b.getChannelData(0); let top = .01;
  for (let i = 0; i < n; i++) { const q = i < f ? i / f : 1; o[i] = i < f ? raw[i] * Math.sqrt(q) + raw[n + i] * Math.sqrt(1 - q) : raw[i]; top = Math.max(top, Math.abs(o[i])); }
  for (let i = 0; i < n; i++) o[i] *= .8 / top; return b;
}
function setupSound(ac) {
  snd.ac = ac; snd.loops = {}; snd.last = {}; snd.live = 0; snd.takes = {}; snd.out = ac.createGain(); snd.out.gain.value = VOL[snd.vol];
  const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .003; c.release.value = .15; snd.out.connect(c); c.connect(ac.destination);
  const b = snd.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function wakeSound() {         // браузер разрешает звук только после касания
  if (!snd.vol || document.hidden) return;
  try {
    if (!snd.ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} setupSound(new A()); }
    if (snd.ac.state !== 'running') snd.ac.resume()?.catch?.(() => {});
  } catch {}
}
function setVolume(v) { snd.vol = v; try { localStorage.setItem('fabrio-sound', v); } catch {} wakeSound(); if (snd.ac) snd.out.gain.setTargetAtTime(VOL[v], snd.ac.currentTime, .02); }

// Слышно то, на что смотрит камера. Чем ближе к середине экрана и чем крупнее приближение, тем громче; за краем слышимости тишина
const zoomEar = () => Math.max(0, Math.min(1, (S.cam.z - 13) / 32));
const earR = () => Math.max(4, Math.min(11, Math.min(innerWidth, innerHeight) / S.cam.z * .65));      // радиус слышимости машин в клетках
const heard = (x, y, R) => { const d = Math.hypot(x - S.cam.x, y - S.cam.y) / R; return d >= 1 ? 0 : (1 - d) ** 1.6; };
// x, y — место в мире
function play(name, x, y, k = 1, pitch = 1) {      // pitch — выше или ниже обычного
  const ac = snd.ac, L = SOUNDS[name]; if (!ac || !L || !snd.vol || ac.state === 'suspended' || ac.state === 'interrupted') return;
  const now = ac.currentTime; if (snd.live > 40 || now - (snd.last[name] ?? -99) < (PAUSE[name] || .02)) return;
  let pan = 0; if (x !== undefined) { const dx = x - S.cam.x; k *= heard(x, y, 26) * (.3 + .7 * zoomEar()); pan = Math.max(-.7, Math.min(.7, dx / 20)); if (k < .03) return; }
  snd.last[name] = now; const out = ac.createGain(); out.gain.value = k;
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(snd.out); } else out.connect(snd.out);
  const tune = name === 'note' ? 1 : pitch * (.94 + Math.random() * .12);
  for (const [kind, {t = 0, f, d, v, q = 1, w = 'sine'}] of L) {
    const s = now + t, g = ac.createGain(); let src;
    if (kind === 'voice') { src = ac.createBufferSource(); src.buffer = voiceBuffer(ac, name); src.playbackRate.value = tune; g.gain.value = v; src.connect(g); g.connect(out); src.start(s); snd.live++; src.onended = () => { snd.live--; g.disconnect(); }; continue; }
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v * (kind === 'tone' ? 1.8 : 3.2 * Math.sqrt(q)), s + .004); g.gain.exponentialRampToValueAtTime(.003, s + d);
    const sweep = p => { p.setValueAtTime(f[0] * tune, s); p.exponentialRampToValueAtTime(f[1] * tune, s + d); };
    if (kind === 'tone') { src = ac.createOscillator(); src.type = w; sweep(src.frequency); src.connect(g); src.start(s); }
    else { src = ac.createBufferSource(); src.buffer = snd.noise; const b = ac.createBiquadFilter(); b.type = q < 1 ? 'lowpass' : 'bandpass'; b.Q.value = q; sweep(b.frequency); src.connect(b); b.connect(g); src.start(s, Math.random() * .2); }
    g.connect(out); src.stop(s + d + .02); snd.live++; src.onended = () => { snd.live--; g.disconnect(); };
  }
}
// Громкость гула: главный звук у ближайшей к середине экрана машины, остальные только немного добавляют
function humLevels() {
  const top = {}, sum = {}, R = earR(), z = zoomEar(); if (!z) return top;
  for (const e of S.ents) if (e.on || e.load > .02) { const k = loopOf(e.type); if (!k) continue; const v = heard(e.x + e.w / 2, e.y + e.h / 2, R + e.w / 2) * (e.load ?? 1); if (v) { top[k] = Math.max(top[k] || 0, v); sum[k] = (sum[k] || 0) + v; } }
  for (const t of S.trains) if (t.v > .5) { const [x, y] = railPos(t, t.s), v = heard(x, y, R + 4) * Math.min(1, .4 + t.v / 15); if (v) { top.steam = Math.max(top.steam || 0, v); sum.steam = Math.max(sum.steam || 0, v); } }
  for (const f of S.foes) if (f.go && !f.dead) { const v = heard(f.x, f.y, R + 6) * (.35 + .15 * (f.k % 4)); if (v) { top.legs = Math.max(top.legs || 0, v); sum.legs = (sum.legs || 0) + v; } }
  const c = driven(); if (c) { const v = c.burn > 0 || c.fuel ? .35 + .65 * Math.min(1, Math.abs(c.v) / CARS[c.k].v) : 0; if (v) top.motor = sum.motor = v; }
  for (const k in top) top[k] = z * Math.min(1, top[k] + (sum[k] - top[k]) * .06);
  return top;
}
function hum(on) {
  const ac = snd.ac; if (!ac || !snd.vol || ac.state !== 'running') return;
  const sum = on ? humLevels() : {};
  if (on && flight) sum.rocket = flight.sat ? heard(flight.x + 4.5, flight.y + 4.5, 40) : 1;
  let made = false;
  for (const k in LOOPS) {
    const v = sum[k] ? LOUD[k] * sum[k] : 0; let l = snd.loops[k];
    if (!l) { if (!v || made) continue; made = true; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = loopBuffer(ac, k); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(); l = snd.loops[k] = {g}; }
    l.g.gain.setTargetAtTime(v, ac.currentTime, .15);
  }
}

// ---------- что когда звучит ----------
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, wakeSound, {capture: true, passive: true});
addEventListener('click', e => { if (e.target.closest?.('button')) play('tap'); }, true);
document.addEventListener('visibilitychange', () => { if (!snd.ac) return; if (document.hidden) snd.ac.suspend()?.catch?.(() => {}); else wakeSound(); });
events.sfx = (n, x, y, w) => play(n, x, y, w > 2 ? 1.2 : 1);
const also = (n, f) => { const was = events[n]; events[n] = (...a) => { was(...a); f(...a); }; };
also('shot', (x, y, c, d, k) => k !== 'pellet' && play(k, x, y, k === 'gun' ? .6 : 1));
also('boom', (x, y, r, k) => play(k === 'goo' ? 'goo' : 'boom', x, y, Math.min(1.3, .5 + r * .25)));
