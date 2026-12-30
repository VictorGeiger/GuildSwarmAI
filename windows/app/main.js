'use strict';
const {app,BrowserWindow,Menu,Notification,dialog,ipcMain,nativeImage,protocol,safeStorage,screen,session,shell}=require('electron');
const fs=require('fs'),path=require('path'),crypto=require('crypto'),http=require('http'),dns=require('dns').promises;
const P=require('./lib/provider'),Files=require('./lib/files'),layout=require('./lib/pages');
const {Failure}=P;
const WEB=path.join(__dirname,'web'),HOME='guild://app/mobile.html';
app.setAppUserModelId('GuildSwarmAI.PC');
protocol.registerSchemesAsPrivileged([{scheme:'guild',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
if(!app.requestSingleInstanceLock())app.quit();
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus()}});

// ---- saved settings. Keys are encrypted by Windows (DPAPI) through safeStorage.
const storeFile=()=>path.join(app.getPath('userData'),'connections.json');
let store={keys:{},trees:{},bounds:null};
function loadStore(){try{store={...store,...JSON.parse(fs.readFileSync(storeFile(),'utf8'))}}catch{}}
function saveStore(){const t=storeFile()+'.tmp';fs.writeFileSync(t,JSON.stringify(store));fs.renameSync(t,storeFile())}
const saved=p=>Object.hasOwn(store.keys,p);
function setKey(p,v){
  if(!safeStorage.isEncryptionAvailable())throw new Failure('Windows encryption is unavailable, so the key was not saved.');
  store.keys[p]=safeStorage.encryptString(v).toString('base64');saveStore();return 'saved';
}
const getKey=p=>safeStorage.decryptString(Buffer.from(store.keys[p],'base64'));

let win,active=null,login=null,careTimer=null,picking=false;
const send=m=>{if(win&&!win.isDestroyed())win.webContents.send('bridge',JSON.stringify(m))};
const run=js=>win&&!win.isDestroyed()&&win.webContents.executeJavaScript(js).catch(()=>{});

// ---- text to PDF, in a sandboxed offscreen window
async function pages(text,selected){
  const w=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  try{
    await w.loadFile(path.join(__dirname,'ui/pages.html'));
    const r=await w.webContents.executeJavaScript(`(${layout.toString().replace(/^function\s*\(/,'function(')})(${JSON.stringify(String(text))},${selected===null?'null':Math.max(0,selected|0)})`);
    return selected===null?await w.webContents.printToPDF({preferCSSPageSize:true,printBackground:true}):r;
  }finally{w.destroy()}
}
const pdf=t=>pages(t,null);

// ---- key entry window
let keyWin=null,keyInfo=null,keyDone=null;
function askKey(p){
  if(keyWin)throw new Failure('A connection window is already open.');
  const local=p==='Ollama';let value='';
  if(local){value='http://localhost:11434';if(saved(p))try{value=getKey(p)}catch{}}
  keyInfo={local,value,saved:saved(p),title:local?'Ollama address':p+' API key',placeholder:local?'http://localhost:11434':'Paste your API key',
    pattern:'^(http://(localhost|127\\.0\\.0\\.1):\\d{2,5}|https://[a-z0-9][a-z0-9-]{0,62}\\.[a-z0-9][a-z0-9-]{0,62}\\.ts\\.net)$',
    note:local?'Ollama on this PC normally uses the address below. This server receives your prompts.':`Saved encrypted on this PC. Requests to ${p} may cost money.`};
  return new Promise((resolve,reject)=>{
    keyDone=(action,v)=>{
      const w=keyWin;keyWin=keyDone=null;w?.destroy();
      try{
        if(action==='remove'){delete store.keys[p];saveStore();resolve('')}
        else if(action==='save'){
          v=String(v||'').trim();if(local)v=v.toLowerCase().replace(/\/$/,'');
          if(!v)throw new Failure('Key was empty');
          if(local&&!P.ollamaAddress(v))throw new Failure('Use http://localhost:11434 or an https://….ts.net address.');
          resolve(setKey(p,v));
        }else throw new Failure('Cancelled');
      }catch(e){reject(e instanceof Failure?e:new Failure('Could not save key'))}
    };
    keyWin=new BrowserWindow({parent:win,modal:true,width:470,height:290,useContentSize:true,resizable:false,minimizable:false,maximizable:false,show:false,backgroundColor:'#102629',
      webPreferences:{preload:path.join(__dirname,'key-preload.js'),sandbox:true,contextIsolation:true}});
    keyWin.setMenu(null);keyWin.setContentProtection(!local);
    keyWin.once('ready-to-show',()=>keyWin?.show());keyWin.on('closed',()=>keyDone?.('cancel'));
    keyWin.loadFile(path.join(__dirname,'ui/key.html'));
  });
}
ipcMain.handle('key-init',e=>keyWin&&e.sender===keyWin.webContents?keyInfo:null);
ipcMain.on('key-done',(e,a,v)=>{if(keyWin&&e.sender===keyWin.webContents)keyDone?.(a,v)});

