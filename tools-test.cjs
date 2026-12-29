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
    if(q.op==='listen'){
      if(window.noLocal&&!q.system)return answer({error:'LOCAL_UNAVAILABLE'});
      window.spoken=answer;
      return answer({delta:'one'});
    }
    if(q.op==='document')window.downloaded=q;
    if(q.op==='chat')window.chats.push(q);
    answer({value:'OK'});
   };
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
  });
 });
 const click=s=>p.locator(s).first().click(),tab=v=>click('[data-view='+v+']');
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 await p.evaluate(()=>openAgentMenu('scout'));
 await click('[data-treat="0"]');
 assert.equal(await p.textContent('#score0'),'100%');
 const test=await p.evaluate(async()=>{
  const result=[],random=Math.random,prior=stats(db,'scout').slice();
  const start=n=>{
   const v=stats(db,'scout'); v.fill(40);
   $('#pastime').value=String(n);document.querySelector('[data-treat="2"]').click();
   return document.querySelector('#careGame[open]');
  };
  try{
   const url='https://example.org/very/long/path/that/needs/shortening?q=3&x=4';
   const tmp=document.createElement('div');
   tmp.innerHTML=renderReply(url+' [Site](https://example.org) [bad](javascript:alert) '+String.fromCharCode(96)+url+String.fromCharCode(96));
   result.push(tmp.querySelectorAll('a').length,tmp.querySelector('a')?.href===url,tmp.querySelector('a')?.textContent.endsWith('…'),tmp.querySelector('code')?.textContent===url);
   const chess=start(0);
   chess.querySelector('[aria-label^="e2"]').click();chess.querySelector('[aria-label="e4"]').click();
   await new Promise(resolve=>setTimeout(resolve,550));
   result.push(chess.querySelectorAll('section button').length,!!chess.querySelector('[aria-label="e4 wp"]'));
   const forfeit=chess.querySelector("[aria-label=Forfeit]");
   if(forfeit?.textContent!=="Forfeit")throw Error("Missing Forfeit");
   forfeit.click();forfeit.click();
   if(chess.open||Math.round(stats(db,"scout")[2])!==75)throw Error("Forfeit should award 35 happiness once");
   const cancelled=start(2);cancelled.querySelector("[aria-label='Close activity']").click();
   if(Math.round(stats(db,"scout")[2])!==40)throw Error("Closing a story granted happiness");
   const reading=start(2);reading.querySelector('.moves button').click();result.push(Math.round(stats(db,'scout')[2]));
   Math.random=()=>0;
   const game=start(3);
   for(const axis of 'xxxzzzxxxzzzxxx'){
    const b=[...game.querySelectorAll('.moves button')].find(b=>b.textContent.endsWith(axis.toUpperCase()));if(b)b.click();
   }
   result.push(game.querySelector('[role=status]').textContent);game.close();
   for(let goal=0;goal<3;goal++){
    let step=0;Math.random=()=>step++===goal? (24-goal)/ (48-goal):0;
    const room=start(1);room.querySelectorAll('.moves button')[3].click();
    result.push(room.querySelector('[role=status]').textContent);
    room.querySelector('.moves button').click();result.push(stats(db,'scout').slice(1).map(Math.round));room.close();
   }
   return result;
  }finally{Math.random=random;stats(db,'scout').splice(0,3,...prior);save()}
 });
 console.log(test);
 assert.deepEqual(test,[2,true,true,true,64,true,75,'All three mechanisms fit!','Treasure · Full Happiness',[40,100],'Bed · Full Energy and +35 Happiness',[100,75],'Monster! No boost this time.',[40,40]]);
 await click('#cancel');
 assert.deepEqual(await p.evaluate(()=>{let v=[100,100,100];decay(v,60);return v.map(Math.round)}),[0,33,50]);
 await tab('Chat');await p.fill('#prompt','Keep');await click('.mic');
 await p.waitForFunction(()=>db.draft==='Keep one');
 await p.evaluate(()=>spoken({delta:'one two'}));
 await p.waitForFunction(()=>db.draft==='Keep one two');
 await p.fill('#prompt','Corrected');
 await p.evaluate(()=>spoken({value:'stale'}));
 await p.waitForFunction(()=>!dictation);
 assert.equal(await p.inputValue('#prompt'),'Corrected');
 await tab('Lounge');
 await p.evaluate(()=>{window.vol=[];window.noLocal=true;master={gain:{setTargetAtTime:v=>vol.push(v)}};innAudio={currentTime:1}});
 await click('.mic');await click('#voiceOnce');
 await p.waitForFunction(()=>document.querySelector('#topic').value==='one');
 await p.evaluate(()=>spoken({value:'one two'}));
 await p.waitForFunction(()=>!dictation);
 assert.deepEqual(await p.evaluate(()=>{master=innAudio=null;return [vol,db.innDraft,chats.length]}),[[.035,.32,.035,.32],'one two',0]);
 await click('#settings');await p.selectOption('#provider','OpenAI');
 await click('#probe');await p.waitForFunction(()=>document.querySelector('#outcome').textContent.includes('Connected'));
 assert.deepEqual(await p.evaluate(()=>chats.map(q=>[q.model,q.messages,q.maxTokens,q.system])),[['gpt-4o-mini',[{role:'user',content:'OK?'}],32,'Reply OK']]);
 await p.fill('#model','unknown');
 assert.equal(await p.textContent('#outcome'),'');
 assert.equal(await p.textContent('#price'),'Price unknown');
 assert.equal(await p.evaluate(()=>priceInfo('OpenAI','gpt-5.2-pro',true).split(' · ')[0]),'$$$ High');
 await click('#petCare');await tab('Station');await p.evaluate(()=>openAgentMenu('scout'));
 assert.equal(await p.locator('#care').count(),0);await click('#cancel');
 await tab('Chat');
 await p.evaluate(()=>{
  const items=[{user:true,text:'Give me hello.txt'},{text:'Here\n\x60\x60\x60txt\nhello world\n\x60\x60\x60'}];
  openFile(items,1);
 });
 assert.equal(await p.inputValue('[name=text]'),'hello world');
 assert.equal(await p.inputValue('[name=title]'),'hello.txt');
 await p.fill('[name=title]','guild.md');await p.fill('[name=text]','# Café\n\n- Tea');
 assert.equal(await p.textContent('#preview h1'),'Café');
 await click('#download');await p.waitForFunction(()=>window.downloaded);
 await click('#editor button[type=submit]');
 assert.deepEqual(await p.evaluate(()=>[db.files.length,downloaded.name,downloaded.text]),[1,"guild.md","# Café\n\n- Tea"]);
 await p.evaluate(()=>new Promise(resolve=>{const tx=conn.transaction("state","readonly");tx.objectStore("state").get("data");tx.oncomplete=()=>resolve(true)}));
 await p.reload();await p.waitForSelector('#space');
 assert.deepEqual(await p.evaluate(()=>[db.files[0].title,db.files[0].text,db.files[0].origin,Math.round(stats(db,'scout')[0])]),['guild.md','# Café\n\n- Tea','Chat',100]);
 assert.deepEqual(errors,[]);
 console.log('PASS Tools and Companions');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
