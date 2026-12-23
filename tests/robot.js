// Проверка чертежей и роботов: node tests/robot.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
for(const k of ['null',...Object.keys(ARMOR)])BAGMORE[k]=1e6;      // в проверках вещей больше, чем помещается
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=2){let g=1;for(let y=-24;y<26&&g;y++)for(let x=-6;x<60;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(let y=-24;y<26;y++)for(let x=-6;x<60;x++)chop(O+x,y);for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true;S.me.x=O+5;S.me.y=5};
const P=(t,x,y,d=0)=>{const w=doPlace(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const E=(x,y)=>entAt(O+x,y);const run=s=>{for(let i=0;i<s*30;i++){if(dirty)rebuild();for(const e of S.ents)if(e.type==='roboport')e.net={sat:1};tick()}};
const all=()=>{const r={...S.inv},add=e=>{r[e.type]=(r[e.type]||0)+1;const c=contents(e);for(const i in c)r[i]=(r[i]||0)+c[i]};S.ents.forEach(add);for(const b of S.bots){r[b.k]=(r[b.k]||0)+1;for(const i in b.hold)r[i]=(r[i]||0)+b.hold[i]}for(const i in r)if(!r[i])delete r[i];return JSON.stringify(Object.entries(r).sort())};
// чертёж: снять, повернуть, поставить
fresh();{const t0=all();const a=P('assembler2',0,0,0);setRecipe(a,'gear');P('inserter',3,1,1);for(let i=0;i<4;i++)P('belt',4,i,2);P('under',6,0,1);P('under',9,0,1);const p=capture(O-1,-1,O+11,5);ok(p.l.length===8&&p.w===10&&p.h===4,'снято '+p.l.length+', '+p.w+' на '+p.h);
let q=p;for(let i=0;i<4;i++)q=spin(q);ok(JSON.stringify(q.l)===JSON.stringify(p.l),'четыре поворота возвращают как было');q=spin(p);ok(q.w===4&&q.h===10&&q.l.some(e=>e.type==='belt'&&e.d===3),'поворот');
newStep();const r=layPrint(p,O,6);ok(r.n===8&&!r.no&&S.ghosts.size===8,'призраки');const b=buildNear();ok(b.n===8&&!S.ghosts.size,'построено руками: '+b.n);run(.1);ok(E(0,6).rec==='gear'&&E(6,6).io==='in'&&E(9,6).io==='out'&&E(6,6).pair===E(9,6),'настройки перенесены');undo();ok(!E(0,6)&&!S.ghosts.size&&S.ents.length===8,'отмена штампа');
S.me.x=O-300;layPrint(p,O,6);ok(!buildNear().n&&S.ghosts.size===8,'издалека не строится');S.ghosts.clear();ok(layPrint(p,O,1).no>0,'занятое пропускается');}
// рельсы в чертеже
fresh();{layRail(O,0,true);for(let i=0;i<4;i++){layRail(O+2+i*2,0);linkRails(railAt(O+i*2,0),1)}const p=capture(O-1,-1,O+11,3);ok(p.rails,'рельсы');layPrint(p,O+1,5);buildNear();run(.1);ok(ways(links(railAt(O+2,4))).length===2,'рельсы из чертежа соединены')}
// строительные роботы
const base=()=>{fresh();const p=P('roboport',10,0);put(p,'build_bot',10);put(p,'logi_bot',10);S.inv.build_bot-=10;S.inv.logi_bot-=10;const c=P('provider',9,0),s=P('storage',9,1);run(.1);return {p,c,s}};
{const {p,c,s}=base();c.inv.belt=50;c.inv.assembler=5;c.inv.repair=5;S.inv.belt-=50;S.inv.assembler-=5;S.inv.repair-=5;S.me.x=O-300;const t0=all();
for(let i=0;i<20;i++)addGhost({type:'belt',x:O+i,y:12,d:1});addGhost({type:'assembler',x:O,y:15,d:0,rec:'gear'});addGhost({type:'lab',x:O+5,y:15,d:0});run(1);ok(S.bots.length>0,'роботы вылетели: '+S.bots.length);const save1=saveData(),tt=all();run(60);
ok(S.ents.filter(e=>e.type==='belt').length===20&&E(0,15).rec==='gear','построили линию и автомат');ok(S.ghosts.size===1,'на лабораторию нет вещей, призрак ждёт');ok(!S.bots.length&&p.bag.build_bot===10&&all()===t0,'роботы дома, вещи сошлись');
E(0,15).hp=50;for(let i=0;i<5;i++)ok(markFar(E(i,12)),'отмечено на снос '+i);run(40);ok(E(0,15).hp===undefined,'починили');ok(!E(0,12)&&s.inv.belt===5,'снесли и сложили в хранилище: '+s.inv.belt);
loadData(save1);ok(all()===tt,'сохранение с роботами в полёте ничего не теряет');run(60);ok(S.ents.filter(e=>e.type==='belt').length===20&&!S.bots.length,'после загрузки достроили');
S.war=true;hitEnt(E(3,12),9999);ok(S.ghosts.has(K(O+3,12)),'разбитое жуками стало призраком');S.war=false;run(30);ok(E(3,12)?.type==='belt','и восстановлено')}
// доставка
{const {p,c}=base();c.inv.iron_plate=100;S.inv.iron_plate-=100;const q=P('requester',25,10);q.req={iron_plate:30};run(.1);const t0=all();run(3);ok(S.bots.length===10,'заняты все логистические: '+S.bots.length);run(90);ok(q.inv.iron_plate===30&&!S.bots.length,'доставлено ровно 30: '+q.inv.iron_plate);ok(all()===t0,'ничего не пропало');ok(p.debt<1,'станция возместила энергию');
delete q.inv.iron_plate;const t1=all();run(3);removeEnt(p);run(1);ok(!S.bots.length&&all()===t1,'станцию снесли: роботы и груз вернулись игроку')}
// доставка игроку
{const {p,c}=base();c.inv.iron_plate=100;S.inv.iron_plate=0;S.wants={iron_plate:20};S.me.x=O+12;S.me.y=6;run(60);ok(S.inv.iron_plate===20&&c.inv.iron_plate===80&&!S.bots.length,'роботы принесли игроку 20: '+S.inv.iron_plate);const o=saveData();loadData(o);ok(S.wants.iron_plate===20,'заказ сохранён')}
// лишнее из инвентаря и фильтр хранилища
{const {p,s}=base();const s2=P('storage',9,2);run(.1);s2.flt='iron_plate';S.inv.iron_plate=150;S.inv.wood=60;S.tops={iron_plate:100,wood:50};S.wants={};S.me.x=O+12;S.me.y=6;const t0=all();run(60);
ok(S.inv.iron_plate===100&&s2.inv.iron_plate===50&&!s.inv.iron_plate,'лишнее железо в хранилище с фильтром: '+JSON.stringify([S.inv.iron_plate,s2.inv]));ok(S.inv.wood===50&&s.inv.wood===10&&!s2.inv.wood,'дерево в обычном');ok(!S.bots.length&&all()===t0,'ничего не потеряно');
S.wants={wood:80};ok(topOf('wood')===80,'норма не ниже заказа');run(60);ok(S.inv.wood===60&&!s.inv.wood,'принесли и не унесли обратно: '+S.inv.wood);S.wants={};S.inv.iron_plate=300;run(.6);const sv=saveData(),t1=all();ok(S.bots.length>0,'в полёте');loadData(sv);ok(all()===t1&&S.tops.iron_plate===100,'сохранение');run(60);ok(S.inv.iron_plate===100&&all()===t1,'после загрузки унесли');
S.me.x=O-300;S.inv.iron_plate=200;run(20);ok(S.inv.iron_plate===200,'вне зоны не трогают');
E(9,1).flt=E(9,2).flt='wood';S.me.x=O+12;S.inv.iron_plate=200;run(20);ok(S.inv.iron_plate===200,'некуда нести: остаётся у игрока')}
{fresh();S.pins=[];ok(pin('belt')===null&&pin('iron_plate')!==null&&S.pins.join()==='belt','закрепление');loadData(saveData());ok(S.pins.join()==='belt','панель сохраняется');pin('belt');ok(!S.pins.length,'открепление')}
// обрывы
{const {p,c,s}=base(),put6=(x,y)=>{const t=tile(O+x,y);t.c.tree[t.n]=CLIFF;S.mined.delete(K(O+x,y))},is=(x,y)=>tile(O+x,y).tree===CLIFF;S.tech.cliffs=false;for(let i=0;i<9;i++)put6(i,14);S.me.x=O-300;
ok(cantPlace('chest',O+3,14,0)===NOCLIFF&&floorWhy('concrete',O+3,14)===NOCLIFF,'на обрыве не построить');ok(solid(O+3.05,14.95)&&solid(O+3.95,14.05),'не пройти');ok(layPrint({l:[{type:'chest',x:0,y:0,d:0}],w:1,h:1},O+3,14).no===1,'без науки призрак не ложится');
S.tech.cliffs=true;ok(layPrint({l:[{type:'chest',x:0,y:0,d:0}],w:1,h:1},O+3,14).n===1&&S.fell.size===1,'с наукой лёг и отметил обрыв');c.inv.chest=1;run(20);ok(is(3,14)&&!S.bots.length,'без взрывчатки ждёт');c.inv.cliff_bomb=2;const t0=all();run(30);ok(!is(3,14)&&!is(1,14)&&is(0,14)&&is(6,14)&&E(3,14)?.type==='chest','взорвали и построили');ok(c.inv.cliff_bomb===1&&!S.fell.size&&!S.bots.length,'потрачен один заряд');
const sv=saveData();loadData(sv);ok(!is(3,14)&&S.cliffs===1,'после загрузки взорванное не вернулось');}
{newGame(9);let n=0,near=0,bad=0;for(let y=-300;y<300;y++)for(let x=-300;x<300;x++){const t=tile(x,y);if(t.tree===CLIFF){n++;if(!cliffAt(x,y))bad++;if(Math.hypot(x,y)<45)near++;if(t.ore||t.water)bad++}}ok(n>400&&n<6000&&!near&&!bad,'обрывов на 600x600: '+n);const o=JSON.parse(saveData());delete o.cliffs;loadData(JSON.stringify(o));let m=0;for(let y=-300;y<300;y+=1)for(let x=-300;x<300;x++)if(tile(x,y).tree===CLIFF)m++;ok(!m,'в старых мирах обрывов нет');newGame(9,false,{cliff:0});ok(![...Array(300)].some((_,i)=>tile(60+i,60).tree===CLIFF),'настройка «Нет»')}
// сети
{base();P('roboport',50,0);P('requester',55,3);run(.1);ok(botNets.length===1&&botNets[0].ports.length===2&&botNets[0].chests.length===3,'две станции в одной сети')}
{fresh();const o=JSON.parse(saveData());for(const k of ['prints','ghosts','bots','trains'])delete o[k];loadData(JSON.stringify(o));run(1);ok(S.ghosts.size===0&&!S.bots.length,'старое сохранение открывается')}
// вырубка роботами
{const {p,c,s}=base(),tr=(x,y,k)=>{const t=tile(O+x,y);t.c.tree[t.n]=k;S.mined.delete(K(O+x,y));return t},has=(x,y)=>tile(O+x,y).tree;S.me.x=O-300;c.inv.belt=20;for(let i=0;i<6;i++)tr(i,14,1+i%3);tr(8,14,4);tr(9,14,5);const w=S.inv.wood;
for(let i=0;i<6;i++)fellTree(O+i,14);fellTree(O+8,14);fellTree(O+9,14);run(40);ok(![0,1,2,3,4,5,8,9].some(x=>has(x,14))&&!S.fell.size,'роботы убрали 6 деревьев и 2 камня');ok(s.inv.wood===24&&s.inv.stone>=43&&s.inv.coal>=24&&S.inv.wood===w,'всё в хранилище: '+JSON.stringify(s.inv));ok(p.bag.build_bot===10&&!S.bots.length,'роботы дома');
for(let i=0;i<5;i++)tr(i,12,1);const plan={l:[0,1,2,3,4].map(i=>({type:'belt',x:i,y:0,d:1})),w:5,h:1};layPrint(plan,O,12);ok(S.fell.size===5,'чертёж сам отметил деревья: '+S.fell.size);run(1);ok(S.bots.every(b=>b.job&&b.job.t==='cut'),'сначала рубят, потом строят');const sv=saveData();run(60);ok([0,1,2,3,4].every(i=>E(i,12)?.type==='belt')&&s.inv.wood===44,'построено на месте деревьев, дерево '+s.inv.wood);
loadData(sv);ok(S.fell.size===5,'отметки в сохранении');run(60);ok(E(4,12)?.type==='belt'&&!S.fell.size,'после загрузки дорубили и построили');
tr(0,16,1);tr(1,16,1);addGhost({type:'lab',x:O,y:16,d:0});ok(S.fell.size===2,'под призраком 2');fellTree(O+1,16);dropGhost(S.ghosts.get(K(O,16)));ok(S.fell.size===1&&S.fell.has(K(O+1,16)),'призрак убран, отметка игрока осталась');unmarkAll();ok(!S.fell.size&&!marks(),'снос отменён');
fellTree(O,16);run(.6);const n0=S.bots.length;ok(n0===1,'вылетел один');fellTree(O,16);run(.6);ok(S.bots.length===1,'повторная отметка не шлёт второго');chop(O,16);run(30);ok(!S.bots.length&&!S.fell.size,'срублено раньше робота')}
{ok(razes(null,'belt')&&razes(null,'tree'),'без плана всё');const w={m:'wild',l:['belt']};ok(razes(w,'tree')&&razes(w,'rock')&&!razes(w,'belt'),'только деревья и камни');ok(razes({m:'white',l:['belt','tree']},'tree')&&!razes({m:'white',l:['belt']},'rock'),'белый список');ok(!razes({m:'black',l:['belt']},'belt')&&razes({m:'black',l:['belt']},'tree'),'чёрный список');S.razers=[w];loadData(saveData());ok(S.razers[0].l[0]==='belt','план в сохранении')}
{newGame(5);let r=0,big=0,at=null;for(let y=-100;y<100;y++)for(let x=-100;x<100;x++){const k=tile(x,y).tree;if(isRock(k)){r++;if(k>4)big++;at=[x,y];if(tile(x,y).ore||tile(x,y).water)r=1e9}}ok(r>30&&r<400&&big,'камней на 200x200: '+r+', больших '+big);const st=S.inv.stone||0;chop(...at);ok(S.inv.stone>=st+19,'камень даёт камень');const o=JSON.parse(saveData());ok(o.rocks===1,'камни в сохранении');delete o.rocks;loadData(JSON.stringify(o));let q=0;for(let y=-100;y<100;y++)for(let x=-100;x<100;x++)if(isRock(tile(x,y).tree))q++;ok(!q,'в старых мирах камни не появляются')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
