'use strict';
const assert=require('node:assert/strict'),https=require('node:https'),{EventEmitter}=require('node:events');
const research=require('../app/lib/research'),{Failure}=require('../app/lib/provider');
const get=https.get;
(async()=>{
 try{
  let code=429,delay='23';
  https.get=(url,{headers},cb)=>{
   assert.equal(headers.Authorization,url.includes('duckduckgo')?undefined:'Bearer dummy-key');
   const req=new EventEmitter();
   process.nextTick(()=>{
    if(code===0)return req.emit('error',Error('private URL and query'));
    cb({statusCode:code,headers:{'retry-after':delay},destroy(){}});
   });return req;
  };
  const send=route=>research({route,query:route==='read'?encodeURIComponent('https://example.com/'):'news',token:'dummy-key'});
  await assert.rejects(send('duck'),e=>e instanceof Failure&&e.message==='RESEARCH 429 23');
  code=403;delay='invalid header';
  await assert.rejects(send('read'),/RESEARCH 403 0/);
  code=503;delay=new Date(Date.now()+60000).toUTCString();
  await assert.rejects(send('search'),/RESEARCH 503 (59|60)/);
  code=0;await assert.rejects(send('duck'),e=>e.message==='RESEARCH NETWORK');
  console.log('PASS Windows research status, filtered retry headers, key isolation and network errors');
 }finally{https.get=get}
})().catch(e=>{console.error(e);process.exitCode=1});
