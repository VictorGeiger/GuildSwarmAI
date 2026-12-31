// Puts the complete app in build/app: our code, the original GuildSwarmAI
// interface (downloaded from GitHub at a fixed commit), pdf.js and the icon.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';

const require = createRequire(import.meta.url);
export const ROOT = path.resolve(import.meta.dirname, '..');
export const BUILD = path.join(ROOT, 'build');
export const APP = path.join(BUILD, 'app');
const {commit: COMMIT, version} = require('../upstream.json');

// The only changes made to the original interface: phone wording becomes PC wording.
const EDITS = [
  ['beta.js', 'Android connection unavailable.', 'App connection unavailable.'],
  ['beta.js', 'cannot execute code or control your phone', 'cannot execute code or control your PC'],
  ['beta.js', 'No API key. In Settings → GuildSwarm Bridge on your Windows PC, show the pairing QR and scan it with your phone. Alternatively save your private HTTPS .ts.net address in Settings → Ollama. Keep Funnel off. For 403 check the reverse proxy Host header and access rules.', 'No API key. Install Ollama on this PC and download a model. In Settings → Ollama, save the suggested address, http://localhost:11434.'],
  ['guild.js', 'Pair with GuildSwarm Bridge above or use a private Tailscale Serve address. Disable cloud models on the PC and keep Funnel off. ', 'Runs on this PC. Keep Ollama open while you chat. '],
  ['sources.js', 'Choose a folder exposed by Android Files. If a cloud service only offers files, use a synced local folder.', 'Choose a folder on this PC. For cloud files, use a synced local folder.'],
  ['sources.js', ' PDF text needs Android 15+.', ' Text PDFs work too.'],
];

export async function download(url, file) {
  if (fs.existsSync(file)) return;
  console.log('Downloading', url);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download failed (HTTP ${r.status}): ${url}`);
  fs.writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer()));
  fs.renameSync(file + '.part', file);
}

export async function prepare() {
  fs.mkdirSync(BUILD, {recursive: true});
  const tgz = `upstream-${COMMIT.slice(0, 8)}.tar.gz`, src = path.join(BUILD, `GuildSwarmAI-${COMMIT}`);
  await download(`https://github.com/VictorGeiger/GuildSwarmAI/archive/${COMMIT}.tar.gz`, path.join(BUILD, tgz));
  // tar ships with Windows 10 and later. Relative names avoid drive-letter trouble.
  if (!fs.existsSync(src)) execFileSync('tar', ['-xzf', tgz], {cwd: BUILD, stdio: 'inherit'});

  fs.rmSync(APP, {recursive: true, force: true});
  fs.cpSync(path.join(ROOT, 'app'), APP, {recursive: true});
  fs.copyFileSync(path.join(ROOT, "upstream.json"), path.join(APP, "upstream.json"));
  fs.cpSync(path.join(src, 'mobile/assets/web'), path.join(APP, 'web'), {recursive: true});
  // Use current Windows distribution notices (including the port credit), not stale
  // copies from the pinned Android interface snapshot. Preserve its notices as well.
  for (const f of ['LICENSE', 'NOTICES.md', 'ASSET-LICENSE.md', 'BRAND-POLICY.md']) fs.copyFileSync(path.join(ROOT, f), path.join(APP, f));
  fs.copyFileSync(path.join(src, 'LICENSE'), path.join(APP, 'ANDROID-SOURCE-LICENSE'));
  fs.copyFileSync(path.join(src, 'NOTICES.md'), path.join(APP, 'ANDROID-SOURCE-NOTICES.md'));
  if (!fs.readFileSync(path.join(APP, 'web/mobile.html'), 'utf8').includes('GuildSwarmAI · '+version+'</footer>')) throw new Error('Interface version mismatch');
  for (const [f, from, to] of EDITS) {
    const p = path.join(APP, 'web', f), s = fs.readFileSync(p, 'utf8');
    if (s.split(from).length !== 2) throw new Error(`${f} has changed upstream. Update this edit in scripts/prepare.mjs: "${from.slice(0, 50)}…"`);
    fs.writeFileSync(p, s.replace(from, () => to));
  }

  for(const packageName of ['node-forge','qrcode-generator']) {
    const source = path.join(ROOT,'node_modules',packageName);
    const dest = path.join(APP,'node_modules',packageName);
    for(const file of (packageName==='node-forge'?['lib','LICENSE','package.json']:['dist','README.md','package.json']))
      fs.cpSync(path.join(source,file),path.join(dest,file),{recursive:true});
  }
  // The npm distribution does not always ship the standalone MIT permission notice.
  fs.copyFileSync(path.join(ROOT, 'third-party', 'qrcode-generator-LICENSE.txt'), path.join(APP, 'node_modules', 'qrcode-generator', 'LICENSE'));
  const pdf = path.join(ROOT, 'node_modules/pdfjs-dist'), to = path.join(APP, 'node_modules/pdfjs-dist');
  for (const f of ['package.json', 'LICENSE', 'legacy/build/pdf.mjs', 'legacy/build/pdf.worker.mjs']) {
    fs.mkdirSync(path.dirname(path.join(to, f)), {recursive: true});
    fs.copyFileSync(path.join(pdf, f), path.join(to, f));
  }

  execFileSync(process.execPath, [path.join(ROOT, 'node_modules/electron/install.js')], {stdio: 'inherit'});
  const icons = path.join(BUILD, 'icons');
  fs.mkdirSync(icons, {recursive: true});
  execFileSync(require('electron'), [...(process.platform === 'linux' ? ['--no-sandbox'] : []), path.join(ROOT, 'scripts/icon.cjs'), path.join(APP, 'web/sigil.svg'), icons], {stdio: ['ignore', 'inherit', 'ignore']});
  fs.copyFileSync(path.join(icons, '256.png'), path.join(APP, 'icon.png'));
  const {default: toIco} = await import('png-to-ico');
  fs.writeFileSync(path.join(BUILD, 'icon.ico'), await toIco([16, 24, 32, 48, 64, 128, 256].map(n => path.join(icons, n + '.png'))));
  console.log('App ready in', APP);
}
if (import.meta.main ?? process.argv[1] === import.meta.filename) await prepare();
