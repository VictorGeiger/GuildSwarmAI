'use strict';
// Port of Workshop.java (exports) and ProjectFolder.java (folder search).
const fs=require('fs'),fsp=fs.promises,path=require('path'),zlib=require('zlib');
function zip(entries){
  const local=[],central=[];let at=0;
  for(const [name,text] of entries){
    const n=Buffer.from(name),raw=Buffer.from(text),data=zlib.deflateRawSync(raw),h=Buffer.alloc(26);
    h.writeUInt16LE(20,0);h.writeUInt16LE(0x800,2);h.writeUInt16LE(8,4);h.writeUInt16LE(0,6);h.writeUInt16LE(0x21,8);
    h.writeUInt32LE(zlib.crc32(raw),10);h.writeUInt32LE(data.length,14);h.writeUInt32LE(raw.length,18);h.writeUInt16LE(n.length,22);
    local.push(Buffer.from('PK\x03\x04'),h,n,data);
    const t=Buffer.alloc(14);t.writeUInt32LE(at,10);
    central.push(Buffer.from('PK\x01\x02\x14\x00','latin1'),h,t,n);
    at+=30+n.length+data.length;
  }
  const c=Buffer.concat(central),e=Buffer.alloc(22);e.write('PK\x05\x06','latin1');
  e.writeUInt16LE(entries.length,8);e.writeUInt16LE(entries.length,10);e.writeUInt32LE(c.length,12);e.writeUInt32LE(at,16);
  return Buffer.concat([...local,c,e]);
}
function unzip(b,want,limit=16777216){
  let e=b.length-22;while(e>=0&&b.readUInt32LE(e)!==0x06054b50)e--;
  if(e<0)throw new Error('zip');
  const out={};let n=b.readUInt16LE(e+10),p=b.readUInt32LE(e+16);if(n>1000)throw new Error('zip');
  while(n--){
    const method=b.readUInt16LE(p+10),size=b.readUInt32LE(p+20),nl=b.readUInt16LE(p+28),xl=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.toString('utf8',p+46,p+46+nl);
    if(want.test(name)){
      const s=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28),d=b.subarray(s,s+size);
      const r=method===0?d:zlib.inflateRawSync(d,{maxOutputLength:Math.max(1,limit)});limit-=r.length;if(limit<0)throw new Error('zip');
      out[name]=r.toString('utf8');
    }
    p+=46+nl+xl+cl;
  }
  return out;
}
const xml=t=>t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function word(text){
  const rel="<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  let s=`<w:document xmlns:w='${NS}'><w:body>`,table=false;
  for(const line of text.split(/\r?\n/)){
    if(line.length>1&&line.startsWith('|')&&line.endsWith('|')){
      if(/^[|: -]+$/.test(line))continue;
      const cells=line.slice(1,-1).split('|');
      if(!table)s+="<w:tbl><w:tblPr><w:tblW w:w='5000' w:type='pct'/></w:tblPr><w:tblGrid>"+cells.map(()=>`<w:gridCol w:w='${Math.floor(9000/cells.length)}'/>`).join('')+'</w:tblGrid>';
      table=true;s+='<w:tr>'+cells.map(c=>`<w:tc><w:p><w:r><w:t>${xml(c.trim())}</w:t></w:r></w:p></w:tc>`).join('')+'</w:tr>';continue;
    }
    if(table){s+='</w:tbl>';table=false}
    const h=/^#{1,6} /.test(line),b=/^[-*] /.test(line);
    // numPr must precede outlineLvl in the schema; a line is only ever one of them.
    s+='<w:p><w:pPr>'+(h?`<w:outlineLvl w:val='${line.indexOf(' ')-1}'/>`:'')+(b?"<w:numPr><w:ilvl w:val='0'/><w:numId w:val='1'/></w:numPr>":'')+'</w:pPr><w:r>'+(h?"<w:rPr><w:b/><w:color w:val='174F50'/><w:sz w:val='32'/></w:rPr>":'')+`<w:t xml:space='preserve'>${xml(line.replace(/^(#{1,6}|[-*]) /,''))}</w:t></w:r></w:p>`;
  }
  if(table)s+='</w:tbl><w:p/>';
  return zip([
    ['[Content_Types].xml',"<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/><Override PartName='/word/numbering.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml'/></Types>"],
    ['_rels/.rels',rel+"officeDocument' Target='word/document.xml'/></Relationships>"],
    ['word/_rels/document.xml.rels',rel+"numbering' Target='numbering.xml'/></Relationships>"],
    ['word/numbering.xml',`<w:numbering xmlns:w='${NS}'><w:abstractNum w:abstractNumId='0'><w:lvl w:ilvl='0'><w:start w:val='1'/><w:numFmt w:val='bullet'/><w:lvlText w:val='•'/><w:pPr><w:ind w:left='540' w:hanging='270'/></w:pPr></w:lvl></w:abstractNum><w:num w:numId='1'><w:abstractNumId w:val='0'/></w:num></w:numbering>`],
    ['word/document.xml',s+'</w:body></w:document>']]);
}
async function render(q,pdf){
  const text=String(q.text||'');
  if(q.raw)return Buffer.from(text);
  if(q.png)return Buffer.from(q.png,'base64');
  if(q.parts){
    if(q.parts.length<1||q.parts.length>512)throw new Error('parts');
    const seen=new Set();
    return zip(q.parts.map(({path:p,text})=>{
      if(p.length>170||seen.has(p.toLowerCase()))throw new Error('path');seen.add(p.toLowerCase());
      for(const x of p.split('/'))if(!/^[\w.@+-][\w.@+ -]{0,90}$/.test(x)||/[. ]$/.test(x))throw new Error('path');
      return [p,text];
    }));
  }
  return /\.pdf$/i.test(q.name)?pdf(text):word(text);
}
// ---- folder search
const cache=new Map();let cached=0,owner='';
function clearIndex(){cache.clear();cached=0}
const decode=s=>s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi,(m,h,d,n)=>h||d?String.fromCodePoint(Math.min(0x10ffff,parseInt(h||d,h?16:10))):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',pound:'£',euro:'€',copy:'©',reg:'®',hellip:'…',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',bull:'•',middot:'·',times:'×',deg:'°'}[n]??m));
const texts=(s,tag)=>[...s.matchAll(new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`,'g'))].map(m=>decode(m[1]));
const attr=(s,n)=>decode(s.match(new RegExp(`(?:^|\\s)${n}=["']([^"']*)`))?.[1]||'');
function office(buf,sheet){
  const parts=unzip(buf,/^(word\/document\.xml|xl\/(sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/sheet\d+\.xml))$/);
  if(!sheet)return (parts['word/document.xml']||'').split(/<\/w:p>/).map(p=>texts(p,'t').join('')).join('\n');
  const shared=[...(parts['xl/sharedStrings.xml']||'').matchAll(/<si[ >][\s\S]*?<\/si>/g)].map(m=>texts(m[0],'t').join(''));
  const rel={},label={};
  for(const m of (parts['xl/_rels/workbook.xml.rels']||'').matchAll(/<Relationship\s[^>]*>/g)){const t=attr(m[0],'Target');rel[t.startsWith('/')?t.slice(1):'xl/'+t]=attr(m[0],'Id')}
  for(const m of (parts['xl/workbook.xml']||'').matchAll(/<sheet\s[^>]*>/g))label[attr(m[0],'r:id')]=attr(m[0],'name');
  let out='';
  for(const [f,s] of Object.entries(parts))if(f.includes('/worksheets/')){
    out+=`\n# ${label[rel[f]]||f}\n`;
    for(const row of s.split('</row>')){
      for(const c of row.matchAll(/<c\s([^>]*?)>([\s\S]*?)<\/c>/g)){
        if(c[1].endsWith('/'))continue;
        const v=(texts(c[2],'v')[0]??texts(c[2],'t').join(''));
        out+=attr(c[1],'r')+'='+(attr(c[1],'t')==='s'?shared[+v]??'':v)+'\t';
      }
      out+='\n';if(out.length>1e6)throw new Error('large');
    }
  }
  return out;
}
async function pdfText(buf){
  const lib=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=lib.getDocument({data:new Uint8Array(buf),isEvalSupported:false,useSystemFonts:true,verbosity:0});let t='';
  try{const doc=await task.promise;for(let i=1;i<=doc.numPages;i++){
    if(i>150||t.length>500000){t+='… PDF truncated';break}
    t+=(await (await doc.getPage(i)).getTextContent()).items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('')+'\n';
  }}finally{await task.destroy()}
  return t;
}
function table(s,sep){
  let out='',q=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){out+=c;i++}else q=!q}else if(!q&&c===sep)out+=' | ';else if(c!=='\r')out+=c}
  return out;
}
async function extract(file,name){
  if(name.endsWith('.pdf'))return pdfText(await fsp.readFile(file));
  if(/\.(xlsx|docx)$/.test(name))return office(await fsp.readFile(file),name.endsWith('.xlsx'));
  if(!/\.(txt|md|csv|tsv|json|xml|html?|js|java|py|css|yaml|yml|log)$/.test(name))return null;
  const s=await fsp.readFile(file,'utf8');
  if(/\.[ct]sv$/.test(name))return table(s,name.endsWith('.csv')?',':'\t');
  return /\.html?$/.test(name)?decode(s.replace(/<(script|style)[\s\S]*?<\/\1>/gi,'').replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr)[^>]*>/gi,'\n').replace(/<[^>]*>/g,'')):s;
}
const SKIP=new Set('the to and for of it is in my on this with can you an from please'.split(' '));
async function scan(root,query,project,refresh,scope,target){
  if(project!==owner||refresh){clearIndex();owner=project}
  const words=[...new Set(String(query||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1&&!SKIP.has(w)))].slice(0,32);
  const todo=[[root,'']],notes=[],hits=[];let files=0,read=0,chars=0,entries=0;const stop=Date.now()+90000;
  outer:while(todo.length){
    const [dir,prefix]=todo.shift();let list;
    try{list=await fsp.readdir(dir,{withFileTypes:true})}catch(e){if(dir===root)throw e;notes.push(prefix+' · access unavailable');continue}
    for(const d of list){
      if(++entries>2000||Date.now()>stop){notes.push('Scan incomplete · time or 2,000 entry limit');break outer}
      const full=path.join(dir,d.name),rel=prefix+d.name;
      if(d.isSymbolicLink())continue; // never leave the chosen folder
      if(d.isDirectory()){todo.push([full,rel+'/']);continue}
      if(!d.isFile())continue;
      files++;
      if(scope==='list'){if(files<=300)notes.push(rel);else if(files===301)notes.push('More than 300 files');continue}
      if(scope==='read'&&rel!==target)continue;
      try{
        if(chars>=3e6||read>=300){notes.push(rel+' · scan budget reached');continue}
        const st=await fsp.stat(full);
        if(st.size>8388608){notes.push(rel+' · over 8 MiB');continue}
        if(/\.(png|jpe?g|gif|webp|bmp|heic)$/i.test(rel)){notes.push(rel+' · use Chat photo with a vision model');continue}
        const tok=`${full}@${st.mtimeMs}:${st.size}`;let body=cache.get(tok);
        if(body===undefined){body=await extract(full,rel.toLowerCase());if(body!=null&&body.length+cached<3e6){cache.set(tok,body);cached+=body.length}}
        if(!body?.trim()){notes.push(rel+' · no readable text');continue}
        chars+=body.length;read++;
        const low=body.toLowerCase(),title=rel.toLowerCase();let score=0,first=-1;
        for(const w of words){if(title.includes(w))score+=4;const at=low.indexOf(w);if(at>=0){score++;if(first<0||at<first)first=at}}
        const a=Math.max(0,first-350),b=Math.min(body.length,a+3500);
        if(score||!words.length)hits.push([score,`${rel}\n${a?'…':''}${body.slice(a,b)}${b<body.length?'…':''}`]);
      }catch{notes.push(rel+' · unsupported, offline or unreadable')}
    }
  }
  let excerpt='',included=0;
  for(const [,h] of hits.sort((x,y)=>y[0]-x[0]))if(excerpt.length+h.length<19000&&included<12){excerpt+=h+'\n\n';included++}
  let report=`${files} files · ${read} readable · ${included} excerpts. `;
  if(read>included)report+='Narrow your search for omitted files. ';
  for(const n of notes){if(report.length>3000){report+='\nFurther omissions hidden.';break}report+='\n'+n}
  return JSON.stringify({report,excerpt});
}
async function writeInto(root,q,pdf){
  const name=String(q.name||'').trim(),F=require('./provider').Failure;
  if(!/^[^/\\\p{Cc}<>:"|?*]{1,160}$/u.test(name)||/^\.+$|[. ]$/.test(name)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))throw new F('Choose a different file name.');
  const target=path.join(root,name);let st=null;
  try{st=await fsp.lstat(target)}catch(e){if(e.code!=='ENOENT')throw e}
  if(st){
    if(q.directory||!st.isFile())throw new F('Name already in use. Choose a different name.');
    const v=`${name}:${st.size}:${st.mtimeMs}`;
    if(q.replace!==v)return JSON.stringify({conflict:v});
  }else if(q.replace!==undefined)throw new Error('changed');
  if(q.directory)await fsp.mkdir(target);
  else{
    const binary=q.png||q.parts||q.raw||/\.(pdf|docx)$/i.test(name);
    await fsp.writeFile(target,binary?await render({...q,name},pdf):String(q.text||''),{flag:st?'w':'wx'});
  }
  clearIndex();return JSON.stringify({savedName:name});
}
module.exports={render,scan,writeInto,clearIndex,zip,unzip};
