const assert=require('node:assert/strict');
module.exports=async function verifyStore(p){
 const snapshot=await p.evaluate(()=>new Promise((resolve,reject)=>{
  const store=conn.transaction('state').objectStore('state');
  const keys=store.getAllKeys(),values=store.getAll();
  store.transaction.onerror=()=>reject(store.transaction.error);
  store.transaction.oncomplete=()=>resolve({keys:keys.result,values:values.result,current:db});
 }));
 const {others=[],...first}=snapshot.current;
 const records=new Map([['manifest',[first,...others].map(w=>w.workspaceId)]]);
 for(const {files=[],...w} of [first,...others]){
  assert(w.workspaceId);assert(!records.has('project/'+w.workspaceId));
  records.set('project/'+w.workspaceId,w);records.set('files/'+w.workspaceId,files);
 }
 assert.deepEqual(new Map(snapshot.keys.map((k,i)=>[k,snapshot.values[i]])),records);
}
