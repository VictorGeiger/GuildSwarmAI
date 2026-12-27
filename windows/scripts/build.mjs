// Builds dist/GuildSwarmAI-win32-x64 (the app) and dist/GuildSwarmAI-Setup.exe (the installer).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {packager} from '@electron/packager';
import zipBin from '7zip-bin';
import {ROOT, BUILD, APP, download, prepare} from './prepare.mjs';

const DIST = path.join(ROOT, 'dist'), VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'upstream.json'))).version;
const NSIS_URL = 'https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z';
const NSIS_SHA256 = '9877df902530f96357d13a7a31ae2b9df67f48b11ffc9a1700a7c961574ec5fa';

await prepare();
const [out] = await packager({
  dir: APP, out: DIST, name: 'GuildSwarmAI', platform: 'win32', arch: 'x64', electronVersion: '45.8.2',
  icon: path.join(BUILD, 'icon.ico'), asar: true, prune: false, overwrite: true, appVersion: VERSION,
  win32metadata: {CompanyName: 'Personal build', FileDescription: 'GuildSwarmAI (unofficial PC build)', ProductName: 'GuildSwarmAI'},
});
for (const f of fs.readdirSync(path.join(out, 'locales'))) if (!f.startsWith('en-')) fs.rmSync(path.join(out, 'locales', f));

// The uninstaller deletes exactly the files we installed, and nothing else.
const files = [], dirs = [];
(function walk(dir, target) {
  for (const d of fs.readdirSync(dir, {withFileTypes: true})) {
    const t = `${target}\\${d.name}`;
    if (d.isDirectory()) { dirs.push(`RMDir "${t}"`); walk(path.join(dir, d.name), t); }
    else files.push(`Delete "${t}"`);
  }
})(out, '$INSTDIR');
const remove = path.join(BUILD, 'remove.nsh');
fs.writeFileSync(remove, [...files, ...dirs.reverse()].join('\n') + '\n');

const archive = path.join(BUILD, 'nsis.7z'), nsis = path.join(BUILD, 'nsis');
await download(NSIS_URL, archive);
if (crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex') !== NSIS_SHA256) throw new Error('NSIS download is damaged. Delete build/nsis.7z and try again.');
if (process.platform !== 'win32') fs.chmodSync(zipBin.path7za, 0o755);
if (!fs.existsSync(nsis)) execFileSync(zipBin.path7za, ['x', '-y', `-o${nsis}`, archive], {stdio: 'ignore'});
const makensis = path.join(nsis, {win32: 'Bin/makensis.exe', darwin: 'mac/makensis', linux: 'linux/makensis'}[process.platform]);
if (process.platform !== 'win32') fs.chmodSync(makensis, 0o755);

const setup = path.join(DIST, 'GuildSwarmAI-Setup.exe');
console.log('Compressing the installer. This takes a few minutes.');
execFileSync(makensis, ['-V2', `-DVERSION=${VERSION}`, `-DOUT=${setup}`, `-DICON=${path.join(BUILD, 'icon.ico')}`, `-DFILES=${path.join(out, '*')}`, `-DREMOVE=${remove}`, path.join(ROOT, 'scripts/setup.nsi')],
  {stdio: 'inherit', env: {...process.env, NSISDIR: nsis}});
console.log('Done:', setup);
