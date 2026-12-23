// Проверка модулей, новых рецептов, шахты и запуска: node tests/rocket.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-5;x<45;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const trun=s=>{for(let i=0;i<s*30;i++){if(dirty)rebuild();for(const e of S.ents)if(BUILD[e.type].electric)e.net={sat:1};tick()}};
// дерево наук и рецептов замкнуто: с пустого старта можно дойти до шахты
{const T=new Set(),I=new Set(['iron_ore','copper_ore','coal','stone','wood','fish']),F=new Set(['water']);let n=-1;const kinds={assembler:'assembler',chem:'chem',refinery:'refinery',silo:'silo'};
while(n!==T.size+I.size+F.size){n=T.size+I.size+F.size;for(const i in SMELT)if(I.has(i)&&(!SMELT[i].tech||T.has(SMELT[i].tech)))I.add(SMELT[i].out);if(I.has('pumpjack'))F.add('crude');if(I.has('drill')&&T.has('uranium_mining')&&F.has('acid'))I.add('uranium_ore');if(I.has('reactor')&&I.has('fuel_cell'))I.add('spent_cell');if(I.has('silo')&&I.has('satellite'))I.add('space');
for(const r in RECIPES){const R=RECIPES[r];if(LOCK[r]&&!T.has(LOCK[r]))continue;if(R.by&&!I.has(R.by==='assembler'&&R.fin?'assembler2':R.by))continue;if(Object.keys(R.in).every(i=>I.has(i))&&Object.keys(R.fin||{}).every(f=>F.has(f))){if(R.n)I.add(R.out||r);if(R.rare)I.add(R.rare[0]);for(const f in R.fout||{})F.add(f)}}
for(const t in TECH){const q=TECH[t];if(q.need.every(x=>T.has(x))&&(q.made?I.has(q.made[0])||F.has(q.made[0]):I.has('lab')&&q.packs.every(p=>I.has(p))))T.add(t)}}
const miss=[...Object.keys(TECH).filter(t=>!T.has(t)),...Object.keys(ITEMS).filter(i=>!I.has(i)&&i!=='rocket_part'&&!ITEMS[i].dev)];ok(!miss.length,'everything reachable '+miss);ok(I.has('silo')&&Object.keys(FLUIDS).every(f=>f==='steam'||F.has(f)),'fluids '+[...F])}
// автомат 2 с жидкостью: порт появляется только с нужным рецептом
fresh();{const a=P('assembler2',5,5);rebuild();ok(!a.nodes.i0,'no port without recipe');setRecipe(a,'electric_engine');rebuild();a.nodes.i0.net.liq='lube';a.nodes.i0.net.vol=200;put(a,'engine_unit',5);put(a,'circuit',10);trun(68);ok(a.out?.n===5&&Math.abs(a.nodes.i0.net.vol-125)<.1,'electric engines '+a.out?.n);
setRecipe(a,'proc_unit');rebuild();ok(!a.fl&&a.nodes.i0.net.vol===0,'recipe change washes port');const s=saveData();loadData(s);rebuild();ok(entAt(O+5,5).nodes.i0,'port after load')}
fresh();{const c=P('chem',5,5);setRecipe(c,'acid');rebuild();const n=c.nodes.i0.net;n.water=true;n.liq='water';put(c,'sulfur',10);put(c,'iron_plate',2);trun(2.2);ok(c.nodes.o0.net.liq==='acid'&&c.nodes.o0.net.vol===100,'acid '+c.nodes.o0.net.vol)}
// модули
fresh();{const a=P('assembler2',5,5),b=P('assembler2',9,5);setRecipe(a,'gear');setRecipe(b,'gear');for(const e of[a,b])put(e,'iron_plate',9000);addMod(a,'speed_module');addMod(a,'speed_module');ok(!addMod(a,'speed_module')&&S.inv.speed_module===2998,'two slots');const g=S.made.gear||0;trun(4.1);const na=a.out.n,nb=b.out.n;ok(na===8&&nb===6,'speed +40% '+na+' '+nb);ok(Math.abs(modEff(a).kw-2)<1e-9,'power x2');
dropMod(a,0);dropMod(a,0);ok(S.inv.speed_module===3000&&!a.mods,'modules back');}
fresh();{const a=P('assembler3',5,5);setRecipe(a,'gear');for(let k=0;k<4;k++)addMod(a,'prod_module');put(a,'iron_plate',9000);let got=0;for(let i=0;i<120;i++){trun(1);got+=a.out?.n||0;a.out=null}const used=9000-a.inp.iron_plate;ok(Math.abs(got/(used/2)-1.16)<.01,'productivity 16% '+got/(used/2));setRecipe(a,'inserter');ok(modEff(a).prod===0&&a.mods.length===4,'no bonus for buildings');const s=saveData();loadData(s);ok(entAt(O+5,5).mods.length===4,'mods saved');const e=entAt(O+5,5),m=S.inv.prod_module;P('assembler2',5,5);ok(entAt(O+5,5).mods.length===2&&S.inv.prod_module===m+2,'downgrade returns modules')}
fresh();{const L=P('lab',5,5);addMod(L,'prod_module');for(const p of PACKS)put(L,p,100);for(const t in TECH)if(/^labs/.test(t))S.tech[t]=false;S.tech.silo=false;S.rq=['silo'];trun(63*26);ok(S.rp.silo===27||S.rp.silo===26,'five packs, lab productivity '+S.rp.silo+' used '+(100-L.inp.yellow))}
// шахта
fresh();{const e=P('silo',5,-5);ok(e.w===9&&e.rec==='rocket_part','silo');for(let k=0;k<100;k++){for(const i of['lds','proc_unit','rocket_fuel'])put(e,i,10)}ok(!blastOff(e),'not ready');trun(305);ok(e.parts===100&&e.stat==='ready','100 parts '+e.parts+' left '+e.inp.lds);const s=saveData();loadData(s);const q=entAt(O+5,-5);ok(q.parts===100,'saved');let win=0;events.win=()=>win++;ok(blastOff(q)&&!blastOff(q),'launch');trun(5);const mid=saveData();trun(6);ok(win===1&&S.wins===1&&q.parts===0&&!flight&&q.launch===undefined,'win');
loadData(mid);ok(entAt(O+5,-5).parts===100&&!flight,'reload in flight keeps rocket');const r=entAt(O+5,-5),n=S.inv.lds;removeEnt(r);ok(S.inv.lds===n+1000,'taking down returns parts')}
{const s=saveData(),o=JSON.parse(s);delete o.wins;loadData(JSON.stringify(o));trun(1);ok(!S.wins,'old save')}
ok(GOALS.length===46,'goals '+GOALS.length);
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
