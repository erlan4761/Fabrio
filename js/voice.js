'use strict';
// Голоса жуков и шаги. Каждый звук считается один раз волной и потом играет в разной высоте.

// ---------- кирпичики ----------
const oct = Math.PI * 2;
// Резонансный фильтр: частоту можно вести на ходу. Отдаёт полосу вокруг f
function reson(sr) { let lo = 0, bp = 0; return (x, f, q) => { const k = 2 * Math.sin(Math.PI * Math.min(f, sr / 6.5) / sr); lo += k * bp; bp += k * (x - lo - bp / q); return bp; }; }
const swell = (t, a, d) => t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d);      // быстрый подъём и спад
const slide = (t, d, a, b) => a * (b / a) ** Math.min(1, Math.max(0, t / d));      // высота от a до b
const wav = Math.random, rnd = () => wav() * 2 - 1;
// Хрип: пила, которую рвут неровные щелчки горла, через две «полости» рта
function throat(sr) {
  const a = reson(sr), b = reson(sr), c = reson(sr); let ph = 0, gr = 0, amp = 1;
  return (f, rasp, f1, f2, air) => {
    ph += f / sr; if (ph >= 1) { ph -= 1; amp = 1 - rasp * wav() * .9; } gr += rasp * 34 / sr; const flut = 1 - rasp * .6 * (.5 + .5 * Math.sin(oct * gr));
    const s = ((ph < .35 ? 1 - ph / .175 : -1 + (ph - .35) / .65) * amp * (1 - air) + rnd() * air) * flut; return a(s, f1, 5) + b(s, f2, 7) * .8 + c(s, f2 * 1.9, 5) * .35;
  };
}

