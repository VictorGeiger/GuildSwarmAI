'use strict';
function initWorkspace(w){
 w.hallKey??='';w.project??='Home';w.others??=[];w.files??=[];w.templates??=[];w.lounge??=[];
 return w;
}
function projectMenu(){
 if(run||social)return say('Stop the current session before switching.');
 const w=initWorkspace(db);
 sheet('Projects','<button type="button" id="projectFolder">Project folder</button><button type="button" id="deliveries">Deliverables</button> <button type="button" id="makeImage">Generate image</button> <button type="button" id="projectExport">Export project</button> <button type="button" id="findAll">Search this project</button>'+field('title','Current project',w.project)+field('rules','Rules for every work request',w.rules,true)+
 field('memory','Shared project memory · review before approving',w.memory,true)+
 '<label class="choice"><input type="checkbox" name="share" '+(w.share?'checked':'')+'>Approve sharing memory with work agents</label><small>Rules and approved memory stay in this project. Settings → Shared context also applies to each work request here. Break Room uses only its own brief.</small>'+
 '<h3>Switch project</h3>'+w.others.map((o,i)=>'<button type="button" data-switch="'+i+'">'+escapeHTML(o.project)+'</button>').join('')+
 '<button type="button" id="createProject">＋ New project</button> <button type="button" id="deleteProject" class="warn">Delete current project…</button><h3>Project files</h3><button type="button" id="importText">Import text</button>'+
 '<label>Filter by origin<select id="origin"><option value="">All files</option><option>Imported</option><option>Chat</option></select></label>'+
 w.files.map((o,i)=>'<div class="card" data-origin="'+escapeHTML(o.origin)+'">' +escapeHTML(o.title)+'<details><summary>Preview</summary><p>'+filePreview(o.title,o.text)+'</p></details><button type="button" data-insert="'+i+'">Draft in chat</button><button type="button" data-export="'+i+'">Export</button></div>').join(''),
 f=>{
 const name=f.get('title').trim();
 if(!name||w.others.some(x=>x.project===name)){say('Choose a unique name');return false}
 Object.assign(w,{project:name,rules:f.get('rules'),memory:f.get('memory'),share:f.has('share')});
 },'Save project');
 $('#findAll').onclick=searchProject;
 $('#deliveries').onclick=deliveries;
 $('#makeImage').onclick=imageForm;
 const exportProject=()=>{const {others,...project}=w;const text=backupJSON14({...project,others:[]});
 if(new Blob([text]).size>16777216)return say('Exceeds 16 MiB restore limit');
 return native('document',{name:'Guild-project.json',text}).catch(e=>say(e.message))};
 $('#projectExport').onclick=exportProject;
 $('#deleteProject').onclick=()=>confirmDeleteProject(w,exportProject);
 function activate(next){
 if(round||innAudio)leaveInn(true);
 careTick();lastCare=null;
 if(run||social||db!==w)return;
 for(const o of w.others)o.hallKey??=uid();const {others,...old}=w;
 db=initWorkspace({...next,others:[old,...others.filter(x=>x!==next)]});
 modal.close();notice='';save();go('Chat');
 }
 $('#projectFolder').onclick=()=>folderPanel();
 $('#createProject').onclick=()=>sheet('New project',field('project','Name')+'<label class="choice"><input type="checkbox" name="connectFolder">Choose project folder after creation</label><p>Starts with empty chats and default crew. Provider settings are copied. Device keys are shared.</p>',f=>{
 const name=f.get('project').trim();
 if(!name||[w,...w.others].some(x=>x.project===name)){say('Choose a unique name');return false}
 activate({...defaults(),hallKey:uid(),project:name,provider:w.provider,models:{...w.models},economy:w.economy});if(f.has("connectFolder"))setTimeout(()=>folderPanel(true),0);
 });
 $('#origin').onchange=e=>modal.querySelectorAll('[data-origin]').forEach(el=>el.hidden=!!e.target.value&&el.dataset.origin!==e.target.value);
 $('#importText').onclick=async()=>{try{const t=await native('attach');if(db===w)saveFile(t,"Imported")}catch(e){say(e.message)}};
 for(const b of modal.querySelectorAll('[data-switch]'))b.onclick=()=>activate(w.others[b.dataset.switch]);
 for(const b of modal.querySelectorAll('[data-insert]'))b.onclick=()=>{const f=w.files[b.dataset.insert];modal.close();newChat(db.agent,f.title+'\n'+f.text)};
 for(const b of modal.querySelectorAll('[data-export]'))b.onclick=()=>downloadOutput(w.files[b.dataset.export]);
}
function confirmDeleteProject(w,exportProject){
 const name=w.project;
 const busy=()=>run||social||round||db!==w||w.project!==name||!conn||!w.workspaceId||
  [...pending.values()].some(p=>p.workspaceId===w.workspaceId&&/^(folder|generate|document|publish|chat|restore|source)/.test(p.op));
 const wait='Finish the current session, transfer or export before deleting.';
 if(busy())return say(wait);
 sheet('Delete '+name+'?', '<p>This permanently removes this project’s local chats, paused workflows, crew, tasks, routines, notes, files, room layout and permissions. Linked folders are disconnected. External files, calendar events, other projects and shared provider keys stay intact.</p>'+
  '<p>'+(w.others.length?'You’ll switch to '+escapeHTML(w.others[0].project)+'.':'A fresh Home project will open.')+'</p>'+
  '<button type="button" id="exportBeforeDelete">Export project first</button>'+
  '<label>Type <strong>'+escapeHTML(name)+'</strong> to confirm<input required autocomplete="off" autocapitalize="off" spellcheck="false" name="confirmName"></label>'+
  '<p id="deleteStatus" role="status"></p>',f=>{
   if(f.get('confirmName')===name&&!modal.dataset.deleting)remove();
   return false
  },'Delete permanently');
 const input=$('[name=confirmName]'),submit=$('#editor [type=submit]'),status=$('#deleteStatus');
 submit.disabled=true;
 input.oninput=()=>submit.disabled=input.value!==name;
 $('#exportBeforeDelete').onclick=exportProject;
 async function remove(){
  if(busy()){status.textContent=wait;return}
  const controls=modal.querySelectorAll('button,input');
  controls.forEach(el=>el.disabled=true);
  modal.dataset.deleting='true';
  const lock=e=>e.preventDefault();
  modal.addEventListener('cancel',lock);
  status.textContent='Disconnecting this project…';
  try{
   // Both bridges scope these operations to the active workspace ID.
   await Promise.all([native('clearSources'),native('folderDisconnect')]);
   if(busy())throw Error(wait);
   const [next,...others]=w.others;
   const replacement=initWorkspace(next?{...next,others}:{...defaults(),hallKey:uid(),workspaceId:uid()});
   lastCare=null;
   db=replacement;
   try{
    await new Promise((resolve,reject)=>{
     const tx=save(resolve);
     tx.addEventListener('abort',reject)
    })
   }catch(e){db=w;throw e}
  }catch(e){
   controls.forEach(el=>el.disabled=false);
   status.textContent='Project retained. Check folder access and source connections before retrying.';
   return
  }finally{
   delete modal.dataset.deleting;
   modal.removeEventListener('cancel',lock)
  }
  pendingFolder13=null;
  grants13.delete(w);
  let warning=false;
  try{
   localStorage.removeItem(accessKey13(w));
   const scope=w.hallKey?'.'+w.hallKey:'';
   if(!w.others.some(x=>(x.hallKey||'')===w.hallKey)){
    localStorage.removeItem('guildswarmai.hall'+scope);
    localStorage.removeItem('guild.shared.layout.'+scope);
    for(const kind of ['forest','spire','forge','snow','sea','flower','gear','cosmos'])localStorage.removeItem('guild.layout.'+kind+scope);
   }
  }catch{warning=true}
  notice='';
  modal.close();
  go('Chat');
  say(warning?'Project deleted. Some device preferences could not be removed.':'Deleted '+name+'.')
 }
}
function chatPeople(t){
 return [...new Set([...(t.messages||[]).filter(m=>!m.user).map(m=>m.name),...(t.messages||[]).map(m=>m.mode).filter(x=>['Team','Audit','Council'].includes(x)),modeName(t.agent)==='Solo'?'':modeName(t.agent)])].filter(Boolean).join(' · ')||agent(t.agent).name;
}
const modelLists=new Map();
function advice(model,task,provider){
 const complex=/architect|audit|review|code|debug|develop|reason|analys|math/i.test(task);
 const cheap=/flash|mini|lite|nano|haiku/i.test(model);
 const available=modelLists.get(provider)||[];
 const alternative=available.find(x=>x!==model&&(complex?/pro|reason|sonnet|gpt-5/i:/flash|mini|lite|nano|haiku/i).test(x)&&!(/preview|embedding|audio/i.test(x)));
 if(alternative&&complex===cheap)return 'Consider '+alternative+(complex?' for detailed reasoning.':' for economical drafts.');
 return complex?(cheap?'For complex review, consider a reasoning model or Pro if available.':'Check reasoning support for detailed work.'):(cheap?'Good economy fit for short drafts.':'For routine drafting consider Flash or Mini to reduce usage.');
}
function adjustment(cp,plan,f){
 for(let i=cp.next;i<plan.length;i++){
 const step=cp.steps[i],item=plan[i],model=f.get('route'+i)?.trim();
 if(model&&model!==item.model){step.override=model;item.model=model;item.effort=''}
 if(i===cp.next&&f.has('revision'))step.instruction=f.get('revision').trim();
 if(f.get('note')?.trim()&&(i===cp.next||f.has('all')))step.instruction+='\nOwner adjustment: '+f.get('note').trim();
 item.instruction=step.instruction;
 }
 return cp.steps.every(x=>x.instruction.length<=4000);
}
function validImage(s){return typeof s==='string'&&s.length<1200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s)}
function picture(s){return validImage(s)?'<img class="photo" src="'+s+'" alt="Attached image">':''}
function addVision(messages,img,p){
 if(!validImage(img))return;
 const m=messages.findLast(x=>x.role==='user');
 m.content=[{type:'text',text:m.content},p==='Anthropic'?{type:'image',source:{type:'base64',media_type:'image/jpeg',data:img.split(',')[1]}}:{type:'image_url',image_url:{url:img}}];
}
let social=null;
function supportsPhoto(id){
 return !/embedding|text-only|instruct|gpt-3|tts|audio|image-gen/i.test(id)&&/gemini-(?:[2-9]|1\.5)|gpt-4(?:o|\.1|\.5|[-/]vision)|gpt-5|claude-(?:3|[a-z]+-4)|vision|llava|pixtral/i.test(id);
}
function previewAvatar(a){
 const pick=$('#editor [name=avatar]'),preview=$('#avatarPreview'),look=$('#editor [name=artLook]');
 const current=()=>pick.value===''?skin({...a,avatar:''}):Number(pick.value);
 const choices=[['auto','Automatic']];
 for(const [realm,title] of [['forest','Willowvale'],['spire','Moonspire'],['forge','Ashfang'],['guest','Legendary Guests']]){
  const group=document.createElement('optgroup');group.label=title;
  for(const [key,d] of designs)if(key.startsWith(realm+':'))group.append(new Option(d.name,key));
  if(!look.length)look.innerHTML=options(choices,'auto');
  look.append(group)
 }
 const legacy=['a','b'].includes(a.artLook)&&!guestById(a);
 if(legacy)look.add(new Option('Theme variant '+a.artLook.toUpperCase()+' (saved)',a.artLook));
 look.value=designs.has(a.artLook)||legacy?a.artLook:'auto';
 function draw(){
  const el=document.createElement('canvas');el.width=el.height=160;
  const value=chosenLook({...a,artLook:look.value});
  paintHero(el.getContext('2d'),hallStyle(),current(),0,0,160,0,value);
  preview.replaceChildren(el)
 }
 const carousel=document.createElement('div');
 carousel.className='artCarousel';preview.before(carousel);carousel.append(preview);
 for(const step of [-1,1]){
  const arrow=document.createElement('button');arrow.type='button';
  arrow.setAttribute('aria-label',step<0?'Previous artwork':'Next artwork');
  arrow.textContent=step<0?'‹':'›';
  arrow.onclick=()=>{look.selectedIndex=(look.selectedIndex+step+look.length)%look.length;draw()};
  if(step<0)carousel.prepend(arrow);else carousel.append(arrow);
 }
 preview.redraw=draw;pick.onchange=draw;look.onchange=draw;
 $('#shuffleLook').onclick=()=>{
  const keys=[...designs.keys()].filter(k=>k!==look.value);
  look.value=keys[Math.floor(Math.random()*keys.length)];draw()
 };
 draw()
}
function fileName(title){
 const ext=String(title).match(/\.(md|csv|json|html|pdf|docx)$/i)?.[0].toLowerCase()||'.txt';
 const stem=String(title).replace(/\.(md|txt|csv|json|html|pdf|docx)$/i,'').replace(/[^a-zA-Z0-9_. -]/g,'_').replace(/^[. ]+/,'').trim().slice(0,104);
 return (stem||'Draft')+ext;
}
function filePreview(title,text){
 if(/\.csv$/i.test(title))return csvPreview(text);
 return /\.(md|docx|pdf)$/i.test(title)?window.renderReply(text):'<span style="white-space:pre-wrap">'+escapeHTML(text)+'</span>';
}
function attachment(m,i,items){
 if(m.user||(m.text.match(/^\x60{3}file:/gm)||[]).length>1)return null;
 const block=m.text.match(/^\x60{3,}(?:file:\s*([^\n\r]{1,110}\.(?:txt|md|csv|json|html|pdf|docx))|csv|json|html|pdf|docx|txt|text|markdown|md)?[ \t]*\r?\n([\s\S]*)\r?\n\x60{3,}[ \t]*$/im);
 let ask='';
 for(let j=i-1;j>=0;j--)if(items[j].user){ask=items[j].text;break}
 const requested=ask.match(/\b([\w-]+\.(?:md|txt|csv|json|html|pdf|docx))\b/i)?.[1];
 if(!block?.[1]&&!requested&&!/\.(txt|md|csv|json|html|pdf|docx)\b|markdown file/i.test(ask))return null;
 const name=fileName(block?.[1]||requested||ask.match(/\.(csv|json|html|pdf|docx)\b/i)?.[0]?.replace('.','document.')||(/\.md\b|markdown/i.test(ask)?'notes.md':'document.txt'));
 // A short, unsolicited Markdown file can accompany a much longer answer.
 // Leave explicit file requests and ordinary code samples alone.
 if(block?.[1]&&/\.md$/i.test(name)&&!requested&&!/\b(?:file|attachment|download|export|deliverable)\b|\.md\b/i.test(ask)){
  const prose=(m.text.slice(0,block.index)+'\n'+m.text.slice(block.index+block[0].length)).trim();
  const summary=block[2].trim();
  if(prose.length>=1200&&summary&&prose.length>summary.length*2){
   return {name,text:prose,summary};
  }
 }
 return {name,text:block?block[2].replace(/\r$/,''):m.text};
}
function attachmentView(m,i,items){
 const f=attachment(m,i,items);
 if(!f)return window.renderReply(m.text);
 return (f.summary?window.renderReply(f.summary):'')+'<button class="delivery" data-file="'+i+'">▤ '+escapeHTML(f.name)+' · Edit &amp; download</button>'+(f.summary?'':filePreview(f.name,f.text));
}
function openFile(items,i){
 const f=attachment(items[i],i,items);
 saveFile(f?.text??items[i].text,'Chat',f?.name);
}
function saveFile(text,origin='Chat',title='Draft',existing=null){
 sheet('Save deliverable',field('title','Filename',title)+field('text','Content',text,true)+
 '<details open><summary>Preview</summary><div id="preview"></div><button type="button" id="pages" hidden>Preview PDF pages</button><div id="pageView"></div></details><button type="button" id="download">Download</button>',f=>{
  if(!checkFile(f.get('title'),f.get('text')))return false;
  const file={origin,title:fileName(f.get('title')),text:f.get('text')};
  if(existing)Object.assign(existing,file);else initWorkspace(db).files.push({id:uid(),...file});
 },'Save in app');
 const titleBox=$('#editor [name=title]'),body=$('#editor [name=text]');
 $('#pages').onclick=()=>previewPDF(body.value,0);
 const update=()=>{$('#pages').hidden=!/\.pdf$/i.test(titleBox.value);$('#pageView').replaceChildren();$('#preview').innerHTML=filePreview(titleBox.value,body.value);if($('#safeText'))$('#safeText').onclick=()=>{body.value=csvRows(body.value).map(r=>r.map(csvCell).join(',')).join('\r\n');update()}};
 titleBox.oninput=body.oninput=update;update();
 if(db.folderWrite)$('#download').textContent='Save to folder · '+db.folderName;
 $('#download').onclick=()=>checkFile(titleBox.value,body.value)&&downloadOutput({title:fileName(titleBox.value),text:body.value});
}
