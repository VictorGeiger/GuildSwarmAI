const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:384,height:624},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.addInitScript(()=>{window.taps=[];window.openAgentMenu=id=>window.taps.push(id)});
  await p.goto('http://127.0.0.1:'+(process.env.STATION_PORT||8765)+'/room.html');
  await p.waitForFunction(()=>Object.keys(images).length===4&&cast[0].rect);
  const at=async()=>{const r=await p.locator('#members button').first().boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
  const [x,y]=await at();
  await p.touchscreen.tap(x,y);
  assert.deepEqual(await p.evaluate(()=>taps),['agent']);
  await p.mouse.move(x,y);await p.mouse.down();await p.waitForFunction(()=>held!==null);
  await p.mouse.move(x+38,y);await p.mouse.up();await p.waitForFunction(()=>held===null&&cast[0].x>-90);
  await p.evaluate(()=>signal('agent.run.approval',{agentId:'agent',runId:'42'}));
  for(let i=0;i<8;i++){
   await p.selectOption('select',{index:i});
   await p.waitForFunction(()=>!dirty);
   if(i<3)await p.screenshot({path:"tmp/station-"+i+".png"});
   assert.equal(await p.evaluate(()=>jobs.get('agent').text),'Approval');
  }
  await p.evaluate(()=>signal('agent.run.end',{agentId:'agent',runId:'42'}));
  assert.equal(await p.evaluate(()=>jobs.size),0);
  const client=await p.context().newCDPSession(p);
  const touch=(type,...points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((x,id)=>({x,y:250,id}))});
  await touch('touchStart',130,255);await touch('touchMove',70,315);await touch('touchEnd');
  await p.waitForFunction(()=>zoom>1.4);
  await touch('touchStart',60,310);await touch('touchMove',155,215);await touch('touchEnd');
  assert.deepEqual(await p.evaluate(()=>[zoom,dx,dy]),[1,0,0]);
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');await p.locator('#sound').click();await p.reload();
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  await p.evaluate(()=>setActive(false));
  assert.equal(await p.evaluate(()=>frame),0);
  assert.deepEqual(errors,[]);console.log('PASS Station art, gestures, menu, approval state, audio preference, hidden pause');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
