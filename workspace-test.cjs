const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:412,height:844},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
 await p.route('**/room.html',r=>r.fulfill({body:'Station',contentType:'text/html'}));
 await p.addInitScript(()=>{
  if(window!==top)return;
  window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.calls=[];window.keys=['Gemini'];window.hold=false;
   c.port1.onmessage=e=>{
    const q=JSON.parse(e.data);calls.push(q);
    const answer=r=>c.port1.postMessage(JSON.stringify({id:q.id,...r}));
    if(q.op==='status')return answer({value:keys.includes(q.provider)?'saved':''});
    if(q.op==='key')keys.push(q.provider);
    if(q.op==='models')return answer({value:'["gpt-5","o3","gpt-5-mini"]'});
    if(q.op==='restore')return answer({value:JSON.stringify(window.fixture)});
    if(q.op==='chat'){
     answer({delta:'Hello '});answer({delta:'there'});
     return setTimeout(()=>answer({value:'**Done**'}),window.hold?750:70);
    }
    answer({value:'ok'});
   };
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
  });
 });
 const click=s=>p.locator(s).first().click(),tab=t=>click('[data-view='+t+']'),submit=()=>click('#editor .primary');
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 await p.evaluate(()=>{
  const v=defaults();
  Object.assign(v,{provider:'Gemini',draft:'Unsent draft',context:'Shared brief',current:'old',notes:[{id:'n',title:'Note',text:'private'}],tasks:[{id:'t',title:'Task',text:'T',agent:'quill',done:true}],threads:[{id:'old',title:'Old',agent:'agent',messages:[{user:true,text:'Question'},{user:false,name:'Nova',text:'Legacy answer'}]}]});
  v.crew.push({id:'extra',name:'Fifth',role:'Reviewer',prompt:'Review'});v.format='starnet-mobile-2';window.fixture=v;
 });
 await click('#settings');await click('#restore');await submit();
 await p.getByText('Backup restored',{exact:true}).waitFor();
 const {actual,expected}=await p.evaluate(()=>({actual:db,expected:{...fixture,format:'guildswarmai-1'}}));
 assert.match(actual.workspaceId,/^[a-f0-9-]{36}$/);
 assert.deepEqual(actual,{...expected,workspaceId:actual.workspaceId});
 await require('./verify-store.cjs')(p);
 await tab('Chat');await click('#send');await p.waitForSelector('#editor .primary');await click('#cancel');
 assert.equal(await p.evaluate(()=>calls.filter(x=>x.op==='chat').length),0);
 await click('#new');await p.waitForFunction(()=>document.querySelector('#state').innerText.includes('Gemini'));
 assert.equal(await p.locator('#connect').isVisible(),false);
 await tab('Crew');await click('[data-up=scout]');await click('[data-edit=scout]');
 await p.fill('[name=personality]','Be direct');await p.selectOption('#agentProvider','OpenAI');await click('#agentRoute summary');
 await p.fill('#agentRoute input[type=search]','5 mini');await click('#agentRoute .model-options button');
 await p.selectOption('[name=effort]','high');await submit();await tab('Station');
 assert.equal(await p.locator('#stationRoster button').first().innerText(),'Scout');
 await click('#stationRoster [data-chat=scout]');await p.waitForSelector('#connect:visible');
 await p.fill('#prompt','Test');await click('#send');await p.waitForFunction(()=>!run);
 assert.equal(await p.evaluate(()=>calls.filter(q=>q.op==='chat').length),0);
 await click('#connect');await p.waitForFunction(()=>keys.includes('OpenAI'));await p.waitForSelector('#connect',{state:'hidden'});
 await p.evaluate(()=>window.hold=true);await click('#send');await p.getByText('Hello there',{exact:true}).waitFor();await click('#send');
 await p.waitForTimeout(820);
 assert.deepEqual(await p.evaluate(()=>[thread().messages.at(-1).text,thread().messages.at(-1).partial,db.provider]),['Hello there',true,'Gemini']);
 const q=await p.evaluate(()=>calls.find(x=>x.op==='chat'));
 assert.deepEqual([q.provider,q.model,q.effort],['OpenAI','gpt-5-mini','high']);assert.match(q.system,/Be direct/);assert.match(q.system,/no filesystem/);
 await p.reload();await p.waitForSelector('#who');
 assert.deepEqual(await p.evaluate(()=>[db.crew[0].id,db.crew[0].effort,db.crew[0].personality,db.tasks[0].done,db.notes.length,db.threads.length]),['scout','high','Be direct',true,2,2]);
 await p.evaluate(()=>keys.push('OpenAI'));await p.selectOption('#who','team');await p.fill('#prompt','Mixed');await click('#send');await submit();
 await p.waitForFunction(()=>!run&&calls.filter(x=>x.op==='chat').length===3);
 assert.deepEqual(await p.evaluate(()=>calls.filter(q=>q.op==='chat').map(q=>q.provider)),['OpenAI','Gemini','Gemini']);
 await p.waitForSelector('article strong');
 await tab('Crew');await click('[data-edit=scout]');await p.fill('#agentModel','another');await submit();
 assert.equal(await p.evaluate(()=>db.crew[0].effort),'');
 await click('#settings');await p.evaluate(()=>db.context='x'.repeat(16777217));await click('#backup');
 assert.equal(await p.evaluate(()=>calls.some(q=>q.op==='backup')),false);
 assert.deepEqual(errors,[]);console.log('PASS legacy transfer, consent, key setup, model search, agent routing, reasoning reset, ordering, streaming Stop, persistence, mixed team and size limit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
