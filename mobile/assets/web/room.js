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
const bg=document.createElement('canvas'),floorLayer=document.createElement('canvas'),deviceMotion=matchMedia('(prefers-reduced-motion: reduce)'), reduced={get matches(){return graphics.reduced||deviceMotion.matches}};
let c=ctx, W,H,scale,dpr,zoom=1,dx=0,dy=0,kind,sky,dawn,hill,ink,gold,oak,glow;
let frame,active=true,last=0,time=0,dirty=true,cast=[],seen=[],held=null,sound=true,audio;
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const jobs=new Map(), images={};
for(const name of ['realms','peoples','atlas','night']){
 const img=new Image();
 img.onload=()=>{images[name]=name==="atlas"?clean(img):img;invalidate()};
 img.src='art/'+name+'.png';
}
function invalidate(){dirty=true;wake()}
function wake(){if(!frame&&active&&!document.hidden&&W&&H)frame=requestAnimationFrame(loop)}
function suspend(){stopAmbience();for(const a of cast)releaseVisit(a);cancel();cancelAnimationFrame(frame);frame=0;last=0}
window.setActive=value=>{active=value;if(active)syncAmbience();active?wake():suspend()};
document.addEventListener('visibilitychange',()=>document.hidden?suspend():(syncAmbience(),wake()));
const heroIds=['agent','scout','quill','forge'];
let props=[],wide=false,editing=false;
let scope='',loadedBook;
function layoutKey(){return 'guild.shared.layout.'+scope}
window.setProject=key=>{
 const next=key?'.'+key:'';
 if(next===scope&&loadedBook===parent.stationBook?.(scope))return;
 cancel();panel.close();estatePanel?.close();editing=false;$('#decor').textContent='✧ Furnish';
 graphics.selected=null;graphics.scroll=null;scope=next;jobs.clear();cast=[];dx=dy=0;zoom=1;$('#goHall').hidden=true;
 const saved=localStorage.getItem('guildswarmai.hall'+scope);
 select.selectedIndex=Math.max(0,styles.findIndex(s=>s[1]===saved));theme();
};
const isStation=p=>['bed','hearth','basket'].includes(p?.type);
function releaseVisit(a){
 if(a.visit){if(a.goal===a.visit.goal)a.goal=null;a.visit=null;a.until=0;a.wait=1}
}
function visit(a){
 const i=parent.careTarget?.(a.id)??-1;
 if(i<0)return null;
 const available=props.filter(p=>p.type===['basket','bed','hearth'][i]&&(p.uses??3)>0&&!cast.some(other=>other.visit?.prop===p));
 for(const prop of available.sort((p,q)=>Estate.distance(a,p)-Estate.distance(a,q))){
  for(const [x,y] of [[48,8],[-48,8],[0,48],[0,-48]]){
   const goal={x:prop.x+x,y:prop.y+y};
   if(estate.pass(goal)&&cast.every(b=>b===a||b.away||Estate.distance(b.goal||b,goal)>45)){
    const nodes=estate.route(a,goal);if(!nodes)continue;
    a.visit={prop,i,goal,deadline:performance.now()+30000+nodes.reduce((d,p,i)=>d+Estate.distance(p,nodes[i-1]||a),0)*30};
    a.route={nodes,goal};return goal
   }
  }
 }
 return null;
}
function workstation(a){
 a.visit=null;
 const desks=props.filter(p=>p.type==='desk');
 if(!desks.length)return home(a.index);
 const base=home(a.index);
 const dist=p=>Math.hypot(p.x-base.x,p.y-base.y);
 for(const desk of desks.sort((a,b)=>dist(a)-dist(b))){
  for(const turn of [0,.75,-.75,1.5,-1.5,3]){
   const angle=Math.atan2(base.y-desk.y,base.x-desk.x)+turn;
   const point={x:desk.x+54*Math.cos(angle),y:desk.y+54*Math.sin(angle)};
   if(estate.pass(point)&&cast.every(b=>b===a||b.away||Estate.distance(b.goal||b,point)>50))return point;
  }
 }
 return base;
}
function storeLayout(){
 for(const a of cast)a.route=null;
 const layout={props,wide,rooms:estate.rooms,inventory};
 const book=parent.stationBook?.(scope);
 if(book){book.layout=JSON.parse(JSON.stringify(layout));parent.save()}
 localStorage.setItem(layoutKey(),JSON.stringify(layout));invalidate();
}
function loadLayout(){
 const key=layoutKey(),prior=localStorage.getItem('guild.layout.'+kind+scope);
 if(!localStorage.getItem(key)&&prior)localStorage.setItem(key,prior);
 loadedBook=parent.stationBook?.(scope);
 const saved=loadedBook?.layout||JSON.parse(localStorage.getItem(key)||'null');
 wide=!!saved?.wide;
 props=Array.isArray(saved?.props)?structuredClone(saved.props):[-1,1].flatMap(side=>[
  ...[[254,-81,110],[254,116,94],[130,185,72]].map(([x,y,size])=>({x:x*side,y,size,type:'tree'})),
  ...[-67,128].map(y=>({x:side*190,y,size:88,type:'desk'}))]);
 estateLoad(saved);
 for(const p of props)if(isStation(p)){p.uses??=3;p.refills??=0}
 if(saved&&loadedBook&&!loadedBook.layout)storeLayout();
 resizeFloor();
}
function resizeFloor(){
 scale=Math.min(W/617,H/925)/(wide?1.42:1);
 for(const a of cast){releaseVisit(a);a.route=null;if(!inside(a)){Object.assign(a,home(a.index))}a.goal=jobs.has(a.id)?workstation(a):null}
 invalidate();
}
function inside(p){return estate.inside(p)}
function clearSpot(p){
 return estate.floor(p)&&!estate.doorBlocked(p)&&!props.some(o=>o!==p&&Math.hypot(o.x-p.x,o.y-p.y)<57)&&
 !cast.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<52)&&
 !cast.some(a=>{const h=home(a.index);return Math.hypot(h.x-p.x,h.y-p.y)<48});
}
function furniture(p){
 const {x,y,size:s,type}=p;
 c.save();c.translate(x,y);ellipse(0,0,s*.43,s*.14,'#0007');
 if(p===held){ellipse(0,0,42,17,null,clearSpot(p)?glow:'#ff6060',4);c.translate(0,-16)}
 if(furnishingArt(p)){depletionLabel(p);c.restore();return}
 if(isStation(p)&&p.uses===0){
  if(!cinema){
   const tag={bed:'Unmade',hearth:'Cold',basket:'Empty'}[type];
   c.fillStyle='#281d2b';c.strokeStyle='#ffb382';c.lineWidth=2;
   c.beginPath();c.roundRect(-38,-62,76,25,7);c.fill();c.stroke();
   c.fillStyle='#ffce99';c.textAlign='center';c.font='bold 16px system-ui';c.fillText(tag,0,-44)
  }
  if(type==='bed'){
   diamond(0,-7,42,23,oak,gold);diamond(0,-11,37,18,'#b8a7a2','#66485b');
   diamond(14,-6,20,12,'#674560','#392741');
   line([-1,-7,9,-14,12,-5,23,-9,25,3],'#c88189',5);
   diamond(-30,-3,12,8,'#dfc7a3','#705665')
  }else if(type==='basket'){
   c.fillStyle='#a65a31';c.fillRect(-22,-19,44,18);
   for(let i=-18;i<22;i+=9){c.fillStyle='#f2ab54';c.fillRect(i,-18,4,16)}
   ellipse(0,-20,26,9,'#492439','#ffcf72',4)
  }else{
   diamond(0,-2,36,20,ink,gold);diamond(0,-6,26,12,'#878087','#574e58');
   for(let i=0;i<3;i++)line([i*10-9,-17,i*10-12,-24,i*10-7,-31],'#bab4c3',3);
   line([-14,-13,16,-4],'#362933',6);line([-12,-5,14,-16],'#52404a',6)
  }
 }else if((type==='desk'||type==='tree')&&!['forest','forge','spire'].includes(kind))realmProp(type,s);
 else if(type==='desk')sprite(kind==='spire'?2:kind==='forge'?14:6,0,7,s,s*.8);
 else if(type==='tree')sprite(kind==='spire'?6:kind==='forge'?15:7,0,10,s);
 else if(type==='bed'){
  diamond(0,-7,42,23,oak,gold);diamond(0,-12,37,18,'#883454',gold);
  diamond(-18,-19,14,7,'#ffe2b0',gold);
 }else if(type==='hearth'){
  diamond(0,-2,36,20,ink,gold);aura(0,-26,48,'#ff8634');
  for(const i of [-1,1,0])diamond(i*9,-21,9,i?14:24,i?'#fa6a24':'#ffde63',gold);
 }else if(type==='basket'){
  const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  block(-24,-23,48,23,'#472339');block(-21,-20,42,17,'#cc7534');
  for(let i=-18;i<=18;i+=9)block(i,-20,4,17,'#ffba5e');
  for(const [x,y,col] of [[-15,-28,'#e53e38'],[12,-28,'#9aba33'],[0,-36,'#ff5844']]){
   block(x-7,y-6,14,14,col);block(x-4,y-4,4,4,'#fff2a0');block(x,y-11,8,5,'#67ad37')
  }
  block(-26,-23,52,5,'#ffe58e')
 }else if(type==='lamp'){
  diamond(0,0,24,12,oak,gold);line([0,0,0,-52],gold,5);
  aura(0,-54,43);diamond(0,-54,13,22,glow,gold);diamond(0,-54,5,13,'#fff6dc');
 }else{
  diamond(0,0,33,16,ink,gold);diamond(0,-6,34,17,hill,gold);
  for(let i=-1;i<=1;i++){const x=i*13,y=-22+Math.abs(i)*6;line([x, -6,x,y],gold,2);diamond(x,y,6,13,glow,gold)}
  aura(0,-18,32);
 }
 c.restore();
}
const panel=$('dialog');
installEstate();
function putAway(p){
 if(!isStation(p))return;
 for(const a of cast)if(a.visit?.prop===p)releaseVisit(a);
 parent.stationBook(scope).stored.push({type:p.type,uses:p.uses,refills:p.refills})
}
function allocate(p){
 const max=parent.poolPoints(),book=parent.stationBook(scope);
 const d=document.createElement('dialog');
 d.innerHTML='<h3>'+furnishingName(p.type)+'</h3><p>'+p.uses+' uses · '+p.refills+' refills · 💛 '+max+' available</p><label>Extra refills · 1 point each</label><div class="dial"><button aria-label="Decrease">−</button><div tabindex="0" role="spinbutton" aria-label="Refills"></div><button aria-label="Increase">+</button></div><p></p><button>Confirm</button><button>Close</button>';
 document.body.append(d);
 const wheel=d.querySelector('[role]'),[minus,plus,ok,close]=d.querySelectorAll('button');
 let n=0,y=0,speed=0,lastMove=0,momentum=0,pos=0;
 function move(value){
  pos=Math.max(0,Math.min(max,value));const next=Math.round(pos);
  if(n!==next){unlock();if(audio)chirp(audio,styles.findIndex(s=>s[1]===kind)%8,true)}
  n=next;wheel.textContent=(n?n-1:'–')+'\n'+n+'\n'+(n<max?n+1:'–');
  wheel.setAttribute('aria-valuenow',n);wheel.setAttribute('aria-valuemax',max);wheel.setAttribute('aria-valuemin',0);
  d.querySelectorAll('p')[1].textContent=(p.uses+3*(p.refills+n))+' total uses · 💛 '+(max-n)+' left';
  ok.disabled=!n;minus.disabled=!n;plus.disabled=n===max
 }
 wheel.onpointerdown=e=>{cancelAnimationFrame(momentum);wheel.setPointerCapture(e.pointerId);y=e.clientY;speed=0;lastMove=e.timeStamp};
 wheel.onpointermove=e=>{if(!wheel.hasPointerCapture(e.pointerId))return;
  const delta=(y-e.clientY)/29;speed=delta*16/Math.max(8,e.timeStamp-lastMove);lastMove=e.timeStamp;y=e.clientY;move(pos+delta)};
 wheel.onpointerup=e=>{if(e.timeStamp-lastMove>90)speed=0;
  const coast=()=>{if(!d.open)return;if(Math.abs(speed)<.15){pos=n;return}move(pos+speed);speed*=.89;momentum=requestAnimationFrame(coast)};coast()};
 function step(i){cancelAnimationFrame(momentum);move(n+i)}
 minus.onclick=()=>step(-1);plus.onclick=()=>step(1);
 wheel.onwheel=e=>{e.preventDefault();step(Math.sign(e.deltaY))};
 wheel.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();step(e.key==='ArrowUp'?1:-1)}};
 close.onclick=()=>d.close();d.onclose=()=>{cancelAnimationFrame(momentum);d.remove()};
 ok.onclick=()=>{
  if(!props.includes(p)||book!==parent.stationBook(scope)||!parent.spendCare(n)){d.close();return}
  p.refills+=n;if(!p.uses){p.refills--;p.uses=3}storeLayout();d.close()
 };move(0);d.showModal()
}
function furnish(){
 const room=roomInView(),center=estate.center(room);
 $('#rooms').textContent='Rooms · '+estate.rooms.length+'   ›';
 panel.querySelector('h3').textContent='Furnish · '+Estate.name(room);
 $('#tip').textContent='';
 $('#expand').textContent=wide?'Expanded ✓':'Expand floor';
 $('#expand').disabled=wide;
 const labels=['lamp','altar'].map(furnishingName);
 const stored=parent.stationBook?.(scope)?.stored||[];
 for(const id of ['bed','hearth','basket']){
  const title=furnishingName(id);
  const count=stored.filter(p=>p.type===id).length;
  labels.push(title+(count?' · '+count+' stored':''))
 }
 $('#choices').innerHTML=labels.map((s,i)=>'<button data-add="'+i+'">＋ '+s+'</button>').join('')+'<button id="undo">Remove last extra</button>';
 for(const type of new Set(inventory.map(p=>p.type))){
  const b=estateButton($('#choices'),'Place stored '+furnishingName(type)+' × '+inventory.filter(p=>p.type===type).length,()=>{});
  b.dataset.add=type
 }
 for(const b of panel.querySelectorAll('[data-add]'))b.onclick=()=>{
  for(let y=0;y<300;y+=62)for(let sign of [1,-1])for(let x=-240;x<=240;x+=60){
   const stored=inventory.findIndex(p=>p.type===b.dataset.add);
   const p={...(stored<0?{type:['lamp','altar','bed','hearth','basket'][b.dataset.add],size:66,extra:true}:inventory[stored]),x:center.x+x,y:center.y+y*sign};
   if(clearSpot(p)&&Estate.make(estate.rooms,wide,props.concat(p)).openDoors(room)){
    if(isStation(p)){
     const stock=parent.stationBook(scope).stored,k=stock.findIndex(x=>x.type===p.type);
     Object.assign(p,k<0?{uses:3,refills:0}:stock.splice(k,1)[0])
    }
    if(stored>=0)inventory.splice(stored,1);
    props.push(p);storeLayout();panel.close();if(isStation(p))allocate(p);return}
  }
  $('#tip').textContent='Make more space first.';
 };
 const extra=props.findLastIndex(p=>p.extra&&estate.at(p)===room);
 $('#undo').disabled=extra<0;
 $('#undo').onclick=()=>{if(extra>=0){putAway(props.splice(extra,1)[0]);storeLayout();panel.close()}};
 for(const type of ['basket','bed','hearth']){
  const label=furnishingName(type);
  const index=props.findLastIndex(p=>p.type===type&&estate.at(p)===room);
  if(index<0)continue;
  const b=document.createElement('button');b.textContent='Remove '+label;
  b.onclick=()=>{putAway(props.splice(index,1)[0]);storeLayout();panel.close()};
  $('#choices').append(b)
 }
 panel.showModal();
}
$('#decor').onclick=()=>{editing=!editing;$('#decor').textContent=editing?'✓ Finish moving':'✧ Furnish';if(editing)furnish()};
$('#done').onclick=()=>panel.close();
$('#expand').onclick=()=>{expandEstate();panel.close()};
$('#resetDecor').onclick=()=>{
 const box=estateDialog('Reset the entire layout?');
 const note=document.createElement('p');note.textContent='Remove additional rooms, restore the main hall and put care items into storage. This cannot be undone.';box.append(note);
 estateButton(box,'Reset layout',()=>{
  props.forEach(putAway);parent.stationBook(scope).layout=null;localStorage.setItem(layoutKey(),'null');
  loadLayout();storeLayout();framePoint({x:0,y:0},true);box.close();panel.close()
 },'danger');
 estateButton(box,'Cancel',()=>box.close());box.showModal()
};
function home(index){
 if(wide&&index>=4){const a=(index-4)*2.4;return {x:Math.cos(a)*275,y:Math.sin(a)*242}}
 const i=index%4;
 if(index<4)return {x:i%2?128:-128,y:i>=2?118:-79};
 return {x:(i%2?1:-1)*(index>=8?213:67),y:i>=2?22:-1};
}
window.setCrew=list=>{
 const old=new Map(cast.map(a=>[a.id,a]));
 cast=list.map(({id,name,avatar,voice,look,away,energy},i)=>{
  const a=old.get(id)||{id,...home(i),wait:2+i*2,place:0};
  if(a.away&&!away){
   a.flight=a.visit=a.goal=null;a.wait=1+Math.random()*2;
   a.entry=reduced.matches?null:{elapsed:0,y:wide?-282:-200};
   Object.assign(a,a.entry?{x:0,y:a.entry.y}:home(i));
  }
  a.energy=energy??100;a.away=away;a.look=look;a.index=i;a.name=name;a.voice=voice;a.skin=/^[0-8]$/.test(avatar)?Number(avatar):heroIds.includes(id)?heroIds.indexOf(id):i%4;
  if(!a.button){
   const b=document.createElement('button');b.type='button';b.onclick=()=>parent.openAgentMenu?.(a.id);a.button=b;
  }
  a.button.hidden=!!away;a.button.setAttribute('aria-label',name+' actions');return a;
 });
 $('#members').replaceChildren(...cast.map(a=>a.button));
 if(held&&!cast.includes(held))cancel();
 invalidate();
};
window.signal=(event,{agentId:id,from,runId,reason})=>{
 if(from&&event==='agent.run.start')graphics.scroll={from,to:id,start:time};
 const a=cast.find(a=>a.id===id);
 if(event==='agent.run.end'){
  if(jobs.get(id)?.runId!==runId)return;
  jobs.delete(id);
  if(a){a.goal=a.origin||home(a.index);a.origin=null;a.wait=3;a.status=reason==='error'?'Error':reason==='stopped'?'Stopped':'Complete';a.until=time+1.7}
 }else{
  const text=event.endsWith('approval')?'Approval':event.endsWith('pause')?'Paused':'Working';
  jobs.set(id,{runId,text});if(a){a.origin??={x:a.x,y:a.y};a.goal=workstation(a);a.wait=1;a.until=0}
 }
 wake();
};
styles.forEach(([title,id])=>select.add(new Option(title,id)));
try{const id=localStorage.getItem('guildswarmai.hall');if(styles.some(s=>s[1]===id))select.value=id}catch{}
function theme(){
 const [title,id,...colors]=styles[select.selectedIndex];kind=id;syncAmbience();loadLayout();parent.dress?.(id);
 [sky,dawn,hill,ink,gold,oak,glow]=colors.map(v=>'#'+v);
 try{localStorage.setItem('guildswarmai.hall'+scope,id)}catch{}
 invalidate();
}
select.onchange=()=>{
 storeLayout();theme();unlock();parent.resetThemeAudio?.()
};
function tone(n,fall=false){
 if(!sound||!audio)return;
 try{
  const osc=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  osc.frequency.setValueAtTime(n,now);osc.frequency.exponentialRampToValueAtTime(n*(fall?.57:1.6),now+.1);
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.07,now+.014);g.gain.exponentialRampToValueAtTime(.0001,now+.19);
  osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(now+.2);
 }catch{}
}
function unlock(){try{audio??=new AudioContext();syncAmbience();audio.resume().catch(()=>{})}catch{}}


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
 loadWillow();
 if(willowArt.valley.naturalWidth){
  const img=willowArt.valley,k=Math.max(W/img.width,H/img.height)*1.05,w=k*img.width,h=k*img.height;
  c.drawImage(img,-w/2+clamp(dx*.05,-W*.02,W*.02),-h/2+clamp(dy*.05,-H*.02,H*.02),w,h)
 }else if(fancy&&img){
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
 floorLayer.width=canvas.width;floorLayer.height=canvas.height;c=floorLayer.getContext('2d');
 c.setTransform(dpr,0,0,dpr,W*dpr/2,H*dpr/2);c.translate(dx,dy);c.scale(scale*zoom,scale*zoom);c.translate(0,52);
 paintEstate();
 c=ctx;dirty=false;
}
function drawEstateFloor(room){
 const moon=kind==='spire',forge=kind==='forge',fancy=moon||forge||kind==='forest';
 if(wide)c.scale(1.42,1.42);
 if(willowArt.hall?.naturalWidth){
  c.drawImage(willowArt.hall,-307,-397,614,807);
  if(wide)c.scale(1/1.42,1/1.42);
  return
 }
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
  c.restore();
 }
 if(wide)c.scale(1/1.42,1/1.42);
 const doorY=wide?-282:-200;
 ellipse(0,doorY-6,75,20,'#0007');
 if(fancy)sprite(moon?1:forge?13:5,0,doorY,141,141);

}
const careMarks=new Map(),needArt=new Image();
needArt.src='art/care.png';needArt.onload=()=>wake();
window.careMark=(id,icon)=>{const start=performance.now();careMarks.set(id,{icon,start,until:start+(icon==='♥'?950:3000)});wake();
 setTimeout(()=>{if(careMarks.get(id)?.start===start){careMarks.delete(id);wake()}},icon==='♥'?950:3000)};
