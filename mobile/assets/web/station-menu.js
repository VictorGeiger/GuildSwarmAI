'use strict';
// All actions stay local until a user explicitly sends a chat or accepts a plan.
window.openAgentMenu=function(id){
 const a=db.crew.find(x=>x.id===id);
 if(!a||modal.open||view!=='Station')return;
 const {provider,model}=resolveAgent(a);
 const heading='<p>'+escapeHTML(a.role)+' · '+escapeHTML(provider)+'</p>';
 const button=(key,title)=>'<button type="button" data-guild-action="'+key+'">'+title+'</button>';
 const inspect=()=>{
   const tasks=db.tasks.filter(t=>t.agent===id&&!t.done);
   sheet(a.name,heading+'<p class="muted">'+escapeHTML(model)+'</p>'+
     '<p>'+escapeHTML(a.personality||a.prompt||'')+'</p>'+
     '<h3>Open tasks · '+tasks.length+'</h3>'+
     tasks.map(t=>'<p>'+escapeHTML(t.title)+'</p>').join('')+button('back','Back to actions'));
   modal.querySelector('[data-guild-action]').onclick=()=>{modal.close();openAgentMenu(id)};
 };
 const waiting=db.threads.find(t=>t.checkpoint?.steps[t.checkpoint.next]?.agent===id);
 const pending=waiting&&!run?'<button id="reviewStage" type="button" class="primary" data-guild-action="review">Review · '+escapeHTML(waiting.title.slice(0,50))+'</button>':'';
 sheet(a.name,heading+pending+'<div id="liveStages" data-member="'+escapeHTML(id)+'">'+memberStatus(id)+guildProgress()+'</div>'+'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">'+
   button('chat','Chat')+button('inspect','Inspect')+button('assign','Assign task')+button('configure','Configure')+'</div>');
 mountCare(id);
 // A touch released in the iframe can dispatch a second click in the newly opened dialog.
 // Any new press inside the dialog is intentional. Keyboard activation has detail zero.
 const opened=performance.now();
 let pressed=false;
 modal.onpointerdown=()=>{pressed=true};
 const guard=e=>{
  if(!pressed&&e.detail>0&&performance.now()-opened<650){
   e.stopImmediatePropagation();e.preventDefault();
  }
 };
 modal.addEventListener('click',guard,true);
 modal.addEventListener('close',()=>{modal.removeEventListener('click',guard,true);modal.onpointerdown=null},{once:true});
 for(const b of modal.querySelectorAll('[data-guild-action]'))b.onclick=()=>{
   modal.close();
   switch(b.dataset.guildAction){
    case 'review':
     if(run||!waiting?.checkpoint)return;
     if(db.current!==waiting.id&&db.draft.trim()){
      db.notes.unshift({id:uid(),title:'Unsent draft',text:db.draft});db.draft='';say('Previous draft saved in Notes.');
     }
     db.current=waiting.id;db.agent=waiting.agent;notice='';save();go('Chat');break;
    case 'chat': if(run)return say('Finish or stop the current run first.');newChat(id);break;
    case 'inspect':inspect();break;
    case 'assign':entry(true,{agent:id,title:'',text:'',done:false});break;
    case 'configure':if(run)return say('Finish or stop the current run first.');member(a);break;
   }
 };
};

function memberStatus(id){
 const pending=db.threads.find(t=>t.checkpoint?.steps[t.checkpoint.next]?.agent===id);
 const state=run?.actor===id?run.status:pending?.checkpoint.reason||'Idle';
 const tasks=db.tasks.filter(t=>!t.done&&t.agent===id);
 return '<p>'+escapeHTML(state)+'</p>'+tasks.map(t=>'<p>◇ '+escapeHTML(t.title)+'</p>').join('');
}
function guildProgress(){
 return db.threads.filter(t=>t.checkpoint).map(t=>{
  const cp=t.checkpoint, working=run?.thread===t.id;
  return '<div class="card"><b>'+escapeHTML(t.title)+'</b><p>'+escapeHTML(working?'Working':cp.reason||'Paused')+' · '+(cp.next+1)+'/'+cp.steps.length+'</p>'+
   cp.steps.map((s,i)=>'<p>'+(i<cp.next?'✓ ':i===cp.next?'◆ ':'○ ')+escapeHTML(agent(s.agent)?.name||s.agent)+' · '+escapeHTML(s.instruction||'')+'</p>').join('')+'</div>';
 }).join('');
}
function refreshProgress(){
 const b=$('#activity');
 if(!b)return;
 const active=db.threads.find(t=>t.id===run?.thread&&t.checkpoint)||db.threads.find(t=>t.checkpoint);
 const cp=active?.checkpoint;
 b.hidden=!cp;
 if(cp)b.textContent=(run?.thread===active.id?'◆ '+agent(cp.steps[cp.next]?.agent)?.name:cp.reason||'Paused')+' · '+(cp.next+1)+'/'+cp.steps.length;
 const stages=$('#liveStages');
 if(modal.open&&stages)stages.innerHTML=(stages.dataset.member?memberStatus(stages.dataset.member):'')+guildProgress()||'No active runs';
 if(cp&&view==='Station')b.parentElement.scrollLeft=b.parentElement.scrollWidth;
}
