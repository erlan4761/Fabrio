// Проверка врагов и обороны: node tests/war.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
const run=(s,f)=>{for(let i=0;i<s*30;i++){tick();f&&f()}};
const flat=()=>{for(let r=100;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-10;x<50;x++)if(tile(r+x,y).water){g=0;break}if(g)return r}};
let O;const fresh=()=>{newGame(42);O=flat();for(let y=-20;y<20;y++)for(let x=-10;x<50;x++)chop(O+x,y);S.ncells=new Set();for(let a=-60;a<60;a++)for(let b=-60;b<60;b++)S.ncells.add(K(a,b));S.nests=[];nestGrid.clear();S.foes=[];S.me.x=O;S.me.y=-15;S.inv={pistol:1,mag:10};for(const i in ITEMS)if(!GUNS[i]&&!ARMOR[i]&&!AMMO[i])S.inv[i]=500};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+w);return entAt(O+x,y)};
// гнёзда: не у старта, на суше, одинаковы для одного зерна
{const A=[];for(const s of [1,2,42,42]){newGame(s);for(let a=-8;a<8;a++)for(let b=-8;b<8;b++)settle(a,b);A.push(S.nests.map(n=>n.x+','+n.y).join());ok(S.nests.filter(n=>n.k==='hive').length>20&&S.nests.every(n=>Math.hypot(n.x,n.y)>100&&!tile(n.x,n.y).water),'nests '+S.nests.length+' nearest '+Math.round(Math.min(...S.nests.map(n=>Math.hypot(n.x,n.y)))))}ok(A[2]===A[3],'nests repeat')}
// загрязнение: котёл и угольный бур, расползание
fresh();S.war=false;{for(let i=0;i<6;i++){const t=tile(O+i*3,0);t.c.ore[t.n]=1;t.c.amt[t.n]=9999;const e=P('burner_drill',i*3,0,2);P('chest',i*3,2);P('chest',i*3+1,2);put(e,'coal',50)}rebuild();run(60);const s=[...S.pol.values()].reduce((a,b)=>a+b,0);ok(s>30&&s<80,'pollution after 1 min of 6 drills (72 made): '+s.toFixed(1));run(300);ok(S.pol.size>4,'spreads to chunks '+S.pol.size)}
// турель против малых жуков, патроны, лимит
fresh();{const t=P('turret',10,0);ok(room(t,'mag',false)===10&&room(t,'coal')===0,'turret room');put(t,'mag',10);t.hp=undefined;const n={k:'hive',x:O+34,y:0};for(let i=0;i<8;i++)spawn(0,n,'a').path=[[O+11,1]];run(20);ok(S.kills===8&&!t.dead&&(t.hp??400)>300,'turret kills '+S.kills+' hp '+(t.hp??400)+' ammo '+t.ammo.n)}
// без патронов турель и стена гибнут, постройки исчезают
fresh();{const t=P('turret',10,0),f=P('furnace',14,0);let lost=0;events.lost=()=>lost++;for(let i=0;i<10;i++)spawn(1,{k:'hive',x:O+34,y:0},'a').path=[[O+11,1]];run(60);ok(t.dead&&f.dead&&lost===2&&!entAt(O+10,0),'buildings destroyed '+lost);run(60);ok(S.foes.length===0,'raid leaves when nothing is left '+S.foes.length)}
// стена стоит на пути
fresh();{for(let y=-19;y<19;y++)P('wall',20,y);const f=P('furnace',10,0);spawn(0,{k:'hive',x:O+34,y:0},'a').path=[[O+10,1]];run(12);const w=S.ents.filter(e=>e.type==='wall'&&(e.hp<350)).length;ok(w>0&&!f.dead,'wall holds, damaged '+w)}
// манипулятор кормит турель
fresh();{const c=P('chest',5,0);c.inv.mag=50;const i=P('burner_inserter',6,0,1);put(i,'coal',5);const t=P('turret',7,0);run(60);ok(t.ammo&&t.ammo.n>=9&&t.ammo.n<=11,'inserter feeds '+JSON.stringify(t.ammo))}
// игрок: пистолет, урон, броня, смерть и возврат вещей
fresh();{spawn(0,{k:'hive',x:O+9,y:-15},'i');S.foes[0].mad=300;for(let i=0;i<90;i++){tick();shoot(DT)}ok(S.kills===1&&S.inv.mag===9&&S.mag.n===7,'pistol 3 shots '+S.kills+' '+JSON.stringify(S.mag))}
fresh();{S.hp=250;hitMe(15);const a=250-S.hp;S.inv.heavy_armor=1;S.hp=250;hitMe(15);ok(a===15&&Math.abs(250-S.hp-6.3)<.01,'armor '+(250-S.hp))}
{const g=S.inv.gear,x=S.me.x;hitMe(9999);hitMe(0);ok(S.hp===HP&&S.corpses.length===1&&!S.inv.gear&&Math.hypot(S.me.x,S.me.y)<6,'death');S.me.x=x;S.me.y=-15;tick();ok(S.inv.gear===g&&!S.corpses.length,'things back')}
// гнездо: рождает жуков, гибнет от гранат, черви бьют
fresh();{ok(addNest('hive',O+15,-16),'nest add');run(40);ok(S.foes.length===5,'idle foes '+S.foes.length);ok(cantPlace('chest',O+16,-15)!==null,'no build on nest');const n=S.nests[0];for(const f of S.foes)f.dead=true;const e0=S.evo;for(let i=0;i<14;i++){S.me.x=O+5;grenade();S.foes=[]}ok(!S.nests.length&&S.hives===1&&S.evo>e0+.0019&&!nestGrid.size,'nest dies '+S.nests.length);addNest('worm',O+15,-16);S.hp=250;run(4);ok(S.hp<250,'worm hits')}
// дым у гнезда собирает отряд, отряд доходит до завода
fresh();{const f=P('boiler',0,0);addNest('hive',O+40,0);S.me.y=-300;addPol(polKey(O+40,0),400);run(20);ok(S.wait.length>=5&&S.raid>0,'raid gathers '+S.wait.length+' in '+S.raid.toFixed(0)+'s');S.raid=.1;let hit=0;events.hurt=()=>hit++;run(60);ok(hit>0,'raid reached base, bites '+hit)}
// обход воды
{newGame(42);let c=0,n=0,t0=Date.now();for(let i=0;i<12;i++){const a=i/12*6.28,p=landPath(Math.cos(a)*220,Math.sin(a)*220,5,5);if(p){n++;for(const [x,y] of p)if(tile(Math.floor(x),Math.floor(y)).water)c++}}ok(n>=8,'paths '+n+'/12, wet points '+c+', ms each '+(Date.now()-t0)/12)}
// мирный режим, сохранение, старое сохранение
fresh();addNest('hive',O+15,-16);run(20);S.pol.set(K(1,1),50);P('turret',5,0);put(entAt(O+5,0),'mag',5);{const s=saveData();loadData(s);const z=saveData();ok(z.length===s.length&&S.foes.length>0&&nestGrid.size===9&&S.pol.get(K(1,1))===50&&entAt(O+5,0).ammo.n===5,'save '+[s.length,z.length]);run(2);
const o=JSON.parse(s);for(const k of ['war','hp','evo','kills','hives','mag','raid','wait','corpses','pol','seen','ncells','nests','foes'])delete o[k];delete o.inv.pistol;o.inv.mag=0;loadData(JSON.stringify(o));ok(S.inv.pistol===1&&S.inv.mag===10&&S.hp===250&&!S.nests.length,'old save');run(3);ok(S.nests.every(n=>Math.hypot(n.x-O-5,n.y)>30),'nests appear away from old base')}
setWar(false);S.pol.set(polKey(0,0),500);run(5);ok(!S.foes.length&&!S.wait.length,'peace');
// скорость: 120 жуков, 300 стен, 20 турелей
fresh();{for(let i=0;i<300;i++)P('wall',i%50-5,10+Math.floor(i/50));for(let i=0;i<20;i++)P('turret',i*2,0);for(let i=0;i<120;i++)spawn(2,{k:'hive',x:O+20,y:-10},'a').path=[[O+11,1]];const t=Date.now();run(5);ok((Date.now()-t)/150<4,'ms per tick in a big fight '+(Date.now()-t)/150)}
`;
globalThis.process=process;vm.runInThisContext(['data','sim','oil','rocket','war','edit','train','robot','atom'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
