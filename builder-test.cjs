const { chromium }=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.setDefaultTimeout(6000);
await p.route('**/room.html',r=>r.fulfill({body:'Station',contentType:'text/html'}));
await p.goto('http://127.0.0.1:8765/mobile.html');
await p.waitForSelector('#space');
const click=s=>p.locator(s).first().click(),tab=t=>click('[data-view='+t+']'),save=()=>click('#editor .primary');
await tab('Crew');await click('#pipeline');
assert(await p.evaluate(()=>document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1));
assert.equal(await p.locator('[name=step]').count(),3);
await click('[data-repeat="0"]');await click('[data-lower="1"]');await click('[data-delete="3"]');
await click('#stepAdd');
await p.locator('[name=step]').nth(3).selectOption('forge');
await p.locator('[name=instruction]').nth(3).fill('Check instructions');
await click('#flowCopy');await p.fill('#workflowName','My workflow');await click('[data-raise="3"]');
await save();
assert.deepEqual(await p.evaluate(()=>[db.workflows.length,activeWorkflow().name,activeWorkflow().steps.map(s=>s.agent),activeWorkflow().steps[2].instruction]),[2,'My workflow',['scout','quill','forge','scout'],'Check instructions']);
await click('#pipeline');await click('[data-delete="1"]');await click('#cancel');
assert.equal(await p.evaluate(()=>activeWorkflow().steps.length),4);
for(const [id,model] of [['scout','custom-1'],['quill','custom-2']]){
 await click('[data-edit='+id+']');await p.fill('#agentModel',model);

 await save();
}
await p.evaluate(()=>new Promise((resolve,reject)=>{
  const check=conn.transaction('state').objectStore('state').get('data');
  check.onsuccess=()=>JSON.stringify(check.result)===JSON.stringify(db)?resolve():reject(Error('Workspace save mismatch'));
  check.onerror=()=>reject(check.error);
 }));await p.reload();await p.waitForSelector('#space');await tab('Crew');
assert.deepEqual(await p.evaluate(()=>['scout','quill'].map(id=>resolveAgent(agent(id)).model)),['custom-1','custom-2']);
assert.equal(await p.evaluate(()=>activeWorkflow().name),'My workflow');
assert(await p.evaluate(()=>validate(JSON.parse(JSON.stringify(db))).workflows.length===2));
await p.evaluate(()=>db.provider='Gemini');
assert.equal(await p.evaluate(()=>resolveAgent(agent('scout')).model),'gemini-2.5-flash');
await click('[data-edit=scout]');await save();
await p.evaluate(()=>db.provider='OpenRouter');
assert.equal(await p.evaluate(()=>resolveAgent(agent('scout')).model),'custom-1');
await click('[data-edit=scout]');await click('#agentReset');await save();
assert.deepEqual(await p.evaluate(()=>['scout','quill'].map(id=>resolveAgent(agent(id)).model)),['openai/gpt-4o-mini','custom-2']);
await click('#activeFlow');await click('#flowNew');await p.fill('#workflowName','Draft');await click('#workflowChat');
assert.equal(await p.evaluate(()=>activeWorkflow().name),'Draft');
assert.equal(await p.evaluate(()=>activeWorkflow().steps.length),1);
assert.equal(await p.evaluate(()=>db.agent),'team');
assert.deepEqual(errors,[]);
console.log('PASS workflow duplicate, edit, cancel, activate and profile overrides across restart, provider changes and reset');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
