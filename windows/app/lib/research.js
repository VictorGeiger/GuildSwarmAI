'use strict';
const {Failure}=require('./provider');
function retrySeconds(header){
 const n=/^\d{1,9}$/.test(header)?Number(header):Math.ceil((Date.parse(header)-Date.now())/1000);
 return Math.min(999999999,Math.max(0,n||0));
}
const https=require('node:https');
module.exports=async function research({route,query,token}){
 if(typeof query!=='string'||query.length>2048||!/^[A-Za-z0-9%_.!~*'()-]+$/.test(query))throw Error();
 const base=new Map([['duck','https://html.duckduckgo.com/html/?q='],['search','https://s.jina.ai/?q='],['read','https://r.jina.ai/']]).get(route);
 if(!base)throw Error();
 if(route==='read'){
  query=decodeURIComponent(query);
  if(!/^https:\/\/[a-zA-Z0-9.-]+\/[^\s\x00-\x1f]*$/.test(query))throw Error();
 }
 const headers={'User-Agent':'GuildSwarmAI/0.14'};
 if(route!=='duck'&&typeof token==='string'&&/^[A-Za-z0-9._-]{8,256}$/.test(token))headers.Authorization='Bearer '+token;
 let timer;
 try{
  return await new Promise((resolve,reject)=>{
   const req=https.get(base+query,{headers},res=>{
    if(res.statusCode!==200){res.destroy();reject(new Failure('RESEARCH '+res.statusCode+' '+retrySeconds(res.headers['retry-after'])));return}
    const chunks=[];let size=0;
    res.on('data',b=>{
     chunks.push(b);size+=b.length;
     if(size>=220000){resolve(Buffer.concat(chunks).toString());res.destroy()}
    }).on('end',()=>resolve(Buffer.concat(chunks).toString())).on('error',reject);
   }).on('error',reject);
   timer=setTimeout(()=>req.destroy(new Failure('RESEARCH TIMEOUT')),25000);
  });
 }catch(e){
  if(e instanceof Failure)throw e;
  throw new Failure(e.code==='ETIMEDOUT'?'RESEARCH TIMEOUT':'RESEARCH NETWORK');
 }finally{clearTimeout(timer)}
};
