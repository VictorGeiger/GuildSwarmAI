const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:390,height:740},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.goto('http://127.0.0.1:8765/room.html');
  await p.locator('canvas').first().click({position:{x:12,y:13}});
  const sounds=[];
  for(let i=0;i<8;i++){
   await p.selectOption('select',{index:i});
   await p.waitForFunction(()=>environment?.id===kind&&audio.state==='running');
   const result=await p.evaluate(async()=>{
    const env=environment,meter=audio.createAnalyser(),data=new Float32Array(2048);
    env.mix.connect(meter);syncAmbience();
    await new Promise(r=>setTimeout(r,480));meter.getFloatTimeDomainData(data);
    env.mix.disconnect(meter);
    return [climates[kind].event,Math.max(...data.map(Math.abs)),env===environment]
   });
   assert(result[1]>.0001&&result[1]<1&&result[2],JSON.stringify(result));sounds.push(result[0])
  }
  assert.equal(new Set(sounds).size,8);
  assert(await p.evaluate(()=>{
   setActive(false);if(environment)return false;setActive(true);
   localStorage.setItem('guild.ambient','off');refreshGraphics();if(environment)return false;
   localStorage.setItem('guild.ambient','on');refreshGraphics();return environment?.id===kind
  }));
  assert.deepEqual(errors,[]);console.log('PASS eight active audio signals, unique ambience, mute and resume')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
