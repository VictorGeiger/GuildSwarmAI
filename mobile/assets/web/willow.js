'use strict';
const graphics={
 quality:'auto',names:'auto',slow:0,selected:null,showUntil:5,boxes:[],
 get low(){return this.quality==='low'||(this.quality==='auto'&&this.slow>28)},
 get interval(){return this.low?50:this.quality==='high'?16:32},
 refresh(){
  this.quality=localStorage.getItem('guild.quality')||'auto';
  this.ambient=localStorage.getItem('guild.ambient')||'on';
  this.names=localStorage.getItem('guild.names')||'auto';
  this.reduced=localStorage.getItem('guild.motion')==='reduce';
  this.slow=0
 },
 card(a,w,x,y,caption){
  if(cinema||this.names==='off'||careMarks.has(a.id))return 0;
  const focused=this.selected===a||held===a||document.activeElement===a.button;
  if(this.names==='selected'&&!focused)return 0;
  const alpha=this.names==='auto'&&!focused&&!caption&&!reduced.matches?clamp(this.showUntil-time,0,1):1;
  if(!alpha||this.boxes.some(b=>Math.abs(b.y-y)<(caption||b.caption?41:23)&&Math.abs(b.x-x)<(b.w+w)/2+3))return 0;
  this.boxes.push({x,y,w,caption});return alpha
 }
};
graphics.refresh();
window.refreshGraphics=()=>{graphics.refresh();waterSound();graphics.showUntil=time+5;invalidate()};
let willowArt={};
const landscapes=new Map();
function loadWillow(){
 const name=kind==='forest'?'willow':kind;
 if(!landscapes.has(name)){
  if(landscapes.size>=2)landscapes.delete(landscapes.keys().next().value);
  landscapes.set(name,{})
 }
 willowArt=landscapes.get(name);
 for(const key of ['valley','hall']){
  if(willowArt[key])continue;
  const img=new Image();willowArt[key]=img;img.onload=invalidate;img.src='art/'+name+'-'+key+'.webp'
 }
}
function moteField(t){
 if(reduced.matches||graphics.low)return;
 c.save();c.setTransform(dpr,0,0,dpr,0,0);
 for(let i=0;i<(graphics.quality==='balanced'?14:30);i++){
  const x=(rand(i)*W+Math.sin(i+t*.48)*16+W)%W,y=(rand(i+85)*H+H-t*(5+rand(i)*6)%H)%H;
  c.globalAlpha=.48+.37*Math.sin(i+t*1.7);c.fillStyle=glow;
  c.fillRect(x,y,2,2);
  if(i%6===0){c.fillRect(x-2,y,6,1);c.fillRect(x,y-2,1,6)}
 }
 if(kind==='forest'){
  for(let i=0;i<3;i++){
   const x=(t*19+i*23)%(W+80)-50,y=H*.12+Math.sin(i+t*.65)*10+i*5;
   c.globalAlpha=.76;const v=Math.sin(i+t*5)*4;
   line([x-6,y-v,x,y,x+6,y-v],'#1a343c',1.6)
  }
  for(let i=0;i<5;i++){
   const x=W*(.07+.86*rand(i+145))+Math.sin(i+t*.6)*22,y=H*(.2+.7*rand(i+21))+Math.cos(i+t*.81)*27;
   const w=1.5+Math.abs(Math.sin(t*8+i))*3;
   for(const s of [-1,1])ellipse(x+s*w*.6,y,w*.63,2.6,i%2?'#ffcf66':'#a4faff');
  }
 }
 c.restore()
}
function landing(a,t){
 if(!a.impact||reduced.matches)return;
 const elapsed=t-a.impact;
 if(elapsed>1.1)return;
 for(let j=0;j<6;j++){
  const u=j*TAU/6;
  if(elapsed<.55)ellipse(a.x+Math.cos(u)*(20+elapsed*80),a.y+Math.sin(u)*8-elapsed*12,9-elapsed*14,5-elapsed*8,'#ffeccb99');
  if(j%2===0)diamond(a.x+Math.cos(u+elapsed*6)*32,a.top-9+Math.sin(u+elapsed*6)*10,4,7,glow)
 }
}
// Ambient sound uses short generated noise buffers and distant bird calls.
// Only create a context after interaction, and never retain it across themes.
let streamBed,birdDue=0;
function quietWater(){
 if(!streamBed)return;
 const {gain,source}=streamBed;streamBed=null;
 try{gain.gain.setTargetAtTime(0,gain.context.currentTime,.08);source.stop(gain.context.currentTime+.4)}catch{}
}
function waterSound(){
 if(!audio||!active||document.hidden||kind!=='forest'||graphics.ambient==='off'){quietWater();return}
 if(streamBed?.gain.context===audio)return;
 quietWater();
 const n=audio.sampleRate*4,buf=audio.createBuffer(1,n,audio.sampleRate),data=buf.getChannelData(0);
 let sample=0;
 for(let i=0;i<n;i++){
  sample=.94*sample+.06*(Math.random()*2-1);
  data[i]=sample*(.7+.18*Math.sin(4*Math.PI*i/n)+.12*Math.sin(10*Math.PI*i/n))
 }
 const source=audio.createBufferSource(),gain=audio.createGain(),filter=audio.createBiquadFilter();
 filter.type='highpass';filter.frequency.value=240;
 gain.gain.value=0;gain.gain.setTargetAtTime(.055,audio.currentTime,.45);
 source.buffer=buf;source.loop=true;source.connect(filter).connect(gain).connect(audio.destination);source.start();
 streamBed={source,gain};birdDue=time+4
}
function forestCalls(){
 if(!streamBed||audio?.state!=='running'||time<birdDue||graphics.low)return;
 birdDue=time+14+Math.random()*20;
 const start=audio.currentTime,f=1850+Math.random()*500;
 for(let i=0;i<2;i++){
  const osc=audio.createOscillator(),g=audio.createGain(),at=start+i*.2;
  osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(f*(i?.8:1.35),at+.11);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.008,at+.03);g.gain.exponentialRampToValueAtTime(.0001,at+.15);
  osc.connect(g).connect(audio.destination);osc.start(at);osc.stop(at+.16)
 }
}
function willowLight(t){
 if(kind!=='forest'||!willowArt.hall?.naturalWidth||graphics.low)return;
 const k=estate.k;
 for(const r of estate.rooms){
  const p=estate.center(r);if(!onScreen(p,410*k))continue;
  c.save();c.translate(p.x,p.y);c.scale(k,k);
  for(const side of [-1,1]){
   for(const [x,y] of [[116,-245],[250,-158]]){
    const pulse=Math.sin(t*4+x+side)+.5*Math.sin(t*9+y);
    c.globalAlpha=.48+pulse*.1;aura(x*side,y,42+pulse*3,'#ffd85d')
   }
  }
  if(cast.some(a=>a.entry&&!r.i&&!r.j)){c.globalAlpha=.7;aura(0,-225,92,'#fff4a1')}
  c.restore()
 }
}
function scrollIcon(x,y,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#f9e4ac';c.fillRect(-11,-14,22,28);
 for(const i of [-14,12]){c.fillStyle='#a95425';c.fillRect(-14,i,28,4)}
 c.fillStyle='#7e5637';for(let i=-7;i<7;i+=5)c.fillRect(-7,i,13,1.8);
 ellipse(5,7,4,4,'#b83831');c.restore()
}
function drawHandoff(t){
 const transfer=graphics.scroll;if(!transfer||cinema||reduced.matches)return;
 const u=(t-transfer.start)/1.15;
 if(u>=1||u<0){graphics.scroll=null;return}
 const a=cast.find(a=>a.id===transfer.from),b=cast.find(a=>a.id===transfer.to);
 if(!a||!b||a.away||b.away)return;
 const x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u-62-Math.sin(u*Math.PI)*110;
 aura(x,y,30);scrollIcon(x,y,u-.5)
}
function workProps(a,t,busy){
 if(cinema)return;
 if(busy?.text==='Working'&&!a.goal){
  scrollIcon(a.x+21,a.y-26,.12);
  const x=a.x+24+Math.sin(t*6)*6;
  line([x,a.y-28,x+15,a.y-55],gold,3);
  diamond(x+13,a.y-53,5,11,glow)
 }else if(a.until>time){
  if(a.status==='Complete')scrollIcon(a.x+25,a.y-32,-.2);
  if(a.status==='Error'){diamond(a.x+32,a.top,12,14,'#bc5233',gold);line([a.x+32,a.top-7,a.x+32,a.top+2],'white',3)}
  if(a.status==='Nap'){
   c.save();c.font='bold 18px system-ui';c.fillStyle='#ffedbd';c.fillText('z Z',a.x+18,a.top+Math.sin(t*3)*4);c.restore()
  }
 }
}
function express14(a,t,moving,busy){
 const phase=t+a.index*3.7,cycle=phase%17;
 if(held===a){c.rotate(Math.sin(t*10)*.09);return}
 if(a.flight)return;
 if(a.until>time&&a.status==='Complete'){c.translate(0,-Math.abs(Math.sin(t*8))*11);return}
 if(a.until>time&&a.status==='Error'){c.rotate(-.11);c.scale(1,.93);return}
 if(moving)return;
 if(busy){c.rotate(.03*Math.sin(t*4));return}
 if(a.energy<25){c.scale(1,.94+.025*Math.sin(phase*1.4));c.rotate(.075);return}
 if(cycle<1.4){
  const pose=Math.sin(cycle*Math.PI/1.4);
  switch(a.skin%4){
   case 0:c.scale(1,1+.07*pose);break;
   case 1:c.rotate(.12*pose);break;
   case 2:c.translate(0,-8*Math.abs(Math.sin(cycle*5))*pose);break;
   default:c.rotate(.085*Math.sin(cycle*6)*pose)
  }
 }
}
