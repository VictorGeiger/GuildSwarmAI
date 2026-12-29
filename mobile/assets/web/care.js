'use strict';
const careOn=()=>localStorage.getItem('guild.care')!=='off';
const careMotionAllowed=()=>localStorage.getItem('guild.motion')!=='reduce'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const needs=['Fullness','Energy','Happiness'];
const mood=v=>Math.min(...v)<25?'Grumpy':Math.min(...v)>=80?'Happy':'Content';
function stats(w,id){
 if(!w.care||typeof w.care!=='object'||Array.isArray(w.care))w.care={};
 const key='agent-'+id;
 const a=w.care[key];
 if(!Array.isArray(a)||a.length!==3||!a.every(v=>Number.isFinite(v)&&v>=0&&v<=100))w.care[key]=[70,70,70];
 return w.care[key];
}
function bank(w,id){
 const book=w.careBanks??={};
 const b=book['agent-'+id]??={points:0,eligible:false,until:[0,0,0]};
 if(stats(w,id).some(n=>n<80))b.eligible=true;
 return b
}
function awardCare(id,i,n){
 const v=stats(db,id),b=bank(db,id);
 v[i]=Math.min(100,v[i]+n);
 if(v[i]===100)b.until[i]=Date.now()+60000;
 if(b.eligible&&v.every(x=>x===100)){
  b.eligible=false;b.points++;
  const a=db.crew.find(x=>x.id===id);
  if(a&&typeof say==='function'){
   say('💛 '+a.name+' earned a care point!');
   room?.contentWindow?.careMark?.(id,'♥');
   unlockEffects();if(fx)chirp(fx,2,true);
   const heart=document.createElement('span');heart.textContent='💛';
   Object.assign(heart.style,{position:'fixed',bottom:'12%',left:'48%',fontSize:'38px',pointerEvents:'none'});
   (modal.open?modal:document.body).append(heart);
   if(careMotionAllowed())heart.animate([{opacity:1},{transform:'translateY(-90px)',opacity:0}],1250);
   setTimeout(()=>heart.remove(),1250)
  }
 }
}
function poolPoints(){return db.crew.reduce((n,a)=>n+bank(db,a.id).points,0)}
function spendCare(n){
 if(!Number.isSafeInteger(n)||n<1||n>poolPoints())return false;
 const banks=db.crew.map(a=>bank(db,a.id)).sort((a,b)=>b.points-a.points);
 for(const b of banks){const take=Math.min(n,b.points);b.points-=take;n-=take;if(!n)break}
 return true
}
function decay(v,minutes){
 [60,90,120].forEach((duration,i)=>v[i]=Math.max(0,v[i]-100*minutes/duration));
}
let lastCare=null;
function careTick(){
 const now=performance.now();
 if(!away&&!document.hidden&&lastCare!==null&&(view==='Station'||view==='Lounge')&&careOn()){
  const minutes=Math.min(16000,now-lastCare)/60000;
  for(const a of db.crew){
   const v=stats(db,a.id),b=bank(db,a.id),stamp=Date.now();
   [60,90,120].forEach((duration,i)=>{
    const elapsed=Math.max(0,Math.min(minutes,(stamp-b.until[i])/60000));
    v[i]=Math.max(0,v[i]-100*elapsed/duration)
   });bank(db,a.id);
   companion(a.id).points+=minutes/5;
  }
  save();
  if(minutes>0)checkNeeds();
  const panel=$('#care');
  if(panel&&modal.open)paintCare(panel.dataset.id);
 }
 lastCare=(view==='Station'||view==='Lounge')&&!document.hidden&&careOn()?now:null;
}
setInterval(careTick,15000);
const careFlag=k=>localStorage.getItem('guild.'+k)==='on';
const petMode=()=>careOn()&&careFlag('reminders');
let away=false,careReady=false;
function offlineDecay(v,ms){
 if(!Number.isFinite(ms)||ms<=0)return;
 const reduced=v.slice();decay(reduced,ms/240000);
 reduced.forEach((x,i)=>v[i]=Math.min(v[i],Math.max(1,x)))
}
function resumeCare(){
 if(!careReady||document.hidden)return;
 away=false;lastCare=null;
 const now=Date.now();
 for(const w of [db,...(db.others||[])]){
  if(petMode()&&Number.isFinite(w.awayAt)&&w.awayAt>0)
   for(const a of w.crew)offlineDecay(stats(w,a.id),now-w.awayAt);
  delete w.awayAt
 }
 save();if(port&&careFlag('reminders'))native('careAlarm',{delay:0}).catch(()=>{});
 if($('#care')&&modal.open)paintCare($('#care').dataset.id);
 careTick()
}
function suspendCare(){
 if(!careReady||away)return;
 away=true;lastCare=null;
 if(!petMode())return;
 let next=Infinity;
 const now=Date.now();
 for(const w of [db,...(db.others||[])]){
  w.awayAt=now;
  for(const a of w.crew)stats(w,a.id).forEach((v,i)=>{
   next=Math.min(next,(v-30)*[60,90,120][i]*2400)
  })
 }
 save();if(Number.isFinite(next))native('careAlarm',{delay:Math.max(900000,Math.ceil(next)+1000)}).catch(()=>{})
}
window.pausePets=suspendCare;
window.resumePets=()=>{if(away)resumeCare()};
document.addEventListener('visibilitychange',()=>document.hidden?suspendCare():window.resumePets());
window.addEventListener('pagehide',suspendCare);
window.addEventListener('pageshow',window.resumePets);
function careOptions(){
 const root=$('#petCare').closest('.card');
 root.insertAdjacentHTML('beforeend','<label class="choice"><input type="checkbox" id="mortality"> Crew death</label><label class="choice"><input type="checkbox" id="reminders"> Tamagotchi mode</label><small>Optional reminders and slower offline needs. No battery exemption required.</small>');
 const sync=()=>{
  for(const key of ['mortality','reminders']){
   const el=$('#'+key);el.disabled=!careOn();el.checked=careOn()&&careFlag(key)
  }
 };
 sync();
 for(const k of ['mortality','reminders']){
  $('#'+k).onchange=e=>{
   const on=e.target.checked;
   const message=k==='mortality'?'During active play, crew members can die and be permanently removed if all three needs reach zero.':'Needs slowly decline while you’re away, at a quarter of normal speed. Reminders may appear on your lock screen.';
   const apply=()=>{
    localStorage.setItem('guild.'+k,on?'on':'off');
    if(k==='reminders')native(on?'carePermission':'careAlarm',{delay:0}).catch(e=>say(e.message))
   };
   if(!on){apply();return}
   sync();confirmAction(message,apply)
  }
 }
 $('#petCare').addEventListener('change',()=>{
  if(!careOn()){
   for(const key of ['mortality','reminders'])localStorage.removeItem('guild.'+key);
   native('careAlarm',{delay:0}).catch(()=>{})
  }
  sync()
 })
}
function restParticipants(pool){
 for(const a of pool)if(db.crew.some(m=>m.id===a.id))awardCare(a.id,1,100);
 save()
}
let cryTimes=new WeakMap();
function checkCries(){
 const now=performance.now();
 if(away||document.hidden||view!=='Station'||!careOn()){cryTimes=new WeakMap();return}
 for(const a of db.crew){
  const v=stats(db,a.id),min=Math.min(...v);
  if(min>=30||social?.pool.some(m=>m.id===a.id)){cryTimes.delete(a);continue}
  let due=cryTimes.get(a);
  if(due===undefined||now-due>2000)due=now+1000+7000*Math.random();
  if(now>=due){
   const queue=cryTimes,owner=db,order=[0,1,2].filter(i=>v[i]<30);
   const next=()=>{
    if(queue!==cryTimes||owner!==db||!queue.has(a)||!owner.crew.includes(a)||away||document.hidden||view!=='Station'||!careOn()||social?.pool.includes(a))return;
    while(order.length&&stats(owner,a.id)[order[0]]>=30)order.shift();
    if(!order.length)return;
    careSound(a,order.shift());
    if(order.length)setTimeout(next,3000)
   };
   cryTimes.set(a,due);next();
   due=now+(15000+1500*min)*(.88+.24*Math.random())
  }
  cryTimes.set(a,due)
 }
}
setInterval(()=>{if(careReady)checkCries()},500);
document.addEventListener('visibilitychange',()=>{cryTimes=new WeakMap()});
function careSound(a,i,happy=false){
 if(away||document.hidden||view!=='Station'||!careOn()||social?.pool.includes(a))return;
 room?.contentWindow?.careMark?.(a.id,happy?'♥':i);
 unlockEffects();if(!fx)return;
 const osc=fx.createOscillator(),gain=fx.createGain(),now=fx.currentTime;
 const pitch=340+(db.crew.indexOf(a)%9)*38+(happy?90:i*65);
 osc.type='triangle';osc.frequency.setValueAtTime(pitch,now);
 osc.frequency.exponentialRampToValueAtTime(pitch*1.65,now+.16);
 osc.frequency.exponentialRampToValueAtTime(pitch*(happy?2:.64),now+.48);
 osc.frequency.exponentialRampToValueAtTime(pitch*(happy?2.4:.86),now+.8);
 gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.075,now+.06);gain.gain.exponentialRampToValueAtTime(.001,now+.94);
 osc.connect(gain).connect(fx.destination);osc.start(now);osc.stop(now+.95)
}
function loss(a){
 if(!careFlag('mortality')||run||social||round||modal.open||db.threads.some(t=>t.checkpoint))return false;
 const left=db.crew.filter(m=>m!==a);
 if(left.length){
  if(db.careBanks)delete db.careBanks["agent-"+a.id];reassignCrew(a,left[0].id,left);save();render();
  sheet(a.name+' has passed away.','<p>Their chair sits empty by the fireplace. The Guild will remember them.</p>');
 }else{
  const w=db;
  sheet(a.name+' has fallen.','<p>The Guild cannot continue without its last companion. Perhaps there’s still hope…</p>',()=>{
   if(db!==w||w.crew[0]!==a)return false;
   stats(w,a.id).fill(20);careSound(a,0,true)
  },'Use Phoenix Down')
 }
 return true
}
function checkNeeds(){
 if(away||document.hidden||!careOn())return;
 for(const a of db.crew){
  const v=stats(db,a.id),min=Math.min(...v);
  if(Math.max(...v)===0&&loss(a))break;

 }
}
function reward(id,i){
 const a=db.crew.find(a=>a.id===id);
 if(a)careSound(a,i,true)
}

