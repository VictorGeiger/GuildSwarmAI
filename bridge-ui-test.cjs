const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:780}});
  p.setDefaultTimeout(5000);
  const errors=[];p.on('pageerror',err=>errors.push(err.message));
  await p.goto('http://127.0.0.1:8765/mobile.html');
  await p.waitForSelector('#space');
  await p.waitForFunction(()=>room.contentWindow.cinematic);
  await p.evaluate(()=>document.querySelector('#welcome')?.remove());
  await p.click('[aria-label="Cinematic mode"]');await p.click('#exitCinema');
  await p.evaluate(()=>{go('Crew');member({...legendary.at(-1)})});
  const look=()=>p.locator('[name=artLook]').inputValue();
  const initial=await look();
  await p.click('[aria-label="Next artwork"]');assert.notEqual(await look(),initial);
  await p.click('[aria-label="Previous artwork"]');assert.equal(await look(),initial);
  await p.click('#cancel');
  await p.evaluate(()=>go('Tasks'));
  await p.click('#routines');await p.click('#newDaily');
  await p.fill('[name=prompt]','Review the morning brief');
  await p.click('#editor [type=submit]');
  assert.deepEqual(await p.evaluate(()=>{
   const before=db.tasks.length,r=db.routines[0];
   const now=new Date(2030,5,11,12,0);r.next=+now-9999999;
   checkRoutines(now);checkRoutines(now);
   routineChange('pause',r);checkRoutines(new Date(2030,5,12,12,0));
   return [db.tasks.length-before,db.tasks[0].text,cleanControl('[APPROVAL_REQ',true),cleanControl('[APPROVAL_REQUIRED] Continue?')];
  }),[1,'Review the morning brief','','Continue?']);
  await p.evaluate(()=>go('Settings'));await p.waitForSelector('#autoUpdate',{state:'attached'});
  await p.evaluate(()=>go('Lounge'));await p.click('[aria-label="Cinematic mode"]');
  await p.keyboard.press('Escape');await p.waitForSelector('#exitCinema',{state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('PASS cinematic exits, Ada artwork arrows, daily catch-up and pause, approval filtering, update controls');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
