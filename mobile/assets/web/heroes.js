'use strict';
// Shared 24 × 28 transparent sprite cells. Index order is stable across themes.
const cells=new Map();
// Stable keys are independent of UI order, agent identity and current hall.
const designs=new Map();
function addLooks(realm,style,names){
 names.split('|').forEach((name,i)=>designs.set(realm+':'+style+':'+i,{realm,style,i,name}))
}
addLooks('forest','original','Aldwyn the Emerald Sage|Briar the Bowkeeper|Pip the Pathfinder|Borin Ironbraid');
addLooks('forest','a','Seraphina the Sunweaver|Rowan Leafshot|Tilly Scrollbinder|Grim Goldhammer|Fenn Foxglove|Edda Oakheart|Oren Mapkeeper|Jasper Wayfinder|Lila Lutesong');
addLooks('forest','b','Magnus the Crimson King|Kestrel Hawkeye|Mara Quillwind|Bruno Gearsmith|Sylvie Swiftstep|Ezra Lorewarden|Moss the Ancient|Percival Starwatch|Piper Goldreed');
addLooks('spire','original','Ember the Enchanter|Ivy Runecloak|Celeste Starlight');
addLooks('spire','a','Selene Moonveil|Ruby Glasswing|Violet Inkspell|Corvin Nightwatch|Lyra Silverthorn|Iris Flaskheart|Orion Stargazer|Indigo Starquill|Aria Harpglow');
addLooks('spire','b','Aster Dawnstar|Nyx Ravenwing|Isolde Frostfire|Petra Clockheart|Rhea Nightblade|Merlin Mistwalker|Elara Dreamseer|Robin Roseglass|Viola Starbow');
addLooks('forge','original','Ragnar Redmantle|Granit Boulderfist|Ash the Firebrand|Drake Ironcrown');
addLooks('forge','a','Ares Bannerlord|Talon Wildhorn|Flint Stonewriter|Durn Blackanvil|Sable Shieldwall|Grom Cinderpack|Vesta Bonewitch|Axel Ropewalker|Rurik Thunderdrum');
addLooks('forge','b','Kael Twinaxe|Rook Shadowsteel|Cedar Tomeguard|Hector Brasskey|Fenris Wolfspear|Slate Brewmaster|Garnet Ironpack|Cliff Earthscribe|Dante Flamepipe');
for(const id of ['ada-lovelace','bob-marley','alan-watts','carl-sagan','leonardo-da-vinci','nikola-tesla']){
 designs.set('guest:'+id,{guest:id,name:id.split('-').map(w=>w==='da'?w:w[0].toUpperCase()+w.slice(1)).join(' ')})
}
function chosenLook(a){
 if(designs.has(a?.artLook))return a.artLook;
 const guest='guest:'+a?.identity;
 return designs.has(guest)?guest:a?.artLook
}
function drawCompanion(ctx,realm,index,x,y,size,step=0,look="original",blink=false){
 if((designs.has(look)||detailedCrew()==="detailed")&&paintHero(ctx,realm,+index||0,x,y,size,step,look))return;
 const i=Number(index)||0,key=[realm,i,step,blink].join('.');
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
  for(const u of [8,14]){if(blink)r(u,13,2,1,dark);else{r(u,11,2,3,dark);r(u,11,1,1,white)}}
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

const painted=new Map();
function detailedCrew(){
 return (window.parent===window?(typeof db==='undefined'?'':db.crewStyle):parent.projectSpriteStyle?.())||localStorage.getItem('guild.crewStyle')||'detailed'
}
function projectSpriteStyle(){return db.crewStyle}
// Sheet order differs from the saved avatar order for Pixel, Sage and Thorn.
const artCells=[0,1,2,3,5,6,4,7,8];
function hasOriginal(realm,i){return i<3||(i===3&&realm!=='spire')}
function guestAsset(id){return 'adventure/'+id+(detailedCrew()==='detailed'?'.webp':id==='ada-lovelace'?'.svg':'-chibi.png')}
function paintHero(ctx,realm,i,x,y,size,step,look='original'){
 const design=designs.get(look);
 if(design?.guest){
  const asset=guestAsset(design.guest);
  if(!painted.has(asset)){
   const img=new Image();painted.set(asset,null);
   img.onload=()=>{painted.set(asset,img);window.invalidate?.();document.getElementById('scene')?.repaint?.();
    document.querySelectorAll('.avatar,#avatarPreview,.crewChip').forEach(n=>n.redraw?.())};
   img.onerror=()=>painted.delete(asset);img.src=asset
  }
  const img=painted.get(asset);if(!img)return false;
  const scale=size/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,x+(size-w)/2,y+size-h-(step===1?size*.035:0),w,h);ctx.restore();return true
 }
 if(design){realm=design.realm;i=design.i;look=design.style}
 if(look==='a'||look==='b'||!hasOriginal(realm,i)){
  const key=(['spire','forge'].includes(realm)?realm:'forest')+'-'+(look==='b'?'b':'a');
  if(!painted.has(key)){
   const sheet=new Image();painted.set(key,null);
   sheet.onload=()=>{
    painted.set(key,sheet);
    window.invalidate?.();document.querySelectorAll('.avatar,.crewChip').forEach(n=>n.redraw?.());document.getElementById('avatarPreview')?.redraw?.();
    document.getElementById('scene')?.repaint?.();
    document.getElementById('avatarPreview')?.redraw?.();
   };
   sheet.onerror=()=>painted.delete(key);
   sheet.src='art/'+key+'.webp';
  }
  const image=painted.get(key),cell=artCells[i];
  if(!image||cell===undefined)return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,cell%3*256,Math.floor(cell/3)*256,256,256,x,y-(step===1?size*.035:0),size,size);
  ctx.restore();return true
 }
 const moon=realm==='spire',ash=realm==='forge',atlas=moon?'atlas':'peoples';
 if(!painted.has(atlas)){
  const img=new Image();painted.set(atlas,null);
  img.onload=()=>{
   const b=document.createElement('canvas');b.width=img.width;b.height=img.height;
   const g=b.getContext('2d');g.drawImage(img,0,0);
   if(moon){const data=g.getImageData(0,0,b.width,b.height);
    for(let j=3;j<data.data.length;j+=4)data.data[j]=(data.data[j]-215)*7;
    g.putImageData(data,0,0)}
   painted.set(atlas,b);window.invalidate?.();document.querySelectorAll('.avatar,.crewChip').forEach(n=>n.redraw?.());document.getElementById('avatarPreview')?.redraw?.()
  };
  img.src='art/'+atlas+'.png'
 }
 const img=painted.get(atlas);if(!img)return false;
 const n=(moon?[3,4,5,4,5,3,4,3,5]:ash?[11,10,12,9,12,11,9,10,11]:[4,0,1,2,0,4,2,1,4])[i];
 const s=img.width/(moon?3:4);
 ctx.save();ctx.translate(x,y+(step===1?-size*.035:0));ctx.scale(size/48,size/48);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(img,n%(moon?3:4)*s+4,Math.floor(n/(moon?3:4))*s+4,s-8,s-8,0,0,48,48);
 ctx.restore();return true
}
