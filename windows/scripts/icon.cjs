// Draws the GuildSwarmAI sigil at each icon size. Run by prepare.mjs through Electron.
const {app, BrowserWindow} = require('electron'), fs = require('fs'), path = require('path');
const [svg, out] = process.argv.slice(-2);
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({show: false});
  await w.loadURL('about:blank');
  const s = fs.readFileSync(svg).toString('base64');
  for (const n of [16, 24, 32, 48, 64, 128, 256]) {
    const u = await w.webContents.executeJavaScript(`(async()=>{const i=new Image();i.src='data:image/svg+xml;base64,${s}';await i.decode();
      const c=document.createElement('canvas');c.width=c.height=${n};const x=c.getContext('2d');
      x.fillStyle='#0b2225';x.beginPath();x.roundRect(0,0,${n},${n},${n}*.2);x.fill();
      const p=${n}*.08;x.drawImage(i,p,p,${n}-2*p,${n}-2*p);return c.toDataURL()})()`);
    fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  }
  app.quit();
}).catch(e => { console.log(e); app.exit(1); });
