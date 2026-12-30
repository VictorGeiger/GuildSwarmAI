const assert=require('node:assert/strict'),Estate=require('./mobile/assets/web/estate.js');
const {chromium}=require('playwright');
function routingTests(){
 const rooms=[Estate.hall,...Estate.directions.map(d=>Estate.neighbour(Estate.hall,d)),{i:1,j:1}];
 assert(Estate.connected(rooms));assert(!Estate.connected([...rooms,rooms[1]]));assert(!Estate.connected([Estate.hall,{i:0,j:2}]));
 assert(!Estate.connected([{i:0,j:'0'}]));
 for(const wide of [false,true]){
  const obstacles=[{x:100,y:0},{x:-108,y:0},{x:0,y:-90}];
  const e=Estate.make(rooms,wide,obstacles);
  for(const from of rooms)for(const to of rooms){
   let a=e.center(from);const b=e.center(to),path=e.route(a,b);
   assert(path,'Unreachable '+Estate.name(from)+' → '+Estate.name(to));
   for(const p of path){
    const n=Math.ceil(Estate.distance(a,p)/2);
    for(let i=1;i<=n;i++){
     const pos={x:a.x+(p.x-a.x)*i/n,y:a.y+(p.y-a.y)*i/n};
     assert(e.inside(pos));assert(obstacles.every(o=>Estate.distance(o,pos)>37))
    }
    a=p
   }
   assert.deepEqual(a,b)
  }
  assert(e.doorBlocked({x:223*e.k,y:0}));
  assert(!e.floor({x:325*e.k,y:0}));assert(e.inside({x:325*e.k,y:0}));
  assert(!e.inside({x:325*e.k,y:65}));
  assert.equal(e.route(e.center(rooms[1]),obstacles[0]),null)
 }
 console.log('PASS 72 room routes and obstacle, connectivity and entrance checks')
}
async function uiTests(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:740},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.stationBook=()=>window.book??={layout:null,stored:[]};window.save=()=>{};
   window.poolPoints=()=>0;window.careTarget=()=>-1;
   window.recover=()=>{window.uses=(window.uses||0)+1;return true};
  });
  await p.goto('http://127.0.0.1:'+(process.env.STATION_PORT||8765)+'/room.html');
  await p.waitForFunction(()=>cast[0].rect);
  const button=name=>p.getByRole('button',{name,exact:true});
  const click=async name=>button(name).click();
  await p.evaluate(()=>{
   localStorage.setItem(layoutKey(),JSON.stringify({props:[{type:'bed',uses:2,refills:3,x:90,y:65,size:66}],wide:false}));loadLayout()
  });
  assert.deepEqual(await p.evaluate(()=>[estate.rooms.length,props[0].uses,props[0].refills]),[1,2,3]);
  await p.click('#decor');await p.click('#rooms');await click('East');
  await click('Add room');await p.click('#done');await p.click('#decor');
  await p.waitForFunction(()=>!dirty);
  assert.deepEqual(await p.evaluate(()=>[estate.rooms.length,roomInView().i]),[2,1]);
  await p.click('#decor');await p.click('#rooms');await click('West');
  assert(await button('Add room').isDisabled());
  await click('East');await click('Add room');await p.click('#done');await p.click('#decor');
  assert(await p.evaluate(()=>!!planEdit(estate.rooms[1],Estate.hall,'remove').error));
  await p.click('#goHall');
  assert.deepEqual(await p.evaluate(()=>[dx,dy,zoom]),[0,0,1]);
  await p.evaluate(()=>{cast[0].goal={x:1510,y:50};wake()});
  await p.waitForFunction(()=>cast[0].x===1510&&cast[0].button.hidden);
  await p.click('#locator');await p.locator('.find-agent').first().click();
  assert.deepEqual(await p.evaluate(()=>[roomInView().i,Math.round(-dx/scale),Math.round(-dy/scale)]),[2,1510,50]);
  await p.click('#decor');await p.click('[data-add="0"]');await p.click('#decor');
  assert.equal(await p.evaluate(()=>estate.at(props.at(-1)).i),2);
  await p.selectOption('nav select','spire');
  assert.deepEqual(await p.evaluate(()=>[estate.rooms.length,props[0].refills,estate.at(props[1]).i]),[3,3,2]);
  await p.click('#decor');await p.click('#expand');await p.click('#decor');
  assert.deepEqual(await p.evaluate(()=>[wide,estate.at(cast[0]).i,estate.at(props[1]).i]),[true,2,2]);
  await p.reload();await p.waitForFunction(()=>cast[0].rect);
  assert.deepEqual(await p.evaluate(()=>[estate.rooms.length,wide,estate.at(props[1]).i]),[3,true,2]);
  await p.evaluate(()=>{
   Object.assign(cast[0],estate.center(estate.rooms[2]));
   const plan=planEdit(estate.rooms[2],{i:0,j:1},'move');if(plan.error)throw Error(plan.error);commitEdit(plan)
  });
  assert.deepEqual(await p.evaluate(()=>[estate.at(cast[0]).j,estate.at(props[1]).j]),[1,1]);
  await p.click('#decor');await p.click('#rooms');await p.getByLabel('Room action').selectOption('remove');
  await click('Cancel');assert.equal(await p.evaluate(()=>estate.rooms.length),3);
  await p.click('#rooms');await p.getByLabel('Room action').selectOption('remove');await click('Confirm removal');
  assert.deepEqual(await p.evaluate(()=>[estate.rooms.length,inventory.length,estate.at(cast[0]).j]),[2,1,0]);
  await p.click('[data-add="lamp"]');await p.click('#decor');assert.equal(await p.evaluate(()=>inventory.length),0);
  await p.evaluate(()=>{
   const r=estate.rooms[1],center=estate.center(r);
   props.push({type:'basket',size:66,uses:2,refills:4,...center});
   window.careTarget=id=>id===cast[0].id?0:-1;cast[0].wait=0;wake()
  });
  await p.waitForFunction(()=>cast[0].visit?.finish&&cast[0].button.hidden);
  await p.evaluate(()=>{cast[0].visit.finish=1;wake()});
  await p.waitForFunction(()=>window.uses===1);
  await p.evaluate(()=>{window.careTarget=()=>-1;commitEdit(planEdit(estate.rooms[1],Estate.hall,'remove'))});
  assert.deepEqual(await p.evaluate(()=>[window.uses,book.stored[0].uses,book.stored[0].refills]),[1,1,4]);
  // Fit long and completely filled estates at narrow and landscape viewports.
  for(const grid of [Array.from({length:12},(_,i)=>({i,j:0})),Array.from({length:81},(_,n)=>({i:n%9-4,j:Math.floor(n/9)-4}))]){
   await p.evaluate(rooms=>{estate=Estate.make(rooms,wide,props);invalidate()},grid);
   for(const size of [{width:390,height:740},{width:740,height:390}]){
    await p.setViewportSize(size);await p.waitForFunction(({width,height})=>W===width&&H<=height,size);
    await p.click('#fitEstate');
    assert(await p.evaluate(()=>{const b=estateBounds(),z=scale*zoom;return zoom<.5&&W/2+dx+b.left*z>=8&&W/2+dx+b.right*z<=W-8&&H/2+dy+b.top*z>=55&&H/2+dy+b.bottom*z<=H-55}));
    await p.click('#goHall');assert.deepEqual(await p.evaluate(()=>[dx,dy,zoom]),[0,0,1])
   }
  }
  for(const theme of ['forest','spire','forge','snow','sea','flower','gear','cosmos']){
   await p.selectOption('nav select',theme);
   await p.evaluate(()=>{furnishingArt({type:'basket',uses:0,size:66})});
   await p.waitForFunction(()=>{const s=furnishingSheets[styles.findIndex(s=>s[1]===kind)>>1];return s?.naturalWidth===768});
   assert(await p.evaluate(()=>['basket','bed','hearth'].every(type=>furnishingName(type)!==type)&&furnishingArt({type:'hearth',uses:0,size:66})))
  }
  assert.deepEqual(errors,[]);console.log('PASS estate editor, migration, camera, room occupancy, inventory, theme switching, off-screen care and persistence')
 }finally{await browser.close()}
}
routingTests();if(!process.argv.includes('--unit'))uiTests().catch(e=>{console.error(e);process.exitCode=1});
