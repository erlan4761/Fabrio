// Проверка учёта для графиков: node tests/stats.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
for(const k of ['null',...Object.keys(ARMOR)])BAGMORE[k]=1e6;      // в проверках вещей больше, чем помещается
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-10;x<30;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(let y=-20;y<20;y++)for(let x=-10;x<30;x++)chop(O+x,y);for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true;S.tech={...S.tech};statInit({})};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+w);return entAt(O+x,y)},run=n=>{for(let i=0;i<n;i++)tick()};
fresh();{const f=P('furnace',0,0);put(f,'coal',50);put(f,'iron_ore',50);run(30*60);const m=statSum(0,'m'),u=statSum(0,'u');ok(S.hist[0].length===60,'за минуту 60 отсчётов');ok(Math.abs(m.iron_plate-18)<=1&&Math.abs(u.iron_ore-19)<=1,'плит '+m.iron_plate+', руды '+u.iron_ore);ok(u.coal>=1,'уголь учтён: '+u.coal);ok(S.hist[1].length===6&&S.hist[2].length===1,'длинные графики растут');
 const a=S.hist[1].reduce((q,b)=>q+(b.m.iron_plate||0),0),b=S.hist[0].reduce((q,b)=>q+(b.m.iron_plate||0),0);ok(a===b,'сумма по ступеням та же '+a);run(30*30);ok(S.hist[0].length===60,'минута не длиннее 60');
 const s=saveData(),h=JSON.stringify(S.hist.slice(1));loadData(s);ok(JSON.stringify(S.hist[1].map(b=>b.m))===JSON.stringify(JSON.parse(h)[0].map(b=>b.m)),'графики в сохранении');ok(S.hist[0].length===0,'минутный набирается заново');run(35)}
fresh();{P('power_inf',0,0);P('medium_pole',2,0);const l=P('assembler',4,0);setRecipe(l,'gear');put(l,'iron_plate',200);run(300);const e=statSum(0,'e'),s=statSum(0,'s'),b=S.hist[0].at(-1);ok(e.assembler>50&&Math.abs(e.assembler-s.power_inf)<5,'автомат взял '+e.assembler.toFixed(0)+' кВт, источник дал '+(s.power_inf||0).toFixed(0));ok(b.c>=b.n&&b.n>50,'спрос и предел '+b.n.toFixed(0)+' '+b.c.toFixed(0));ok(Math.abs(S.hist[0].reduce((q,b)=>q+(b.u.iron_plate||0)-2*(b.m.gear||0),0))<=2,'расход плит вдвое больше шестерёнок')}
fresh();{craft('gear',3);run(120);const m=S.hist[0].reduce((q,b)=>q+(b.m.gear||0),0),u=S.hist[0].reduce((q,b)=>q+(b.u.iron_plate||0),0);ok(m===3&&u===6,'ручной крафт учтён: '+m+' '+u)}
fresh();{for(let k=0;k<37000;k++){if(k%30===0)for(const i of Object.keys(ITEMS).slice(0,90)){made(i,1.234567);usedUp(i,2.5)}S.t++;tickStats()}const n=JSON.stringify(statSave()).length;ok(n<220000,'место в сохранении: '+Math.round(n/1024)+' КБ');ok(S.hist[3].length===2,'десятиминутных отсчётов '+S.hist[3].length)}
fresh();{const o=JSON.parse(saveData());delete o.hist;loadData(JSON.stringify(o));run(35);ok(S.hist[0].length===1,'старое сохранение')}
`;
const src=['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'');
vm.runInThisContext(src+test);
