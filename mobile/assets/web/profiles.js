// Provider and model inheritance are independent. A model override is only
// valid for the provider that listed it, even if the global provider changes.
function effortSupported(provider,model){
 return provider==='DeepSeek'&&/^deepseek-(flash|v4-[\w-]+|chat|reasoner)$/.test(model)||provider==='OpenAI'&&['o3','o4-mini','gpt-5','gpt-5-mini'].includes(model);
}
function resolveAgent(a={}){
 const provider=Object.hasOwn(providers,a.provider)?a.provider:db.provider;
 const override=(a.provider||a.modelProvider)===provider&&typeof a.model==='string'&&a.model.trim();
 const model=override||db.models[provider];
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
 const filter=document.createElement('select');
 filter.setAttribute('aria-label','Model filter');
 filter.innerHTML=options([['all','All models'],['free','Free or free tier'],['paid','Paid rates'],['local','Local'],['vision','Vision'],['tools','Tools']],'all');
 const sort=document.createElement('select');sort.setAttribute('aria-label','Price order');
 sort.innerHTML=options([['list','Catalogue order'],['low','Lowest cost first'],['high','Highest cost first']],'list');
 sort.onchange=show;status.before(filter,sort);filter.onchange=show;
 let ids=[],loaded=false,loading=false;
 function show(){
  const term=search.value.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const matches=ids.filter(id=>passesFilter(provider,id,filter.value)&&term.every(t=>id.toLowerCase().includes(t)));
  if(sort.value!=='list')matches.sort((a,b)=>{
   const x=exampleCost(provider,a),y=exampleCost(provider,b);
   return x==null?Number(y!=null):y==null?-1:(x-y)*(sort.value==='low'?1:-1)
  });
  const out=document.createDocumentFragment();
  for(const id of matches){
   const option=document.createElement('button');
   option.type='button';option.textContent=id;option.dataset.price=priceInfo(provider,id,true);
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
   let result=JSON.parse(await native('models',{provider}));
   if(!picker.isConnected)return;
   if(result.features)features.set(provider,result.features);
   if(provider==='Ollama')result=result.ids;
   if(provider==="OpenRouter"&&result.rates){prices.OpenRouter=result.rates;routerDate=new Date().toISOString().slice(0,10);result=result.ids;if($("#price"))$("#price").textContent=priceInfo(db.provider,$("#model").value.trim())}
   if(!Array.isArray(result))throw Error();
   ids=[...new Set(result.filter(id=>typeof id==='string'&&id.length<=180&&/^[^\s\x00-\x1f]+$/.test(id)))].sort();
   if(!ids.length)throw Error();modelLists.set(provider,ids);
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
 $('#actions').innerHTML='<button class="primary">Add agent</button><button id="pipeline">Workflows</button>';
 $('#pipeline').onclick=openWorkflow;
 $('#actions').insertAdjacentHTML('beforeend','<button id="patterns">Templates</button>');
 $('#patterns').onclick=workflowLibrary;
 $('#actions button').onclick=()=>member({name:'',role:'Specialist',prompt:''});
 const flow=activeWorkflow(),count=flow.steps.length;
 $('#content').innerHTML='<button class="crew-flow" id="activeFlow"><span>Team workflow</span><b>'+escapeHTML(flow.name)+'</b><small>'+count+(count===1?' step':' steps')+' ›</small></button>'+
 db.crew.map((a,i)=>{
  const cfg=resolveAgent(a),id=escapeHTML(a.id),name=escapeHTML(a.name);
  return '<div class="card"><div class="row"><div class="avatar">'+escapeHTML(Array.from(a.name)[0])+'</div><div class="fill"><b>'+name+'</b><br><small>'+escapeHTML(a.role)+'</small></div>'+
   '<button class="crew-move" aria-label="Move '+name+' up" data-up="'+id+'" '+(!i?'disabled':'')+'>↑</button>'+
   '<button class="crew-move" aria-label="Move '+name+' down" data-down="'+id+'" '+(i===db.crew.length-1?'disabled':'')+'>↓</button></div>'+
   '<p class="crew-instructions muted">'+escapeHTML(a.prompt)+'</p>'+
   '<small>'+(a.provider?'':a.modelProvider===cfg.provider?'Custom model · ':'Default · ')+escapeHTML(cfg.provider+' · '+(cfg.model||'Choose model')+(cfg.effort?' · '+cfg.effort+' reasoning':''))+'</small>'+
   '<div class="row"><button data-edit="'+id+'" class="link">Edit</button><button data-chat="'+id+'" class="sub">Chat</button></div></div>';
 }).join('');
 document.querySelectorAll('#content .avatar').forEach((node,i)=>{
  const a=db.crew[i],img=guestImage(a,48);
  if(img)return node.replaceChildren(img);
  const c=document.createElement('canvas');c.width=c.height=96;
  node.redraw=()=>{if(paintHero(c.getContext('2d'),hallStyle(),skin(a),0,0,96,0,chosenLook(a)))node.replaceChildren(c)};
  node.redraw()
 });
 $('#activeFlow').onclick=openWorkflow;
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
 const removable=a.id;
 const cfg=resolveAgent(a);
 sheet('Agent profile','<label>Use template<select id="template">'+options([['',a.id?'Current profile':'Blank profile'],...starters().map((x,i)=>['r'+i,x.name+' · '+x.role]),...initWorkspace(db).templates.map((x,i)=>[String(i),x.name])],'')+'</select></label><label>Avatar<select name="avatar">'+options([['','Automatic'],['0','Coordinator'],['1','Scout'],['2','Scribe'],['3','Smith'],...recruits.map((x,i)=>[String(i+4),x.name])],a.avatar||'')+'</select></label><label>Detailed artwork<select name="artLook"></select></label><div id="avatarPreview"></div><button type="button" id="shuffleLook">Pick a random design</button><small>Automatic uses the guest artwork or your theme and art settings. Named designs stay fixed.</small>'+field('name','Name',a.name)+field('role','Role',a.role)+
  '<label>Personality<textarea rows="2" name="personality" maxlength="2000" placeholder="For example, direct and curious">'+escapeHTML(a.personality||'')+'</textarea></label>'+
  field('prompt','Instructions sent to your provider',a.prompt,true)+
  '<div class="route-card"><div class="bar"><b>AI connection</b><button class="link" type="button" id="agentReset">Use defaults</button></div>'+
  '<label>Provider<select id="agentProvider" name="provider">'+options([['','Use default · '+db.provider],...Object.keys(providers).map(p=>[p,p])],a.provider||'')+'</select></label>'+
  '<div id="agentRoute"></div><div id="agentEffort"><label>Reasoning effort<select name="effort">'+options([['','Model default'],['low','Low'],['medium','Medium'],['high','High']],cfg.effort)+'</select></label>'+
  '<p class="muted">Higher effort may increase response time and API charges. DeepSeek uses non-thinking mode by default; choose effort to enable thinking.</p></div></div>'+
  '<p class="muted">The selected provider receives this profile, shared context and recent messages. Manage keys in Settings.</p>'+
  '<label class="choice"><input type="checkbox" name="reuse">Save as reusable profile template</label>'+
  (removable?'<button type="button" class="warn" id="remove">Remove</button>':''),f=>{
   const values=Object.fromEntries(f);
   values.name=values.name.trim();values.role=values.role.trim();
   if(!values.name||!values.role){const input=$('#editor').elements[!values.name?'name':'role'];input.value='';input.reportValidity();return false}
   values.model=(values.model||'').trim();
   if(values.model&&/\s/.test(values.model)){const input=$('#agentModel');input.setCustomValidity('Choose a model ID without spaces.');input.reportValidity();return false}
   values.modelProvider='';
   if(!values.provider){
    if(override&&values.model)values.modelProvider=db.provider;
    else if(!reset&&a.modelProvider&&a.modelProvider!==db.provider){
     // Editing unrelated fields should retain a temporarily inactive model.
     values.modelProvider=a.modelProvider;values.model=a.model;
    }else values.model='';
   }
   if(values.provider&&!values.model){const input=$('#agentModel');input.value='';input.reportValidity();return false}
   const selected=resolveAgent(values);
   values.effort=selected.effort;
   values.effortModel=selected.effort?selected.model:'';
   values.identity=a.identity||a.id||"";if(values.reuse){delete values.reuse;db.templates.push({...values})}
   values.identity=a.identity||a.id||"";Object.assign(a,values);if(a.id)Object.assign(agent(a.id),values);if(!a.id){a.id=uid();db.crew.push(a)}
  });
 previewAvatar(a);
 $('#template').onchange=e=>{
  const v=e.target.value;
  if(!v&&!a.id)return member({name:'',role:'',prompt:''});
  const x=v.startsWith('r')?starters()[Number(v.slice(1))]:db.templates[v];if(!x)return;
  if(guestById(x)?.cue)playCue(guestById(x).cue);
  member({...x,id:a.id});
 };
 $('#cancel').textContent='Cancel';
 const selector=$('#agentProvider'),route=$('#agentRoute'),effort=$('#agentEffort'),choice=effort.querySelector('select');
 let override=false,reset=false;
 function updateRoute(initial){
  const p=selector.value||db.provider;
  const model=initial?cfg.model:db.models[p];
  override=!!selector.value||!!(initial&&a.modelProvider===p&&a.model);
  if(!initial)choice.value='';
  const updateEffort=id=>{choice.disabled=!effortSupported(p,id);
   effort.querySelector('p').textContent=choice.disabled?'Unavailable for this connection. Supported here for compatible DeepSeek and OpenAI models.':'Higher effort may increase response time and API charges. DeepSeek uses non-thinking mode by default; choose effort to enable thinking.'};
  updateEffort(model);
  route.innerHTML='<label>Model ID<input id="agentModel" name="model" maxlength="180" value="'+escapeHTML(model)+'" autocomplete="off" spellcheck="false" autocapitalize="off"></label>'+
   '<small id="fit"></small><p class="muted" id="routeHint" role="status"></p>';
  const input=$('#agentModel');
  modelPicker(input,p);
  function hint(){
   input.required=override;
   $('#fit').textContent=advice(input.value,$('#editor').elements.role.value,p);
   $('#editor').elements.role.oninput=hint;
   $('#routeHint').textContent=selector.value?'This agent always uses this provider and model.':
     override?'Custom model for '+p+'. Changing providers in Settings uses the new provider’s default model.':
     'Follows Settings. Choose another model above to customise this agent.';
  }
  hint();
  let previous=model;
  input.oninput=()=>{
   input.setCustomValidity('');reset=true;override=true;hint();
   const id=input.value.trim();
   if(previous!==id)choice.value='';
   previous=id;updateEffort(id);
  };
 }
 selector.onchange=()=>{reset=true;updateRoute(false)};
 $('#agentReset').onclick=()=>{reset=true;selector.value='';updateRoute(false)};
 updateRoute(true);
 if(removable)$('#remove').onclick=()=>{

  const paused=db.threads.some(t=>t.checkpoint?.steps.some(s=>s.agent===a.id));
  if(run||paused||social||round||db.crew.length<2){
   let warning=$('#agentWarning');
   if(!warning){warning=document.createElement('p');warning.id='agentWarning';warning.setAttribute('role','alert');$('#remove').before(warning)}
   warning.textContent=db.crew.length<2?'Add a replacement before removing your last crew member.':social||round?'End the break first.':'Finish or dismiss the active or paused workflow first.';
   warning.scrollIntoView({block:'nearest'});return;
  }
  modal.close();return replaceMember(a);
 };
}

function bindRoster(strip){
 let press,blocked;
 function cancelPress(block=false){
  if(!press)return;
  clearTimeout(press.timer);
  if(block)blocked=press.btn;
  press=null
 }
 function care(btn){
  const id=btn.dataset.chat;
  if(!btn.isConnected||view!=='Station'||modal.open||document.hidden)return;
  const found=room?.contentWindow?.focusCrew?.(id);
  openAgentMenu(id);
  if(found==='away')say('In the Tavern · care opened here')
 }
 strip.onpointerdown=e=>{
  cancelPress(true);
  const btn=e.target.closest('[data-chat]');
  if(!btn||!e.isPrimary||e.button!==0)return;
  blocked=null;
  press={btn,id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   cancelPress(true);care(btn)
  },480)};
  btn.setPointerCapture(e.pointerId)
 };
 strip.onpointermove=e=>{
  if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)cancelPress(true)
 };
 strip.onpointerup=e=>{if(press?.id===e.pointerId)cancelPress()};
 strip.onlostpointercapture=strip.onpointercancel=e=>{if(press?.id===e.pointerId)cancelPress(true)};
 strip.onscroll=()=>cancelPress(true);
 strip.oncontextmenu=e=>{if(e.target.closest('[data-chat]'))e.preventDefault()};
 strip.onkeydown=e=>{
  const btn=e.target.closest('[data-chat]');
  if(btn&&e.shiftKey&&e.key==='Enter'){e.preventDefault();care(btn)}
 };
 strip.onclick=e=>{
  const btn=e.target.closest('[data-chat]');if(!btn)return;
  if((btn===blocked&&e.detail)||modal.open){e.preventDefault();return}
  newChat(btn.dataset.chat)
 };
 window.addEventListener('blur',()=>cancelPress(true))
}
function renderStationRoster(){
 let strip=$('#stationRoster');
 if(!strip){
  strip=document.createElement('div');strip.id='stationRoster';
  strip.setAttribute('role','group');strip.setAttribute('aria-label','Chat with crew');
  room.after(strip);
  bindRoster(strip);
 }
 strip.innerHTML=db.crew.map(a=>'<button type="button" data-chat="'+escapeHTML(a.id)+'">'+escapeHTML(a.name)+'</button>').join('');
 strip.querySelectorAll("[data-chat]").forEach((btn,i)=>{btn.title="Tap to chat · Hold or Shift+Enter for care";crewChip(btn,db.crew[i])});
 addCinema(strip);
 strip.insertAdjacentHTML('beforeend','<button id="activity" hidden></button>');
 $('#activity').onclick=()=>sheet('Guild activity','<div id="liveStages">'+guildProgress()+'</div>');
 refreshProgress();
 strip.scrollLeft=0;
}

