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
    if(q.op==='generate'){(window.images??=[]).push(q);return answer({error:'Provider rejected size'});}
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
 await p.evaluate(()=>imageForm());await p.selectOption('#artSize','custom');await p.fill('[name=width]','100');await p.fill('[name=height]','100');await p.fill('[name=prompt]','landscape');
 await p.selectOption('#imageStyle','Custom');await p.fill('#customStyle','ink');await submit();
 await p.waitForFunction(()=>document.querySelector('#artResult').textContent==='Provider rejected size');
 assert.deepEqual(await p.evaluate(()=>images.map(q=>q.size)),['100x100']);
 assert.equal(await p.isVisible('#customWarning'),true);
 await p.selectOption('#artModel','OpenAI');await p.selectOption('#artSize','1536x1024');assert.equal(await p.inputValue('[name=width]'),'1536');
 await click('#cancel');
 await tab('Lounge');
 await p.fill('#topic','Hello');await p.press('#topic','Shift+Enter');await p.type('#topic','again');await p.press('#topic','Enter');
 await p.press('#topic','Enter');
 assert.equal(await p.evaluate(()=>db.lounge.filter(m=>m.text==='Hello\nagain').length),1);
 assert.equal(await p.inputValue('#topic'),'');
 await click('#innModels');assert.equal(await p.inputValue('#localWait'),'300');await p.fill('#localWait','420');await submit();
 assert.equal(await p.evaluate(()=>db.innTimeout),420);
 assert.deepEqual(errors,[]);
 console.log('PASS Connected Guild routing, tap-through, preferences, recruits, sound and upgrade');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
