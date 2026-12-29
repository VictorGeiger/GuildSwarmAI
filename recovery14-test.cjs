'use strict';
// No network, provider credentials, or file writes. Clone checkpoints between
// attempts to exercise the same value semantics as IndexedDB and Review & resume.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('mobile/assets/web/agents13.js','utf8');
const beta=fs.readFileSync('mobile/assets/web/beta.js','utf8');
const tool=(tool,args)=>JSON.stringify({tool,args});
const search=tool('web.search',{query:'tablets'});
const page='<a class="result__a" href="https://example.com/">Test</a>';
function fixture({text='research',models=[],responses=[],service='duck',fallback=false,token='',free=false}={}){
 const db={crew:['Nova','Scout','Quill'].map(name=>({id:name.toLowerCase(),name})),folderName:'test',folderWrite:true};
 const route={provider:'Ollama',model:'mock'};
 const run={},calls=[],prompts=[],t={messages:[{text}],checkpoint:{brief:0,calls:1,mode:'nova'}};
 let now=10000;
 const ctx={URL,Date:class extends Date{static now(){return now}},db,run,document:{getElementById:()=>null},view:'Chat',modeName:()=> 'Solo',save(){},signal(){},uid:()=>42,$:()=>null,
  resolveAgent:()=>route,askFolder:async(...args)=>{prompts.push(args);return 'yes'},
  native:async(op,params)=>{
   calls.push({op,params:structuredClone(params)});
   if(op==='chat'){
    const reply13=models.shift();if(reply13 instanceof Error)throw reply13;
    assert.equal(typeof reply13,'string','unexpected chat call');
    return JSON.stringify({reply13,usage:{cost:0.01}});
   }
   if(op==='folderWrite')return '{}';
   assert.equal(op,'research');
   const value=responses.shift();if(value instanceof Error)throw value;
   assert.equal(typeof value,'string','unexpected search call');return value;
  }};
 vm.runInNewContext(src+'\n'+beta.slice(beta.indexOf('function backupJSON14'),beta.indexOf('function validate('))+';globalThis.api={backupJSON14,agentTurn13,registry13,grants13}',ctx);
 const {agentTurn13,registry13,grants13,backupJSON14}=ctx.api;
 const g={roles:new Map(db.crew.map(a=>[a.id,[...registry13.keys()]])),service,limit:24,fallback,token,free};
 grants13.set(db,g);
 const attempt=()=>{
  t.checkpoint=structuredClone(t.checkpoint);
  return agentTurn13(run,t.checkpoint,t,db.crew[0],{...route,system:'test',messages:[{role:'user',content:text}]});
 };
 return {attempt,calls,prompts,t,g,ctx,backup:()=>backupJSON14(t),advance:ms=>now+=ms};
}
(async()=>{
 for(const [error,pattern] of [['401 0',/HTTP 401 · Check your Jina key/],['402 0',/credit balance/],['403 0',/HTTP 403 · Check your Jina key/],['503 8',/HTTP 503 · Service unavailable. Retry after 8s/],['TIMEOUT',/Timed out/],['NETWORK',/Connection failed/]]){
  const f=fixture({models:[search],service:'search',free:true,token:'dummy-key',responses:[Error('RESEARCH '+error)]});
  f.ctx.askFolder=async title=>title.includes('Try Duck')?'other':'yes';
  await assert.rejects(f.attempt(),e=>pattern.test(e.message)&&!e.message.includes('Rate limited'));
  assert(!JSON.stringify(f.t).includes('dummy-key'));
 }
 const text='Delegate to Scout to search the web for tablets. Then delegate to Quill to write the report. Save it in the project folder.';
 const read=tool('web.fetch',{url:'https://example.com/'}),write=tool('fs.write',{name:'report.md',text:'Evidence'});
 const f=fixture({text,models:[search,read,'Scout result',write,Error('Provider HTTP 429'),'Saved','Finished'],responses:[page,Error('RESEARCH 429 12'),'page contents']});
 await assert.rejects(f.attempt(),/Scout · web.fetch · Jina Reader HTTP 429 · Rate limited. Retry after 12s/);
 assert(!f.backup().includes('checkpoint'));
 await assert.rejects(f.attempt(),/Retry after 12s/);
 assert.equal(f.calls.length,4);
 f.advance(12000);
 await assert.rejects(f.attempt(),/Provider HTTP 429/);
 assert.equal(f.t.checkpoint.tool14.completed.join(),'scout');
 assert.match(await f.attempt(),/Created test . report.md/);
 assert.equal(f.calls.filter(x=>x.op==='folderWrite').length,1);
 assert.equal(f.calls.filter(x=>x.op==='chat').length,7);
 assert.equal(f.t.checkpoint.calls,7);
 assert.equal(f.t.checkpoint.tool14.spent.toFixed(2),'0.06');
 assert.deepEqual(f.calls.filter(x=>x.op==='research').map(x=>x.params.route),['duck','read','read']);
 assert.equal(f.prompts.filter(x=>x[0].includes('Delegate')).length,2);
 assert.equal(f.prompts.filter(x=>x[0].includes('Create')).length,1);
 assert(f.calls.at(-1).params.messages.some(x=>x.content.includes('Scout result')));
 const alt=fixture({models:[search,'ok'],service:'search',token:'dummy-key',fallback:true,responses:[Error('RESEARCH 429 60'),page]});
 assert.equal(await alt.attempt(),'ok');
 assert.deepEqual(alt.calls.filter(x=>x.op==='research').map(x=>x.params.token),['dummy-key','']);
 const fail=fixture({models:[search],fallback:true,token:'dummy-key',responses:[Error('RESEARCH 503 0'),Error('RESEARCH 401 0')]});
 await assert.rejects(fail.attempt(),/DuckDuckGo HTTP 503.*Jina Search HTTP 401/);
 assert.equal(fail.calls.length,3);
 const off=fixture({models:[search,'ok'],responses:[page]});
 off.g.roles.set('nova',['web.fetch']);
 assert.equal(await off.attempt(),'ok');assert.match(off.prompts[0][0],/Nova · web.search/);
 assert.equal(off.prompts[0][2],'Enable once');
 const bad=fixture({models:[tool('mystery.skill',{})]});
 await assert.rejects(bad.attempt(),/Nova · Unknown skill mystery.skill/);
 assert.equal(bad.prompts.length,0);
 const guarded=fixture({models:[write]});
 const nat=guarded.ctx.native;
 guarded.ctx.native=async(op,p)=>{if(op==='folderWrite')throw Error('interrupted');return nat(op,p)};
 await assert.rejects(guarded.attempt(),/interrupted/);
 await assert.rejects(guarded.attempt(),/may have completed/);
 console.log('PASS M-307 and M-308 · status, cooldown, fallback, permissions, backup and interrupted Nova → Scout → Quill');
})().catch(e=>{console.error(e);process.exitCode=1});
