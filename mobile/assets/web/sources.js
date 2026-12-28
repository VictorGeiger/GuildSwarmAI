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
 '<h3>Project folder</h3><button id="folderManage" type="button">'+escapeHTML(project.folderName||'Connect a folder')+'</button><label>Find documents<input id="folderQuery" placeholder="Keywords or filename"></label><button id="findDocs" type="button">Refresh and search</button>'+
 '<h3>Device calendar</h3><button id="calList" type="button">Choose calendars</button><div id="calChoice"></div><small id="calSummary"></small><div class="row wrap">'+['Today','Tomorrow','Next 7 days','Past 30 days','Next 30 days'].map((t,i)=>'<button type="button" data-day="'+i+'">'+t+'</button>').join('')+'</div><div class="row"><label>From<input type="date" id="calFrom"></label><label>Through<input type="date" id="calTo"></label></div><button type="button" data-day="5">Read custom range</button>'+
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
   let parsed;
   if(op==='folderScan')parsed=JSON.parse(value);
   const image=(op==='shared'||op==='image')&&validImage(value);
   if(op==='image'&&!image)throw Error('Unsupported image');
   $('#sharePhoto').hidden=!image;$('#sharePhoto').parentNode.querySelector('label').hidden=image;
   if(image)$('#sharePhoto').src=value;
   $('#excerpt').value=image?'':parsed?parsed.excerpt:value;
   $('#dest').textContent=project.project+' · '+who;review.hidden=false;status.textContent=parsed?parsed.report:label+' · Local preview';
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
 $('#folderManage').onclick=()=>folderPanel();
 $('#findDocs').onclick=()=>read('Project folder','folderScan',{query:$('#folderQuery').value,refresh:true});
 const cal=project.calendarPrefs??={ids:[],range:0};
 const summary=()=>$('#calSummary').textContent=(cal.ids.length?cal.ids.length+' selected':'All device calendars')+' · '+modal.querySelector('[data-day="'+cal.range+'"]').textContent;
 $('#calFrom').value=cal.from||'';$('#calTo').value=cal.to||'';summary();
 $('#calList').onclick=async()=>{
  const box=$('#calChoice');
  try{
   const list=JSON.parse(await native('calendarList'));
   if(!box.isConnected||db!==project)return;
   box.textContent='Leave all unchecked for all calendars.';
   for(const entry of list){
    const label=document.createElement('label'),check=document.createElement('input');
    label.className='choice';check.type='checkbox';check.checked=cal.ids.includes(entry.key);
    check.onchange=()=>{cal.ids=cal.ids.filter(x=>x!==entry.key);if(check.checked)cal.ids.push(entry.key);summary();save()};
    label.append(check,entry.label);box.append(label)
   }
  }catch(e){status.textContent=e.message}
 };
 for(const b of modal.querySelectorAll('[data-day]'))b.onclick=()=>{
  cal.range=+b.dataset.day;cal.from=$('#calFrom').value;cal.to=$('#calTo').value;summary();save();
  read('Calendar','calendar',{range:cal.range,calendarId:cal.ids.join(','),from:cal.from,to:cal.to})
 };
 const ref=()=>selection.value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/,'');
 selection.value=project.lastRepo||'';
 selection.oninput=()=>{$('#outbound').textContent=ref();$('#readSource').disabled=!/^[\w-]+\/[\w.-]+$/.test(ref())};selection.oninput();
 $('#readSource').onclick=()=>{project.lastRepo=ref();save();read('GitHub '+ref(),'source',{service:'GitHub',action:'read',ref:ref(),tool:$('#operation').value})};
 $('#discover').onclick=()=>read('MCP catalogue','source',{service:'MCP',action:'list',endpoint:$('#endpoint').value.trim()});
 $('#forget').onclick=()=>native('clearSources').then(()=>status.textContent='Old project tokens removed.').catch(e=>status.textContent=e.message);
 if(shared===true)read('Android share','shared')
}

