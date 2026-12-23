// Проверка буров, предметов на земле и обломков: node tests/drill.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=2){let g=1;for(let y=-6;y<12&&g;y++)for(let x=-6;x<24;x++){const t=tile(r+x,y);if(t.water||t.ore){g=0;break}}if(g){O=r;break}}for(let y=-6;y<12;y++)for(let x=-6;x<24;x++)chop(O+x,y);for(const i in ITEMS)S.inv[i]=1000;S.me.x=O+20;S.me.y=8};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+w);return entAt(O+x,y)};
const ore=(x,y,w,h,t)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=tile(O+x+i,y+j);q.c.ore[q.n]=t;q.c.amt[q.n]=1000}};
const run=s=>{for(let i=0;i<s*30;i++)tick()},COAL=+Object.keys(ORES).find(k=>ORES[k]==='coal'),IRON=+Object.keys(ORES).find(k=>ORES[k]==='iron_ore');
// два бура на угле напротив друг друга
fresh();ore(0,0,4,2,COAL);{const a=P('burner_drill',0,0,1);let b=null;for(const d of [3]){b=P('burner_drill',2,0,d)}
const hit=(p,q)=>{const [x,y]=drillOut(p);return entAt(x,y)===q};ok(hit(a,b)&&hit(b,a),'смотрят друг в друга');put(a,'coal',1);run(60);ok(b.fuel&&b.fuel.n>1&&a.fuel,'одного угля хватает, чтобы завести оба');run(600);ok(a.fuel.n===50&&b.fuel.n===50,'накопили по 50: '+a.fuel.n+' и '+b.fuel.n);ok(a.stat==='full'&&(!a.out||a.out.n===1)&&(!b.out||b.out.n===1),'полные буры стоят');a.fuel.n=20;run(200);ok(a.fuel.n>=49,'забрали топливо, снова наполнился: '+a.fuel.n)}
// бур на землю
fresh();ore(0,0,2,2,IRON);{const a=P('burner_drill',0,0,1);put(a,'coal',50);run(60);const [x,y]=drillOut(a);ok(S.ground.size===1&&S.ground.get(K(x,y))==='iron_ore'&&a.out.n===1&&a.stat==='full','одна руда на земле, бур ждёт');const o=saveData();loadData(o);ore(0,0,2,2,IRON);ok(S.ground.get(K(x,y))==='iron_ore','лежит после загрузки');const n=S.inv.iron_ore;ok(pickUp(x,y)==='iron_ore'&&S.inv.iron_ore===n+1,'подобрали');run(2);ok(S.ground.size===1,'положил следующую');
S.me.x=x+1.4;S.me.y=y+.5;walk(.1,-1,0);ok(!S.ground.size,'подобрал на ходу');S.me.x=O+20;run(10);const m=S.inv.iron_ore;P('chest',x-O,y);ok(S.inv.iron_ore===m+1&&!S.ground.size,'постройка поверх возвращает руду игроку');run(40);ok(entAt(x,y).inv.iron_ore>=9,'в сундук')}
// с земли берёт манипулятор; печь от бура до полной стопки
fresh();ore(0,0,2,2,COAL);{const a=P('burner_drill',0,0,1);put(a,'coal',50);const [x,y]=drillOut(a),c=x-O;P('burner_inserter',c+1,y,1);P('chest',c+2,y);run(60);ok(entAt(O+c+2,y).inv.coal>=8,'манипулятор берёт с земли: '+entAt(O+c+2,y).inv.coal)}
fresh();ore(0,0,2,2,IRON);{const a=P('burner_drill',0,0,1);put(a,'coal',50);const [x,y]=drillOut(a),f=P('furnace',x-O,y);run(400);ok(f.in.n===50,'руды в печи без угля: '+f.in.n)}
// обломки
newGame(5);{const n=S.inv.iron_plate;ok(cantPlace('furnace',0,-3,0)!==null,'на обломках не построить');breakWreck();ok(S.inv.iron_plate===n+SCRAP.iron_plate&&!inWreck(0,-3),'разобраны');const o=saveData();breakWreck();ok(S.inv.iron_plate===n+SCRAP.iron_plate,'второй раз не дают');loadData(o);ok(!S.wreck,'после загрузки обломков нет');S.me.x=60;ok(!stuck(freeSpot(.5,.5).x,freeSpot(.5,.5).y),'возродиться есть где')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
