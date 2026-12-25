const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('mobile/assets/web/'+n+'.js','utf8');
let clock=0;
const crew=[{id:'a'},{id:'b'},{id:'c'}],db={crew};
const e={window:{addEventListener(){}},db,view:'Station',social:null,save(){},performance:{now:()=>clock},localStorage:{getItem(){return null}},setInterval(){},document:{addEventListener(){}}};
vm.createContext(e);
for(const file of ['heroes','care','inn','adventure'])vm.runInContext(read(file),e);
const run=s=>vm.runInContext(s,e);
assert.equal(run('designs.size'),70);
assert.equal(run('new Set([...designs.values()].map(x=>x.name)).size'),70);
assert.ok(run('legendary.every(a=>designs.get(chosenLook(a)).guest===a.identity)'));
assert.equal(e.chosenLook({identity:'bob-marley',artLook:'forge:a:2'}),'forge:a:2');
for(const key of ['keep','endless']){
 assert.equal(e.quickOptions(db)[key],true);
 assert.equal(e.quickOptions({crew,breakPrefs:{[key]:false}})[key],false)
}
for(const a of crew)e.stats(db,a.id).splice(0,3,10,20,40);
e.restParticipants(crew.slice(0,2));
assert.deepEqual(crew.map(a=>[...e.stats(db,a.id)]),[[10,100,40],[10,100,40],[10,20,40]]);
const cries=[];e.careSound=(a,i)=>cries.push([a.id,i]);
run('Math.random=()=>0.5');e.checkCries();
clock=4500;e.checkCries();assert.equal(cries.length,3);
clock+=29500;e.checkCries();assert.equal(cries.length,3);
clock+=500;e.checkCries();assert.equal(cries.length,6);
e.document.hidden=true;e.checkCries();clock+=60000;e.document.hidden=false;e.checkCries();
assert.equal(cries.length,6);
e.parent={careTarget:()=>0};e.inside=()=>true;e.props=[{type:'desk',x:0,y:0}];
const room=read('room');run(room.slice(room.indexOf('function visit('),room.indexOf('function workstation(')));
assert.equal(e.visit(crew[0]),null);
e.props=[{type:'basket',x:0,y:0}];assert.ok(e.visit(crew[0]));
e.props=[];assert.equal(e.visit(crew[0]),null);
console.log('PASS 70 artwork names, guests, preferences, Energy, independent cries and empty furniture');
