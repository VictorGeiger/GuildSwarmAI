'use strict';
// Synthetic network adapters and Ollama; real local TLS listener and requests.
const assert=require('node:assert/strict'),os=require('node:os'),https=require('node:https'),crypto=require('node:crypto');
const P=require('../app/lib/provider'),{companion,addresses}=require('../app/lib/guild-link');
const home='192.168.1.24',tail='100.64.2.1';
const iface=address=>[{address,family:'IPv4'}];
os.networkInterfaces=()=>({WiFi:iface(home),Tailscale:iface(tail),Other:iface('100.64.2.5'),Public:iface('8.8.8.8')});
assert.deepEqual(addresses(),{home:[home],tail:[tail]});
let port;
const original=https.createServer;
https.createServer=(...args)=>{
  const s=original(...args),listen=s.listen.bind(s);
  s.listen=(n,ip,cb)=>listen(0,'127.0.0.1',()=>{port=s.address().port;cb()});
  return s;
};
P.models=async()=>JSON.stringify({ids:['local:1']});
let state,allow=true;
const link=companion({get:()=>state,save:v=>state=v,confirm:async()=>allow,login:()=>false});
const token='a'.repeat(64);
function send(path,ticket='',authorization=token,body){
  return new Promise((resolve,reject)=>{
    const payload=body&&JSON.stringify(body);
    const req=https.request({host:'127.0.0.1',port,path,ca:state.cert,checkServerIdentity:(_,cert)=>{
      assert.equal(cert.fingerprint256,new crypto.X509Certificate(state.cert).fingerprint256);
    },method:body?'POST':'GET',headers:{Authorization:'Bearer '+authorization,'X-Guild-Ticket':ticket,'Content-Length':payload?.length||0}},
      res=>{res.resume();resolve(res.statusCode)});
    req.on('error',reject);req.end(payload);
  });
}
(async()=>{
  const v=JSON.parse(await link.action({action:'pair',home}));
  const ticket=v.url.split('/').pop();
  assert(v.qr.startsWith('data:image/gif'));
  assert.equal(v.url.split('/')[5],new crypto.X509Certificate(state.cert).fingerprint256.replaceAll(':','').toLowerCase());
  assert.equal(await send('/api/tags'),403);
  assert.equal(await send('/pair','bad'),403);
  allow=false;assert.equal(await send('/pair',ticket),403);
  allow=true;assert.equal(await send('/pair',ticket),204);
  assert.equal(await send('/pair',ticket),403);
  assert.equal(await send('/health'),204);
  assert.equal(await send('/health','','b'.repeat(64)),403);
  assert.equal(await send('/api/tags'),200);
  assert.equal(await send('/api/pull'),404);
  assert.equal(await send('/v1/chat/completions','',token,{model:'cloud',messages:[]}),403);
  link.stop();await link.restore();assert.equal(await send('/health'),204);
  await link.action({action:'stop'});assert.equal(state,null);
  console.log('Bridge TLS, QR, consent, replay prevention, scope, restart and revocation passed');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>link.stop());
