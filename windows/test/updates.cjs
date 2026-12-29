'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {verify,newer}=require('../app/lib/updates');
const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
const version='0.13.0-windows-exp.10',tag='v'+version;
function sign(fields={}){
  const bytes=Buffer.from(JSON.stringify({platform:'windows',version,experimental:true,sha256:'a'.repeat(64),...fields}));
  return {payload:bytes.toString('base64'),signature:crypto.sign('RSA-SHA256',bytes,privateKey).toString('base64')};
}
const good=sign();
assert(newer(version,'0.13.0-windows-exp.9'));
assert(!newer(version,version));
assert(!newer(version,'0.14.0-windows-exp.1'));
assert.equal(verify(good,tag,publicKey).version,version);
assert.throws(()=>verify(good,tag));
assert.throws(()=>verify(good,tag+'1',publicKey));
assert.throws(()=>verify({...good,payload:sign({version:'oops'}).payload},tag,publicKey));
for(const fields of [{experimental:false},{platform:'android'},{sha256:'bad'}])
  assert.throws(()=>verify(sign(fields),tag,publicKey));
console.log('Windows signed update and downgrade guards passed');
(async()=>{
 const original=global.fetch;
 const {updateCheck}=require('../app/lib/updates').handlers({Failure:Error,config:{version:'0.13.1',revision:1}});
 const check=async(experimental=true)=>JSON.parse(await updateCheck({experimental}));
 try{
  assert.equal((await check(false)).status,'disabled');
  const releases=[{tag_name:'v0.13.1-windows-exp.1',assets:[]}];
  global.fetch=async url=>new Response(JSON.stringify(String(url).endsWith('windows-update.json')?good:releases));
  assert.equal(await check(),null);
  releases.push({tag_name:'v0.13.2-windows-exp.1',assets:[{name:'GuildSwarmAI-Setup.exe'}]});
  assert.equal((await check()).status,'missing');
  releases[1].assets.push({name:'windows-update.json'});
  assert.equal((await check()).status,'invalid');
  console.log('Windows update status checks passed');
 }finally{global.fetch=original}
})().catch(e=>{console.error(e);process.exitCode=1});
