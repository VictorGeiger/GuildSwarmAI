'use strict';
// The room has its own history. Never include project files, memory or work threads.
let round=null, revealEnd, musicTimer, innAudio, master;
const tunes=()=>localStorage.getItem('guild.inn.music')==='on';
const innName=()=>({forest:'Willowvale Inn',spire:'Moonlit Library',forge:'Ember Hearth',snow:'Winter Lodge',sea:'Tidepool',flower:'Ink Garden',gear:'Sun Workshop',cosmos:'Orbit Lounge'})[hallStyle()]||'Willowvale Inn';
function hallStyle(){return localStorage.getItem('guildswarmai.hall'+(db.hallKey?'.'+db.hallKey:''))||'forest'}
function leaveInn(){
 stopScene?.();stopSocial();round=null;revealEnd?.();innMusic(false);
}
function breakRoom(){
 const w=initWorkspace(db);
 $('#actions').innerHTML='<button id="music" aria-label="Lounge music">♫ Music</button><button id="fx">Sounds</button><button id="innModels">Models</button>';
 $('#content').innerHTML= '<details id="tavern"><summary>✦ '+innName()+'</summary><canvas id="scene" width="256" height="116" aria-label="Your crew gathered around the hearth"></canvas></details><small>Speakers see four recent Lounge excerpts. Work chats stay separate.</small>'+
 '<div id="fireside"></div><div id="round"></div><label>Join the conversation<textarea id="topic" maxlength="600" placeholder="Share a short update or say hello"></textarea></label>'+
 '<div class="innActions"><button class="primary" id="talk"></button><button id="join">Post locally</button></div>';
 openTavern();$('#fx').onclick=soundSettings;$('#innModels').onclick=loungeSettings;
 const music=$('#music');
 music.onclick=()=>{localStorage.setItem('guild.inn.music',tunes()?'off':'on');innMusic(tunes())};
 innMusic(tunes());
 $('#topic').value=w.innDraft||'';
 $('#topic').oninput=e=>{w.innDraft=e.target.value};
 $('#join').onclick=()=>{
  const text=$('#topic').value.trim();if(!text)return;
  w.innDraft=$('#topic').value='';revealEnd?.();
  w.lounge.push({name:'You',text});save();paintLounge();
  if(social)social.interrupted=true;else if(round)round.interrupted=true;
  main.scrollTop=main.scrollHeight;
 };
 mountMic($("#topic"));
 paintLounge();roundControls();
 requestAnimationFrame(()=>{if(view==='Lounge')main.scrollTop=main.scrollHeight});
}
function paintLounge(animate=false){
 revealEnd?.();
 const log=$('#fireside');
 log.replaceChildren();
 for(const m of db.lounge.slice(-24)){
  const card=document.createElement('article');
  card.innerHTML='<b></b><p></p>';card.firstChild.textContent=m.name;card.lastChild.textContent=m.text;
  const speaker=db.crew.find(a=>m.agentId?m.agentId===a.id:a.name===m.name);
  if(speaker)card.firstChild.prepend(iconFor(speaker));
  log.append(card);
 }
 if(!animate)return;
 const guest=db.crew.find(a=>a.id===db.lounge.at(-1).agentId);
 effect('ring',skin(guest));
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const card=log.lastChild,p=card.lastChild,chars=Array.from(p.textContent);
 let i=0,timer;activeGuest=guest?.id||'';
 const finish=()=>{activeGuest="";clearTimeout(timer);p.textContent=chars.join('');card.onclick=null;card.removeAttribute('role');card.removeAttribute('tabindex');card.onkeydown=null;revealEnd=null};
 card.tabIndex=0;card.setAttribute('role','button');card.onclick=revealEnd=finish;
 card.onkeydown=e=>{if(['Enter',' '].includes(e.key))finish()};
 function tick(){
  if(i===chars.length)return finish();
  const follow=main.scrollHeight-main.scrollTop-main.clientHeight<80;
  const ch=chars[i++];p.textContent+=ch;
  if(i>9&&i%4===0&&/[a-z0-9]/i.test(ch))effect('voice',skin(guest));
  if(follow)main.scrollTop=main.scrollHeight;
  timer=setTimeout(tick,/[.!?]/.test(ch)?180:/[,;:]/.test(ch)?95:30);
 }
 p.textContent='';tick();
}
function roundControls(){
 if(view!=='Lounge'||!$('#round'))return;
 $('#project').disabled=!!run||!!social;
 if(social)roomGuests=social.pool;
 $('#scene')?.repaint?.();
 const talk=$('#talk'),area=$('#round');
 talk.textContent=social?'Stop session':'Invite crew';
 talk.onclick=()=>{if(social){revealEnd?.();stopSocial()}else inviteCrew()};
 area.replaceChildren();
 if(social){
  area.textContent='✦ '+social.label+' · '+social.used+' / '+social.limit+' calls';
 }else if(!round){
  const pair=db.crew.slice(0,2);
  area.innerHTML='<button id="endless">∞ Start Endless Lounge</button><small></small>';
  area.lastChild.textContent=pair.map(a=>a.name+' · '+loungeRoute(a).model).join(' + ')+' · Up to 3 calls or 2 minutes. API charges may apply.';
  $('#endless').disabled=!!run;
  $('#endless').onclick=()=>{unlockEffects();startRound({pool:pair,limit:3,endless:true,cursor:0})};
 }else if(round){
  area.innerHTML='<b>☽ Your guild has rested for '+round.used+' candlemark'+(round.used===1?'':'s')+'.</b><p>'+round.used+' calls attempted · next round up to '+round.limit+' calls or 2 minutes</p><button id="stay">Stay a while longer</button> <button id="retire">Retire for the evening</button>';
  $('#stay').onclick=()=>startRound(round);
  $('#retire').onclick=()=>{round=null;roundControls()};
 }
}
function inviteCrew(){
 if(run)return say('Finish your workflow first');
 const crew=db.crew;
 sheet('Invite to '+innName(),'<div class="innActions"><b>Speakers · up to 10</b><button type="button" id="shuffle">Randomise</button></div>'+
 crew.map((a,i)=>'<label class="choice"><input type="checkbox" name="guest" value="'+i+'" '+(i<2?'checked':'')+'>'+escapeHTML(a.name)+'</label>').join('')+
 '<label>Calls per round<input required type="number" name="limit" min="1" max="100" value="3"></label><label class="choice"><input type="checkbox" name="endless">∞ Endless Lounge</label><small id="speakers"></small><p>Up to 512 output tokens each, 15 seconds between replies. Each speaker sees four recent Lounge excerpts. API charges may apply. Leaving stops the session.</p>',f=>{
  unlockEffects();const pool=f.getAll('guest').map(i=>crew[i]);
  if(!pool.length||pool.length>10){say('Choose 1–10 speakers');return false}
  startRound({pool,limit:Number(f.get('limit')),endless:f.has('endless'),cursor:0});
 },'Approve round');
 const boxes=[...modal.querySelectorAll('[name=guest]')];
 const preview=()=>{
  const f=new FormData($('#editor'));
  $('#speakers').textContent=f.getAll('guest').map(i=>{
   const a=crew[i],r=loungeRoute(a);return a.name+' · '+r.provider+' / '+r.model;
  }).join(' → ');
  $('#editor button[type=submit]').textContent='Approve up to '+f.get('limit')+' calls'+(f.has('endless')?' · 2 min':'');
 };
 $('#shuffle').onclick=()=>{
  let count=Math.min(10,boxes.filter(b=>b.checked).length||2);
  const bag=boxes.slice();boxes.forEach(b=>b.checked=false);
  while(count--&&bag.length)bag.splice(Math.floor(Math.random()*bag.length),1)[0].checked=true;
  preview();
 };
 $('#editor').oninput=preview;preview();
}
function stopSocial(checkIn=false){
 const s=social;social=null;round=checkIn?s:null;
 if(s){
  clearTimeout(s.clock);s.wake?.();
  if(s.call)native('stop',{call:s.call}).catch(()=>{});
 }
 roundControls();
}
function startRound({pool,limit,endless,cursor,interrupted=false}){
 if(run||social||document.hidden||view!=='Lounge')return;
 round=null;
 const s=social={pool,limit,endless,cursor,interrupted,used:0,deadline:endless?Date.now()+120000:Infinity};
 if(endless)s.clock=setTimeout(()=>{if(social===s)stopSocial(true)},120000);
 converse(s,db);
}
async function converse(s,w){
 try{
  while(s.used<s.limit){
   if(s.used)await new Promise(resolve=>{
    const timer=setTimeout(resolve,15000);
    s.wake=()=>{clearTimeout(timer);resolve()};
   });
   if(s!==social||document.hidden||view!=='Lounge'||db!==w)return;
   if(Date.now()>=s.deadline)break;
   const a=s.pool[s.cursor++%s.pool.length],{provider,model}=loungeRoute(a);
   revealEnd?.();s.used++;s.label=a.name+' is thinking…';roundControls();
   const prompt=s.interrupted?'Reply directly to the latest message from You.':'Continue the conversation naturally.';
   s.interrupted=false;
   const text=await native('chat',{provider,model,maxTokens:512,call:s.call=uid(),
    system:'You are '+a.name+', '+a.role+' at a guild break. '+prompt+' Enjoy a cosy fireside chat. Use expressive emojis naturally when they fit. Stay in character, speak only for yourself, under 35 words. No work actions.',
    messages:[{role:'user',content:w.lounge.slice(-4).map(m=>m.name+': '+m.text.slice(0,600)).join('\n')||'Say hello.'}]});
   if(s!==social)return;
   s.call=null;s.label='By the fire';roundControls();
   w.lounge.push({agentId:a.id,name:a.name,text});save();paintLounge(true);
   if(!$('#topic').matches(':focus'))main.scrollTop=main.scrollHeight;
  }
  if(s===social)stopSocial(s.endless);
 }catch(e){if(s===social){stopSocial();say(e.message)}}
}
document.addEventListener('visibilitychange',()=>{
 if(view!=='Lounge')return;
 if(document.hidden){quietEffects();stopSocial();revealEnd?.();innMusic(false)}
 else innMusic(tunes());
});

