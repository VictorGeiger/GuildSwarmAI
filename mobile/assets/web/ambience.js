'use strict';
// Each environment combines two filtered noise bands with short, independently
// timed foreground sounds. Audio time keeps the ambience independent of FPS.
const climates={
 forest:{bands:[[420,.55,.038],[2100,.5,.009]],event:'birds',delay:14},
 spire:{bands:[[290,.8,.025],[1100,1.3,.009]],event:'crystal',delay:9},
 forge:{bands:[[122,.8,.058],[1450,.7,.014]],event:'embers',delay:1.6},
 snow:{bands:[[225,1.5,.048],[780,2,.016]],event:'gust',delay:6},
 sea:{bands:[[176,.72,.053],[510,1.2,.023]],event:'bubble',delay:3},
 flower:{bands:[[550,.8,.018],[3700,1.1,.009]],event:'bamboo',delay:7},
 gear:{bands:[[150,1,.043],[1050,2,.009]],event:'clock',delay:2},
 cosmos:{bands:[[96,2,.065],[330,3,.022]],event:'radio',delay:9}
};
let environment=null,noiseCache=null;
function airBuffer(ctx){
 if(noiseCache?.sampleRate===ctx.sampleRate)return noiseCache;
 const buf=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),samples=buf.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
 return noiseCache=buf
}
function stopAmbience(immediate=true){
 const old=environment;if(!old)return;
 environment=null;clearTimeout(old.timer);
 const {ctx,mix,sources}=old,now=ctx.currentTime;
 mix.gain.cancelScheduledValues(now);
 if(immediate)mix.disconnect();
 else mix.gain.setTargetAtTime(0,now,.09);
 for(const source of sources)source.stop(now+(immediate?0:.5));
}
function syncAmbience(){
 const climate=climates[kind];
 if(!audio||!active||document.hidden||graphics.ambient==='off'||!climate||audio.state==='closed'){
  stopAmbience();return
 }
 if(environment?.id===kind&&environment.ctx===audio)return;
 stopAmbience(false);
 const ctx=audio,mix=ctx.createGain(),now=ctx.currentTime;
 const env=environment={id:kind,ctx,mix,sources:new Set(),timer:null};
 mix.gain.value=0;mix.gain.setTargetAtTime(1,now,.25);mix.connect(ctx.destination);
 function track(source){
  env.sources.add(source);
  source.onended=()=>{env.sources.delete(source);source.disconnect();if(!env.sources.size)mix.disconnect()};
  return source
 }
 climate.bands.forEach(([hz,q,level],i)=>{
  const source=track(ctx.createBufferSource()),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
  source.buffer=airBuffer(ctx);source.loop=true;source.playbackRate.value=i?.92:1;
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
  volume.gain.value=level;
  const wave=track(ctx.createOscillator()),depth=ctx.createGain();
  wave.frequency.value=(kind==='sea'?.112:.057)+i*.047;depth.gain.value=level*.32;
  wave.connect(depth).connect(volume.gain);wave.start();
  source.connect(filter).connect(volume).connect(mix);source.start(now,i*2.3)
 });
 function cue(){
  if(environment!==env)return;
  if(ctx.state==='running'){
   const at=ctx.currentTime,pan=ctx.createStereoPanner?.()||ctx.createGain();
   if(pan.pan)pan.pan.value=Math.random()*1.3-.65;
   pan.connect(mix);
   function hit(offset,hz,to,length,level,noise=false,attack=.007){
    const t=at+offset,g=ctx.createGain(),src=track(noise?ctx.createBufferSource():ctx.createOscillator());
    let voice=src;
    if(noise){src.buffer=airBuffer(ctx);voice=ctx.createBiquadFilter();voice.type='bandpass';voice.Q.value=1.8;src.connect(voice)}
    voice.frequency.setValueAtTime(hz,t);voice.frequency.exponentialRampToValueAtTime(to,t+length);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(level,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+length);voice.connect(g).connect(pan);src.start(t);src.stop(t+length+.02)
   }
   const f=.9+.2*Math.random();
   switch(climate.event){
    case 'birds':hit(0,1760*f,2450*f,.16,.009);hit(.2,2020*f,1480*f,.18,.007);break;
    case 'crystal':hit(0,1243*f,1240*f,2,.006);hit(0,3021*f,3014*f,.9,.002);break;
    case 'embers':hit(0,3200,620,.11,.065,true);hit(.15*f,1450,340,.16,.044,true);break;
    case 'gust':hit(0,375*f,870,3.9,.044,true,1.5);break;
    case 'bubble':for(let i=0;i<3;i++)hit(i*.19*f,360*f+i*86,830+i*82,.115,.011);break;
    case 'bamboo':hit(0,702*f,512,.12,.014);hit(.12,535*f,412,.14,.009);hit(.2,2600,780,1,.025,true,.1);break;
    case 'clock':hit(0,2500,900,.086,.06,true);hit(1,1750,570,.1,.046,true);break;
    case 'radio':hit(0,910,360,1.5,.012,true,.32);hit(.2,762*f,765*f,.28,.004);break
   }
  }
  env.timer=setTimeout(cue,1000*climate.delay*(kind==='gear'?1:1+Math.random()*.8))
 }
 env.timer=setTimeout(cue,1200+Math.random()*1800)
}
