'use strict';
// Coordinates are shared by every theme. Rooms retain integer addresses when the
// floor expands. Furniture is stored in the original world coordinate system.
const Estate=(()=>{
 const hall={i:0,j:0}, directions=[{i:0,j:-1,name:'North'},{i:1,j:0,name:'East'},{i:0,j:1,name:'South'},{i:-1,j:0,name:'West'}];
 const key=({i,j})=>i+','+j, neighbour=(r,d)=>({i:r.i+d.i,j:r.j+d.j});
 const name=r=>!r.i&&!r.j?'Main hall':[r.j?(r.j>0?'S':'N')+Math.abs(r.j):'',r.i?(r.i>0?'E':'W')+Math.abs(r.i):''].filter(Boolean).join(' · ');
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function connected(rooms){
  if(!Array.isArray(rooms)||!rooms.length||rooms.some(r=>!Number.isSafeInteger(r?.i)||!Number.isSafeInteger(r.j)))return false;
  const remaining=new Set(rooms.map(key)),queue=[hall];
  if(remaining.size!==rooms.length||!remaining.delete(key(hall)))return false;
  for(const room of queue)for(const d of directions){
   const n=neighbour(room,d);if(remaining.delete(key(n)))queue.push(n)
  }
  return !remaining.size
 }
 function make(rooms,wide,props){
  const k=wide?1.42:1,w=700*k,h=710*k;
  const cells=new Map(rooms.map(r=>[key(r),r])),get=(i,j)=>cells.get(i+','+j);
  const center=r=>({x:r.i*w,y:r.j*h}),at=p=>get(Math.round(p.x/w),Math.round(p.y/h));
  const links=r=>directions.filter(d=>get(r.i+d.i,r.j+d.j));
  function floor(p,pad=0){
   const r=at(p);if(!r)return false;
   const x=(p.x-r.i*w)/k,y=(p.y-r.j*h)/k;
   return Math.abs(x)<257-pad&&Math.abs(y-5)+Math.abs(x)*.52<237-pad*1.2&&
    (Math.hypot(x,y+208)>70/k+pad||!!get(r.i,r.j-1))
  }
  function inside(p,pad=0){
   if(floor(p,pad))return true;
   const r=at(p);if(!r)return false;
   const x=(p.x-r.i*w)/k,y=(p.y-r.j*h)/k;
   return !!((Math.abs(y)<=30-pad&&get(r.i+Math.sign(x),r.j))||(Math.abs(x)<=30-pad&&get(r.i,r.j+Math.sign(y))))
  }
  function doorBlocked(p){
   const r=at(p);if(!r)return true;
   const x=p.x-r.i*w,y=p.y-r.j*h;
   return links(r).some(d=>d.i?x*d.i>135*k&&Math.abs(y)<59:y*d.j>103*k&&Math.abs(x)<59)
  }
  const pass=(p,pad=0)=>inside(p,pad)&&props.every(q=>Math.abs(q.x-p.x)>38||Math.abs(q.y-p.y)>38||distance(p,q)>38);
  function lineClear(a,b){
   const steps=Math.ceil(distance(a,b)/4);
   for(let n=1;n<steps;n++)if(!pass({x:a.x+(b.x-a.x)*n/steps,y:a.y+(b.y-a.y)*n/steps},2))return false;
   return true
  }
  // Route once per destination, not once per frame. A sparse A* search covers
  // doorways and avoids furniture, including diagonal cuts through corners.
  function segment(a,b){
   if(!pass(b))return null;
   if(lineClear(a,b))return [b];
   const queue=[],cost=new Map(),grid=20;
   function enqueue(x,y,g,prev){
    const token=x+','+y;
    if(g>=(cost.get(token)??Infinity))return;
    const node={x,y,g,prev,f:g+Math.hypot(b.x-x,b.y-y)};
    if(at(node)!==at(a)||!pass(node)||!lineClear(prev||a,node))return;
    cost.set(token,g);
    let lo=0,hi=queue.length;
    while(lo<hi){const m=(lo+hi)>>1;if(queue[m].f>node.f)lo=m+1;else hi=m}
    queue.splice(lo,0,node)
   }
   const sx=Math.round(a.x/grid)*grid,sy=Math.round(a.y/grid)*grid;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const x=sx+i*grid,y=sy+j*grid;enqueue(x,y,Math.hypot(a.x-x,a.y-y),null)
   }
   while(queue.length){
    const u=queue.pop();
    if(u.g>cost.get(u.x+','+u.y))continue;
    if(distance(u,b)<32&&lineClear(u,b)){
     const path=[b];let p=u;
     while(p){if(!lineClear(p.prev||a,path.at(-1)))path.push({x:p.x,y:p.y});p=p.prev}
     return path.reverse()
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)enqueue(u.x+i*grid,u.y+j*grid,u.g+(i&&j?grid*Math.SQRT2:grid),u)
   }
   return null
  }
  // Plan the room sequence first. Search only the short stretches on either
  // side of each bridge, so a long hallway never triggers a world-sized A*.
  function gate(r,d){
   const p=center(r);return {x:p.x+205*k*d.i,y:p.y+172*k*d.j}
  }
  function openDoors(r){
   const gates=links(r).map(d=>gate(r,d));
   return gates.every(p=>pass(p)&&segment(gates[0],p))
  }
  function route(a,b){
   const start=at(a),end=at(b);
   if(!start||!end)return null;
   if(start===end)return segment(a,b);
   const queue=[start],back=new Map([[start,null]]);
   for(const r of queue){
    if(r===end)break;
    for(const d of links(r)){
     const next=get(r.i+d.i,r.j+d.j);
     if(!back.has(next)){back.set(next,{r,d});queue.push(next)}
    }
   }
   if(!back.has(end))return null;
   const legs=[];
   for(let next=end;next!==start;){
    const {r,d}=back.get(next);
    legs.push([gate(r,d),gate(next,{i:-d.i,j:-d.j})]);next=r
   }
   const result=[];
   for(const [from,to] of legs.reverse()){
    const part=segment(a,from);if(!part||!lineClear(from,to)||!pass(to))return null;
    result.push(...part,to);a=to
   }
   const last=segment(a,b);return last?result.concat(last):null
  }
  return {openDoors,rooms,wide,k,w,h,center,get,at,links,floor,inside,doorBlocked,pass,route}
 }
 return {hall,directions,key,neighbour,name,distance,connected,make}
})();
if(typeof module==='object'&&module.exports)module.exports=Estate;
