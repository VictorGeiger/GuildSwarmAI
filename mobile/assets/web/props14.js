'use strict';
// Theme art shares a fixed tile grid and the same ground anchor as legacy props.
const furnishingThemes={
 forest:['Firefly lamp','Bloom altar','Woodland bed','Willowwood hearth','Orchard basket'],
 spire:['Star lamp','Crystal altar','Starlit bed','Moonstone hearth','Lunar fruit bowl'],
 forge:['Brazier','Ember altar','Ironclad bed','Forge hearth','Ember fruit bowl'],
 snow:['Frost lantern','Ice altar','Fur-lined bed','Stone hearth','Winter berry bowl'],
 sea:['Pearl lantern','Reef altar','Pearl bed','Glow coral hearth','Reef fruit bowl'],
 flower:['Blossom lantern','Shrine','Brocade bed','Lantern hearth','Blossom fruit bowl'],
 gear:['Gas lamp','Clockwork altar','Brass-framed bed','Brass furnace','Clockwork fruit bowl'],
 cosmos:['Photon lamp','Energy altar','Sleep pod','Plasma hearth','Hydroponic fruit bowl']
};
const furnishingKinds=['lamp','altar','bed','hearth','basket'];
function furnishingName(type){return furnishingThemes[kind]?.[furnishingKinds.indexOf(type)]||type}
const furnishingSheets={};
function furnishingArt(p){
 const index=styles.findIndex(s=>s[1]===kind),pair=index>>1;
 if(index<0)return false;
 const slot={tree:0,desk:1,basket:p.uses===0?5:2,bed:p.uses===0?6:3,hearth:p.uses===0?7:4}[p.type];
 if(slot===undefined)return false;
 if(['tree','desk'].includes(p.type)&&index<3)return false; // Keep approved original artwork.
 let img=furnishingSheets[pair];
 if(!img){img=new Image();furnishingSheets[pair]=img;img.onload=invalidate;img.src='art/furnish-'+pair+'.webp'}
 if(!img.naturalWidth)return false;
 const cell=(index%2)*8+slot,tile=img.width/4;
 const size=p.size*(p.type==='tree'?1:p.type==='desk'?1.12:p.type==='basket'?1.02:1.42);
 c.drawImage(img,cell%4*tile,Math.floor(cell/4)*tile,tile,tile,-size/2,4-size,size,size);
 return true;
}
function depletionLabel(p){
 if(cinema||!isStation(p)||p.uses!==0)return;
 const tag={bed:'Unmade',hearth:'Cold',basket:'Empty'}[p.type],top=-p.size*1.36;
 c.fillStyle='#281d2b';c.strokeStyle='#ffb382';c.lineWidth=1.5;
 c.beginPath();c.roundRect(-33,top-18,66,19,7);c.fill();c.stroke();
 c.fillStyle='#ffce99';c.textAlign='center';c.font='bold 12px system-ui';c.fillText(tag,0,top-5)
}
