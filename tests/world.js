// Проверка настроек мира: node tests/world.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
const RR=300,look=map=>{newGame(77,0,map);let ore=0,amt=0,wet=0,tree=0,n=0;for(let y=-RR;y<RR;y+=3)for(let x=-RR;x<RR;x+=3){const t=tile(x,y);n++;if(t.water)wet++;if(t.tree)tree++;if(t.ore){ore++;amt+=t.amt}}let spots=0;const q=Math.floor(RR/CELL);for(let j=-q;j<q;j++)for(let i=-q;i<q;i++)if(patch(i,j))spots++;for(let j=-5;j<5;j++)for(let i=-5;i<5;i++)settle(i,j);return {ore:ore/n,rich:amt/ore,wet:wet/n,tree:tree/n,spots,hives:S.nests.filter(o=>o.k==='hive').length,near:Math.min(1e9,...S.nests.map(o=>Math.hypot(o.x,o.y)))}};
const a=look();ok(S.map===undefined,'обычный мир без настроек');console.log('    ',JSON.stringify(a));const line=(n,m)=>{const r=look(m);console.log('     '+n,JSON.stringify(r));return r};
let r=line('руда вдвое чаще',{of:2});ok(r.spots>a.spots*1.5,'месторождений больше: '+a.spots+' и '+r.spots);r=line('редко',{of:.33});ok(r.spots<a.spots*.6,'месторождений меньше');
r=line('большие',{os:3});ok(r.ore>a.ore*1.7,'месторождения больше');r=line('богатые',{or:2});ok(Math.abs(r.rich/a.rich-2)<.01&&Math.abs(r.ore-a.ore)<1e-9,'вдвое богаче на том же месте');
r=line('много воды',{wat:2});ok(r.wet>a.wet*1.4,'воды больше');r=line('одно озеро',{wat:0});ok(r.wet>0&&r.wet<a.wet*.2,'только озеро у старта');r=line('лес',{tree:2});ok(r.tree>a.tree*1.3,'леса больше');r=line('мало леса',{tree:.3});ok(r.tree>0&&r.tree<a.tree*.8,'леса меньше');
r=line('смерть',{hive:2,safe:.75,evo:5,att:.5});ok(r.hives>a.hives*2&&r.near<SAFE&&r.near>80,'гнёзд больше и ближе');r=line('без жуков',{hive:0});ok(!r.hives&&!S.war&&GOALS.find(g=>/гнездо/.test(g[0]))[1](),'гнёзд нет, цель засчитывается');
newGame(3,0,{price:4,evo:5});ok(costOf('automation')===40,'наука дороже');const e0=S.evo;tickPollution();ok(Math.abs(S.evo-e0-2e-5)<1e-9,'развитие быстрее');S.exp=5;S.map.grow=0;expand();ok(S.exp===5,'не расселяются');
newGame(9,0,{or:2,wat:2});const t0=JSON.stringify([tile(-9,-7).amt,tile(60,60).water]);const s=saveData();newGame(1);loadData(s);ok(S.map.or===2&&S.seed===9&&JSON.stringify([tile(-9,-7).amt,tile(60,60).water])===t0,'настройки пережили сохранение');
newGame(9);const o=JSON.parse(saveData());ok(!('map' in o)&&!('guide' in o),'в обычном сохранении ничего лишнего');loadData(JSON.stringify(o));ok(gen('or')===1&&CELL===48,'старое сохранение: обычный мир');
for(const seed of [1,2,3,4,5,6]){newGame(seed,0,{of:3,os:3,wat:2,tree:2,hive:2,safe:.75});const m=[1,2,3,4].map(t=>{let n=0;for(let y=-22;y<22;y++)for(let x=-22;x<22;x++)if(tile(x,y).ore===t)n++;return n});ok(m.every(n=>n>20)&&firstField().length>1,'у старта всё есть, зерно '+seed+': '+m)}
`;
vm.runInNewContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative'].map(f=>fs.readFileSync(d+f+'.js','utf8').replace("'use strict';",'')).join('\n')+test,{console,process,Math,performance});
