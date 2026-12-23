// Проверка логических сетей, комбинаторов, выключателя и проводов в чертежах: node tests/logic.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-10;x<60;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(let y=-20;y<20;y++)for(let x=-10;x<60;x++)chop(O+x,y);for(const i in ITEMS)S.inv[i]=500;S.me.x=O-3;S.me.y=0;for(const t in TECH)if(!endless(t))S.tech[t]=true};
const P=(t,x,y,d=0)=>{const w=place(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)},run=n=>{for(let i=0;i<n;i++)tick()};
const L=(c,a,b,p=0,q=0)=>{const w=doLink(c,a,p,b,q);if(w)ok(0,'link '+w)},J=o=>JSON.stringify(o);
const power=()=>{P('pole',0,8);const e=newEnt('power_inf',O+1,8,0);attach(e);S.ents.push(e);for(let x=0;x<=24;x+=6)if(x)P('pole',x,8);for(let x=0;x<=24;x+=6)P('pole',x,2)};
// датчики и сложение проводов
fresh();{const a=P('chest',0,0),b=P('chest',3,0),p=P('pole',6,0);a.inv={coal:30,stone:2};b.inv={coal:12};L('r',a,p);L('g',b,p);run(1);ok(J(sigsAt(p))===J({coal:42,stone:2}),'красный и зелёный складываются '+J(sigsAt(p)));ok(p.lw.r[0].sig.coal===30&&p.lw.g[0].sig.coal===12,'но идут отдельно');
 ok(S.inv.red_wire===499,'провод потрачен');doLink('r',p,0,a,0);run(1);ok(S.inv.red_wire===500&&J(sigsAt(p))===J({coal:12}),'повторное соединение снимает провод');ok(/достаёт/.test(doLink('r',a,0,P('chest',14,0),0)),'дальше 9 клеток провод не тянется');ok(/не подключить/.test(doLink('r',a,0,P('furnace',3,3),0)),'к печи не подключить')}
// арифметика и решение
fresh();{power();const c=P('const_comb',0,0),a=P('arith',2,0,1),b=P('decider',5,0,1),o=P('pole',8,0);c.cc={l:[['v:A',7],['coal',-3]]};a.cc={a:'v:A',op:'×',b:6,o:'v:B'};b.cc={a:'v:B',op:'>',b:40,o:'v:C',one:1};L('r',c,a);L('r',a,b,1,0);L('g',b,o,1,0);run(6);ok(J(sigsAt(o))==='{"v:C":1}','7 × 6 > 40: '+J(sigsAt(o)));
 a.cc={a:WILD.each,op:'+',b:1,o:WILD.each};b.cc={a:WILD.each,op:'>',b:0,o:WILD.each};run(4);ok(J(sigsAt(o))==='{"v:A":8}','каждый: '+J(sigsAt(o)));b.cc={a:WILD.any,op:'<',b:0,o:WILD.every};run(3);ok(J(sigsAt(o))==='{"v:A":8,"coal":-2}','любой, выдать все: '+J(sigsAt(o)));b.cc={a:WILD.every,op:'<',b:0,o:'v:D',one:1};run(3);ok(!sigsAt(o)['v:D'],'все: условие неверно');
 a.cc={a:'v:A',op:'÷',b:0,o:'v:B'};run(3);ok(!a.sout,'деление на ноль даёт ноль');const F=(op,x,y)=>MATHS[op](x,y);ok(F('÷',-7,2)===-3&&F('%',7,4)===3&&F('^',2,10)===1024&&F('<<',1,4)===16&&F('>>',16,2)===4&&F('AND',6,3)===2&&F('OR',6,3)===7&&F('XOR',6,3)===5&&F('+',2147483647,1)===-2147483648,'остальные действия')}
// без тока комбинатор молчит
fresh();{const c=P('const_comb',0,0),a=P('arith',2,0,1);c.cc={l:[['v:A',7]]};a.cc={a:'v:A',op:'+',b:1,o:'v:B'};L('r',c,a);run(3);ok(!a.sout&&a.stat==='power','без тока комбинатор молчит');c.cc.off=1;run(1);ok(!sigsAt(a)['v:A'],'постоянный комбинатор выключается')}
// счётчик с обратной связью и память в сохранении
fresh();{power();const c=P('const_comb',0,0),b=P('decider',3,0,1);c.cc={l:[['v:A',1]]};b.cc={a:'v:A',op:'<',b:10,o:'v:A'};L('r',c,b);L('g',b,b,1,0);run(2);const seen=new Set();for(let i=0;i<40;i++){run(1);seen.add((b.sout||{})['v:A']||0)}ok(Math.max(...seen)===9&&seen.size===10,'счётчик по кругу: '+[...seen]);
 c.cc.off=1;b.cc={a:'v:A',op:'>',b:0,o:'v:A'};b.sout={'v:A':5};sumNets();run(10);ok(b.sout['v:A']===5,'ячейка памяти держит число');loadData(saveData());run(5);const q=entAt(O+3,0);ok(q.sout&&q.sout['v:A']===5&&S.links.length===2,'и после загрузки '+J(q.sout));P('wall',9,-9);run(5);ok(q.sout['v:A']===5,'и после стройки рядом')}