// Folder grants live on this device. Remembered inclusion applies only to the selected project and agents.
function folderPanel(pick=false){
 const owner=db;
 sheet('Project folder','<p id="treeName"></p><button type="button" id="treePick">Choose folder</button><p>Choose a folder exposed by Android Files. If a cloud service only offers files, use a synced local folder. Text, CSV, DOCX and XLSX values work with text models. PDF text needs Android 15+. Attach photos separately to a vision model.</p>'+
 '<section id="treeControls" hidden><label class="choice"><input type="checkbox" id="treeSearch">Search before work requests</label><small>Set automatic excerpt inclusion per agent in Chat → Run controls → Agent tools. Large folders and files may be partially read.</small><label class="choice"><input type="checkbox" id="treeWrite">Allow writing to this folder</label><small>To enable writes, choose the folder again and grant access. You confirm replacements.</small><button type="button" id="treeNew">Create subfolder</button><button type="button" id="treeDisconnect">Disconnect</button></section><p id="treeStatus" role="status"></p>');
 const status=$('#treeStatus'),controls=$('#treeControls'),write=$('#treeWrite'),search=$('#treeSearch'),name=$('#treeName'),create=$('#treeNew');
 const live=()=>owner===db&&status.isConnected&&modal.open;
 async function connect(action,allow=false){
  controls.hidden=true;status.textContent='';name.textContent='No folder connected';
  try{
   if(action){forgetFolder13(owner);await native(action,{write:allow})}
   if(!live())return;
   if(action==='folderDisconnect'){delete owner.folderName;owner.folderWrite=owner.folderSearch=false;save();return}
   const info=JSON.parse(await native('folderInfo'));
   if(!live())return;
   name.textContent=owner.project+' / '+info.name;
   if(action==='folderPick'&&!owner.folderName)owner.folderSearch=true;owner.folderName=info.name;write.checked=owner.folderWrite=!!info.write;
   create.hidden=!write.checked;search.checked=owner.folderSearch=owner.folderSearch??true;
   if(allow&&!info.write)status.textContent='This provider granted read access only.';
   controls.hidden=false;save()
  }catch(e){
   if(live()){if(action&&owner.folderName)await connect();status.textContent=e.message}
  }
 }
 $('#treePick').onclick=()=>connect('folderPick');
 $('#treeDisconnect').onclick=()=>connect('folderDisconnect');
 write.onchange=()=>connect(write.checked?'folderPick':'folderReadonly',write.checked);
 search.onchange=()=>{owner.folderSearch=search.checked;save()};
 create.onclick=()=>sheet('Create subfolder',field('dir','Folder name',''),f=>{
  native('folderWrite',{name:f.get('dir'),directory:true}).then(()=>say('Folder created')).catch(e=>say(e.message))
 },'Create');
 if(pick)connect('folderPick');else if(owner.folderName)connect();else name.textContent='No folder connected'
}
function askFolder(title,caption,yes,no,remember=false){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');
  d.innerHTML='<h3></h3><p></p><button class="primary"></button> <button class="sub"></button> <button>Cancel</button>';
  d.querySelector('h3').textContent=title;d.querySelector('p').textContent=caption;d.querySelector('p').style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
  const [ok,other,cancel]=d.querySelectorAll('button');ok.textContent=yes;other.hidden=!no;other.textContent=no||'';
  if(remember){
   const day=document.createElement('button');day.textContent='Allow skill for 24 hours';
   day.onclick=()=>d.close('day');ok.after(day);
   if(remember==='skill'){
    const full=document.createElement('button');full.textContent='Full control for this skill';full.style.background='#ab2236';
    full.onclick=()=>d.close('full');day.after(full)
   }
  }
  ok.onclick=()=>d.close('yes');other.onclick=()=>d.close('other');cancel.onclick=()=>d.close();
  d.onclose=()=>{d.remove();resolve(d.returnValue)};document.body.append(d);d.showModal()
 })
}
async function offerFolder(data){
 const w=db;
 const answer=await askFolder('Save deliverable',w.folderName+' / '+data.name,'Save to project folder','Choose elsewhere');
 if(db!==w||!answer)return true;
 if(answer==='other')return false;
 let result=JSON.parse(await native('folderWrite',data));
 if(result.conflict){
  if(db!==w||await askFolder('Replace existing file?',w.folderName+' / '+data.name,'Replace')!=='yes'||db!==w)return true;
  result=JSON.parse(await native('folderWrite',{...data,replace:result.conflict}));
  if(result.conflict)throw Error('The file changed. Review it before replacing.')
 }
 say('Saved to '+w.folderName+' / '+(result.savedName||data.name));return true
}
async function saveArtwork(data){
 if(!db.folderWrite||!await offerFolder(data))return native('publish',data)
}
let pendingFolder13;
async function reviewMatches(request){
 const w=db,steps=request.plan.slice(request.cp.next),folder=w.folderName;
 const who=[...new Set(steps.map(x=>x.provider+' / '+x.model))].join(', ');
 const keys=[...new Set(steps.map(x=>skillKey13('folder.include',x.a.id)))];
 const draft=w.draft,agentId=w.agent,threadId=w.current;
 const valid=()=>db===w&&view==='Chat'&&!run&&w.folderSearch&&folder===w.folderName&&
  w.current===threadId&&w.draft===draft&&agentId===w.agent&&pendingFolder13===request;
 pendingFolder13=request;
 const proceed=reference=>{
  if(!valid())return;
  pendingFolder13=null;request.folderChecked=true;request.reference=reference;execute(request)
 };
 let result;
 try{
  result=JSON.parse(await native('folderScan',{query:request.prompt||thread()?.messages[request.cp.brief]?.text||''}));
 }catch(e){result={report:e.message,failed:true}}
 if(!valid()||modal.open)return;
 const text=String(result.excerpt||'').trim().slice(0,19000);
 if(!result.failed&&!text)return proceed('');
 const g=grantsFor13(w);
 if(text&&keys.every(key=>rule13(g,key)))return proceed(text);
 sheet('Review folder excerpts','<p id="whoReads"></p><p id="scanReport" style="white-space:pre-wrap"></p>'+
  (text?'<textarea id="foundText" rows="8" aria-label="Folder excerpts"></textarea><button type="button" id="useFound">Send with excerpts</button><button type="button" id="trustFound">Include matches for 24 hours</button>':'')+
  '<button type="button" id="skipFound">Send without folder</button>');
 $('#whoReads').textContent=folder+' → '+[...new Set(steps.map(x=>x.a.name))].join(', ')+' · '+who+'. Replies may quote these files in project history.';
 $('#scanReport').textContent=result.report||'';
 $('#skipFound').onclick=()=>{modal.close();proceed('')};
 if(!text)return;
 const found=$('#foundText');found.value=text;
 found.oninput=()=>{$('#trustFound').disabled=found.value!==text;$('#useFound').disabled=!found.value.trim()};
 $('#useFound').onclick=()=>{modal.close();proceed(found.value.slice(0,19000))};
 $('#trustFound').onclick=()=>{
  if(!valid())return;
  const policy=g||{roles:new Map(),service:'duck',limit:10,token:'',spend:0,free:false};
  grants13.set(w,policy);
  remember13(w,policy,keys.filter(key=>!rule13(policy,key)),Date.now()+86400000);
  modal.close();proceed(text)
 };
}
