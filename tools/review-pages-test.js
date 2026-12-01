// The GitHub Pages review pages against a stand-in for the database (same web calls as Firebase: GET and POST of
// .json, PATCH of one comment): two reviewers add comments at different seconds of the video, each one sees the
// other's, and they approve, edit, delete and bring back comments.
//   node tools/review-pages-test.js
// It builds video/pages/ pointing at the stand-in: build again with the real REVIEW_DB before publishing.
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const PORT = 4197, root = path.resolve(__dirname, '..', 'video', 'pages'), store = {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
let down = false, n = 0;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/db/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (down) { res.statusCode = 503; return res.end('{}'); }
    const key = u.slice(4).replace(/\.json$/, '');
    if (req.method === 'POST') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const c = JSON.parse(b); c.at = Date.now(); const id = '-N' + String(++n).padStart(4, '0'); (store[key] = store[key] || {})[id] = c; res.end(JSON.stringify({ name: id })); }); return; }
    if (req.method === 'PATCH') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const cutAt = key.lastIndexOf('/'), opt = key.slice(0, cutAt), id = key.slice(cutAt + 1), c = (store[opt] || {})[id], f = JSON.parse(b); if (!c) { res.statusCode = 401; return res.end('{}'); } for (const k in f) c[k] = f[k] && f[k]['.sv'] ? Date.now() : f[k]; res.end(JSON.stringify(f)); }); return; }
    if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH'); return res.end(); }
    return res.end(JSON.stringify(store[key] || null));
  }
  const f = path.join(root, u === '/' ? 'index.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('no'); }
  const size = fs.statSync(f).size, type = f.endsWith('.mp4') ? 'video/mp4' : 'text/html; charset=utf-8', m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
  if (m) { const a = +m[1], b = m[2] ? +m[2] : size - 1; res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
  res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size }); fs.createReadStream(f).pipe(res);
});
(async () => {
  execFileSync(process.execPath, [path.join(__dirname, 'build-review-pages.js')], { env: { ...process.env, REVIEW_DB: `http://localhost:${PORT}/db` }, stdio: 'inherit' });
  await new Promise(r => server.listen(PORT, r));
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  const open = async (opt, phone) => {
    const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); page.errors = [];
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => page.errors.push(String(e)));
    await page.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
    await page.goto(`http://localhost:${PORT}/option-${opt}.html`, { waitUntil: 'load' });
    await page.waitForFunction('document.getElementById("v").readyState >= 1', { timeout: 30000 });
    await sleep(500);
    return page;
  };
  const comment = async (page, name, t, words) => {
    await page.evaluate(t => { document.getElementById('v').currentTime = t; }, t); await sleep(400);
    await page.$eval('#name', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, name);
    await page.type('#text', words); await page.$eval('#add', b => b.click()); await sleep(700);
    return page.$eval('#addStatus', e => e.textContent);
  };
  const list = page => page.$$eval('#comments li', l => l.map(li => li.querySelector('.t').textContent + ' | ' + li.querySelector('.where').textContent + ' | ' + li.querySelector('.text').textContent));
  let fail = 0; const check = (what, ok, got) => { if (!ok) fail++; console.log(ok ? 'ok  ' : 'FAIL', what, ok ? '' : JSON.stringify(got)); };

  const ana = await open(1, false), bea = await open(1, true);
  check('empty list says so', (await ana.$eval('#empty', e => e.textContent)).startsWith('No comments yet'), await ana.$eval('#empty', e => e.textContent));
  const s0 = await comment(ana, '', 42.6, 'x');
  check('no name: asked for it', s0.startsWith('Write your name'), s0);
  await ana.$eval('#text', e => { e.value = ''; });
  await ana.evaluate(() => document.getElementById('v').play()); await sleep(600);
  await ana.type('#text', 'a'); await sleep(200);
  check('typing pauses the video', await ana.$eval('#v', v => v.paused));
  await ana.$eval('#text', e => { e.value = ''; });
  const s1 = await comment(ana, 'Ana', 42.6, 'The answer locks too fast here.');
  check('saved with its second', s1.startsWith('Saved at 0:42'), s1);
  const s2 = await comment(bea, 'Bea', 7.2, 'Make the <b>module</b> names bigger.');
  check('second reviewer saved', s2.startsWith('Saved at 0:07'), s2);
  await sleep(8500);                                      // the first page picks up the other reviewer's comment by itself
  const la = await list(ana), lb = await list(bea);
  check('both see both, in video order', la.length === 2 && lb.length === 2 && la[0].startsWith('0:07 | Bea') && la[1].startsWith('0:42 | Ana') && JSON.stringify(la) === JSON.stringify(lb), [la, lb]);
  check('text is shown as text, not as HTML', la.length > 0 && la[0].endsWith('Make the <b>module</b> names bigger.') && !(await ana.$('#comments b')), la[0]);
  check('marks on the bar under the video', (await ana.$$('#marks button')).length === 2);
  if (la.length) { await ana.$eval('#comments .t', b => b.click()); await sleep(500); }
  check('clicking a time goes to that second, paused', await ana.$eval('#v', v => Math.abs(v.currentTime - 7.2) < .15 && v.paused), await ana.$eval('#v', v => v.currentTime));
  const act = async (page, row, name) => { await page.evaluate((row, name) => { [].find.call(document.querySelectorAll('#comments li')[row].querySelectorAll('.acts button'), b => b.textContent === name).click(); }, row, name); await sleep(700); };
  await act(bea, 0, 'Approve');
  check('approve: badge, count and hollow mark', (await bea.$$eval('#comments li', l => l[0].classList.contains('is-approved') && !!l[0].querySelector('.badge'))) && (await bea.$eval('#count', e => e.textContent)) === '1 of 2 approved.' && (await bea.$$('#marks button.ok')).length === 1, await bea.$eval('#count', e => e.textContent));
  await act(ana, 1, 'Edit');
  await sleep(8500);                                      // the list refreshes meanwhile: the box being edited must survive
  check('editing survives a refresh of the list', !!(await ana.$('#comments textarea')) && !(await ana.$('#comments .badge')));
  await ana.$eval('#comments textarea', e => { e.value = 'The answer locks too fast. Hold it one more second.'; });
  await act(ana, 1, 'Save');
  const le = await list(ana);
  check('edit: new text, marked as edited, and the approval of the other now shows', le.length === 2 && le[1] === '0:42 | Ana · Choose. Submit. Lock. · edited | The answer locks too fast. Hold it one more second.' && le[0].includes('Approved'), le);
  await act(ana, 0, 'Remove approval');
  check('approval can be removed', (await ana.$eval('#count', e => e.textContent)) === '0 of 2 approved.');
  await act(ana, 0, 'Delete');
  check('delete: gone from the list and the bar', (await list(ana)).length === 1 && (await ana.$$('#marks button')).length === 1 && (await ana.$eval('#listStatus', e => e.textContent)).startsWith('Comment deleted.'), await list(ana));
  check('delete keeps the comment in the database', Object.values(store['videoReview/option-1']).length === 2 && Object.values(store['videoReview/option-1']).some(c => c.deleted === true));
  await ana.$eval('#listStatus button', b => b.click()); await sleep(700);
  check('undo brings it back', (await list(ana)).length === 2, await list(ana));
  down = true;
  await act(ana, 0, 'Approve');
  check('database down: a change says it was not saved', (await ana.$eval('#listStatus', e => e.textContent)).startsWith('That change was not saved'));
  await bea.evaluate(() => { document.getElementById('v').currentTime = 60; }); await bea.type('#text', 'Keep me'); await bea.$eval('#add', b => b.click()); await sleep(700);
  check('database down: says so and keeps the text', (await bea.$eval('#addStatus', e => e.textContent)).startsWith('The comment was not saved') && (await bea.$eval('#text', e => e.value)) === 'Keep me', await bea.$eval('#addStatus', e => e.textContent));
  down = false;
  await bea.$eval('#text', e => { e.value = ''; });
  const other = await open(2, false);
  check('each option has its own comments', (await list(other)).length === 0);
  for (const [p, name] of [[ana, 'desktop'], [bea, 'phone']]) {
    check(name + ': no sideways scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)));
    check(name + ': no page errors', p.errors.length === 0, p.errors);
    await p.evaluate(() => scrollTo(0, 0)); await sleep(300);
    await p.screenshot({ path: path.resolve(__dirname, '..', 'shots', `review-pages-${name}.png`), fullPage: true });
  }
  await browser.close(); server.close();
  console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
})();
