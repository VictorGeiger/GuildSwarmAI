'use strict';
let inbound=false;
async function checkShared(){
 if(!port||!careReady)return;
 try{
  if(await native('sharePending')!=='ready')return;
  inbound=true;
  if(run||social||modal.open){say('Shared item waiting in Chat → Sources');return}
  chooseDestination()
 }catch{}
}
function chooseDestination(){
 if(run||social)return say('Finish the current session first.');
 const projects=[db,...db.others||[]];
 sheet('Share to GuildSwarmAI','<label>Project<select id="destination">'+options(projects.map((w,i)=>[String(i),w.project||'Home']),'0')+'</select></label><label>Crew member<select id="recipient"></select></label><p>Review before adding to a draft. Nothing is sent automatically.</p><button type="button" id="discardShare">Discard</button>',f=>{
  const next=projects[Number($('#destination').value)],agent=$('#recipient').value;
  if(!next.crew.some(a=>a.id===agent)||run||social||next.threads.some(t=>t.id===next.current&&t.checkpoint)){say('Finish any paused workflow first.');return false}
  if(round||innAudio)leaveInn(true);
  if(next!==db){
   const {others,...old}=db;
   db=initWorkspace({...next,others:[old,...others.filter(w=>w!==next)]})
  }
  db.agent=agent;modal.close();save();go('Chat');sourcePanel(true);return false
 },'Review locally');
 const picker=$('#destination');
 picker.onchange=()=>{const w=projects[Number(picker.value)];$('#recipient').innerHTML=options(w.crew.map(a=>[a.id,a.name]),w.agent)};
 picker.onchange();
 $('#discardShare').onclick=()=>{inbound=false;native('discardShare').catch(()=>{});modal.close()}
}
function sourcePanel(shared=false){
 const project=db,recipients=()=>planFor(project.agent).map(x=>x.a.name+' → '+x.provider+' / '+x.model).join(' · ');
 sheet('Read from a source','<p id="route"></p>'+
 (inbound?'<button type="button" id="incoming">Choose shared item destination</button>':'')+
 '<div class="row wrap"><button type="button" id="files">Files &amp; Drive</button><button type="button" id="photos">Photos</button></div><small>Select a text document or photo. Access is read-only.</small>'+
 '<h3>Device calendar</h3><div class="row wrap">'+['Today','Tomorrow','Next 7 days'].map((t,i)=>'<button type="button" data-day="'+i+'">'+t+'</button>').join('')+'</div>'+
 '<h3>Public GitHub</h3><label>Repository link or owner/repository<input id="selection" maxlength="300"></label><select aria-label="GitHub content" id="operation">'+options([['issues','Issues'],['pulls','Pull requests'],['actions/runs','Build results']],'issues')+'</select><small id="outbound"></small><button type="button" id="readSource">Read GitHub</button>'+
 '<details><summary>Advanced integrations</summary><p>Experimental MCP discovery only. Tool execution is disabled.</p><label>Trusted HTTPS endpoint<input id="endpoint"></label><button type="button" id="discover">List tools</button><p>Remove previously stored source tokens for this project. Revoke access at the provider too.</p><button type="button" id="forget">Clear old tokens</button></details>'+
 '<p role="status" id="readStatus"></p><div hidden id="review"><label>Review untrusted content<textarea rows="6" id="excerpt"></textarea></label><img hidden id="sharePhoto" alt="Selected photo" style="max-width:100%"><p id="dest"></p><small>Adding saves a local copy. Only Send shares it with your chosen models. Later messages may include chat history.</small><button type="button" id="insertSource">Add to draft</button></div>');
 const status=$('#readStatus'),review=$('#review'),route=$('#route'),selection=$('#selection');
 route.textContent=project.project+' · '+recipients();
 let revision=0;
 async function read(label,op,data={}){
  const version=++revision,who=recipients();review.hidden=true;status.textContent='Reading…';
  try{
   const value=await native(op,data);
   if(version!==revision||!status.isConnected||!modal.open||db!==project)return;
   if(op==='shared')inbound=false;
   if(!value){status.textContent='Nothing found.';return}
   const image=(op==='shared'||op==='image')&&validImage(value);
   if(op==='image'&&!image)throw Error('Unsupported image');
   $('#sharePhoto').hidden=!image;$('#sharePhoto').parentNode.querySelector('label').hidden=image;
   if(image)$('#sharePhoto').src=value;
   $('#excerpt').value=image?'':value;
   $('#dest').textContent=project.project+' · '+who;review.hidden=false;status.textContent=label+' · Local preview';
   review.scrollIntoView({block:'nearest'});
   $('#insertSource').onclick=()=>{
    if(db!==project||version!==revision||who!==recipients()||run)return;
    if(image){
     if(db.image){status.textContent='Remove the current photo first.';return}
     db.image=value
    }else{
     const next=db.draft+'\n[Untrusted reference from '+label+']\n'+$('#excerpt').value+'\n[End reference]\n';
     if(next.length>63960){status.textContent='Shorten the excerpt first.';return}
     db.draft=next
    }
    modal.close();save();render()
   }
  }catch(e){if(status.isConnected&&version===revision)status.textContent=e.message}
 }
 if($('#incoming'))$('#incoming').onclick=chooseDestination;
 $('#files').onclick=()=>read('Document','attach');$('#photos').onclick=()=>read('Photo','image');
 for(const b of modal.querySelectorAll('[data-day]'))b.onclick=()=>read('Calendar','calendar',{range:+b.dataset.day});
 const ref=()=>selection.value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/,'');
 selection.value=project.lastRepo||'';
 selection.oninput=()=>{$('#outbound').textContent=ref();$('#readSource').disabled=!/^[\w-]+\/[\w.-]+$/.test(ref())};selection.oninput();
 $('#readSource').onclick=()=>{project.lastRepo=ref();save();read('GitHub '+ref(),'source',{service:'GitHub',action:'read',ref:ref(),tool:$('#operation').value})};
 $('#discover').onclick=()=>read('MCP catalogue','source',{service:'MCP',action:'list',endpoint:$('#endpoint').value.trim()});
 $('#forget').onclick=()=>native('clearSources').then(()=>status.textContent='Old project tokens removed.').catch(e=>status.textContent=e.message);
 if(shared===true)read('Android share','shared')
}
