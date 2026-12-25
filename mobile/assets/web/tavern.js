'use strict';
let fx,activeGuest='',roomGuests=[],stopScene;
const fxEnabled=()=>true;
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
 if(document.hidden||dictation||!preview&&(!fxEnabled()||(view!=='Lounge'&&!social?.keep))||typeof AudioContext==='undefined')return;
 if(!fx)fx=new AudioContext();
 const audio=fx;if(audio.state!=='running'){audio.resume().catch(()=>{});return}
 function note(hz,offset,length,level){
  const at=audio.currentTime+offset,o=audio.createOscillator(),gain=audio.createGain();
  o.type=kind==='ring'?'triangle':'square';
  o.frequency.setValueAtTime(hz,at);o.frequency.linearRampToValueAtTime(hz*.95,at+length);
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.005);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(gain);gain.connect(audio.destination);o.start(at);o.stop(at+length+.01);
 }
 if(kind==='up'||kind==='down')return chirp(audio,index,kind==='down');
 const hz=pitches[index]||392;
 if(kind==='ring'){note(hz,0,.13,.095);note(hz*[1.5,1.25,1.33,.75,2,1.125,.89,1.2,1.67][index],.105,.21,.08)}
 else for(let i=0;i<(preview?4:1);i++)note(hz*(1+Math.random()*.08),i*.11,.035+.007*(index%4),.022);
}
function skin(a){
 if(!a)return 0;
 if(/^[0-8]$/.test(a.avatar))return +a.avatar;
 const i=['agent','scout','quill','forge','pixel','sage','thorn','atlas','muse'].indexOf(identityOf(a));
 return i>=0?i:Math.max(0,db.crew.indexOf(a))%9;
}
function portrait(c,a,x,y,size,step=0){drawCompanion(c,hallStyle(),skin(a),x,y,size,step,a?.artLook)}
function iconFor(a){
 const portraitGuest=guestImage(a);if(portraitGuest)return portraitGuest;
 const el=document.createElement('canvas');el.width=el.height=32;el.className='face';
 portrait(el.getContext('2d'),a,-3,0,38);return el;
}
function openTavern(){
 stopScene?.();
 const scene=$('#scene'),box=$('#tavern'),c=scene.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 box.open=localStorage.getItem('guild.scene')!=='closed';
 roomGuests=(social||round)?.pool||db.crew.slice(0,10);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const glow=(x,y,r,tint)=>{
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,'#ef681100');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 };
 const roll=i=>Math.abs(Math.sin(i*27.91)*7865)%1;
 const moon=hallStyle()==='spire',ash=hallStyle()==='forge';
 const dark=moon?'#16132a':'#221622',oak=moon?'#433666':ash?'#623031':'#724031',edge=moon?'#ac96f1':'#b56b3a',gold=moon?'#a1fbff':'#ffd981';
 const play=tabletop(scene,c,reduce,paint);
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
   rect(x,y,15,7,moon?'#312548':ash?'#46212a':roll(x+y)>.5?'#482737':'#532e37');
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
   rect(x,64-h,4,h,moon?'#714feb':'#ef4820');rect(x,69-h,3,h-5,moon?'#4fc4ff':'#ffad27');rect(x,62-h/3,3,5,gold);
   rect(x,62-(t*2+i*37)%33,1,1,gold);
  }
  rect(105,65,46,4,oak);rect(96,69,64,3,'#975544');
  glow(128,54,67+Math.round(Math.sin(t)*3),'#ff971baa');
  if(moon){
   // Tall traceried windows, floating runes and silver candles.
   for(const x of [22,65,191,234]){
    for(let k=0;k<13;k++){
     const h=48-k;
     rect(x-k,8+k,2*k+1,h,'#8473bb');rect(x-k+1,10+k,Math.max(1,2*k-1),h-3,'#282556');
    }
    rect(x,10,1,45,'#625494');rect(x-11,37,22,1,'#625494');
    for(let j=0;j<9;j++)rect(x-8+roll(j+x)*16,23+roll(j)*27,1,1,'#bafaff');
    const y=40+Math.sin(t+x)*3;
    rect(x-1,y-14,3,6,'#d9eeff');rect(x-3,y-12,7,2,'#8de8ff');glow(x,y-11,14,'#77aaff99');
    candle(x+8,y+6,t);
   }
   rect(119,3,18,19,'#31213e');for(let j=-7;j<=7;j++){
    const a=Math.floor(Math.sqrt(49-j*j));rect(128-a,13+j,2*a,1,'#f6eeff');rect(132-a,11+j,2*a,1,'#31213e')
   }
  }else if(ash){
   for(const x of [25,70,186,231]){
    rect(x-10,0,20,44,'#401721');rect(x-8,1,16,39,'#913626');
    for(let j=0;j<9;j++)rect(x-8+j,40+j,17-j*2,1,'#913626');
    for(let j=0;j<12;j++){rect(x-6+j,15+j,2,2,gold);rect(x+5-j,15+j,2,2,gold)}
    rect(x-11,50,22,5,dark);rect(x-8,55,16,6,dark);
    for(let j=0;j<7;j++)rect(x-8+j*2,50,3,-6-5*Math.sin(j+t*2),'#ff8035');
    glow(x,46,22,'#ff781783');
   }
  }else{
   for(let i=0;i<18;i++){
    const x=roll(i)*245+5+Math.sin(t*.5+i)*4,y=roll(i+22)*41+9+Math.cos(t*.6+i)*4;
    rect(x,y,1,1,'#fff393');glow(x,y,5,'#c3ff6366');
   }
  }
  play.frame(roomGuests);play.layer(false);
  for(let i=0;i<22;i++)rect(22-i*.6,83+i,212+i*1.2,1,i%5===0?dark:oak);
  rect(7,104,242,6,dark);rect(7,104,242,1,edge);
  for(let i=0;i<12;i++)rect(14+i*20,106,2,2,edge);
  play.layer(true);
 }
 box.ontoggle=()=>{if(!$('#topic')?.matches(':focus'))localStorage.setItem('guild.scene',box.open?'open':'closed');paint()};
 paint();const timer=setInterval(()=>{if(!reduce.matches)paint()},40);
 stopScene=()=>{clearInterval(timer);play.cancel();activeGuest='';if(!social?.keep)quietEffects()};
 scene.repaint=paint;
}

function voiceIndex(a){
 if(!a)return 0;
 const index=['agent','scout','quill','forge','pixel','sage','thorn','atlas','muse'].indexOf(identityOf(a));
 if(index>=0)return index;
 if(!Number.isInteger(a.voice)||a.voice<0||a.voice>8){
  const choices=/warm|kind|calm|patient/i.test(a.personality)?[0,2,5]:/bold|playful|curious/i.test(a.personality)?[1,4,8]:[3,6,7];
  a.voice=choices[Math.floor(Math.random()*choices.length)];save();
 }
 return a.voice;
}

function resetThemeAudio(){
 quietEffects();
 if(view==='Station'&&!social?.keep){innMusic(false);return}
 if(view==='Lounge'||social?.keep){
  unlockEffects();innMusic(false);innMusic(tunes())
 }
}
document.addEventListener('pointerdown',()=>{
 if(view==='Lounge'||social?.keep){
  unlockEffects();
  if(innAudio?.state==='suspended')innAudio.resume().catch(()=>{})
 }
},true);
