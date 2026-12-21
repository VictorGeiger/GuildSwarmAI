'use strict';
// Shared 24 × 28 transparent sprite cells. Index order is stable across themes.
const cells=new Map();
function drawCompanion(ctx,realm,index,x,y,size,step=0){
 if(detailedCrew()==="detailed"&&paintHero(ctx,realm,+index||0,x,y,size,step))return;
 const i=Number(index)||0,key=[realm,i,step].join('.');
 if(!cells.has(key)){
  const el=document.createElement('canvas');el.width=24;el.height=28;
  const pen=el.getContext('2d'),r=(x,y,w,h,color)=>{pen.fillStyle=color;pen.fillRect(x,y,w,h)};
  const moon=realm==='spire',ash=realm==='forge',dark='#1d1426',rim=moon?'#bbceff':ash?'#f38e4b':'#ffd87d';
  const coat=(moon?['#7776df','#42a9c8','#d66ca6','#705499','#db9875','#7fbaaf','#a7437e','#64739e','#bb81f1']:
    ash?['#c94a32','#72916a','#cf9748','#826763','#c68643','#6e9398','#7d3c4f','#b7a078','#b15178']:
    ['#378d8b','#68a54a','#be586a','#54709d','#e49a39','#69a5b0','#864d86','#ac7448','#cc679b'])[i];
  const hair=['#774135','#442635','#ffc374','#c45c32','#524369','#e0e1dc','#423144','#986337','#c05480'][i];
  const skin=ash?['#889e55','#93bc74','#c49561'][i%3]:['#ffc69b','#c88863','#f4ad81','#ac6a50'][i%4];
  const shadow=moon?'#41345f':ash?'#572f32':'#49334a',white='#fff1cd';
  // Cape, boots, split tunic, brass toggles and gloves.
  r(5,15,14,10,dark);r(4,20,16,5,dark);r(5,20,14,4,shadow);
  for(const k of [0,1]){
   const foot=6+k*7;r(foot,23,5,5-(step===k+1?2:0),dark);r(foot+1,24,3,1,rim);
  }
  r(7,16,10,8,coat);r(7,21,10,2,shadow);r(11,17,1,6,rim);r(10,21,3,2,rim);
  for(const u of [4,17]){r(u,16,4,6,dark);r(u+1,17,2,3,coat);r(u+1,20,2,1,skin)}
  // Head, ears, hair and face.
  r(5,6,14,10,dark);r(6,5,12,12,dark);r(4,9,16,5,dark);r(6,7,12,8,hair);
  r(7,9,10,6,skin);r(8,15,8,1,skin);r(7,9,3,1,hair);
  for(const u of [8,14]){r(u,11,2,3,dark);r(u,11,1,1,white)}
  r(11,14,2,1,shadow);
  if(ash){for(const u of [8,15])r(u,14,1,2,white)}
  else if(!moon){r(3,10,3,1,skin);r(4,11,2,1,skin);r(18,10,3,1,skin);r(18,11,2,1,skin)}
  if(i===0){ // Circlet and epaulettes
   r(6,4,12,5,hair);r(5,6,14,2,rim);for(const u of [5,11,17])r(u,3,2,4,rim);
   r(11,6,2,2,coat);r(3,16,5,2,rim);r(16,16,5,2,rim);
  }else if(i===1||i===6){
   for(let j=0;j<6;j++){r(9-j,3+j,6+2*j,2,dark);r(10-j,4+j,4+2*j,1,coat)}
   r(5,8,2,9,coat);r(17,8,2,9,coat);r(7,14,10,3,shadow);
   if(i===1){r(4,4,7,1,rim);r(4,2,3,2,coat);r(17,18,4,1,coat);r(20,19,3,1,coat)}
   else {for(const u of [4,18]){r(u,2,2,6,dark);r(u,3,1,3,rim)}r(10,15,4,1,rim)}
  }else if(i===2||i===5||i===8){
   const h=i===5?7:4;
   for(let j=0;j<h;j++)r(10-j,8-h+j,6+j*2,2,coat);
   r(2,7,20,3,dark);r(3,7,18,2,coat);r(7,6,11,1,rim);
   if(i===5){r(8,15,8,3,hair);r(9,18,6,2,hair);r(11,20,3,1,white);r(3,11,1,16,rim);r(2,10,3,4,'#71f5e9')}
   else {for(let j=0;j<6;j++)r(15+j,6-j,2,2,white);r(17,2,4,2,rim);
    if(i===8){r(16,11,3,9,hair);r(7,20,7,4,rim);r(9,21,3,2,dark);for(let j=0;j<8;j++)r(13+j,20-j,2,2,'#bb7943')}
    else {r(4,18,5,6,rim);r(5,19,4,4,white);r(6,20,2,1,hair)}}
  }else{
   r(6,4,12,5,coat);r(5,7,14,2,rim);r(8,4,7,1,white);
   if(i===3){r(7,14,10,4,hair);r(9,18,6,2,hair);r(11,3,2,7,rim);r(20,14,2,12,hair);r(17,13,7,4,dark);r(18,13,5,2,'#9db2c9')}
   if(i===4){r(4,2,2,7,dark);r(3,1,3,2,rim);for(const u of [6,12]){r(u,9,6,6,dark);r(u+1,10,4,4,'#47b5ca');r(u+1,10,2,2,white)}}
   if(i===7){r(2,8,20,2,shadow);r(17,17,5,9,dark);r(18,18,3,7,'#cf9766');r(6,19,10,3,white);r(9,19,1,3,hair)}
  }
  if(moon){for(const u of [2,21]){r(u,5,1,3,'#95ebff');r(u-1,6,3,1,'#95ebff')}r(11,17,2,2,'#a3ffff')}
  if(ash){for(let j=0;j<4;j++){r(2+j,3+j,2,3,rim);r(20-j,3+j,2,3,rim)}r(7,22,10,1,'#ac4f35')}
  cells.set(key,el);
 }
 ctx.imageSmoothingEnabled=false;ctx.drawImage(cells.get(key),Math.round(x+size/14),Math.round(y),Math.round(size*6/7),Math.round(size))
}
const pitches=[392,528,466,165,635,262,207,294,440];
function chirp(ac,i,drop=false){
 if(!ac||ac.state!=='running')return;
 const phrase=[[0,4,7,12],[7,12,5,9],[0,7,4,9],[0,-4,3,-5],[0,12,0,7],[7,5,2,0],[4,0,6,-1],[0,5,0,3],[12,7,9,14]][i]||[0,4,7,12];
 const t=ac.currentTime;
 for(let j=0;j<(drop?2:4);j++){
  const start=t+j*(drop?.039:.055),o=ac.createOscillator(),g=ac.createGain();
  o.type=i%3===0?'triangle':i%3===1?'square':'sawtooth';
  const freq=(pitches[i]||330)*2**(phrase[j]/12)*(drop?.72:1);
  o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(freq*(drop?.48:1.09),start+.065);
  g.gain.setValueAtTime(.001,start);g.gain.linearRampToValueAtTime(o.type==='triangle'?.09:.033,start+.005);g.gain.exponentialRampToValueAtTime(.0001,start+.078);
  o.connect(g);g.connect(ac.destination);o.start(start);o.stop(start+.08);
 }
}

