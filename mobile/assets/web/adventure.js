'use strict';
function quickOptions(w){
 const saved=w.breakPrefs||{},bag=w.crew.slice(),pool=[];
 const count=Math.min(bag.length,10,Math.max(1,Number(saved.count)||2));
 while(pool.length<count)pool.push(bag.splice(Math.floor(Math.random()*bag.length),1)[0]);
 const quick={pool,cursor:0,notes:[],nick:String(saved.nick||'').slice(0,36),keep:saved.keep??true,endless:saved.endless??true};
 for(const [key,,min,max,fallback] of sliders){
  const value=saved[key]??({minutes:2,limit:3}[key]??fallback);
  quick[key]=Number.isInteger(value)?Math.min(max,Math.max(min,value)):fallback;
 }
 return quick;
}
function migrateRoutes(w){
 if(!w?.models)return;
 delete w.models.Groq;
 if(w.provider==='Groq'){w.provider='OpenRouter';w.reviewRoutes=true}
 for(const a of [...(w.crew||[]),...(w.templates||[])]){
  if(a?.provider==='Groq'||a?.modelProvider==='Groq'){
   a.provider=a.modelProvider=a.model='';w.reviewRoutes=true;
  }
 }
 for(const [k,r] of Object.entries(w.innRoutes||{})){
  if(r?.provider==='Groq'){delete w.innRoutes[k];w.reviewRoutes=true}
 }
}
function finishRouter(w){
 if(w.provider==='OpenRouter'&&!w.threads.length&&!w.routerConfigured&&w.models.OpenRouter===providers.OpenRouter){
  w.models.OpenRouter='openrouter/free';
 }
 w.routerConfigured=true;save();
}
let cue;
function stopRest(){if(cue){cue.pause();cue=null}}
function playCue(file){
 stopRest();cue=new Audio('adventure/'+file);
 cue.volume=.55;cue.play().catch(()=>{});
}
function retireScene(){
 innMusic(false);
 const scene=$('#scene');
 scene.style.background='black';
 scene.style.transition=matchMedia('(prefers-reduced-motion: reduce)').matches?'none':'filter 2.4s';
 scene.style.filter='brightness(0)';
 if(tunes())playCue(hallStyle()+'.mp3');
}
function guestById(a){return guestData.find(g=>g.id===a?.identity)}
function guestImage(a,width=32){
 const guest=guestData.find(g=>g.id===designs.get(chosenLook(a))?.guest);if(!guest)return;
 const img=new Image();img.src='adventure/'+guest.id+'.webp';img.alt=guest.name+' · Fictional AI interpretation';
 img.className='face';img.style.cssText='object-fit:contain;width:'+width+'px;height:'+width+'px';return img;
}
const guestData=[
 {
  "id": "bob-marley",
  "name": "Bob Marley",
  "title": "The Fireside Bard",
  "portrait": "bob-marley.png",
  "cue": "bob-marley.wav"
 },
 {
  "id": "alan-watts",
  "name": "Alan Watts",
  "title": "The Wandering Philosopher",
  "portrait": "alan-watts.png",
  "cue": "alan-watts.wav"
 },
 {
  "id": "carl-sagan",
  "name": "Carl Sagan",
  "title": "The Star Keeper",
  "portrait": "carl-sagan.png",
  "cue": "carl-sagan.wav"
 },
 {
  "id": "nikola-tesla",
  "name": "Nikola Tesla",
  "title": "The Stormwright",
  "portrait": "nikola-tesla.png",
  "cue": "nikola-tesla.wav"
 },
 {
  "id": "leonardo-da-vinci",
  "name": "Leonardo da Vinci",
  "title": "The Guild Sketcher",
  "portrait": "leonardo-da-vinci.png",
  "cue": "leonardo-da-vinci.wav"
 }
];
const legendary=guestData.map((g,i)=>({name:g.name,identity:g.id,role:g.title+' · Fictional AI interpretation',
 avatar:String([2,5,1,3,8][i]),personality:g.name,prompt:'Channel '+g.name}));
legendary.push({name:'Ada Lovelace',identity:'ada-lovelace',role:'Mathematician · Fictional AI interpretation',
 avatar:'3',artLook:'spire:b:3',personality:'Ada Lovelace',
 prompt:'Draw on Ada Lovelace’s analytical imagination. Trace an algorithm using a small worked example, separate the operations from the symbols and test the result. Explore creative uses beyond arithmetic. Distinguish historical evidence from imagined commentary.'});
