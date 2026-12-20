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
 if(lastCare!==null&&view==='Station'&&careOn()){
  const minutes=Math.min(16000,now-lastCare)/60000;
  for(const a of db.crew)decay(stats(db,a.id),minutes);
  save();
  const panel=$('#care');
  if(panel&&modal.open)paintCare(panel.dataset.id);
 }
 lastCare=view==='Station'&&!document.hidden&&careOn()?now:null;
}
setInterval(careTick,15000);
document.addEventListener('visibilitychange',careTick);
function careSettings(){
 $('#context').closest('.card').insertAdjacentHTML('beforebegin','<div class="card"><label class="choice"><input type="checkbox" id="petCare"> Guild Care</label><small>Snack, nap and play in the Station. Needs only change while you visit. Moods never affect work.</small></div>');
 $('#petCare').checked=careOn();
 $('#petCare').onchange=e=>localStorage.setItem('guild.care',e.target.checked?'on':'off');
}
function paintCare(id){
 const values=stats(db,id);
 $('#mood').textContent=mood(values);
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
  '<div>'+label+' <small id="score'+i+'"></small><progress id="bar'+i+'" max="100" aria-label="'+label+'"></progress><button type="button" data-treat="'+i+'">'+['Snack','Nap','Play'][i]+'</button></div>').join('')+'</div>';
 $('#editor').append(box);
 paintCare(id);
 let timer;
 box.onclick=e=>{
  if(e.target.dataset.treat===undefined)return;
  careTick();
  const i=Number(e.target.dataset.treat),values=stats(db,id);
  values[i]=Math.min(100,values[i]+35);
  paintCare(id);save();
  const reply=$('#reaction');
  reply.textContent=['Yum! A honey bun!','Zzz… refreshed!','✦ Another round?'][i];
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)reply.animate([{transform:'translateY(4px)'},{transform:'translateY(-3px)'},{}],350);
  clearTimeout(timer);timer=setTimeout(()=>reply.textContent='Off duty · just for fun',2500);
 };
}
