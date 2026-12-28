const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='mobile/assets/web/';
const env={document:{addEventListener(){}},providers:{OpenRouter:'base'},save(){}};
vm.createContext(env);
for(const file of ['adventure','inn'])vm.runInContext(fs.readFileSync(root+file+'.js','utf8'),env);
const crew=Array.from({length:6},(_,i)=>({id:i}));
const prefs={count:4,limit:7,minutes:9,energy:2,delay:8,recent:3,nick:'V',keep:true,endless:false,notes:['secret'],tokens:42};
const w={crew,breakPrefs:prefs};
const layouts=new Set();
for(const n of [0,.5,.99]){
 vm.runInContext('Math.random=()=>'+n,env);
 const q=env.quickOptions(w);layouts.add(q.pool.map(x=>x.id).join());
 assert.equal(new Set(q.pool).size,4);
 for(const k of ['limit','minutes','energy','delay','recent','nick','keep','endless'])assert.equal(q[k],prefs[k]);
 assert.equal(q.notes.length,0);assert.equal(q.tokens,undefined);
}
assert.equal(layouts.size,3);assert.equal(crew[0].id,0);
assert.equal(env.quickOptions({crew:crew.slice(0,1),breakPrefs:prefs}).pool.length,1);
assert.equal(env.quickOptions({crew}).limit,3);
const old={provider:'Groq',models:{Groq:'old'},crew:[{provider:'Groq'}],innRoutes:{all:{provider:'Groq'}}};
env.migrateRoutes(old);assert(old.reviewRoutes);assert.equal(old.crew[0].provider,'');assert.equal(old.innRoutes.all,undefined);
for(const model of ['base','custom']){
 const project={provider:'OpenRouter',models:{OpenRouter:model},threads:[]};env.finishRouter(project);
 assert.equal(project.models.OpenRouter,model==='base'?'openrouter/free':model);
}
const templates=vm.runInContext('legendary',env);
assert.equal(templates.length,6);
for(const t of templates){
 assert.equal(t.personality,t.name);if(t.identity==='ada-lovelace')assert.match(t.prompt,/algorithm/);else assert.equal(t.prompt,'Channel '+t.name);
 assert.match(t.role,/Fictional AI interpretation/);
}
for(const guest of vm.runInContext('guestData',env)){
 for(const file of [guest.id+'.webp',guest.cue])assert(fs.statSync(root+'adventure/'+file).size>0);
}
console.log('PASS Quick Break defaults, saved settings, private notes, shuffle, reduced roster, provider migration and guest assets');
