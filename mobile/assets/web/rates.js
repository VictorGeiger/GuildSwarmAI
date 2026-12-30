// USD per million standard text tokens, input/output. Third field denotes a free tier.
const priceDate='2026-12-20';
const prices={
 OpenAI:{'gpt-4o-mini':[.15,.6],'gpt-4.1-mini':[.4,1.6],'gpt-4.1':[2,8]},
 Anthropic:{'claude-haiku-4-5':[1,5],'claude-sonnet-4-5':[3,15],'claude-sonnet-4-6':[3,15],'claude-opus-4-5':[5,25]},
 Gemini:{'gemini-2.5-flash-lite':[.1,.4,true],'gemini-3.1-flash-lite':[.25,1.5,true],'gemini-2.5-flash':[.3,2.5,true]},
 DeepSeek:{'deepseek-flash':[.3,1.2],'deepseek-v4-pro':[1.32,3.96]},
 Grok:{},'Ollama Cloud':{},Ollama:{},OpenRouter:{}
};
let routerDate,testingModel=false;
const openRates={
 'gpt-4.1-mini-2025-04-14':'gpt-4.1-mini','gpt-4.1-2025-04-14':'gpt-4.1',
 'gpt-5.2-pro-2025-12-11':'gpt-5.2-pro','gpt-5.4-2026-03-05':'gpt-5.4'
};
Object.assign(prices.OpenAI,{'gpt-5.4':[2.5,15],'gpt-5.2-pro':[21,168],'gpt-4.1-nano':[.1,.4],'gpt-5-mini':[.25,2],'gpt-5-nano':[.05,.4]});
function canonicalPrice(p,id){return p==='OpenAI'&&Object.hasOwn(openRates,id)?openRates[id]:id}
function exampleCost(p,id){
 if(p==='Ollama'||(p==='OpenRouter'&&(/:free$/.test(id)||id==='openrouter/free')))return 0;
 const r=prices[p]?.[canonicalPrice(p,id)];
 return Array.isArray(r)?(2*r[0]+r[1])/20:null
}
function priceInfo(provider,id,short=false){
 if(provider==='Ollama')return 'Local PC · no API fee';
 const original=id;id=canonicalPrice(provider,id);
 const ref=prices[provider]||{};
 const rate=Object.hasOwn(ref,id)?ref[id]:null;
 const cost=([a,b])=>2*a+b;
 if(provider==='OpenRouter'&&(/:free$/.test(id)||id==='openrouter/free'))return 'Free only · limits apply';
 if(!rate)return 'Price unknown';
 const total=cost(rate);
 const paid=Object.values(ref).map(cost).filter(x=>x>0);
 const rank=Math.floor(3*paid.filter(x=>x<total).length/paid.length);
 const tier=total?['$ Low','$$ Medium','$$$ High'][rank]:'Free text';
 const estimate=' · ≈ $'+Number((total/20).toPrecision(4))+' / 100 requests';
 return short?tier+estimate:tier+' within '+provider+estimate+(original===id?'':' · based on '+id)+(rate[2]?' · Free tier offered':'')+
  ' · $'+Number(rate[0].toPrecision(6))+' in / $'+Number(rate[1].toPrecision(6))+' out per million tokens · '+(routerDate&&provider==='OpenRouter'?routerDate:provider==='OpenAI'?'OpenAI · 2026-12-25':provider==='DeepSeek'?'Peak uncached estimate · 2026-12-30':priceDate);
}
function priceControls(){
 const p=db.provider,input=$('#model');
 $('#reset').insertAdjacentHTML('afterend','<div class="row wrap"><button id="keys">Get API key ↗</button><button id="pricing">View pricing ↗</button></div><p id="price"></p><small>Ranked in thirds within this provider using known uncached text rates for 1,000 input and 500 output tokens. Check pricing for limits and extras.</small><p id="probeInfo"></p><button id="probe">Test selected model</button><p id="outcome" role="status"></p>');
 for(const kind of ['pricing','keys'])$('#'+kind).onclick=()=>native('link',{provider:p,kind}).catch(e=>say(e.message));
 const result=$('#outcome'),test=$('#probe');
 let revision=0;
 function update(){
  revision++;
  result.textContent='';
  $('#price').textContent=priceInfo(p,input.value.trim());
  $('#probeInfo').textContent=p+' · '+input.value.trim()+(p==='Ollama'?' · One local test, up to 32 tokens.':' · One “OK?” request, up to 32 output tokens. Uses quota and may cost money.');
 }
 input.addEventListener('input',update);
 $('#key').addEventListener('click',update);
 update();
 test.onclick=async()=>{
  const model=input.value.trim(),rev=revision;
  if(!model||/\s/.test(model))return say('Choose a model ID.');
  if(testingModel||run||social)return say('Finish the current request first.');
  testingModel=test.disabled=true;result.textContent='Testing…';
  try{
   const reply=await native('chat',{provider:p,model,system:'Reply OK',messages:[{role:'user',content:'OK?'}],maxTokens:32});
   if(rev===revision)result.textContent=reply.trim()?'Connected · text received':'No text returned';
  }catch(e){if(rev===revision)result.textContent='Test failed · '+e.message}
  finally{testingModel=test.disabled=false}
 };
}
