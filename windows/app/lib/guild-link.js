'use strict';
// Opt-in listener. Only the two Ollama operations used by the phone are exposed.
const {randomBytes,createHash,generateKeyPairSync,X509Certificate}=require('node:crypto');
const https=require('node:https'),os=require('node:os');
const {pipeline}=require('node:stream/promises');
const P=require('./provider'),{Failure}=P;
const local='http://127.0.0.1:11434',port=43827;
const hex=n=>randomBytes(n).toString('hex');
const digest=s=>createHash('sha256').update(s).digest('hex');
function identity(){
  const forge=require('node-forge'),pki=forge.pki;
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const cert=pki.createCertificate();
  cert.publicKey=pki.publicKeyFromPem(publicKey.export({format:'pem',type:'spki'}));
  cert.serialNumber='01'+hex(15);
  cert.validity.notBefore=new Date(Date.now()-86400000);
  cert.validity.notAfter=new Date(Date.now()+365*86400000*3);
  const name=[{name:'commonName',value:'GuildSwarm Bridge'}];
  cert.setSubject(name);cert.setIssuer(name);
  cert.setExtensions([{name:'basicConstraints',cA:false},{name:'extKeyUsage',serverAuth:true},
    {name:'keyUsage',digitalSignature:true,keyEncipherment:true}]);
  const key=privateKey.export({format:'pem',type:'pkcs8'});
  cert.sign(pki.privateKeyFromPem(key),forge.md.sha256.create());
  return {key,cert:pki.certificateToPem(cert)};
}
function addresses(){
  const home=[],tail=[];
  for(const [name,entries] of Object.entries(os.networkInterfaces())){
    for(const {address,family,internal} of entries||[]){
      if(internal||family!=='IPv4')continue;
      if(/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(address))home.push(address);
      if(/tailscale/i.test(name)&&/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(address))tail.push(address);
    }
  }
  return {home,tail};
}
async function catalog(){
  try{return JSON.parse(await P.models('Ollama',local)).ids}
  catch(e){
    if(e.message.includes('403'))throw new Failure('Ollama denied access. Check local access rules for 127.0.0.1:11434. No external proxy is needed.');
    throw e instanceof Failure?e:new Failure('Open Ollama on this PC, install a local chat model and retry.');
  }
}
function companion({get,save,confirm,startup,login}){
  let servers=[],ticket=null,waiting=false,busy=false,notice='';
  function stop(){
    ticket=null;
    for(const s of servers){s.close();s.closeAllConnections()}
    servers=[];
  }
  async function serve(req,res){
    const end=code=>{res.writeHead(code,{'Connection':'close'});res.end()};
    if(req.headers.origin||req.headers['transfer-encoding'])return end(400);
    const token=/^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization||'')?.[1];
    if(!token)return end(401);
    if(req.url==='/pair'&&req.method==='GET'){
      const t=ticket;
      if(!t||Date.now()>t.until||req.headers['x-guild-ticket']!==t.secret||waiting)return end(403);
      waiting=true;
      try{
        const ok=await confirm('Pair this phone?', 'Match '+digest(token).slice(0,8).toUpperCase()+' on your phone. This replaces any previous pairing and allows local model requests.');
        if(!ok||t!==ticket||Date.now()>t.until||res.destroyed)return end(403);
        ticket=null;save({...get(),auth:digest(token)});return end(204);
      }finally{waiting=false}
    }
    if(digest(token)!==get()?.auth)return end(403);
    if(req.url==='/health'&&req.method==='GET')return end(204);
    if(req.url==='/api/tags'&&req.method==='GET'){
      const ids=await catalog();
      res.writeHead(200,{'Content-Type':'application/json'});
      return res.end(JSON.stringify({models:ids.map(name=>({name,size:1}))}));
    }
    if(req.url!=='/v1/chat/completions'||req.method!=='POST')return end(404);
    if(busy)return end(429);
    busy=true;
    try{
      const q=JSON.parse(await P.read(req,2<<20));
      if(!Array.isArray(q.messages)||!q.messages.every(m=>m&&['user','system','assistant'].includes(m.role)&&typeof m.content==='string'))return end(400);
      if(!(await catalog()).includes(q.model))return end(403);
      const body={model:q.model,messages:q.messages.map(({role,content})=>({role,content})),stream:q.stream===true};
      if(Number.isInteger(q.max_tokens))body.max_tokens=Math.max(1,Math.min(8192,q.max_tokens));
      if(res.destroyed)return;
      const upstream=await P.request(local+req.url,{method:'POST',body,timeout:1800000,onRequest:r=>res.once('close',()=>r.destroy())});
      if(upstream.statusCode!==200){upstream.resume();return end(502)}
      res.writeHead(200,{'Content-Type':body.stream?'text/event-stream':'application/json'});
      await pipeline(upstream,res);
    }finally{busy=false}
  }
  async function listen(state){
    stop();
    const nets=addresses();
    try{
      for(const address of [state.home,state.tail].filter(Boolean)){
        if(![...nets.home,...nets.tail].includes(address))continue;
        const s=https.createServer({key:state.key,cert:state.cert,minVersion:'TLSv1.2',requestTimeout:20000,headersTimeout:10000},
          (req,res)=>serve(req,res).catch(()=>{if(!res.headersSent)res.writeHead(502);res.end()}));
        s.maxConnections=12;
        await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(port,address,resolve)});
        servers.push(s);
      }
      if(!servers.length)throw new Error();
      notice='';
    }catch{stop();notice='Address unavailable. Reopen pairing on your home network.';throw new Failure(notice)}
  }
  async function action({action,home,tail}){
    let qr='',url='',models;
    if(action==='stop'){
      stop();save(null);
    }else if(action==='startup')startup(!login());
    else if(action==='pair'){
      const nets=addresses();
      if(!nets.home.includes(home)||(tail&&!nets.tail.includes(tail)))throw new Failure('Choose your private home network.');
      if(!await confirm('Enable GuildSwarm Bridge?', 'Share installed local chat models on '+[home,tail].filter(Boolean).join(' and ')+':'+port+' while GuildSwarmAI is open. Use trusted networks only. Allow private firewall access only. Never forward this port.'))throw new Failure('Cancelled');
      models=await catalog();
      const state={...(get()||identity()),home,tail};
      await listen(state);save(state);
      ticket={until:Date.now()+120000,secret:hex(16)};
      const pin=digest(new X509Certificate(state.cert).raw);
      url='guildswarmai://pair/'+[home,tail||'-',pin,ticket.secret].join('/');
      const code=require('qrcode-generator')(0,'M');code.addData(url);code.make();
      qr=code.createDataURL(5,20);
    }else if(action==='test'){
      models=await catalog();
      await P.chat('Ollama',local,{model:models[0],system:'Check local generation.',messages:[{role:'user',content:'Say OK'}],maxTokens:32},{},()=>{});
    }
    return JSON.stringify({...addresses(),startup:login(),listening:servers.map(s=>s.address()?.address),paired:!!get()?.auth,notice,qr,url,models});
  }
  return {action,stop,restore:async()=>{const state=get();if(state)await listen(state)}};
}
module.exports={companion,identity,addresses};