// ---- OpenRouter browser sign-in (PKCE, loopback callback)
function cancelLogin(){const l=login;login=null;l?.cancel()}
async function routerLogin(){
  if(login)throw new Failure('Sign-in already pending');
  const verifier=crypto.randomBytes(32).toString('base64url'),state=crypto.randomBytes(32).toString('base64url');
  const challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
  const server=http.createServer();let timer;const me=login={cancel(){}};
  try{
    const code=await new Promise((resolve,reject)=>{
      me.cancel=()=>reject(new Failure('Sign-in cancelled'));
      timer=setTimeout(()=>reject(new Failure('No valid browser return. Retry or use a manual key.')),300000);
      server.on('error',()=>reject(new Failure('Sign-in could not start. Use a manual key.')));
      server.on('request',(req,res)=>{
        const u=new URL(req.url,'http://localhost');
        if(req.method!=='GET'||u.pathname!=='/guild'||u.searchParams.get('state')!==state){res.writeHead(404,{Connection:'close'}).end();return}
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',Connection:'close'})
          .end('<!doctype html><title>GuildSwarmAI</title><h2>You can close this tab</h2><p>Return to GuildSwarmAI.</p>');
        const c=u.searchParams.get('code');c?resolve(c):reject(new Failure('Browser returned without an authorisation code. Start sign-in again.'));
      });
      server.listen(0,'127.0.0.1',()=>{
        const q=new URLSearchParams({callback_url:`http://localhost:${server.address().port}/guild`,state,key_label:'GuildSwarmAI',code_challenge:challenge,code_challenge_method:'S256'});
        shell.openExternal('https://openrouter.ai/auth?'+q).catch(()=>reject(new Failure('Browser unavailable')));
      });
    });
    const res=await P.request('https://openrouter.ai/api/v1/auth/keys',{method:'POST',timeout:30000,body:{code,code_verifier:verifier,code_challenge_method:'S256'}});
    if(res.statusCode<200||res.statusCode>=300){res.resume();throw new Failure(`OpenRouter key exchange failed (HTTP ${res.statusCode}). Start sign-in again or use a manual key.`)}
    const key=JSON.parse(await P.read(res,65536)).key;
    if(login!==me)throw new Failure('Sign-in cancelled');
    if(typeof key!=='string'||!key.startsWith('sk-or-'))throw new Failure('OpenRouter returned no key. Use a manual key.');
    win?.focus();return setKey('OpenRouter',key);
  }finally{clearTimeout(timer);server.close();if(login===me)login=null}
}

