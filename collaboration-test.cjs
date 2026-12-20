const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
 try{
 await p.route('**/room.html',r=>r.fulfill({body:'Station',contentType:'text/html'}));
 await p.addInitScript(()=>{
  if(window!==top)return;
  window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.chats=[];
   c.port1.onmessage=e=>{
    const q=JSON.parse(e.data);
    const answer=r=>c.port1.postMessage(JSON.stringify({id:q.id,...r}));
    if(q.op==='chat'){
      const n=chats.push(q);
      return setTimeout(()=>answer(n===window.failAt?{error:'HTTP 429. Check quota or retry later.'}:{value:'unique-answer-'+n}),50);
    }
    answer({value:'saved'});
   };
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
  });
 });
 const click=s=>p.locator(s).first().click(),submit=()=>click('#editor button[type=submit]'),tab=v=>click('[data-view='+v+']');
 const start=async(mode,brief)=>{await tab('Chat');await click('#new');await p.selectOption('#who',mode);await p.fill('#prompt',brief);await click('#send')};
 const idle=()=>p.waitForFunction(()=>!run);
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 await p.evaluate(()=>openAgentMenu('scout'));await click('[data-guild-action=assign]');
 await p.fill('[name=title]','Inspect supplies');await submit();
 assert.equal(await p.evaluate(()=>db.tasks[0].agent),'scout');
 await p.evaluate(()=>openAgentMenu('scout'));await click('[data-guild-action=inspect]');
 assert.match(await p.innerText('dialog'),/Inspect supplies/);await click('#cancel');
 for(const [id,model] of [['scout','alpha'],['quill','beta']]){
  await p.evaluate(id=>openAgentMenu(id),id);await click('[data-guild-action=configure]');
  await p.fill('#agentModel',model);await submit();
 }
 await tab('Crew');await click('#activeFlow');await p.fill('#workflowName','Research');
 await click('[data-repeat="1"]');await click('[data-raise="2"]');await click('[data-delete="1"]');
 await click('#stepAdd');await p.locator('[name=step]').last().selectOption('forge');
 await click('[data-raise="3"]');await submit();await p.evaluate(()=>new Promise((resolve,reject)=>{
  const check=conn.transaction('state').objectStore('state').get('data');
  check.onsuccess=()=>JSON.stringify(check.result)===JSON.stringify(db)?resolve():reject(Error('Workspace save mismatch'));
  check.onerror=()=>reject(check.error);
 }));await p.reload();await p.waitForSelector('#space');
 assert.deepEqual(await p.evaluate(()=>activeWorkflow().steps.map(x=>x.agent)),['scout','quill','forge','agent']);
 assert.deepEqual(await p.evaluate(()=>{const w=activeWorkflow();w.steps.push({...w.steps[0]});try{return stages('council').map(s=>s.agent)}finally{w.steps.pop()}}),['quill','forge','agent','scout']);
 await start('team','Do not dispatch');await click('#cancel');assert.equal(await p.evaluate(()=>chats.length),0);
 await start('council','Compare');await p.check('#economy');await submit();
 await p.waitForFunction(()=>chats.length===4&&!run);
 const q=await p.evaluate(()=>chats);
 assert.deepEqual(q.slice(0,2).map(x=>[x.provider,x.model]),[['OpenRouter','alpha'],['OpenRouter','beta']]);
 assert(q.every(x=>x.maxTokens===512));assert(!JSON.stringify(q[1]).includes('unique-answer-1'));
 for(let i=1;i<=3;i++)assert(JSON.stringify(q[3]).includes('unique-answer-'+i));
 await start('team','Recover');await p.evaluate(()=>window.failAt=6);await submit();
 await p.waitForSelector('#resume');assert.equal(await p.evaluate(()=>chats.length),6);
 await p.evaluate(()=>new Promise((resolve,reject)=>{
  const check=conn.transaction('state').objectStore('state').get('data');
  check.onsuccess=()=>JSON.stringify(check.result)===JSON.stringify(db)?resolve():reject(Error('Workspace save mismatch'));
  check.onerror=()=>reject(check.error);
 }));await p.reload();await p.waitForSelector('#resume');await click('#resume');await submit();
 await p.waitForFunction(()=>chats.length===3&&!run);
 assert.equal(await p.evaluate(()=>chats[0].model),'beta');
 await start('audit','Check maths');await submit();await p.waitForFunction(()=>chats.length===4&&!run);
 assert.match(await p.evaluate(()=>chats[3].system),/audit/i);
 await start('team','Supervise');await p.selectOption('#delegation','supervised');await submit();
 await p.waitForSelector('#resume');await click('#resume');
 await click('#cancel');await idle();assert.equal(await p.evaluate(()=>chats.length),5);
 await tab('Station');await p.evaluate(()=>openAgentMenu('quill'));await click('#reviewStage');
 await p.waitForSelector('#resume');assert.equal(await p.evaluate(()=>chats.length),5);
 assert.deepEqual(errors,[]);console.log('PASS Station menu, persisted shared-provider overrides, workflow edits, Council isolation, budget, rate limit recovery across restart, Audit and approval gates');
 }catch(e){console.error(errors,await p.evaluate(()=>document.body.innerText.slice(-750)));throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
