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
function decay(v,minutes){
 [60,90,120].forEach((duration,i)=>v[i]=Math.max(0,v[i]-100*minutes/duration));
}
let lastCare=null;
function careTick(){
 const now=performance.now();
 if(lastCare!==null&&(view==='Station'||view==='Lounge')&&careOn()){
  const minutes=Math.min(16000,now-lastCare)/60000;
  for(const a of db.crew){
   decay(stats(db,a.id),minutes);
   companion(a.id).points+=minutes/5;
  }
  save();
  const panel=$('#care');
  if(panel&&modal.open)paintCare(panel.dataset.id);
 }
 lastCare=(view==='Station'||view==='Lounge')&&!document.hidden&&careOn()?now:null;
}
setInterval(careTick,15000);
document.addEventListener('visibilitychange',careTick);
function careSettings(){
 $('#context').closest('.card').insertAdjacentHTML('beforebegin','<div class="card"><label class="choice"><input type="checkbox" id="petCare"> Guild Care</label><small>Tap a character in Guild or Tavern, then choose Snack, Nap or Play. Needs only change while you visit. Moods never affect work.</small></div>');
 $('#petCare').checked=careOn();
 $('#petCare').onchange=e=>localStorage.setItem('guild.care',e.target.checked?'on':'off');
}
function paintCare(id){
 const values=stats(db,id);
 $('#mood').textContent=({Happy:'😄 ',Content:'🙂 ',Grumpy:'😠 '})[mood(values)]+mood(values);paintBond(id);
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
  const i=Number(e.target.dataset.treat),values=stats(db,id);
  values[i]=Math.min(100,values[i]+35);
  paintCare(id);
  const reply=$('#reaction');
  reply.textContent=treat(id,i);save();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)reply.animate([{transform:'translateY(4px)'},{transform:'translateY(-3px)'},{}],350);
  clearTimeout(timer);timer=setTimeout(()=>reply.textContent='Off duty · just for fun',2500);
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
function careTarget(id){
 if(view!=='Station'||!careOn()||document.hidden)return -1;
 const v=stats(db,id);
 return Math.min(...v)<45?v.indexOf(Math.min(...v)):-1;
}
function recover(id,i){
 if(careTarget(id)!==i)return false;
 stats(db,id)[i]+=25;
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
