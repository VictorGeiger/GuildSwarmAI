'use strict';
const https=require('node:https'),assert=require('node:assert/strict'),{Readable}=require('node:stream');
const {chat,endpoint,models}=require('../app/lib/provider');
const calls=[];
https.request=(url,options,reply)=>({
 setTimeout(){},on(){},end(data){
  calls.push([url.pathname,data&&JSON.parse(data)]);
  const body=!data?(url.hostname==='api.deepseek.com'?{data:[{id:'deepseek-flash'}]}:{max_tokens:64000}):url.pathname.endsWith('messages')?{content:[{text:'ok'}]}:{choices:[{message:{content:'ok'}}]};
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
 assert.equal(endpoint('DeepSeek',true),'https://api.deepseek.com/models');
 assert.equal(endpoint('DeepSeek',false),'https://api.deepseek.com/chat/completions');
 assert.deepEqual(JSON.parse(await models('DeepSeek','mock')),['deepseek-flash']);
 const deep={...request,model:'deepseek-flash'};
 await chat('DeepSeek','mock',deep,{},()=>{});
 assert.equal(calls.at(-1)[0],'/chat/completions');
 assert.equal(calls.at(-1)[1].thinking.type,'disabled');
 await chat('DeepSeek','mock',{...deep,effort:'medium',agentTurn:true},{},()=>{});
 assert.equal(calls.at(-1)[1].thinking.type,'enabled');
 assert.equal(calls.at(-1)[1].reasoning_effort,'high');
 await chat('DeepSeek','mock',{...deep,effort:'high',maxTokens:32},{},()=>{});
 assert.equal(calls.at(-1)[1].thinking.type,'disabled');
 console.log('Windows chat, DeepSeek model catalogue/thinking and skill output limits passed');
})().catch(e=>{console.error(e);process.exitCode=1});
