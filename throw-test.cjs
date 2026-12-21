const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={};vm.runInNewContext(fs.readFileSync('mobile/assets/web/play.js','utf8'),env);
for(const pad of [6,23])for(const vx of [-285,0,285])for(const fps of [20,60,120]){
 const obj={x:128,y:45,pad,height:pad*1.8,vx,vy:-125,air:true,hits:0,floor:99};
 let sounds=0;
 for(let i=0;i<fps*4;i++){
  env.advanceThrow(obj,1/fps,()=>sounds++);
  assert(obj.x>=pad&&obj.x<=256-pad&&obj.y<=99&&obj.y>=obj.height);
 }
 assert.equal(sounds,1);assert.equal(obj.hits,3);assert(!obj.air);
}
console.log('PASS 18 throw simulations • bounds, gravity, two bounces and single impact cue');
