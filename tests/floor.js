// Проверка дорожек, насыпи, ворот, экспресс-конвейеров, пакетного манипулятора, фильтров и новых сундуков: node tests/floor.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-15;y<15&&g;y++)for(let x=-10;x<40;x++){const t=tile(r+x,y);if(t.water||wellAt(r+x,y)||t.ore){g=0;break}}if(g){O=r;break}}for(let y=-15;y<15;y++)for(let x=-10;x<40;x++)chop(O+x,y);S.nests=[];nestGrid.clear();for(const i in ITEMS)S.inv[i]=500;S.me.x=O;S.me.y=-12;S.corpses=[]};
const run=s=>{for(let i=0;i<s*30;i++)tick()},P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+w);return entAt(O+x,y)};
const power=(x,y)=>{const a=P('accumulator',x,y);a.charge=5000;const p=P('substation',x+2,y);return p};
const mv=s=>{const x=S.me.x;for(let i=0;i<s*60;i++)walk(1/60,1,0);return S.me.x-x};
// дорожки
fresh();{const a=mv(1);S.me.x=O;for(const [t,v] of [['brick',1.3],['concrete',1.4],['refined',1.5]]){for(let x=-1;x<14;x+=2)doPlace(t,O+x,-13,0);S.me.x=O;ok(Math.abs(mv(1)/a-v)<.02,t+' ускоряет в '+(mv(1)/a).toFixed(2))}
ok(S.inv.brick===500&&S.inv.concrete===500&&S.inv.refined===500-32,'прежнее покрытие вернулось, ушло '+(500-S.inv.refined));P('chest',2,-13);ok(floorAt(O+2,-13)==='refined','под постройкой дорожка цела');const s=saveData();loadData(s);ok(S.floor.size===32&&floorAt(O+2,-13)==='refined','сохранение');newStep();const n=S.inv.brick;doPlace('brick',O+20,0,0);ok(S.inv.brick===n-4,'полоса в две клетки');undo();ok(S.inv.brick===n&&!floorAt(O+20,0),'отмена');newStep();takeFloor(O+5,-13);undo();ok(floorAt(O+5,-13)==='refined','отмена снятия')}
const q=JSON.parse(saveData());delete q.floor;delete q.fill;loadData(JSON.stringify(q));ok(S.floor.size===0,'старое сохранение');
// насыпь
{fresh();let w=null;for(let r=10;r<300&&!w;r++)for(let a=0;a<60;a++){const x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r);let g=1;for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(!tile(x+i,y+j).water)g=0;if(g){w=[x,y];break}}
const [x,y]=w;ok(!!cantPlace('chest',x,y,0),'на воде нельзя');ok(floorWhy('landfill',O,0)!==null,'на суше не кладётся');S.inv.landfill=4;newStep();ok(!doPlace('landfill',x,y,0)&&S.inv.landfill===0,'засыпал 4');ok(!cantPlace('furnace',x,y,0)&&!stuck(x+1,y+1),'можно строить и ходить');const s=saveData();loadData(s);ok(!tile(x,y).water&&!tile(x+1,y+1).water&&tile(x+2,y+2).water===1,'сохранилась');undo();S.inv.chest=1;ok(!place('chest',x,y,0),'сундук на насыпи')}
// отмена насыпи
{fresh();let w=null;for(let r=10;r<300&&!w;r++)for(let a=0;a<60;a++){const x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r);if(tile(x,y).water&&tile(x+1,y).water&&tile(x,y+1).water&&tile(x+1,y+1).water){w=[x,y];break}}newStep();doPlace('landfill',w[0],w[1],0);undo();ok(tile(w[0],w[1]).water===1&&S.inv.landfill===500&&!S.fill.size,'отмена насыпи')}
// экспресс-ленты
fresh();{for(let x=0;x<20;x++)P('express_belt',x,0,1);const b=entAt(O,0);tick();beltPut(b,0,.1,'gear');let n=0;while(![...entAt(O+15,0).l[0]].length&&n<300){tick();n++}ok(Math.abs(n/30-15/5.625)<.25,'экспресс едет 15 клеток за '+(n/30).toFixed(2)+' с');const a=P('express_under',0,3,1),c=P('express_under',9,3,1);if(dirty)rebuild();ok(a.pair===c&&c.io==='out','подземный на 8 клеток')}
// пакетный манипулятор
const line=(type,setup)=>{fresh();for(const t in TECH)S.tech[t]=false;power(-6,0);const a=P('steel_chest',0,0);a.inv={gear:2000};const m=P(type,1,0,1),b=P('steel_chest',2,0);setup&&setup(m,a,b);run(1);const n=b.inv.gear||0;run(10);return ((b.inv.gear||0)-n)/10};
{const f=line('fast_inserter'),g=line('bulk_inserter'),h=line('bulk_inserter',()=>{for(let i=1;i<8;i++)S.tech['hand'+i]=true}),k=line('fast_inserter',()=>{for(let i=1;i<8;i++)S.tech['hand'+i]=true});ok(f>2&&f<2.6&&Math.abs(g/f-2)<.2&&Math.abs(h/f-12)<1.2&&Math.abs(k/f-3)<.3,'в секунду: быстрый '+f+', пакетный '+g+', с исследованиями '+h+', быстрый с ними '+k)}
fresh();{power(-6,0);for(let i=1;i<8;i++)S.tech['hand'+i]=true;for(let x=-2;x<4;x++)P('express_belt',x,-2,1);const a=P('steel_chest',5,4);a.inv={gear:200};const m=P('bulk_inserter',5,3,0);for(let x=0;x<14;x++)P('express_belt',x+0,2,1);const p=P('substation',7,4);run(4);const n=S.ents.reduce((q,e)=>q+(e.l?e.l[0].length+e.l[1].length:0),0);ok(n>20,'горсть ложится на ленту: '+n);const all=()=>S.ents.reduce((q,e)=>q+(contents(e).gear||0),0);ok(all()===200,'ничего не пропало: '+all());const s=saveData();loadData(s);ok(all()===200,'и после загрузки')}
fresh();{power(-6,0);for(let x=0;x<8;x++)P('belt',x,2,1);const m=P('bulk_inserter',4,3,2),c=P('steel_chest',4,4);P('substation',6,4);for(let i=0;i<30*12;i++){tick();if(i<200)beltPut(entAt(O,2),i%2,.1,'gear')}const all=S.ents.reduce((q,e)=>q+(contents(e).gear||0),0);ok(c.inv.gear>20&&!m.hold,'с ленты взял '+c.inv.gear+' из '+all)}
// фильтр
{const r=(only,not)=>{fresh();power(-6,0);const a=P('steel_chest',0,0);a.inv={gear:50,coal:50,stone:50};const m=P('fast_inserter',1,0,1),b=P('steel_chest',2,0);m.only=only;if(not)m.not=1;run(8);return Object.keys(b.inv).sort().join()};ok(r(['coal'])==='coal','фильтр только уголь');ok(r(['gear','coal'],1)==='stone','фильтр всё, кроме');}
// ворота
fresh();{const g=P('gate',5,0);S.me.x=O;S.me.y=.5;run(.2);ok(!g.open,'закрыты');S.me.x=O+3;run(.2);ok(g.open&&!stuck(O+5.5,.5),'открылись передо мной');S.me.x=O-9;run(.2);S.war=true;const f={k:0,x:O+7,y:.5,hp:15,m:'a',tg:null,hx:O,hy:0,a:0,path:[[O+1,.5]]};S.foes=[f];for(let i=0;i<60;i++)tickFoe(f);ok(f.x>O+5.9,'жука не пустили '+(f.x-O).toFixed(1))}
// сундуки для роботов
fresh();{power(-6,0);const p=P('roboport',0,0);p.bag={logi_bot:20,build_bot:5};P('substation',5,0);P('accumulator',7,0).charge=5000;P('accumulator',9,0).charge=5000;const a=P('active',0,6),s=P('storage',4,6),b=P('buffer',8,6);a.inv={gear:30};b.req={gear:10};run(25);ok(!Object.keys(a.inv).length,'выгрузка пуста');ok(b.inv.gear>=10&&(b.inv.gear+(s.inv.gear||0))===30,'в буфере '+b.inv.gear+', в хранилище '+s.inv.gear);const r=P('requester',12,6);r.req={gear:30};for(const i in s.inv)delete s.inv[i];run(10);ok(!r.inv.gear,'запрос не берёт из буфера')}
fresh();{for(const t in TECH)S.tech[t]=true;ok(Math.abs(labPace()-3.5)<1e-9,'лаборатории быстрее в '+labPace())}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
