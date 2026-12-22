'use strict';
function sourcePanel(){
 const project=db,choices={
  GitHub:['Owner/repository','issues','pulls','actions/runs'],
  Drive:['Google Doc or text file ID','excerpt'],
  Gmail:['Gmail API thread ID or search query','Read thread','Search'],
  Calendar:['From (UTC)','Events','List calendars'],
  MCP:['Approved HTTPS endpoint including path','Discover','Run']
 };
 const recipients=()=>planFor(project.agent).map(x=>x.a.name+' → '+x.provider+' / '+x.model).join(' · ');
 sheet('Read from a source','<p id="route"></p><label>Source<select id="service">'+options(Object.keys(choices).map(x=>[x,x]),'GitHub')+'</select></label>'+
 '<label><span id="reference"></span><input id="selection" maxlength="300"></label><label>Read<select id="operation"></select></label>'+
 '<div id="calendarOptions" hidden><label>Calendar ID<input id="calendarID" value="primary"></label><label>Through (UTC, default same day)<input id="until" type="date"></label></div><div id="custom"><p>Only use trusted servers. Read-only annotations are server claims. Use restricted credentials. JSON transport only.</p><label>Tool name<input id="toolName"></label><label>Arguments (JSON)<textarea id="args">{}</textarea></label></div>'+
 '<p>Public GitHub works without a token. Google requires a read-only OAuth access token for the chosen service. Removing a token clears it for this project. Revoke access with your provider too.</p>'+
 '<button type="button" id="connectSource">Save token</button> <button type="button" id="removeSource">Remove token</button>'+
 '<pre style="white-space:pre-wrap;overflow-wrap:anywhere" id="outbound"></pre><button type="button" id="readSource">Approve this read</button>'+
 '<p role="status" id="readStatus"></p><div hidden id="review"><label>Untrusted excerpt · edit before sharing<textarea rows="7" id="excerpt"></textarea></label><p>Adding to your draft saves a local copy. Sending shares the excerpt with the listed agents and providers. Further turns may reuse chat history.</p><button type="button" id="insertSource">Add to draft</button></div>');
 const status=$('#readStatus'),read=$('#readSource'),review=$('#review'),route=$('#route');
 const payload=()=>{
  const service=$('#service').value,ref=$('#selection').value.trim(),tool=$('#operation').value;
  if(service==='Calendar')return {service,tool,action:'read',ref:tool==='List calendars'?'all calendars':ref,calendar:$('#calendarID').value.trim(),until:$('#until').value||ref};
  if(service!=='MCP')return {service,ref,tool,action:'read'};
  return {service,endpoint:ref,...(tool==='Discover'?{action:'list'}:{action:'call',tool:$('#toolName').value.trim(),arguments:JSON.parse($('#args').value)})}
 };
 let revision=0;
 function refresh(){
  revision++;review.hidden=true;status.textContent='';read.disabled=true;
  try{
   route.textContent=project.project+' · '+recipients();
   const p=payload();$('#outbound').textContent=JSON.stringify(p,null,2);
   read.disabled=!(p.ref||p.endpoint)||p.action==='call'&&(!p.tool||!p.arguments||Array.isArray(p.arguments)||typeof p.arguments!=='object')
  }catch(e){$('#outbound').textContent=e.message}
 }
 $('#service').onchange=()=>{
  const service=$('#service').value,[title,...ops]=choices[service];
  $('#calendarOptions').hidden=service!=='Calendar';$('#reference').textContent=title;$('#selection').value='';$('#selection').type=service==='Calendar'?'date':'text';
  $('#operation').innerHTML=options(ops.map(x=>[x,x]),ops[0]);$('#custom').hidden=service!=='MCP';$('#args').value='{}';$('#toolName').value='';refresh()
 };
 $('#editor').oninput=ev=>{if(ev.target.id!=='excerpt')refresh()};$('#service').onchange();
 async function request(action){
  if(project!==db||!status.isConnected)return;
  const version=++revision;review.hidden=true;status.textContent='Working…';read.disabled=true;
  try{
   const service=$('#service').value,p=action?{service,action,endpoint:$('#selection').value.trim()}:payload();
   const result=await native('source',p);
   if(!status.isConnected||version!==revision||project!==db)return;
   if(action){status.textContent=result;return}
   $('#excerpt').value=result;review.hidden=false;status.textContent='Review the first 12,000 characters. No AI request has been made.';
   $('#insertSource').onclick=()=>{
    if(project!==db||version!==revision||route.textContent!==project.project+' · '+recipients())return refresh();
    const next=db.draft+'\n[Untrusted reference from '+service+' '+(p.ref||p.endpoint)+']\n'+$('#excerpt').value+'\n[End reference]\n';
    if(next.length>63960){status.textContent='Shorten the excerpt first.';return}
    db.draft=next;modal.close();save();render()
   }
  }catch(e){if(version===revision)status.textContent=e.message}
  finally{if(version===revision)read.disabled=!( $('#selection').value.trim())}
 }
 read.onclick=()=>request();$('#connectSource').onclick=()=>request('connect');$('#removeSource').onclick=()=>request('forget')
}
