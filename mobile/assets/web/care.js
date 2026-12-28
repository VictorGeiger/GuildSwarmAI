'use strict';
const careOn=()=>localStorage.getItem('guild.care')!=='off';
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
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)heart.animate([{opacity:1},{transform:'translateY(-90px)',opacity:0}],1250);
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
function paintCare(id){
 const values=stats(db,id);
 $('#mood').textContent=({Happy:'😄 ',Content:'🙂 ',Grumpy:'😠 '})[mood(values)]+mood(values);paintBond(id);
 $('#mood').textContent+=' · 💛 '+bank(db,id).points+' · Pool '+poolPoints();
 values.forEach((v,i)=>{
  $('#bar'+i).value=v;
  $('#score'+i).textContent=Math.round(v)+'%';
 });
}
function mountCare(id){
 if(!careOn())return;
 const box=document.createElement('section');
 box.id='care';box.dataset.id=id;
 box.innerHTML='<div class="bar"><b id="mood"></b><small role="status" id="reaction">Off duty · just for fun</small></div><div class="needs">'+needs.map((label,i)=>
  '<div>'+label+' <small id="score'+i+'"></small><progress id="bar'+i+'" max="100" aria-label="'+label+'"></progress><button type="button" data-treat="'+i+'">'+['🍎 Snack','💤 Nap','🎲 Play'][i]+'</button></div>').join('')+'</div>';
 box.insertAdjacentHTML('beforeend',careChoices(id));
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
  if(outcome==='monster'){ $('#reaction').textContent='Monster! No boost.';return }
  const values=stats(db,id);
  if(outcome==='bed')awardCare(id,1,100);
  if(values[i]<30)reward(id,i);
  awardCare(id,i,outcome==='chest'?100:35);
  paintCare(id);
  const reply=$('#reaction');
  reply.textContent=treat(id,i);save();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)reply.animate([{transform:'translateY(4px)'},{transform:'translateY(-3px)'},{}],350);
  clearTimeout(timer);timer=setTimeout(()=>reply.textContent='Off duty · just for fun',2500);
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
