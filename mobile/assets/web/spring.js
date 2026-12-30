'use strict';
const releases=[
 ["0.14.1","Living Foundations test • DeepSeek, whole-guild overview, themed furnishing and moving scenery."],
 ["0.14.0","The Living Guild • Explore eight halls with individual soundscapes, connect rooms through Furnish and locate your crew. Hold a crew portrait for care. Choose artwork and ambience in Settings. Includes research recovery and project deletion."],
 ["0.13.2","Play chess, explore dungeons, read stories and solve block puzzles. Try named delegation, editable defaults, compact links and project-wide tool permissions."],
 ["0.13.1","Choose skill permissions for each crew member, save to a connected folder and enjoy steadier labels and longer Tavern topics."],
 ["0.13.0","The Bridge • Pair your PC, review agent activity and manage update checks in Settings. Keep an independent backup before upgrading."],
 ["0.12.2","The Caring Guild • Restore all needs after one falls below 80% to earn a care point. Tap a basket, bed or hearth to buy three uses per point. Connect a compatible folder from Projects and review matching excerpts before sending. Browse past and future calendar events in Sources."],
 ["0.12.1","The Cosy Guild • Choose named artwork across themes and see Legendary Guests in both rooms. Add a fruit basket for snacks, watch animated care bubbles and retire to restore Energy. Tavern typing has more room. Find reasoning effort in each agent profile."],
 [
  "0.12.0",
  "Pick character portraits visually, adjust Tavern typing speed and export proportional PNGs. Explore device sources, compare model costs and send feedback in Settings. Optional care reminders and permanent crew loss are off by default."
 ],
 [
  "0.11.2",
  "Tavern Recovery — OpenRouter callback handling, new guest prompts, custom image requests, full Markdown export, Tavern recovery and Enter-to-send."
 ],
 [
  "0.11.1",
  "The First Adventure — Quick Break preferences, Tavern pacing and audio, Guild movement, five guests, OpenRouter, Groq removal and image generation."
 ],
 [
  "0.11.0",
  "The Connected Guild · Chat styles, shared layouts, Tavern movement and sound, native image controls and source previews."
 ],
 [
  "0.10.1",
  "Guild portraits · 54 new designs and per-agent choices."
 ],
 [
  "0.10.0",
  "The Workshop • Project records, PDF, DOCX, source ZIPs, image generation, crew artwork, Tavern and OpenRouter return."
 ],
 [
  "0.9.0",
  "The Living Tavern • Tavern sessions, interactive art, workflow library, crew identities, providers and productivity."
 ],
 [
  "0.8.0",
  "The Connected Guild • Private PC models, Groq, OpenRouter, fireside Lounge, care, starter profiles and Guild tap guard."
 ],
 [
  "0.7.0",
  "Tools and Companions • Chat and Lounge dictation, provider setup, model tests, price bands, TXT and Markdown files and Guild Care."
 ],
 [
  "0.6.0",
  "The Living Guild • Project halls, workstation movement, workflow cards, furnishing controls, Lounge rounds, paced dialogue and Candlelight at Willowvale."
 ],
 [
  "0.5.0",
  "The Guild Expands • Projects, approved memory, files, photo chat, crew templates, editable approvals, model hints, Break Room and Station furniture."
 ],
 [
  "0.4.0",
  "The Living Guild • Interactive Station, profiles, workflows, Council, Audit and supervised approvals."
 ],
 [
  "0.3.0 preview",
  "GuildSwarmAI • Independent Android identity, new Guild Hall, six custom themes retained or adapted and two new scenes."
 ],
 [
  "0.3.0",
  "Foundations • Model search, agent routing, personality, crew order, streaming, Markdown and Android layout."
 ],
 [
  "0.2.0",
  "Android beta • AI chat, crew workflows, notes, tasks and backups."
 ],
 [
  "0.1.0",
  "Offline Android preview • Eight styles and four demo crew."
 ]
];
function community(){
 const el=document.createElement('section');el.className='card';
 el.innerHTML='<h2>Community</h2><p>Support development by following me on socials or become a patron.</p>';
 ['Give feedback','Join Discord','Follow on socials','Become a patron'].forEach((label,index)=>{
  const b=document.createElement('button');b.textContent=label+' ↗';
  b.onclick=()=>native('community',{index}).catch(e=>say(e.message));el.append(b)
 });
 $('#content').append(el)
}
setInterval(()=>{
 if(view!=='Lounge'||!social||social.failure||!$('#round'))return;
 const s=social,now=Date.now();
 let label;
 if(s.call)label=s.label+' · '+s.waitProvider+' · '+Math.max(0,Math.floor((now-s.waitSince)/1000))+'s elapsed';
 else if(s.pauseEnd)label='☕ By the fire · next turn in '+Math.max(0,Math.ceil((Math.min(s.deadline,Math.max(s.pauseEnd,s.typingUntil||0))-now)/1000))+'s';
 if(label)$('#round').textContent=label+' · '+s.used+' / '+s.limit+' calls · '+db.lounge.slice(s.first).filter(m=>m.agentId).length+' replies';
},500);
function exportSize(w,h,n,vertical){
 if(!Number.isSafeInteger(n)||n<1||n>4096)return null;
 const size=vertical?[Math.round(n*w/h),n]:[n,Math.round(n*h/w)];
 return size.every(x=>x>0&&x<=4096)&&size[0]*size[1]<=8388608?size:null
}
function resizePanel(box,original,pixel){
 const panel=document.createElement('div');
 panel.innerHTML='<h3>Resize locally</h3><small>Proportions locked · no extra AI requests</small><div class="row"><label>Width (px)<input type="number" min="1" max="4096"></label><span>×</span><label>Height (px)<input type="number" min="1" max="4096"></label></div><label class="choice"><input type="checkbox">Sharp pixels</label><p></p><canvas></canvas><button type="button">Save resized PNG</button>';
 box.append(panel);
 const [x,y,sharp]=panel.querySelectorAll('input'),out=panel.querySelector('canvas'),button=panel.querySelector('button'),hint=panel.querySelector('p');
 sharp.checked=pixel;x.value=original.width;y.value=original.height;
 let timer,vertical=false;
 function update(){
  clearTimeout(timer);button.disabled=true;out.hidden=true;
  const sizes=exportSize(original.width,original.height,vertical?y.valueAsNumber:x.valueAsNumber,vertical);
  if(!sizes){hint.textContent='Choose a proportional size up to 4096 px per side and 8 megapixels.';return}
  const [w,h]=sizes;if(vertical)x.value=w;else y.value=h;
  hint.textContent=w+' × '+h+' px';
  timer=setTimeout(()=>{
   if(!panel.isConnected)return;
   out.width=w;out.height=h;const ctx=out.getContext('2d');
   ctx.imageSmoothingEnabled=!sharp.checked;ctx.imageSmoothingQuality='high';
   ctx.drawImage(original,0,0,w,h);out.style.imageRendering=sharp.checked?'pixelated':'auto';
   button.disabled=false;out.hidden=false
  },180)
 }
 x.oninput=y.oninput=e=>{vertical=e.target===y;update()};sharp.onchange=update;
 button.onclick=()=>saveArtwork({name:'Artwork-'+out.width+'x'+out.height+'.png',png:out.toDataURL().split(',')[1]}).catch(e=>say(e.message));
 panel.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();update()}};
 update()
}
