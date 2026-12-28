'use strict';
const updateSettings=(()=>{
 const day=86400000,pc=location.protocol==='guild:', key='update.prefs.1';
 let prefs={auto:true,experimental:pc},candidate,busy=false;
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)))}catch{}
 function persist(){localStorage.setItem(key,JSON.stringify(prefs))}
 const idle=()=>!run&&!social&&!modal.open&&!document.hidden;
 function show(){
  if(!candidate||!idle()||busy)return;
  const next=candidate;
  sheet('Update available',`<div class="card"><h3>GuildSwarmAI ${escapeHTML(next.version)}${next.experimental?' · Experimental':''}</h3><p>${escapeHTML(next.notes)}</p><p>We’ll verify the download, save a private recovery copy and ask before opening the installer. Keep a separate backup too.</p></div><button type="button" class="primary" id="upgrade">Update now</button> <button type="button" id="later">Later · 24h</button> <button type="button" id="skip">Skip version</button>`);
  candidate=null;
  $('#later').onclick=()=>{prefs.later=Date.now()+day;persist();modal.close()};
  $('#skip').onclick=()=>{prefs.skip=next.sha256;persist();modal.close()};
  $('#upgrade').onclick=async()=>{
   modal.close();busy=true;say('Downloading and verifying update…');
   try{
    await native('updateDownload',{sha256:next.sha256});
    if(!idle()){candidate=next;return}
    confirmAction('Verified '+next.version+'. Back up all projects and open the installer? '+(pc?'GuildSwarmAI will close.':'Android may ask you to allow installation from this app.'),async()=>{
     if(run||social)return say('Finish the session before updating.');
     busy=true;
     try{
      const backup=JSON.stringify(db);
      if(new Blob([backup]).size>16777216)throw Error('Recovery backup exceeds 16 MiB. Update stopped.');
      await native('updateInstall',{sha256:next.sha256,backup});
     }catch(e){say(e.message)}finally{busy=false}
    });
   }catch(e){say(e.message)}finally{busy=false}
  };
 }
 async function check(manual){
  if(busy||!port||!conn||run||social)return manual&&say('Finish your session and try again.');
  busy=true;
  try{
   if(manual)say('Checking GitHub Releases…');
   const next=JSON.parse(await native('updateCheck',{experimental:prefs.experimental}));
   prefs.last=Date.now();persist();
   if(pc&&next?.status){
    candidate=null;
    if(manual)say(({disabled:'Enable experimental releases to check Windows updates.',missing:'Windows '+next.version+' is available without signed update metadata. See GitHub Releases.',invalid:'Invalid update signature or manifest. Installation blocked.'})[next.status]);
    return
   }
   candidate=next&&(manual||next.sha256!==prefs.skip)?next:null;
   if(manual&&!next)say(pc?'Windows is up to date.':'No newer signed release on this channel.');
  }catch(e){if(manual)say(e.message)}
  finally{busy=false;show()}
 }
 function poll(){
  if(!idle()||busy)return;
  if(candidate)return show();
  if(prefs.auto&&Date.now()>(prefs.later||0)&&Date.now()-(prefs.attempt||0)>=day&&port&&conn){
   prefs.attempt=Date.now();persist();check(false);
  }
 }
 setTimeout(poll,4500);setInterval(poll,60000);
 document.addEventListener('visibilitychange',poll);
 return function(){
  const box=document.createElement('div');box.className='card';
  box.innerHTML=`<h2>Updates</h2><small>GitHub Releases · ${prefs.last?'Checked '+new Date(prefs.last).toLocaleDateString():'No successful check yet'}</small>
   <label><input type="checkbox" id="autoUpdate" ${prefs.auto?'checked':''}> Check at startup and daily while active</label>
   <label><input type="checkbox" id="expUpdate" ${prefs.experimental?'checked':''}> Include experimental releases</label>
   ${pc?'<a style="color:inherit" href="https://github.com/VictorGeiger/GuildSwarmAI/releases">GitHub Releases ↗</a><br>':''}<button id="checkUpdate">Check now</button> <button id="recoverUpdate">Recover pre-update backup</button>`;
  $('#content').append(box);
  $('#autoUpdate').onchange=e=>{prefs.auto=e.target.checked;persist()};
  $('#expUpdate').onchange=e=>{prefs.experimental=e.target.checked;candidate=null;persist()};
  $('#checkUpdate').onclick=()=>check(true);
  $('#recoverUpdate').onclick=async()=>{
   if(run||social)return say('Finish the session first.');
   try{
    const v=validate(JSON.parse(await native('updateRecovery')));
    confirmAction('Replace all projects with the last pre-update backup? Newer changes will be lost.',()=>{
     if(run||social)return;
     leaveInn(true);clearAccess13(v);db=v;upgradeGuild(db);notice='';save(()=>say('Recovery complete'));
    });
   }catch(e){say(e.message)}
  };
 };
})();