// ---- read-only project sources
async function source(q){
  const F=new Failure('Read failed. Check the public repository or discovery endpoint.');
  if(q.action==='forget')return 'Removed';
  const get=async(url,opt)=>{const r=await P.request(url,{timeout:12000,...opt});if(r.statusCode<200||r.statusCode>=300){r.resume();throw F}return r};
  try{
    if(q.service==='GitHub'&&q.action==='read'){
      if(!/^[\w-]+\/[\w.-]+$/.test(q.ref)||/\/\.{1,2}$/.test(q.ref)||!/^(issues|pulls|actions\/runs)$/.test(q.tool))throw F;
      const d=JSON.parse(await P.read(await get(`https://api.github.com/repos/${q.ref}/${q.tool}?per_page=8`),4<<20));
      return (Array.isArray(d)?d:d.workflow_runs).map(r=>`${r.title||r.display_title||''} · ${r.state||r.conclusion||''}\n${r.html_url}\n\n`).join('').slice(0,12000);
    }
    if(q.service==='MCP'&&q.action==='list'){
      const u=new URL(q.endpoint);
      if(!/^https:\/\/[a-zA-Z0-9.-]+\/[\w./-]*$/.test(q.endpoint)||!u.hostname.includes('.')||q.endpoint.length>300)throw F;
      for(const {address:a} of await dns.lookup(u.hostname,{all:true}))
        if(/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|22[4-9]|23\d)\./.test(a)||/^(::1?$|::ffff:|f[cdef])/i.test(a))throw F;
      let sid;
      const rpc=async(id,method,params)=>{
        const r=await get(q.endpoint,{method:'POST',headers:{Accept:'application/json, text/event-stream','MCP-Protocol-Version':'2025-06-18',...(sid?{'Mcp-Session-Id':sid}:{})},body:{jsonrpc:'2.0',method,params,...(id?{id}:{})}});
        sid??=r.headers['mcp-session-id'];let t=await P.read(r,1048576);if(!id)return;
        if(/event-stream/.test(r.headers['content-type']||''))t=t.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5)).find(l=>{try{return JSON.parse(l).id===id}catch{return false}});
        const m=JSON.parse(t);if(m.id!==id)throw F;return m.result;
      };
      if((await rpc(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'GuildSwarmAI',version:require('./package.json').version}})).protocolVersion!=='2025-06-18')throw F;
      await rpc(0,'notifications/initialized',{});
      return JSON.stringify((await rpc(2,'tools/list',{})).tools.filter(t=>t.annotations?.readOnlyHint),null,2).slice(0,12000);
    }
  }catch{}
  throw F;
}

