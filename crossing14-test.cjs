const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 await p.evaluate(()=>document.querySelector('#welcome')?.remove());
 await p.frameLocator('#space').locator('canvas').waitFor();
 const f=p.frames().find(f=>f.url().endsWith('room.html'));
 assert(f,'Guild room iframe did not load');
 await f.waitForFunction(()=>typeof cast!=='undefined'&&cast.length>=2&&cast[0].rect);
 const scout=p.locator('#stationRoster [data-chat=scout]');
 const r=await scout.boundingBox(),x=r.x+10,y=r.y+15;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+18,y);await p.waitForTimeout(550);await p.mouse.up();
 assert(await p.evaluate(()=>!modal.open&&view==='Station'));
 const client=await p.context().newCDPSession(p);
 const touch=(type)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 await touch('touchStart');await p.waitForSelector('#care');await touch('touchEnd');
 assert.equal(await p.locator('#care').getAttribute('data-id'),'scout');
 assert(await f.evaluate(()=>graphics.selected.id==='scout'&&Math.abs(dx+graphics.selected.x*scale*zoom)<1));
 await p.evaluate(()=>modal.close());await scout.tap();await p.waitForFunction(()=>view==='Chat'&&db.agent==='scout');
 await p.goto('http://127.0.0.1:8765/room.html');await p.selectOption('select','spire');
 await p.waitForFunction(()=>willowArt.hall?.naturalWidth&&!dirty);
 await p.evaluate(()=>{
  setCrew([{id:'scout',name:'Scout'}]);props=[];estate=Estate.make([Estate.hall,{i:0,j:-1}],false,props);
  zoom=2.35;framePoint({x:0,y:-380});cinematic(true);
 });
 for(const pos of [-430,-310,-235,-158,-235,-310,-430]){
  await p.evaluate(y=>{Object.assign(cast[0],{x:0,y,wait:100,goal:null});invalidate()},pos);
  await p.waitForFunction(()=>!dirty);
  assert.equal(await p.evaluate(()=>gateLayers().length),pos>=-420&&pos< -165?1:0);
  if([-310,-235,-158].includes(pos))await p.screenshot({path:'tmp/arch'+pos+'.png'})
 }
 assert.deepEqual(errors,[]);console.log('PASS tap, drag cancellation, touch hold, camera focus and two-way arch depth');
 }finally{await b.close()}
})()