// ---------- звуки: длина в секундах и волна ----------
const VOICES = {
  // Укус: короткий рык, щелчок челюстей, хруст
  bite: [.34, sr => { const th = throat(sr), j1 = reson(sr), j2 = reson(sr), cr = reson(sr), lo = reson(sr), at = .085 + wav() * .03, crumbs = Array.from({length: 9}, () => [at + .012 + wav() ** 1.4 * .13, .5 + wav() * .6]);
    return t => { const n = rnd(); let g = 0; for (const [s, v] of crumbs) g += v * swell(t - s, .0006, .006);
      return th(slide(t, .2, 190, 120), .8, 620, 1350, .3) * 1.1 * swell(t, .03, .06) + j1(n * swell(t - at, .0005, .004), 1500, 6) * 2.4 + j2(n * swell(t - at - .018, .0005, .005), 2500, 7) * 1.4 + cr(n * g, 1500, 2) * 2.2 + lo(n * swell(t - at, .001, .02), 190, 3) * 5; }; }],
  // Плевок: горло набирает и выстреливает мокрым
  spit: [.42, sr => { const th = throat(sr), a = reson(sr), b = reson(sr); return t => { const n = rnd(); return th(slide(t, .16, 95, 210), .7, 480, 1100, .35) * .8 * swell(t, .09, .035) + a(n, slide(t - .13, .16, 900, 2600), 3) * swell(t - .13, .006, .05) * 1.1 + b(n, 420, 4) * swell(t - .14, .004, .035) * 1.3; }; }],
  // Визг: злой крик на бегу
  squeal: [.5, sr => { const th = throat(sr), top = 640 + wav() * 180, w = 6 + wav() * 4; return t => { const f = (t < .12 ? slide(t, .12, 360, top) : slide(t - .12, .36, top, 300)) * (1 + .05 * Math.sin(oct * w * t)); return th(f, .55, 1250, 2700, .22) * swell(t, .03, .4) * Math.min(1, Math.max(0, (.5 - t) / .12)); }; }],
  // Шипение: сухой треск с дыханием
  hush: [.75, sr => { const a = reson(sr), b = reson(sr), r = 26 + wav() * 10; let ph = 0, k = 1; return t => { ph += r * (1 + t) / sr; if (ph >= 1) { ph -= 1; k = .4 + wav() * .6; } const n = rnd(), e = Math.min(1, t / .12) * Math.min(1, Math.max(0, (.75 - t) / .35)); return (a(n, slide(t, .7, 3300, 2300), 2.5) * (.25 + k * Math.exp(-ph * 7)) + b(n, 1150, 4) * k * Math.exp(-ph * 9) * .8) * e; }; }],
  // Рычание: низкое, для крупных
  growl: [.8, sr => { const th = throat(sr), d = 70 + wav() * 25; return t => th(d * (1 + .25 * Math.sin(oct * 1.4 * t)), .9, 430 + 160 * Math.sin(oct * 1.1 * t), 1050, .28) * Math.min(1, t / .1) * Math.min(1, Math.max(0, (.8 - t) / .4)); }],
  // Смерть: крик падает вниз, потом хлюпает
  die: [.75, sr => { const th = throat(sr), a = reson(sr), b = reson(sr), f0 = 760 + wav() * 160, drops = Array.from({length: 6}, () => [.2 + wav() * .28, 350 + wav() * 700]); return t => { const n = rnd(); let g = 0, fr = 500; for (const [s, f] of drops) { const v = swell(t - s, .004, .02); if (v > g) { g = v; fr = f; } }
    return th(slide(t, .45, f0, 130), .3 + Math.min(.6, t * 1.6), slide(t, .4, 1400, 600), slide(t, .4, 2900, 1300), .2) * swell(t, .012, .2) + a(n * g, fr, 5) * 1.6 + b(n, 260, 2) * swell(t - .22, .02, .09) * .8; }; }],
  // Улей: тяжёлое бульканье
  nest: [1.3, sr => { const a = reson(sr), b = reson(sr), pops = Array.from({length: 8}, () => [wav(), 130 + wav() * 230]); return t => { const n = rnd(); let s = 0; for (const [p, f] of pops) { const u = t - p; if (u > 0 && u < .16) s += Math.sin(oct * f * u * (1 + u * 5)) * swell(u, .015, .035); } return (s * .7 + a(n, 210, 3) * .5 * (.6 + .4 * Math.sin(oct * 3 * t)) + b(n, 700, 3) * .1) * Math.min(1, t / .15) * Math.min(1, Math.max(0, (1.3 - t) / .3)); }; }],
  // Шаги: глухой удар подошвы и то, что под ней
  grass: [.17, sr => { const lo = reson(sr), a = reson(sr), b = reson(sr), l = Array.from({length: 5}, () => [.008 + wav() * .08, .4 + wav() * .6]); return t => { const n = rnd(); let g = 0; for (const [s, v] of l) g += v * swell(t - s, .006, .012); return lo(n, 115, 2) * swell(t, .004, .022) * 2.2 + a(n, 2300, 1.2) * g * .35 + b(n, 850, 1.5) * swell(t, .012, .03) * .5; }; }],
  sand: [.2, sr => { const lo = reson(sr), a = reson(sr), b = reson(sr); let k = 0; return t => { const n = rnd(); if (wav() < 900 / sr) k = .4 + wav(); k *= .996; return lo(n, 95, 2) * swell(t, .006, .025) * 1.6 + a(n, slide(t, .15, 2900, 1700), 1.4) * k * swell(t, .02, .045) * .8 + b(n, 1300, 1) * swell(t - .02, .02, .04) * .35; }; }],
  stone: [.13, sr => { const lo = reson(sr), a = reson(sr), b = reson(sr); return t => { const n = rnd(); return lo(n, 170, 3) * swell(t, .001, .014) * 2 + a(n, 1250, 5) * swell(t, .0008, .009) * 2 + b(n, 2900, 3) * (swell(t, .0008, .004) + .5 * swell(t - .045, .001, .006)) * .9; }; }],
  metal: [.24, sr => { const lo = reson(sr), a = reson(sr); const f = 610 + wav() * 60; return t => { const n = rnd(); return lo(n, 150, 3) * swell(t, .001, .014) * 1.8 + a(n, 2400, 3) * swell(t, .0008, .005) + (Math.sin(oct * f * t) * .3 + Math.sin(oct * f * 2.76 * t) * .2) * swell(t, .001, .045); }; }],
};
const FEET = ['grass', 'sand', 'stone', 'metal'], TAKES = 4;
function voiceWave(sr, k) {      // без звуковой карты: годится и для проверок
  const [len, make] = VOICES[k], n = Math.floor(sr * len), o = new Float32Array(n), f = make(sr); let top = .001;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(o[i] = f(i / sr))); const tail = Math.min(n, Math.floor(sr * .008));
  for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] / top * 2.2) * .92 * Math.min(1, (n - i) / tail); return o;
}
function voiceBuffer(ac, k) {      // четыре разных варианта, чтобы повторы не резали слух
  const v = snd.takes || (snd.takes = {}), l = v[k] || (v[k] = []); if (l.length < TAKES) { const w = voiceWave(ac.sampleRate, k), b = ac.createBuffer(1, w.length, ac.sampleRate); b.getChannelData(0).set(w); l.push(b); return b; }
  let i = Math.floor(Math.random() * TAKES); if (i === l.last) i = (i + 1) % TAKES; l.last = i; return l[i];
}

