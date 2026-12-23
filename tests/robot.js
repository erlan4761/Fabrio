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
// сети
{base();P('roboport',50,0);P('requester',55,3);run(.1);ok(botNets.length===1&&botNets[0].ports.length===2&&botNets[0].chests.length===3,'две станции в одной сети')}
{fresh();const o=JSON.parse(saveData());for(const k of ['prints','ghosts','bots','trains'])delete o[k];loadData(JSON.stringify(o));run(1);ok(S.ghosts.size===0&&!S.bots.length,'старое сохранение открывается')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
