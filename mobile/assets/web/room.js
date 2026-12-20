'use strict';
const styles=[
 ['Willowvale','forest','204b59','ffc371','34584a','163b38','ecd89c','83503b','ffdf7f'],
 ['Moonspire Guild','spire','1e194d','8782dc','58508a','262257','dedfff','51406f','a1e8ff'],
 ['Ashfang Hold','forge','561d30','ff9839','8b3931','40171d','ffd58b','643132','ff9e41'],
 ['Frostwatch','snow','19516b','cefaee','6196b2','1b4059','d0faff','426579','94f9ed'],
 ['Coral Court','sea','093346','159998','1a636c','103247','f4b49e','6b4359','ff9690'],
 ['Inkshift','flower','09051b','936cca','664c98','382760','f7dcff','664c98','bb91e7'],
 ['Solstice','gear','291e20','e4c298','b5906b','684733','fffcf3','684733','ffe5be'],
 ['Orbit 16','cosmos','0b1936','5575ac','829bcb','304d88','e5f6ff','5575ac','a0caff']
];
const $=q=>document.querySelector(q), viewport=$('main'),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),select=$('select');
const bg=document.createElement('canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let c=ctx, W,H,scale,dpr,zoom=1,dx=0,dy=0,kind,sky,dawn,hill,ink,gold,oak,glow;
let frame,active=true,last=0,time=0,dirty=true,cast=[],seen=[],held=null,sound=false,audio;
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const jobs=new Map(), images={};
for(const name of ['realms','peoples','atlas','night']){
 const img=new Image();
 img.onload=()=>{images[name]=name==="atlas"?clean(img):img;invalidate()};
 img.src='art/'+name+'.png';
}
function invalidate(){dirty=true;wake()}
function wake(){if(!frame&&active&&!document.hidden&&W&&H)frame=requestAnimationFrame(loop)}
function suspend(){cancel();cancelAnimationFrame(frame);frame=0;last=0}
window.setActive=value=>{active=value;active?wake():suspend()};
document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake());
const heroIds=['agent','scout','quill','forge'];
function home(index){
 const i=index%4;
 if(index<4)return {x:i%2?128:-128,y:i>=2?118:-79};
 return {x:(i%2?1:-1)*(index>=8?213:67),y:i>=2?22:-1};
}
window.setCrew=list=>{
 const old=new Map(cast.map(a=>[a.id,a]));
 cast=list.map(({id,name},i)=>{
  const a=old.get(id)||{id,...home(i),wait:2+i*2,place:0};
  a.index=i;a.name=name;a.skin=heroIds.includes(id)?heroIds.indexOf(id):i%4;
  if(!a.button){
   const b=document.createElement('button');b.type='button';b.onclick=()=>parent.openAgentMenu?.(a.id);a.button=b;
  }
  a.button.setAttribute('aria-label',name+' actions');return a;
 });
 $('#members').replaceChildren(...cast.map(a=>a.button));
 if(held&&!cast.includes(held))cancel();
 invalidate();
};
window.signal=(event,{agentId:id,runId,reason})=>{
 const a=cast.find(a=>a.id===id);
 if(event==='agent.run.end'){
  if(jobs.get(id)?.runId!==runId)return;
  jobs.delete(id);
  if(a){a.wait=3;a.status=reason==='error'?'Error':reason==='stopped'?'Stopped':'Complete';a.until=time+1.7}
 }else{
  const text=event.endsWith('approval')?'Approval':event.endsWith('pause')?'Paused':'Working';
  jobs.set(id,{runId,text});if(a){a.goal=home(a.index);a.wait=1;a.until=0}
 }
 wake();
};
styles.forEach(([title,id])=>select.add(new Option(title,id)));
try{const id=localStorage.getItem('guildswarmai.hall');if(styles.some(s=>s[1]===id))select.value=id;sound=localStorage.getItem('guildswarmai.fx')==='yes'}catch{}
function theme(){
 const [title,id,...colors]=styles[select.selectedIndex];kind=id;
 [sky,dawn,hill,ink,gold,oak,glow]=colors.map(v=>'#'+v);
 try{localStorage.setItem('guildswarmai.hall',id)}catch{}
 invalidate();
}
select.onchange=theme;
function tone(n,fall=false){
 if(!sound||!audio)return;
 try{
  const osc=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  osc.frequency.setValueAtTime(n,now);osc.frequency.exponentialRampToValueAtTime(n*(fall?.57:1.6),now+.1);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.07,now+.014);g.gain.exponentialRampToValueAtTime(.0001,now+.19);
  osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(now+.2);
 }catch{}
}
function unlock(){if(sound)try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}}
$('#sound').setAttribute('aria-pressed',sound);
$('#sound').onclick=()=>{sound=!sound;$('#sound').setAttribute('aria-pressed',sound);unlock();tone(440);try{localStorage.setItem('guildswarmai.fx',sound?'yes':'no')}catch{}};
function line(points,color,width=1,fill){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
function ellipse(x,y,w,h,color,edge,width=1){
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function aura(x,y,r,color=glow){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+'ac');g.addColorStop(1,color+'00');ellipse(x,y,r,r,g);
}
function diamond(x,y,w,h,color,edge){line([x-w,y,x,y-h,x+w,y,x,y+h],edge,1,color)}
const rand=i=>Math.abs(Math.sin(483.7*i+39.5)*1234)%1;
function clean(img){
 const cut=document.createElement('canvas');cut.width=img.width;cut.height=img.height;
 const t=cut.getContext('2d');t.drawImage(img,0,0);const data=t.getImageData(0,0,img.width,img.height);
 for(let j=3;j<data.data.length;j+=4)data.data[j]=(data.data[j]-215)*7;
 t.putImageData(data,0,0);return cut;
}
function sprite(n,x,y,w,h=w,moon=kind==='spire'){
 const img=moon?images.atlas:images.peoples;if(!img)return;
 const cols=moon?3:4,s=img.width/cols;
 c.drawImage(img,n%cols*s+4,Math.floor(n/cols)*s+4,s-8,s-8,x-w/2,y-h,w,h);
}
function background(){
 bg.width=canvas.width;bg.height=canvas.height;c=bg.getContext('2d');
 c.setTransform(dpr,0,0,dpr,W*dpr/2,H*dpr/2);
 const forest=kind==='forest',forge=kind==='forge',moon=kind==='spire',fancy=moon||forest||forge;
 const img=moon?images.night:images.realms;
 c.fillStyle=sky;c.fillRect(-W,-H,W*2,H*2);
 if(fancy&&img){
  const h=moon?img.height:710,ratio=Math.max(W/img.width,H/h),w=img.width*ratio;
  c.drawImage(img,0,forge?738:0,img.width,h,-w*(moon?.29:.5),-H/2,w,h*ratio);
  c.fillStyle=ink+'55';c.fillRect(-W,-H,W*2,H*2);
 }else{
  const gradient=c.createLinearGradient(0,-H/2,0,H/2);gradient.addColorStop(0,sky);gradient.addColorStop(.38,dawn);gradient.addColorStop(1,ink);
  c.fillStyle=gradient;c.fillRect(-W,-H,W*2,H*2);
  aura(-W*.18,-H*.34,90);ellipse(-W*.18,-H*.34,29,29,glow);
  for(let i=0;i<35;i++){
   let x=W*(rand(i)-.5),y=H*(-.37+rand(i+256)*.4);
   line([x-110,H,x,y,x+100,H],gold+'55',1,i%2?hill:ink);
  }
 }
 const vignette=c.createRadialGradient(0,0,W*.18,0,0,Math.hypot(W,H)*.55);
 vignette.addColorStop(0,'#02091300');vignette.addColorStop(1,ink+'d0');c.fillStyle=vignette;c.fillRect(-W,-H,W*2,H*2);
 c.translate(dx,dy);c.scale(scale*zoom,scale*zoom);c.translate(0,52);
 const edge=[0,-257,283,-109,283,120,0,269,-283,120,-283,-109];
 for(let i=55;i>=0;i-=5){c.save();c.translate(0,i);line(edge,i===45||i===10?gold:ink,2,i%10?hill:oak);c.restore()}
 c.save();line(edge,gold,4,ink);c.clip();
 for(let i=-11;i<=11;i++)for(let j=-5;j<=5;j++){
  const x=j*100+(i%2)*50,y=i*26;
  c.globalAlpha=.32+rand(i*77+j)*.32;diamond(x,y,50,26,(i+j)%2?hill:oak,ink);
  line([x-48,y,x,y-25,x+48,y],gold+'59');
  for(let k=0;k<3;k++)line([x-21+k*11,y-3,x-6+k*11,y+5],ink+'80');
 }
 c.globalAlpha=1;
 for(const s of [.97,.94]){c.save();c.scale(s,s);line(edge.concat(edge.slice(0,2)),gold+'a4',2);c.restore()}
 ellipse(0,8,114,59,ink+'ce',gold,2);
 for(const r of [88,94,109])ellipse(0,8,r,r*.52,null,gold+'99');
 for(let i=0;i<32;i++){const a=TAU*i/32;diamond(Math.cos(a)*101,8+Math.sin(a)*52,i%4?3:6,i%4?2:4,gold)}
 for(const side of [-1,1]){
  c.save();c.scale(side,.6);
  for(let j=0;j<2;j++){c.save();c.translate(j?32:37,j?30:-3);c.rotate(j?.48:-.48);ellipse(0,0,j?19:24,10,gold);c.restore()}
  c.restore();
 }
 ellipse(0,-5,9,6,gold);diamond(0,16,14,15,gold);line([-15,13,15,13],ink,4);
 c.restore();
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let i=0;i<5;i++){
   const x=44+i*54,y=-220+i*28;
   line([x-30,y-15,x-30,y-66,x+30,y-35,x+30,y+15],gold+'bd',2,ink);
   line([x-30,y-66,x+30,y-35],oak,7);
   diamond(x,y-29,8,10,glow);
  }
  for(const [x,y,s] of [[264,-81,114],[266,133,101],[144,214,70]]){
   ellipse(x,y,s*.42,s*.16,'#0008');aura(x,y-s*.65,s*.64);
   if(forest||forge)sprite(forest?7:15,x,y,s);
   else if(moon)sprite(y<0?1:6,x,y,s);
   else {diamond(x,y,26,14,ink,gold);line([x,y,x,y-s*.6],gold,7);diamond(x,y-s*.62,16,28,glow,gold)}
  }
  c.restore();
 }
 ellipse(0,-206,75,20,'#0007');
 if(fancy)sprite(moon?1:forge?13:5,0,-200,141,141);
 for(let i=0;i<4;i++){
  const {x,y}=home(i),d=x<0?-1:1;
  ellipse(x+d*57,y+8,55,21,'#0006');
  sprite(moon?[2,6,0,8][i]:forge?[14,15,14,13][i]:6,x+d*62,y+18,moon?88:97,moon?91:73);
  if(forest){aura(x+d*71,y-37,31);ellipse(x+d*71,y-37,3,4,'#fff5b7')}
 }
 c=ctx;dirty=false;
}
function actor(a,t){
 const moving=a.goal&&!reduced.matches,busy=jobs.get(a.id);
 const phase=t*(moving?10:busy?6:2)+a.index*1.7;
 const bounce=held===a?34:Math.sin(phase)*(moving?5:busy?3:1.8);
 const x=a.x,y=a.y;
 ellipse(x,y,40,13,'#0007');
 if(busy||held===a){
  aura(x,y-33,84);ellipse(x,y,46,19,null,glow,3);
  if(held===a)line([x-22,y-6,x+22,y+6],glow,1);
 }
 c.save();c.translate(x,y-bounce);c.rotate(held===a?.13*Math.sin(phase*3):moving?.06*Math.cos(phase):0);
 const moon=kind==='spire',ash=kind==='forge';
 const n=(moon?[3,4,5,3]:ash?[11,10,12,9]:[4,0,1,2])[a.skin];
 const height=cast.length>6?88:113;
 if(moon&&a.skin===3)c.scale(-1,1);
 sprite(n,0,4,height,height);c.restore();
 if(held===a){aura(x+44,y-height-20,27);c.font='bold 26px system-ui';c.fillStyle='#fff';c.fillText(['✧','!','♫','?'][a.skin],x+43,y-height-13)}
 a.top=y-height-bounce;
}
function label(a,z){
 const busy=jobs.get(a.id),caption=busy?.text||(a.until>time?a.status:'');
 const k=clamp(1/z,.88,2.2),x=a.x,y=a.y+21;
 const name=Array.from(a.name);const title=name.length>12?name.slice(0,11).join('')+'…':a.name;
 c.save();c.translate(x,y);c.scale(k,k);
 c.font='bold 12px system-ui';c.textAlign='center';
 const w=clamp(c.measureText(title).width+23,56,102);
 c.fillStyle=busy?gold:'#0a141cee';c.beginPath();c.roundRect(-w/2,-11,w,22,10);c.fill();c.strokeStyle=gold;c.lineWidth=1;c.stroke();
 c.fillStyle=busy?ink:'#fff3ca';c.fillText(title,0,4,w-12);
 if(caption){c.fillStyle=ink;c.beginPath();c.roundRect(-33,12,66,17,6);c.fill();c.fillStyle=glow;c.font='bold 10px system-ui';c.fillText(caption,0,24)}
 c.restore();
 const cx=W/2+dx+x*z,hi=H/2+dy+(a.top+52)*z,lo=H/2+dy+(y+52)*z+11*k*z;
 const rw=Math.max(42,w*k*z,82*z),rh=Math.max(42,lo-hi);
 a.rect={x:cx-rw/2,y:hi,w:rw,h:rh};
 Object.assign(a.button.style,{width:rw+'px',height:rh+'px',transform:'translate('+a.rect.x+'px,'+hi+'px)'});
}
function loop(now){
 frame=0;if(!active||document.hidden||!W||!H)return;
 if(!reduced.matches&&!dirty&&now-last<33&&!held){wake();return}
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;time+=dt;
 if(dirty)background();
 c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);
 const z=scale*zoom,t=reduced.matches?0:time;
 c.setTransform(z*dpr,0,0,z*dpr,(W/2+dx)*dpr,(H/2+dy)*dpr);c.translate(0,52);
 for(const a of cast){
  if(a===held)continue;
  if(!a.goal&&!jobs.has(a.id)&&!reduced.matches&&(a.wait-=dt)<=0){
   const p=home(a.index);a.place=(a.place+1)%3;
   a.goal=a.place===1?{x:p.x*.42,y:p.y*.6}:a.place===2?{x:p.x*1.15,y:p.y*.18}:p;
  }
  if(a.goal){
   const vx=a.goal.x-a.x,vy=a.goal.y-a.y,d=Math.hypot(vx,vy),step=dt*(jobs.has(a.id)?140:42);
   if(d<=step||reduced.matches){Object.assign(a,a.goal);a.goal=null;a.wait=3+rand(a.index+time)*5}
   else{a.x+=vx*step/d;a.y+=vy*step/d}
  }
 }
 seen=[...cast].sort((a,b)=>a===held?1:b===held?-1:a.y-b.y);
 for(const a of seen)actor(a,t);
 for(let i=0;i<45;i++){
  const x=rand(i)*650-325+16*Math.sin(i+t),y=315-((rand(i+50)*810+t*(kind==='forge'?53:17))%810);
  c.globalAlpha=.5+.45*Math.sin(i+t*2);diamond(x,y,1.9,3,glow);
 }
 c.globalAlpha=1;
 for(const a of seen)label(a,z);
 $('aside').hidden=true;
 if(!reduced.matches||cast.some(a=>a.until>time))wake();
}
const points=new Map(),buttons=document.querySelectorAll('nav button:not(#sound)');
let gesture,timer;
function move(x,y){
 const bx=W*(zoom-1)/2,by=H*(zoom-1)/2;
 dx=clamp(x,-bx,bx)||0;dy=clamp(y,-by,by)||0;
 buttons[0].disabled=zoom<=1;buttons[2].disabled=zoom>=4;invalidate();
}
function focus(factor,x=0,y=0){
 const prev=zoom;zoom=clamp(factor,1,4);move(x-(x-dx)*zoom/prev,y-(y-dy)*zoom/prev);
}
buttons.forEach((b,i)=>b.onclick=()=>focus(i===1?1:zoom*(i===2?1.35:1/1.35)));
function cancel(){
 clearTimeout(timer);points.clear();
 if(held){held.x=gesture.ox;held.y=gesture.oy;held=null}
 gesture=null;wake();
}
const pt=e=>({x:e.clientX-viewport.getBoundingClientRect().left,y:e.clientY-viewport.getBoundingClientRect().top});
function pair(){
 const [p,q]=points.values();return {x:(p.x+q.x-W)/2,y:(p.y+q.y-H)/2,d:Math.max(1,Math.hypot(p.x-q.x,p.y-q.y))};
}
viewport.oncontextmenu=e=>e.preventDefault();
viewport.onpointerdown=e=>{
 if(e.button!==0)return;
 viewport.setPointerCapture(e.pointerId);const p=pt(e);points.set(e.pointerId,p);
 clearTimeout(timer);
 if(points.size>1){
  if(held){held.x=gesture.ox;held.y=gesture.oy;held=null}
  gesture={pinch:pair()};wake();return;
 }
 unlock();
 const a=seen.slice().reverse().find(({rect:r})=>r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);
 gesture={p,a,dx,dy};
 if(a)timer=setTimeout(()=>{held=a;gesture.ox=a.x;gesture.oy=a.y;tone(300+a.skin*64);wake()},380);
};
viewport.onpointermove=e=>{
 if(!points.has(e.pointerId)||!gesture)return;
 const p=pt(e),g=gesture;points.set(e.pointerId,p);
 if(g.pinch){
  const next=pair(),old=g.pinch;
  focus(zoom*next.d/old.d,old.x,old.y);move(dx+next.x-old.x,dy+next.y-old.y);
  g.pinch=next;return;
 }
 const x=p.x-g.p.x,y=p.y-g.p.y;
 if(held){held.x=g.ox+x/(zoom*scale);held.y=g.oy+y/(zoom*scale);wake()}
 else if(g.pan||Math.hypot(x,y)>8){clearTimeout(timer);g.pan=true;move(g.dx+x,g.dy+y)}
};
viewport.onpointerup=e=>{
 if(!points.has(e.pointerId))return;
 const g=gesture;
 if(held){
  const a=held;
  const safe=Math.abs(a.x)<=214&&Math.abs(a.y-5)+Math.abs(a.x)*.52<214&&
   !cast.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<66)&&
   ![0,1,2,3].some(i=>{const p=home(i);return Math.hypot(a.x-p.x*1.48,a.y-p.y)<52});
  if(!safe){a.x=g.ox;a.y=g.oy}
  a.goal=jobs.has(a.id)?home(a.index):null;a.wait=5;
  held=null;tone(245+a.skin*50,true);
 }else if(!g.pan&&g.a)parent.openAgentMenu?.(g.a.id);
 cancel();
};
viewport.onpointercancel=cancel;
viewport.onwheel=e=>{e.preventDefault();const p=pt(e);focus(zoom*Math.exp(-e.deltaY*.002),p.x-W/2,p.y-H/2)};
new ResizeObserver(()=>{
 cancel();W=viewport.clientWidth;H=viewport.clientHeight;
 if(!W||!H)return;
 dpr=Math.min(2.5,devicePixelRatio);scale=Math.min(W/617,H/720);
 canvas.width=W*dpr;canvas.height=H*dpr;move(dx,dy);
}).observe(viewport);
window.setCrew(heroIds.map((id,i)=>({id,name:['Nova','Scout','Quill','Forge'][i]})));theme();
