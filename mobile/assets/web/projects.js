'use strict';
function initWorkspace(w){
 w.project??='Home';w.others??=[];w.files??=[];w.templates??=[];w.lounge??=[];
 return w;
}
function projectMenu(){
 if(run||social)return say('Stop the current session before switching.');
 const w=initWorkspace(db);
 sheet('Projects',field('title','Current project',w.project)+field('rules','Rules for every work request',w.rules,true)+
 field('memory','Shared project memory · review before approving',w.memory,true)+
 '<label class="choice"><input type="checkbox" name="share" '+(w.share?'checked':'')+'>Approve sharing memory with work agents</label><small>Rules and approved memory stay in this project. Settings → Shared context also applies to each work request here. Break Room uses only its own brief.</small>'+
 '<h3>Switch project</h3>'+w.others.map((o,i)=>'<button type="button" data-switch="'+i+'">'+escapeHTML(o.project)+'</button>').join('')+
 '<button type="button" id="createProject">＋ New project</button><h3>Project files</h3><button type="button" id="importText">Import text</button>'+
 '<label>Filter by origin<select id="origin"><option value="">All files</option><option>Imported</option><option>Chat</option></select></label>'+
 w.files.map((o,i)=>'<div class="card" data-origin="'+escapeHTML(o.origin)+'">' +escapeHTML(o.title)+'<details><summary>Preview</summary><p>'+escapeHTML(o.text)+'</p></details><button type="button" data-insert="'+i+'">Draft in chat</button><button type="button" data-export="'+i+'">Export</button></div>').join(''),
 f=>{
 const name=f.get('title').trim();
 if(!name||w.others.some(x=>x.project===name)){say('Choose a unique name');return false}
 Object.assign(w,{project:name,rules:f.get('rules'),memory:f.get('memory'),share:f.has('share')});
 },'Save project');
 function activate(next){
 if(run||social||db!==w)return;
 const {others,...old}=w;
 db=initWorkspace({...next,others:[old,...others.filter(x=>x!==next)]});
 modal.close();notice='';save();go('Chat');
 }
 $('#createProject').onclick=()=>sheet('New project',field('project','Name')+'<p>Starts with empty chats and default crew. Provider settings are copied. Device keys are shared.</p>',f=>{
 const name=f.get('project').trim();
 if(!name||[w,...w.others].some(x=>x.project===name)){say('Choose a unique name');return false}
 activate({...defaults(),project:name,provider:w.provider,models:{...w.models},economy:w.economy});
 });
 $('#origin').onchange=e=>modal.querySelectorAll('[data-origin]').forEach(el=>el.hidden=!!e.target.value&&el.dataset.origin!==e.target.value);
 $('#importText').onclick=async()=>{try{const t=await native('attach');if(db===w)saveFile(t,"Imported")}catch(e){say(e.message)}};
 for(const b of modal.querySelectorAll('[data-switch]'))b.onclick=()=>activate(w.others[b.dataset.switch]);
 for(const b of modal.querySelectorAll('[data-insert]'))b.onclick=()=>{const f=w.files[b.dataset.insert];modal.close();newChat(db.agent,f.title+'\n'+f.text)};
 for(const b of modal.querySelectorAll('[data-export]'))b.onclick=()=>native('document',{text:w.files[b.dataset.export].text}).catch(e=>say(e.message));
}
function saveFile(text,origin='Chat'){
 sheet('Save deliverable',field('title','Filename','Draft')+field('text','Content',text,true),f=>initWorkspace(db).files.push({id:uid(),origin,title:f.get('title'),text:f.get('text')}));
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
function breakRoom(){
 const draft=$('#topic')?.value||'';const w=initWorkspace(db),name=({forest:'Willowvale Inn',spire:'Moonlit Library',forge:'Ember Hearth',snow:'Winter Lodge',sea:'Tidepool',flower:'Ink Garden',gear:'Sun Workshop',cosmos:'Orbit Lounge'})[localStorage.getItem('guildswarmai.hall')]||'Willowvale Inn';
 $('#content').innerHTML='<div class="hearth"><h2>☕ '+name+'</h2><p>Private to this project. Only your topic and recent room messages go to the speakers. Nothing flows back to work chats.</p></div>'+
 w.lounge.slice(-24).map(m=>'<article><b>'+escapeHTML(m.name)+'</b><p>'+escapeHTML(m.text)+'</p></article>').join('')+
 '<label>Join the conversation<textarea id="topic" maxlength="600" placeholder="Share a short update or say hello"></textarea></label><button id="join">Post locally</button> <button class="primary" id="talk">'+(social?'Stop session':'Invite crew')+'</button>';
 $('.hearth').dataset.hall=localStorage.getItem('guildswarmai.hall')||'forest';
 $('#topic').value=draft;$('#join').onclick=()=>{const text=$('#topic').value.trim();if(text){$('#topic').value='';w.lounge.push({name:'You',text});save();render();main.scrollTop=main.scrollHeight}};
 $('#talk').onclick=()=>{
 if(social)return stopSocial();
 if(run)return say('Finish your workflow first');
 const menu=options(w.crew.map(a=>[a.id,a.name]),w.crew[0].id);
 sheet('Start a conversation?', ['First','Second'].map((s,i)=>'<label>'+s+' speaker<select name="who'+i+'">'+menu+'</select></label>').join('')+
 '<p>Two calls, up to 512 output tokens each, 15 seconds apart. Each speaker receives the last four short room excerpts, including any message you post. Leaving stops the session. API charges may apply.</p><small id="speakers"></small>',f=>{
 const pair=[0,1].map(i=>agent(f.get('who'+i)));
 if(pair[0]===pair[1]){say('Choose different speakers');return false}
 const session=social={};converse(session,w,pair);
 },'Approve two calls');
 const choices=modal.querySelectorAll('select');choices[1].selectedIndex=1;
 const labels=()=>$('#speakers').textContent=[...choices].map(c=>{const a=resolveAgent(agent(c.value));return a.provider+' / '+a.model}).join(' → ');
 choices.forEach(c=>c.onchange=labels);labels();
 };
}
function stopSocial(){
 const s=social;social=null;if(s?.call)native('stop',{call:s.call}).catch(()=>{});if(view==='Lounge')render();
}
async function converse(s,w,pair){
 try{
 for(const [i,a] of pair.entries()){
 if(i)await new Promise(resolve=>setTimeout(resolve,15000));
 if(s!==social||document.hidden||view!=='Lounge'||db!==w)return;
 const {provider,model}=resolveAgent(a);
 const text=await native('chat',{provider,model,maxTokens:512,call:s.call=uid(),system:'You are '+a.name+', '+a.role+' at a guild break. Respond casually in under 35 words. No work actions.',messages:[{role:'user',content:w.lounge.slice(-4).map(m=>m.name+': '+m.text.slice(0,300)).join('\n')||'Say hello.'}]});
 if(s!==social)return;
 s.call=null;w.lounge.push({name:a.name,text});save();render();main.scrollTop=main.scrollHeight;
 }
 }catch(e){if(s===social)say(e.message)}finally{if(s===social)stopSocial()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&social)stopSocial()});
function supportsPhoto(id){
 return !/embedding|text-only|instruct|gpt-3|tts|audio|image-gen/i.test(id)&&/gemini-(?:[2-9]|1\.5)|gpt-4(?:o|\.1|\.5|[-/]vision)|gpt-5|claude-(?:3|[a-z]+-4)|vision|llava|pixtral/i.test(id);
}
function previewAvatar(){
 const pick=$('#editor [name=avatar]'),preview=$('#avatarPreview');
 const style=localStorage.getItem('guildswarmai.hall');
 const draw=()=>{
  const i=Number(pick.value||0);
  const moon=style==='spire',cols=moon?3:4;
  const cell=(moon?[3,4,5,3]:style==='forge'?[11,10,12,9]:[4,0,1,2])[i];
  preview.style.backgroundImage='url(art/'+(moon?'atlas':'peoples')+'.png)';
  preview.style.backgroundSize=cols*76+'px auto';
  preview.style.backgroundPosition=-(cell%cols)*76+'px '+(-Math.floor(cell/cols)*76)+'px';
  preview.hidden=!pick.value;
 };
 pick.onchange=draw;draw();
}
