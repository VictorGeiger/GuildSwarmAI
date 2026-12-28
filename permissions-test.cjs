const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:375,height:680}});
 p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log(e.stack));
 await p.goto('http://127.0.0.1:8765/mobile.html');await p.waitForSelector('#space');
 await p.evaluate(()=>{
  $('#welcome')?.remove();
  const call=(tool,args)=>JSON.stringify({tool,args});
  window.messages=[call('team.dispatch',{agent:'scout',task:'Research'}),call('web.search',{query:'news'}),call('web.fetch',{url:'https://example.com/a'}),'Findings',call('team.dispatch',{agent:'quill',task:'Write'}),call('fs.write',{name:'brief.md',text:'Research https://example.com/a'}),'Written','Done'];
  db.folderName='test';db.folderWrite=true;db.folderSearch=false;
  window.sent=[];port={};native=async(op,data)=>{
   if(op==='status')return 'saved';
   if(op==='chat')return JSON.stringify({reply13:messages.shift(),usage:{cost:0}});
   if(op==='research')return data.route==='duck'?'<a class="result__a" href="https://example.com/a">News</a>':'Evidence';
   if(op==='folderWrite'){sent.push(data);return '{}'}
   return ''
  };
  messages.push(...messages);
  newChat('agent','Research and write');configure13();
  for(const input of document.querySelectorAll('#editor select[name^=skill]'))input.value='ask';
  $('#editor').requestSubmit();send();
 });
 for(let i=0;i<4;i++){
  await p.waitForSelector('dialog[open] h3');console.log(await p.locator("dialog[open] h3").innerText());
  assert(!/OpenAI and potentially OpenAI/.test(await p.locator('dialog[open]').innerText()));
  await p.getByText('Allow skill for 24 hours',{exact:true}).click()
 }
 await p.waitForFunction(()=>!run);
 assert.equal(await p.evaluate(()=>sent.length),1);
 assert.match(await p.evaluate(()=>thread().messages.at(-1).text),/https:\/\/example.com\/a/);
 await p.evaluate(()=>{grants13.delete(db);newChat('agent','Repeat');send()});
 await p.waitForFunction(()=>!run);
 assert.equal(await p.evaluate(()=>sent.length),2);
 assert.deepEqual(await p.evaluate(async()=>{
  const g=grantsFor13(db);
  const key=skillKey13('web.search','scout');
  const results=[!!rule13(g,key),!!rule13(g,skillKey13('web.search','quill'))];
  const expiry=g.rules.get(key);g.rules.set(key,Date.now()-1);results.push(!!rule13(g,key));
  g.rules.set(key,expiry);
  configure13();$('#editor select[name="skill0-web.fetch"]').value='full';$('#editor').requestSubmit();
  grants13.delete(db);
  results.push(rule13(grantsFor13(db),'web.fetch|agent'),!!grantsFor13({workspaceId:uid()}));
  db.folderSearch=true;
  let excerpt='';
  native=async()=>JSON.stringify({report:'Test',excerpt});
  execute=req=>results.push(req.reference);
  const review=()=>reviewMatches({cp:{next:0},plan:[{a:db.crew[0],provider:'OpenAI',model:'test'}],prompt:'sample'});
  await review();excerpt='Sample folder contents';await review();$('#trustFound').click();await review();
  forgetFolder13(db);await review();results.push(modal.open);modal.close();
  clearAccess13(db);results.push(!!grantsFor13(db));
  return results
 }),[true,false,false,'full',false,'','Sample folder contents','Sample folder contents',true,false]);
 assert.deepEqual(await p.evaluate(()=>{
  configure13();const b=$('#allTools'),states=[$('#editor [name=limit]').value];
  for(let i=0;i<3;i++){b.click();states.push(b.dataset.mode)}
  $('#editor').requestSubmit();
  const m={user:true,text:'Write a poem and save it in the project folder'};
  m.defaults132=assumptions132(m.text);
  const t=thread();t.messages.push(m);render();
  document.querySelector('[data-default=Tone]').click();
  $('#editor [name=value]').value='Funny';$('#editor').requestSubmit();
  return [...states,db.draft.includes('Tone: Funny'),db.draft.includes('.md')];
 }),['24','day','full','ask',true,true]);
 console.log('PASS timed approvals, reload, full control, scope, empty folder, remembered excerpts and revocation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
