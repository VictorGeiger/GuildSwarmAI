'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const uid=()=>crypto.randomUUID(), providers={OpenRouter:'openai/gpt-4o-mini',OpenAI:'gpt-4o-mini',Gemini:'gemini-2.5-flash',Anthropic:'claude-sonnet-4-6'};
const roster=[
 ['agent','Nova','Coordinator','Organise the work and give clear, practical answers.'],
 ['scout','Scout','Analyst','Examine claims, assumptions, missing evidence and tradeoffs.'],
 ['quill','Quill','Writer','Write and edit with precision for the intended audience.'],
 ['forge','Forge','Developer','Design, debug and explain software. Include tests when useful.']
].map(([id,name,role,prompt])=>({id,name,role,prompt}));
const defaults=()=>({format:'guildswarmai-1',provider:'OpenRouter',models:{...providers},crew:roster.map(a=>({...a})),threads:[],tasks:[],notes:[],context:'',team:['scout','quill','agent'],agent:'agent',current:'',draft:''});
let db=defaults(),port,conn,view='Chat',pending=new Map(),run=null,room=null,notice='',toastTimer;
const say=text=>{const t=$('#toast');t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4000)};
window.addEventListener('message',e=>{
 if(e.data!=='mobile'||!e.ports[0]||port)return;
 port=e.ports[0];
 port.onmessage=ev=>{
  const r=JSON.parse(ev.data),p=pending.get(r.id);
  if(!p)return;
  if(typeof r.delta==='string'){p.delta?.(r.delta);return}
  pending.delete(r.id);clearTimeout(p.timer);
  if(r.error)p.reject(Error(r.error));else p.resolve(r.value);
 };
 if(view==='Settings')keyStatus();else if(view==='Chat')refreshConnection();
});
function native(op,data={},delta){
 return new Promise((resolve,reject)=>{
  if(!port)return reject(Error('Android connection unavailable. Reopen GuildSwarmAI.'));
  const id=uid(),timer=setTimeout(()=>{pending.delete(id);if(op==='chat')native('stop').catch(()=>{});reject(Error('Timed out. Check your connection.'));},op==='chat'?600000:180000);
  pending.set(id,{resolve,reject,timer,delta});port.postMessage(JSON.stringify({...data,id,op}));
 });
}
function save(after){
 if(!conn)return;
 const tx=conn.transaction('state','readwrite');tx.objectStore('state').put(db,'data');
 if(after)tx.oncomplete=after;
 tx.onabort=()=>say('Save failed. Export a backup before closing.');
}
function load(){
 const open=indexedDB.open('guildswarmai',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('state');
 open.onerror=()=>main.textContent='Storage unavailable. Reopen the app.';
 open.onsuccess=()=>{conn=open.result;const r=conn.transaction('state').objectStore('state').get('data');
 r.onsuccess=()=>{db=r.result||db;go(db.threads.length?'Chat':'Station')};};
}
function options(list,selected){return list.map(([id,title])=>'<option value="'+escapeHTML(id)+'" '+(id===selected?'selected':'')+'>'+escapeHTML(title)+'</option>').join('')}
const agent=id=>db.crew.find(a=>a.id===id)||db.crew[0];
const teams=()=>[...db.crew.map(a=>[a.id,a.name+' · '+a.role]),['team','Team · 3 steps']];
const thread=()=>db.threads.find(t=>t.id===db.current);
function sheet(title,body,submit,action='Save'){
 $('#editor').innerHTML='<div class="bar"><h2>'+escapeHTML(title)+'</h2><button type="button" id="cancel">Close</button></div>'+body+(submit?'<button class="primary" type="submit">'+action+'</button>':'');
 $('#cancel').onclick=()=>modal.close();
 $('#editor').onsubmit=e=>{e.preventDefault();if(submit&&submit(new FormData(e.target))!==false){modal.close();save();render()}};
 modal.showModal();
}
function confirmAction(text,fn){
 sheet('Please confirm','<p>'+escapeHTML(text)+'</p>',()=>{fn()},'Confirm');
}
function field(name,title,value='',long=false){
 return '<label>'+title+(long?'<textarea rows="5" maxlength="64000" name="'+name+'">'+escapeHTML(value)+'</textarea>':'<input required maxlength="160" name="'+name+'" value="'+escapeHTML(value)+'">')+'</label>';
}
const tabs=[['Station','✦'],['Chat','◌'],['Crew','♙'],['Tasks','✓'],['Notes','▤']];
$('nav').innerHTML=tabs.map(([name,icon])=>'<button data-view="'+name+'"><span>'+icon+'</span>'+name+'</button>').join('');
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.view)};
$('#settings').onclick=()=>go('Settings');
function go(next){view=next;render();main.scrollTop=0}
window.mobileBack=()=>{if(modal.open){modal.close();return true}if(view!=='Station'){go('Station');return true}return false};
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 $('#settings').classList.toggle('active',view==='Settings');
 if(view==='Station'){
  if(!room){room=document.createElement('iframe');room.id='space';room.onload=syncHall;room.src='room.html';room.title='Station';document.body.append(room)}
  room.hidden=false;main.hidden=true;renderStationRoster();syncHall();
  return;
 }
 if(room)room.hidden=true;
 main.hidden=false;
 if(view==='Chat')return chat();
 main.innerHTML='<section><div class="bar"><h1>'+view+'</h1><div id="actions"></div></div><div id="content"></div></section>';
 if(view==='Settings')settings();else if(view==='Crew')crew();else library(view==='Tasks');
}
function syncHall(){
 const hall=room?.contentWindow;
 if(!hall?.setCrew)return;
 hall.setCrew(db.crew.map(({id,name})=>({id,name})));
 if(run?.name)signal('start',run);
}
function signal(type,r,reason){
 try{room?.contentWindow.signal('agent.run.'+type,{agentId:r.actor,runId:r.call,trigger:'manual',turns:1,reason});}catch{}
}
function newChat(id,text=''){
 if(db.draft.trim()){db.notes.unshift({id:uid(),title:'Unsent draft',text:db.draft});say('Previous draft saved in Notes.')}
 db.current='';db.agent=id;db.draft=text;notice='';save();go('Chat');
}
function history(){
 sheet('Conversations','<input id="search" placeholder="Search chats"><div id="results"></div>');
 function results(){
  const term=$('#search').value.toLowerCase();
  $('#results').innerHTML=db.threads.filter(t=>(t.title+' '+t.messages.map(m=>m.text).join(' ')).toLowerCase().includes(term)).map(t=>'<div class="card"><button type="button" data-open="'+t.id+'">'+escapeHTML(t.title)+'</button><div class="row"><small class="fill">'+t.messages.length+' messages</small><button type="button" data-rename="'+t.id+'">Rename</button><button class="warn" type="button" data-del="'+t.id+'">Delete</button></div></div>').join('')||'<p>No conversations found.</p>';
 }
 results();$('#search').oninput=results;
 $('#results').onclick=e=>{
  const d=e.target.dataset;
  if(d.open){if(db.draft.trim()){db.notes.unshift({id:uid(),title:'Unsent draft',text:db.draft});say('Previous draft saved in Notes.')}db.current=d.open;db.agent=thread().agent||'agent';db.draft='';notice='';save();modal.close();render()}
  if(d.rename){const t=db.threads.find(t=>t.id===d.rename);modal.close();sheet('Rename chat',field('title','Title',t.title),f=>t.title=f.get('title'))}
  if(d.del){if(run?.thread===d.del)return;modal.close();confirmAction('Delete this conversation?',()=>{db.threads=db.threads.filter(t=>t.id!==d.del);if(db.current===d.del)db.current=''})}
 };
}
function scrollLatest(){const log=$('#log');if(log)log.scrollTop=log.scrollHeight}
window.addEventListener('resize',scrollLatest);
function chat(){
 const t=thread(),items=t?.messages||[];
 main.innerHTML='<section id="chat"><div class="row"><select aria-label="Active agent" id="who">'+options(teams(),db.agent)+'</select><button id="history">History</button><button class="sub" id="new">New</button></div>'+
 '<div id="log">'+(!items.length?'<div class="empty"><img src="sigil.svg" width="50" alt=""><h2>What are we working on?</h2><p class="muted">Choose a crew member or ask the team to analyse, draft and review.</p><button hidden id="connect" class="sub">Set up AI</button></div>':'')+
 items.map((m,i)=>'<article class="'+(m.user?'mine':'')+'"><div class="bar"><small>'+escapeHTML(m.user?'You':m.name)+'</small><div><button data-copy="'+i+'">Copy</button><button data-pin="'+i+'">Note</button><button data-task="'+i+'">Task</button></div></div><div class="text">'+(m.user?escapeHTML(m.text):window.renderReply(m.text))+'</div></article>').join('')+
 (notice?'<p class="warn">'+escapeHTML(notice)+'</p>':'')+(items.length&&items.at(-1).user&&!run?'<button class="sub" id="retry">Retry last request</button>':'')+'</div>'+
 '<small id="state">'+escapeHTML(run?agent(run.actor).name+' is working…':db.provider+' · '+db.models[db.provider])+'</small>'+
 '<div class="row" id="compose"><button class="sub" id="attach" aria-label="Attach text">＋</button><textarea rows="1" maxlength="64000" id="prompt" placeholder="Message your crew">'+escapeHTML(db.draft)+'</textarea><button class="primary" id="send">'+(run?'Stop':'Send')+'</button></div></section>';
 $('#log').scrollTop=$('#log').scrollHeight;
 requestAnimationFrame(scrollLatest);
 $('#who').onchange=e=>{db.agent=e.target.value;save();render()};
 if(run)drawStream(run);else refreshConnection();
 $('#history').onclick=history;$('#new').onclick=()=>newChat(db.agent);
 $('#prompt').oninput=e=>{db.draft=e.target.value;save();e.target.style.height='auto';e.target.style.height=Math.min(130,e.target.scrollHeight+2)+'px'};
 $('#send').onclick=()=>run?stop():send(false);
 
 if($('#retry'))$('#retry').onclick=()=>send(true);
 $('#attach').onclick=async()=>{try{const text=await native('attach');if(db.draft.length+text.length>63960)throw Error('Text too long');db.draft+='\n\nAttached text:\n'+text;save();render();say('Review the text before sending.')}catch(e){say(e.message)}};
 $('#log').onclick=async e=>{
  const d=e.target.dataset;
  if(d.copy!==undefined){try{await navigator.clipboard.writeText(items[d.copy].text);say('Copied')}catch{say('Long press the text to copy.')}}
  if(d.pin!==undefined||d.task!==undefined){const task=d.task!==undefined,m=items[d.task??d.pin];entry(task,{title:m.text.slice(0,52),text:m.text,agent:db.agent})}
 };
}
function planFor(mode){
 return (mode==='team'?db.team:[mode]).map(id=>{
  const a=agent(id);
  return {a:{...a},...resolveAgent(a)};
 });
}
async function refreshConnection(){
 const node=$('#state'),button=$('#connect');
 if(!node||run)return;
 const plan=planFor(db.agent),names=[...new Set(plan.map(x=>x.provider))];
 const routes=plan.map(x=>x.provider+' · '+(x.model||'Choose a model'));
 node.textContent=routes.length>1&&new Set(routes).size===1?'Team · '+routes[0]:routes.join(' → ');
 if(!port)return;
 try{
  const checks=await Promise.all(names.map(provider=>native('status',{provider})));
  if(node!==$('#state')||run)return;
  const missing=names.filter((_,i)=>!checks[i]);
  if(missing.length){
   node.textContent='Key needed · '+missing.join(', ');
   node.style.cursor='pointer';node.setAttribute('role','button');node.tabIndex=0;
   node.onclick=async()=>{try{await native('key',{provider:missing[0]});if(view==='Chat')render()}catch(e){say(e.message)}};
   node.onkeydown=e=>{if(['Enter',' '].includes(e.key))node.click()};
   if(button){button.hidden=false;button.textContent='Set up '+missing[0];button.onclick=node.onclick}
  }
 }catch{if(node===$('#state'))node.textContent='Cannot check saved keys'}
}
function drawStream(r){
 const log=$('#log');
 if(!log||r!==run||db.current!==r.thread||!r.partial)return;
 const follow=log.scrollHeight-log.scrollTop-log.clientHeight<70;
 let node=$('#live');
 if(!node){
  node=document.createElement('article');node.id='live';
  node.innerHTML='<small></small><div class="text"></div>';
  node.firstChild.textContent=r.name+' · writing';
  log.append(node);
 }
 node.lastChild.textContent=r.partial;
 if(follow)scrollLatest();
}
function keepPartial(r){
 if(!r.partial)return;
 const t=db.threads.find(t=>t.id===r.thread);
 if(t)t.messages.push({user:false,text:r.partial,name:r.name+' · interrupted',provider:r.provider,model:r.model,partial:true});
 r.partial='';save();
}
function stop(){
 if(!run)return;
 const r=run;r.cancel=true;keepPartial(r);
 native('stop').catch(()=>{});signal('end',r,'stopped');run=null;
 notice='Stopped. A provider may already have received the request.';render();
}
const capabilities='GuildSwarmAI 0.3.0 stores chats, drafts, notes, tasks and crew locally. The user can import text and export or restore workspace backups. You can only read the supplied instructions and conversation, and reply in text. You have no filesystem, script execution, browsing, remote control or independent device actions. Never claim to run code, access other chats or save files.';
async function send(retry,approved=false){
 if(run)return;
 const prompt=db.draft.trim(),mode=db.agent;
 if(!retry&&!prompt)return;
 if(!port)return say('Connecting to Android. Try again in a moment.');
 const plan=planFor(mode);
 if(plan.some(x=>!x.model))return say('Choose a model in Settings or Crew.');
 const previous=thread()?.messages||[];
 const recent=previous.slice(retry?-20:-19);
 const lastReply=recent.slice().reverse().find(m=>!m.user);
 const crossProvider=recent.some(m=>!m.user)&&lastReply?.provider!==plan[0].provider;
 if(!approved&&(mode==='team'||crossProvider)){
  const path=plan.map(x=>x.a.name+' · '+x.provider+' / '+x.model).join(' → ');
  sheet(mode==='team'?'Run the team?':'Share chat with another provider?',
   '<p>'+escapeHTML(path)+'</p><p>'+plan.length+' potentially billable request'+(plan.length===1?'':'s')+'. Each provider receives its agent instructions, shared context and up to 20 recent messages, including earlier replies.</p>',
   ()=>{setTimeout(()=>send(retry,true),0)},mode==='team'?'Run team':'Send');
  return;
 }
 const r=run={thread:db.current,actor:plan[0].a.id,call:uid(),partial:''};
 notice='';
 if(view==='Chat')render();
 const context=db.context;
 try{
  const names=[...new Set(plan.map(x=>x.provider))];
  for(const provider of names){
   const saved=await native('status',{provider});
   if(r.cancel)return;
   if(!saved)throw Error('Add your '+provider+' key. Tap the key reminder above your message. Nothing sent.');
  }
  if(db.current!==r.thread||db.agent!==mode||db.draft.trim()!==prompt||view!=='Chat')return;
  let t=thread();
  if(!t){t={id:uid(),title:prompt.slice(0,55),messages:[]};db.current=t.id;db.threads.unshift(t)}
  if(!retry){t.messages.push({user:true,text:prompt});db.draft=''}
  t.agent=mode;r.thread=t.id;save();
  const instructions=['Analyse the request and outline a solution.','Use the analysis to draft the requested result.','Review the draft and deliver a polished final answer to the user.'];
  for(let i=0;i<plan.length;i++){
   const {a,provider,model,effort}=plan[i];
   Object.assign(r,{actor:a.id,call:uid(),name:a.name,provider,model,partial:''});
   if(view==='Chat')render();
   const system=['You are '+a.name+', '+a.role+'.',a.personality,a.prompt,context,capabilities].filter(Boolean).join('\n');
   const messages=t.messages.slice(-20).map(m=>({role:m.user?'user':'assistant',content:m.text}));
   while(messages[0]?.role==='assistant')messages.shift();
   if(mode==='team'){
    if(i===0)messages.at(-1).content+='\n'+instructions[i];
    else messages.push({role:'user',content:instructions[i]});
   }
   signal('start',r);
   const text=await native('chat',{system,messages,provider,model,effort},delta=>{
    if(r.cancel)return;
    r.partial+=delta;
    if(!r.frame)r.frame=requestAnimationFrame(()=>{r.frame=0;drawStream(r)});
   });
   if(r.cancel)return;
   r.partial='';t.messages.push({user:false,text,name:a.name,provider,model});save();signal('end',r,'done');
  }
  if(view!=='Chat'||db.current!==t.id)say('Response saved in Chat history.');
 }catch(e){if(!r.cancel){keepPartial(r);signal('end',r,'error');notice=e.message;say(notice)}}
 finally{if(run===r){run=null;if(view==='Chat')render()}}
}
function entry(task,item){
 const list=task?db.tasks:db.notes;
 sheet(task?'Task':'Note',field('title','Title',item.title)+field('text',task?'Brief':'Note',item.text,true)+(task?'<label>Assigned to<select name="agent">'+options(teams(),item.agent)+'</select></label>':'')+
 (item.id?'<button class="warn" type="button" id="remove">Delete</button>':''),f=>{
   Object.assign(item,Object.fromEntries(f));if(!item.id){item.id=uid();list.unshift(item)}});
 if(item.id)$('#remove').onclick=()=>{modal.close();confirmAction('Delete this item?',()=>list.splice(list.indexOf(item),1))};
}
function library(task){
 const list=task?db.tasks:db.notes;
 $('#actions').innerHTML='<button class="primary">New '+(task?'task':'note')+'</button>';
 $('#actions button').onclick=()=>entry(task,{title:'',text:'',agent:db.agent});
 $('#content').innerHTML='<input id="filter" placeholder="Search '+view.toLowerCase()+'"><div id="list"></div>';
 function refresh(){
  const term=$('#filter').value.toLowerCase();
  $('#list').innerHTML=list.filter(x=>(x.title+' '+x.text).toLowerCase().includes(term)).map(x=>'<div class="card" data-id="'+x.id+'"><div class="bar"><b>'+escapeHTML(x.title)+'</b><button class="link" data-do="edit">Edit</button></div><p>'+escapeHTML(x.text.slice(0,340))+(x.text.length>340?'…':'')+'</p>'+
 (task?'<small>'+escapeHTML(x.agent==='team'?'Team':agent(x.agent).name)+' · '+(x.done?'Completed':'Open')+'</small>':'')+
 '<div class="row wrap">'+(task?'<button class="sub" data-do="done">'+(x.done?'Reopen':'Mark done')+'</button>':'<button data-do="task" class="sub">Make task</button>')+'<button class="link" data-do="chat">Draft in chat →</button></div></div>').join('')||'<div class="empty">No '+view.toLowerCase()+' here yet.</div>';
 }
 refresh();$('#filter').oninput=refresh;
 $('#list').onclick=e=>{
  const op=e.target.dataset.do;if(!op)return;
  const x=list.find(x=>x.id===e.target.closest('.card').dataset.id);
  if(op==='edit')entry(task,x);
  if(op==='done'){x.done=!x.done;save();refresh()}
  if(op==='task')entry(true,{title:x.title,text:x.text,agent:db.agent});
  if(op==='chat')newChat(task?x.agent:db.agent,x.title+'\n\n'+x.text);
 };
}
async function keyStatus(){
 const p=db.provider;try{
 const status=await native('status',{provider:p});
 if($('#key')&&db.provider===p)$('#key').textContent=status?'Manage saved key':'Add API key';
 }catch{if($('#key'))$('#key').textContent='Add API key'}
}
function validate(v){
 if(!v||typeof v.provider!=='string'||!['guildswarmai-1','starnet-mobile-2'].includes(v.format)||!Object.hasOwn(providers,v.provider)||!v.models)throw Error('Choose a GuildSwarmAI backup.');
 const string=s=>typeof s==='string',id=s=>string(s)&&/^[a-zA-Z0-9-]{1,64}$/.test(s);
 if(![v.tasks,v.notes,v.crew,v.threads].every(a=>Array.isArray(a)&&a.every(x=>x&&id(x.id))&&new Set(a.map(x=>x.id)).size===a.length)||
 !Object.keys(providers).every(k=>string(v.models[k]))||!string(v.context)||!string(v.draft)||
 !Array.isArray(v.team)||v.team.length!==3||!v.team.every(id=>v.crew.some(a=>a.id===id))||
 !roster.every(a=>v.crew.some(x=>a.id===x.id))||!v.crew.every(x=>[x.name,x.role,x.prompt].every(string))||
 ![...v.tasks,...v.notes].every(x=>string(x.title)&&string(x.text))||
 !v.threads.every(t=>string(t.title)&&Array.isArray(t.messages)&&t.messages.every(m=>string(m.text)&&(m.user===true||string(m.name)))))throw Error('Incomplete backup. No changes made.');
 const validAgent=x=>x==='team'||v.crew.some(a=>a.id===x);
 if(!validAgent(v.agent)||!string(v.current)||v.crew.some(a=>
    a.id==='team'||['provider','model','personality','effort','effortModel'].some(k=>k in a&&!string(a[k]))||
    (a.provider&&(!Object.hasOwn(providers,a.provider)||!a.model?.trim()))))
  throw Error('Invalid agent configuration. Nothing restored.');
 for(const t of v.threads)if(!validAgent(t.agent))t.agent='agent';
 v.format='guildswarmai-1';return v;
}
function settings(){
 $('#content').innerHTML='<div class="card"><h2>AI connection</h2><label>Provider<select id="provider">'+options(Object.keys(providers).map(x=>[x,x]),db.provider)+'</select></label>'+
 '<label>Model ID<input id="model" maxlength="180" value="'+escapeHTML(db.models[db.provider])+'"></label><button class="primary" id="key">Manage key</button> <button id="reset">Reset model</button>'+
 '<p class="muted">Use an API key with access to the selected model. Each send shares your agent instructions, shared context and up to 20 recent messages with the active agent’s provider, which can override this default. API charges may apply.</p></div>'+
 '<div class="card"><h2>Shared context</h2><label>Included in every request<textarea id="context" rows="4" maxlength="12000" placeholder="Your goals, preferences or project context">'+escapeHTML(db.context)+'</textarea></label></div>'+
 '<div class="card"><h2>Local data</h2><p class="muted">Chats, drafts, crew, notes and tasks are saved on this device. Backup files contain readable text. API keys are excluded.</p><div class="row wrap"><button id="backup" class="sub">Export backup</button><button id="restore" class="sub">Restore</button><button id="clear" class="warn">Clear workspace</button></div></div>'+
 '<small>GuildSwarmAI · 0.3.0</small><details class="card"><summary>What can it do?</summary><p>Browse models, personalise and reorder your crew, choose a provider per agent and adjust reasoning on supported models. Chat streams text where supported. Stop retains text already received.</p><p>Use Team for three sequential calls. Each step can send earlier replies to a different provider. Agents cannot execute code or control your phone.</p><p>Moving from a previous app? Restore a trusted JSON backup here and enter provider keys again. Choose your Station style separately.</p></details>';
 function resetInherited(){
  for(const a of db.crew)if(!a.provider&&!resolveAgent(a).effort){a.effort='';a.effortModel=''}
 }
 $('#provider').onchange=e=>{db.provider=e.target.value;resetInherited();save();settings()};
 $('#model').oninput=e=>{db.models[db.provider]=e.target.value.trim();resetInherited();save()};
 $('#reset').onclick=()=>{db.models[db.provider]=providers[db.provider];resetInherited();save();settings()};
 $('#context').oninput=e=>{db.context=e.target.value;save()};
 $('#key').onclick=async()=>{try{await native('key',{provider:db.provider});keyStatus()}catch(e){say(e.message)}};
 $('#backup').onclick=async()=>{try{const text=JSON.stringify(db);if(new Blob([text]).size>16777216)throw Error('Workspace exceeds the 16 MiB restore limit. Backup not written.');await native('backup',{text});say('Backup saved')}catch(e){say(e.message)}};
 $('#restore').onclick=async()=>{
  if(run)return say('Finish or stop the current request first.');
  try{const v=validate(JSON.parse(await native('restore')));confirmAction('Replace this workspace with '+v.threads.length+' chats, '+v.tasks.length+' tasks and '+v.notes.length+' notes? Restored instructions will be included in future requests. Only restore trusted files.',()=>{db=v;notice='';save(()=>say('Backup restored'))})}
  catch(e){say(e instanceof SyntaxError?'Invalid JSON file':e.message)}
 };
 $('#clear').onclick=()=>{if(run)return say('Stop your current request first.');confirmAction('Erase local conversations, notes, tasks and crew settings? Provider keys and art style remain.',()=>{db=defaults();notice=''})};
 setupPicker();keyStatus();
}
load();
