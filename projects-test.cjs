const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
 try{
 await p.addInitScript(()=>{
  if(window!==top)return;
  window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.chats=[];window.actions=[];
   c.port1.onmessage=e=>{
    const q=JSON.parse(e.data);
    actions.push(q);
    const answer=r=>c.port1.postMessage(JSON.stringify({id:q.id,...r}));
    if(q.op==='folderDisconnect'&&window.failDisconnect)return answer({error:'Unavailable'});
    if(q.op==='chat'){
      const n=chats.push(q);
      return setTimeout(()=>answer(n===window.failAt?{error:'HTTP 429. Check quota or retry later.'}:{value:'unique-answer-'+n}),50);
    }
    answer({value:q.op==="image"?"data:image/jpeg;base64,AAAA":"saved"});
   };
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
  });
 });
 const click=s=>p.locator(s).first().click(),submit=()=>click('#editor button[type=submit]'),tab=v=>click('[data-view='+v+']');
 const start=async(mode,brief)=>{await tab('Chat');await click('#new');await p.selectOption('#who',mode);await p.fill('#prompt',brief);await click('#send')};
 const idle=()=>p.waitForFunction(()=>!run);
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 const result=await p.evaluate(()=>{
  const full=Array.from({length:2000},(_,i)=>'word'+i).join(' '),fence=String.fromCharCode(96).repeat(3);
  const reply={text:full+'\n\n'+fence+'file:essay.md\nShort overview\n'+fence};
  const items=[{user:true,text:'Write a long essay'},reply],raw=reply.text;
  const html=attachmentView(reply,1,items);
  openFile(items,1);
  const same=$('#editor [name=text]').value===full;
  $('#cancel').click();
  items[0].text='Export the summary as essay.md';
  return [same,html.includes('Short overview'),!html.includes('word1999'),reply.text===raw,
   attachment(reply,1,items).text,attachmentView({text:full},0,[]).includes('word1999')];
 });
 assert.deepEqual(result,[true,true,true,true,'Short overview',true]);
 await click('#project');
 await p.fill('[name=memory]','Private pineapple');
 await p.check('[name=share]');await submit();
 await start('agent','one');await idle();
 assert.match(await p.evaluate(()=>chats[0].system),/Private pineapple/);
 await click('[data-file="1"]');await submit();
 await click('#project');await click('#createProject');await p.fill('[name=project]','Studio');await submit();
 assert.deepEqual(await p.evaluate(()=>[db.project,db.files.length,db.threads.length]),['Studio',0,0]);
 await start('team','two');await p.check('#singleStage');await submit();await idle();
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(chats[1])),/pineapple/);
 await p.fill('#prompt','Use British spelling');await click('#resume');
 assert.equal(await p.inputValue('[name=note]'),'Use British spelling');
 await p.check('[name=all]');await submit();await idle();
 assert.equal(await p.evaluate(()=>chats.slice(-2).every(x=>x.system.includes('British spelling'))),true);
 await click('#history');assert.match(await p.innerText('#results'),/Scout.*Quill.*Nova/);await click('#cancel');
 await tab('Lounge');await p.fill('#topic','Social only');await click('#join');await click('#talk');
 assert.equal(await p.evaluate(()=>chats.length),4);
 await submit();await p.waitForFunction(()=>db.lounge.length===2);await click('#talk');
 await click('#talk');await p.locator('[name=limit]').evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}))});await p.check('[name=endless]');
 await click('#shuffle');await submit();await p.waitForSelector('#stay');
 assert.equal(await p.evaluate(()=>chats.length),6);
 await click('#retire');assert.equal(await p.evaluate(()=>tunes()),true);await click('#music');assert.equal(await p.getAttribute('#music','aria-pressed'),'false');
 await tab('Chat');assert.equal(await p.evaluate(()=>innAudio===null),true);
 await click('#new');await p.selectOption('#who','agent');await click('#photo');
 await p.waitForSelector('#photo img');await p.fill('#prompt','Image test');await click('#send');
 await p.fill('[name=route0]','text-only');await submit();
 assert.equal(await p.evaluate(()=>chats.length),6);
 await p.fill('[name=route0]','openai/gpt-4o-mini');await submit();await idle();
 assert.equal(await p.evaluate(()=>chats.at(-1).messages[0].content[1].type),'image_url');
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(chats.at(-1))),/Social only/);
 await p.reload();await p.waitForSelector('#project:not([disabled])');await p.waitForFunction(()=>db.project==='Studio');
 await click('#project');await click('[data-switch="0"]');
 assert.equal(await p.evaluate(()=>validate(structuredClone(db)).files[0].text),'unique-answer-1');
 await tab('Station');const room=p.frameLocator('#space');await room.locator('#decor').click();
 assert.ok(await room.locator('dialog button').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
 await room.locator('#expand').click();await room.locator('#decor').click();await room.locator('#decor').click();await room.locator('[data-add="0"]').click();
 assert.equal(await room.locator('canvas').evaluate(()=>wide&&props.length===11),true);
 await room.locator('select').selectOption({index:1});
 await click('#project');await click('[data-switch="0"]');await tab('Station');
 assert.equal(await room.locator('canvas').evaluate(()=>wide),false);
 await click('#project');await click('[data-switch="0"]');await tab('Station');
 assert.equal(await room.locator('canvas').evaluate(()=>kind===styles[1][1]),true);
 await room.locator('select').selectOption({index:0});
 assert.equal(await room.locator('canvas').evaluate(()=>wide&&props.length===11),true);
 await tab('Chat');
 const ids=await p.evaluate(()=>{
  const other=db.others[0];
  db.folderName=other.folderName='Shared';db.folderWrite=other.folderWrite=true;
  db.routines=[{id:uid(),prompt:'Removed',hour:1,minute:1,next:Date.now()+60000}];
  for(const w of [db,other])localStorage.setItem(accessKey13(w),'stored');
  save();
  return [db.workspaceId,other.workspaceId]
 });
 await click('#project');
 assert.equal(await p.evaluate(()=>{run={};$('#deleteProject').click();run=null;return !!$('#deleteProject')}),true);
 await click('#deleteProject');
 const confirm='[name=confirmName]';
 await p.fill(confirm,'Studio');
 assert.ok(await p.isDisabled('#editor [type=submit]'));
 await click('#cancel');
 assert.equal(await p.evaluate(()=>actions.some(q=>q.op==='folderDisconnect')),false);
 await click('#project');await click('#deleteProject');await click('#exportBeforeDelete');
 await p.waitForFunction(()=>actions.some(q=>q.op==='document'));
 const backup=await p.evaluate(()=>JSON.parse(actions.find(q=>q.op==='document').text));
 assert.equal(backup.workspaceId,ids[0]);assert.equal(backup.others.length,0);
 await p.fill(confirm,'Home');await p.evaluate(()=>window.failDisconnect=true);await submit();
 await p.waitForFunction(()=>$('#deleteStatus')?.textContent.includes('retained'));
 assert.equal(await p.evaluate(()=>db.workspaceId),ids[0]);
 await p.evaluate(()=>window.failDisconnect=false);await submit();
 await p.waitForFunction(()=>!modal.open&&db.project==='Studio');
 assert.deepEqual(await p.evaluate(()=>[db.workspaceId,db.folderName,db.folderWrite,db.others.length,
  actions.filter(q=>['folderDisconnect','clearSources'].includes(q.op)).every(q=>q.workspaceId!==db.workspaceId)]),[ids[1],'Shared',true,0,true]);
 assert.deepEqual(await p.evaluate(old=>[localStorage.getItem('guild.permissions.1.'+old),localStorage.getItem(accessKey13(db)),localStorage.getItem('guild.shared.layout.')],ids[0]),[null,'stored',null]);
 await p.reload();await p.waitForFunction(()=>db.project==='Studio');
 assert.equal(await p.evaluate(()=>!!db.routines?.length),false);
 await require('./verify-store.cjs')(p);
 await click('#project');await click('#deleteProject');await p.fill(confirm,'Studio');await submit();
 await p.waitForFunction(()=>!modal.open&&db.project==='Home');
 await p.reload();await p.waitForFunction(()=>careReady&&db.project==='Home');
 assert.deepEqual(await p.evaluate(ids=>[ids.includes(db.workspaceId),db.others.length,db.files.length,db.threads.length,!!db.folderName],ids),[false,0,0,0,false]);
 const keys=await p.evaluate(()=>new Promise(resolve=>{const req=conn.transaction("state").objectStore("state").getAllKeys();req.onsuccess=()=>resolve(req.result)}));
 assert.equal(keys.length,3);assert.ok(keys.every(k=>ids.every(id=>!k.includes(id))));
 console.log('PASS project deletion, cancel, export, busy guard, disconnect failure, scoped cleanup and last project restart');
 assert.deepEqual(errors,[]);console.log('PASS project isolation, approvals, history, lounge, image, backup and floor');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