// условия: манипулятор, лента, лампа
fresh();{power();const a=P('chest',0,0),i=P('inserter',1,0,1),b=P('iron_chest',2,0);a.inv={coal:50};L('r',i,b);i.cc={on:{a:'coal',op:'<',b:5}};run(900);ok(b.inv.coal>=5&&b.inv.coal<8&&i.stat==='shut'&&!i.hold,'манипулятор останавливается: '+b.inv.coal);b.inv={};run(200);ok(b.inv.coal>0,'и снова работает');
 i.cc={flt:1};a.inv={coal:50,stone:50};b.inv={};const c=P('const_comb',2,-2);c.cc={l:[['stone',1],['v:S',2]]};doLink('r',i,0,b,0);L('g',c,i);run(400);ok(b.inv.stone>2&&!b.inv.coal,'фильтр из сети '+J(b.inv));i.cc={flt:1,size:1};run(5);ok(i.most===2&&handful(i)<=2,'размер горсти из сети');c.cc={l:[]};run(60);const n=b.inv.stone;run(200);ok(b.inv.stone===n,'пустой фильтр ничего не берёт');
 i.cc={read:1};L('r',i,b);run(3)}
fresh();{power();const c=P('const_comb',5,0),l=[0,1,2,3].map(x=>P('belt',x,0,1));L('r',c,l[2]);c.cc={l:[['v:A',1]]};l[2].cc={on:{a:'v:A',op:'=',b:0},read:1};beltPut(l[0],0,.5,'coal');beltPut(l[0],1,.5,'coal');run(120);ok(l[2].shut&&l[2].l.flat().length===2,'лента стоит');ok(sigsAt(c).coal===2,'и сообщает груз '+J(sigsAt(c)));c.cc.off=1;run(60);ok(l[3].l.flat().length===2,'поехала');
 l[2].cc={read:2};let sum=0;beltPut(l[0],0,.5,'stone');for(let k=0;k<90;k++){run(1);sum+=sigsAt(c).stone||0}ok(sum===1,'импульс ровно один раз: '+sum);
 const m=P('lamp',5,2);L('r',m,c);S.t=0;run(5);ok(!m.on,'днём лампа не горит');c.cc={l:[['v:A',1],['v:green',1]]};m.cc={on:{a:'v:A',op:'>',b:0},hue:1};run(3);ok(m.on&&m.hue==='green','по условию горит и днём, зелёным')}
// выключатель питания
fresh();{const e=newEnt('power_inf',O-2,0,0);attach(e);S.ents.push(e);const a=P('pole',0,0),w=P('power_switch',2,0),b=P('pole',5,0),m=P('radar',6,1);run(3);ok(a.net!==b.net&&!m.on,'выключен: сети разделены');w.pw=1;dirty=true;run(3);ok(a.net===b.net&&m.on,'включён: ток идёт');
 const c=P('const_comb',2,4);L('g',c,w);w.cc={on:{a:'v:A',op:'>',b:3}};run(3);ok(!w.pw&&a.net!==b.net,'сеть выключила');c.cc={l:[['v:A',4]]};run(3);ok(w.pw&&a.net===b.net&&m.on,'сеть включила');loadData(saveData());run(3);ok(entAt(O+2,0).pw&&entAt(O,0).net===entAt(O+5,0).net,'состояние в сохранении')}
// аккумулятор, цистерна, дронстанция
fresh();{const p=P('pole',5,0),a=P('accumulator',2,0);a.charge=2500;L('r',a,p);const t=P('tank',7,0);run(2);t.nodes.p.net.liq='crude';t.nodes.p.net.vol=1234.5;L('r',t,p);run(2);const s=sigsAt(p);ok(s['v:A']===50&&s.crude===1234,'заряд и нефть '+J(s))}
fresh();{power();const r=P('roboport',8,-6),c=P('provider',13,-2),q=P('requester',15,-2),k=P('const_comb',17,-2),i=P('inserter',14,0,1);c.inv={coal:77};r.bag={logi_bot:3};L('r',r,P('pole',10,-1));L('g',k,q);q.cc={req:1};k.cc={l:[['stone',40]]};run(40);ok(J(sigsAt(entAt(O+10,-1)))==='{"coal":77}','запас роботов '+J(sigsAt(entAt(O+10,-1))));ok(J(q.req)==='{"stone":40}','запрос из сети');r.cc={bots:1};run(2);ok(sigsAt(entAt(O+10,-1))['v:Y']===3,'число роботов '+J(sigsAt(entAt(O+10,-1))));
 i.cc={ln:{a:'coal',op:'>',b:100}};dirty=true;run(40);ok(i.shut,'условие по запасу роботов');c.inv.coal=150;run(40);ok(!i.shut,'и запас появился')}
