// Agent routing. Blank provider inherits the current global provider and model.
function effortSupported(provider,model){
 return provider==='OpenAI'&&['o3','o4-mini','gpt-5','gpt-5-mini'].includes(model);
}
function resolveAgent(a={}){
 const own=Object.hasOwn(providers,a.provider)&&typeof a.model==='string'&&a.model.trim();
 const provider=own?a.provider:db.provider;
 const model=own?a.model.trim():db.models[provider];
 const effort=effortSupported(provider,model)&&['low','medium','high'].includes(a.effort)
   &&(!a.effortModel||a.effortModel===model)?a.effort:'';
 return {provider,model,effort};
}

// Keep model edits local until a result is selected. Never send the search string.
function modelPicker(input,provider){
 const picker=document.createElement('details');
 picker.className='model-picker';
 picker.innerHTML='<summary>Browse '+escapeHTML(provider)+' models</summary>'+
  '<div class="row"><input type="search" placeholder="Search models" aria-label="Search models" autocomplete="off"><button type="button" class="link">Refresh</button></div>'+
  '<p role="status" class="muted"></p><div class="model-options"></div>';
 input.closest('label').after(picker);
 const search=picker.querySelector('input'),refresh=picker.querySelector('button'),
   status=picker.querySelector('p'),list=picker.querySelector('.model-options');
 let ids=[],loaded=false,loading=false;
 function show(){
  const term=search.value.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const matches=ids.filter(id=>term.every(t=>id.toLowerCase().includes(t)));
  const out=document.createDocumentFragment();
  for(const id of matches){
   const option=document.createElement('button');
   option.type='button';option.textContent=id;
   option.classList.toggle('active',id===input.value.trim());
   option.onclick=()=>{
    input.value=id;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    picker.open=false;
    picker.querySelector('summary').focus();
   };
   out.appendChild(option);
  }
  list.replaceChildren(out);list.scrollTop=0;
  status.textContent=matches.length?matches.length+' listed · Access depends on your account.':'No matches. Try a shorter search or enter a model ID.';
 }
 async function loadModels(){
  if(loading)return;
  loading=true;refresh.disabled=true;status.textContent='Looking up models…';
  try{
   const result=JSON.parse(await native('models',{provider}));
   if(!picker.isConnected)return;
   if(!Array.isArray(result))throw Error();
   ids=[...new Set(result.filter(id=>typeof id==='string'&&id.length<=180&&/^[^\s\x00-\x1f]+$/.test(id)))].sort();
   if(!ids.length)throw Error();
   loaded=true;show();
  }catch{
   loaded=false;list.replaceChildren();
   status.textContent='List unavailable. Check the key in Settings, refresh or enter a model ID manually.';
  }finally{loading=false;refresh.disabled=false}
 }
 picker.ontoggle=()=>{if(picker.open){if(!loaded)loadModels();else if(!loading)show()}};
 refresh.onclick=loadModels;
 search.oninput=()=>{if(loaded&&!loading)show()};
 search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 return picker;
}
function setupPicker(){
 modelPicker($('#model'),db.provider);
}

