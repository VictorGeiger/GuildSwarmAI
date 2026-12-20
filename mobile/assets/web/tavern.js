'use strict';
let fx,activeGuest='',roomGuests=[],stopScene;
const fxEnabled=()=>localStorage.getItem('guild.fx')==='on';
function quietEffects(){
 if(fx){fx.close().catch(()=>{});fx=null}
}
function unlockEffects(){
 if(fxEnabled()&&!fx&&!document.hidden&&typeof AudioContext!=='undefined')fx=new AudioContext();
 if(fx?.state==='suspended')fx.resume().catch(()=>{});
}
function soundSettings(){
 sheet('Fireside sounds','<label class="choice"><input id="fxEnabled" type="checkbox"> Chimes and character voices</label><small>Independent of music. Previews play once, even if effects are off.</small><div class="row wrap"><button type="button" id="chime">♫ Arrival</button><button type="button" id="blip">♪ Dialogue</button></div>');
 $('#fxEnabled').checked=fxEnabled();
 $('#fxEnabled').onchange=e=>{localStorage.setItem('guild.fx',e.target.checked?'on':'off');if(!e.target.checked)quietEffects();else unlockEffects()};
 $('#chime').onclick=()=>effect('ring',0,true);
 $('#blip').onclick=()=>effect('voice',2,true);
 modal.addEventListener('close',()=>{if(view!=='Lounge'||!fxEnabled())quietEffects()},{once:true});
}
function effect(kind,index,preview=false){
 if(document.hidden||dictation||!preview&&(!fxEnabled()||view!=='Lounge')||typeof AudioContext==='undefined')return;
 if(!fx)fx=new AudioContext();
 const audio=fx;
 function note(hz,offset,length,level){
  const at=audio.currentTime+offset,o=audio.createOscillator(),gain=audio.createGain();
  o.type=kind==='ring'?'triangle':'square';
  o.frequency.setValueAtTime(hz,at);o.frequency.linearRampToValueAtTime(hz*.95,at+length);
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.005);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(gain);gain.connect(audio.destination);o.start(at);o.stop(at+length+.01);
 }
 if(kind==='ring'){note(523,0,.13,.095);note(784,.105,.21,.08)}
 else for(let i=0;i<(preview?4:1);i++)note([330,392,466,220][index]*(1+Math.random()*.08),i*.11,.05,.022);
}
function skin(a){
 if(!a)return 0;
 if(/^[0-3]$/.test(a.avatar))return +a.avatar;
 const i=roster.findIndex(b=>b.id===a.id);
 return (i<0?Math.max(0,db.crew.indexOf(a)):i)%4;
}
const people=new Image(),moonPeople=new Image();
people.src='art/peoples.png';moonPeople.src='art/atlas.png';
function portrait(c,a,x,y,size){
 const hall=hallStyle(),moon=hall==='spire',img=moon?moonPeople:people;
 if(!img.naturalWidth)return;
 const n=(moon?[3,4,5,3]:hall==='forge'?[11,10,12,9]:[4,0,1,2])[skin(a)],cols=moon?3:4,w=img.width/cols;
 c.imageSmoothingEnabled=false;
 c.drawImage(img,n%cols*w+4,Math.floor(n/cols)*w+4,w-8,w-8,x,y,size,size);
}
function iconFor(a){
 const el=document.createElement('canvas');el.width=el.height=32;el.className='face';
 const draw=()=>portrait(el.getContext('2d'),a,-4,1,40);
 const img=hallStyle()==='spire'?moonPeople:people;
 if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true});
 return el;
}
function openTavern(){
 stopScene?.();
 const scene=$('#scene'),box=$('#tavern'),c=scene.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 box.open=localStorage.getItem('guild.scene')!=='closed';
 roomGuests=db.crew.slice(0,4);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const glow=(x,y,r,tint)=>{
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,'#ef681100');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 };
 const roll=i=>Math.abs(Math.sin(i*27.91)*7865)%1;
 const dark='#221622',oak='#724031',edge='#b56b3a',gold='#ffd981';
 function candle(x,y,t){
  rect(x-2,y-1,6,2,dark);rect(x,y-6,2,6,'#e9ae62');
  rect(x,y-10,2,4,'#ff8f26');rect(x,y-9+Math.sin(t+x),1,3,'#fffed4');glow(x,y-8,14,'#ffb73677');
 }
 function paint(){
  if(!scene.isConnected||document.hidden||!box.open)return;
  const t=reduce.matches?0:performance.now()/350;
  rect(0,0,256,116,dark);
  // Timber walls, midnight windows, hanging ivy and bottle shelves
  for(let y=0;y<68;y+=8)for(let x=0;x<256;x+=16){
   rect(x,y,15,7,roll(x+y)>.5?'#482737':'#532e37');
   rect(x+3,y+2,8,1,'#683731');
  }
  for(const x of [3,43,91,159,207,247]){
   rect(x,0,7,74,dark);rect(x+1,0,4,70,oak);rect(x+4,0,1,70,edge);
   for(let i=0;i<18;i++)rect(x+(x<128?1:-1)*i,i,6,5,'#371d26');
  }
  for(const x of [14,216]){
   rect(x-2,9,30,44,dark);rect(x,11,26,38,'#343f71');
   for(let i=0;i<15;i++)rect(x+roll(i)*24,12+roll(i+13)*32,1,1,'#a5d6e4');
   rect(x+4,15,6,6,'#ffe6a4');rect(x+6,14,5,6,'#343f71');
   for(let i=0;i<26;i+=3)rect(x+i,47,3,-Math.round(roll(i)*12),'#193346');
   rect(x+12,10,2,40,dark);rect(x,28,26,2,dark);rect(x-3,49,32,3,oak);
   candle(x+4,49,t);
  }
  for(const x of [52,167])for(const y of [26,44]){
   rect(x,y,37,4,dark);rect(x,y,37,1,edge);
   for(let i=0;i<5;i++){
    const b=x+2+i*7,h=4+Math.floor(roll(b+y)*6);
    rect(b,y-h,5,h,['#416461','#b25b35','#895265'][i%3]);rect(b+1,y-h-3,2,3,oak);rect(b+1,y-h,1,3,gold);
   }
  }
  for(let i=0;i<95;i++){
   const x=roll(i)*256,y=roll(i+33)*10+3*Math.sin(x/7);
   rect(x,y,4,3,['#284338','#466243','#697343'][i%3]);
  }
  for(let y=68;y<116;y+=6){
   rect(0,y,256,5,y%4?'#623234':'#532932');
   for(let x=-20;x<256;x+=47)rect(x+y%23,y,1,5,dark);
  }
  // Stone chimney, oak mantel, embers
  for(let y=0;y<72;y+=6)for(let i=0;i<6;i++)rect(98+i*10+y%4,y,9,5,['#68444a','#74484a','#553342'][(i+y/6)%3]);
  rect(106,38,44,31,dark);rect(111,34,34,7,dark);
  rect(94,27,68,6,oak);rect(94,27,68,2,edge);
  for(const x of [100,105,151])candle(x,27,t);
  rect(119,3,18,19,'#772137');rect(120,4,16,1,gold);
  for(let i=-5;i<=5;i++)rect(128-Math.floor((5-Math.abs(i))/2),13+i,1+2*Math.floor((5-Math.abs(i))/2),1,gold);
  for(let i=0;i<15;i++){
   const h=10+Math.round(10*Math.sin(i*.22)+5*Math.sin(t*2+i*4));
   const x=111+i*2;
   rect(x,64-h,4,h,'#ef4820');rect(x,69-h,3,h-5,'#ffad27');rect(x,62-h/3,3,5,gold);
   rect(x,62-(t*2+i*37)%33,1,1,gold);
  }
  rect(105,65,46,4,oak);rect(96,69,64,3,'#975544');
  glow(128,54,67+Math.round(Math.sin(t)*3),'#ff971baa');
  const guests=roomGuests.slice(0,10),n=guests.length,size=Math.min(47,Math.floor(229/Math.max(1,n)));
  const pos=i=>128+Math.round((i-(n-1)/2)*Math.min(53,224/Math.max(1,n-1)));
  guests.forEach((a,i)=>{
   const x=pos(i),talk=a.id===activeGuest;
   rect(x-size*.36,62,Math.floor(size*.72),30,dark);
   if(talk){glow(x,64,29,'#ffca57bb');rect(x-3,77-size,7,2,gold);rect(x-1,75-size,3,6,gold)}
   portrait(c,a,x-size/2,94-size+Math.round(Math.sin(t*(talk?3:.6)+i)*(talk?2:1)),size);
  });
  for(let i=0;i<22;i++)rect(28-i,81+i,200+i*2,1,i%5===0?'#653038':i%5===1?'#b15a32':'#905032');
  rect(6,103,244,5,dark);rect(6,103,244,1,edge);
  guests.forEach((a,i)=>{
   const x=pos(i)+4;rect(x+5,85,3,5,gold);rect(x,84,6,8,'#c38242');rect(x,84,6,2,'#ffeb9c');rect(x+1,87,1,4,oak);
  });
  for(const x of [32,220])candle(x,95,t);
  rect(112,95,32,3,dark);rect(116,93,24,3,edge);
  for(const x of [119,125,131])rect(x,90,6,5,x===125?'#c8442e':gold);
  glow(126,92,42,'#ffa44538');
 }
 box.ontoggle=()=>{localStorage.setItem('guild.scene',box.open?'open':'closed');paint()};
 paint();const timer=setInterval(()=>{if(!reduce.matches)paint()},125);
 stopScene=()=>{clearInterval(timer);activeGuest='';quietEffects()};
 scene.repaint=paint;
}
