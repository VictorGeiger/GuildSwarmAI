const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader"]});
try{
const p=await b.newPage({viewport:{width:412,height:856},isMobile:true,hasTouch:true});
p.on('pageerror',e=>console.log('PAGE ERROR',e.message.slice(0,170)));
p.setDefaultTimeout(18000);
await p.addInitScript(()=>{
 if(window===top)window.addEventListener('DOMContentLoaded',()=>{
   const c=new MessageChannel();window.calls=[];window.backup='';
   c.port1.onmessage=e=>{
    const r=JSON.parse(e.data);calls.push(r);
    if(r.op==='backup')window.backup=r.text;
    const value=r.op==='chat'?'Response '+calls.filter(q=>q.op==='chat').length:r.op==='restore'?backup:r.op==='attach'?'Example text':'saved';
    setTimeout(()=>c.port1.postMessage(JSON.stringify({id:r.id,value})),r.op==='chat'?750:10);
   };window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[c.port2]}));
 });
});
await p.goto('http://127.0.0.1:8765/mobile.html',{waitUntil:'domcontentloaded'});
const click=async s=>p.locator(s).first().click(),tab=t=>click('[data-view="'+t+'"]'),shot=path=>p.screenshot({path:path+'.png'});
await p.waitForSelector('#space');
const room=p.frameLocator('#space');
await room.locator('aside[hidden]').waitFor({state:'attached',timeout:45000});
await shot('beta-station');
await click('#settings');await p.locator('#key').filter({hasText:'saved'}).waitFor();await shot('beta-settings');
await p.selectOption('#provider','Gemini');await p.fill('#context','Test context');
await tab('Chat');await p.fill('#prompt','Design a station');await click('#send');await p.getByText('Response 1',{exact:true}).waitFor();
await click('[data-pin]');await click('#editor .primary');
await p.selectOption('#who','team');await p.fill('#prompt','Team job');await click('#send');await click('#editor .primary');await p.getByText('Response 4',{exact:true}).waitFor();await shot('beta-chat');
await click('[data-task]');await click('#editor .primary');await tab('Tasks');await click('[data-do=done]');await tab('Crew');await click('#actions button');await p.fill('[name=name]','Editor');await click('#editor .primary');await p.getByText('Editor',{exact:true}).waitFor();await shot('beta-crew');
await click('#settings');await click('#backup');await p.waitForFunction(()=>window.backup.length>0);
console.log(await p.evaluate(()=>{let v=JSON.parse(backup);return [v.provider,v.threads[0].messages.length,v.tasks[0].done,v.crew.length,v.notes.length,calls.filter(q=>q.op==='chat').length]}));
await click('#clear');await click('#editor .primary');await click('#restore');await click('#editor .primary');
console.log('after restore',await p.evaluate(()=>[db.threads.length,db.current,db.threads[0]?.id]));await p.getByText('Backup restored',{exact:true}).waitFor();await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(800);console.log('after reload',await p.evaluate(()=>[view,db.threads.length,db.current,document.body.innerText.slice(0,125)]));await p.getByText('Response 4',{exact:true}).waitFor();await p.setViewportSize({width:850,height:393});await shot('beta-land');
await p.selectOption('#who','agent');await p.fill('#prompt','Another');await click('#send');await click('#send');await p.waitForTimeout(600);
console.log('stopped',await p.locator('.warn').first().innerText());console.log('PASS');
}finally{await b.close()}})();
