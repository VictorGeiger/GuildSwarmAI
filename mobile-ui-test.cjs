'use strict';
// Run with node mobile-ui-test.cjs using Playwright and a local Chromium.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const path = require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 try {
  const page=await browser.newPage({isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*', async route=>{
    const url=new URL(route.request().url());
    if (url.pathname==='/room.html') return route.fulfill({contentType:'text/html',body:'Station test'});
    const file=path.join(__dirname,'mobile/assets/web',url.pathname);
    if (url.hostname==='localhost'&&require('fs').existsSync(file)) return route.fulfill({path:file});
    await route.abort();
  });
  await page.goto('http://localhost/mobile.html');
  await page.waitForSelector('#space',{timeout:4000});
  const widths=[[412,845],[320,540],[384,388],[846,372],[792,308],[815,204],[815,142]];
  for (const [width,height] of widths){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>go('Station'));
   const bounds=async selector=>page.locator(selector).boundingBox();
   const station=await bounds('#space'), tabs=await bounds('nav');
   const strip=await bounds("#stationRoster");
   if(height>=246){const header=await bounds("header");assert(header.y>=0 && header.y+header.height<=station.y+1);}
   assert(station.y+station.height<=strip.y+1 && strip.y+strip.height<=height);
   assert(strip.x>=tabs.x+tabs.width || strip.y+strip.height<=tabs.y+1);
   assert(station.width>0 && station.height>0 && station.y+station.height<=height);
   assert(tabs.y+tabs.height<=height && tabs.x+tabs.width<=width);
   assert(station.x>=tabs.x+tabs.width || station.y+station.height<=tabs.y);
   await page.evaluate(()=>go('Chat'));
   await page.locator('#prompt').focus();
   const send=await bounds('#send');
   assert(send.y>=0 && send.y+send.height<=height && send.x+send.width<=width);
   const result=await page.evaluate(()=>{
    const long='0123456789'.repeat(40);
    const reply=['### Summary','**Hello**','|A|B|C|D|E|F|G|H|I|','|-|-|-|-|-|-|-|-|-|','|1|2|3|4|5|6|7|8|9|','','~~~js','<img src=x>'+long,'~~~','<script>alert(1)</script>','![a](https://example.org)','[b](javascript:alert(1))','<svg onload="alert(1)"></svg>','~~removed~~'].join('\n');
    const log=document.querySelector('#log');
    log.innerHTML='<article><div class="text">'+renderReply(reply)+'</div></article>';
    const pre=log.querySelector('pre'), table=log.querySelector('.table-scroll');
    return {title:log.querySelector('h3')?.textContent,strong:log.querySelector('strong')?.textContent,
      unsafe:!!log.querySelector('script,svg,img,iframe,object')||[...log.querySelectorAll('a')].some(a=>a.href!=='https://example.org/'),wide:log.scrollWidth>log.clientWidth+1,
      code:pre.textContent.includes('<img src=x>'+long)&&pre.scrollWidth>pre.clientWidth,
      table:table.scrollWidth>table.clientWidth && table.querySelectorAll('td').length===9,
      screen:document.body.scrollWidth>innerWidth,logHeight:log.clientHeight};
   });
   assert(result.logHeight>0,JSON.stringify({width,height,result}));
   delete result.logHeight;
   assert.deepEqual(result,{title:'Summary',strong:'Hello',unsafe:false,wide:false,code:true,table:true,screen:false});
   console.log('PASS',width,height);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