function crew(){
 $('#actions').innerHTML='<button class="primary">Add agent</button><button id="pipeline">Team</button>';
 $('#pipeline').onclick=()=>sheet('Team workflow',['Analyse','Draft','Review'].map((step,i)=>'<label>'+step+'<select name="step">'+options(teams().slice(0,-1),db.team[i])+'</select></label>').join(''),f=>{db.team=f.getAll('step')});
 $('#actions button').onclick=()=>member({name:'',role:'Specialist',prompt:''});
 $('#content').innerHTML='<p class="muted">Use the arrows to reorder your crew. Your team workflow stays the same.</p>'+
 db.crew.map((a,i)=>{
  const cfg=resolveAgent(a),id=escapeHTML(a.id),name=escapeHTML(a.name);
  return '<div class="card"><div class="row"><div class="avatar">'+escapeHTML(Array.from(a.name)[0])+'</div><div class="fill"><b>'+name+'</b><br><small>'+escapeHTML(a.role)+'</small></div>'+
   '<button class="crew-move" aria-label="Move '+name+' up" data-up="'+id+'" '+(!i?'disabled':'')+'>↑</button>'+
   '<button class="crew-move" aria-label="Move '+name+' down" data-down="'+id+'" '+(i===db.crew.length-1?'disabled':'')+'>↓</button></div>'+
   '<p class="crew-instructions muted">'+escapeHTML(a.prompt)+'</p>'+
   '<small>'+(a.provider?'':'Default · ')+escapeHTML(cfg.provider+' · '+(cfg.model||'Choose model')+(cfg.effort?' · '+cfg.effort+' reasoning':''))+'</small>'+
   '<div class="row"><button data-edit="'+id+'" class="link">Edit</button><button data-chat="'+id+'" class="sub">Chat</button></div></div>';
 }).join('');
 $('#content').onclick=e=>{
  const d=e.target.dataset;
  if(d.edit)return member(agent(d.edit));
  if(d.chat)return newChat(d.chat);
  if(!d.up&&!d.down)return;
  const i=db.crew.findIndex(a=>a.id===(d.up||d.down)),to=i+(d.up?-1:1);
  if(i<0||to<0||to>=db.crew.length)return;
  db.crew.splice(to,0,db.crew.splice(i,1)[0]);
  save();crew();
  $('#content').children[to+1].scrollIntoView({block:'nearest'});
 };
}
function member(a){
 const removable=a.id&&!roster.some(r=>r.id===a.id);
 const cfg=resolveAgent(a);
 sheet('Agent profile',field('name','Name',a.name)+field('role','Role',a.role)+
  '<label>Personality<textarea rows="2" name="personality" maxlength="2000" placeholder="For example, direct and curious">'+escapeHTML(a.personality||'')+'</textarea></label>'+
  field('prompt','Instructions sent to your provider',a.prompt,true)+
  '<label>Provider<select id="agentProvider" name="provider">'+options([['','Use default · '+db.provider],...Object.keys(providers).map(p=>[p,p])],a.provider||'')+'</select></label>'+
  '<div id="agentRoute"></div><div id="agentEffort"><label>Reasoning effort<select name="effort">'+options([['','Model default'],['low','Low'],['medium','Medium'],['high','High']],cfg.effort)+'</select></label>'+
  '<p class="muted">Higher effort may increase response time and API charges.</p></div>'+
  '<p class="muted">The selected provider receives this profile, shared context and recent messages. Manage keys in Settings.</p>'+
  (removable?'<button type="button" class="warn" id="remove">Remove</button>':''),f=>{
   const values=Object.fromEntries(f);
   values.name=values.name.trim();values.role=values.role.trim();
   if(!values.name||!values.role){const input=$('#editor').elements[!values.name?'name':'role'];input.value='';input.reportValidity();return false}
   values.model=(values.model||'').trim();
   if(values.provider&&!values.model){const input=$('#agentModel');input.value='';input.reportValidity();return false}
   const selected=resolveAgent(values);
   values.effort=selected.effort;
   values.effortModel=selected.effort?selected.model:'';
   Object.assign(a,values);if(!a.id){a.id=uid();db.crew.push(a)}
  });
 const selector=$('#agentProvider'),route=$('#agentRoute'),effort=$('#agentEffort'),choice=effort.querySelector('select');
 function updateRoute(initial){
  const p=selector.value;
  const model=p===a.provider&&p?a.model:db.models[p||db.provider];
  if(!initial)choice.value='';
  const updateEffort=id=>{effort.hidden=!effortSupported(p||db.provider,id);choice.disabled=effort.hidden};
  updateEffort(model);
  if(!p){route.innerHTML='<p class="muted">Follows Settings · '+escapeHTML(model||'Choose model')+'</p>';return}
  route.innerHTML='<label>Model ID<input required id="agentModel" name="model" maxlength="180" value="'+escapeHTML(model)+'" autocomplete="off"></label>';
  const input=$('#agentModel');
  modelPicker(input,p);
  let previous=model;
  input.oninput=()=>{
   const id=input.value.trim();
   if(previous!==id)choice.value='';
   previous=id;updateEffort(id);
  };
 }
 selector.onchange=()=>updateRoute(false);
 updateRoute(true);
 if(removable)$('#remove').onclick=()=>{modal.close();confirmAction('Remove this agent? Saved messages will remain.',()=>{
  db.team=db.team.map(id=>id===a.id?'agent':id);for(const t of db.threads)if(t.agent===a.id)t.agent='agent';db.crew=db.crew.filter(r=>r.id!==a.id);if(db.agent===a.id)db.agent='agent';for(const t of db.tasks)if(t.agent===a.id)t.agent='agent';
 })};
}

function renderStationRoster(){
 let strip=$('#stationRoster');
 if(!strip){
  strip=document.createElement('div');strip.id='stationRoster';
  strip.setAttribute('role','group');strip.setAttribute('aria-label','Chat with crew');
  room.after(strip);
  strip.onclick=e=>{if(e.target.dataset.chat)newChat(e.target.dataset.chat)};
 }
 strip.innerHTML=db.crew.map(a=>'<button type="button" data-chat="'+escapeHTML(a.id)+'">'+escapeHTML(a.name)+'</button>').join('');
 strip.scrollLeft=0;
}
