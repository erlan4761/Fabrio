// Проверка творческого режима: node tests/creative.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
const run=n=>{for(let i=0;i<n;i++)tick()};
newGame(42);S.inv.belt=5;ok(!unlocked('inf_chest')&&REACH===10&&S.inv.steel===undefined,'обычная игра без поблажек');const plain=saveData();ok(!('creative' in JSON.parse(plain)),'обычное сохранение без лишних полей');
newGame(42,true);ok(S.creative&&!S.war&&!S.wreck&&REACH>1000,'творческий мир мирный, руки длинные');ok(Object.keys(TECH).every(t=>endless(t)||S.tech[t])&&S.goal===GOALS.length,'вся наука открыта');
let O=0;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-5;x<45;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}
const P=(t,x,y,d=0)=>{newStep();const w=doPlace(t,O+x,y,d);if(w)ok(0,'place '+t+' '+w);return entAt(O+x,y)};
for(let i=0;i<30;i++)P('belt',i,-10,1);ok(S.inv.belt===LOTS&&S.ents.length===30,'предметы не тратятся');undo();ok(S.ents.length===29&&S.inv.belt===LOTS,'отмена работает');
for(const b in BUILD)if(!isFloor(b)&&!isCar(b)&&!isAuto(b)&&!['pump','pumpjack','drill','burner_drill','rail','station','signal','chain_signal'].includes(b)){const e=P(b,10,5);if(e)doRemove(e)}ok(1,'все постройки ставятся и сносятся');
// сундук, ток и машина работают без завода
const c=P('inf_chest',0,0),i1=P('fast_inserter',1,0,1),a=P('assembler2',2,-1),i2=P('fast_inserter',5,0,1),v=P('inf_chest',6,0),p=P('substation',1,3),s=P('power_inf',4,4);a.rec='gear';c.flt='iron_plate';run(600);ok(c.inv.iron_plate===LOTS,'сундук не пустеет');ok(S.made.gear>5&&a.net.sat===1,'автомат работает: шестерёнок '+S.made.gear);ok(!Object.keys(v.inv).length&&!i2.stuck,'сундук без выбора уничтожает');ok(room(c,'coal')===LOTS,'и всё принимает');
// труба
const t=P('pipe_inf',20,0),q=P('pipe',21,0),k=P('tank',22,0);run(2);t.flt='crude';run(2);ok(k.nodes.p.net===t.nodes.p.net,'труба соединилась');ok(k.nodes.p.net.liq==='crude'&&k.nodes.p.net.vol===k.nodes.p.net.lcap,'линия полна нефти');t.flt='water';flushNet(t.nodes.p.net);run(2);ok(k.nodes.p.net.liq==='water'&&!k.nodes.p.net.mix,'сменили на воду');delete t.flt;run(2);ok(!k.nodes.p.net.vol,'без выбора сливает');t.flt='gas';run(1);
const en=P('engine',30,0,0),b=P('pipe_inf',31,5);b.flt='steam';run(3);ok(en.sn.pool===en.sn.cap&&en.sn.cap>0,'двигателю хватает пара');
// враги и неуязвимость
ok(swarm(3,10)===10&&S.war&&S.foes.length===10,'отряд появился');const h=S.hp;for(let i=0;i<30;i++)hitMe(500);ok(S.hp===h&&!S.corpses.length,'игрок неуязвим');setWar(false);ok(!S.foes.length,'жуков убрали');
const lv=levelOf('mining_inf');study('mining_inf');ok(levelOf('mining_inf')===lv+1,'бесконечная наука сразу');setHour(300);ok(dayPart()==='ночь','ночь');setHour(0);ok(dayPart()==='день','день');run(60);
const str=saveData();ok(JSON.parse(str).creative===1&&!Object.keys(JSON.parse(str).inv).length,'сохранение без списка предметов');const n=S.ents.length;loadData(str);ok(S.creative&&S.inv.silo===LOTS&&S.ents.length===n&&REACH>1000&&S.ents.some(e=>e.type==='inf_chest'&&e.flt==='iron_plate'),'загрузка творческого');run(60);
loadData(plain);ok(!S.creative&&REACH===10&&S.inv.belt===5&&!S.inv.silo&&!S.tech.automation,'обычный мир вернулся как был');
`;
vm.runInNewContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8').replace("'use strict';",'')).join('\n')+test,{console,process,Math,performance});
