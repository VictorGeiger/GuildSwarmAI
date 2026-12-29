'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const repo='VictorGeiger/GuildSwarmAI';
const key=require('node:fs').readFileSync(path.join(__dirname,'release.pub'));
const hash=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
const pattern=/^(\d{1,4})\.(\d{1,4})\.(\d{1,4})-windows-exp\.([1-9]\d{0,3})$/;
function newer(a,b){
  const first=pattern.exec(a),second=pattern.exec(b);
  if(!first||!second)return false;
  for(let i=1;i<=4;i++)if(+first[i]!==+second[i])return +first[i]>+second[i];
  return false;
}
function verify(wrapper,tag,publicKey=key){
  const bytes=Buffer.from(wrapper.payload,'base64');
  if(!crypto.verify('RSA-SHA256',bytes,publicKey,Buffer.from(wrapper.signature,'base64')))throw Error('Signature mismatch');
  const m=JSON.parse(bytes);
  if(m.platform!=='windows'||tag!=='v'+m.version||!pattern.test(m.version)||!m.experimental||
    !/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Invalid Windows manifest');
  return m;
}
async function get(url,max){
  const signal=AbortSignal.timeout(125000);
  for(let redirects=0;redirects<=4;redirects++){
    const u=new URL(url);
    if(u.protocol!=='https:'||!['api.github.com','github.com','objects.githubusercontent.com','release-assets.githubusercontent.com'].includes(u.host))throw Error('Unexpected host');
    const r=await fetch(u,{redirect:'manual',signal,headers:{'user-agent':'GuildSwarmAI-updates'}});
    if(r.status>=300&&r.status<400){url=r.headers.get('location');await r.body?.cancel();continue}
    if(!r.ok)throw Error('Release unavailable');
    const chunks=[];
    for await(const part of r.body){
      if((max-=part.length)<0)throw Error('File too large');
      chunks.push(part);
    }
    return Buffer.concat(chunks);
  }
  throw Error('Too many redirects');
}
function handlers({app,dialog,shell,Failure,busy,window,config=require('../upstream.json')}){
  let offer,root,installer,working=false;
  const backup=()=>path.join(app.getPath('userData'),'before-update.json');
  const actions={
    async updateCheck(q){
      offer=null;
      if(!q.experimental)return JSON.stringify({status:'disabled'}); // Only experimental Windows packages are currently issued.
      let best=config.version+'-windows-exp.'+config.revision;
      const list=JSON.parse(await get('https://api.github.com/repos/'+repo+'/releases?per_page=30',2097152));
      for(const r of list.filter(r=>!r.draft&&r.tag_name?.startsWith('v')&&newer(r.tag_name.slice(1),best)).sort((a,b)=>newer(a.tag_name.slice(1),b.tag_name.slice(1))?-1:1)){
        const tag=r.tag_name;
        if(!r.assets.some(a=>a.name==='windows-update.json'))return JSON.stringify({status:'missing',version:tag.slice(1)});
        const url='https://github.com/'+repo+'/releases/download/'+tag+'/';
        const bytes=await get(url+'windows-update.json',32768);
        let m;
        try{m=verify(JSON.parse(bytes),tag)}catch{return JSON.stringify({status:'invalid'})}
        best=m.version;offer=m;root=url;break;
      }
      return JSON.stringify(offer);
    },
    async updateDownload(q){
      if(!offer||offer.sha256!==q.sha256)throw Error('Stale selection');
      const bytes=await get(root+'GuildSwarmAI-Setup.exe',420*1024*1024);
      if(hash(bytes)!==offer.sha256)throw Error('Checksum mismatch');
      const dir=await fs.mkdtemp(path.join(app.getPath('userData'),'update-'));
      installer=path.join(dir,'GuildSwarmAI-Setup.exe');
      await fs.writeFile(installer,bytes,{flag:'wx'});
      return 'ok';
    },
    async updateInstall(q){
      if(busy()||!offer||q.sha256!==offer.sha256||!installer||Buffer.byteLength(q.backup)>16777216)throw Error('Cannot install');
      const r=await dialog.showMessageBox(window(),{type:'question',title:'GuildSwarmAI',buttons:['Cancel','Install update'],
        defaultId:0,cancelId:0,message:'Install '+offer.version+' and close GuildSwarmAI?',detail:'Experimental community release. The manifest is verified. The Windows installer is unsigned.'});
      if(r.response!==1)return 'cancelled';
      const tmp=backup()+'.'+crypto.randomUUID();
      await fs.writeFile(tmp,q.backup,{flag:'wx',flush:true});
      if(await fs.readFile(tmp,'utf8')!==q.backup)throw Error('Backup failed');
      await fs.rename(tmp,backup());
      if(hash(await fs.readFile(installer))!==offer.sha256||busy())throw Error('Install stopped');
      if(await shell.openPath(installer))throw Error('Installer unavailable');
      app.quit();
      return 'ok';
    },
    updateRecovery(){return fs.readFile(backup(),'utf8')}
  };
  return Object.fromEntries(Object.entries(actions).map(([op,action])=>[op,async q=>{
    if(working)throw new Failure('An update is already in progress.');
    working=true;
    try{return await action(q)}
    catch{throw new Failure(op==='updateRecovery'?'No recovery copy available.':'Update stopped. Check connection, storage and release verification.')}
    finally{working=false}
  }]));
}
module.exports={handlers,newer,verify};
