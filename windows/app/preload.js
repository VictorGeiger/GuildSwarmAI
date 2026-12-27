'use strict';
const {ipcRenderer}=require('electron');
// Hand the page the same message port the Android app gives it. Main frame only.
if(process.isMainFrame)window.addEventListener('load',()=>{
  const {port1,port2}=new MessageChannel();
  port1.onmessage=e=>ipcRenderer.send('bridge',String(e.data));
  ipcRenderer.on('bridge',(_e,m)=>port1.postMessage(m));
  window.postMessage('mobile',location.origin,[port2]);
});
