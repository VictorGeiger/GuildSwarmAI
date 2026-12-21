const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
 try{
 await p.addInitScript(()=>{
  if(window!==top)return;
  window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.chats=[];window.ops=[];
   c.port1.onmessage=e=>{
    const q=JSON.parse(e.data);ops.push(q.op);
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
 await p.evaluate(()=>document.querySelector('#welcome')?.remove());
 await tab('Crew');await click('#patterns');
 assert.equal(await p.locator('[data-use]').count(),11);
 await click('[data-info="10"]');await click('#learn');await p.waitForFunction(()=>ops.includes('learn'));
 assert.equal(await p.evaluate(()=>db.crew.length),4);
 await click('#backList');await click('[data-use="0"]');await click('#cancel');
 assert.equal(await p.evaluate(()=>db.crew.length),4);
 for(let i=0;i<11;i++){
  await click('#patterns');await click('[data-use="'+i+'"]');await submit();
 }
 assert.deepEqual(await p.evaluate(()=>[db.crew.length,new Set(db.crew.map(skin)).size,chats.length,activeWorkflow().steps[0].pause]),[9,9,0,true]);
 await click('[data-edit=forge]');await click('#remove');await submit();
 assert.equal(await p.evaluate(()=>validate(structuredClone(db)).crew.length),8);
 await click('#patterns');await click('[data-use="2"]');await submit();
 assert.deepEqual(await p.evaluate(()=>[db.crew.length,auditor().name,activeWorkflow().steps[2].pause]),[9,'Forge',true]);
 await click('#settings');await click('#login');await submit();
 await p.waitForFunction(()=>ops.includes('routerLogin'));
 await p.evaluate(()=>{initWorkspace(db);db.notes.push({id:uid(),title:'Budget',text:'PrivateItem'});db.lounge.push({name:'Nova',text:'EarlierBreak'});save()});
 await tab('Lounge');await click('#talk');
 assert.equal(await p.locator('input[type=range]').count(),6);
 await p.evaluate(()=>{const f=$('#editor').elements;f.limit.value=1;f.endless.checked=true;f.leave.checked=false;f.nick.value='Rook'});
 await submit();await p.waitForSelector('#stay');
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(chats)),/EarlierBreak|PrivateItem/);
 assert.match(await p.evaluate(()=>chats[0].system),/Rook/);
 await tab('Notes');await tab('Lounge');await click('#stay');await p.waitForFunction(()=>chats.length===2);
 assert.match(await p.evaluate(()=>JSON.stringify(chats[1])),/Hi ✨/);
 await click('#retire');await click('#talk');await p.evaluate(()=>{const f=$('#editor').elements;f.note.checked=true;f.limit.value=2;f.delay.value=1});
 await submit();await tab('Tasks');await p.waitForFunction(()=>chats.length===4);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(chats[2])),/Hi ✨|EarlierBreak/);
 assert.match(await p.evaluate(()=>JSON.stringify(chats[2])),/PrivateItem/);
 await tab('Chat');await p.selectOption('#who','agent');await p.fill('#prompt','back to work');await click('#send');
 await p.waitForFunction(()=>chats.length===5&&!run);
 assert.equal(await p.evaluate(()=>!!(round||social)),false);
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(chats.at(-1))),/PrivateItem|EarlierBreak/);
 await click('#project');await click('#findAll');await p.fill('#query','PrivateItem');await click('.hit');await click('#cancel');
 assert.deepEqual(await p.evaluate(()=>['x.csv','x.html','x.json'].map(t=>fileName(t))),['x.csv','x.html','x.json']);
 await p.evaluate(()=>saveFile('<img src=x onerror="alert(1)">','Chat','article.html'));
 assert.equal(await p.locator('#preview img').count(),0);await click('#cancel');
 await p.evaluate(()=>saveFile('name,value\n"one, two",=1+2','Chat','report.csv'));
 await click('#safeText');assert.match(await p.inputValue('[name=text]'),/'=1/);
 await click('#cancel');
 const art=await p.evaluate(()=>['spire','forest','forge'].map(theme=>{
  const refs=new Set();
  for(let i=0;i<9;i++){
   const el=document.createElement('canvas');el.width=el.height=48;
   drawCompanion(el.getContext('2d'),theme,i,0,0,48);refs.add(el.toDataURL());
  }
  return refs.size;
 }));
 assert.deepEqual(art,[9,9,9]);
 await tab('Chat');await click('#new');await p.selectOption('#who','team');
 await p.fill('#prompt','Build a clock.');await click('#send');await submit();
 await p.waitForFunction(()=>!run&&thread()?.checkpoint?.next===3);
 assert.equal(await p.evaluate(()=>chats.length),8);
 assert.equal(await p.evaluate(()=>thread().checkpoint.reason),'Approval needed');
 assert.deepEqual(errors,[]);
 console.log('PASS Living Tavern, 27 sprites, eleven workflows, recruitment, approvals, project search, files, fresh breaks, notes and routing');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