const LEARN=['https://www.lean.org/lexicon-terms/5-whys/','https://www.designcouncil.org.uk/resources/the-double-diamond/','https://agilealliance.org/glossary/given-when-then/','https://www.atlassian.com/team-playbook/plays/daci','https://www.designcouncil.org.uk/resources/the-double-diamond/','https://www.learningscientists.org/retrieval-practice','https://www.lean.org/lexicon-terms/pdca/','https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-09','https://www.gov.uk/government/publications/a-guide-to-red-teaming','https://owl.purdue.edu/owl/general_writing/the_writing_process/proofreading/steps_for_revising.html','https://www.fca.org.uk/investsmart/5-smart-investment-checks'];
const COMMUNITY=['https://docs.google.com/forms/d/e/1FAIpQLSeCtesQEr5V_4v5srHgDiAJKxalzmPhHZnWd6fVo9QtAD8afg/viewform','https://discord.gg/fZVm3tQMrg','https://linktr.ee/VictorVGeiGer','https://www.patreon.com/c/VictorVGeiGer'];
const KEYS={DeepSeek:['https://platform.deepseek.com/api_keys','https://api-docs.deepseek.com/quick_start/pricing/'],Gemini:['https://aistudio.google.com/apikey','https://ai.google.dev/gemini-api/docs/pricing'],OpenAI:['https://platform.openai.com/api-keys','https://developers.openai.com/api/docs/pricing/'],Anthropic:['https://platform.claude.com/settings/keys','https://platform.claude.com/docs/en/about-claude/pricing'],Grok:['https://console.x.ai/','https://docs.grok.com/developers/pricing'],'Ollama Cloud':['https://ollama.com/settings/keys','https://ollama.com/pricing'],OpenRouter:['https://openrouter.ai/settings/keys','https://openrouter.ai/models']};
async function open(url){if(!url)throw new Failure('Unknown link');await shell.openExternal(url);return ''}
async function pick(fn){
  if(picking)throw new Failure('File picker busy');
  picking=true;try{return await fn()}finally{picking=false}
}
async function saveAs(name,bytes){
  const ext=path.extname(name).slice(1);
  const r=await dialog.showSaveDialog(win,{defaultPath:path.join(app.getPath('documents'),name),filters:ext?[{name:ext.toUpperCase(),extensions:[ext]}]:[]});
  if(r.canceled||!r.filePath)throw new Failure('Cancelled');
  await fs.promises.writeFile(r.filePath,bytes);return 'ok';
}
async function openOne(filters){
  const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters});
  if(r.canceled||!r.filePaths[0])throw new Failure('Cancelled');
  return r.filePaths[0];
}
async function readText(file,max){
  if((await fs.promises.stat(file)).size>max)throw new Failure('File or response too large');
  return fs.promises.readFile(file,'utf8');
}
function treeOf(q){
  if(!/^[a-zA-Z0-9-]{1,64}$/.test(q.workspaceId||''))throw new Failure('Reopen this project.');
  return q.workspaceId;
}
const companion=require('./lib/guild-link').companion({
  get:()=>saved('guild-link')?JSON.parse(getKey('guild-link')):null,
  save:v=>{if(v)setKey('guild-link',JSON.stringify(v));else{delete store.keys['guild-link'];saveStore()}},
  confirm:async(title,message)=>(await dialog.showMessageBox(win,{title,message,buttons:['Cancel','Allow'],defaultId:0,cancelId:0})).response===1,
  startup:openAtLogin=>app.setLoginItemSettings({openAtLogin}),
  login:()=>app.getLoginItemSettings().openAtLogin
});
const ops={
  ...require("./lib/updates").handlers({app,dialog,shell,Failure,busy:()=>!!active,window:()=>win}),
  guildLink:companion.action,
  source,
  listen(){throw new Failure('Press Windows + H to dictate into this box.')},
  pauseSpeech:()=>'',silence:()=>'',
  stop(q){if(active&&(!('target' in q)||active.id===q.target)){const t=active;active=null;t.stopped=true;t.req?.destroy();send({id:t.id,value:'',error:'Stopped'})}return ''},
  learn:q=>open(LEARN[q.index]),community:async q=>{await open(COMMUNITY[q.index]);return 'ok'},
  link:q=>open(Object.hasOwn(KEYS,q.provider)&&KEYS[q.provider][q.kind==='pricing'?1:0]),
  artModels:async q=>q.provider==='OpenAI'&&saved('OpenAI')?P.artModels(getKey('OpenAI')):'[]',
  async generate(q){
    if(q.provider!=='OpenAI'||!saved('OpenAI'))throw new Failure('Choose a supported image provider with a saved key.');
    return P.generate(q,getKey('OpenAI'));
  },
  page:q=>pages(q.text,q.page||0),
  publish:q=>pick(async()=>{
    if(!/^[\w.@+-][\w.@+ -]{0,150}$/.test(q.name)||/^\.+$/.test(q.name))throw new Failure('Check filename');
    return saveAs(q.name,await Files.render(q,pdf));
  }),
  document:q=>pick(()=>saveAs(/^[\w-][\w .-]{0,110}\.(txt|md|csv|json|html)$/.test(q.name||'')?q.name:'GuildSwarmAI-deliverable.txt',q.text||'')),
  backup:q=>pick(()=>saveAs('GuildSwarmAI-backup.json',q.text||'')),
  restore:()=>pick(async()=>readText(await openOne([{name:'Backup',extensions:['json']}]),16777216)),
  attach:()=>pick(async()=>readText(await openOne([{name:'Text files',extensions:['txt','md','csv','tsv','json','xml','html','js','ts','py','java','css','yaml','yml','log']},{name:'All files',extensions:['*']}]),64000)),
  image:()=>pick(async()=>{
    const f=await openOne([{name:'Images',extensions:['png','jpg','jpeg','webp','gif','bmp']}]);
    let img=nativeImage.createFromPath(f);
    if(img.isEmpty())img=await decodeImage(f);
    const {width:w,height:h}=img.getSize(),k=1280/Math.max(w,h);
    if(k<1)img=img.resize({width:Math.max(1,Math.round(w*k)),height:Math.max(1,Math.round(h*k)),quality:'best'});
    const b=img.toJPEG(83);if(b.length>890000)throw new Failure('Choose a smaller image');
    return 'data:image/jpeg;base64,'+b.toString('base64');
  }),
  status:q=>saved(q.provider)?'saved':'',
  key(q){
    if(!P.endpoint(q.provider)&&q.provider!=='Ollama')throw new Failure('Choose a provider');
    if(q.provider==='OpenRouter'&&login)throw new Failure('Cancel the pending sign-in first.');
    return askKey(q.provider);
  },
  routerCancel(){cancelLogin();return ''},routerLogin,
  async models(q){
    const p=q.provider,local=p==='Ollama';
    if(!local&&!P.endpoint(p))throw new Failure('Choose a provider');
    if(!saved(p)&&p!=='OpenRouter')throw new Failure(local?'Set the Ollama address first.':'Save a key first or enter a model ID manually.');
    try{return await P.models(p,p==='OpenRouter'?'':getKey(p))}
    catch(e){throw e instanceof Failure?e:new Failure(local?'Cannot reach Ollama. Check that it is running.':'Could not list models. Enter the ID manually.')}
  },
  async chat(q){
    const p=q.provider,local=p==='Ollama';
    if(!saved(p))throw new Failure(local?'Set the Ollama address in Settings.':`Add your ${p} API key in Settings first.`);
    if(active)throw new Failure('A reply is already in progress.');
    const t=active={id:q.id,stopped:false};
    try{return await P.chat(p,getKey(p),q,t,d=>{if(active===t)send({id:q.id,delta:d})})}
    catch(e){
      if(t.stopped)return null; // stop already replied
      throw e instanceof Failure?e:new Failure(e.code==='ETIMEDOUT'?'The model request timed out. Check the connection or choose a faster model.':local?'Ollama unavailable. Check that it is running. No cloud fallback.':'Request failed. Check your connection, key and model.');
    }finally{if(active===t)active=null}
  },
  // Folders
  folderPick:q=>pick(async()=>{
    const k=treeOf(q),r=await dialog.showOpenDialog(win,{properties:['openDirectory'],title:q.write?'Choose a folder the crew can save to':'Choose a folder to read'});
    if(r.canceled||!r.filePaths[0])throw new Failure('Cancelled');
    store.trees[k]={path:r.filePaths[0],write:!!q.write};saveStore();Files.clearIndex();return q.write?'write':'read';
  }),
  folderDisconnect(q){delete store.trees[treeOf(q)];saveStore();Files.clearIndex();return 'ok'},
  folderReadonly(q){const t=store.trees[treeOf(q)];if(t)t.write=false;saveStore();return 'ok'},
  async folderInfo(q){const t=store.trees[treeOf(q)];await fs.promises.access(t.path);return JSON.stringify({name:path.basename(t.path)||t.path,write:t.write})},
  research:require('./lib/research'),
  folderScan(q){const k=treeOf(q);return Files.scan(store.trees[k].path,q.query,k,q.refresh,q.scope,q.target)},
  folderWrite(q){const t=store.trees[treeOf(q)];if(!t.write)throw new Failure('This folder is read-only.');return Files.writeInto(t.path,q,pdf)},
  // Phone-only features
  clearSources:()=>'ok',sharePending:()=>'',discardShare:()=>'ok',shared(){throw new Failure('Nothing shared.')},
  carePermission:()=>'ok',
  careAlarm(q){
    clearTimeout(careTimer);
    if(q.delay>0)careTimer=setTimeout(()=>{const n=new Notification({title:'A call from the Guild',body:'Your crew could use a little care.'});n.on('click',()=>{win?.restore();win?.focus()});n.show()},Math.min(q.delay,864e5));
    return 'ok';
  },
  calendarList(){throw new Failure('Calendar is only available in the Android app.')},
  calendar(){throw new Failure('Calendar is only available in the Android app.')}
};
async function decodeImage(f){ // WebP, GIF and BMP go through Chromium's own decoder
  const w=new BrowserWindow({show:false,webPreferences:{sandbox:true}});
  try{
    await w.loadFile(path.join(__dirname,'ui/pages.html'));
    if((await fs.promises.stat(f)).size>4e7)throw new Failure('Choose a smaller image');
    const b=(await fs.promises.readFile(f)).toString('base64'),m={webp:'webp',gif:'gif',bmp:'bmp'}[path.extname(f).slice(1).toLowerCase()]||'png';
    const u=await w.webContents.executeJavaScript(`(async()=>{const i=new Image();i.src='data:image/${m};base64,${b}';await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/png')})()`);
    return nativeImage.createFromDataURL(u);
  }catch(e){throw e instanceof Failure?e:new Failure('Unsupported image')}finally{w.destroy()}
}
ipcMain.on('bridge',async(e,raw)=>{
  if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame||!e.senderFrame.url.startsWith('guild://app/'))return;
  let q;try{q=JSON.parse(raw)}catch{return}
  if(!q||typeof q.id!=='string')return;
  try{
    if(!Object.hasOwn(ops,q.op))throw new Failure('Unavailable on PC.');
    const v=await ops[q.op](q);if(v!==null)send({id:q.id,value:v??'',error:''});
  }catch(err){
    if(!(err instanceof Failure))console.error(q.op,err?.message);
    send({id:q.id,value:'',error:err instanceof Failure?err.message:q.op.startsWith('folder')?'Folder unavailable. Reconnect it and check access.':'That did not work. Try again.'});
  }
});

