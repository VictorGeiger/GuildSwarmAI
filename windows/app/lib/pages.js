'use strict';
// Runs inside a hidden sandboxed window. Lays plain text out into A4 pages.
module.exports=function(text,selected){
  if(text.length>300000)throw new Error('large');
  const c=document.createElement('canvas').getContext('2d'),F='"Segoe UI",Arial,sans-serif',W=499,pages=[[]];let y=0;
  const add=(t,size,bold)=>{const h=Math.round(size*1.45);if(y+h>724){pages.push([]);y=0}pages.at(-1).push({t,size,bold,y:y+48});y+=h};
  for(const line of text.replace(/\r/g,'').replace(/\t/g,'    ').split('\n')){
    const bold=/^#{1,6} .+/.test(line),size=bold?17:12;c.font=(bold?'bold ':'')+size+'px '+F;
    let cur='';
    for(let word of line.split(/(?<= )/)){
      if(cur&&c.measureText((cur+word).trimEnd()).width>W){add(cur,size,bold);cur=''}
      while(c.measureText(word.trimEnd()).width>W){let n=word.length;while(n>1&&c.measureText(word.slice(0,n)).width>W)n=Math.max(1,Math.floor(n*.9));add(word.slice(0,n),size,bold);word=word.slice(n)}
      cur+=word;
    }
    add(cur,size,bold);
  }
  pages.forEach((p,i)=>p.push({t:'GuildSwarmAI     /     '+(i+1),size:12,y:796}));
  if(selected!==null){
    const k=c.canvas;k.width=1190;k.height=1684;c.scale(2,2);c.fillStyle='#fff';c.fillRect(0,0,595,842);c.fillStyle='#172c36';c.textBaseline='top';
    for(const l of pages[Math.max(0,Math.min(pages.length-1,selected))]){c.font=(l.bold?'bold ':'')+l.size+'px '+F;c.fillText(l.t,48,l.y)}
    return pages.length+':'+k.toDataURL('image/png').split(',')[1];
  }
  for(const p of pages){
    const d=document.createElement('div');d.className='page';
    for(const l of p){const s=document.createElement('span');s.textContent=l.t;s.style.cssText=`left:48pt;top:${l.y}pt;font-size:${l.size}pt;font-weight:${l.bold?700:400}`;d.append(s)}
    document.body.append(d);
  }
  return pages.length;
};
