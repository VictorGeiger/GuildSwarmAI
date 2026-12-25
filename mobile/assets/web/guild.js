'use strict';
const recruits=[
 ['Pixel','QA Tester','Meticulous, playful and curious','Turn requirements into reproducible tests. Include edge cases, expected results and severity. Distinguish proposed tests from observed results.',1],
 ['Sage','Tutor','Patient, encouraging and plain-spoken','Assess what the learner knows, explain one idea with a concrete example, then offer a practice question.',0],
 ['Thorn','Devil’s Advocate','Sceptical, fair and candid','Give the strongest counterargument. Identify hidden assumptions, evidence that would change your view and one practical mitigation.',3],
 ['Atlas','Project Planner','Pragmatic and methodical','Break work into milestones, owners, dependencies and acceptance criteria. Ask about missing constraints and flag schedule risks.',2],
 ['Muse','Creative Director','Imaginative, warm and bold','Offer three distinct creative directions with trade-offs and a small prototype idea for the most promising one.',2]
].map(([name,role,personality,prompt,avatar])=>({name,role,personality,prompt,avatar:String(avatar)}));
const traits=['Warm and decisive. Turn messy ideas into clear next steps.','Curious and observant. Point out uncertainty and ask precise questions.','Witty and thoughtful. Use vivid, economical language.','Direct and practical. Explain the trade-offs behind every fix.'];
function upgradeGuild(w){
 if(!w)return;
 migrateRoutes(w);delete w.freshPost;
 for(const a of w.crew){
  const i=recruits.findIndex(b=>b.name===a.name&&b.role===a.role);
  if(!a.identity&&i>=0){a.identity=a.name.toLowerCase();if(a.avatar===recruits[i].avatar)a.avatar=String(i+4)}
 }
 for(const k of Object.keys(providers))w.models[k]??=providers[k];

 (w.others||[]).forEach(upgradeGuild);
}
function news(){
 sheet('New in 0.11.2','<p>Press Enter to send in the Tavern. Recover failed turns without losing your chat. New Legendary Guests use simpler prompts. Try custom image sizes and open Markdown attachments for the full answer.</p><p> Open Projects for deliverables and image generation. Select files at workflow approval. Choose your crew artwork in Settings.</p><p>Visit 🍺 Tavern to invite your crew, throw a mug or start a fresh conversation. In Crew, try the workflow library and recruit missing specialists. Find project search under Projects.</p><h3>Visit the Guild</h3><p>Tap a character once for work and care. Try treats and games to find favourites. Friendship lasts, even when you’re away.</p><h3>Meet by the fire</h3><p>Invite your crew, try sound effects and set separate Tavern models. Tap a reply to finish it instantly.</p><h3>AI Connections</h3><p>Choose Grok, sign in through OpenRouter or connect Ollama. Ollama Cloud uses its own key, separate from a private PC. Test your model before a long round.</p><p>Find nine starter profiles and five fictional Legendary Guests in Crew → Add agent.</p>');
}
const features=new Map();
function passesFilter(provider,id,type){
 const caps=features.get(provider)?.[id]||[];
 const rate=prices[provider]?.[id];
 if(type==='all')return true;
 if(type==='local')return provider==='Ollama';
 if(type==='free')return provider!=='Ollama'&&(priceInfo(provider,id,true).startsWith('Free')||rate?.[2]);
 if(type==='paid')return rate&&rate[0]+rate[1]>0;
 return Array.isArray(caps)&&caps.includes(type)||type==='vision'&&provider!=='Ollama'&&supportsPhoto(id);
}
let loggingIn=false;
function connections(){
 const p=db.provider,local=p==='Ollama';
 $('#provider').closest('label').insertAdjacentHTML('afterend','<div id="connections"></div>');
 for(const provider of Object.keys(providers)){
  const item=document.createElement('small');$('#connections').append(item);
  item.textContent=provider+' …';
  native('status',{provider}).then(ok=>item.textContent=provider+(ok?' · saved':' · unset')).catch(()=>item.textContent=provider+' · unavailable');
 }
 if(local){
  $('#keys').parentElement.hidden=true;
  $('#keys').parentElement.style.display='none';
  $('#price').nextElementSibling.textContent='Tailscale Serve only. On the PC disable cloud models, restrict access to trusted devices and keep Funnel off. Use Browse to select an installed model.';
 }
 if(db.reviewRoutes){
  const confirm=document.createElement('button');confirm.textContent='Groq removed · Confirm '+p+' for cleared routes';
  confirm.onclick=()=>{delete db.reviewRoutes;save();settings()};
  $('#connections').prepend(confirm);
 }
 if(p==='OpenRouter'){
  $('#connections').insertAdjacentHTML('afterbegin','<p>New here? Sign in below to register or connect OpenRouter. Approve in the browser, then return here. Or create a key on the provider site and paste it using the key button. New setups use openrouter/free. Availability varies and quotas apply.</p>');
  const b=document.createElement('button');
  b.id='login';b.textContent=loggingIn?'Cancel sign-in':'Sign in with OpenRouter ↗';
  $('#key').before(b);
  b.onclick=async()=>{
   if(loggingIn){await native('routerCancel').catch(()=>{});return}
   confirmAction('OpenRouter will create a key for GuildSwarmAI. Set a spending limit in the browser. Success replaces your saved OpenRouter key on this phone. Return here after approval.',async()=>{
   loggingIn=true;b.textContent='Cancel sign-in';
   const w=db;try{await native('routerLogin',{provider:p});if(db===w)finishRouter(w);say('OpenRouter connected')}
   catch(e){
    say(e.message);
    if(db===w&&view==='Settings'&&db.provider===p&&!modal.open&&e.message!=='Sign-in cancelled'){
     sheet('OpenRouter sign-in','<p>'+escapeHTML(e.message)+'</p><p>Retry starts a fresh browser session. You can also enter an API key in Settings.</p>',()=>{
      setTimeout(()=>{if(view==='Settings'&&db===w&&db.provider===p&&!loggingIn)$('#login')?.click()},0);
     },'Retry');
    }
   }
   finally{loggingIn=false;if(view==='Settings'&&db.provider===p)settings()}
   });
  };
 }
 const area=document.createElement('div');area.className='card';
 area.innerHTML='<h2>At the fireside</h2><button id="routes">Tavern models</button> <button id="news">What’s new</button>';
 $('#context').closest('.card').before(area);
 $('#routes').onclick=loungeSettings;$('#news').onclick=news;
}
function loungeRoute(a){
 const r=db.innRoutes?.[a.id]||db.innRoutes?.all;
 if(!r)return resolveAgent(a);
 if(!Object.hasOwn(providers,r.provider)||typeof r.model!=='string'||!r.model.trim())throw Error('Check Tavern models in Settings');
 return r;
}
function loungeSettings(){
 if(social||round)return say('Retire the current break before changing its routes.');
 const group=[{id:'all',name:'Everyone'},...db.crew];
 sheet('Tavern models','<label>Ollama PC response timeout (seconds)<input id="localWait" type="number" min="30" max="1800" required value="'+localWait(db)+'"></label><small>30–1800 seconds. A reply already started may finish after the round ends.</small><p>Individual choices take priority over Everyone. With no override, speakers use their work models. Only current break excerpts, nicknames and any notes you explicitly select go to these providers. Active breaks keep their approved routes.</p>'+group.map((a,i)=>
 '<section class="card"><label>'+escapeHTML(a.name)+'<select id="lp'+i+'">'+options([['',i?'Follow Everyone':'Use work models'],...Object.keys(providers).map(p=>[p,p])],db.innRoutes?.[a.id]?.provider||'')+'</select></label><div id="lm'+i+'"></div></section>').join(''),()=>{
  const next={};
  for(const [i,a] of group.entries()){
   const provider=$('#lp'+i).value;if(!provider)continue;
   const model=$('#lm'+i+' input').value.trim();
   if(!model||/\s/.test(model)){say('Select a model for '+a.name);return false}
   next[a.id]={provider,model};
  }
  db.innRoutes=next;
  db.innTimeout=Number($('#localWait').value);
 });
 group.forEach((a,i)=>{
  const pick=$('#lp'+i),area=$('#lm'+i);
  pick.onchange=()=>{
   const p=pick.value,chosen=db.innRoutes?.[a.id];
   area.replaceChildren();if(!p)return;
   area.innerHTML='<label>Model<input maxlength="180" required></label>';
   const input=area.querySelector('input');input.value=chosen?.provider===p?chosen.model:db.models[p];
   modelPicker(input,p);
  };
  pick.onchange();
 });
}
