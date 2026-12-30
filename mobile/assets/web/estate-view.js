'use strict';
let estate,inventory=[],estatePanel=null;
function estateLoad(saved){
 const rooms=Estate.connected(saved?.rooms)?saved.rooms:[Estate.hall];
 estate=Estate.make(rooms,wide,props);
 inventory=Array.isArray(saved?.inventory)?saved.inventory.filter(p=>['tree','desk','lamp','altar'].includes(p?.type)):[];
}
function roomInView(){
 const p={x:-dx/(zoom*scale),y:-dy/(zoom*scale)-52};
 return estate.at(p)||estate.rooms.reduce((a,b)=>Estate.distance(p,estate.center(a))<Estate.distance(p,estate.center(b))?a:b)
}
function framePoint(p,reset=false){
 cancel();if(reset)zoom=1;
 move(-p.x*scale*zoom,-p.y*scale*zoom)
}
// Fit the entire *drawn* estate, including the hall art above/below the walkable floor.
function estateBounds(){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const r of estate.rooms){
  const p=estate.center(r),k=estate.k;
  left=Math.min(left,p.x-307*k);right=Math.max(right,p.x+307*k);
  top=Math.min(top,p.y-397*k+52);bottom=Math.max(bottom,p.y+410*k+52)
 }
 return {left,right,top,bottom}
}
function estateFit(){
 const b=estateBounds();
 // A single hall already fits in the normal home view. Preserve its pinch behaviour.
 if(estate.rooms.length===1)return {zoom:1,x:0,y:0,b};
 const w=Math.max(1,W-18),h=Math.max(1,H-112);
 const factor=Math.min(1,w/((b.right-b.left)*scale),h/((b.bottom-b.top)*scale));
 return {zoom:factor,x:-(b.left+b.right)*scale*factor/2,y:-(b.top+b.bottom)*scale*factor/2,b}
}
function fitEstate(){
 if(!W||!H)return;
 cancel();const fit=estateFit();zoom=fit.zoom;move(fit.x,fit.y)
}
function travelBounds(x,y){
 const fit=estateFit();zoom=clamp(zoom,fit.zoom,4);
 if(zoom<1){
  const b=fit.b,z=zoom*scale;
  // Centre axes narrower than the viewport; pan along the other axis.
  const axis=(value,min,max,half)=>{
   const low=half-max*z,high=-half-min*z;
   return low<=high?clamp(value,low,high):-(min+max)*z/2
  };
  dx=axis(x,b.left,b.right,Math.max(1,W/2-9));
  dy=axis(y,b.top,b.bottom,Math.max(1,H/2-56));
  $('#goHall').hidden=false;return
 }
 const bx=W*(zoom-1)/2,by=H*(zoom-1)/2;
 let left=0,right=0,top=0,bottom=0;
 for(const room of estate.rooms){
  const p=estate.center(room);left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y)
 }
 // Keep the outer edges reachable so Find can centre a portrait on the last tile.
 if(estate.rooms.length>1||graphics.selected){left-=257*estate.k;right+=257*estate.k;top-=242*estate.k;bottom+=242*estate.k}
 const z=zoom*scale;
 dx=clamp(x,-bx-right*z,bx-left*z)||0;dy=clamp(y,-by-bottom*z,by-top*z)||0;
 $('#goHall').hidden=!dx&&!dy&&zoom===1
}
function onScreen(p,margin){
 const z=scale*zoom;
 return Math.abs((p.x*z)+dx)<W/2+margin*z&&Math.abs((p.y+52)*z+dy)<H/2+margin*z
}
function paintEstate(){
 const k=estate.k;
 for(const r of estate.rooms){
  const p=estate.center(r);if(!onScreen(p,415*k))continue;
  c.save();c.translate(p.x,p.y);drawEstateFloor(r);c.restore()
 }
 // Timber gangways bridge the exact walkable thresholds between adjacent floors.
 for(const r of estate.rooms){
  const p=estate.center(r);if(!onScreen(p,520*k))continue;
  for(const d of estate.links(r)){
   if(d.j<0||d.i<0)continue;
   c.save();c.translate(p.x,p.y);c.scale(k,k);
   if(d.j)c.rotate(Math.PI/2);
   // Run the deck past the sill. The hall's transparent opening reveals the planks.
   const first=d.i?240:218,last=d.i?460:estate.h/k-150;
   const willow=kind==='forest',timber=willow?'#934f29':oak,brass=willow?'#fbc766':gold;
   c.fillStyle='#0510148c';c.fillRect(first+4,-36,last-first,84);
   c.fillStyle=ink;c.fillRect(first,-37,last-first,74);
   const count=Math.round((last-first)/15),width=(last-first)/count;
   for(let i=0;i<count;i++){
    const x=first+i*width;
    c.fillStyle=timber;c.fillRect(x,-35,width-1,70);
    c.fillStyle=brass+'44';c.fillRect(x,-35,width-1,70*rand(i+42));
    line([x+1,-33,x+1,33],brass+'aa',2);
    for(let n=0;n<3;n++){
     const v=rand(i*3+n)*38-30,u=x+3+rand(i*5+n)*7;
     line([u,v,u+1,v+6,u,v+18],ink+'60',1.5)
    }
    for(const s of [-1,1])ellipse(x+width/2,s*26,1.5,1.5,brass)
   }
   for(const s of [-1,1]){
    line([first,s*35,last,s*35],ink,9);
    line([first,s*35,last,s*35],timber,6);line([first,s*33,last,s*33],brass,2);
    for(const x of (d.j?[first+6]:[first+6,last-6])){
     diamond(x,s*34,10,10,ink,brass);aura(x,s*34,21,glow);
     diamond(x,s*34,6,6,glow,brass);diamond(x,s*34,3,3,'#fff8ce')
    }
   }
   c.restore()
   if(d.j)paintGate(p.x,p.y+estate.h,k,-135)
  }
 }
}
// Composite the same artwork with the same transform as drawEstateFloor.
// The static pass covers the end of the deck, the live pass only covers the arch.
function paintGate(x,y,k,cut){
 if(!willowArt.hall?.naturalWidth)return;
 c.save();c.translate(x,y);c.scale(k,k);
 c.beginPath();c.rect(-137,-397,274,397+cut);c.clip();
 c.drawImage(willowArt.hall,-307,-397,614,807);c.restore()
}
function gateLayers(){
 const gates=[],k=estate.k;
 if(!willowArt.hall?.naturalWidth)return gates;
 for(const r of estate.rooms){
  if(!estate.get(r.i,r.j-1))continue;
  const p=estate.center(r);
  if(!seen.some(a=>Math.abs(a.x-p.x)<170*k&&a.y>=p.y-420*k&&a.y<p.y-165*k))continue;
  gates.push({gate:p,y:p.y-165*k})
 }
 return gates
}
function estateDialog(title){
 estatePanel?.close();
 const box=document.createElement('dialog');box.className='estate-panel';
 const head=document.createElement('h3');head.textContent=title;box.append(head);
 box.onclose=()=>{if(estatePanel===box)estatePanel=null;box.remove()};
 document.body.append(box);estatePanel=box;return box
}
function estateButton(el,text,fn,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.onclick=fn;el.append(b);return b
}
function roomSelect(box,initial){
 const list=document.createElement('select');list.setAttribute('aria-label','Room');
 estate.rooms.forEach((r,i)=>list.add(new Option(Estate.name(r),i)));list.selectedIndex=estate.rooms.indexOf(initial);
 box.append(list);return list
}
window.focusCrew=id=>{
 const a=cast.find(person=>person.id===id);
 if(!a||a.away)return a?'away':null;
 graphics.selected=a;graphics.showUntil=time+4;framePoint(a,zoom<1);
 return 'guild'
};
function locator(){
 const box=estateDialog('Find crew and rooms');
 for(const a of cast){
  const b=estateButton(box,'',()=>{box.close();window.focusCrew(a.id)},'find-agent');
  const art=document.createElement('canvas');art.width=art.height=88;
  drawCompanion(art.getContext('2d'),kind,a.skin,0,0,88,0,a.look);
  const n=document.createElement('span');n.textContent=a.name;
  const loc=document.createElement('small');loc.textContent=a.away?'Tavern':Estate.name(estate.at(a)||Estate.hall);
  b.append(art,n,loc);b.disabled=!!a.away
 }
 const list=roomSelect(box,roomInView());
 estateButton(box,'Go to room',()=>{box.close();framePoint(estate.center(estate.rooms[list.selectedIndex]),true)},'primary');
 estateButton(box,'Close',()=>box.close());box.showModal()
}
function estateMap(canvas,rooms,selected,preview){
 const ctx=canvas.getContext('2d'),all=preview?[...rooms,preview]:rooms;
 const xs=all.map(r=>r.i),ys=all.map(r=>r.j),l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l+1,h=Math.max(...ys)-t+1;
 const u=Math.min(130,552/w,240/h);
 ctx.fillStyle='#08191d';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.translate(288-(l+(w-1)/2)*u,132-(t+(h-1)/2)*u);
 for(const r of rooms){
  const x=r.i*u,y=r.j*u;
  ctx.fillStyle='#c69f63';
  for(const d of Estate.directions)if(rooms.some(n=>n.i===r.i+d.i&&n.j===r.j+d.j))ctx.fillRect(x-u*.06,y-u*.06,d.i*u+u*.12,d.j*u+u*.12)
 }
 for(const r of rooms){
  const x=r.i*u,y=r.j*u;
  ctx.fillStyle=r===preview?'#78e4b3':r===selected?'#ffdb8e':'#245755';
  ctx.beginPath();ctx.roundRect(x-u*.41,y-u*.38,u*.82,u*.76,u*.1);ctx.fill();
  ctx.fillStyle=r===preview||r===selected?'#102832':'#fff4d0';ctx.textAlign='center';ctx.font='bold '+u*.22+'px system-ui';
  ctx.fillText(!r.i&&!r.j?'Home':Estate.name(r),x,y+u*.08,u*.7)
 }
 ctx.resetTransform()
}
function planEdit(room,target,mode){
 const moving=mode!=='add',removing=mode==='remove';
 if(moving&&!room.i&&!room.j)return {error:'The main hall must stay in place.'};
 if(!removing&&estate.get(target.i,target.j))return {error:'That space is occupied.'};
 const rooms=estate.rooms.filter(r=>!moving||r!==room);if(!removing)rooms.push(target);
 if(!Estate.connected(rooms))return {error:'This would leave a room disconnected.'};
 const items=moving?props.filter(p=>estate.at(p)===room):[];
 const origin=estate.center(room),end=estate.center(target),offset={x:end.x-origin.x,y:end.y-origin.y};
 const next=props.filter(p=>!items.includes(p));
 if(!removing)for(const p of items)next.push({...p,x:p.x+offset.x,y:p.y+offset.y});
 const candidate=Estate.make(rooms,wide,next);
 if(next.some(p=>candidate.doorBlocked(p)))return {error:'Move furniture clear of the doorway first.'};
 if(rooms.some(r=>!candidate.openDoors(r)))return {error:'Clear a path between doorways first.'};
 const occupants=moving?cast.filter(a=>!a.away&&estate.at(a)===room):[];
 return {items,occupants,rooms,offset,removing,room,target,mode}
}
function safeHallSpot(a){
 const clear=p=>estate.pass(p)&&cast.every(b=>b===a||b.away||Estate.distance(p,b)>56);
 const spot=home(a.index);
 if(clear(spot))return spot;
 for(let y=-110;y<180;y+=34)for(let x=-225;x<240;x+=35){
  const p={x,y};if(clear(p))return p
 }
 return spot
}
function commitEdit(plan){
 const {items,rooms,offset,removing,target}=plan;
 cancel();
 for(const a of cast){releaseVisit(a);a.goal=a.route=a.flight=a.origin=null}
 for(const p of items){
  if(removing){props.splice(props.indexOf(p),1);if(isStation(p))putAway(p);else inventory.push(p)}
  else{p.x+=offset.x;p.y+=offset.y}
 }
 estate=Estate.make(rooms,wide,props);
 for(const a of cast){
  if(plan.occupants.includes(a)&&!removing){a.x+=offset.x;a.y+=offset.y}
  if(!a.entry&&!estate.pass(a))Object.assign(a,safeHallSpot(a));
  if(jobs.has(a.id))a.goal=workstation(a)
 }
 storeLayout();framePoint(estate.center(removing?Estate.hall:target),true)
}
function roomEditor(){
 panel.close();
 const box=estateDialog('Connected rooms'),map=document.createElement('canvas');
 map.width=576;map.height=264;map.className='map';map.setAttribute('aria-label','Room map');box.append(map);
 const list=roomSelect(box,roomInView()),modes=document.createElement('select');
 modes.setAttribute('aria-label','Room action');
 for(const [label,id] of [['Add a free room','add'],['Move this room','move'],['Remove this room','remove']])modes.add(new Option(label,id));
 box.append(modes);
 const caption=document.createElement('h4');caption.textContent='Connect beside';box.append(caption);
 const anchors=roomSelect(box,roomInView());anchors.setAttribute('aria-label','Connect beside');
 const buttons=document.createElement('div');buttons.className='pair';box.append(buttons);
 const info=document.createElement('p');info.setAttribute('role','status');box.append(info);
 const confirm=estateButton(box,'Confirm',()=>{
  const plan=proposal();if(plan.error){preview();return}
  commitEdit(plan);box.close();furnish()
 },'primary');
 estateButton(box,'Cancel',()=>{box.close();furnish()});
 let dir=Estate.directions.find(d=>{const n=Estate.neighbour(roomInView(),d);return !estate.get(n.i,n.j)})||Estate.directions[0];
 for(const d of Estate.directions)estateButton(buttons,d.name,()=>{dir=d;preview()});
 const selected=()=>estate.rooms[list.selectedIndex];
 function proposal(){
  const anchor=modes.value==='move'?estate.rooms[anchors.selectedIndex]:selected();
  return planEdit(selected(),Estate.neighbour(anchor,dir),modes.value)
 }
 function preview(){
  const room=selected(),plan=proposal();
  caption.hidden=anchors.hidden=modes.value!=='move';buttons.hidden=modes.value==='remove';
  for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.textContent===dir.name));
  estateMap(map,plan.rooms||estate.rooms,room,plan.removing?null:plan.target);
  confirm.disabled=!!plan.error;confirm.className=plan.removing?'danger':'primary';
  confirm.textContent=({add:'Add room',move:'Confirm move',remove:'Confirm removal'})[modes.value];
  info.textContent=plan.error||(plan.removing?'Return '+plan.occupants.length+' crew to the hall and store '+plan.items.length+' items. Uses and refills are kept.':
    (plan.mode==='move'?'Move '+plan.occupants.length+' crew and '+plan.items.length+' items to ':'Connect ')+Estate.name(plan.target)+' · '+dir.name+' of '+Estate.name(estate.rooms[plan.mode==='move'?anchors.selectedIndex:list.selectedIndex])+'.')
 }
 list.onchange=modes.onchange=anchors.onchange=preview;preview();box.showModal()
}
function expandEstate(){
 const old=estate;wide=true;estate=Estate.make(old.rooms,true,props);
 for(const p of [...props,...cast]){
  const r=old.at(p)||Estate.hall,before=old.center(r),after=estate.center(r);
  p.x+=after.x-before.x;p.y+=after.y-before.y;
  if(cast.includes(p)){releaseVisit(p);p.origin=null}
 }
 resizeFloor();storeLayout();framePoint(estate.center(Estate.hall),true)
}
function installEstate(){
 $('#locator').onclick=locator;$('#goHall').onclick=()=>framePoint({x:0,y:0},true);$('#fitEstate').onclick=fitEstate;
 $('#rooms').onclick=roomEditor
}
// Keep enough approach space for visitors and do not reserve occupied targets.
function nextDestination(a){
 const s=estate.rooms.length;
 for(let n=0;n<12;n++){
  const r=estate.rooms[(a.place+a.index+Math.floor(n/4))%s],center=estate.center(r);
  const dest={x:center.x+(Math.random()-.5)*335*estate.k,y:center.y+(Math.random()-.5)*230*estate.k};
  if(estate.pass(dest)&&cast.every(other=>other===a||other.away||
     Estate.distance(dest,other.goal||other)>76&&Estate.distance(dest,other)>58))return dest
 }
 return null
}
function estateStep(a,dt){
 const goal=a.goal;
 if(!a.route||a.route.goal!==goal){
  const nodes=estate.route(a,goal);
  if(!nodes){releaseVisit(a);a.goal=null;a.wait=2;return false}
  a.route={nodes,goal};
  if(a.visit)a.visit.deadline=performance.now()+30000+nodes.reduce((d,p,i)=>d+Estate.distance(p,nodes[i-1]||a),0)*30
 }
 const path=a.route.nodes;
 const pace=jobs.has(a.id)?140:(a.energy<25?47:61+(a.skin*11)%16);
 let budget=dt*pace*(.66+.34*Math.min(1,Estate.distance(a,goal)/36));
 if(reduced.matches){Object.assign(a,goal);path.length=0}
 while(path.length){
  const node=path[0],dist=Estate.distance(node,a);
  if(dist>budget){
   const x=a.x+(node.x-a.x)*budget/dist,y=a.y+(node.y-a.y)*budget/dist;
   // Give way briefly where paths converge. A bounded delay lets two crew pass.
   const other=cast.find(b=>!b.away&&b.index<a.index&&b.goal&&Estate.distance(b,{x,y})<45&&Estate.distance(b,a)>Estate.distance(b,{x,y}));
   if(other&&(a.yieldUntil??=time+.48)>time)return false;
   if(!other)a.yieldUntil=null;
   a.x=x;a.y=y;return false
  }
  budget-=dist;Object.assign(a,node);path.shift()
 }
 a.route=null;return true
}
