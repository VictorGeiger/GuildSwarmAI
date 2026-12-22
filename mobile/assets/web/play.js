'use strict';
// Simulation coordinates are in pixels of the 256 × 116 stage.
function advanceThrow(o,seconds,land){
 const steps=Math.max(1,Math.ceil(seconds*120)),dt=seconds/steps;
 for(let k=0;k<steps&&o.air;k++){
  o.vy+=330*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
  if(o.x<o.pad||o.x>256-o.pad){o.x=Math.min(256-o.pad,Math.max(o.pad,o.x));o.vx*=-.46}
  if(o.y<o.height){o.y=o.height;o.vy=Math.abs(o.vy)*.35}
  if(o.y>=o.floor){
   o.y=o.floor;
   if(!o.hits)land(o);
   if(o.hits++>=2||Math.abs(o.vy)<19){o.air=false;o.vx=o.vy=0}
   else{o.vy*=-.48;o.vx*=.65}
  }
 }
}
function tabletop(scene,c,reduce,redraw){
 let objects=[],drops=[],last=performance.now(),press,waiting,rosterKey='';
 const bound=(x,a,b)=>Math.max(a,Math.min(x,b));
 function sync(guests){
  const key=guests.map(a=>a.id).join('/');
  if(key===rosterKey)return;
  cancel();rosterKey=key;objects=[];drops=[];
  const n=guests.length,width=Math.min(43,Math.floor(225/n));
  for(let i=0;i<n;i++){
   const x=Math.round(128+(i-(n-1)/2)*Math.min(51,224/n));
   objects.push({a:guests[i],x,y:86,arrival:performance.now()+i*185,seat:x,walkAt:performance.now()+2500+Math.random()*17000,pad:width/2,height:width,floor:101});
  }
  for(const actor of objects.slice())objects.push({mug:true,x:actor.x+4,y:98,height:11,pad:6,floor:99});
 }
 function local(e){
  const b=scene.getBoundingClientRect();
  return {x:(e.clientX-b.left)*256/b.width,y:(e.clientY-b.top)*116/b.height,t:performance.now()};
 }
 function cancel(){
  clearTimeout(waiting);
  if(press?.held){Object.assign(press.o,{x:press.startX,y:press.startY,air:false})}
  press=null;
 }
 scene.onpointerdown=e=>{
  if(press||!e.isPrimary){cancel();return}
  const p=local(e);
  const score=o=>Math.hypot(p.x-o.x,p.y-(o.y-o.height*.5));
  const o=objects.filter(o=>Math.abs(o.x-p.x)<=Math.max(11,o.pad)&&p.y>=o.y-o.height-4&&p.y<=o.y+5).sort((a,b)=>score(a)-score(b))[0];
  if(!o)return;
  unlockEffects();scene.setPointerCapture(e.pointerId);
  press={id:e.pointerId,o,startX:o.x,startY:o.y,p,hist:[p]};
  const lift=()=>{
   if(!press)return;
   press.held=true;o.air=false;o.goal=null;o.y=Math.max(o.height,o.y-7);
   if(o.a)effect('up',voiceIndex(o.a));redraw();
  };
  if(o.mug)lift();else waiting=setTimeout(lift,380);
 };
 function spill(o,v){
  if(reduce.matches||drops.length>=36)return;
  drops.push({x:o.x,y:o.y-10,vx:-v*.18+Math.random()*55-27,vy:-20-Math.random()*47,ttl:.36});
 }
 scene.onpointermove=e=>{
  if(!press||press.id!==e.pointerId)return;
  const p=local(e),{o,hist}=press;
  if(!press.held){if(Math.hypot(p.x-press.p.x,p.y-press.p.y)>7)cancel();return}
  const old=o.x;
  o.x=bound(press.startX+p.x-press.p.x,o.pad,256-o.pad);
  o.y=bound(press.startY+p.y-press.p.y-7,o.height,o.floor);
  if(o.mug&&Math.hypot(o.x-old,p.y-hist.at(-1).y)>1)spill(o,(o.x-old)*10);
  hist.push(p);if(hist.length>14)hist.shift();redraw();
 };
 scene.onpointerup=e=>{
  if(press?.id!==e.pointerId)return;
  clearTimeout(waiting);
  const {o,hist,held}=press,p=local(e);press=null;
  if(!held){if(o.a&&Math.hypot(p.x-hist[0].x,p.y-hist[0].y)<7&&!modal.open){
   sheet(o.a.name,careOn()?'':'<p>Enable Guild Care in Settings to offer treats, rest or play.</p>');mountCare(o.a.id)
  }return;}
  const from=hist.find(h=>p.t-h.t<105),dt=from?Math.max(18,p.t-from.t)/1000:1;
  const vx=from?bound((p.x-from.x)/dt,-285,285):0,vy=from?bound((p.y-from.y)/dt,-210,140):0;
  if(reduce.matches){o.y=o.floor;if(o.a)effect('down',voiceIndex(o.a))}
  else Object.assign(o,{air:true,hits:0,vx,vy:Math.abs(vx)>60?Math.min(-75,vy):vy});
  redraw();
 };
 scene.onpointercancel=scene.onlostpointercapture=cancel;
 function frame(guests){
  sync(guests);
  const now=performance.now(),dt=Math.min(.06,(now-last)/1000);last=now;
  if(!reduce.matches&&!press)for(const o of objects){
   if(!o.a||o.air||o.goal||o.a.id===activeGuest||now<o.walkAt)continue;
   o.walkAt=now+10000+Math.random()*26000;
   const dir=o.x<60?1:o.x>196?-1:Math.random()<.5?-1:1;
   const x=bound(o.x+dir*(32+Math.random()*50),o.pad,256-o.pad);
   if(objects.some(b=>b!==o&&b.goal&&Math.abs(b.goal.x-x)<o.pad))continue;
   o.goal={x,y:89+Math.random()*7};
  }
  for(const o of objects){
   if(press?.o===o)continue;
   if(o.air){
    if(o.mug&&Math.abs(o.vx)>45&&Math.random()<.45)spill(o,o.vx);
    advanceThrow(o,dt,obj=>{if(obj.a)effect('down',voiceIndex(obj.a))});
    if(!o.air&&o.a)o.goal={x:o.seat,y:86,home:true,after:now+1000};
   }else if(o.goal&&!reduce.matches&&!(o.goal.after>now)){
    const dx=o.goal.x-o.x,dy=o.goal.y-o.y,len=Math.hypot(dx,dy);
    if(len<1.5){o.x=o.goal.x;o.y=o.goal.y;if(o.goal.home)o.walkAt=now+4500+Math.random()*20000;o.goal=o.goal.home?null:{x:o.seat,y:86,home:true,after:now+1750}}
    else{o.x+=dx/len*dt*25;o.y+=dy/len*dt*25}
   }
  }
  drops=drops.filter(p=>{p.ttl-=dt;p.x+=p.vx*dt;p.vy+=195*dt;p.y+=p.vy*dt;return p.ttl>0&&p.y<109});
 }
 const pixel=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function layer(front){
  for(const o of objects){
   const lifted=press?.o===o&&press.held;
   if(!!(o.mug||o.air||lifted||o.y>88)!==front)continue;
   const entering=o.a&&!reduce.matches&&performance.now()<o.arrival+1200;
   const walking=entering||o.goal&&!(o.goal.after>performance.now())&&!reduce.matches;
   const x=Math.round(entering?-o.pad+(o.x+o.pad)*Math.max(0,(performance.now()-o.arrival)/1200):o.x),y=Math.round(o.y)-(walking?Math.round(Math.abs(Math.sin(performance.now()/115))*2):0);
   if(o.mug){
    pixel(x-5,y-10,10,11,'#341e27');pixel(x+4,y-8,3,6,'#e6a652');pixel(x-4,y-8,8,8,'#cf7127');pixel(x-3,y-7,2,6,'#ffcb55');pixel(x-5,y-10,10,3,'#ffefbc');pixel(x-2,y-11,5,2,'#fff9e0');
   }else{
    if(!lifted&&!o.air)pixel(x-o.pad*.7,y-2,o.pad*1.4,3,'#190c2066');
    portrait(c,o.a,x-o.pad,y-o.height,o.height,walking?1+Math.floor(performance.now()/150)%2:0);
   }
  }
  if(!front)return;
  for(const p of drops)pixel(p.x,p.y,2,2,p.ttl>.16?'#ffcf58':'#dc8830');
  const speaker=objects.find(o=>o.a?.id===activeGuest);
  if(speaker){
   const x=bound(speaker.x,11,245),y=Math.max(1,speaker.y-speaker.height-12);
   pixel(x-10,y,20,10,'#241625');pixel(x-9,y+1,18,8,'#fff1c0');pixel(x-3,y+8,4,4,'#fff1c0');
   for(let i=0;i<3;i++)pixel(x-5+i*4,y+4-(Math.floor(performance.now()/175)%3===i?1:0),2,2,'#44263c');
  }
 }
 return {frame,layer,cancel};
}