// Candlelight at Willowvale — sixteen bars in 6/8. Schedule on the audio clock.
function innMusic(on){
 $('#music')?.setAttribute('aria-pressed',String(on));
 if(!on){
  clearInterval(musicTimer);musicTimer=null;
  if(master){
   const old=innAudio;
   master.gain.setTargetAtTime(0,old.currentTime,.075);
   setTimeout(()=>old.close().catch(()=>{}),450);
   innAudio=master=null;
  }
  return;
 }
 if(musicTimer)return;
 const ctx=innAudio=new AudioContext(),out=master=ctx.createGain();
 ctx.resume().catch(()=>{});
 out.connect(ctx.destination);out.gain.value=0;out.gain.setTargetAtTime(.32,ctx.currentTime,.4);
 const beat=.245;
 const score=[
 [50,54,57,62, [69,0,71,73,74,0]],
 [45,52,57,61, [76,0,73,69,0,0]],
 [47,54,59,62, [66,69,71,74,0,73]],
 [43,50,55,59, [71,0,0,69,67,0]],
 [40,52,55,59, [64,0,67,71,0,74]],
 [42,49,54,57, [73,0,69,66,0,0]],
 [43,50,55,59, [67,69,71,74,0,76]],
 [45,52,57,61, [73,0,0,0,0,0]],
 [50,54,57,62, [78,0,76,74,0,69]],
 [49,52,57,61, [73,0,74,76,0,0]],
 [47,54,59,62, [78,0,81,78,76,74]],
 [42,49,54,57, [73,0,69,66,0,0]],
 [43,50,55,59, [71,0,74,79,0,78]],
 [45,52,57,61, [76,73,69,71,0,73]],
 [50,54,57,62, [74,0,0,0,0,0]],
 [45,52,57,62, [0,0,0,64,66,67]]];
 function voice(t,n,d,v,type){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.value=440*Math.pow(2,(n-69)/12);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.026);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.01);
 }
 let next=ctx.currentTime+.06,i=0;
 function schedule(){
  if(ctx.state==='suspended')return;
  next=Math.max(next,ctx.currentTime);
  while(next<ctx.currentTime+.6){
   const [bass,a,b,c,melody]=score[Math.floor(i/6)],j=i%6,n=melody[j];
   if(!j)voice(next,bass-12,2.2,.36,'sine');
   voice(next,[bass,a,b,c,b,a][j],.85,.125,'triangle');
   if(n){
    const rest=melody.slice(j+1).findIndex(Boolean);
    const d=(rest<0?6-j:rest+1)*beat+.36;
    voice(next,n,d,.22,'triangle');voice(next,n,d*.68,.025,'square');
    voice(next+beat*1.5,n,.6,.052,'sine');
   }
   next+=beat;i=(i+1)%(score.length*6);
  }
 }
 schedule();musicTimer=setInterval(schedule,175);
}
