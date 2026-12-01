// Third look opened the way a client does: a double-click on the file, no server and no internet.
const puppeteer = require('puppeteer-core');
const path = require('path');
const { pathToFileURL } = require('url');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
  const errors = [], outside = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (/scene failed|watchdog/.test(m.text())) errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', r => { if (r.url().startsWith('file:') || r.url().startsWith('data:')) r.continue(); else { outside.push(r.url().slice(0, 80)); r.abort(); } });
  await page.goto(pathToFileURL(path.resolve(__dirname, '..', process.env.DIR || 'dist', process.env.DIR ? 'OPEN THE DEMO.html' : 'OPEN THE DEMO - third look.html')).href, { waitUntil: 'load' });
  await sleep(3200); await page.screenshot({ path: 'shots/file3-value.png' });
  const state = () => page.evaluate(() => ({ mode, screen: frames[front]._info ? frames[front]._info.path : '(no report)', over: document.getElementById('over').textContent.slice(0, 40) }));
  console.log('opened:', decodeURI(page.url()).replace(/.*[\/]/, ''));
  await sleep(27000); console.log('video after 30 s', JSON.stringify(await state()));
  await sleep(14000); console.log('video after 44 s', JSON.stringify(await state()));
  const b = await page.$eval('#screen', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.click(b[0], b[1]); await sleep(1500); console.log('clicked the phone', JSON.stringify(await state()));
  await page.click('[data-go="progress.html"]'); await sleep(1500); console.log('Progress button', JSON.stringify(await state()));
  await page.keyboard.press('q'); await sleep(1500); console.log('Q', JSON.stringify(await state()), 'qr:', await page.evaluate(() => !!document.querySelector('#outro-qr svg path')));
  console.log('errors:', errors.length ? errors : 'none', '| blocked requests:', outside.length ? [...new Set(outside)] : 'none');
  await browser.close();
})();
