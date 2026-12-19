(() => {
 if(window !== top || location.href !== 'https://guild.example/mobile.html') return;
 window.addEventListener('DOMContentLoaded',()=>{
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>chrome.webview.postMessage(JSON.parse(e.data));
   chrome.webview.addEventListener('message',e=>channel.port1.postMessage(JSON.stringify(e.data)));
   window.dispatchEvent(new MessageEvent('message',{data:'mobile',ports:[channel.port2]}));
   document.querySelector('footer').textContent='GuildSwarmAI   ·   Windows preview   ·   0.3.0';
   const style=document.createElement('style');
   style.textContent=`
   body{grid-template-columns:158px minmax(0,1fr);grid-template-rows:60px minmax(0,1fr) 22px}
   nav{padding:14px 10px;gap:6px;justify-content:flex-start}
   nav button{flex:none;text-align:left;padding:0 12px;font-size:14px}
   nav span{display:inline-block;width:32px;vertical-align:middle}
   main{width:min(100%,1120px);margin:auto;height:100%}
   header{padding:0 24px}button:hover{filter:brightness(1.18);outline:1px solid #598b86}
   dialog{max-width:min(720px,90vw)}#log{padding:20px 24px}
   `;
   document.head.append(style);
   document.addEventListener('keydown',e=>{
     if(e.ctrlKey&&e.key==='Enter'&&e.target.id==='prompt'&&!e.repeat){
       e.preventDefault();document.querySelector('#send')?.click();
     }
   });
 });
})();