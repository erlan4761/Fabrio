// Проверка симуляции: node tests/sim.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
newGame(42);S.cliffs=0;
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
function run(s){for(let i=0;i<s*30;i++)tick()}
for(let s=1;s<200;s++){newGame(s);let c={};for(let y=-40;y<40;y++)for(let x=-40;x<40;x++){const t=tile(x,y);if(t.water)c.w=(c.w||0)+1;if(t.ore)c[t.ore]=(c[t.ore]||0)+1}if(!(c.w>60&&c[1]>50&&c[2]>40&&c[3]>30&&c[4]>20))console.log('bad seed',s,JSON.stringify(c))}
newGame(42);S.cliffs=0;
// чистая площадка далеко от всего
function flat(){for(let r=100;;r+=17){let g=1;for(let y=0;y<30&&g;y++)for(let x=0;x<50;x++){const t=tile(r+x,r+y);if(t.water||t.ore){g=0;break}}if(g)return r}}
const o=flat();for(const i in ITEMS)S.inv[i]=1000;const inv0={...S.inv};
const P=(t,x,y,d=0)=>{const w=place(t,o+x,o+y,d);if(w)console.log('place',t,x,y,w);return entAt(o+x,o+y)};
// руда под буры вручную
function ore(x,y,w,h,t){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=tile(o+x+i,o+y+j);q.c.ore[q.n]=t;q.c.amt[q.n]=1000;q.c.tree[q.n]=0}}
ore(0,0,2,2,1);
const bd=P('burner_drill',0,0,1);put(bd,'coal',5);
for(let x=2;x<8;x++)P('belt',x,0,1);P('belt',8,0,2);P('belt',8,1,2);
const bi=P('burner_inserter',8,3,2);P('belt',8,2,2);const f=P('furnace',8,4);put(f,'coal',5);put(bi,'coal',1);
run(120);ok(S.made.iron_plate>10,'line plates '+S.made.iron_plate+' ore '+S.made.iron_ore);
ok(Math.abs(S.made.iron_ore-30)<=2,'drill rate');
// ток
const q=flat;
// насос: поищем берег
let pl=null;for(let y=-60;y<60&&!pl;y++)for(let x=-60;x<60&&!pl;x++)for(let d=0;d<4;d++)if(!cantPlace('pump',x,y,d)){pl=[x,y,d];break}
ok(pl,'shore');
// искусственная вода на площадке
{const t=tile(o+0,o+21);t.c.water[t.n]=1;const u=tile(o+0,o+20);}
P('pump',0,20,0);P('pipe',0,19);P('pipe',1,19);
const bo=P('boiler',2,18,0);ok(bo.type==='boiler','boiler');put(bo,'coal',5);
const en=P('engine',2,13,0);run(1);
ok(bo.wn.water,'water');ok(en.sn===bo.sn&&en.sn.pool>0,'steam '+en.sn.pool);
P('pole',6,15);P('pole',12,15);const as=P('assembler',13,16);setRecipe(as,'gear');put(as,'iron_plate',20);
P('pole',16,15);const ch=P('chest',17,17);P('inserter',16,17,1);
run(12);ok(S.auto.gear>=9,'gears '+S.auto.gear+' net '+JSON.stringify([as.net&&as.net.sat,as.net&&as.net.need,as.net&&as.net.cap]));ok(ch.inv.gear>5,'chest '+JSON.stringify(ch.inv)+' '+as.stat);
// перегрузка
ore(19,0,40,12,2);P('pole',12,9);P('pole',14,3);
let u=saveData();loadData(u);run(5);ok(S.ents.length>10,'reload');const as2=entAt(o+13,o+16);put(as2,'iron_plate',20);run(5);ok(as2.net.sat===1,'power after load '+as2.stat);
// крафт
S.inv={iron_plate:100,copper_plate:50,stone:20,wood:5};S.queue=[];
ok(!craft('assembler',1),'assembler locked');learn('automation');ok(craft('assembler',1),'craft asm');run(20);ok(S.inv.assembler===1&&S.inv.iron_plate===100-9-10-3&&S.inv.copper_plate===45,'inv '+JSON.stringify(S.inv));
ok(!craft('engine',9),'no craft');
// боковая загрузка и сохранение предметов
S.inv.belt=100;S.inv.chest=5;for(let x=0;x<6;x++)P('belt',x+20,25,1);for(let y=20;y<25;y++)P('belt',23,y,2);
rebuild();for(let k=0;k<4;k++){beltPut(entAt(o+23,o+20),0,k*.25,'coal');beltPut(entAt(o+23,o+20),1,k*.25,'coal');}
run(15);let n=0;for(const e of S.ents)if(e.type==='belt'&&e.y===o+25)n+=e.l[0].length*100+e.l[1].length;ok(n===800||n===8,'sideload lane '+n);
// плотность
{const e=entAt(o+25,o+25);ok(Math.max(...e.l.map(l=>l.length))===4,'dense')}
S.inv={};const before=contents(entAt(o+17,o+17));removeEnt(entAt(o+17,o+17));ok(S.inv.gear===before.gear&&S.inv.chest===1,'refund');
S.inv.belt=9999;let t0=Date.now();
{let c=0;for(let y=0;y<40;y++)for(let x=0;x<60;x++){const X=300+x,Y=300+y;if(!cantPlace('belt',X,Y,1)){place('belt',X,Y,1);const e=entAt(X,Y);for(let k=0;k<4;k++){beltPut(e,0,k*.25,'coal')}c++}}
t0=Date.now();run(10);console.log('belts',c,'ms per tick',(Date.now()-t0)/300);t0=Date.now();for(let k=0;k<20;k++)rebuild();console.log('ms per rebuild',(Date.now()-t0)/20)}
`;
const test2=`
// ---------- вторая ступень ----------
const clear=()=>{newGame(42);S.cliffs=0;S.wreck=false;for(const i in ITEMS)S.inv[i]=1000;};
clear();const o2=flat();const Q=(t,x,y,d=0)=>{const w=place(t,o2+x,o2+y,d);if(w)console.log('place',t,x,y,w);return entAt(o2+x,o2+y)};
const cnt=e=>segsOf(e).reduce((a,s)=>a+s.l[0].length+s.l[1].length,0),total=()=>S.ents.reduce((a,e)=>a+cnt(e),0);
const feed=(e,n)=>{for(let k=0;k<n;k++){for(let q=0;q<2;q++)beltPut(e,q,0,'coal');tick()}};
// подземный: 4 клетки между концами, выход определяется сам
for(let x=0;x<3;x++)Q('belt',x,0,1);const u1=Q('under',3,0,1),u2=Q('under',8,0,1);for(let x=9;x<12;x++)Q('belt',x,0,1);Q('chest',5,0);rebuild();
ok(u1.io==='in'&&u2.io==='out'&&u1.pair===u2&&u1.len===5,'under pair');
for(let k=0;k<4;k++){beltPut(entAt(o2,o2),0,k*.25,'coal');beltPut(entAt(o2,o2),1,k*.25,'gear')}run(12);
ok(entAt(o2+11,o2).l.every(l=>l.length===4)&&total()===8,'under passes, lanes kept '+entAt(o2+11,o2).l.map(l=>l[0].i));
{const n=S.inv.coal+S.inv.gear;feed(entAt(o2,o2),600);const t=total();removeEnt(u2);rebuild();const back=S.inv.coal+S.inv.gear-n;ok(total()+back===t,'break tunnel loses nothing '+t+' '+back)}
const far=Q('under',20,0,1),far2=Q('under',26,0,1);rebuild();ok(!far.pair&&far2.io==='in','too far');
// скорость ленты через туннель и разделитель, поровну
clear();for(let y=0;y<3;y++)Q('belt',5,10-y,0);Q('splitter',5,7,0);for(let y=0;y<12;y++){Q('belt',5,6-y,0);Q('belt',6,6-y,0)}
Q('chest',5,-6);Q('chest',6,-6);rebuild();
{let n=0;for(let k=0;k<150;k++){for(let q=0;q<2;q++)if(beltPut(entAt(o2+5,o2+10),q,0,'coal'))n++;tick()}const sum=x=>{let a=0;for(let y=0;y<12;y++)a+=cnt(entAt(o2+x,o2+6-y));return a};const a=sum(5),b=sum(6);ok(Math.abs(a-b)<=2&&n>=72,'split even '+a+' '+b+' in '+n)}
{const t0=total();run(20);ok(total()===t0,'splitter keeps items');const l=entAt(o2+5,o2-5),r=entAt(o2+6,o2-5);ok(cnt(l)===8,'fills when blocked')}
// один выход закрыт: всё идёт во второй
clear();Q('belt',5,10,0);Q('splitter',5,9,0);for(let y=0;y<4;y++)Q('belt',6,8-y,0);rebuild();feed(entAt(o2+5,o2+10),200);run(5);{let a=0;for(let y=0;y<4;y++)a+=cnt(entAt(o2+6,o2+8-y));ok(a===32,'one output '+a)}
for(let d=0;d<4;d++){clear();const s=Q('splitter',10,10,d);const [a,b]=rot('splitter',0,0,d);const B=Q('belt',10+a-DX[d],10+b-DY[d],d);for(let i=0;i<2;i++){const [p,q]=rot('splitter',i,0,d);Q('belt',10+p+DX[d],10+q+DY[d],d)}rebuild();feed(B,60);run(3);const n=[0,1].map(i=>{const [p,q]=rot('splitter',i,0,d);return cnt(entAt(o2+10+p+DX[d],o2+10+q+DY[d]))});ok(n[0]===8&&n[1]===8,'splitter dir '+d+' '+n)}
// быстрая лента вдвое быстрее, замена поверх сохраняет предметы
clear();for(let x=0;x<20;x++){Q('belt',x,0,1);Q('fast_belt',x,2,1)}rebuild();beltPut(entAt(o2,o2),0,0,'coal');beltPut(entAt(o2,o2+2),0,0,'coal');run(4);
{const pos=y=>{for(let x=0;x<20;x++){const e=entAt(o2+x,o2+y);if(e.l[0].length)return x+e.l[0][0].p}};ok(Math.abs(pos(2)/pos(0)-2)<.05,'fast x2 '+pos(0)+' '+pos(2));}
{const t=total();for(let x=0;x<20;x++)Q('fast_belt',x,0,1);rebuild();ok(total()===t&&S.inv.belt===1000,'upgrade keeps items')}
// длинный манипулятор и сундуки
clear();const eng=(x,y)=>{const t=tile(o2+x,o2+y+2);t.c.water[t.n]=1;Q('pump',x,y+1,0);Q('pipe',x,y);put(Q('boiler',x+1,y-1),'coal',50);Q('engine',x+1,y-6)};eng(0,20);
Q('pole',4,17);Q('pole',8,17);const c1=Q('chest',7,14),c2=Q('steel_chest',11,14);c1.inv.gear=50;Q('long_inserter',9,14,1);Q('pole',9,16);run(20);ok(c2.inv.gear>=15,'long inserter '+c2.inv.gear);
// лаборатория, передача колб, исследование
const L1=Q('lab',11,17),ins=Q('inserter',14,18,1),L2=Q('lab',15,17);Q('pole',14,16);put(L1,'red',30);S.tech={};S.rq=[];study('automation');run(45);
ok(L2.inp.red>0||L2.cur,'lab chain');run(25);ok(S.tech.automation&&!S.rq.length,'automation '+JSON.stringify(S.rp));
ok(!canStudy('logistics2')&&!planCraft('splitter',1),'locked');study('green');study('logistics');study('logistics2');ok(S.rq.length===3,'queue');study('green');ok(S.rq.join()==='logistics','queue drops dependants '+S.rq);
// сталь
const F=Q('furnace',20,20);ok(room(F,'iron_plate',true)===0,'steel locked');learn('steel');ok(room(F,'iron_plate',true)>0,'steel open');put(F,'iron_plate',10);put(F,'coal',5);run(33);ok(F.out&&F.out.i==='steel'&&F.out.n===2,'steel '+JSON.stringify(F.out));
Q('steel_furnace',20,20);{const e=entAt(o2+20,o2+20);ok(e.type==='steel_furnace'&&e.out.n===2&&!S.ents.includes(F),'furnace upgrade')}
// автомат 2 поверх
const A=Q('assembler',24,17);setRecipe(A,'red');Q('assembler2',24,17);ok(entAt(o2+24,o2+17).rec==='red','assembler upgrade');
// подземная труба несёт пар и воду
clear();{const t=tile(o2,o2+22);t.c.water[t.n]=1;Q('pump',0,21,0);const a=Q('pipe_under',0,20,2),b=Q('pipe_under',0,11,2);const p=Q('pipe',0,10);rebuild();ok(a.pair===b&&b.d===0&&p.nodes.p.net.water,'pipe under')}
// большой столб
clear();Q('big_pole',0,0);Q('big_pole',30,0);Q('pole',34,0);rebuild();ok(S.wires.length===2,'wires '+S.wires.length);
// сохранение
clear();Q('under',0,0,1);Q('under',3,0,1);const sp=Q('splitter',5,0,1);rebuild();beltPut(entAt(o2,o2),0,.2,'coal');beltPut(sp.sub[1],1,.3,'gear');S.rq=['green'];S.rp={green:3};
{const s=saveData();loadData(s);rebuild();const z=saveData();ok(total()===2&&!!entAt(o2,o2).pair&&S.rp.green===3&&z.length===s.length,'save new things '+[total(),!!entAt(o2,o2).pair,S.rp.green,z.length,s.length]);if(z.length!==s.length){let k=0;while(z[k]===s[k])k++;console.log(s.slice(k-60,k+80),'|||',z.slice(k-60,k+80))};
const old=JSON.parse(s);for(const k of ['tech','rq','rp'])delete old[k];old.goal=11;old.made={assembler:1};loadData(JSON.stringify(old));ok(S.tech.automation&&S.goal===9,'old save');}
// все рецепты достижимы, у всех есть название и рисуемый вид
for(const i in RECIPES)for(const q in RECIPES[i].in)if(!ITEMS[q])ok(0,'recipe '+i+' '+q);for(const b in BUILD)if(!ITEMS[b]||!RECIPES[b]&&b!=='brick'&&!ITEMS[b].dev)ok(0,'no recipe '+b);
{clear();for(const t in TECH)S.tech[t]=true;S.inv={fish:9,iron_plate:99999,copper_plate:99999,stone:999,coal:999,wood:999,steel:999,brick:999,plastic:99,sulfur:99,engine_unit:99,lds:999,proc_unit:999,electric_engine:999,battery:9999,concrete:9999,refined:99,steel:9999,adv_circuit:9999,accumulator:999,solar:999,rocket_fuel:999,u235:999,u238:999,explosives:999};for(const i in RECIPES)if(!RECIPES[i].by&&!planCraft(i,1))ok(0,'cannot craft '+i)}
// разделитель: фильтр, главный выход и вход, ограничение сундука
{let X,Y;for(let r=200;;r+=13){let g=1;for(let y=-2;y<4&&g;y++)for(let x=-2;x<12;x++)if(tile(r+x,y).water){g=0;break}if(g){X=r;Y=0;break}}
const mk=()=>{clear();const L=(x,y)=>place('belt',X+x,Y+y,1);for(let i=0;i<4;i++){L(i,0);L(i,1)}place('splitter',X+4,Y,1);for(let i=5;i<9;i++){L(i,0);L(i,1)}place('chest',X+9,Y,0);place('chest',X+9,Y+1,0);S.inv.burner_inserter=9;rebuild();return entAt(X+4,Y)};
const feed=(l)=>{for(const [x,y,i] of l)beltPut(entAt(X+x,Y+y),0,.1,i,-1)},cnt=(y,i)=>{let n=0;for(let x=5;x<9;x++)for(const s of entAt(X+x,Y+y).l)for(const o of s)if(!i||o.i===i)n++;return n};
let e=mk();e.flt='gear';for(let t=0;t<30*12;t++){if(t%20===0)feed([[0,0,'gear'],[0,1,'coal']]);tick()}ok(cnt(0,'gear')>3&&!cnt(0,'coal')&&!cnt(1,'gear')&&cnt(1,'coal')>3,'фильтр: '+[cnt(0,'gear'),cnt(0,'coal'),cnt(1,'gear'),cnt(1,'coal')]);
e=mk();e.po=1;for(let t=0;t<30*5;t++){if(t%20===0)feed([[0,0,'gear']]);tick()}ok(cnt(1)>3&&!cnt(0),'главный выход: '+[cnt(0),cnt(1)]);for(let t=0;t<30*60;t++){if(t%20===0)feed([[0,0,'gear']]);tick()}ok(cnt(0)>3,'полный выход: лишнее уходит на второй '+cnt(0));
const c=entAt(X+9,Y);c.lim=2;ok(room(c,'gear')===2*ITEMS.gear.stack&&room(c,'gear',true)===16*ITEMS.gear.stack,'сундук ограничен для машин');const q=saveData();loadData(q);ok(entAt(X+9,Y).lim===2&&entAt(X+4,Y).po===1,'настройки в сохранении')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test+test2);
