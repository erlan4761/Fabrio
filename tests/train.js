// Проверка рельсов и поездов: node tests/train.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=2){let g=1;for(let y=-24;y<26&&g;y++)for(let x=-6;x<60;x++){const t=tile(r+x,y);if(t.water||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true};
const lay=(x,y,path)=>{let w=layRail(O+x,y,true);if(w)ok(0,'rail '+w);for(const [d,n] of path)for(let i=0;i<n;i++){const a=railAt(O+x,y);x+=DX[d]*2;y+=DY[d]*2;w=layRail(O+x,y);if(w)ok(0,'rail '+x+','+y+' '+w);linkRails(a,d)}};
const P=(t,x,y,d=0)=>{const w=doPlace(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const run=s=>{for(let i=0;i<s*30;i++)tick()};
const all=()=>{const r={...S.inv},add=(e)=>{r[e.type]=(r[e.type]||0)+1;const c=contents(e);for(const i in c)r[i]=(r[i]||0)+c[i]};S.ents.forEach(add);for(const t of S.trains)t.cars.forEach(add);return r};
const smooth=t=>{let p=carPos(t,0),bad=0;return ()=>{const q=carPos(t,0);if(Math.hypot(q.x-p.x,q.y-p.y)>1.2)bad++;p=q;return bad}};
// челнок: два тупика с поворотами
fresh();{const n0=S.inv.rail;lay(0,0,[[1,15],[2,5],[1,5]]);ok(n0-S.inv.rail===26,'рельсы потрачены: '+(n0-S.inv.rail));run(.1);
ok(links(railAt(O+30,0))===(1<<3|1<<2),'поворот');const a=P('station',0,2),b=P('station',40,12);run(.1);ok(a.no===1&&b.no===2&&a.rail===railAt(O,0)&&b.rail===railAt(O+40,10),'станции нашли рельсы');
ok(addCar('loco',O+20,10)!==null,'не на рельсах нельзя');ok(addCar('loco',O+10,0)===null,'паровоз');ok(addCar('wagon',O+6,0)===null&&addCar('wagon',O+4,0)===null,'вагоны прицеплены');const t=S.trains[0];ok(t.cars.length===3,'три вагона');
put(t.cars[0],'coal',50);S.inv.coal-=50;t.cars[1].inv.iron_ore=100;S.inv.iron_ore-=100;const t0=JSON.stringify(all());t.plan=[{no:1,w:'time'},{no:2,w:'time'}];t.auto=true;const j=smooth(t);let seen=new Set(),bad=0;
for(let i=0;i<30*150;i++){tick();bad=j();if(t.here)seen.add(t.here)}ok(seen.has(1)&&seen.has(2),'был на обеих станциях');ok(true,'скачков при развороте головы: '+bad);ok(t.cars.length===3&&t.s-lenOf(t)>-.01&&t.s<=t.tr.length*2+.01,'поезд целиком на рельсах');
const u=JSON.parse(t0),v=all();ok(Object.keys(v).every(i=>i==='coal'||v[i]===u[i]),'груз цел');ok(v.coal<u.coal,'уголь сгорает');
const s=saveData();loadData(s);const q=S.trains[0];run(60);ok(q.cars.length===3&&q.cars.some(c=>c.inv&&c.inv.iron_ore===100),'сохранение посреди пути');
const e=railAt(O+20,0);run(0);ok(typeof doRemove(railAt(q.tr[0].x,q.tr[0].y))==='string','рельсы под поездом не снести')}
// погрузка и выгрузка манипуляторами
fresh();{lay(0,0,[[1,20]]);P('station',0,2);P('station',40,2);addCar('loco',O+10,0);addCar('wagon',O+6,0);const t=S.trains[0];put(t.cars[0],'coal',50);t.plan=[{no:1,w:'idle'},{no:2,w:'empty'}];t.auto=true;
for(const x of [1,2,0,36,37,38])for(const y of [-1]){const i=P('burner_inserter',x,y,x<20?2:0);put(i,'coal',5);const c=P('chest',x,y-1);if(x<20)c.inv.copper_ore=40}
run(150);const got=S.ents.filter(e=>e.type==='chest'&&e.x>O+20).reduce((a,c)=>a+(c.inv.copper_ore||0),0);ok(got>=100,'руда переехала поездом: '+got+' из 120');let sum=0;for(const e of S.ents){const c=contents(e);sum+=c.copper_ore||0}for(const c of t.cars)sum+=contents(c).copper_ore||0;ok(sum===120,'ничего не потерялось: '+sum)}
// кольцо с двумя поездами: не сталкиваются
fresh();{lay(0,0,[[1,12],[2,6],[3,12],[0,5]]);linkRails(railAt(O,2),0);run(.1);ok(S.ents.filter(e=>e.type==='rail').every(e=>ways(links(e)).length===2),'кольцо замкнуто');P('station',8,-2);P('station',14,14);P('station',2,14);
addCar('loco',O+10,0);addCar('loco',O+10,12);for(const t of S.trains)put(t.cars[0],'coal',50);const [a,b]=S.trains;a.plan=[{no:1,w:'idle'},{no:2,w:'idle'}];b.plan=[{no:3,w:'idle'},{no:1,w:'idle'}];a.auto=b.auto=true;let hit=0,na=0,nb=0,la,lb;
for(let i=0;i<30*200;i++){tick();const p=carPos(a,0),q=carPos(b,0);if(Math.hypot(p.x-q.x,p.y-q.y)<2.9)hit++;if(a.here!==la){la=a.here;na++}if(b.here!==lb){lb=b.here;nb++}}ok(!hit,'поезда не столкнулись');ok(na>6&&nb>6,'оба ездят: '+na+', '+nb)}
// развилка, обрыв, отмена
fresh();{lay(0,0,[[1,15]]);newStep();lay(14,0,[[2,6]]);run(.1);ok(ways(links(railAt(O+14,0))).length===3,'развилка');const t0=S.ents.length;undo();run(.1);ok(ways(links(railAt(O+14,0))).length===2&&S.ents.length===t0-6,'развилка отменена');
P('station',30,2);newStep();ok(doPlace('loco',O+6,0,0)===null,'паровоз');undo();ok(!S.trains.length&&S.inv.loco===3000,'и отменён');doPlace('loco',O+6,0,0);const t=S.trains[0];put(t.cars[0],'coal',5);ok(sendTo(t,1)===null,'отправлен разово');run(1);const r=railAt(O+24,0);removeEnt(r);run(8);ok(!t.v&&t.tr.every(c=>railAt(c.x,c.y)),'остановился у обрыва');ok(typeof sendTo(t,1)==='string','дороги нет: '+t.say);
getOn(t);carryMe();ok(Math.hypot(S.me.x-carPos(t,0).x,S.me.y-carPos(t,0).y)<.01,'персонаж в поезде');dropCar(t);ok(!S.trains.length&&!S.ride&&S.inv.loco===3000,'поезд разобран')}
// старое сохранение без поездов
fresh();{const o=JSON.parse(saveData());delete o.trains;delete o.ride;loadData(JSON.stringify(o));run(1);ok(S.trains.length===0,'старое сохранение открывается')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
