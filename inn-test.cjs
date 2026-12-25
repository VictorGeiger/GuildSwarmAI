const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('mobile/assets/web/inn.js','utf8');
const crew=Array.from({length:10},(_,i)=>({name:'Guest '+i,role:'Scout'}));
async function test(){
 let now=0,serial=0,events=new Map(),calls=[],errors=[],blocked=false,failed=false,complete;
 const env={document:{hidden:false,addEventListener(){}},view:'Lounge',run:null,db:{lounge:[],rules:'secret'},
  save(){},say:s=>errors.push(s),uid:()=>String(++serial),loungeRoute:()=>({provider:'fake',model:'test'}),
  $:()=>({matches:()=>true}),Date:{now:()=>now},
  setTimeout(fn,n){events.set(++serial,{fn,t:now+n});return serial},clearTimeout(id){events.delete(id)},
  native:async(op,data)=>{if(op==='stop')return;calls.push(data);if(failed)throw Error('429');if(blocked)return new Promise(resolve=>complete=resolve);return 'Hi'}
 };
 vm.runInNewContext('let social=null;'+source+'\nroundControls=paintLounge=()=>{};this.state=()=>({social,round})',env);
 async function advance(ms){
  const end=now+ms;
  await new Promise(setImmediate);
  while(true){
   const entry=[...events].sort((a,b)=>a[1].t-b[1].t)[0];
   if(!entry||entry[1].t>end)break;
   now=entry[1].t;events.delete(entry[0]);entry[1].fn();await new Promise(setImmediate);
  }
  now=end;
 }
 const begin=limit=>env.startRound({pool:crew,cursor:0,limit,endless:true});
 begin(3);await advance(1000);
 env.db.lounge.push({name:'You',text:'Hello'});env.state().social.interrupted=true;
 await advance(200000);
 assert.equal(calls.length,3);assert.equal(env.state().round.used,3);
 assert.match(calls[1].system,/Reply directly/);assert.match(calls[1].messages[0].content,/You: Hello/);
 assert.doesNotMatch(JSON.stringify(calls),/secret/);
 env.startRound(env.state().round);await advance(0);assert.match(calls[3].system,/Guest 3/);
 env.stopSocial();await advance(30000);assert.equal(calls.length,4);
 begin(20);await advance(250000);assert.equal(env.state().round.used,8);
 failed=true;begin(2);await advance(50000);assert.equal(env.state().social.failure.message,'429');assert.equal(calls.length,13);
 const paused=env.state().social;
 failed=false;env.recoverTurn(paused,'retry');await advance(0);
 assert.equal(calls[12].system.split(',')[0],calls[13].system.split(',')[0]);assert.equal(env.state().round.used,2);
 failed=true;begin(3);await advance(0);failed=false;env.recoverTurn(env.state().social,'skip');await advance(0);
 assert.match(calls.at(-1).system,/Guest 1/);env.stopSocial();
 assert.equal(env.localWait({}),300);assert.equal(env.localWait({innTimeout:420}),420);
 failed=false;blocked=true;begin(10);await advance(121000);assert(env.state().social.call);assert.equal(env.state().round,null);
 complete('Late reply');await advance(0);
 assert.equal(env.state().round.used,1);assert.equal(env.db.lounge.at(-1).text,'Late reply');
 assert.equal(calls.length,17);
 blocked=false;failed=true;begin(1);await advance(0);assert(env.state().social.failure.expired);
 failed=false;env.recoverTurn(env.state().social,'retry');await advance(0);
 assert.equal(env.state().round.used,1);assert.equal(calls.length,19);
 assert.deepEqual(errors,[]);
 console.log('PASS 10 speakers, cap, interruptions, privacy, continuation, cancellation, time limit, 429 and pending request');
}
test().catch(e=>{console.error(e);process.exitCode=1});
