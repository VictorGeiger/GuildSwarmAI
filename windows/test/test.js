// Runs the real app against a stand-in for Ollama. Uses its own temporary profile.
const {_electron} = require('playwright-core'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const {zip} = require('../app/lib/files');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guild-test-')), proj = path.join(tmp, 'project');
  fs.mkdirSync(path.join(proj, 'sub'), {recursive: true});
  const srv = http.createServer((q, r) => {
    if (q.url === '/api/tags') return r.end(JSON.stringify({models: [{name: 'gemma3:4b', size: 5, capabilities: ['completion']}]}));
    let b = '';
    q.on('data', d => b += d).on('end', () => {
      const n = b.includes('SLOW') ? 200 : 4; let i = 0;
      r.writeHead(200, {'Content-Type': 'text/event-stream'});
      const t = setInterval(() => {
        if (i < n) r.write('data: ' + JSON.stringify({choices: [{delta: {content: ['Hello ', 'from ', 'the ', 'crew é.'][i++ % 4]}}]}) + '\n\n');
        else { r.end('data: [DONE]\n\n'); clearInterval(t); }
      }, 40);
      r.on('close', () => clearInterval(t));
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const address = 'http://localhost:' + srv.address().port, linux = process.platform === 'linux';
  const launch = () => _electron.launch({executablePath: require('electron'), args: [...(linux ? ['--no-sandbox', '--password-store=basic'] : []), '--user-data-dir=' + path.join(tmp, 'profile'), path.resolve(__dirname, '../build/app')]});
  let a = await launch(), p = await a.firstWindow();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.waitForSelector('#space', {timeout: 30000}); await p.waitForTimeout(3000);
  const hall = p.frameLocator('#space');
  await hall.locator('canvas').first().waitFor();
  const frame = p.frames().find(f=>f.url().endsWith('/room.html'));
  await frame.waitForFunction(()=>willowArt.hall?.naturalWidth && willowArt.valley?.naturalWidth);
  assert.equal(await frame.evaluate(()=>Object.keys(climates).length),8);
  assert.equal(await frame.evaluate(()=>detailedCrew()),'detailed');
  // Verify the desktop bridge shares the feature-approved Android web interface.
  await frame.evaluate(()=>{estate=Estate.make(Array.from({length:81},(_,n)=>({i:n%9-4,j:Math.floor(n/9)-4})),wide,props);invalidate()});
  await hall.locator('#fitEstate').click();
  assert(await frame.evaluate(()=>{const b=estateBounds(),z=scale*zoom;return zoom<1&&W/2+dx+b.left*z>=8&&W/2+dx+b.right*z<=W-8&&H/2+dy+b.top*z>=55&&H/2+dy+b.bottom*z<=H-55}));
  await frame.evaluate(()=>{loadLayout();framePoint({x:0,y:0},true)});
  assert(await p.evaluate(()=>Object.hasOwn(providers,'DeepSeek')));
  const nat = (op, d = {}) => p.evaluate(([o, x]) => native(o, x).then(v => ({v}), e => ({e: e.message})), [op, d]);
  const ok = async (op, d) => { const r = await nat(op, d); assert(!r.e, `${op}: ${r.e}`); return r.v; };
  const pass = n => console.log('ok  ', n);

  if (linux) await a.evaluate(({safeStorage}) => { try { safeStorage.setUsePlainTextEncryption(true); } catch {} });
  const opened = a.waitForEvent('window'), key = nat('key', {provider: 'Ollama'}), w = await opened;
  await w.waitForSelector('#value'); await w.waitForTimeout(400);
  await w.fill('#value', 'http://evil.com'); await w.click('.primary'); assert(await w.textContent('#error'));
  await w.fill('#value', address); await w.click('.primary'); assert.equal((await key).v, 'saved'); pass('connection window');
  assert.deepEqual(JSON.parse(await ok('models', {provider: 'Ollama'})).ids, ['gemma3:4b']); pass('model list');
  const ask = {provider: 'Ollama', model: 'gemma3:4b', system: 's', messages: [{role: 'user', content: 'hi'}]};
  assert.equal(await ok('chat', ask), 'Hello from the crew é.'); pass('chat');
  const slow = nat('chat', {...ask, messages: [{role: 'user', content: 'SLOW'}]}); await p.waitForTimeout(400); await ok('stop'); assert.equal((await slow).e, 'Stopped');
  assert.equal(await ok('chat', ask), 'Hello from the crew é.'); pass('stop, then chat again');
  assert((await nat('chat', {provider: 'Gemini'})).e); assert((await nat('__proto__')).e); pass('missing key and unknown calls refused');

  const choose = f => a.evaluate(({dialog}, f) => { dialog.showSaveDialog = async () => ({filePath: f}); dialog.showOpenDialog = async () => ({filePaths: [f]}); }, f);
  const text = '# Weekend plan\n\n' + 'A long line that needs to wrap around the page edge. '.repeat(6) + '\n- point one\n| A | B |\n|---|---|\n| 1 | two & <3> |\n' + Array(80).fill('More text.').join('\n');
  for (const [n, magic] of [['plan.pdf', '%PDF'], ['plan.docx', 'PK']]) { await choose(path.join(proj, n)); await ok('publish', {name: n, text}); assert(fs.readFileSync(path.join(proj, n)).toString('latin1').startsWith(magic)); }
  await choose(path.join(tmp, 'src.zip')); await ok('publish', {name: 'src.zip', parts: [{path: 'a/b.js', text: 'x=1'}]});
  assert((await nat('publish', {name: 'src.zip', parts: [{path: '../x', text: 'x'}]})).e); pass('PDF, Word and zip export');

  fs.writeFileSync(path.join(proj, 'sub/notes.html'), '<p>budget is &pound;5 &amp; up</p>');
  fs.writeFileSync(path.join(proj, 's.xlsx'), zip([['xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>budget</t></is></c><c r="B1"><v>42</v></c></row></sheetData></worksheet>']]));
  await choose(proj); assert.equal(await ok('folderPick', {workspaceId: 'test', write: true}), 'write');
  const scan = JSON.parse(await ok('folderScan', {workspaceId: 'test', query: 'budget'})).excerpt; assert(scan.includes('£5 & up') && scan.includes('B1=42'), scan);
  assert(JSON.parse(await ok('folderScan', {workspaceId: 'test', query: 'weekend'})).excerpt.includes('plan.pdf')); pass('folder search, including PDF, Word and Excel');
  const put = (t, replace) => ok('folderWrite', {workspaceId: 'test', name: 'out.md', text: t, ...(replace ? {replace} : {})});
  assert.equal(JSON.parse(await put('one')).savedName,'out.md'); const c = JSON.parse(await put('two')).conflict; assert(c); await put('two', c); assert.equal(fs.readFileSync(path.join(proj, 'out.md'), 'utf8'), 'two');
  assert((await nat('folderWrite', {workspaceId: 'test', name: '..\\x.md', text: ''})).e); pass('folder saving and overwrite check');
  await choose(path.resolve(__dirname, '../build/app/web/art/forge-a.webp')); assert((await ok('image')).startsWith('data:image/jpeg')); pass('image attach');

  await a.close(); a = await launch(); p = await a.firstWindow(); await p.waitForSelector('#space'); await p.waitForTimeout(2000);
  assert.equal(await p.evaluate(() => native('status', {provider: 'Ollama'})), 'saved'); pass('settings survive a restart');
  assert.deepEqual(errors, []); await a.close(); srv.close(); fs.rmSync(tmp, {recursive: true, force: true});
  console.log('All checks passed.');
})().catch(e => { console.error('FAILED', e); process.exit(1); });
