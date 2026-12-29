'use strict';
function playCare(index,finish){
 const d=document.createElement('dialog');
 d.id='careGame';
 d.style.cssText='width:min(94vw,460px);max-height:92dvh;overflow:auto;padding:14px;background:#102d2e;color:#fff4d8;border:1px solid #97875c;border-radius:18px;text-align:center';
 d.innerHTML='<div class="bar"><h3></h3><button type="button" aria-label="Close activity">Close</button></div><p role="status"></p><section></section><div class="moves"></div>';
 const [title,close,status,scene,buttons]=['h3','button','p','section','.moves'].map(k=>d.querySelector(k));
 title.textContent=games[index];close.onclick=()=>d.close();
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 let done=false;
 function end(result='normal'){
  if(done||!d.open)return;
  done=true;d.close();finish(result);
 }
 function action(label,fn,parent=buttons){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;
 }
 function complete(message,result='normal'){
  status.textContent=message;buttons.replaceChildren();
  action(result==='monster'?'Leave dungeon':'Finish',()=>end(result));
 }
 if(index===0){
  close.textContent="Forfeit";close.setAttribute("aria-label","Forfeit");
  close.onclick=()=>end();
  const board=new window.CareChess(),symbols={w:'♔♕♖♗♘♙',b:'♚♛♜♝♞♟'};
  let selected='',busy=false;
  scene.style.cssText='display:grid;grid-template-columns:repeat(8,1fr);width:100%;aspect-ratio:1';
  const promote=document.createElement('select');
  promote.innerHTML='<option value="q">Queen</option><option value="n">Knight</option><option value="b">Bishop</option><option value="r">Rook</option>';
  buttons.append('Promote to ',promote);
  function draw(){
   scene.replaceChildren();
   const moves=selected?board.moves({square:selected,verbose:true}):[];
   board.board().flat().forEach((piece,i)=>{
    const square='abcdefgh'[i%8]+(8-Math.floor(i/8)),target=moves.some(m=>m.to===square);
    const b=action(piece?symbols[piece.color]['kqrbnp'.indexOf(piece.type)]:target?'•':'',()=>{
     if(busy||board.isGameOver())return;
     if(!target){selected=piece?.color==='w'&&selected!==square?square:'';draw();return}
     board.move({from:selected,to:square,promotion:promote.value});selected='';busy=true;draw();
     if(board.isGameOver())return;
     setTimeout(()=>{
      if(!d.open)return;
      const options=board.moves({verbose:true});
      const score=m=>m.san.includes('#')?100:({q:9,r:5,n:3,b:3,p:1}[m.captured]||0)+(m.san.includes('+')?0.4:0);
      const best=Math.max(...options.map(score));
      board.move(pick(options.filter(m=>score(m)===best)).san);busy=false;draw();
     },400);
    },scene);
    b.setAttribute('aria-label',square+(piece?' '+piece.color+piece.type:''));
    b.style.cssText='display:grid;place-items:center;padding:0;min-width:0;min-height:0;border-radius:0;border:0;font:clamp(18px,7vw,36px)/1 serif;color:#101a22;background:'+(selected===square?'#f6bd48':target?'#8ce3aa':(i+Math.floor(i/8))%2?'#70a199':'#ffecc6');
   });
   if(board.isGameOver())close.hidden=true;
   if(board.isGameOver())return complete(board.isCheckmate()?(board.turn()==='b'?'Checkmate · You win!':'Checkmate · Crew wins!'):'Draw');
   status.textContent=busy?'Crew is thinking…':(board.inCheck()?'Check! ':'')+'You play White. Tap a piece, then a highlighted square.';
  }
  draw();
 }else if(index===1){
  let pos=24,ended=false;
  const seen=new Set([pos]),items=new Map(),pool=Array.from({length:49},(_,i)=>i).filter(i=>i!==pos);
  for(const item of ['chest','bed','monster','chest','bed','monster'])items.set(pool.splice(Math.floor(Math.random()*pool.length),1)[0],item);
  scene.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:2px;background:#14212a';
  function paint(){
   scene.replaceChildren();
   for(let i=0;i<49;i++){
    const tile=document.createElement('span');
    tile.style.cssText='display:grid;place-items:center;aspect-ratio:1;font-size:24px;background:'+(seen.has(i)?'#625338':'#050c13');
    tile.textContent=i===pos?({chest:'💰',bed:'🛏️',monster:'👾'}[items.get(pos)]||'🕯️'):seen.has(i)?'·':'';
    scene.append(tile);
   }
  }
  status.textContent='Explore the darkness. Find treasure or a bed. Avoid monsters!';
  function move(dx,dy){
   const x=pos%7+dx,y=Math.floor(pos/7)+dy;
   if(ended||x<0||x>=7||y<0||y>=7)return;
   pos=y*7+x;seen.add(pos);paint();
   const hit=items.get(pos);
   if(hit){ended=true;buttons.style.display='block';complete({bed:'Bed · Full Energy and +35 Happiness',chest:'Treasure · Full Happiness',monster:'Monster! No boost this time.'}[hit],hit)}
  }
  buttons.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px';
  const keys={};
  for(const [name,dx,dy] of [['Up',0,-1],['Left',-1,0],['Down',0,1],['Right',1,0]]){
   const fn=()=>move(dx,dy);keys['Arrow'+name]=fn;
   action(({Up:'↑ North',Down:'↓ South',Left:'← West',Right:'→ East'})[name],fn).style.gridArea=(dy===-1?1:2)+' / '+(dx+2);
  }
  d.onkeydown=e=>{if(keys[e.key]){e.preventDefault();keys[e.key]()}};paint();
 }else if(index===2){
  const who=pick(['Pip','Sable','Moss','Linn','Ash','Bram']),where=pick(['Willowvale','Moonspire','Ashfang','the salt marshes','the last inn before winter']);
  const [hook,turn,ending]=pick([
   ['a bell rang beneath the floorboards every time someone told a lie.','The innkeeper swore there was nothing beneath the inn. The sound shook the cups off their hooks.','Down in the cellar sat a tiny brass dragon with a spoon and a very good ear.'],
   ['the moon vanished just as the bakers put their loaves in the oven.','A silver crust began to rise in the smallest tin. Nobody dared cut it.','They left the loaf on the sill to cool. By dawn it had climbed halfway up the sky.'],
   ['a letter arrived addressed to the last person awake.','The seal was made of frost. Inside was a single request from winter itself. Could someone please leave a light on?','A candle burned in the window all night. By morning the snow had carefully avoided every doorstep.'],
   ['a map began drawing roads nobody had walked.','One new line led straight through the back of a wardrobe. Beyond it stood a very startled tailor.','The tailor offered to stitch the road shut. Instead they agreed to put in a door and meet on Sundays.']
  ]);
  status.textContent='A tale from '+where;
  scene.style.cssText='text-align:left;font:18px/1.55 Georgia,serif';
  for(const line of ['One evening in '+where+', '+hook,who+' was the first to investigate. '+turn,ending,pick(['That is how '+who+' earned a permanent seat by the fire.','The guild ledger records the whole affair as “routine maintenance”.','To this day, '+who+' insists the strangest part was how quiet it all seemed afterwards.'])]){
   const p=document.createElement('p');p.textContent=line;scene.append(p);
  }
  action('Finish reading',()=>end());
 }else{
  const puzzles=[
   [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[0,1,1]],
   [[0,0,0],[0,0,1],[1,0,0],[1,1,0],[2,1,0],[2,1,1],[2,1,2]],
   [[0,0,0],[0,0,1],[0,0,2],[1,0,0],[0,1,0],[0,2,0],[0,2,1],[1,2,0]]
  ];
  const rotate=(points,axis)=>points.map(([x,y,z])=>axis==='x'?[x,-z,y]:axis==='y'?[z,y,-x]:[-y,x,z]);
  function normal(points){
   const min=[0,1,2].map(i=>Math.min(...points.map(p=>p[i])));
   return points.map(p=>p.map((v,i)=>v-min[i])).sort();
  }
  function picture(points){
   const pts=normal(points),centers=pts.map(([x,y,z])=>[(x-y)*18,(x+y)*10-z*20]);
   const cx=centers.map(p=>p[0]),cy=centers.map(p=>p[1]);
   return '<svg width="49%" viewBox="'+[(Math.max(...cx)+Math.min(...cx))/2-86,(Math.max(...cy)+Math.min(...cy))/2-74,172,160].join(' ')+'">'+pts.map(([x,y,z],i)=>[x+y+z,centers[i]]).sort((a,b)=>a[0]-b[0]).map(([,c])=>'<g transform="translate('+c+')" stroke="#142a34"><path fill="#ffe198" d="M0 -10L18 0 0 10 -18 0Z"/><path fill="#bf773e" d="M-18 0L0 10V30L-18 20Z"/><path fill="#854932" d="M18 0L0 10V30L18 20Z"/></g>').join('')+'</svg>';
  }
  let level=0,shape;
  function start(){
   shape=rotate(puzzles[level],pick(['x','y','z']));
   if(level)shape=rotate(shape,'z');
   draw();
  }
  function draw(){
   scene.innerHTML=picture(puzzles[level])+picture(shape);
   status.textContent='Puzzle '+(level+1)+'/3 · Rotate the right model to match the left.';
   if(JSON.stringify(normal(shape))===JSON.stringify(normal(puzzles[level]))){
    if(++level===puzzles.length)return complete('All three mechanisms fit!');
    start();
   }
  }
  for(const axis of ['x','y','z'])action('↻ '+axis.toUpperCase(),()=>{shape=rotate(shape,axis);draw()});
  start();
 }
}
