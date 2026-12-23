// Проверка отмены и копирования рецепта: node tests/edit.js
const fs=require('fs'),vm=require('vm');const d=__dirname+'/../js/';
const test=`
for(const k of ['null',...Object.keys(ARMOR)])BAGMORE[k]=1e6;      // в проверках вещей больше, чем помещается
function ok(c,m){console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1}
let O;const fresh=()=>{newGame(42);S.war=false;for(let r=200;;r+=13){let g=1;for(let y=-20;y<20&&g;y++)for(let x=-5;x<45;x++){const t=tile(r+x,y);if(t.water||t.ore||wellAt(r+x,y)){g=0;break}}if(g){O=r;break}}for(const i in ITEMS)S.inv[i]=3000;for(const t in TECH)S.tech[t]=true};
const P=(t,x,y,d=0)=>{newStep();const w=doPlace(t,O+x,y,d);if(w)ok(0,'place '+t+' '+x+','+y+' '+w);return entAt(O+x,y)};
const E=(x,y)=>entAt(O+x,y),run=n=>{for(let i=0;i<n;i++)tick()};
const all=()=>{const r={...S.inv};for(const e of S.ents){r[e.type]=(r[e.type]||0)+1;const c=contents(e);for(const i in c)r[i]=(r[i]||0)+c[i]}for(const i in r)if(!r[i])delete r[i];return JSON.stringify(Object.entries(r).sort())};
fresh();{const t0=all();
ok(undo().why==='Отменять нечего','пустая история');
P('belt',0,0,1);undo();ok(!E(0,0)&&all()===t0,'отмена постройки');
newStep();for(let i=0;i<6;i++)doPlace('belt',O+i,0,1);ok(S.ents.length===6&&undoSteps().length===1,'линия это один шаг');undo();ok(!S.ents.length&&all()===t0,'линия отменена целиком');
const a=P('assembler2',0,0);newStep();doRecipe(a,'gear');put(a,'iron_plate',7);S.inv.iron_plate-=7;addMod(a,'speed_module');newStep();doRemove(a);const t1=all();ok(t1===t0,'снос вернул всё');undo();
const b=E(0,0);ok(b&&b.rec==='gear'&&b.inp.iron_plate===7&&b.mods.length===1&&all()===t0,'снос отменён вместе с содержимым');
undo();ok(b.rec===null&&all()===t0,'рецепт отменён');undo();ok(!E(0,0)&&all()===t0,'и постройка отменена');
const c=P('chest',3,3);put(c,'coal',500);S.inv.coal-=500;newStep();doRemove(c);S.inv.coal=100;undo();ok(E(3,3)&&!E(3,3).inv.coal&&S.inv.coal===100,'содержимое потрачено: ящик вернулся пустым, лишнего не появилось');undo()}
fresh();{const t0=all();for(let i=0;i<8;i++){const e=P('belt',i,0,1);}for(let i=0;i<3;i++){beltPut(E(i,0),0,.5,'coal');S.inv.coal--}
newStep();for(let i=0;i<8;i++)doRemove(E(i,0));undo();ok(S.ents.length===8&&E(1,0).l[0].length===1&&all()===t0,'ленты вернулись с грузом');run(60);ok(all()===t0,'и едут дальше');
P('fast_belt',4,0,1);ok(E(4,0).type==='fast_belt','улучшение');undo();ok(E(4,0).type==='belt'&&all()===t0,'улучшение отменено');
newStep();doRotate(E(4,0));ok(E(4,0).d===2,'поворот');undo();ok(E(4,0).d===1,'поворот отменён')}
fresh();{const t0=all();P('under',0,0,1);P('under',4,0,1);run(1);ok(E(0,0).pair===E(4,0),'пара');beltPut(E(0,0),0,2.5,'coal');S.inv.coal--;
newStep();doRemove(E(0,0));doRemove(E(4,0));undo();run(1);ok(E(0,0).io==='in'&&E(4,0).io==='out'&&E(0,0).pair===E(4,0)&&all()===t0,'подземная пара вернулась');
newStep();doRotate(E(0,0));undo();run(1);ok(E(0,0).d===1&&E(0,0).io==='in'&&E(4,0).io==='out'&&all()===t0,'поворот пары отменён');
P('splitter',10,0,1);beltPut(E(10,0).sub[1],1,.5,'coal');S.inv.coal--;newStep();doRemove(E(10,0));undo();run(2);ok(E(10,0).sub&&all()===t0,'разделитель вернулся с грузом')}
fresh();{P('tank',0,0);P('pipe',3,0);run(1);const n=E(0,0).nodes.p.net;addFluid(n,'gas',5000);const vol=()=>{run(1);const s=new Set(S.ents.filter(e=>e.nodes).map(e=>e.nodes.p.net));let v=0;for(const q of s)v+=q.vol;return Math.round(v)};
const v0=vol();for(let i=0;i<5;i++){newStep();doRemove(E(0,0));undo()}ok(vol()<=v0&&vol()>v0-5,'жидкость в цистерне сохранилась и не умножилась: '+vol()+' из '+v0)}
fresh();{const a=P('assembler',0,0),b=P('assembler3',5,0),c=P('chem',10,0),f=P('furnace',15,0);newStep();doRecipe(a,'gear');ok(pasteRecipe(b,'gear')===null&&b.rec==='gear','рецепт скопирован');ok(!!pasteRecipe(c,'gear')&&!c.rec,'химзаводу чужой рецепт не подходит');ok(!!pasteRecipe(f,'gear'),'печи тоже');ok(!!pasteRecipe(a,'proc_unit')&&a.rec==='gear','первому автомату нельзя рецепт с жидкостью');ok(pasteRecipe(b,'proc_unit')===null,'третьему можно');
const e=P('engine',20,0,0),d=e.d;newStep();doRotate(e);ok(e.d!==d&&!undo().why&&e.d===d,'поворот двигателя отменён');
newStep();doPlace('belt',O,10,1);doPlace('belt',O+30,10,1);const r=undo((x)=>x<O+20);ok(r.why==='far'&&E(30,10),'далёкое не отменяется');ok(undo().n===2,'а вблизи отменяется всё');
for(let i=0;i<80;i++){newStep();doPlace('belt',O+i%40,12+Math.floor(i/40),1)}ok(undoSteps().length===50,'помним 50 шагов');const s=saveData();loadData(s);ok(undoSteps().length===0,'после загрузки история пустая')}
`;
globalThis.process=process;vm.runInThisContext(['data','stats','sim','floor','oil','rocket','war','edit','train','robot','atom','car','arms','suit','logic','pack','creative','bookdata','book'].map(f=>fs.readFileSync(d+f+'.js','utf8')).join('\n').replace(/'use strict';/g,'')+test);
