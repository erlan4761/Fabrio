// Проверка суток, солнечных панелей, аккумуляторов и ламп: node tests/solar.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-5;x<45;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const clock=s=>{S.t=Math.round(s*TPS)},run=n=>{for(let i=0;i<n;i++)tick()},near=(a,b,e)=>Math.abs(a-b)<=e;
let sum=0;for(let i=0;i<4200;i++)sum+=sunlight(i/10);ok(near(sum/4200*60,42,.05),'панель в среднем даёт 42 кВт: '+(sum/4200*60).toFixed(2));
ok(sunlight(0)===1&&sunlight(300)===0&&sunlight(252)===.5&&sunlight(378)===.5,'сутки');
// панель кормит, аккумулятор заряжается с ограничением
fresh();{const p=P('pole',3,0);P('solar',0,0);P('solar',4,0);const a=P('accumulator',3,-2);run(30);ok(near(a.charge,120,8),'за секунду две панели зарядили 120 кДж: '+a.charge.toFixed(0));
for(const [x,y] of [[3,1],[3,2],[1,-1],[2,-1]])P('lamp',x,y);clock(300);a.charge=100;run(30);ok(S.ents.filter(e=>e.type==='lamp').every(e=>e.on)&&near(a.charge,80,2),'ночью лампы светят от аккумулятора: '+a.charge.toFixed(1));run(30*5);ok(a.charge<.5&&S.ents.some(e=>e.type==='lamp'&&!e.on),'разрядился, свет погас');
clock(10);run(30*60*2);ok(near(a.charge,5000,1),'полный заряд не больше 5 МДж');ok(S.ents.filter(e=>e.type==='lamp').every(e=>!e.on),'днём лампы выключены')}
// приоритет: солнце раньше пара, аккумулятор после пара
fresh();{P('medium_pole',5,0);const e=P('engine',0,-2,0);P('solar',6,-1);const a=P('accumulator',6,2);const as=P('assembler2',2,3);setRecipe(as,'gear');put(as,'iron_plate',4000);run(2);
const feed=()=>{e.sn.pool=e.sn.cap},go=n=>{for(let i=0;i<n;i++){feed();tick()}};
a.charge=5000;clock(0);go(60);ok(near(e.load*900,90,3),'пар добавляет только то, чего не дало солнце: '+(e.load*900).toFixed(0));clock(300);go(60);ok(near(e.load*900,150,3)&&a.charge===5000,'ночью всё от пара, аккумулятор не тратится');
a.charge=0;go(30);ok(near(a.charge,300,15),'пар заряжает аккумулятор не быстрее 300 кВт: '+a.charge.toFixed(0));
e.sn.pool=0;const c=a.charge;for(let i=0;i<30;i++){e.sn.pool=0;tick()}ok(near(c-a.charge,150,8)&&as.on&&as.net.sat===1,'без пара держит аккумулятор: '+(c-a.charge).toFixed(0))}
// 25 панелей и 21 аккумулятор держат 1 МВт круглые сутки
fresh();{for(let i=0;i<4;i++)for(let j=0;j<2;j++)P('big_pole',i*7+3,j*8-3);const n={users:[{use:0}],engines:[],accs:[],suns:25,gifts:0,r:{}};run(1);for(let i=0;i<21;i++)n.accs.push({charge:2500});nets=new Map([[1,n]]);let low=1;for(let t=0;t<30*840;t++){S.t=t;n.users[0].use=1000*DT;tickPower();if(t>30*420)low=Math.min(low,n.sat)}ok(low>.98,'25 панелей и 21 аккумулятор держат 1 МВт сутки: '+low.toFixed(3))}
// сохранение и отмена
fresh();{const a=P('accumulator',0,0);a.charge=1234;const s=saveData();loadData(s);const b=entAt(O,0);ok(b.charge===1234,'заряд сохраняется');newStep();doRemove(b);undo();ok(entAt(O,0).charge===1234,'и возвращается при отмене')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
