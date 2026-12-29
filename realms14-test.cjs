const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});try{
const p=await b.newPage({viewport:{width:400,height:695},reducedMotion:'reduce'});let errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(8000);
await p.goto('http://127.0.0.1:8765/room.html');
assert.equal(await p.evaluate(()=>detailedCrew()),"detailed");
for(let i=0;i<8;i++){
 await p.selectOption('select',{index:i});
 await p.waitForFunction(()=>willowArt.valley?.naturalWidth&&willowArt.hall?.naturalWidth&&!dirty);
 await p.waitForTimeout(150);await p.screenshot({path:'tmp/realm'+i+'.png'});
}
for(let s of ['chibi','detailed']){
 await p.evaluate(s=>{localStorage.setItem('guild.crewStyle',s);setCrew(['ada-lovelace','alan-watts','bob-marley','carl-sagan','leonardo-da-vinci','nikola-tesla'].map((id,i)=>({id,name:id,look:'guest:'+id})))},s)
 await p.waitForFunction(()=>cast.every(a=>painted.get(guestAsset(a.id))?.naturalWidth))
}
assert.deepEqual(errors,[]);console.log('PASS 8 landscapes and halls and 12 guest styles')
}finally{await b.close()}})()
