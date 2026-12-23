'use strict';
// Планы сноса: лежат в инвентаре рядом с чертежами. Что план сносит, решает razes() в robot.js
const WILDNAME = {tree: 'Деревья', rock: 'Камни', cliff: 'Обрывы'}, RAZEMODES = [['wild', 'Только природа', 'Убирает деревья, камни и обрывы. Для обрывов в сундуках нужна взрывчатка. Постройки остаются на месте.'], ['white', 'Белый список', 'Сносит только то, что отмечено ниже.'], ['black', 'Чёрный список', 'Сносит всё, кроме отмеченного ниже.']];
const wildPic = (() => { const m = {}; return i => { const key = i + S.seed; if (!m[key]) { const c = canvas(72, 72); c.getContext('2d').drawImage(treeSprite(i === 'cliff' ? CLIFF : i === 'rock' ? 5 : 1, 0), 0, 0, 72, 72); m[key] = c.toDataURL(); } return `<img src="${m[key]}" alt="">`; }; })();
const razeImg = i => WILDNAME[i] ? wildPic(i) : img(i), razeItem = i => WILDNAME[i] || ITEMS[i].n;
const razeName = p => !p ? 'Снос участка' : p.m === 'wild' ? 'Только природа' : p.m === 'white' ? 'Снос по белому списку' : 'Снос по чёрному списку';
const razeList = p => p.m === 'wild' ? ['tree', 'rock', 'cliff'] : p.l;
const razePic = p => `<span class="rzp">${razeList(p).slice(0, 4).map(razeImg).join('')}<i>${p.m === 'black' ? '✓' : '✕'}</i></span>`;

const marksHTML = () => { const n = marks(); return n ? `<h3>Роботы снесут: ${n}</h3><div class="row"><button data-rz="unmark">Отменить снос</button></div>` : ''; };
function razersHTML() {
  return `<h3>Планы сноса</h3>${S.razers.map((p, k) => `<div class="rec"><button class="pic" data-rz="use:${k}" aria-label="Взять план сноса ${k + 1}">${razePic(p)}</button><div class="t"><strong>${RAZEMODES.find(m => m[0] === p.m)[1]}</strong><span class="dim2">${p.m === 'wild' ? 'постройки не трогает' : p.l.length ? (p.m === 'white' ? 'сносит: ' : 'не трогает: ') + p.l.slice(0, 5).map(i => razeItem(i).toLowerCase()).join(', ') + (p.l.length > 5 ? ` и ещё ${p.l.length - 5}` : '') : 'список пуст'}</span></div><div class="btns"><button data-rz="edit:${k}">Изменить</button><button data-rz="del:${k}" class="ic" aria-label="Удалить план сноса ${k + 1}">${CROSS}</button></div></div>`).join('') || '<p class="dim2">План помнит, что сносить, а что оставить. Он хранится в инвентаре.</p>'}<div class="row"><button data-rz="new">Новый план сноса</button></div>`;
}
function razerHTML() {
  const p = S.razers[ui.rz]; if (!p) return ''; const solid = Object.keys(BUILD).filter(i => ITEMS[i] && !isCar(i) && !isAuto(i) && !isFloor(i) && (unlocked(i) || p.l.includes(i)));
  return `<div class="mlist">${RAZEMODES.map(([m, n]) => `<button data-rz="mode:${m}" class="${p.m === m ? 'on' : ''}" aria-pressed="${p.m === m}">${n}</button>`).join('')}</div><p class="dim2">${RAZEMODES.find(m => m[0] === p.m)[2]}</p>
  ${p.m === 'wild' ? '' : `<div class="chips">${['tree', 'rock', 'cliff', ...solid].map(i => { const on = p.l.includes(i); return `<button data-rz="item:${i}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${razeItem(i)}">${razeImg(i)}</button>`; }).join('')}</div><p class="dim2">${p.l.length ? 'Отмечено: ' + p.l.map(i => razeItem(i).toLowerCase()).join(', ') : 'Нажмите на то, что хотите отметить.'}</p>`}
  <div class="row"><button data-rz="use:${ui.rz}" class="go">Обвести участок</button><button data-page="">Готово</button></div>`;
}
// Чертежи и планы в инвентаре. Места они не занимают
function plansRow() {
  if (!S.prints.length && !S.razers.length) return '';
  return `<h3>Чертежи и планы сноса</h3><div class="deep"><div class="slots8">${S.prints.map((p, k) => `<button class="sl" data-pu="${k}" aria-label="Поставить чертёж ${k + 1}">${picOf(p)}</button>`).join('')}${S.razers.map((p, k) => `<button class="sl" data-rz="use:${k}" aria-label="${razeName(p)}">${razePic(p)}</button>`).join('')}</div></div>`;
}
function razeWith(p) { if (p.m === 'white' && !p.l.length) return refuse('Белый список пуст: отметьте, что сносить'); setBuild(null); closeSheet(); ui.frame = 'raze'; ui.razer = p; bar(); }
function razeClick(s) {
  const [a, v] = s.split(':'), p = S.razers[ui.rz];
  if (a === 'wild') return razeWith({m: 'wild', l: []}); if (a === 'use') return razeWith(S.razers[+v]);
  if (a === 'new') { if (S.razers.length >= RAZEMAX) return refuse(`Сохранено уже ${RAZEMAX} планов, удалите лишний`); S.razers.push({m: 'wild', l: []}); ui.rz = S.razers.length - 1; ui.page = 'razer'; $('body').scrollTop = 0; play('set'); }
  else if (a === 'edit') { ui.rz = +v; ui.page = 'razer'; $('body').scrollTop = 0; }
  else if (a === 'del') { S.razers.splice(+v, 1); toast('План сноса удалён'); }
  else if (a === 'mode') p.m = v;
  else if (a === 'item') { const k = p.l.indexOf(v); if (k < 0) p.l.push(v); else p.l.splice(k, 1); }
  else if (a === 'unmark') { unmarkAll(); toast('Снос отменён'); }
  bar(); drawSheet(true);
}
