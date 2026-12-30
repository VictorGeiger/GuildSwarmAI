'use strict';
// Port of Provider.java. Endpoints are fixed here; none come from model output.
const https=require('https'),http=require('http');
class Failure extends Error{}
const BASE={DeepSeek:'https://api.deepseek.com/',Grok:'https://api.x.ai/v1/','Ollama Cloud':'https://ollama.com/v1/',OpenAI:'https://api.openai.com/v1/',OpenRouter:'https://openrouter.ai/api/v1/'};
function endpoint(p,catalog){
  if(Object.hasOwn(BASE,p))return BASE[p]+(catalog?'models':'chat/completions');
  if(p==='Gemini')return 'https://generativelanguage.googleapis.com/v1beta/'+(catalog?'models?pageSize=1000':'openai/chat/completions');
  if(p==='Anthropic')return 'https://api.anthropic.com/v1/'+(catalog?'models?limit=1000':'messages');
  return null;
}
const ollamaAddress=a=>/^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(a)||/^https:\/\/[a-z0-9][a-z0-9-]{0,62}\.[a-z0-9][a-z0-9-]{0,62}\.ts\.net$/.test(a);
function headers(p,key,catalog){
  if(p==='Anthropic')return {'x-api-key':key,'anthropic-version':'2023-06-01'};
  if(catalog&&p==='Gemini')return {'x-goog-api-key':key};
  return p!=='Ollama'&&key?{Authorization:'Bearer '+key}:{};
}
// Redirects are never followed, so credentials cannot be forwarded elsewhere.
function request(url,{method='GET',headers={},body,timeout=20000,onRequest}={}){
  return new Promise((resolve,reject)=>{
    const u=new URL(url),data=body===undefined?null:Buffer.from(JSON.stringify(body));
    const req=(u.protocol==='http:'?http:https).request(u,{method,headers:{'User-Agent':'GuildSwarmAI-PC',...headers,...(data?{'Content-Type':'application/json','Content-Length':data.length}:{})}},resolve);
    req.setTimeout(timeout,()=>req.destroy(Object.assign(new Error('timeout'),{code:'ETIMEDOUT'})));
    req.on('error',reject);onRequest?.(req);req.end(data||undefined);
  });
}
async function read(res,max){
  const parts=[];let n=0;
  for await(const b of res){n+=b.length;if(n>max){res.destroy();throw new Failure('File or response too large')}parts.push(b)}
  return Buffer.concat(parts).toString('utf8');
}
function httpFail(p,c){
  return new Failure(`${p} HTTP ${c} — `+(c===401||c===403?'Check your key and access.':c===429?'Check quota or retry later.':c===402?'Check your credit balance.':'Check model ID and context length.'));
}
const has=(a,t)=>Array.isArray(a)&&a.includes(t);
function localCatalog(d){
  const ids=[],features={};
  for(const m of d.models||[]){
    const name=String(m.name||''),caps=m.capabilities;
    if(!/^[\w./:-]{1,180}$/.test(name)||name.toLowerCase().includes('cloud')||m.remote_host!==undefined||m.remote_model!==undefined||m.remote!==undefined||!(m.size>0)||(Array.isArray(caps)&&!has(caps,'completion')))continue;
    ids.push(name);if(Array.isArray(caps))features[name]=caps;
  }
  if(!ids.length)throw new Failure('No local chat models installed on the PC.');
  return {ids,features};
}
function modelIds(p,r){
  const google=p==='Gemini',ids=new Set();
  for(const row of r[google?'models':'data']||[]){
    if(!row)continue;
    let id=String(row[google?'name':'id']||'');
    if(google){if(!has(row.supportedGenerationMethods,'generateContent'))continue;id=id.replace(/^models\//,'')}
    if(!id||id.length>240||/\s/.test(id))continue;
    const a=row.architecture;
    if(a&&((a.input_modalities!==undefined&&!has(a.input_modalities,'text'))||(a.output_modalities!==undefined&&!has(a.output_modalities,'text'))))continue;
    const l=id.toLowerCase();
    if(p==='Grok'&&/imagine|video|voice/.test(l))continue;
    if(/embedding|tts|realtime|transcribe|whisper|moderation|dall-e|audio|image|imagen|veo-|sora-|native-audio|robotics|computer-use|deep-research|codex/.test(l))continue;
    if(p==='OpenAI'&&!/^(ft:)?(gpt-|chatgpt-|o[134])/.test(l))continue;
    ids.add(id);
  }
  if(!ids.size)throw new Failure('No text chat models listed. Enter a model ID manually.');
  return [...ids].sort();
}
async function models(p,key){
  if(p==='Ollama'&&!ollamaAddress(key))throw new Error('address');
  const res=await request(p==='Ollama'?key+'/api/tags':endpoint(p,true),{headers:headers(p,key,true)});
  if(res.statusCode!==200){res.resume();throw httpFail(p,res.statusCode)}
  const cat=JSON.parse(await read(res,8<<20));
  if(p==='Ollama')return JSON.stringify(localCatalog(cat));
  const ids=modelIds(p,cat);
  if(p!=='OpenRouter')return JSON.stringify(ids);
  const rates={},features={};
  for(const row of cat.data){
    if(!row)continue;
    const flags=[];
    if(has(row.architecture?.input_modalities,'image'))flags.push('vision');
    if(has(row.supported_parameters,'tools'))flags.push('tools');
    features[row.id]=flags;
    const i=parseFloat(row.pricing?.prompt)*1e6,o=parseFloat(row.pricing?.completion)*1e6;
    if(i>=0&&o>=0&&i<1e9&&o<1e9)rates[row.id]=[i,o];
  }
  return JSON.stringify({ids,rates,features});
}
function buildBody(p,q){
  const cap=q.maxTokens||0,body={model:q.model};
  if(cap&&(!Number.isSafeInteger(cap)||cap<1))throw new Failure('Invalid output limit.');
  if(cap)body[p==='OpenAI'?'max_completion_tokens':'max_tokens']=cap;
  if(p==='Anthropic'){body.system=q.system;body.messages=q.messages}
  else body.messages=[{role:'system',content:q.system},...q.messages];
  if(p==='OpenAI'&&/^(o3|o4-mini|gpt-5|gpt-5-mini)$/.test(q.model)&&/^(low|medium|high)$/.test(q.effort||''))body.reasoning_effort=q.effort;
  if(p==='DeepSeek'){
    const thinking=cap!==32&&(/^(low|medium|high)$/.test(q.effort||'')||q.model==='deepseek-reasoner');
    body.thinking={type:thinking?'enabled':'disabled'};
    if(thinking&&/^(low|medium|high)$/.test(q.effort||''))body.reasoning_effort=q.effort==='medium'?'high':q.effort;
  }
  return body;
}
async function rejectsStream(res){
  if(res.statusCode!==400&&res.statusCode!==422)return false;
  try{
    const e=JSON.parse(await read(res,65536)).error,m=String(e.message||'').toLowerCase();
    return e.param==='stream'||m.includes('stream')&&/not support|unsupported|doesn't support|must be verified|not available/.test(m);
  }catch{return false}
}
async function stream(res,delta){
  let text='',buf='',wire=0;const dec=new TextDecoder();
  const line=l=>{
    if(!l.startsWith('data:'))return false;
    const d=l.slice(5).trim();if(!d)return false;
    if(d==='[DONE]')return true;
    const r=JSON.parse(d);
    if(r.type==='error'||r.error)throw new Failure('Provider interrupted this reply.');
    if(r.type==='message_stop')return true;
    let piece='';
    if(r.type==='content_block_delta'){if(r.delta?.type==='text_delta')piece=r.delta.text||''}
    else if(r.choices?.[0]){
      if(r.choices[0].finish_reason==='error')throw new Failure('Provider interrupted this reply.');
      piece=r.choices[0].delta?.content||'';
    }
    if(piece){text+=piece;if(text.length>2097152)throw new Failure('Response too large');delta(piece)}
    return false;
  };
  for await(const b of res){
    wire+=b.length;if(wire>16<<20)throw new Failure('Response too large');
    buf+=dec.decode(b,{stream:true});
    for(let i;(i=buf.indexOf('\n'))>=0;){const l=buf.slice(0,i).replace(/\r$/,'');buf=buf.slice(i+1);if(line(l)){res.destroy();return text}}
  }
  if(buf&&line(buf.trim()))return text;
  throw new Failure('Reply interrupted. Partial text may be incomplete.');
}
// task: {stopped, req}. Setting stopped and destroying req cancels the call.
async function chat(p,key,q,task,delta){
  const check=()=>{if(task.stopped)throw new Failure('Stopped')};
  if(p==='Ollama'&&!has(JSON.parse(await models(p,key)).ids,q.model))throw new Failure('Choose an installed local model. No cloud fallback.');
  const body=buildBody(p,q),probe=q.maxTokens===32||q.agentTurn;
  if(p==='Anthropic'&&!body.max_tokens){
    check();
    if(!/^[a-zA-Z0-9_-]+$/.test(q.model))throw new Failure('Invalid model ID');
    const info=await request('https://api.anthropic.com/v1/models/'+q.model,{headers:headers(p,key,true),onRequest:r=>task.req=r});
    if(info.statusCode!==200){info.resume();throw httpFail(p,info.statusCode)}
    const limit=JSON.parse(await read(info,1<<20)).max_tokens;
    if(!Number.isSafeInteger(limit)||limit<1)throw new Failure('Claude model output limit unavailable. Refresh models and retry.');
    body.max_tokens=limit;
  }
  if(!probe)body.stream=true;
  const timeout=p==='Ollama'&&q.localTimeout?Math.max(30,Math.min(1800,q.localTimeout))*1000:120000;
  for(let i=0;i<2;i++){
    check();
    const res=await request(p==='Ollama'?key+'/v1/chat/completions':endpoint(p,false),{method:'POST',headers:headers(p,key,false),body,timeout,onRequest:r=>task.req=r});
    check();
    if(res.statusCode!==200){
      if(!probe&&p!=='Ollama'&&i===0&&await rejectsStream(res)){delete body.stream;continue}
      res.resume();throw httpFail(p,res.statusCode);
    }
    let text;
    if(/text\/event-stream/i.test(res.headers['content-type']||''))text=await stream(res,d=>{check();delta(d)});
    else{
      const r=JSON.parse(await read(res,2097152));
      text=p==='Anthropic'?r.content.map(c=>c.text||'').join(''):r.choices[0].message.content||'';
      if(q.agentTurn&&text.trim()){check();return JSON.stringify({reply13:text,usage:r.usage})}
    }
    check();
    if(!text.trim())throw new Failure('The model returned an empty response.');
    return text;
  }
  throw new Failure('No response.');
}
const ART='gpt-image-2.6-sunburst';
async function artModels(key){
  const res=await request(endpoint('OpenAI',true),{headers:headers('OpenAI',key,true)});
  if(res.statusCode!==200){res.resume();throw httpFail('OpenAI',res.statusCode)}
  return JSON.stringify(JSON.parse(await read(res,4e6)).data.map(r=>r.id).filter(id=>id===ART));
}
async function generate(q,key){
  if(q.model!==ART||!String(q.prompt||'').trim()||q.prompt.length>4000||!/^[1-9]\d{0,8}x[1-9]\d{0,8}$/.test(q.size))throw new Error('request');
  const res=await request('https://api.openai.com/v1/images/generations',{method:'POST',timeout:150000,headers:headers('OpenAI',key),body:{model:q.model,prompt:q.prompt,size:q.size,quality:'medium',output_format:'png'}});
  const s=res.statusCode;
  if(s!==200){res.resume();throw new Failure(`Image request failed (HTTP ${s}). `+(s===400||s===422?'Check the model, prompt and size. Try a listed size.':s===429?'Check your quota or rate limit.':'Check model access and billing.'))}
  return JSON.parse(await read(res,12e6)).data[0].b64_json;
}
module.exports={Failure,endpoint,ollamaAddress,request,read,models,chat,artModels,generate};
