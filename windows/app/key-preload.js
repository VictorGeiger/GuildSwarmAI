'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('keyDialog',{init:()=>ipcRenderer.invoke('key-init'),done:(action,value)=>ipcRenderer.send('key-done',action,value)});