function careSettings(){
 $('#context').closest('.card').insertAdjacentHTML('beforebegin','<div class="card"><label class="choice"><input type="checkbox" id="petCare"> Guild Care</label><small>Tap a character in Guild or Tavern, then choose Snack, Nap or Play. Care for your crew during visits. Additional rules are optional.</small></div>');
 $('#petCare').checked=careOn();
 $('#petCare').onchange=e=>localStorage.setItem('guild.care',e.target.checked?'on':'off');
 careOptions();
}
function frameMember(a){
 const head=$('#editor > .bar'),title=head.querySelector('h2');
 if(!a||head.classList.contains('memberHead'))return;
 head.classList.add('memberHead');
 const frame=document.createElement('span'),canvas=document.createElement('canvas');
 frame.className='avatar memberPortrait';
 frame.setAttribute('aria-hidden','true');
 canvas.width=canvas.height=160;
 frame.innerHTML=portraitLandscape(a);frame.append(canvas);head.prepend(frame);
 frame.redraw=()=>{
  const c=canvas.getContext('2d');
  c.clearRect(0,0,160,160);
  portrait(c,a,0,0,160)
 };
 frame.redraw();
 const role=document.createElement('small');
 role.textContent=a.role;title.append(role);
 const line=greetings14[a.identity]||greetings14[a.id];
 if(line){const hello=document.createElement('small');hello.className='muted';hello.textContent=line;head.after(hello)}
}
function paintCare(id){
 const values=stats(db,id);
 $('#mood').innerHTML=memberGlyph(mood(values))+mood(values);paintBond(id);
 const points=bank(db,id).points;
 $('#careBalance').textContent=points+' care point'+(points===1?'':'s')+' · Pool '+poolPoints();
 values.forEach((v,i)=>{
  $('#bar'+i).value=v;
  $('#score'+i).textContent=Math.round(v)+'%';
  $('#bar'+i).setAttribute('aria-valuetext',Math.round(v)+' per cent');
 });
}
function mountCare(id){
 if(!careOn())return;
 frameMember(db.crew.find(a=>a.id===id));
 const box=document.createElement('section');
 box.id='care';box.dataset.id=id;
 box.classList.toggle('careMotion',careMotionAllowed());
 const descriptions=['A snack restores up to 35 fullness.','A nap restores up to 35 energy.','Finish a game or story to boost happiness. Forfeiting chess also restores up to 35 happiness. Exploring rewards depend on what you find.'];
 box.innerHTML='<div class="careSummary"><b id="mood"></b><small id="careBalance"></small></div><div class="needs">'+needs.map((label,i)=>
  '<div><span>'+label+'</span><small id="score'+i+'"></small><progress id="bar'+i+'" max="100" aria-label="'+label+'" aria-describedby="needHint'+i+'"></progress><button type="button" aria-describedby="needHint'+i+'" data-treat="'+i+'">'+['Snack','Nap','Play'][i]+'</button></div>').join('')+'</div>'+
  '<div id="reaction" role="status" aria-atomic="true">Off duty · just for fun</div>';
 box.insertAdjacentHTML('beforeend',careChoices(id));
 box.insertAdjacentHTML('beforeend','<details><summary>How care works</summary>'+descriptions.map((text,i)=>'<p id="needHint'+i+'">'+text+'</p>').join('')+
  '<p>After any need drops below 80%, fill all three to 100% to earn one care point. Spend pooled points to refresh furniture. Care is optional.</p></details>');
 $('#editor').append(box);
 for(const k of [0,1]){
  const fav=$('#fav'+k);if(fav)fav.onchange=()=>{
   const b=companion(id);b.likes[k]=Number(fav.value);b.known[k]=false;save();paintBond(id);
  };
 }
 paintCare(id);
 let timer;
 box.onclick=e=>{
  if(e.target.dataset.treat===undefined)return;
  careTick();
  const i=Number(e.target.dataset.treat);
  if(i===2){playCare(Number($('#pastime').value),finish);return}
  finish('normal');
  function finish(outcome){
  if(!box.isConnected||!db.crew.some(a=>a.id===id))return;
  clearTimeout(timer);
  if(outcome==='monster'){ $('#reaction').textContent='Monster! No boost.';return }
  const values=stats(db,id);
  const before=values.slice(),balance=bank(db,id).points;
  if(outcome==='bed')awardCare(id,1,100);
  if(values[i]<30)reward(id,i);
  awardCare(id,i,outcome==='chest'?100:35);
  paintCare(id);
  const reply=$('#reaction');
  const gains=[];
  const motion=careMotionAllowed();
  values.forEach((v,k)=>{
   const gain=Math.round(v)-Math.round(before[k]);
   if(gain<=0)return;
   gains.push(needs[k]+' +'+gain);
   if(motion)$('#score'+k).animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{}],500)
  });
  if(bank(db,id).points>balance)gains.push('+1 care point');
  reply.textContent=[treat(id,i),...gains].join(' · ');save();
  if(motion)$('#editor .memberPortrait canvas')?.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{}],400);
  timer=setTimeout(()=>reply.textContent='Off duty · just for fun',4200);
  }
 };
}

