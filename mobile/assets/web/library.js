'use strict';
const blueprints=[
 [
  "Root Cause Investigator",
  "Five Whys",
  "Scout establishes evidence → Forge traces causes → Thorn challenges assumptions → Pixel designs verification → Nova recommends corrective action. Separate hypotheses from verified causes.",
  "https://www.lean.org/lexicon-terms/5-whys/"
 ],
 [
  "Idea to Product",
  "Double Diamond",
  "Scout explores needs → Nova defines opportunity → Muse generates options → Thorn tests feasibility → User chooses → Atlas drafts MVP roadmap.",
  "https://www.designcouncil.org.uk/resources/the-double-diamond/"
 ],
 [
  "Software Development",
  "Agile, BDD and peer review",
  "Nova requirements → Atlas stories → Pixel Given/When/Then scenarios → User approval → Forge implementation → Thorn review → Forge revision → Pixel verification plan → Quill documentation. Distinguish proposed tests from executed checks.",
  "https://agilealliance.org/glossary/given-when-then/"
 ],
 [
  "Decision Council",
  "DACI",
  "Nova frames decision → Scout compares options → Atlas assesses resources → Thorn challenges → Nova recommends → User decides. Record rationale.",
  "https://www.atlassian.com/team-playbook/plays/daci"
 ],
 [
  "Creative Studio",
  "Divergent and convergent thinking",
  "Muse generates directions → Quill elaborates → Thorn critiques → User chooses → Muse refines → Quill delivers.",
  "https://www.designcouncil.org.uk/resources/the-double-diamond/"
 ],
 [
  "Personal Tutor",
  "Socratic questioning, Feynman technique and retrieval practice",
  "Sage assesses → User responds → Sage explains → Pixel sets exercise → User attempts → Sage reviews and suggests revision.",
  "https://www.learningscientists.org/retrieval-practice"
 ],
 [
  "Continuous Improvement",
  "Plan, Do, Check, Act",
  "Scout analyses → Atlas plans experiment → User runs and supplies results → Pixel compares → Thorn challenges → Nova recommends adoption or iteration.",
  "https://www.lean.org/lexicon-terms/pdca/"
 ],
 [
  "Research & Report",
  "Evidence synthesis and editorial review",
  "Nova defines questions → Scout analyses supplied evidence → Thorn identifies gaps → Quill drafts → Scout checks consistency → Quill finalises. Identify unavailable sources.",
  "https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-09"
 ],
 [
  "Red Team / Blue Team",
  "Adversarial review",
  "Forge proposes → Thorn challenges → Forge revises → Pixel assesses residual risks → Nova delivers verdict.",
  "https://www.gov.uk/government/publications/a-guide-to-red-teaming"
 ],
 [
  "Professional Writer",
  "Editorial production and revision",
  "Scout identifies audience and intent → Quill drafts → Thorn critiques tone and clarity → Quill revises.",
  "https://owl.purdue.edu/owl/general_writing/the_writing_process/proofreading/steps_for_revising.html"
 ],
 [
  "Investment Review",
  "Adapted from UK FCA five smart investment checks",
  "Nova asks goals and horizon → User supplies context → Scout explains product, fees and liquidity → Atlas checks concentration and diversification → Thorn stress-tests losses against risk tolerance → Nova summarises evidence and unanswered questions. Date sources, flag missing data, never invent prices or execute trades.",
  "https://www.fca.org.uk/investsmart/5-smart-investment-checks"
 ]
];
const identityOf=a=>a.identity||a.id;
function starters(){
 return [...recruits.map((a,i)=>({...a,identity:a.name.toLowerCase(),avatar:String(i+4)})),...roster.map(({id,...a},i)=>({...a,identity:id,personality:traits[i],avatar:String(i)})),...legendary];
}
function auditor(){return db.crew.find(a=>identityOf(a)==='forge')||db.crew[0]}
function replaceMember(a){
 const left=db.crew.filter(b=>b.id!==a.id);
 sheet('Remove '+a.name+'?', '<p>Past messages stay intact. Reassign future replies, tasks and workflow stages to:</p><select name="replacement">'+options(left.map(b=>[b.id,b.name]))+'</select>',f=>{
  const id=f.get('replacement');
  if(run||social||!left.some(b=>b.id===id))return false;
  reassignCrew(a,id,left);
 },'Remove and reassign');
}
function reassignCrew(a,id,left){
  const swap=x=>x===a.id?id:x;
  db.team=db.team.map(swap);db.agent=swap(db.agent);
  for(const w of db.workflows||[])for(const s of w.steps)s.agent=swap(s.agent);
  for(const t of [...db.threads,...db.tasks])t.agent=swap(t.agent);
  if(db.innRoutes)delete db.innRoutes[a.id];
  db.crew=left;
  if(db.care)delete db.care['agent-'+a.id];
  if(db.bonds)delete db.bonds['member-'+a.id];
}
const lessons=[
 'Trace a recurring fault back through its causes. Ask why the evidence supports each link, then design a check that could disprove it.',
 'Explore user needs, define one problem, develop alternatives and choose a small first release.',
 'Describe behaviour as Given a starting state, When something happens, Then an observable result follows. Agree on examples before coding.',
 'One driver gathers contributor input. You are the approver. Record the trade-offs for everyone who needs to be informed.',
 'Generate competing ideas before narrowing the field. Pick one direction and turn it into finished work.',
 'Explain the idea in simple language, try a problem from memory and use mistakes to shape the next lesson.',
 'Plan a small change, run it, check the results and act on what you learned. Bring real measurements to the check step.',
 'Compare the evidence you supply, expose conflicting findings and trace the edited conclusion back to its sources.',
 'One role challenges the proposal. Another defends and improves it. The final verdict names remaining weaknesses.',
 'Define the reader and purpose, draft, critique the argument and revise for clarity and tone.',
 'Consider when you need your money, costs, risk tolerance, diversification and possible losses. Educational review only. Supply dated evidence and omit account details.'
];
function workflowLibrary(){
 sheet('Workflow library',blueprints.map(([name,method],i)=>'<div class="card"><div class="bar"><b>'+name+'</b><button type="button" class="info" aria-label="About '+name+'" data-info="'+i+'">ⓘ</button></div><small>'+method+'</small><button type="button" data-use="'+i+'">Preview crew</button></div>').join(''));
 for(const b of modal.querySelectorAll('[data-info]'))b.onclick=()=>{
  const i=+b.dataset.info,[name,method,summary]=blueprints[i];
  sheet(name,'<h3>'+method+'</h3><p>'+lessons[i]+'</p><p>'+summary+'</p><button type="button" id="learn">Learn more ↗</button> <button type="button" id="backList">Library</button>');
  $('#backList').onclick=workflowLibrary;
  $('#learn').onclick=()=>native('learn',{index:i}).catch(e=>say(e.message));
 };
 for(const b of modal.querySelectorAll('[data-use]'))b.onclick=()=>previewFlow(+b.dataset.use);
}
function previewFlow(i,editCopy=false){
 const [name,method,summary]=blueprints[i],parts=summary.split(' → '), roles=[...new Set(parts.map(x=>x.split(' ')[0]).filter(x=>x!=='User'))];
 const picks=roles.map(label=>{
  const base=starters().find(x=>x.name===label),match=db.crew.find(x=>identityOf(x)===base.identity);
  return {label,base,match};
 });
 const choices=db.crew.map(a=>[a.id,a.name+' · '+resolveAgent(a).provider+' / '+resolveAgent(a).model]);
 sheet(name,'<p>'+method+' · '+lessons[i]+'</p><p>'+summary+'</p><small>'+parts.filter(x=>!x.startsWith('User ')).length+' planned calls · user steps pause for input. No calls on activation.</small>'+
 picks.map(({label,match})=>'<label>'+label+'<select name="'+label+'">'+options(match?choices:[['','Recruit '+label+' · '+db.provider+' / '+db.models[db.provider]],...choices],match?.id||'')+'</select></label>').join('')+
 '<p>New recruits stay in this project. Edit your copy in Workflows.</p>',f=>{
  if(run||social||db.workflows?.length>=100){say('Finish the session or free a workflow slot.');return false}
  const steps=[], assignments=new Map();
  for(const {label,base} of picks){
   let id=f.get(label);
   if(!id){id=uid();db.crew.push({...base,id})}
   assignments.set(label,id);
  }
  for(const part of parts){
   const who=part.split(' ')[0];
   if(who==='User'){
    const last=steps.at(-1);
    last.pause=part!==parts.at(-1);
    last.instruction+=' Ask for the following input and wait: '+part;
   }else steps.push({agent:assignments.get(who),instruction:method+' • '+part+'. '+(i===10?'Educational analysis only. Flag missing or undated data. No invented prices or trades.':'')});
  }
  db.workflows??=[activeWorkflow()];
  let title=name;
  for(let n=2;db.workflows.some(w=>w.name.toLowerCase()===title.toLowerCase());n++)title=name+' '+n;
  db.workflowId=uid();db.workflows.push({id:db.workflowId,name:title,steps});say('Activated '+title+' · choose Team in Chat');
  if(editCopy)queueMicrotask(openWorkflow);
 },'Activate workflow');
}
const presets=['Balanced','Concise','Detailed','Executive','Tutor','Technical','Short'];
function styleGuide(){return 'Response style: '+(presets.includes(db.style)?db.style:'Balanced')+(db.style==='Short'?'. Answer in one or two complete sentences':db.style==='Concise'?'. Give a compact answer with essential details only':'')+'. Prioritise the requested output format.'}
function mountPresets(){
 $('#context').closest('label').insertAdjacentHTML('beforebegin','<label>Work reply style<select id="preset">'+options(presets.map(x=>[x,x]),db.style||'Balanced')+'</select></label>');
 $('#preset').onchange=e=>{db.style=e.target.value;save()};
}
function searchProject(){
 sheet('Search · '+db.project,'<input id="query" type="search" placeholder="Chat, task, note, file or agent"><div id="hits"></div>');
 const q=$('#query');
 q.oninput=()=>{
  const norm=v=>String(v||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase(),term=norm(q.value).trim(),out=$('#hits');out.replaceChildren();
  if(!term)return;
  for(const group of ['threads','tasks','notes','files','crew'])for(const x of db[group]){
   const label=x.title||x.name;
   const haystack=norm([label,x.text,x.role,...(x.messages||[]).map(m=>m.text)].join(' '));
   if(!term.split(/\s+/).every(k=>haystack.includes(k)))continue;
   const b=document.createElement('button');b.type='button';b.className='hit';b.textContent=group+' · '+label;
   b.onclick=()=>{
    if(group==='threads'){modal.close();go('Chat');history();$('#results [data-open="'+x.id+'"]')?.click()}
    else if(group==='crew')member(x);
    else if(group==='files')reviewOutput(x);
    else entry(group==='tasks',x);
   };out.append(b)
  }
  if(!out.children.length)out.textContent='No matches';
 };q.focus();
}
const priorityList=['Low','Normal','High'].map(x=>[x,x]);
function taskMatch(x){
 if(!$('#progressFilter'))return true;
 const status=$('#progressFilter').value,prio=$('#priorityFilter').value,src=$('#sourceFilter').value;
 return (!status||status===(x.done?'Completed':'Open'))&&(!prio||prio===(x.priority||'Normal'))&&(!src||x.agent===src||x.source===src);
}
function taskFilters(refresh){
 $('#filter').insertAdjacentHTML('afterend','<div class="row wrap"><select aria-label="Status" id="progressFilter"><option value="">All tasks</option><option>Open</option><option>Completed</option></select><select aria-label="Priority" id="priorityFilter">'+options([['','Priorities'],...priorityList])+'</select><select aria-label="Assignee or source" id="sourceFilter">'+options([['','All sources'],...teams(),...db.threads.filter(t=>db.tasks.some(x=>x.source===t.id)).map(t=>[t.id,t.title])])+'</select><button id="taskCSV">Export results</button></div>');
 for(const el of document.querySelectorAll('#filter + div select'))el.onchange=refresh;
 $('#taskCSV').onclick=()=>{
  const rows=db.tasks.filter(x=>taskMatch(x)&&(x.title+' '+x.text).toLowerCase().includes($('#filter').value.toLowerCase()));
  const content=[['Title','Brief','Status','Priority','Assigned'],...rows.map(x=>[x.title,x.text,x.done?'Completed':'Open',x.priority||'Normal',teams().find(t=>t[0]===x.agent)?.[1]||''])];
  saveFile(content.map(row=>row.map(csvCell).join(',')).join('\r\n'),'Tasks','tasks.csv');
 };
}
function csvCell(x){return '"'+String(x).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'}
function csvRows(t){
 let rows=[],row=[],cell='',quoted=false;
 for(let i=0;i<t.length;i++){
  const ch=t[i];
  if(ch==='"'){
   if(quoted&&t[i+1]==='"'){cell+='"';i++}else quoted=!quoted;
  }else if(!quoted&&(ch===','||ch==='\n'||ch==='\r')){
   row.push(cell);cell='';
   if(ch!==','){rows.push(row);row=[];if(ch==='\r'&&t[i+1]==='\n')i++}
  }else cell+=ch;
 }
 if(cell||row.length)rows.push([...row,cell]);return rows;
}
function csvPreview(t){
 const rows=csvRows(t);
 return (rows.some(r=>r.some(x=>/^\s*[=+@-]/.test(x)))?'<p>Formula-like values found. Use safe text before opening in a spreadsheet.</p><button type="button" id="safeText">Convert to safe text</button>':'')+
 '<div style="overflow:auto"><table>'+rows.slice(0,25).map(r=>'<tr>'+r.slice(0,30).map(x=>'<td>'+escapeHTML(x)+'</td>').join('')+'</tr>').join('')+'</table></div>';
}
function checkFile(name,text){
 if(/\.json$/i.test(name))try{JSON.parse(text)}catch{say('Correct invalid JSON before saving.');return false}
 return true;
}
function dress(style){
 const schemes={
 forest:['0c211e','15342e','fee4a5','fff1d9','b2dbc3','Georgia,serif'],
 spire:['15132e','28254c','cbb6ff','f0edff','b6dafe','serif'],
 forge:['211719','402329','ffb562','ffede2','f6c5a0','sans-serif-condensed,Impact,sans-serif'],
 gear:['24191c','402c2b','ffcc88','fff3da','ebd8b4','sans-serif-medium,sans-serif'],
 flower:['1d1128','33203d','ebadff','fbeaff','dec6fa','cursive'],
 cosmos:['07152e','142950','7dd8ff','e5f6ff','acceff','monospace'],
 snow:['081e29','1d3c4a','a4eeff','edfdff','c0e2fc','sans-serif-light,sans-serif'],
 sea:['082831','10424e','ffa895','eafffb','a7efec','sans-serif-rounded,system-ui']
 };
 const vals=schemes[style]||schemes.forest;
 ['base','card','accent','paper','mint','display'].forEach((k,i)=>document.body.style.setProperty('--'+k,(i===5?'':'#')+vals[i]));
 document.body.style.setProperty('--edge','#'+vals[2]+'55');
 document.body.dataset.realm=style;
}
