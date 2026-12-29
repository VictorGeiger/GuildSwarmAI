const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
  await p.addInitScript(()=>{
   if(window!==top)return;
   window.addEventListener('DOMContentLoaded',()=>{
    window.ops=[];
    const c=new MessageChannel();
    c.port1.onmessage=e=>{
     const q=JSON.parse(e.data);ops.push(q);
     const file=n=>'~~~file:'+n+'\n# Résumé\n~~~';
     const outputs=['src/main.js','README.md','package.json','pdf.pdf','docx.docx'].map(file).join('\n').replaceAll('~',String.fromCharCode(96));
     c.port1.postMessage(JSON.stringify({id:q.id,value:q.op==='chat'?outputs:'saved'}));
    };
    window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
   });
  });
  await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
  await p.evaluate(()=>new Promise((resolve,reject)=>{
   const tx=conn.transaction('state','readwrite'),s=tx.objectStore('state');
   s.clear();
   const sample=(project,text)=>({...defaults(),project,files:[{id:uid(),origin:'Chat',title:'Same.txt',text}]});
   s.put({...sample('One','Café red'),others:[sample('Two','Other secret')]},'data');
   tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(Error('fixture'));
  }));
  await p.reload();await p.waitForFunction(()=>db.project==='One'&&db.workspaceId);
  const ids=await p.evaluate(()=>[db.workspaceId,db.others[0].workspaceId]);
  assert.notEqual(ids[0],ids[1]);
  await p.reload();await p.waitForFunction(()=>db.project==='One');
  assert.deepEqual(await p.evaluate(()=>[db.workspaceId,db.files[0].text,db.others[0].files[0].text]),[ids[0],'Café red','Other secret']);
  await p.evaluate(()=>{projectMenu();searchProject()});
  await p.fill('#query','red cafe');assert.equal(await p.locator('.hit').count(),1);
  await p.fill('#query','Other secret');assert.equal(await p.locator('.hit').count(),0);
  await p.click('#cancel');await p.evaluate(()=>openWorkflow());
  assert.equal(await p.locator('#workflowPick optgroup[label=Templates] option').count(),11);
  await p.click('#cancel');await p.click('[data-view=Chat]');await p.selectOption('#who','team');
  await p.fill('#prompt','Prepare source and documentation');await p.click('#send');
  await p.click('#workOutputs summary');
  for(const v of ['pdf','docx','source'])await p.check('[name=output][value='+v+']');
  await p.click('#editor button[type=submit]');
  await p.waitForFunction(()=>!run&&db.files.length===4);
  assert.match(await p.evaluate(()=>ops.filter(x=>x.op==='chat').at(-1).system),/README/);
  await p.click('#project');await p.click('#deliveries');
  await p.click('[data-open="3"]');await p.click('#bundle');
  await p.waitForFunction(()=>ops.some(x=>x.op==='publish'&&x.parts.length===3));
  await p.click('#cancel');await p.click('#settings');
  assert.equal(await p.inputValue("#artDefault"),"detailed");
  await p.selectOption('#artDefault','detailed');
  await p.selectOption('#artLocal','chibi');
  assert.equal(await p.evaluate(()=>detailedCrew()),'chibi');
  await p.selectOption('#artLocal','');
  await p.evaluate(()=>{for(const realm of ['spire','forest'])drawCompanion(document.createElement('canvas').getContext('2d'),realm,0,0,0,64)});
  await p.waitForFunction(()=>painted.get('atlas')&&painted.get('peoples'));
  await p.evaluate(()=>{
    for(const realm of ['forest','spire','forge'])for(const look of ['a','b'])
      paintHero(document.createElement('canvas').getContext('2d'),realm,0,0,0,64,0,look)
  });
  await p.waitForFunction(()=>['forest','spire','forge'].every(r=>['a','b'].every(l=>painted.get(r+'-'+l))));
  assert.equal(await p.evaluate(()=>{
    const distinct=new Set();
    for(const realm of ['forest','spire','forge'])for(const look of ['a','b']){
     const sheet=painted.get(realm+'-'+look);
     if(sheet.width!==768||sheet.height!==768)throw Error('Sheet dimensions');
     for(const [i,k] of [0,1,2,3,5,6,4,7,8].entries()){
      const el=document.createElement('canvas');el.width=el.height=128;
      const ctx=el.getContext('2d');drawCompanion(ctx,realm,i,0,0,128,0,look);
      const alpha=ctx.getImageData(0,0,128,128).data.filter((_,n)=>n%4===3);
      if(artCells[i]!==k||alpha[0]||alpha.filter(x=>x>128).length<900)throw Error(realm+look+i);
      distinct.add(el.toDataURL());
     }
    }
    return distinct.size
  }),54);
  await p.evaluate(()=>member({...db.crew[0]}));
  await p.selectOption('[name=artLook]','forest:b:0');
  await p.click('#editor button[type=submit]');
  await p.waitForFunction(()=>db.crew[0].artLook==='forest:b:0');
  await p.evaluate(()=>new Promise(resolve=>save(()=>resolve(true))));
  await p.reload();await p.waitForFunction(()=>db.crew[0].artLook==='forest:b:0');
  await p.evaluate(()=>{for(const r of ['forest','spire','forge'])for(const l of ['original','a','b'])paintHero(document.createElement('canvas').getContext('2d'),r,0,0,0,64,0,l)});
  await p.waitForFunction(()=>painted.size>=8&&[...painted.values()].every(Boolean));
  console.log('PASS 54 distinct sprites, alpha, profile save and reload');
  const counts=await p.evaluate(()=>['forest','spire','forge'].map(realm=>{
   const snapshots=new Set();
   for(let i=0;i<9;i++){
    const el=document.createElement('canvas');el.width=el.height=80;
    drawCompanion(el.getContext('2d'),realm,i,0,0,80);
    snapshots.add(el.toDataURL())
   }
   return snapshots.size
  }));
  assert.deepEqual(counts,[9,9,9]);
  // Capture the app's own scene canvas using only built-in profiles.
  const fs=require('node:fs');fs.mkdirSync('tmp/review',{recursive:true});
  for(const style of ['chibi','detailed','a','b'])for(const theme of ['forest','spire','forge']){
   const png=await p.evaluate(({style,theme})=>{
    db.crewStyle=style==='chibi'?'chibi':'detailed';
    db.crew=starters().map(a=>({...a,artLook:style,id:a.identity}));
    localStorage.setItem('guildswarmai.hall'+(db.hallKey?'.'+db.hallKey:''),theme);
    go('Lounge');document.querySelector('#tavern').open=true;
    const scene=document.querySelector('#scene');scene.repaint();
    return scene.toDataURL().split(',')[1]
   },{style,theme});
   fs.writeFileSync('tmp/review/'+theme+'-'+style+'.png',Buffer.from(png,'base64'))
  }
  assert.deepEqual(errors,[]);
  console.log('PASS migration, project isolation, keyword matching, template dropdown and multi-file workflow');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
