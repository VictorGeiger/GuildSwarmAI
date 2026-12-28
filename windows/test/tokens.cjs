'use strict';
const https=require('node:https'),assert=require('node:assert/strict'),{Readable}=require('node:stream');
const {chat}=require('../app/lib/provider');
const calls=[];
https.request=(url,options,reply)=>({
 setTimeout(){},on(){},end(data){
  calls.push([url.pathname,data&&JSON.parse(data)]);
  const body=!data?{max_tokens:64000}:url.pathname.endsWith('messages')?{content:[{text:'ok'}]}:{choices:[{message:{content:'ok'}}]};
  reply(Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),{statusCode:200,headers:{}}));
 }
});
(async()=>{
 const request={messages:[],system:'Test',model:'test-model'};
 for(const agentTurn of [true,false]){
  await chat('OpenAI','mock',{...request,agentTurn},{},()=>{});
  assert(!('max_completion_tokens' in calls.at(-1)[1]));
  await chat('Anthropic','mock',{...request,agentTurn},{},()=>{});
  assert.equal(calls.at(-2)[0],'/v1/models/test-model');
  assert.equal(calls.at(-1)[1].max_tokens,64000);
 }
 console.log('Windows chat and skill output limits passed');
})().catch(e=>{console.error(e);process.exitCode=1});
