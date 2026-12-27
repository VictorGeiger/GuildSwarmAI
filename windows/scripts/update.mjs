import fs from 'node:fs';
import assert from 'node:assert/strict';
process.chdir(import.meta.dirname + '/..');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const args = process.argv.slice(2);
const current = read('upstream.json');
const [version, commit, rev] = args.length ? args : [current.version, current.commit, String(current.revision)];
assert.match(version, /^(0|[1-9]\d{0,3})(\.(0|[1-9]\d{0,3})){2}$/);
assert.match(commit, /^[a-f0-9]{40}$/);
assert.match(rev, /^[1-9]\d{0,3}$/);
const revision = Number(rev);
const config = {version, commit, revision};
const tag = 'v' + version + '-windows-exp.' + revision;
const files = ['package.json','app/package.json','package-lock.json'];
if (args.length) {
  assert.equal(args.length, 3);
  const delta = version.split('.').map((v,i)=> Number(v)-Number(current.version.split('.')[i])).find(d=>d) || 0;
  assert(delta > 0 ? revision === 1 : delta === 0 && revision > current.revision, 'Use a newer version with revision 1 or increment the Windows revision');
  const r = await fetch('https://raw.githubusercontent.com/VictorGeiger/GuildSwarmAI/'+commit+'/mobile/assets/web/mobile.html');
  assert(r.ok && (await r.text()).includes('GuildSwarmAI · '+version+'</footer>'), 'Check Android commit and version');
  const updates = files.map(p=>[p,fs.readFileSync(p,'utf8').replace(/"version": "[^"]+"/, '"version": "'+version+'"')]);
  updates[2][1] = updates[2][1].replace(/("":\s*\{[^}]*?"version": )"[^"]+"/, '$1"'+version+'"');
  for (const [p,s] of updates) fs.writeFileSync(p,s);
  fs.writeFileSync('upstream.json',JSON.stringify(config,null,2)+'\n');
}
assert.deepEqual(read('upstream.json'),config);
for (const p of files) assert.equal(read(p).version,version);
assert.equal(read('package-lock.json').packages[''].version,version);
if (process.env.GITHUB_REF_TYPE === 'tag' || process.env.GITHUB_REF_NAME?.startsWith('windows-release/'))
  assert.equal(process.env.GITHUB_REF_NAME.split('/').pop(),tag);
console.log(tag,commit);
