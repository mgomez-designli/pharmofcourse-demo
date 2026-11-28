// Opens the built folder the way a client does: a double-click on the file, no server and no internet.
//   node tools/build-dist.js && node tools/file-test.js            (FOLDER=<path> tests another copy)
const puppeteer = require('puppeteer-core');
const path = require('path');
const { pathToFileURL } = require('url');
const folder = process.env.FOLDER || path.resolve(__dirname, '..', 'dist');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
  const errors = [], outside = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.setRequestInterception(true);          // no internet: anything that is not a file on this computer is blocked
  page.on('request', r => { if (r.url().startsWith('file:') || r.url().startsWith('data:')) r.continue(); else { outside.push(r.url().slice(0, 80)); r.abort(); } });
  await page.goto(pathToFileURL(path.join(folder, 'OPEN THE DEMO.html')).href, { waitUntil: 'load' });
  await sleep(1500);
  console.log('opened:', decodeURI(page.url()).replace(/.*[\\/]/, ''));
  const state = () => page.evaluate(() => ({ mode, step: document.getElementById('step').textContent, title: document.getElementById('title').textContent,
    screen: frames[front]._info ? frames[front]._info.path : '(no report from the app screen)' }));
  const log = async label => console.log(label.padEnd(30), JSON.stringify(await state()));
  await page.screenshot({ path: 'shots/file-intro.png' });
  await sleep(12000); await log('video after 13 s');
  await sleep(14000); await log('video after 27 s');
  await page.screenshot({ path: 'shots/file-video.png' });
  // Take over and answer a real question with the mouse.
  const phone = async () => page.$eval('#screen', e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, s: b.width / 390 }; });
  let b = await phone(); await page.mouse.click(b.x + 195 * b.s, b.y + 400 * b.s); await sleep(900); await log('clicked the phone');
  await page.click('[data-go^="quiz-prep"]'); await sleep(1500); await log('Quiz button');
  const clickIn = async sel => {
    const r = await page.evaluate(sel => ask(frames[front], { cmd: 'rect', sel }), sel);
    if (!r || !r.rect) { console.log('   not found in the phone:', sel); return; }
    b = await phone(); await page.mouse.click(b.x + (r.rect.left + Math.min(r.rect.width / 2, 120)) * b.s, b.y + (r.rect.top + r.rect.height / 2) * b.s); await sleep(1100);
  };
  await page.evaluate(() => tell(frames[front], { cmd: 'scroll', y: 9999 })); await sleep(300);
  await clickIn('button[type=submit]'); await log('Start quiz');
  await clickIn('#quiz-options label:nth-of-type(2)'); await clickIn('#quiz-submit'); await log('answered question 1');
  await page.screenshot({ path: 'shots/file-live.png' });
  await page.click('#resume'); await sleep(9000); await log('Back to video (+9 s)');
  console.log('end card:', await page.evaluate(() => document.getElementById('join-title').textContent));
  console.log('brand font loaded:', await page.evaluate(() => document.fonts.check('600 40px "Plus Jakarta Sans"') && [...document.fonts].some(f => f.status === 'loaded')));
  console.log('tried to reach the internet:', outside.length ? [...new Set(outside)] : 'nothing');
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
