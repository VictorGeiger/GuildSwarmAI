'use strict';
// Hand-drawn 16-unit silhouettes share the same ink as the active tab.
const guildGlyphs={
 Station:'M1 7 8 1 15 7H13V14H10V10H6V14H3V7Z M5 6H11M8 4V8',
 Chat:'M2 2H14V11H8L4 14V11H2Z M5 5H11M5 8H9',
 Crew:'M6 2H10V7H6Z M4 14V11L6 9H10L12 11V14Z M2 5V8H3M14 5V8H13M1 13V10M15 13V10',
 Tasks:'M5 3H2V14H14V3H11 M6 2H10V4H6Z M5 9L7 11L11 7',
 Notes:'M2 2H6L8 4 10 2H14V12H10L8 14 6 12H2Z M8 4V14',
 Lounge:'M2 5H11V14H2Z M11 6H14V10L11 11M5 8V11M8 8V11M2 5V3H5V2H8V3H11V5'
};
function tabArt(){
 for(const b of document.querySelectorAll('nav [data-view]')){
  const path=guildGlyphs[b.dataset.view];if(!path)continue;
  b.firstElementChild.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 }
}
function crewChip(btn,a){
 const icon=document.createElement('canvas');icon.width=icon.height=96;icon.className='crewChip';btn.prepend(icon);
 icon.redraw=()=>{const g=icon.getContext('2d');g.clearRect(0,0,96,96);drawCompanion(g,hallStyle(),skin(a),0,0,96,0,chosenLook(a))};
 icon.redraw()
}
function displayOptions(){
 const target=$('#artLocal')?.closest('label');if(!target)return;
 for(const [k,title,opts] of [
  ['uiSounds','Interface sounds',[['on','On'],['off','Off']]],
  ['quality','Guild graphics',[['auto','Automatic'],['high','High'],['balanced','Balanced'],['low','Low · battery saver']]],
  ['ambient','Guild ambience · all themes',[['on','On'],['off','Off']]],
  ['names','Name cards',[['auto','Fade after activity'],['always','Always visible'],['selected','Selected only'],['off','Hidden']]],
  ['motion','Guild motion',[['system','Follow device'],['reduce','Reduced']]]
 ]){
  const el=document.createElement('label'),field=document.createElement('select');
  el.textContent=title;field.id='guild-'+k;el.append(field);target.before(el);
  for(const [v,t] of opts)field.add(new Option(t,v));
  field.value=localStorage.getItem('guild.'+k)||opts[0][0];
  field.onchange=()=>{localStorage.setItem('guild.'+k,field.value);document.body.classList.toggle('noMotion14',localStorage.getItem('guild.motion')==='reduce');room?.contentWindow?.refreshGraphics?.()}
 }
}
let uiVoices=0;
function playGuildButton(c,b,base){
 if(c.state!=='running'||uiVoices>=4||localStorage.getItem('guild.uiSounds')==='off')return;
 const cancel=b.matches('#cancel,[data-close]')||/^(close|cancel|back|deny)$/i.test(b.textContent.trim());
 const submit=b.type==='submit'||b.classList.contains('primary');
 const nav=b.matches('nav button'),switching=b.matches('summary,select,input');
 const notes=cancel?[1.15,.78]:submit?[1,1.5]:nav?[.84]:switching?[1.38]:[.55];
 const pitch=base*(.975+Math.random()*.05);
 notes.forEach((ratio,i)=>{
  if(uiVoices>=4)return;
  const start=c.currentTime+i*.072,duration=nav?.05:submit||cancel?.16:.08;
  const osc=c.createOscillator(),gain=c.createGain();osc.type=submit?'sine':'triangle';
  osc.frequency.setValueAtTime(ratio*pitch,start);
  osc.frequency.exponentialRampToValueAtTime(ratio*pitch*(notes.length>1?.98:.49),start+duration);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.042,start+.005);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  osc.connect(gain).connect(c.destination);osc.onended=()=>{uiVoices--;osc.disconnect();gain.disconnect()};
  uiVoices++;osc.start(start);osc.stop(start+duration+.005)
 })
}
document.body.classList.toggle('noMotion14',localStorage.getItem('guild.motion')==='reduce');