// The original painted atlas stays in the APK. New specialists use layered
// armour, tools and silhouettes on the same transparent sprite grid.
const painted=new Map();
function detailedCrew(){
 return (window.parent===window?(typeof db==='undefined'?'':db.crewStyle):parent.projectSpriteStyle?.())||localStorage.getItem('guild.crewStyle')||'chibi'
}
function projectSpriteStyle(){return db.crewStyle}
function paintHero(ctx,realm,i,x,y,size,step){
 const moon=realm==='spire',ash=realm==='forge',atlas=moon?'atlas':'peoples';
 if(!painted.has(atlas)){
  const img=new Image();painted.set(atlas,null);
  img.onload=()=>{
   const b=document.createElement('canvas');b.width=img.width;b.height=img.height;
   const g=b.getContext('2d');g.drawImage(img,0,0);
   if(moon){const data=g.getImageData(0,0,b.width,b.height);
    for(let j=3;j<data.data.length;j+=4)data.data[j]=(data.data[j]-215)*7;
    g.putImageData(data,0,0)}
   painted.set(atlas,b);window.invalidate?.()
  };
  img.src='art/'+atlas+'.png'
 }
 const img=painted.get(atlas);if(!img)return false;
 const n=(moon?[3,4,5,4,5,3,4,3,5]:ash?[11,10,12,9,12,11,9,10,11]:[4,0,1,2,0,4,2,1,4])[i];
 const s=img.width/(moon?3:4);
 ctx.save();ctx.translate(x,y+(step===1?-size*.035:0));ctx.scale(size/48,size/48);ctx.imageSmoothingEnabled=false;
 if(i>3||moon&&i===3)ctx.filter='hue-rotate('+[0,0,0,165,47,195,295,24,325][i]+'deg)';
 ctx.drawImage(img,n%(moon?3:4)*s+4,Math.floor(n/(moon?3:4))*s+4,s-8,s-8,0,0,48,48);
 ctx.filter='none';
 const edge='#21142b',gold=moon?'#baeaff':ash?'#ffac57':'#ffdf85',accent=['','','','#cb673d','#53e6c2','#94cdff','#da497d','#e2a85e','#ed90fb'][i];
 const box=(a,b,w,h,col)=>{ctx.fillStyle=edge;ctx.fillRect(a-1,b-1,w+2,h+2);ctx.fillStyle=col;ctx.fillRect(a,b,w,h)};
 if(moon&&i===3){box(35,17,3,24,accent);box(29,15,14,6,'#8896b9');box(32,14,4,8,gold);box(10,11,24,4,'#71819f');box(19,9,5,7,gold)}
 if(i===4){box(5,23,12,15,'#745431');box(6,25,10,10,gold);box(8,28,6,2,accent);box(11,26,2,5,accent);box(8,23,6,2,'#eee')}
 if(i===5){box(36,10,2,33,gold);box(33,6,8,8,accent);box(35,4,4,12,'#cdfaff');box(36,6,2,4,'white')}
 if(i===6){for(const a of [9,32]){box(a,7,5,9,accent);box(a+(a<20?-2:2),3,4,7,gold)}box(6,25,3,13,'#bbb');box(3,35,9,2,gold)}
 if(i===7){box(5,24,13,15,'#965832');box(6,26,11,11,'#ecd78d');box(8,28,4,4,'#62977a');box(13,33,3,3,'#a34334');box(4,22,15,3,accent)}
 if(i===8){box(32,28,8,10,accent);box(35,15,2,16,gold);box(34,13,5,4,accent);box(34,31,4,4,edge);box(12,7,7,4,accent);box(15,4,2,9,gold)}
 ctx.restore();return true
}
