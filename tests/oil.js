// Проверка нефти и жидкостей: node tests/oil.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
const run=s=>{for(let i=0;i<s*30;i++)tick()};
const near=(a,b,e=.02)=>Math.abs(a-b)<=Math.abs(b)*e+.01;
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-5;x<45;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=900;for(const t in TECH)S.tech[t]=!/^mining/.test(t)};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const pw=()=>{for(const e of S.ents)if(BUILD[e.type].electric)e.net={sat:1}};       // ток без станции
const trun=s=>{for(let i=0;i<s*30;i++){if(dirty)rebuild();pw();tick()}};
// поля: первое рядом, повторяется, стоит на суше, без руды
let bad=0,few=0,far=0;for(let s=1;s<120;s++){newGame(s);const f=firstField();if(f.length<3)few++;for(const w of f){const h=Math.hypot(w.x,w.y);if(h>112||h<50){far++};for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const t=tile(w.x+p,w.y+q);if(t.water||t.ore||t.tree)bad++}if(wellAt(w.x,w.y)?.x!==w.x)bad++}}ok(!bad&&!few&&!far,'first field in 119 seeds '+[bad,few,far]);
newGame(5);{let n=0;for(let a=-9;a<9;a++)for(let b=-9;b<9;b++)n+=oilField(a,b).length>0;ok(n>60&&n<220,'far fields '+n+' of 324');
let clash=0;for(let a=-6;a<6;a++)for(let b=-6;b<6;b++)settle(a,b);for(const n of S.nests)for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(wellAt(n.x+i,n.y+j))clash++;ok(!clash,'nests keep off wells')}
// вышка: место, выход 10 в секунду на 100%, истощение
fresh();{const w=firstField()[0];ok(cantPlace('pumpjack',w.x,w.y,0)==='Вышку ставят на нефтяную скважину'&&!cantPlace('pumpjack',w.x-1,w.y-1,0),'well only');place('pumpjack',w.x-1,w.y-1,0);const e=entAt(w.x,w.y);place('tank',w.x-1,w.y-4,0);const t=entAt(w.x-1,w.y-4);trun(20);ok(near(t.nodes.p.net.vol,w.y0/10*20,.06),'pumpjack '+t.nodes.p.net.vol.toFixed(0)+' of '+w.y0/10*20+' '+e.stat);S.wells.set(K(w.x,w.y),1e7);ok(wellYield(w)===Math.max(20,w.y0*.2),'floor');ok(S.made.crude>0&&(trun(1),1),'made')}
// цепочка: цистерна с нефтью, завод, химзавод с углём; числа рецептов
const chain=()=>{fresh();const t=P('tank',2,9);const r=P('refinery',0,3);/* вход i1 в (3,7) */P('pipe',3,8);steamNets=null;t.fl={p:['crude',5000]};S.ents.splice(S.ents.indexOf(t),1);detach(t);t.x=O+3;t.y=9;attach(t);S.ents.push(t);rebuild();return{t,r}};
{const{t,r}=chain();ok(r.rec==='basic_oil'&&t.nodes.p.net===r.nodes.i1.net,'linked');const c=P('chem',4,0,0);/* вход i0 (4,0) сверху; газ выходит из (4,3) вверх */
removeEnt(c);P('pipe',4,2);const c2=P('chem',2,-1,2);rebuild();ok(c2.nodes.i0.net===r.nodes.o2.net||c2.nodes.i1.net===r.nodes.o2.net,'refinery to chem');setRecipe(c2,'plastic');put(c2,'coal',10);trun(26);
ok(near(S.made.gas,225,.01)&&near(t.nodes.p.net.vol+0,5000-600+0,.05),'basic oil 5 runs gas '+S.made.gas+' crude '+t.nodes.p.net.vol.toFixed(0));ok(S.made.plastic===10&&c2.out.i==='plastic','plastic '+S.made.plastic+' '+c2.stat);
// переполнение: газ встаёт, нефть не тратится
trun(60);const v=t.nodes.p.net.vol,g=r.nodes.o2.net.vol;trun(20);ok(r.stat==='full'&&t.nodes.p.net.vol===v&&g<=r.nodes.o2.net.lcap,'refinery stops when full '+g+'/'+r.nodes.o2.net.lcap);
// сохранение с жидкостями
const sum=()=>{const q={};for(const s of steamNets)if(s.liq&&!s.water)q[s.liq]=Math.round((q[s.liq]||0)+s.vol);return JSON.stringify(q)};const a=sum(),s=saveData();loadData(s);rebuild();ok(sum()===a,'save fluids '+a+' '+sum());ok(Math.abs(saveData().length-s.length)<60,'save size');
// смешение не портит содержимое, после разбора всё как было
const T=entAt(O+3,9),R=entAt(O,3);P('pipe',4,8);const g0=steamNets.length;rebuild();trun(1);
const G=R.nodes.o2.net.vol;for(let y=2;y<9;y++)P('pipe',5,y);rebuild();const m=T.nodes.p.net;ok(m.mix&&m.mix.length===2,'mix found '+m.mix);trun(2);const vv=T.fl.p[1];for(let y=2;y<9;y++)removeEnt(entAt(O+5,y));rebuild();ok(T.nodes.p.net.liq==='crude'&&T.fl.p[1]===vv&&R.nodes.o2.net.vol>100&&R.nodes.o2.net.liq==='gas','unmix '+R.nodes.o2.net.vol+' '+G);
flushNet(T.nodes.p.net);rebuild();ok(T.nodes.p.net.vol===0&&!T.fl&&R.nodes.o2.net.vol>0,'flush only this line')}
// полная переработка, крекинг и вода от насоса
fresh();{const r=P('refinery',0,3);setRecipe(r,'adv_oil');rebuild();const wat=(x,y,d)=>{};P('pipe',1,8);{const t=tile(O+1,10);t.c.water[t.n]=1}P('pump',1,9,0);steamNets=null;r.fl={i1:['crude',200]};dirty=true;rebuild();ok(r.nodes.i0.net.water,'pump feeds refinery');trun(6);const q=k=>r.nodes[OUTPORT[k]].net.vol;ok(near(q('heavy'),25)&&near(q('light'),45)&&near(q('gas'),55),'advanced '+[q('heavy'),q('light'),q('gas')]);
const c=P('chem',10,5,0);setRecipe(c,'crack_light');rebuild();c.fl={i0:['light',60]};{const t=tile(O+12,3);t.c.water[t.n]=0;}steamNets=null;dirty=true;rebuild();trun(3);ok(c.stat==='fluid'&&lacks(c)[0]==='water','needs water');}
fresh();{const c=P('chem',10,5,0);setRecipe(c,'crack_light');P('pipe',12,4);{const t=tile(O+12,2);t.c.water[t.n]=1}P('pump',12,2,2);rebuild();c.fl={i0:['light',60]};steamNets=null;dirty=true;rebuild();ok(c.nodes.i1.net.water,'water on i1');trun(5);ok(c.nodes.o0.net.vol===40&&c.nodes.i0.net.vol===0,'cracking '+c.nodes.o0.net.vol)}
// моторы и колбы только в автомате; электропечь; синие колбы
fresh();{S.inv.engine_unit=0;ok(!planCraft('engine_unit',1)&&!planCraft('blue',1),'no hand engines');const a=P('assembler2',0,0);setRecipe(a,'blue');put(a,'engine_unit',2);put(a,'adv_circuit',3);put(a,'sulfur',1);trun(33);ok(a.out?.i==='blue'&&a.out.n===2,'blue');const f=P('electric_furnace',6,0);put(f,'iron_ore',10);trun(17);ok(f.out.n===10,'electric furnace '+f.out.n);const L=P('lab',12,0);for(const p of PACKS)put(L,p,5);for(const t in TECH)if(/^labs/.test(t))S.tech[t]=false;S.tech.smelting2=false;S.rq=['smelting2'];trun(31);ok(S.rp.smelting2===1,'blue research');ok(contents(f).iron_plate===10,'contents')}
{fresh();S.tech={};S.rq=[];for(const t of['steel','green','automation2','engines','fluids','oil'])S.tech[t]=true;ok(!unlocked('refinery'),'refinery locked');made('crude',5);run(1);ok(S.tech.refining&&unlocked('plastic')===false,'refining by pumping')}
for(const t in TECH)for(const i of TECH[t].open)if(!RECIPES[i]&&i!=='steel')ok(0,'open '+i);for(const i in RECIPES)if(!nameOf(i))ok(0,'name '+i);
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
