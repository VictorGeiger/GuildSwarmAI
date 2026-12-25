'use strict';
const formats={source:'Source project ZIP',pdf:'PDF report',docx:'Editable Word document',plan:'Implementation plan',analysis:'Analysis and recommendations'};
function outputChoices(cp){
 return '<details id="workOutputs" class="card" '+(cp.outputs?.length?'open':'')+'><summary>Deliverables · optional</summary><small>Chat is always included. Files appear in Projects → Deliverables. Source is generated, never run. Large briefs may need several requests.</small>'+
 Object.entries(formats).map(([k,v])=>'<label class="choice"><input type="checkbox" name="output" value="'+k+'" '+(cp.outputs?.includes(k)?'checked':'')+'>'+v+'</label>').join('')+'<label class="choice"><input type="checkbox" id="extended" name="extended" '+(cp.extended?'checked':'')+'>Allow up to 8,192 tokens on the last step</label><small>Optional for larger files. May cost more. Economy overrides this option. Check model limits.</small></details>'
}
function outputRequest(cp){
 if(!cp.outputs?.length)return '';
 const docs=cp.outputs.filter(k=>k!=='source').map(k=>'file:'+k+({plan:'.md',analysis:'.md'}[k]||'.'+k));
 return ['Deliver these outputs in your final reply. Use separate fenced blocks, opening with three backticks immediately followed by file:relative/path.ext on its own line. Close each block. No placeholders.',
 cp.outputs.includes('source')?'Write a complete small runnable source project including README.md with setup, dependency manifest and source files in folders. Use relative paths. Never claim execution.':'',
 docs.length?'Write separate documents with Markdown headings, lists and pipe tables as plain UTF-8 text in these blocks: '+docs.join(', '):''].join(' ')
}
function safePath(path){
 return typeof path==='string'&&path.length<=170&&path.split('/').every(p=>/^[\w.@+-][\w .@+-]{0,90}$/.test(p)&&!/[. ]$/.test(p)&&!/^(\.git|\.env|con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(p))
}
function collectOutputs(cp,text){
 const files=[],docs=[],names=new Set(),requested=cp.outputs;
 const stamp=uid().slice(0,8);
 for(const m of text.matchAll(/^\x60{3}file:\s*([^\r\n]+)\r?\n([\s\S]*?)\r?\n\x60{3}[ \t]*\r?$/gm)){
  const path=m[1].trim(),key=path.toLowerCase();
  if(!safePath(path)||names.has(key)||!m[2].trim())continue;
  names.add(key);
  const type=/\.pdf$/i.test(path)?'pdf':/\.docx$/i.test(path)?'docx':key==='plan.md'?'plan':key==='analysis.md'?'analysis':'';
  if(type&&requested.includes(type))docs.push({type,title:stamp+'-'+path.split('/').pop(),text:m[2]});
  else if(requested.includes('source'))files.push({path,text:m[2]})
 }
 if(files.length)docs.push({type:'source',title:'Source-'+stamp+'.zip',text:files.map(f=>f.path).join('\n'),parts:files});
 for(const d of docs)db.files.push({...d,id:uid(),origin:'Workflow'});
 const missing=requested.filter(k=>!docs.some(d=>d.type===k));
 if(missing.length)return 'Missing or incomplete: '+missing.map(k=>formats[k]).join(', ')+'. Ask for the missing files again.';
 if(files.length&&(!files.some(f=>/README\.md$/i.test(f.path))||files.length<2))return 'Partial source saved. Check for missing files before use.';
 return 'Saved in Projects → Deliverables. Review before use.'
}
function spriteSettings(){
 const choices=[['chibi','Chibi'],['detailed','Detailed Pixel Art']];
 $('#preset').closest('label').insertAdjacentHTML('afterend','<h3>Crew artwork</h3><label>Device default<select id="artDefault">'+options(choices,localStorage.getItem('guild.crewStyle')||'chibi')+'</select></label><label>This project<select id="artLocal">'+options([['','Use device default'],...choices],db.crewStyle||'')+'</select></label>');
 $('#artDefault').onchange=e=>localStorage.setItem('guild.crewStyle',e.target.value);
 $('#artLocal').onchange=e=>{db.crewStyle=e.target.value;save()}
}
function deliveries(){
 const list=db.files.filter(f=>f.origin!=='Imported');
 sheet('Deliverables',list.map((f,i)=>'<div class="card"><b>'+escapeHTML(f.title)+'</b><small>'+escapeHTML(f.origin||'Project')+'</small><button type="button" data-open="'+i+'">Review</button> <button type="button" data-out="'+i+'">Download</button></div>').join('')||'<p>Save a reply or select outputs when approving a workflow.</p>');
 for(const b of modal.querySelectorAll('[data-open]'))b.onclick=()=>reviewOutput(list[b.dataset.open]);
 for(const b of modal.querySelectorAll('[data-out]'))b.onclick=()=>downloadOutput(list[b.dataset.out])
}
function reviewOutput(f){
 if(!f.parts)return saveFile(f.text,f.origin,f.title,f);
 const missing=[];
 if(!f.parts.some(p=>/README\.md$/i.test(p.path)))missing.push('README');
 if(!f.parts.some(p=>/(package\.json|requirements\.txt|pom\.xml|build\.gradle(\.kts)?|pyproject\.toml|go\.mod|Cargo\.toml|pubspec\.yaml)$/i.test(p.path)))missing.push('dependency manifest');
 sheet(f.title,'<p>Generated · not executed or tested</p>'+(missing.length?'<p>Check for missing '+missing.join(' and ')+'.</p>':'')+'<button type="button" id="bundle">Download ZIP</button>'+f.parts.map((p,i)=>'<details><summary>'+escapeHTML(p.path)+'</summary><button type="button" data-part="'+i+'">Download file</button><pre style="white-space:pre-wrap">'+escapeHTML(p.text)+'</pre></details>').join(''));
 $('#bundle').onclick=()=>downloadOutput(f);
 for(const b of modal.querySelectorAll('[data-part]'))b.onclick=()=>{
  const p=f.parts[b.dataset.part];downloadOutput({title:p.path.split('/').pop(),text:p.text,raw:true})
 }
}
async function downloadOutput(f){
 try{
  if(f.parts||f.raw||/\.(pdf|docx)$/i.test(f.title))await native('publish',{name:f.title,text:f.text,parts:f.parts,raw:f.raw});
  else await native('document',{name:fileName(f.title),text:f.text});
  say('Exported')
 }catch(e){say(e.message)}
}
function imageForm(){
 sheet('Generate image','<label>Image model<select name="model" id="artModel"><option value="OpenAI">OpenAI · GPT Image 2.6 Sunburst</option></select></label><button type="button" id="discoverArt">Find compatible models</button><small id="catalogNotice">Lists supported OpenAI image generators. Access depends on your account.</small><label>Output<select name="size" id="artSize"></select></label><small id="customWarning" hidden>Experimental. The provider may reject this size or return different dimensions. Charges may apply. No automatic retry or resizing.</small><label>Width (px)<input type="number" name="width" min="1" step="1" max="2147483647" value="1024" required></label><label>Height (px)<input type="number" name="height" min="1" step="1" max="2147483647" value="1024" required></label><label>Style<select id="imageStyle">'+options(['As described','Pixel art','Watercolour','Anime','Oil painting','Photographic','Illustration','Custom'].map(x=>[x,x]),'As described')+'</select></label><input id="customStyle" aria-label="Custom style" hidden maxlength="300">'+field('prompt','Describe the image','',true)+'<p>One image request using the selected provider key. Charges may apply. Only the prompt and size are sent. Download before closing.</p><div id="artResult" role="status"></div>',f=>{
  const [provider,chosen]=f.get('model').split('/'),model=chosen||'gpt-image-2.6-sunburst',size=f.get('width')+'x'+f.get('height'),style=$('#imageStyle').value,extra=style==='Custom'?$('#customStyle').value.trim():style==='As described'?'':style,prompt=f.get('prompt').trim()+(extra?'\nStyle: '+extra:''),box=$('#artResult'),submit=$('#editor [type=submit]');
  if(!/^[1-9]\d{0,9}x[1-9]\d{0,9}$/.test(size)||size.split('x').some(n=>Number(n)>2147483647)){box.textContent='Use positive whole pixels for width and height.';return false}
  if(style==='Custom'&&!extra){box.textContent='Describe your custom style.';return false}
  if(!f.get('prompt').trim()||prompt.length>4000){box.textContent='Enter 1–4000 characters.';return false}
  submit.disabled=true;box.textContent='Generating…';
  (async()=>{
   if(!await native('status',{provider}))throw Error('Add a '+provider+' API key in Settings first.');
   if(!box.isConnected)return;
   const data=await native('generate',{provider,model,size,prompt});
   if(!box.isConnected)return;
   const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=img.width;canvas.height=img.height;
   canvas.getContext('2d').drawImage(img,0,0);
   const save=document.createElement('button');save.type='button';save.textContent='Download PNG';
   save.onclick=()=>native('publish',{name:'Artwork.png',png:canvas.toDataURL().split(',')[1]}).catch(e=>say(e.message));
   box.replaceChildren(canvas.width+' × '+canvas.height+(size===canvas.width+'x'+canvas.height?'':' · provider returned a different size'),canvas,save);
   canvas.style.cssText='display:block;max-width:100%;width:100%;image-rendering:pixelated';
  })().catch(e=>box.textContent=e.message).finally(()=>submit.disabled=false);
  return false
 },'Generate');
 $('#artModel').onchange=()=>{$('#artSize').innerHTML=options([['1024x1024','Square · 1024 × 1024'],...($('#artModel').value.split('/')[0]==='OpenAI'?[['1536x1024','Landscape · 1536 × 1024'],['1024x1536','Portrait · 1024 × 1536']]:[]),['custom','Custom · experimental']],'1024x1024')};
 $('#discoverArt').onclick=async e=>{
  const button=e.target,select=$('#artModel'),info=$('#catalogNotice');button.disabled=true;
  const found=[];
  for(const provider of ['OpenAI']){
   try{
    const models=JSON.parse(await native('artModels',{provider}));
    for(const m of models){
     const value=provider+'/'+m;
     if(![...select.options].some(o=>o.value===value)&&!['gpt-image-2.6-sunburst'].includes(m))select.add(new Option(provider+' · '+m,value));
    }
    found.push(provider+' · '+models.length)
   }catch{found.push(provider+' unavailable')}
  }
  info.textContent=found.join(' / ')+' compatible catalogue entries. Default options remain for manual access.';button.disabled=false
 };
 $('#imageStyle').onchange=e=>$('#customStyle').hidden=e.target.value!=='Custom';
 for(const input of modal.querySelectorAll('[name=width],[name=height]'))input.oninput=()=>{
  $('#artSize').value='custom';$('#customWarning').hidden=false;
 };
 const dimensions=()=>{
  const custom=$('#artSize').value==='custom';
  $('#customWarning').hidden=!custom;
  if(custom)return;
  const [w,h]=$('#artSize').value.split('x');$('#editor [name=width]').value=w;$('#editor [name=height]').value=h};
 $('#artSize').onchange=dimensions;$('#artModel').addEventListener('change',dimensions);
 $('#artModel').value='OpenAI';$('#artModel').onchange()
}
async function previewPDF(text,page){
 const box=$('#pageView');box.textContent='Preparing preview…';
 try{
  const [total,data]=(await native('page',{text,page})).split(':');
  if(!box.isConnected)return;
  const img=new Image();img.src='data:image/png;base64,'+data;img.style.width='100%';
  box.replaceChildren(img,'Page '+(page+1)+' of '+total);
  for(const n of [page-1,page+1])if(n>=0&&n<Number(total)){
   const b=document.createElement('button');b.type='button';b.textContent=n<page?'Previous':'Next';b.onclick=()=>previewPDF(text,n);box.append(b)
  }
 }catch(e){box.textContent=e.message}
}