const snacks=['Honey cake','Apple','Tea','Roast'],games=['Chess','Exploring','Reading','Tinkering'];
const friendship=['Acquaintance','Companion','Friend','Trusted Friend','Guild Family'];
function companion(id){
 const i=Math.max(0,db.crew.findIndex(a=>a.id===id))%4;
 db.bonds??={};
 const key='member-'+id;
 return db.bonds[key]??={points:0,likes:[i,i],known:[false,false],gifts:[]};
}
const tier=b=>[5,20,50,100].filter(goal=>b.points>=goal).length;
function bondTitle(id){
 const b=companion(id);
 return friendship[tier(b)]+' · '+Math.floor(b.points)+' ♥';
}
function stationBook(key){
 if(key!==(db.hallKey?'.'+db.hallKey:''))return null;
 return db.stationBook??={layout:null,stored:[]}
}
function careTarget(id){
 if(view!=='Station'||!careOn()||document.hidden)return -1;
 const v=stats(db,id);
 return Math.min(...v)<45?v.indexOf(Math.min(...v)):-1;
}
function recover(id,i){
 if(careTarget(id)!==i)return false;
 const v=stats(db,id);if(v[i]<30&&v[i]+25>=30)reward(id,i);awardCare(id,i,25);
 if($('#care')?.dataset.id===id)paintCare(id);
 save();return true;
}
function careChoices(id){
 const b=companion(id);
 const select=(id,label,items,v)=>'<label>'+label+'<select id="'+id+'">'+options(items.map((x,i)=>[String(i),x]),String(v))+'</select></label>';
 return '<div class="bar"><b id="bond">'+bondTitle(id)+'</b></div><div id="picks">'+select('snack','Offer',snacks,0)+select('pastime','Play',games,0)+'</div><small id="likes"></small><details><summary>Recent gifts &amp; preferences</summary><p id="gifts"></p>'+
 (roster.some(a=>a.id===id)?'':select('fav0','Favourite snack',snacks,b.likes[0])+select('fav1','Favourite game',games,b.likes[1]))+'</details>';
}
function paintBond(id){
 const b=companion(id);
 $('#bond').textContent=bondTitle(id);
 $('#likes').textContent='Favourites · '+[snacks,games].map((arr,i)=>b.known[i]?arr[b.likes[i]]:'?').join(' / ');
 $('#gifts').textContent=b.gifts.join(' · ')||'Try a snack or game to discover favourites.';
}
function treat(id,i){
 const b=companion(id),before=tier(b);
 const k=i===0?0:1;
 let line='Zzz… refreshed!';
 if(i!==1){
  const n=Number($(k?'#pastime':'#snack').value),gift=(k?games:snacks)[n];
  b.gifts=[gift,...b.gifts].slice(0,5);
  if(n===b.likes[k]){b.known[k]=true;line=gift+'! My favourite!';b.points+=1}
  else line=k?'Another round?':'Thank you!';
 }
 b.points+=1;paintBond(id);
 return tier(b)>before?'♥ '+friendship[tier(b)]+'!':line;
}
// Pixel glyphs use a 16-unit grid and inherit the current realm's colours.
const memberGlyphs={
 chat:'M2 2H14V11H8L4 14V11H2Z M5 5H11M5 8H9',
 inspect:'M4 2H9V3H11V5H12V9H11V10H9V11H4V10H2V8H1V5H2V3H4Z M10 10L14 14M4 6V5H6',
 assign:'M5 3H2V14H13V3H10 M5 2H10V5H5Z M5 9H10M7.5 7V12',
 configure:'M2 4H8M11 4H14M8 2H11V6H8Z M2 11H5M8 11H14M5 9H8V13H5Z',
 back:'M14 8H2L7 3M2 8L7 13',
 snack:'M8 6L5 5H3V6H2V10H3V12H4V14H7L8 13L9 14H12V12H13V10H14V6H13V5H10Z M8 6V3H7V2M9 4L12 1H14V3H12 M5 8H4V9',
 nap:'M8 1H5V2H3V4H2V6H1V9H2V11H3V13H5V14H10V13H12V11H14V9H10V8H8V6H7V3Z M11 3H15M13 1V5',
 play:'M2 2H14V14H2Z M5 4V6M11 4V6M8 7V9M5 10V12M11 10V12',
 heart:'M8 14L2 8V6H1V4H2V3H4V2H6L8 4L10 2H12V3H14V4H15V6H14V8Z M4 5H6',
 point:'M5 1H11V2H13V4H14V12H13V14H11V15H5V14H3V12H2V4H3V2H5Z M8 4L11 8L8 12L5 8Z',
 pool:'M2 8V5H14V8M2 9H14V14H2Z M4 5V3H12V5M8 9V11',
 star:'M8 1L10 6L15 8L10 10L8 15L6 10L1 8L6 6Z',
 search:'M3 2H10V4H12V9H10V11H3V9H1V4H3Z M10 10L15 15',
 note:'M2 2H10L14 6V14H2Z M10 2V6H14M5 8H11M5 11H9',
 Happy:'M2 6L4 4L6 6M10 6L12 4L14 6M3 9V11H5V12H11V11H13V9',
 Content:'M4 4V7M12 4V7M5 10H6V11H10V10H11',
 Grumpy:'M2 3L6 5V7M14 3L10 5V7M4 12L6 10H10L12 12'
};
function memberGlyph(key){
 return '<svg class="memberGlyph" aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="'+memberGlyphs[key]+'"/></svg>'
}
function guildEmpty(page,searching=false){
 const icon=searching?'search':page==='Tasks'?'assign':page==='Chat'?'chat':'note';
 return '<span class="guildEmptyArt" aria-hidden="true">'+memberGlyph('star')+memberGlyph(icon)+memberGlyph('star')+'</span>'+
  (page==='Chat'?'':searching?'No matches. Try a different search.':page==='Tasks'?'Your task board is clear. Assign a task to get started.':'Your notebook is blank. Save a thought or a chat reply.')
}
const greetings14={
 agent:'Let’s map out our next move.',scout:'Shall I take a look around?',quill:'I’ve got a fresh page ready.',forge:'What are we building?',
 pixel:'I’ve been mixing colours.',sage:'What would you like to explore?',thorn:'Ready to test a theory?',atlas:'Where are we headed?',muse:'A new idea is taking shape.',
 'nikola-tesla':'I have a little experiment in mind.','ada-lovelace':'Let’s find the pattern.','bob-marley':'Easy now. How’s your day?',
 'alan-watts':'Shall we sit a moment?','carl-sagan':'What shall we wonder about?','leonardo-da-vinci':'May I sketch an idea?'
};
function portraitLandscape(a){
 const seed=[...a.id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
 const x=3+seed%17;
 const peaks=Array.from({length:8},(_,i)=>{
  const top=8+((seed*(i+1)+7*i)%9);
  return 'M'+(i*4-2)+' 23v-'+(23-top)+'h1v-2h1v-2h1v2h1v2h1V23Z'
 }).join('');
 return '<svg class="portraitSky" aria-hidden="true" viewBox="0 0 28 28" shape-rendering="crispEdges"><path fill="var(--accent)" d="M'+x+' 4h3v1h1v3h-1v1h-3V8h-1V5h1Z M7 8h1v1H7ZM19 4h1v1h-1ZM23 7h1v1h-1Z"/><path fill="var(--mint)" opacity=".33" d="'+peaks+'"/><path fill="var(--base)" d="M0 18h4v1h2v3h14v-2h4v-2h4v10H0Z"/></svg>'
}
