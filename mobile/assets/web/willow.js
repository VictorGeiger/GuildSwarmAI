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
  if((this.names==='selected'||(zoom<.5&&!caption))&&!focused)return 0;
  const alpha=this.names==='auto'&&!focused&&!caption&&!reduced.matches?clamp(this.showUntil-time,0,1):1;
  if(!alpha||this.boxes.some(b=>Math.abs(b.y-y)<(caption||b.caption?41:23)&&Math.abs(b.x-x)<(b.w+w)/2+3))return 0;
  this.boxes.push({x,y,w,caption});return alpha
 }
};
graphics.refresh();
window.refreshGraphics=()=>{graphics.refresh();syncAmbience();graphics.showUntil=time+5;invalidate()};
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
// The room layer is composited subsequently, keeping atmosphere behind the architecture.
function landscapeMotion(t){
 if(reduced.matches||graphics.low)return;
 c.save();c.setTransform(dpr,0,0,dpr,0,0);
 if(['forest','snow','flower','forge'].includes(kind)){
  for(let i=0;i<5;i++){
   const x=((rand(i+387)*W+t*(2+i*.7)+W*.3)%(W*1.6))-W*.3,y=H*(.08+.2*rand(i+703));
   c.save();c.translate(x,y);c.scale(1,.16);
   const g=c.createRadialGradient(0,0,0,0,0,W*.22);g.addColorStop(0,kind==='forge'?'#dbb08c19':'#fff4dc20');g.addColorStop(1,'#ffffff00');
   c.fillStyle=g;c.fillRect(-W*.22,-W*.22,W*.44,W*.44);c.restore()
  }
 }
 if(['forest','spire','sea'].includes(kind)){
  for(let i=0;i<18;i++){
   const x=rand(i+544)*W,y=H*(.43+.53*rand(i+627)),w=6+rand(i+711)*24;
   c.globalAlpha=.045+.065*Math.pow(Math.sin(t*.8+i),2);
   c.fillStyle=kind==='sea'?'#c0fff0':'#cbe9ff';c.fillRect(x-w/2,y,w,1)
  }
 }
 if(kind==='cosmos'){
  for(let i=0;i<14;i++){c.globalAlpha=.1+.52*Math.pow(Math.sin(t*.5+i),6);ellipse(rand(i+612)*W,rand(i+792)*H,1,1,'#d5edff')}
 }
 c.restore()
}
function moteField(t){
 if(reduced.matches||graphics.low)return;
 c.save();c.setTransform(dpr,0,0,dpr,0,0);
 for(let i=0;i<(graphics.quality==='balanced'?14:30);i++){
  const phase=t*(.5+rand(i+9)),fall=kind==='flower'||kind==='snow';
  const speed=fall?26:kind==='forge'?-42:kind==='sea'?-18:kind==='cosmos'?0:-9;
  const x=(rand(i)*W+Math.sin(i+phase*.48)*(speed?16:0)+W)%W;
  const y=((rand(i+85)*H+phase*speed)%H+H)%H;
  c.globalAlpha=.48+.36*Math.sin(i+phase*2);c.fillStyle=glow;
  if(kind==='sea'){
   const r=1+rand(i+44)*3;ellipse(x,y,r,r,null,'#b9f9ff',.9);c.fillRect(x-1,y-r,1,1)
  }else if(kind==='flower'){
   c.save();c.translate(x,y);c.rotate(phase+i);ellipse(0,0,3,1.6,'#ffbad5');c.restore()
  }else if(kind==='forge'){
   line([x,y,x+1,y+5],'#ff8b37',1.4);c.fillRect(x,y,2,2)
  }else if(kind==='spire'||kind==='gear'){
   diamond(x,y,1.6,kind==='spire'?4:2,glow)
  }else{
   c.fillStyle=kind==='snow'?'#f8ffff':glow;c.fillRect(x,y,2,2);
   if(i%6===0){c.fillRect(x-2,y,6,1);c.fillRect(x,y-2,1,6)}
  }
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
function willowLight(t){
 if(!willowArt.hall?.naturalWidth||graphics.low)return;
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
  if(!r.i&&!r.j){
   const entering=cast.find(a=>a.entry);if(entering){
    const u=reduced.matches?1:Math.sin(Math.min(1,entering.entry.elapsed/1.65)*Math.PI);
    c.globalAlpha=.32+.42*u;aura(0,-225,65+30*u,'#fff4a1');
    const g=c.createLinearGradient(0,-220,0,-118);g.addColorStop(0,'#ffe8a388');g.addColorStop(1,'#ffe8a300');c.fillStyle=g;
    c.beginPath();c.moveTo(-21,-220);c.lineTo(21,-220);c.lineTo(68,-118);c.lineTo(-68,-118);c.closePath();c.fill()
   }
  }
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

// The five newer realms have no atlas cells for the original planter and desk.
// Draw their props on a shared 32-unit grid with a common ground anchor.
function realmProp(type,size){
 const block=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const jewel=(x,y,col)=>{block(x-1,y-2,3,5,col);block(x-2,y-1,5,3,col);block(x,y-1,1,1,'#fff')};
 c.save();c.scale(size/32,size/32);
 if(type==='desk'){
  for(const x of [-10,7]){block(x,-8,4,9,ink);block(x,-2,4,2,gold)}
  block(-13,-12,26,8,ink);block(-12,-11,24,5,oak);
  diamond(0,-12,14,5,hill,gold);
  if(kind==='cosmos'||kind==='gear'){
   block(-9,-23,18,11,ink);block(-8,-22,16,9,kind==='gear'?'#764024':'#163b65');
   if(kind==='cosmos'){
    for(let i=-6;i<7;i+=2){const h=2+Math.round(4*rand(i));block(i,-14-h,1,h,glow)}
    block(-5,-10,10,1,glow)
   }else{ellipse(0,-18,4,4,oak,gold,.7);line([0,-21,0,-18,3,-18],gold,1)}
  }else{
   for(const side of [-1,1]){block(side*4-3,-16,7,5,'#fff1c4');block(side*4-2,-15,4,1,oak)}
   block(8,-17,3,5,ink);line([9,-17,12,-23],glow,1.5);jewel(-9,-18,glow)
  }
 }else{
  block(-7,-6,14,6,ink);block(-6,-5,12,4,oak);block(-8,-7,16,2,gold);
  if(kind==='snow'){
   block(-2,-16,4,10,'#6c4b39');
   for(let i=0;i<3;i++){
    const w=11-i*2,y=-10-i*6;
    line([-w,y,0,y-11,w,y],ink,.7,'#176165');
    line([-w+2,y-2,0,y-11,w-2,y-2,2,y-5,0,y-3,-3,y-5],'#cbfaff',.7,'#f4ffff')
   }
  }else if(kind==='flower'||kind==='sea'){
   for(let i=-2;i<=2;i++){
    const col=kind==='sea'?'#ff8669':'#f499c4',x=i*5,y=-25+Math.abs(i)*4;
    line([0,-6,x*.5,-13,x,y],kind==='sea'?col:'#5d3043',2.5);
    if(kind==='sea')line([x,y+5,x+3,y+4,x+3,y-1],col,1.5);
    else{jewel(x,y,'#d8548f');jewel(x+2,y-2,'#ffcade');jewel(x-2,y+2,col)}
   }
  }else{
   block(-2,-18,4,12,ink);block(-1,-18,1,12,gold);
   ellipse(0,-18,8,8,ink,gold,1.5);
   if(kind==='gear'){
    for(let i=0;i<8;i++){const u=i*TAU/8;block(Math.round(Math.cos(u)*9)-1,Math.round(Math.sin(u)*9)-19,3,3,gold);line([0,-18,Math.cos(u)*8,-18+Math.sin(u)*8],gold,1)}
    jewel(0,-18,glow)
   }else{
    ellipse(0,-18,6,6,'#2783bd');ellipse(-2,-20,3,3,glow);
    c.translate(0,-18);c.rotate(-.4);ellipse(0,0,12,3,null,'#a5fafa',1.2)
   }
  }
 }
 c.restore()
}