function actor(a,t){
 const moving=a.goal&&!reduced.matches,busy=jobs.get(a.id);
 const phase=reduced.matches?0:t*(moving?10:busy?6:2)+a.index*1.7;
 const bounce=reduced.matches?0:held===a?34:a.flight?a.flight.h:Math.sin(phase)*(moving?5:busy?3:1.8);
 const x=a.x,y=a.y;
 ellipse(x,y,40,13,'#0007');
 if(busy||held===a){
  aura(x,y-33,84);ellipse(x,y,46,19,null,glow,3);
  if(held===a)line([x-22,y-6,x+22,y+6],glow,1);
 }
 c.save();c.translate(x,y-bounce);c.rotate(held===a?.13*Math.sin(phase*3):moving?.06*Math.cos(phase):0);
 const height=cast.length>6?88:113;
 if(!reduced.matches){
  const squash=a.impact?Math.max(0,1-(t-a.impact)*4)*.18:0;
  const breathe=moving||a.flight?0:.015*Math.sin(phase);
  c.scale(1+squash,1-squash+breathe);
  if(a.flight){c.save();c.globalAlpha=.45;line([0,-42,-a.flight.x*.09,-42-a.flight.y*.09],glow,4);c.restore()}
  if(!designs.get(a.look)?.guest)express14(a,t,moving,busy);
  if(moving&&a.goal.x<x-2&&!designs.has(a.look))c.scale(-1,1)
 }
 drawCompanion(c,kind,a.skin,-height/2,4-height,height,moving?1+Math.abs(Math.floor(phase/3)%2):held===a?1+Math.floor(t*8)%2:0,a.look,!reduced.matches&&(a.status==='Nap'&&a.until>time||(t+a.index*1.42)%(4+a.index*.2)<.15));c.restore();
 if(held===a){aura(x+44,y-height-20,27);c.font='bold 26px system-ui';c.fillStyle='#fff';c.fillText(['✧','!','♫','?'][a.skin%4],x+43,y-height-13)}
 a.top=y-height-bounce;
 landing(a,t);
 workProps(a,t,busy);
 if(busy&&!cinema){
  c.save();c.translate(x+31,a.top+9);
  c.fillStyle=ink;c.beginPath();c.roundRect(-19,-10,38,20,9);c.fill();
  for(let i=-1;i<=1;i++)ellipse(i*9,busy.text==='Working'?Math.sin(t*6+i)*3:0,2.6,2.6,glow);
  c.restore()
 }
 const mark=careMarks.get(a.id);
 if(mark&&performance.now()<mark.until){
  const top=a.top-26-(mark.icon==='♥'?(performance.now()-mark.start)/35:0);
  if(mark.icon!=='♥'){
   const row=reduced.matches?0:Math.floor((performance.now()-mark.start)/500)%2;
   if(needArt.naturalWidth){c.save();c.imageSmoothingEnabled=false;
    c.drawImage(needArt,mark.icon*96,row*96,96,96,x-32,top-37,64,64);c.restore()}
   return
  }
  c.save();c.fillStyle='#fff3cf';c.fillRect(x-18,top-17,36,34);c.fillRect(x-4,top+17,8,5);
  c.textAlign='center';c.fillStyle='#ad3841';c.font='bold 22px system-ui';c.fillText(mark.icon,x,top+8);c.restore()
 }
}
let cinema=false;
window.cinematic=on=>{
 cinema=on;
 for(const el of document.querySelectorAll('nav,#decor,#members,#travel'))el.style.visibility=on?'hidden':'';
 invalidate()
};
function label(a,z){
 const busy=jobs.get(a.id),caption=busy?.text||(a.until>time?a.status:'');
 const k=clamp(1/z,.88,2.2),x=a.x,y=a.y+21;
 const name=Array.from(a.name);const title=name.length>26?name.slice(0,25).join('')+'…':a.name;
 c.save();c.translate(x,y);c.scale(k,k);
 c.font='bold 12px system-ui';c.textAlign='center';
 const w=clamp(c.measureText(title).width+23,56,125);
 // Shrink the artwork only. Keep the original anchor and touch bounds.
 c.scale(.82,.82);
 c.globalAlpha=graphics.card(a,w*k*.82,x,y,caption);
 c.fillStyle=busy?gold:'#0a141cee';c.beginPath();c.roundRect(-w/2,-11,w,22,10);c.fill();c.strokeStyle=gold;c.lineWidth=1;c.stroke();
 c.fillStyle=busy?ink:'#fff3ca';c.fillText(title,0,4,w-12);
 if(caption){c.fillStyle=ink;c.beginPath();c.roundRect(-33,12,66,17,6);c.fill();c.fillStyle=glow;c.font='bold 10px system-ui';c.fillText(caption,0,24)}
 c.restore();
 const cx=W/2+dx+x*z,hi=H/2+dy+(a.top+52)*z,lo=H/2+dy+(y+52)*z+11*k*z;
 const minTarget=zoom<.65?12:42;const rw=Math.max(minTarget,w*k*z,82*z),rh=Math.max(minTarget,lo-hi);
 a.rect={x:cx-rw/2,y:hi,w:rw,h:rh};
 Object.assign(a.button.style,{width:rw+'px',height:rh+'px',transform:'translate('+a.rect.x+'px,'+hi+'px)'});
}
function loop(now){
 frame=0;if(!active||document.hidden||!W||!H)return;
 if(!reduced.matches&&!dirty&&now-last<graphics.interval&&!held){wake();return}
 if(last&&now-last<200)graphics.slow=clamp(graphics.slow+(now-last>63?2:-.25),0,60);
 const dt=last?Math.min(.1,(now-last)/1000):0;last=now;time+=dt;
 if(dirty)background();
 c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);
 landscapeMotion(time);c.drawImage(floorLayer,0,0);
 const z=scale*zoom,t=reduced.matches?0:time;
 c.setTransform(z*dpr,0,0,z*dpr,(W/2+dx)*dpr,(H/2+dy)*dpr);c.translate(0,52);
 willowLight(t);
 for(const a of cast){
  if(a.visit){
   const v=a.visit;
   if(a.away||held===a||held===v.prop||jobs.has(a.id)||!props.includes(v.prop)||!v.prop.uses||parent.careTarget(a.id)!==v.i||now>v.deadline||Math.hypot(v.goal.x-v.prop.x,v.goal.y-v.prop.y)>55)releaseVisit(a);
   else if(v.finish){
    if(now<v.finish)continue;
    if(parent.recover(a.id,v.i)){
     if(--v.prop.uses===0&&v.prop.refills>0){v.prop.refills--;v.prop.uses=3}
     storeLayout()
    }
    releaseVisit(a);continue
   }else if(v.goal!==a.goal)releaseVisit(a)
  }
  if(a.away)continue;
  if(a===held){a.entry=null;continue}
  // Door is outside the walkable polygon. Complete arrival before collision checks.
  if(a.entry){
   const t=reduced.matches?1:Math.min(1,(a.entry.elapsed+=dt)/1.65),h=home(a.index);
   a.x=h.x*t;a.y=a.entry.y+(h.y-a.entry.y)*t;
   if(t===1){a.entry=null;if(jobs.has(a.id))a.goal=workstation(a)}
   continue;
  }
  if(a.flight){
   const f=a.flight;
   for(let j=0;j<6;j++){
    const d=dt/6;
    const ok=(x,y)=>inside({x,y})&&props.every(p=>Math.hypot(x-p.x,y-p.y)>42);
    if(ok(a.x+f.x*d,a.y))a.x+=f.x*d;else f.x*=-.5;
    if(ok(a.x,a.y+f.y*d))a.y+=f.y*d;else f.y*=-.5;
    f.v-=1100*d;f.h+=f.v*d;
    if(f.h<=0||reduced.matches){
     if(!f.hits){a.impact=time;chirp(audio,a.voice??a.skin,true)}
     if(++f.hits>=3||reduced.matches){a.flight=null;break}
     f.v*=-.46;f.x*=.6;f.y*=.6;f.h=0
    }
   }
   continue;
  }
  if(!a.goal&&!jobs.has(a.id)&&(a.wait-=(reduced.matches ? .5 : dt))<=0){
   a.place++;
   a.visit=null;a.goal=visit(a)??(reduced.matches?null:nextDestination(a));
   if(!a.goal)a.wait=3;
  }
  if(a.goal&&estateStep(a,dt)){
    const v=a.visit;
    if(v&&v.goal===a.goal&&!jobs.has(a.id)&&props.includes(v.prop)&&Math.hypot(a.x-v.prop.x,a.y-v.prop.y)<55&&v.prop.uses>0){v.finish=now+10000;v.deadline=Infinity;
     a.status=['Snack','Nap','By the fire'][v.i];a.until=time+10;
    }
    a.goal=null;a.wait=3+rand(a.index+time)*5}
 }
 for(const a of cast){
  const hide=a.away||!onScreen(a,210);
  if(a.button.hidden!==!!hide)a.button.hidden=!!hide;
  if(hide)a.rect=null
 }
 seen=cast.filter(a=>!a.button.hidden).sort((a,b)=>a===held?1:b===held?-1:a.y-b.y);
 for(const o of [...seen,...gateLayers(),...props.filter(p=>onScreen(p,145))].sort((a,b)=>a===held?1:b===held?-1:a.y-b.y))o.gate?paintGate(o.gate.x,o.gate.y,estate.k,-199):props.includes(o)?furniture(o):actor(o,t);
 drawHandoff(t);moteField(t);
 graphics.boxes.length=0;
 const priority=a=>a===held||a===graphics.selected?2:jobs.has(a.id)?1:0;
 for(const a of [...seen].sort((a,b)=>priority(b)-priority(a)||a.index-b.index))label(a,z);
 $('aside').hidden=true;
 if(!reduced.matches)wake();
}
const points=new Map();
let gesture,timer;
function move(x,y){
 travelBounds(x,y);
 invalidate();
}
function focus(factor,x=0,y=0){
 const prev=zoom;zoom=clamp(factor,estateFit().zoom,4);move(x-(x-dx)*zoom/prev,y-(y-dy)*zoom/prev);
}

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
 const wx=(p.x-W/2-dx)/(scale*zoom),wy=(p.y-H/2-dy)/(scale*zoom)-52;
 const a=editing?props.slice().reverse().find(o=>Math.abs(wx-o.x)<o.size*.48&&wy<o.y+15&&wy>o.y-o.size):seen.slice().reverse().find(({rect:r})=>r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);
 if(!editing){graphics.selected=a;graphics.showUntil=time+4;wake()}
 gesture={p,a,dx,dy,station:!a&&!editing&&props.find(o=>isStation(o)&&Math.abs(wx-o.x)<32&&Math.abs(wy-o.y+15)<28)};
 if(a)timer=setTimeout(()=>{held=a;a.flight=null;gesture.moves=[];gesture.ox=a.x;gesture.oy=a.y;chirp(audio,a.voice??a.skin??0);wake()},380);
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
 if(held){g.moves.push({...p,t:performance.now()});if(g.moves.length>16)g.moves.shift();held.x=g.ox+x/(zoom*scale);held.y=g.oy+y/(zoom*scale);wake()}
 else if(g.pan||Math.hypot(x,y)>8){clearTimeout(timer);g.pan=true;move(g.dx+x,g.dy+y)}
};
viewport.onpointerup=e=>{
 if(!points.has(e.pointerId))return;
 const g=gesture;
 if(held){
  const a=held;
  if(props.includes(a)){
   if(!clearSpot(a)){a.x=g.ox;a.y=g.oy}
   else if(!estate.openDoors(estate.at(a))){a.x=g.ox;a.y=g.oy}
   held=null;storeLayout();cancel();return;
  }
  const safe=inside(a)&&
   !cast.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<66)&&
   !props.some(p=>Math.hypot(a.x-p.x,a.y-p.y)<42);
  if(!safe){a.x=g.ox;a.y=g.oy}
  a.goal=jobs.has(a.id)?workstation(a):null;a.wait=5;
  const now=performance.now(),from=g.moves.find(m=>now-m.t<110),end=pt(e);
  if(from&&!reduced.matches&&!jobs.has(a.id)){
   const k=1000/(Math.max(24,now-from.t)*scale*zoom);
   const x=clamp((end.x-from.x)*k,-800,800),y=clamp((end.y-from.y)*k,-550,550);
   if(Math.hypot(x,y)>155)a.flight={x,y,h:34,v:190,hits:0};
  }
  held=null;if(!a.flight)chirp(audio,a.voice??a.skin,true);
  }else if(!g.pan&&isStation(g.station||g.a))allocate(g.station||g.a);
 else if(!editing&&!g.pan&&g.a)parent.openAgentMenu?.(g.a.id);
 cancel();
};
viewport.onpointercancel=cancel;
viewport.onwheel=e=>{e.preventDefault();const p=pt(e);focus(zoom*Math.exp(-e.deltaY*.002),p.x-W/2,p.y-H/2)};
new ResizeObserver(()=>{
 const fitted=!!(W&&H&&scale&&zoom<1&&Math.abs(zoom-estateFit().zoom)<.001);
 cancel();W=viewport.clientWidth;H=viewport.clientHeight;
 if(!W||!H)return;
 dpr=Math.min(2.5,devicePixelRatio);resizeFloor();
 canvas.width=W*dpr;canvas.height=H*dpr;if(fitted)fitEstate();else move(dx,dy);
}).observe(viewport);
setInterval(()=>{if(reduced.matches&&active&&props.some(isStation))wake()},500);
window.setCrew(heroIds.map((id,i)=>({id,name:['Nova','Scout','Quill','Forge'][i]})));theme();

document.addEventListener('pointerdown',()=>{unlock();parent.resumeGuildMusic?.()},true);


$('#createArt').onclick=()=>parent.imageForm?.();
document.addEventListener('click',e=>parent.interfaceTap?.(e),true);
