// Проверка светофоров, цистерн, насоса для труб, бочек и нефти из угля: node tests/fluidtrain.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=2){let g=1;for(let y=-24;y<26&&g;y++)for(let x=-6;x<60;x++){const t=tile(r+x,y);if(t.water||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)if(!/^brakes/.test(t))S.tech[t]=true};
const lay=(x,y,path)=>{let w=layRail(O+x,y,true);if(w)ok(0,'rail '+w);for(const [d,n] of path)for(let i=0;i<n;i++){const a=railAt(O+x,y);x+=DX[d]*2;y+=DY[d]*2;w=layRail(O+x,y);if(w)ok(0,'rail '+x+','+y+' '+w);linkRails(a,d)}};
const P=(t,x,y,d=0)=>{const w=doPlace(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const run=s=>{for(let i=0;i<s*30;i++)tick()};
const near=(a,b)=>Math.abs(a-b)<1;const power=(x,y)=>{const a=P('accumulator',x,y);a.charge=a.e=5000;return a};
// кольцо: со светофорами два поезда едут одновременно
const ring=sig=>{fresh();lay(0,0,[[1,14],[2,7],[3,14],[0,6]]);linkRails(railAt(O,2),0);P('station',8,2);P('station',20,12);
if(sig){for(const x of [4,12,20])P('signal',x,2,1);for(const x of [23,15,7])P('signal',x,13,3);P('signal',27,6,2);P('signal',2,7,0)}
run(.1);addCar('loco',O+8,0,1);addCar('loco',O+18,14,3);for(const t of S.trains){put(t.cars[0],'coal',50)}const [a,b]=S.trains;for(const t of [a,b]){t.plan=[{no:1,w:'idle'},{no:2,w:'idle'}];t.auto=true}b.at=1;
let hit=0,both=0,n=0,la,lb;for(let i=0;i<30*240;i++){tick();const p=carPos(a,0),q=carPos(b,0);if(Math.hypot(p.x-q.x,p.y-q.y)<2.9)hit++;if(a.v>1&&b.v>1)both++;if(a.here!==la){la=a.here;if(la)n++}if(b.here!==lb){lb=b.here;if(lb)n++}}return {hit,both,n}};
{const u=ring(false),v=ring(true);ok(S.ents.filter(e=>e.type==='signal').every(e=>e.r),'светофоры нашли пути');ok(!u.hit&&!v.hit,'столкновений нет');ok(v.both>u.both+100,'вместе в пути: без светофоров '+u.both+', с ними '+v.both+' тиков');ok(v.n>=u.n,'остановок: '+u.n+' и '+v.n);ok(S.ents.some(e=>e.type==='signal'&&e.lit===2)&&S.ents.some(e=>e.type==='signal'&&e.lit===1),'горят и красные, и зелёные');
const s=saveData();loadData(s);run(30);ok(S.trains.length===2,'сохранение со светофорами')}
ok(doPlace('signal',O+40,20,0)!==null,'светофор без рельсов не ставится');
// против светофора ехать нельзя
fresh();{lay(0,0,[[1,20]]);P('station',0,-2);P('station',40,2);P('signal',20,2,1);run(.1);addCar('loco',O+30,0,3);const t=S.trains[0];put(t.cars[0],'coal',20);ok(sendTo(t,1)!==null,'навстречу светофору дороги нет');P('signal',20,-1,3);run(.1);ok(sendTo(t,1)===null,'второй светофор напротив открывает обе стороны');run(20);ok(t.here===1,'доехал')}
// обычный светофор держит у себя, проходной держит раньше
for(const type of ['signal','chain_signal']){fresh();lay(0,0,[[1,25]]);P('station',4,2);P('station',50,2);P(type,16,2,1);P('signal',26,2,1);run(.1);addCar('loco',O+40,0);addCar('loco',O+6,0,1);const [a,b]=S.trains;put(b.cars[0],'coal',20);sendTo(b,2);run(20);const x=carPos(b,0).x-O;ok(type==='signal'?x>22&&x<28:x>10&&x<18,type+': поезд ждёт на '+x.toFixed(1)+', '+b.say);dropCar(a);run(20);ok(type==='signal'||b.here===2,'путь освободился, место '+(carPos(b,0).x-O).toFixed(1)+' '+b.say)}
// цистерна: налить, перевезти, слить
fresh();{lay(0,0,[[1,20]]);P('station',0,2);P('station',40,2);addCar('loco',O+10,0,1);ok(addCar('tanker',O+6,0)===null,'цистерна прицеплена');const t=S.trains[0],c=t.cars.find(q=>q.type==='tanker');put(t.cars[0],'coal',50);run(.1);
const pos=carPos(t,1);let px=Math.floor(pos.x)-O;const m=P('mover',px,-2,2),k=P('tank',px-2,-5);power(px+3,-3);P('pole',px+2,-2);run(.2);const n=k.nodes[Object.keys(k.nodes)[0]].net;ok(!!m.nodes&&!!moverEnd(m,1)&&!!moverEnd(m,1).car,'насос прицепился к цистерне');
addFluid(moverEnd(m,0)?moverEnd(m,0).net:n,'crude',20000);run(10);ok(c.liq==='crude'&&c.vol>9000,'налито '+Math.round(c.vol)+' за 10 секунд, '+m.stat);run(20);const all0=()=>{const e=moverEnd(m,0);return c.vol+(e?e.vol:0)};ok(Math.abs(all0()-20000)<1,'нефть не теряется: '+all0().toFixed(1));
const v=c.vol;sendTo(t,2);run(25);ok(t.here===2,'доехал');ok(Math.abs(c.vol-v)<.01&&!moverEnd(m,1)?.car,'в пути не вылилось');const s=saveData();loadData(s);const c2=S.trains[0].cars.find(q=>q.type==='tanker');ok(c2.liq==='crude'&&Math.abs(c2.vol-v)<1,'цистерна в сохранении');
const p2=carPos(S.trains[0],1),x2=Math.floor(p2.x)-O;const m2=P('mover',x2,-2,0),k2=P('tank',x2-2,-5);power(x2+3,-3);P('pole',x2+2,-2);run(30);const b=moverEnd(m2,1);ok(b&&b.liq==='crude'&&Math.abs(b.vol+c2.vol-v)<1&&c2.vol<1,'слито '+Math.round(b?b.vol:0)+' '+m2.stat);
ok(graspAt(Math.floor(p2.x),Math.floor(p2.y))===null,'манипулятор в цистерну не лезет')}
// бочки
fresh();{const a=P('assembler2',0,0,0);power(4,0);P('pole',3,0);ok(setRecipe(a,'b_crude')!==false,'рецепт налива');put(a,'barrel',5);P('pipe',1,-1);run(.2);const n=portNets(a,'i').find(Boolean);ok(!!n,'труба подключена');addFluid(n,'crude',90);run(3);const w=contents(a);ok((w.b_crude||0)===1,'бочек налито '+(w.b_crude||0)+' (на вторую нефти не хватает)');
const b=P('assembler2',10,0,0);power(14,0);P('pole',13,0);setRecipe(b,'u_crude');put(b,'b_crude',2);const k=P('tank',10,3);run(4);const o=portNets(b,'o').find(Boolean);ok(o&&o.liq==='crude'&&Math.abs(o.vol-100)<1&&contents(b).barrel===2,'слито из бочек '+(o&&o.vol)+', пустые бочки вернулись');ok(!canMake('assembler','b_crude'),'в первом автомате бочки не наливают')}
// нефть из угля: пар от бойлера, тяжёлая нефть на затравку
fresh();{const r=P('refinery',0,3);ok(setRecipe(r,'coal_oil')!==false,'рецепт нефти из угля');power(8,3);P('pole',6,3);rebuild();put(r,'coal',30);P('boiler',2,8,0);r.fl={i0:['heavy',30]};steamNets=null;dirty=true;rebuild();run(6);const q=f=>steamNets.filter(n=>n.liq===f).reduce((a,n)=>a+n.vol,0);ok(q('light')===0,'без пара стоит: '+r.stat);
const ins=['i0','i1'].map(i=>r.nodes[i].net);const free=ins.find(n=>!n.liq);ok(free.members.length>0&&free.cap>=1500,'второй вход копит пар: '+free.cap);free.pool=1500;run(7);ok(near(q('light'),20)&&near(q('gas'),10)&&near(q('heavy'),95),'получено '+[q('heavy'),q('light'),q('gas')]);ok(free.pool<1,'пар потрачен: '+free.pool)}
// старое сохранение и торможение
fresh();{const x=brake();for(let i=1;i<8;i++)S.tech['brakes'+i]=true;ok(brake()>x*1.9,'тормоза лучше: '+x+' и '+brake().toFixed(1));lay(0,0,[[1,10]]);P('station',0,2);addCar('loco',O+10,0);const o=JSON.parse(saveData());for(const t of o.trains)delete t.res;loadData(JSON.stringify(o));run(2);ok(S.trains.length===1,'старый поезд открывается')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