// Older backups keep their original three assignments. A named workflow is
// materialised on first save, so viewing or cancelling never mutates the backup.
function activeWorkflow(){
 if(db.workflows?.length)return db.workflows.find(w=>w.id===db.workflowId)||db.workflows[0];
 const instructions=[
  'Analyse the brief. Identify constraints, risks and open questions.',
  'Draft the requested deliverable using the analysis.',
  'Review the draft against the original brief, correct mistakes and present the final result.'
 ];
 return {id:'starter',name:'Analyse, draft & review',steps:db.team.map((agent,i)=>({agent,instruction:instructions[i]||''}))};
}
function openWorkflow(){
 const active=activeWorkflow();
 const drafts=(db.workflows?.length?db.workflows:[active]).map(w=>({
  id:w.id,name:w.name,steps:w.steps.map(s=>({...s}))
 }));
 let current=drafts.find(w=>w.id===active.id);const initial=JSON.stringify(drafts);
 const crewList=db.crew.map(a=>[a.id,a.name+' · '+a.role]);
 const stepLimit=24,flowLimit=100;
 const blank=()=>({agent:db.crew[0].id,instruction:''});
 function nameError(w){
  if(!w.name.trim())return 'Give this workflow a name.';
  return drafts.some(o=>o!==w&&o.name.trim().toLowerCase()===w.name.trim().toLowerCase())?'Choose a different name.':'';
 }
 function commit(){
  const invalid=drafts.find(nameError);
  if(invalid){
   current=invalid;draw();
   const name=$('#workflowName');name.setCustomValidity(nameError(invalid));name.reportValidity();
   return false;
  }
  db.workflows=drafts.map(w=>({...w,name:w.name.trim()}));
  db.workflowId=current.id;
  return true;
 }
 sheet('Team workflows',
  '<div id="flowLibrary"></div><div id="flowSteps"></div>'+
  '<button type="button" class="sub" id="stepAdd">＋ Add stage</button>'+
  '<p id="flowHint" class="muted">Save keeps all edits and activates the selected workflow. Opening Team starts an empty chat without sending anything.</p>'+
  '<button type="button" id="workflowChat" class="sub">Save &amp; open Team</button> ',commit,'Save');
 $('#workflowChat').disabled=!!run;
 $('#workflowChat').onclick=()=>{
  if(run||!commit())return;
  modal.close();newChat('team');
 };
 function addWorkflow(copy){
  const steps=copy?current.steps.map(s=>({...s})):[blank()];
  const base=copy?current.name.trim().slice(0,50)+' copy':'New workflow';
  let name=base;
  for(let n=2;drafts.some(w=>w.name.trim().toLowerCase()===name.toLowerCase());n++)name=base+' '+n;
  current={id:uid(),name,steps};drafts.push(current);draw();
  $('#workflowName').select();
 }
 function draw(){
  $('#flowLibrary').innerHTML='<label>Selected workflow<select id="workflowPick">'+
   '<optgroup label="Saved workflows">'+options(drafts.map(w=>[w.id,w.name.trim()||'Unnamed workflow']),current.id)+'</optgroup><optgroup label="Templates">'+options(blueprints.map(([name],i)=>['template:'+i,name]),'')+'</optgroup></select></label>'+
   '<div class="row"><button type="button" class="sub" id="flowNew">New</button><button type="button" class="sub" id="flowCopy">Duplicate</button>'+
   '<button type="button" class="warn" id="flowDelete">Delete</button></div>'+
   '<label>Workflow name<input required maxlength="64" id="workflowName" value="'+escapeHTML(current.name)+'"></label>'+
   '<div class="bar"><b id="stepCount"></b><small>Runs in order</small></div>';
  const pick=$('#workflowPick'),name=$('#workflowName');
  name.oninput=()=>{
   name.setCustomValidity('');current.name=name.value;
   pick.selectedOptions[0].textContent=current.name.trim()||'Unnamed workflow';
  };
  pick.onchange=()=>{if(pick.value.startsWith('template:')){
   const i=Number(pick.value.slice(9));pick.value=current.id;
   if(JSON.stringify(drafts)!==initial){say('Save your workflow edits before opening a template.');return}
   previewFlow(i,true);return
  }current=drafts.find(w=>w.id===pick.value);draw()};
  $('#flowNew').disabled=$('#flowCopy').disabled=drafts.length>=flowLimit;
  $('#flowNew').onclick=()=>addWorkflow(false);
  $('#flowCopy').onclick=()=>addWorkflow(true);
  const del=$('#flowDelete');
  del.disabled=drafts.length<2;
  del.onclick=()=>{
   if(!del.dataset.confirm){del.dataset.confirm='yes';del.textContent='Confirm delete';return}
   drafts.splice(drafts.indexOf(current),1);current=drafts[0];draw();
  };
  drawSteps();
  modal.scrollTop=0;
 }
 function drawSteps(focus){
  const steps=current.steps;
  const one=steps.length===1,full=steps.length>=stepLimit;
  $('#stepCount').textContent=steps.length+(one?' stage':' stages');
  $('#stepAdd').disabled=full;
  $('#stepAdd').textContent=full?'24 stage limit':'＋ Add stage';
  const list=$('#flowSteps');
  list.innerHTML=steps.map((s,i)=>{
   const move=(op,icon,title,disabled)=>'<button type="button" data-'+op+'="'+i+'" aria-label="'+title+' stage '+(i+1)+'" '+(disabled?'disabled':'')+'>'+icon+'</button>';
   return '<div class="flow-step"><div class="row"><b>'+(i+1)+'</b><select aria-label="Agent for stage '+(i+1)+'" name="step">'+options(crewList,s.agent)+'</select></div>'+
    '<small class="step-route"></small><textarea rows="2" name="instruction" maxlength="4000" aria-label="Instructions for stage '+(i+1)+'" placeholder="Stage instructions (optional)">'+escapeHTML(s.instruction)+'</textarea>'+
    '<label class="choice"><input type="checkbox" class="gate" '+(s.pause?'checked':'')+'>Pause for input after this stage</label>'+
    '<div class="step-tools">'+move('raise','↑','Raise',i===0)+move('lower','↓','Lower',i===steps.length-1)+move('repeat','Repeat','Repeat',full)+move('delete','Remove','Remove',one)+'</div></div>';
  }).join('');
  Array.from(list.children).forEach((card,i)=>{
   const step=steps[i];
   function showRoute(){
    const {provider,model}=resolveAgent(agent(step.agent));
    card.querySelector('.step-route').textContent=provider+' · '+(model||'Choose a model');
   }
   showRoute();
   card.querySelector('select').onchange=e=>{step.agent=e.target.value;showRoute()};
   card.querySelector('.gate').onchange=e=>step.pause=e.target.checked;
   card.querySelector('textarea').oninput=e=>step.instruction=e.target.value;
  });
  if(focus!=null)list.children[focus]?.scrollIntoView({block:'nearest'});
 }
 $('#flowSteps').onclick=e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled)return;
  const steps=current.steps;
  const [op,value]=Object.entries(button.dataset)[0],i=Number(value);
  if(op==='repeat'){steps.splice(i+1,0,{...steps[i]});drawSteps(i+1)}
  else if(op==='delete'){steps.splice(i,1);drawSteps(Math.min(i,steps.length-1))}
  else{
   const dest=i+(op==='raise'?-1:1);
   steps.splice(dest,0,steps.splice(i,1)[0]);drawSteps(dest);
  }
 };
 $('#stepAdd').onclick=()=>{current.steps.push(blank());drawSteps(current.steps.length-1)};
 draw();
}
