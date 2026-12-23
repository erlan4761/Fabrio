// Проверка книги чертежей: node tests/book.js. Строит весь завод по разметке на настоящей карте и смотрит, что он работает. Со словом rocket ждёт запуска ракеты, это несколько минут
const fs=require('fs'),vm=require('vm'),zlib=require('zlib');const d=__dirname+'/../js/';
const test=`{
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
// чертежи собраны без ошибок
newGame(42,true);for(const id in PAGES){const p=bookPrint(id),busy=new Set();let bad=0;for(const e of p.l){if(!BUILD[e.type]||e.rec&&!RECIPES[e.rec])bad++;const [w,h]=dims(e.type,e.d);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=K(e.x+i,e.y+j);if(busy.has(k))bad++;busy.add(k)}}ok(!bad&&PAGES[id][1],id+': '+p.l.length+' построек, '+p.w+' на '+p.h);let q=p;for(let i=0;i<4;i++)q=spin(q);ok(JSON.stringify([q.l,q.ins||0])===JSON.stringify([p.l,p.ins||0]),id+': четыре поворота возвращают как было')}
// разметка на разных картах
for(const seed of [1,2,3,42,77,500]){newGame(seed);S.base=findBase(0,0);let wet=0;for(const id of ['labs',...FACTORY]){const v=planned(id);wet+=wetUnder(v.p.l,v.x,v.y).length;}ok(wet<250,'карта '+seed+': поворот '+S.base.r+', зазоры '+JSON.stringify(S.base.off)+', насыпи '+wet)}
const build=(seed,base)=>{newGame(seed,true);S.war=false;if(base)S.cliffs=0;S.me.x=S.me.y=-5000;S.base=base||findBase(0,0);for(const id of ['labs',...FACTORY]){const r=layPage(id);if(r.no||r.need)ok(0,id+': не поместилось '+r.no)}const b=buildNear();rebuild();return b.n};
const spot=id=>planned(id),marks=id=>{const v=spot(id);return v.p.ins.map(q=>({i:q.i,x:v.x+q.x,y:v.y+q.y,d:q.d}))};
let ins;const ready=()=>{ins=[...marks('gear'),...marks('oil')].map(q=>({...q,e:entAt(q.x,q.y)}));const q=S.ents.find(e=>e.type==='pole');let x=q.x,y=q.y,put=null;for(let r=1;r<9&&!put;r++)for(let a=0;a<40&&!put;a++){const u=Math.round(x+Math.cos(a)*r),v=Math.round(y+Math.sin(a)*r);if([0,1].every(i=>[0,1].every(j=>!entAt(u+i,v+j)))&&Math.abs(u+1-x-.5)<3&&Math.abs(v+1-y-.5)<3)put=[u,v]}const e=newEnt('power_inf',put[0],put[1],0);attach(e);S.ents.push(e);rebuild()};
const feed=()=>{for(const q of ins)if(FLUIDS[q.i]){const s=q.e.nodes.p.net;if(!s.mix){s.liq=q.i;s.vol=q.i==='crude'?Math.min(s.lcap,s.vol+80/30):s.lcap}}else for(const l of [0,1])beltPut(q.e,l,.2,q.i)};
const run=m=>{for(let i=0;i<m*1800;i++){feed();tick()}};
const check=n=>{ok(nets.size===1&&nets.values().next().value.gifts===1,n+': одна электросеть'+(nets.size===1?'':' нет: '+[...nets.values()].map(q=>q.users.length+' машин и '+q.gifts).join('; ')+' '+[...nets.keys()].slice(0,4).map(q=>q.x+','+q.y)));const off=S.ents.filter(e=>BUILD[e.type].electric&&!e.net).length;ok(!off,n+': без тока '+off);ok(!steamNets.some(s=>s.mix),n+': жидкости не смешались');const un=S.ents.filter(e=>KD(e.type)==='under'&&!e.pair||e.type==='pipe_under'&&!e.pair).length;ok(!un,n+': туннели парные, одиночных '+un);ok(S.ents.filter(e=>e.type==='mover').every(e=>e.lw),n+': провода к насосам на месте')};
if(process.argv[2]!=='rocket'){
  for(const r of process.argv[2]?[+process.argv[2]]:[0,1,2,3]){const n=build(42,{x:3000,y:3000,r,off:{circuit:8,oil:24,adv:12,silo:20}});ready();check('поворот '+r)}
  if(process.argv[2])process.exit();const n=build(42);ok(n>7000,'построено по разметке: '+n);ready();check('карта 42');run(9);
  const m=S.made;for(const i of ['gear','pipe','circuit','red','plastic','sulfur','adv_circuit','lds','rocket_fuel','battery','engine_unit','acid','lube','rail'])ok(m[i]>0,'делается '+i+': '+Math.round(m[i]));
  // отложенный рецепт
  newGame(42);S.war=false;const F=freeSpot(0,0);S.inv.refinery=5;S.inv.assembler2=5;const at=(()=>{for(let x=8;;x++)if(!cantPlace('refinery',x,-3,0)&&!cantPlace('assembler2',x+6,-3,0))return x})();S.me.x=at+3;S.me.y=-4;layPrint({l:[{type:'refinery',d:0,x:0,y:0,rec:'basic_oil',will:'adv_oil'},{type:'assembler2',d:0,x:6,y:0,rec:'lds'}],w:9,h:5},at,-3);buildNear();const a=entAt(at,-3),b=entAt(at+6,-3);ok(a.will==='adv_oil'&&b.will==='lds'&&!b.rec,'рецепт ждёт науки');loadData(saveData());learn('adv_oil');learn('lds');ok(entAt(at,-3).rec==='adv_oil'&&entAt(at+6,-3).rec==='lds'&&!entAt(at,-3).will,'после науки включился сам, и после загрузки тоже');
  // разметка сохраняется
  S.base={x:1,y:2,r:3,off:{oil:4}};loadData(saveData());ok(S.base.r===3&&S.base.off.oil===4,'разметка в сохранении');
  // Factorio
  const bp=(ver,ents,label)=>({blueprint:{item:'blueprint',label,version:ver*2**48,entities:ents.map((e,i)=>({entity_number:i+1,...e}))}}),str=o=>'0'+deflate(JSON.stringify(o));
  const E1=[{name:'assembling-machine-2',position:{x:1.5,y:1.5},recipe:'electronic-circuit',direction:4},{name:'fast-inserter',position:{x:3.5,y:1.5},direction:6},{name:'transport-belt',position:{x:4.5,y:1.5},direction:4},{name:'underground-belt',position:{x:4.5,y:2.5},direction:4,type:'input'},{name:'underground-belt',position:{x:4.5,y:5.5},direction:4,type:'output'},{name:'splitter',position:{x:5,y:6.5},direction:4,output_priority:'left',filter:'iron-gear-wheel'},{name:'steel-chest',position:{x:0.5,y:4.5},bar:5},{name:'straight-rail',position:{x:9,y:9}}];
  importF(str({blueprint_book:{item:'blueprint-book',blueprints:[{index:0,blueprint:bp(1,E1,'Схемы').blueprint},{index:1,blueprint_book:{blueprints:[{index:0,...bp(2,[{name:'transport-belt',position:{x:.5,y:.5},direction:4},{name:'inserter',position:{x:1.5,y:.5},direction:12}],'Два')}]}}]}})).then(l=>{
    const by=(p,t)=>p.l.find(e=>e.type===t),p=l[0],q=l[1];ok(l.length===2&&p.name==='Схемы'&&q.name==='Два','книга прочитана: '+l.length);ok(by(p,'assembler2').rec==='circuit'&&by(p,'assembler2').d===2,'автомат с рецептом');ok(by(p,'fast_inserter').d===1,'манипулятор кладёт вправо');ok(by(p,'belt').d===2&&by(q,'belt').d===1&&by(q,'inserter').d===1,'стороны старых и новых версий');ok(p.l.filter(e=>e.type==='under').map(e=>e.io).join()==='in,out','туннель');ok(by(p,'splitter').po===0&&by(p,'splitter').flt==='gear'&&by(p,'steel_chest').lim===4,'разделитель и сундук');ok(p.lost['straight-rail']===1,'о пропущенном сказано');
    return Promise.all(['','abc','0abc','0eN!!','{"a":1}'].map(s=>importF(s).then(()=>ok(0,'плохая строка принята: '+s),e=>ok(/[а-я]/.test(e.message)||s[0]==='{','отказ: '+e.message))));
  });
}else{
  build(42);ready();check('карта 42');for(const e of S.ents)if(e.type==='assembler')e.type='assembler2';rebuild();const goal=S.ents.find(e=>e.type==='silo');let last={...S.made};
  for(let m=0;m<400&&!(goal.parts>=100);m+=10){run(10);console.log('минута',m+10,'частей ракеты',goal.parts||0,FLASKS_().map(i=>i+' '+(((S.made[i]||0)-(last[i]||0))/10).toFixed(1)).join(' '));last={...S.made}}
  ok(goal.parts>=100,'ракета собрана');let win=0;events.win=()=>win++;ok(blastOff(goal),'старт');run(.3);ok(win===1,'ракета улетела');
}
function FLASKS_(){return ['red','green','blue','purple','yellow','black','lds','proc_unit','rocket_fuel']}
}`;
globalThis.process=process;globalThis.deflate=s=>zlib.deflateSync(Buffer.from(s),{level:9}).toString('base64');
vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
