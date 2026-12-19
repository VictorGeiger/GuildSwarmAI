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
const $=s=>document.querySelector(s),select=$('select'),scene=$('svg'),viewport=$('main');
const crew={agent:'Nova',scout:'Scout',quill:'Quill',forge:'Forge'},jobs=new Map();
const controls=document.querySelectorAll('nav button');
let zoom=1,dx=0,dy=0,drag;
function move(x,y){
  const bound=(v,n)=>Math.max(-n,Math.min(n,v));
  dx=bound(x,viewport.clientWidth*(zoom-1)/2);dy=bound(y,viewport.clientHeight*(zoom-1)/2);
  scene.style.transform=`translate(${dx}px,${dy}px) scale(${zoom})`;
  controls[0].disabled=zoom===1;controls[2].disabled=zoom===2.5;
}
controls.forEach((b,i)=>b.onclick=()=>{zoom=i===1?1:Math.min(2.5,Math.max(1,zoom+(i-1)*.25));move(dx,dy)});
viewport.onpointerdown=e=>{if(zoom>1){viewport.setPointerCapture(e.pointerId);drag=[e.clientX-dx,e.clientY-dy]}};
viewport.onpointermove=e=>{if(drag)move(e.clientX-drag[0],e.clientY-drag[1])};
viewport.onpointerup=viewport.onpointercancel=()=>drag=null;
styles.forEach(([n,id])=>select.add(new Option(n,id)));
try{const id=localStorage.getItem('guildswarmai.hall');if(styles.some(s=>s[1]===id))select.value=id}catch{}
select.onchange=()=>{try{localStorage.setItem('guildswarmai.hall',select.value)}catch{} draw()};
function sync(){
 for(const [id,name] of Object.entries(crew)){
   const g=$('#'+id);if(!g)continue;
   const busy=jobs.has(id);g.classList.toggle('busy',busy);
   const letters=Array.from(name),short=letters.length>11?letters.slice(0,10).join('')+'…':name;
   const label=g.querySelector('.label');label.textContent=short;
   if(label.getComputedTextLength()>93){label.setAttribute('textLength','93');label.setAttribute('lengthAdjust','spacingAndGlyphs')}
   else label.removeAttribute('textLength');
   g.setAttribute('aria-label',name+(busy?' working':' idle'));
 }
}
window.setCrew=list=>{for(const a of list)if(Object.hasOwn(crew,a.id)&&a.name)crew[a.id]=String(a.name);sync()};
window.signal=(event,{agentId:id,runId})=>{
 if(!Object.hasOwn(crew,id))return;
 if(event==='agent.run.start')jobs.set(id,runId);
 else if(event==='agent.run.end'&&jobs.get(id)===runId)jobs.delete(id);
 sync();
};
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const use=(symbol,x,y,k=1,r=0)=>`<use href="#${symbol}" transform="translate(${x} ${y}) rotate(${r}) scale(${k})"/>`;
function draw(){
 const width=viewport.clientWidth,height=viewport.clientHeight;if(!width||!height)return;
 const wide=width/height>1.24;
 const w=wide?920:480,h=w*height/width;
 const [,kind,...colours]=styles[select.selectedIndex];
 const [sky,dawn,hill,ink,gold,oak,glow]=colours.map(c=>'#'+c);
 const scale=Math.min(1.04,wide?h/335:h/628);
 const horizon=h-(wide?225:452)*scale;
 const point=(i,k)=>Math.abs(Math.sin(i*472+k*17));
 const defs=`<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${dawn}"/></linearGradient>
 <linearGradient id="floor" x2="0" y2="1"><stop stop-color="${ink}"/><stop offset="1" stop-color="#0b101b"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="${glow}" stop-opacity=".8"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
 <path id="spark" fill="${gold}" d="M0-7Q0 0 5 0Q0 0 0 7Q0 0-5 0Q0 0 0-7"/>
 <path id="pine" d="M0-100l-20 42 10-3-19 35 11-4-21 30h78L18-30l11 4-19-35 10 3Z"/>
 <g id="lantern"><circle r="52" fill="url(#halo)"/><path d="M0-23L13-10 10 12 0 21-10 12-13-10Z" fill="${ink}" stroke="${gold}" stroke-width="2"/>
 <path class="light" d="M-9-8H9L6 9H-6Z" fill="${glow}"/><path d="M0-8V9M0 21V31" stroke="${gold}"/>${use('spark',0,32,.75)}</g>
 <g id="crest"><circle r="99" fill="url(#halo)"/><circle r="49" stroke="${gold}" fill="none"/><path d="M0-44L38-22V22L0 44-38 22V-22Z" fill="${ink}" stroke="${gold}" stroke-width="2"/>
 ${repeat(2,i=>`<g transform="scale(${i?-1:1} 1)" fill="${gold}"><path d="M5-4C20-27 37-13 22-3Q15 2 5-4M10 1Q31-3 22 11Q16 14 10 1"/><path d="M1-12Q2-18 9-21" fill="none" stroke="${gold}" stroke-width="2"/></g>`)}
 <circle cy="-9" r="6" fill="${gold}"/><path d="M-6 0H6L9 6H-9ZM-8 10H8L0 21Z" fill="${gold}"/>${use('spark',0,-30,.7)}${use('spark',0,31,.6)}</g>
 </defs>`;
 const panorama=repeat(18,i=>{
  const x=(i-.5)*w/16,k=.48+point(i,2)*.9;
  const y=horizon+4;
  switch(kind){
   case 'spire':return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-13 0V-52L0-104 13-52V0" /><path d="M0-42V-22" stroke="${dawn}" stroke-width="4"/></g>`;
   case 'gear':return `<g transform="translate(${x} ${y-22}) scale(${k})"><circle r="31" stroke="${hill}" stroke-width="14" stroke-dasharray="13 5" fill="none"/><circle r="23" fill="none" stroke="${hill}" stroke-width="8"/></g>`;
   case 'sea':return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0Q-26-16 0-55M-7-16Q25-21 20-46" stroke="${hill}" stroke-width="8" fill="none"/><circle cx="17" cy="-68" r="5" stroke="${gold}" fill="none"/></g>`;
   case 'flower':return `<circle cx="${x}" cy="${y}" r="${50*k}"/><circle cx="${x}" cy="${y-49*k}" r="${21*k}" fill="${glow}"/>`;
   case 'forge':return `<path d="M${x} ${y}l-12 -46 21 -${37*k} 14 48 -9 38Z" stroke="${glow}" stroke-width="2"/>`;
   case 'cosmos':return use('spark',x,y-45*k,k*1.2);
   default:return use('pine',x,y,k);
  }
 });
 const sideArt=repeat(2,i=>`<g transform="translate(${i*w} 0) scale(${i?-1:1} 1)">
 <path d="M-3-2H${w/2}Q22 31 22 ${Math.min(horizon,190)}V${h}H-3Z" fill="${ink}" stroke="${gold}" stroke-width="3"/>
 <path d="M8 0V${h}M17 0V${h}M20 3Q20 69 119 4" stroke="${gold}" opacity=".6" fill="none"/>
 <path d="M0 0H${w/2}Q25 38 25 ${Math.min(horizon,190)}" stroke="${ink}" stroke-width="9" fill="none"/>
 ${repeat(19,j=>`<ellipse cx="${12+point(j,9)*6}" cy="${(j+.25)*h/19}" rx="5" ry="14" fill="${j%3?hill:glow}" transform="rotate(${j%2?36:-34} 15 ${(j+.25)*h/19})"/>`)}
 <path d="M57 0V${horizon*.5}" stroke="${gold}" stroke-width="2"/>${use('lantern',57,horizon*.5,Math.min(1,horizon/100))}</g>`);

const moon=kind==='spire',ash=kind==='forge',fantasy=moon||ash||kind==='forest';
 const cell=(index,x,y,size,tall=size)=>{
  const n=index+(ash?8:0),count=moon?3:4;
  return `<svg x="${x-size/2}" y="${y}" width="${size}" height="${tall}" viewBox="${n%count*100+1} ${Math.floor(n/count)*100+1} 98 98" overflow="hidden" preserveAspectRatio="none"><image width="${100*count}" height="${100*count}" href="art/${moon?'atlas':'peoples'}.png" ${moon?'filter="url(#clean)"':''}/></svg>`;
 };
 const scenic=moon?`<image href="art/night.png" width="${w}" height="${horizon+24}" preserveAspectRatio="xMidYMid slice"/>`:
 `<svg width="${w}" height="${horizon+24}" viewBox="0 ${ash?728:0} 1086 719" preserveAspectRatio="xMidYMid slice" overflow="hidden"><image width="1086" height="1448" href="art/realms.png"/></svg>`;
 function character(i){
  const robe=['#81539e','#218972','#bc6541','#496aaa'][i];
  const hat=[
    'M-62-75Q-50-81-42-84L-20-131Q8-151 36-123L18-117 40-87Q66-81 63-75Q0-57-62-75',
    'M-51-55Q-51-101-32-120L-38-139Q55-135 48-50Q4-54 0-83Q-17-58-51-55',
    'M-46-62L-55-94Q-21-99-8-114L48-92 47-55Q14-54 13-81Q-27-76-46-62',
    'M-51-46L-46-97Q-2-141 48-96L52-49 35-48 26-72-26-72-36-48Z'
  ][i];
  return `<g stroke="#161727" stroke-width="2" stroke-linejoin="round">
   <path d="M-51 33Q-51-30 0-35Q51-32 51 33Z" fill="${robe}"/>
   <path d="M-34-12L0 10 34-12M0 10V30" fill="none" stroke="${gold}"/>
   <rect x="-45" y="-96" width="90" height="86" rx="40" fill="#161727"/>
   <g class="blink" fill="${glow}" stroke="none" style="animation-delay:-${i*1.4}s"><ellipse cx="-16" cy="-44" rx="5" ry="8"/><ellipse cx="16" cy="-44" rx="5" ry="8"/></g>
   <path d="${hat}" fill="${robe}"/>
   <path d="M-31-89Q0-82 31-89" stroke="${gold}" fill="none"/>
   <g stroke="none">${use('spark',0,-88,1.55)}</g>
   ${i===2?'<path fill="#fbdf9a" d="M29-82Q27-135 77-134Q75-100 29-82"/>':''}
   ${i===3?'<path fill="#fab265" d="M-40-78Q-76-77-65-123Q-58-99-40-99ZM40-78Q76-77 65-123Q58-99 40-99Z"/>':''}
   <rect x="-83" y="25" width="166" height="32" rx="4" fill="${oak}"/>
   <path d="M-82 13H82L93 34H-93Z" fill="${gold}"/>
   <path d="M-47 6Q-27-4 0 9Q27-4 47 6L51 35Q23 28 0 37Q-23 28-51 35ZM0 9V37" fill="#fff1ce"/>
   <path class="pen" fill="${glow}" d="M21 24Q38-26 64-22Q68 1 21 24Z"/>
   </g>`;
 }
 const desks=Object.keys(crew).map((id,i)=>{
  const x=(wide?(.125+i*.25):(.26+i%2*.48))*w;
  const y=h-(wide?70:70+219*(1-Math.floor(i/2)))*scale;
  const sprite=moon?[3,4,5,3][i]:ash?[3,2,4,1][i]:[4,0,1,2][i];
  return `<g id="${id}" transform="translate(${x} ${y}) scale(${scale})">
   <ellipse cy="41" rx="95" ry="24" fill="#000" opacity=".5"/>
   <path d="M-91 14V-58A91 91 0 0 1 91-58V14" fill="${hill}" fill-opacity=".22" stroke="${gold}" stroke-opacity=".38" stroke-width="2"/>
   <g class="work"><circle r="126" cy="-50" fill="url(#halo)"/>${use('spark',64,-105,2.5)}${use('spark',-65,-65,1.7)}</g>
   ${fantasy?cell(moon?[2,6,7,8][i]:7,(i%2?-1:1)*68,-63,65):''}
   <g class="idle" style="animation-delay:-${i*.7}s"><g transform="${moon&&i===3?'scale(-1 1)':''}">${fantasy?cell(sprite,0,-135,157):character(i)}</g></g>
   ${fantasy?cell(moon?0:6,0,-30,165,83):''}
   <rect class="tablet" x="-63" y="26" width="126" height="32" rx="12" fill="#0b1a22" stroke="${gold}" stroke-width="1.5"/>
   <text class="label" x="0" y="48" text-anchor="middle" font-size="18" font-weight="600" fill="${gold}"></text>
  </g>`;
 }).join('');
 scene.setAttribute('viewBox',`0 0 ${w} ${h}`);
 scene.innerHTML=defs+`<defs><filter id="clean" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="7" intercept="-5.90196"/></feComponentTransfer></filter></defs>
  <rect width="${w}" height="${horizon+24}" fill="url(#sky)"/>
  ${fantasy?scenic:`<g fill="${hill}">${panorama}</g>`}
  <rect y="${horizon}" width="${w}" height="${h-horizon}" fill="url(#floor)"/>
  <path d="M0 ${horizon}h${w}m-${w} 8h${w}" stroke="${gold}" stroke-width="3"/>
  ${repeat(15,i=>`<path d="M${w/2+(i-7)*45} ${horizon}L${w/2+(i-7)*110} ${h}" stroke="${gold}" opacity=".13"/>`)}
  ${repeat(9,i=>`<path d="M0 ${h-i*56}H${w}" stroke="${gold}" opacity="${h-i*56>horizon?.12:0}"/>`)}
  ${sideArt}
  ${repeat(31,i=>`<g opacity=".9" transform="translate(${point(i,1)*w} ${point(i,5)*horizon})"><g class="star" style="animation-delay:-${i*.55}s">${use('spark',0,0,.2+point(i,8)*.65)}</g></g>`)}
  ${use('crest',w/2,horizon*.45,Math.min(horizon/148,1.28))}
  ${desks}`;
 sync();move(dx,dy);$('aside').hidden=true;
}
new ResizeObserver(draw).observe(viewport);draw();