// станции и светофор
fresh();{for(let k=0;k<20;k++)layRail(O+k*2,-10,true);const a=P('station',4,-12),b=P('station',30,-8);S.inv.loco=5;S.inv.wagon=5;run(1);ok(!addCar('loco',O+14,-10,1)&&!addCar('loco',O+8,-10),'локомотивы');const t=S.trains[0];for(const c of t.cars)c.fuel={i:'coal',n:50};t.plan=[{no:a.no,w:'time'},{no:b.no,w:'time'}];t.auto=true;const c=P('const_comb',30,-12),p=P('pole',25,-12);L('r',c,b);b.cc={on:{a:'v:A',op:'>',b:0}};run(30*60);ok(t.here===a.no||!t.go||t.go===a.no,'выключенную станцию поезд пропускает');ok(!S.trains.some(t=>t.here===b.no),'и не стоит на ней');c.cc={l:[['v:A',1]]};let hit=0;for(let k=0;k<30*120&&!hit;k++){run(1);hit=t.here===b.no}ok(hit,'включили, и он приехал');
 b.cc={read:1,go:{a:'v:B',op:'>',b:0}};t.plan[1].w='sig';run(30*60);ok(t.here===b.no,'ждёт сигнала');ok(sigsAt(c)['v:T']===t.id,'станция сообщает номер поезда');c.cc={l:[['v:B',1]]};run(60);ok(t.here!==b.no,'и поехал по сигналу')}
// ворота, динамик
fresh();{power();const g=P('gate',4,0),c=P('const_comb',6,0),s=P('speaker',8,1);L('r',g,c);g.cc={read:1,on:{a:'v:A',op:'=',b:1}};run(6);ok(!g.open,'ворота закрыты');c.cc={l:[['v:A',1]]};run(6);ok(g.open,'открыты сетью');S.me.x=O+4.5;S.me.y=1.5;run(6);ok(sigsAt(c)['v:G']===1,'датчик ворот');L('g',c,s);s.cc={on:{a:'v:A',op:'>',b:0},say:'Уголь кончился'};run(3);ok(s.ring,'динамик звучит');c.cc.off=1;run(3);ok(!s.ring,'и молчит')}
// чертёж, отмена, снос
fresh();{power();const c=P('const_comb',0,0),a=P('arith',2,0,1),l=P('lamp',5,0);c.cc={l:[['v:A',2]]};a.cc={a:'v:A',op:'+',b:1,o:'v:B'};L('r',c,a);L('g',a,l,1,0);l.cc={on:{a:'v:B',op:'=',b:3}};run(4);ok(l.on,'схема работает');const p=capture(O-.5,-.5,O+6.5,1.5);ok(p.links&&p.links.length===2,'провода в чертеже');layPrint(p,O+10,-5);run(1);ok(S.wish.length===2,'провода ждут призраков');P('pole',12,-3);P('pole',16,-3);S.me.x=O+12;S.me.y=-7;buildNear();run(5);ok(S.links.length===4&&!S.wish.length&&entAt(O+15,-5).on,'копия работает сама '+[S.links.length,S.wish.length]);
 const q=spin(p);ok(q.links.length===2&&q.l.length===3&&q.l[q.links[1][1]].type==='arith','повёрнутый чертёж');
 newStep();doRemove(a);run(2);ok(S.links.length===2&&!l.on,'снос рвёт провода');undo();run(5);ok(S.links.length===4&&l.on,'отмена сноса возвращает провода '+S.links.length);newStep();L('r',c,l);run(1);ok(S.links.length===5,'пятый провод');undo();run(1);ok(S.links.length===4,'отмена провода');removeEnt(a);P('chest',2,0);run(2);ok(S.links.length===2,'на другой постройке провода не остаются')}
// старое сохранение без проводов
fresh();{const o=JSON.parse(saveData());delete o.links;loadData(J(o));run(2);ok(S.links.length===0,'старое сохранение открывается')}
// скорость
fresh();{power();for(let y=-18;y<-2;y+=2)for(let x=0;x<50;x+=2){const c=P('chest',x,y);c.inv={coal:5,stone:4,iron_ore:3};if(x)L('r',entAt(O+x-2,y),c)}run(1);const t=Date.now();run(300);console.log('200 сундуков в сети, мс на такт',(Date.now()-t)/300)}
`;
const src=['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'');
vm.runInThisContext(src+test);
