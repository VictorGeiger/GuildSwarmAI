'use strict';
// Local wall-clock schedules. A due brief is a task, never authority to spend.
function routineDate(d){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function nextRoutine(r,now=new Date()){
 const d=new Date(now);d.setHours(r.hour,r.minute,0,0);
 if(+d<=+now||routineDate(d)===r.last)d.setDate(d.getDate()+1);
 return +d
}
function validRoutine(r){
 return r&&typeof r.id==='string'&&/^[a-z0-9-]{1,64}$/i.test(r.id)&&
  typeof r.prompt==='string'&&r.prompt.trim()&&r.prompt.length<=4000&&
  Number.isInteger(r.hour)&&r.hour>=0&&r.hour<24&&Number.isInteger(r.minute)&&r.minute>=0&&r.minute<60&&
  (!r.expires||typeof r.expires==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.expires))&&Number.isFinite(r.next)
}
function queueRoutine(r){
 db.tasks.unshift({id:uid(),title:'Routine · '+r.prompt.slice(0,70),text:r.prompt,agent:db.crew[0]?.id||'agent',priority:'Normal'});
}
function checkRoutines(now=new Date()){
 if(!conn||document.hidden||!db.routines?.length)return;
 let count=0;
 for(const r of db.routines){
  if(!validRoutine(r)||r.paused||r.next>+now)continue;
  const day=routineDate(now);
  if(r.expires&&day>r.expires){r.paused=true;save();continue}
  if(r.last!==day){queueRoutine(r);r.last=day;count++}
  r.next=nextRoutine(r,now);save()
 }
 if(count){if(view==='Tasks'&&!modal.open&&!$('#filter')?.value)render();say(count+' scheduled brief(s) ready in Tasks')}
}
setInterval(()=>checkRoutines(),30000);
document.addEventListener('visibilitychange',()=>checkRoutines());
function routineStatus(r){
 return (r.paused?'Paused':r.expires&&routineDate(new Date(r.next))>r.expires?'Expired':'Next '+new Date(r.next).toLocaleString())
}
function routineChange(action,r,args={}){
 const list=db.routines??=[];
 if(action==='create'||action==='edit'){
  const data={...r,id:r?.id||uid(),prompt:args.prompt??r?.prompt,hour:args.hour??r?.hour,minute:args.minute??r?.minute,expires:args.expires??r?.expires??'',next:0};
  if(!validRoutine(data)||(!r&&list.length>=50))throw Error('Check the brief, local time and limit of 50 routines.');
  data.next=nextRoutine(data);
  if(r)Object.assign(r,data);else list.push(data);
  return data
 }
 if(!r||!list.includes(r))throw Error('Select a current routine by ID.');
 if(action==='delete')list.splice(list.indexOf(r),1);
 else if(action==='queue')queueRoutine(r);
 else if(action==='pause')r.paused=true;
 else if(action==='resume'){r.paused=false;r.next=nextRoutine(r)}
 else throw Error('Unknown routine action');
 return r
}
async function routineTool13(name,args={},approved=false){
 const list=db.routines||[],action=name==='routine.create'?'create':args.action;
 if(name==='routine.list')return JSON.stringify(list.map(r=>({...r,status:routineStatus(r)})));
 const r=action==='create'?null:list.find(x=>x.id===args.id);
 if(!r&&action!=='create')throw Error('Use routine.list and specify the exact ID.');
 if(modal.open||!['create','edit','pause','resume','queue','delete'].includes(action))throw Error('Cannot make that change now.');
 if(approved){
  const changed=routineChange(action,r,args);save();
  return JSON.stringify({action,id:changed.id})
 }
 const project=db;
 return new Promise(resolve=>{
  sheet('Review routine · '+action,'<p>'+escapeHTML(r?.prompt)+'</p><pre>'+escapeHTML(JSON.stringify(args,null,2))+'</pre><p>Device time · '+escapeHTML(Intl.DateTimeFormat().resolvedOptions().timeZone)+' · Queues a task for review.</p>',()=>{
   try{
    if(project!==db)throw Error('Project changed');
    const changed=routineChange(action,r,args);resolve(JSON.stringify({action,id:changed.id}))
   }catch(e){resolve(e.message)}
  },'Approve '+action);
  modal.addEventListener('close',()=>resolve('Denied'),{once:true})
 })
}
function addRoutines(){
 const b=document.createElement('button');b.textContent='Routines';b.id='routines';b.onclick=routinePanel;
 $('#actions').append(b)
}
function routinePanel(){
 const list=db.routines||[];
 sheet('Daily routines','<p>'+escapeHTML(Intl.DateTimeFormat().resolvedOptions().timeZone)+' · While this project is open, due briefs appear in Tasks. Missed days queue once on return. Review in Chat before sending. No background model calls.</p><button type="button" id="newDaily">New routine</button>'+
 list.map((r,i)=>'<div class="card"><b>'+escapeHTML(r.prompt)+'</b><p>'+escapeHTML(routineStatus(r))+'</p><div class="row wrap">'+['edit',r.paused?'resume':'pause','queue','delete'].map(a=>'<button type="button" data-r="'+i+'" data-op="'+a+'">'+(a==='queue'?'Queue now':a)+'</button>').join('')+'</div></div>').join(''));
 $('#newDaily').onclick=()=>routineEdit();
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
  const r=list[+b.dataset.r],op=b.dataset.op;
  if(op==='edit')return routineEdit(r);
  confirmAction(op+' routine “'+r.prompt+'”?',()=>routineChange(op,r))
 })
}
function routineEdit(r){
 const time=r?[r.hour,r.minute].map(n=>String(n).padStart(2,'0')).join(':'):'09:00';
 sheet('Daily brief','<label>Brief<textarea name="prompt" required maxlength="4000">'+escapeHTML(r?.prompt)+'</textarea></label><label>Every day at<input type="time" name="time" required value="'+time+'"></label><label>Last day (optional)<input type="date" name="expires" value="'+escapeHTML(r?.expires)+'"></label><small id="nextDaily"></small>',f=>{
  const [hour,minute]=f.get('time').split(':').map(Number);
  try{routineChange(r?'edit':'create',r,{prompt:f.get('prompt').trim(),hour,minute,expires:f.get('expires')})}
  catch(e){$('#nextDaily').textContent=e.message;return false}
 });
 const show=()=>{
  const [hour,minute]=$('#editor [name=time]').value.split(':').map(Number);
  $('#nextDaily').textContent=routineStatus({next:nextRoutine({...r,hour,minute}),expires:$('#editor [name=expires]').value})+' · '+Intl.DateTimeFormat().resolvedOptions().timeZone
 };
 $('#editor').oninput=show;show()
}
let cinemaState=null;
function exitCinema(){
 if(!cinemaState)return;
 const {overlay,scene,open,hall}=cinemaState;
 cinemaState=null;overlay.remove();document.body.classList.remove('cinematic');
 if(scene)scene.open=open;
 hall?.cinematic?.(false)
}
function addCinema(container){
 const b=document.createElement('button');b.textContent='⛶';b.title='Cinematic mode';b.setAttribute('aria-label',b.title);
 b.onclick=()=>{
  const scene=$('#tavern'),hall=view==='Station'?room.contentWindow:null;
  if(!scene&&!hall?.cinematic)return;
  const overlay=document.createElement('button');overlay.id='exitCinema';overlay.setAttribute('aria-label','Exit cinematic mode');
  overlay.onclick=exitCinema;
  cinemaState={scene,open:scene?.open,hall,overlay};
  if(scene)scene.open=true;
  hall?.cinematic?.(true);document.body.classList.add('cinematic');document.body.append(overlay);overlay.focus();
  say('Tap anywhere to return')
 };
 container.append(b)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')exitCinema()});
