// Проверка достижений, счёта убитых и новых наук роботов: node tests/feats.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
newGame(42);let got=[];events.feat=l=>got.push(...l.map(f=>f[0]));tickFeats();ok(!got.length,'в начале ничего нет');
ok(new Set(FEATS.map(f=>f[0])).size===FEATS.length&&FEATS.every(f=>ITEMS[f[1]]&&(f[4]||f[5]&&featGoal(f)>0)),'список без ошибок: '+FEATS.length);
S.kills=99;tickFeats();S.kills=100;S.slain={0:60,4:39,3:1};tickFeats();tickFeats();ok(got.join()==='kill1,giant','по одному разу: '+got);
S.wins=1;S.wonAt=9*HOUR;S.byHand=111;S.deaths=0;tickFeats();ok(['rocket','fast','lazy','alive'].every(i=>got.includes(i))&&!got.includes('faster'),'ракета за 9 часов: '+got);
loadData(saveData());ok(S.feats.kill1!==undefined&&S.slain[0]===60&&S.byHand===111&&S.deaths===0,'сохраняется');got=[];tickFeats();ok(!got.length,'после загрузки не повторяется');ok(featsHTML().includes('Получено')&&fightHTML().includes('Малый жук'),'окна');
const o=JSON.parse(saveData());for(const k of ['feats','slain','byHand','deaths','lostN'])delete o[k];loadData(JSON.stringify(o));got=[];tickFeats();ok(got.includes('rocket')&&!got.includes('lazy')&&!got.includes('alive'),'старое сохранение: '+got);ok(fightHTML().length>50,'бой в старом сохранении');
newGame(42);S.war=true;S.foes=[];spawn(0,{x:20,y:20,k:'hive'},'i');const f=S.foes[0];hitFoe(f,1e6,true);ok(S.slain[f.k]===1&&S.kills===1,'счёт по видам');S.inv.stone=50;craft('furnace',1);for(let i=0;i<300;i++)tick();ok(S.byHand===1,'сделано руками: '+S.byHand);
S.tech={};ok(cargoMax()===1,'груз 1');S.tech={bot_cargo:1,bot_cargo2:1,bot_cargo3:1,bot_speed:1,bot_speed2:1,bot_speed3:1,bot_speed4:1,bot_speed5:1};ok(cargoMax()===4&&Math.abs(botSpeed({k:'logi_bot'})-3*3.4)<1e-9,'груз 4, скорость +240%');
newGame(42,true);S.kills=500;got=[];tickFeats();ok(!got.length,'в творческом не выдаются');
`;
globalThis.process=process;vm.runInThisContext("const img=i=>'['+i+']',num=n=>String(n);"+['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book','feats'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
