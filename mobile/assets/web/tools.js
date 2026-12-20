'use strict';
let dictation=null;
function voiceVolume(low){
 if(master&&innAudio)master.gain.setTargetAtTime(low ? .035 : .32,innAudio.currentTime,low ? .04 : .18);
}
function stopVoice(cancel=true){
 const s=dictation;if(!s)return;
 dictation=null;
 if(cancel)native('silence').catch(()=>{});
 s.button.setAttribute('aria-pressed','false');
 s.button.setAttribute('aria-label','Start dictation');
 s.badge.remove();
 voiceVolume(false);
}
function mountMic(input){
 const b=document.createElement('button');
 b.type='button';b.className='mic';b.setAttribute('aria-label','Start dictation');
 b.setAttribute('aria-pressed','false');
 b.innerHTML='<svg width="21" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0014 0v-2M12 19v4M8 23h8"/></svg>';
 if(input.id==='topic')$('#join').before(b);else input.after(b);
 b.onclick=()=>{
  if(!dictation)return listen(false);
  dictation.badge.textContent='Finishing…';
  native('pauseSpeech').catch(()=>stopVoice());
 };
 input.addEventListener('beforeinput',()=>stopVoice());
 async function listen(system){
  if(!input.isConnected||document.hidden||dictation)return;
  const left=input.value.slice(0,input.selectionEnd),right=input.value.slice(input.selectionEnd);
  const badge=document.createElement('small');badge.className='listening';badge.role='status';
  badge.textContent=system?'Listening · Android service':'Listening · on device';
  document.body.append(badge);
  const s=dictation={button:b,badge};
  quietEffects();
  b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Pause dictation');
  voiceVolume(true);
  function partial(words){
   if(!words||dictation!==s||!input.isConnected)return;
   const gap=left&&!/\s$/.test(left)&&!/^\s|^[.,!?]/.test(words)?' ':'';
   const suffix=right&&/^\w/.test(right)?' ':'';
   const available=input.maxLength-left.length-right.length;
   const chunk=(gap+words+suffix).slice(0,Math.max(0,available));
   input.value=left+chunk+right;
   const at=left.length+chunk.length;
   input.setSelectionRange(at,at);
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.scrollTop=input.scrollHeight;
  }
  try{
   const result=await native('listen',{system},partial);
   partial(result);
  }catch(e){
   if(dictation!==s)return;
   if(e.message==='LOCAL_UNAVAILABLE'){
    stopVoice(false);
    sheet('Use Android speech?','<p>Local recognition is unavailable. Your Android speech service may send audio online. Only continue if you agree for this recording.</p><button type="button" id="voiceOnce" class="primary">Use once</button>');
    $('#voiceOnce').onclick=()=>{modal.close();listen(true)};
   }else say(e.message);
  }finally{if(dictation===s)stopVoice(false)}
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
document.addEventListener('pointerdown',e=>{
 if(dictation&&!dictation.button.contains(e.target))stopVoice();
},true);
