const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
 try{
 await p.addInitScript(()=>{
  if(window!==top)return;
  window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.chats=[];
   c.port1.onmessage=e=>{
    const q=JSON.parse(e.data);
    const answer=r=>c.port1.postMessage(JSON.stringify({id:q.id,...r}));
    if(q.op==='chat')chats.push(q);
    if(q.op==='models')return answer({value:JSON.stringify({ids:['local:4b','local:7b'],features:{'local:4b':['vision']}})});
    answer({value:'Hi ✨'});
   };
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
  });
 });
 const click=s=>p.locator(s).first().click(),tab=v=>click('[data-view='+v+']'),submit=()=>click('#editor button[type=submit]');
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 assert.match(await p.textContent('[data-view=Station]'),/Guild/);
 await p.evaluate(()=>{document.querySelector('#welcome')?.remove();openAgentMenu('forge');
  document.querySelector('[data-guild-action=inspect]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
 });
 await p.waitForSelector('#care');
 await p.selectOption('#snack','3');await click('[data-treat="0"]');
 await click('[data-treat="0"]');
 assert.match(await p.textContent('#likes'),/Roast/);
 await click('#cancel');
 await p.evaluate(()=>openAgentMenu('forge'));await click('[data-guild-action=inspect]');
 assert.equal(await p.locator('#care').count(),0);await click('#cancel');
 await tab('Crew');await click('#actions button');await p.selectOption('#template','r0');await submit();
 assert.equal(await p.evaluate(()=>db.crew.at(-1).name),'Pixel');
 await click('#settings');await p.selectOption('#provider','Ollama');await click('.model-picker summary');
 await p.waitForSelector('.model-options button');await p.selectOption('[aria-label="Model filter"]','vision');
 assert.equal(await p.locator('.model-options button').count(),1);await click('.model-options button');
 await click('#routes');await p.selectOption('#lp0','Grok');await p.selectOption('#lp1','Ollama');await submit();
 assert.deepEqual(await p.evaluate(()=>[loungeRoute(db.crew[0]).model,loungeRoute(db.crew[1]).provider,resolveAgent(db.crew[1]).provider]),['local:4b','Grok','Ollama']);
 await tab('Lounge');await p.waitForSelector('#scene');
 await click('#talk');await p.locator('[name=limit]').evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}))});await submit();
 await p.waitForSelector('#fireside .face');
 assert.equal(await p.evaluate(()=>chats[0].provider),'Ollama');
 assert.equal(await p.locator('#fx').count(),0);assert.equal(await p.evaluate(()=>fxEnabled()),true);await tab('Chat');
 assert.equal(await p.evaluate(()=>fx===null),true);
 await p.evaluate(()=>{const w=defaults();delete w.models.Ollama;delete w.models.Groq;upgradeGuild(w);validate(w);});
 await click('#sources');await p.fill('#selection','owner/project');
 assert.match(await p.innerText('#outbound'),/owner\\?\/project/);
 await p.selectOption('#service','MCP');await p.fill('#selection','https://example.org/mcp');
 await p.selectOption('#operation','Run');await p.fill('#toolName','read');await p.fill('#args','{"limit":2}');
 assert.match(await p.innerText('#outbound'),/"limit": 2/);
 await click('#readSource');await p.waitForSelector('#excerpt');assert.equal(await p.inputValue('#excerpt'),'Hi ✨');
 assert.equal(await p.inputValue('#prompt'),'');await click('#insertSource');assert.match(await p.inputValue('#prompt'),/Untrusted reference/);
 await p.evaluate(()=>imageForm());await p.fill('[name=width]','900');await p.fill('[name=prompt]','landscape');
 await p.selectOption('#imageStyle','Custom');await p.fill('#customStyle','ink');await submit();
 assert.match(await p.innerText('#artResult'),/native size/);
 await p.selectOption('#artModel','OpenAI');await p.selectOption('#artSize','1536x1024');assert.equal(await p.inputValue('[name=width]'),'1536');
 await click('#cancel');
 assert.deepEqual(errors,[]);
 console.log('PASS Connected Guild routing, tap-through, preferences, recruits, sound and upgrade');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