// ---- window
const MIME={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.txt':'text/plain'};
async function serve(req){
  const u=new URL(req.url),f=path.normalize(path.join(WEB,decodeURIComponent(u.pathname)));
  if(u.host!=='app'||!f.startsWith(WEB+path.sep))return new Response('',{status:404});
  let b;try{b=await fs.promises.readFile(f)}catch{return new Response('',{status:404})}
  const h={'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Accept-Ranges':'bytes'},m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'');
  if(m&&+m[1]<b.length){const z=m[2]?Math.min(+m[2],b.length-1):b.length-1;return new Response(b.subarray(+m[1],z+1),{status:206,headers:{...h,'Content-Range':`bytes ${m[1]}-${z}/${b.length}`}})}
  return new Response(b,{headers:h});
}
function create(){
  const b=store.bounds,ok=b&&screen.getAllDisplays().some(({workArea:a})=>b.x<a.x+a.width-80&&b.x+b.width>a.x+80&&b.y>=a.y-10&&b.y<a.y+a.height-80);
  win=new BrowserWindow({width:1180,height:800,...(ok?b:{}),minWidth:380,minHeight:520,title:'GuildSwarmAI',backgroundColor:'#0b2225',show:false,icon:path.join(__dirname,'icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  const c=win.webContents;
  win.once('ready-to-show',()=>win.show());
  c.setWindowOpenHandler(({url})=>{if(/^https:\/\//.test(url))shell.openExternal(url);return {action:'deny'}});
  c.on('will-navigate',(e,url)=>{if(!url.startsWith('guild://app/')){e.preventDefault();if(/^https?:\/\//.test(url))shell.openExternal(url)}});
  c.on('context-menu',(_e,p)=>{if(p.isEditable||p.selectionText)Menu.buildFromTemplate(p.isEditable?[{role:'cut'},{role:'copy'},{role:'paste'},{type:'separator'},{role:'selectAll'}]:[{role:'copy'}]).popup()});
  win.on('app-command',(_e,cmd)=>{if(cmd==='browser-backward')run('window.mobileBack?.()')});
  c.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.alt&&i.key==='ArrowLeft'){e.preventDefault();run('window.mobileBack?.()')}});
  win.on('minimize',()=>run('window.pausePets?.()'));win.on('restore',()=>run('window.resumePets?.()'));
  win.on('close',()=>{store.bounds=win.getNormalBounds();try{saveStore()}catch{}});
  win.on('closed',()=>{win=null;if(active){active.stopped=true;active.req?.destroy();active=null}cancelLogin();clearTimeout(careTimer);app.quit()});
  win.loadURL(HOME);
}
app.whenReady().then(()=>{
  loadStore();companion.restore().catch(()=>{});protocol.handle('guild',serve);
  session.defaultSession.setPermissionRequestHandler((_w,p,cb)=>cb(p==='clipboard-sanitized-write'||p==='fullscreen'));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'File',submenu:[{role:'quit'}]},{role:'editMenu'},
    {label:'View',submenu:[{role:'zoomIn'},{role:'zoomIn',accelerator:'CmdOrCtrl+=',visible:false},{role:'zoomOut'},{role:'resetZoom'},{type:'separator'},{role:'togglefullscreen'}]},
    {label:'Help',submenu:[{label:'Project page',click:()=>shell.openExternal('https://github.com/VictorGeiger/GuildSwarmAI')}]}]));
  create();if(win)win.setMenuBarVisibility(false),win.setAutoHideMenuBar(true);
});
app.on('window-all-closed',()=>app.quit());
module.exports={ops,store,pages};
