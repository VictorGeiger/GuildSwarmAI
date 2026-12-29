'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:375,height:680}});p.setDefaultTimeout(9000);
  const errors=[];p.on('pageerror',e=>errors.push(e.stack));
  await p.route('**/room.html',r=>r.fulfill({body:'Station',contentType:'text/html'}));
  await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
  await p.evaluate(()=>{
   $('#welcome')?.remove();port={};
   newChat('agent','Delegate to Scout to search the web for tablets. Then delegate to Quill to write the report. Save it in the project folder.');
   db.folderName='fixture';db.folderWrite=true;db.folderSearch=false;
   configure13();for(const x of document.querySelectorAll('#editor select[name^=skill]'))x.value='full';
   $('#editor').requestSubmit();
   native=async op=>{
    if(op==='chat')return JSON.stringify({reply13:JSON.stringify({tool:'web.search',args:{query:'tablets'}}),usage:{cost:0.01}});
    if(op==='research')throw Error('RESEARCH 429 1');
    return 'saved'
   };
   send();
  });
  await p.waitForSelector('#resume');
  assert.match(await p.innerText('.checkpoint'),/Scout · web.search · DuckDuckGo HTTP 429/);
  await p.evaluate(()=>new Promise(resolve=>save(resolve)));
  await p.reload();await p.waitForSelector('#resume');
  await p.evaluate(()=>{
   $('#welcome')?.remove();port={};window.events=[];
   const replies=['Tablet evidence',JSON.stringify({tool:'fs.write',args:{name:'report.md',text:'Report'}}),'Report saved','Finished'];
   native=async(op,q)=>{
    if(op==='chat'){events.push(q.system.split('\n')[0]);return JSON.stringify({reply13:replies.shift(),usage:{cost:0.01}})}
    if(op==='research'){events.push(q.route);return '<a class="result__a" href="https://example.com/a">Tablet</a>'}
    if(op==='folderWrite'){events.push(q.name);return '{}'}
    return 'saved'
   };
  });
  await p.waitForFunction(()=>Date.now()>thread().checkpoint.tool14.cooldown.duck);
  await p.click('#resume');await p.click('#editor button[type=submit]');
  await p.waitForFunction(()=>!run&&!thread().checkpoint);
  const events=await p.evaluate(()=>window.events);
  assert.deepEqual(events.slice(0,5),['duck','Scout','Quill','report.md','Quill']);
  assert.match(events[5],/^You are Nova/);assert.equal(events.length,6);
  assert.match(await p.evaluate(()=>thread().messages[0].usage),/5 calls attempted.*0.050000/);
  assert.deepEqual(errors,[]);
  console.log('PASS Solo research pause, reload, same specialist resume, cost accounting and single report write');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