// ---------- жуки ----------
const PITCH = [1.4, 1.08, .82, .62], pitchOf = o => o.k in NEST ? .55 : PITCH[o.k % 4];
const bugSay = (n, o, k = 1) => { const [x, y] = mid(o); play(n, x, y, k * (o.k in NEST ? 1.2 : .7 + .15 * (o.k % 4)), pitchOf(o)); };
events.bug = (n, o) => bugSay(n, o);
let nextCall = 0, nextNest = 0;
function bugTalk() {      // рядом с жуками слышно шипение, на бегу визг и рычание
  const now = performance.now(); if (!snd.ac || !snd.vol || S.war === false) return;
  if (now > nextCall) {
    const l = S.foes.filter(f => !f.dead && Math.hypot(f.x - S.cam.x, f.y - S.cam.y) < 20); nextCall = now + (l.length ? (500 + Math.random() * 2200) / Math.min(3, 1 + l.length / 8) : 700);
    if (l.length) { const f = l[Math.floor(Math.random() * l.length)], mad = f.tg || f.mad > 0; bugSay(mad ? f.k % 4 > 1 && Math.random() < .6 ? 'growl' : 'squeal' : 'hush', f, mad ? .8 : .6); }
  }
  if (now > nextNest) { nextNest = now + 2500 + Math.random() * 4000; const n = S.nests.filter(n => n.k === 'hive' && Math.hypot(...mid(n).map((v, i) => v - (i ? S.cam.y : S.cam.x))) < 18)[0]; if (n) bugSay('nest', n, .6); }
}

// ---------- шаги ----------
function underfoot(x, y) {
  const a = Math.floor(x), b = Math.floor(y), f = floorAt(a, b), e = entAt(a, b); if (e && /belt|under|splitter|rail|gate/.test(e.type)) return 'metal';
  if (f) return f === 'landfill' ? 'sand' : 'stone'; if (tile(a, b).ore || [-1, 0, 1].some(i => tile(a + i, b).water || tile(a, b + i).water)) return 'sand';
  return (noise(x / 14, y / 14, 41) * .75 + noise(x / 3.5, y / 3.5, 51) * .25 - .34) / .3 > SOILT[1] ? 'grass' : 'sand';
}
let footN = null;
function footsteps() {      // звук попадает в тот миг, когда нога на картинке встаёт на землю
  const m = S.me, n = Math.floor((m.step || 0) / Math.PI + .5); if (!m.go || S.drive || S.ride) { footN = n; return; }
  if (n !== footN) { if (footN !== null) play(underfoot(m.x, m.y), m.x, m.y, n % 2 ? 1 : .85); footN = n; }
}
