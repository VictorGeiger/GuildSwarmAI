'use strict';
const $=id=>document.getElementById(id);
keyDialog.init().then(d=>{
  document.title=$('title').textContent=d.title;$('note').textContent=d.note;$('value').type=d.local?'text':'password';
  $('value').placeholder=d.placeholder;$('value').value=d.value;$('remove').hidden=!d.saved;$('value').focus();$('value').select();
  document.querySelector('form').onsubmit=e=>{
    e.preventDefault();const v=$('value').value.trim();
    if(!v){$('error').textContent='Nothing entered yet.';return}
    if(d.local&&!new RegExp(d.pattern).test(v.toLowerCase().replace(/\/$/,''))){$('error').textContent='Use http://localhost:11434, or an https://….ts.net address.';return}
    keyDialog.done('save',v);
  };
});
$('cancel').onclick=()=>keyDialog.done('cancel');$('remove').onclick=()=>keyDialog.done('remove');
addEventListener('keydown',e=>{if(e.key==='Escape')keyDialog.done('cancel')});
