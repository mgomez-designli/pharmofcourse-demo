// Opens the pages the way a phone does (small touch screen, mobile browser, portrait and landscape) and reports
// whether the video keeps moving, plus every error.   node tools/phone-test.js      BASE=<url> tests another copy
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:4190/';
const PAGES = (process.env.PAGES || 'index.html,show2.html,show3.html').split(',');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  for (const file of PAGES) for (const [w, h, name] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    const page = await browser.newPage();
    await page.setUserAgent(UA);
    await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await page.emulateCPUThrottling(4);
    const errors = [];
    page.on('pageerror', e => errors.push('error: ' + String(e).slice(0, 200)));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
    page.on('requestfailed', r => errors.push('failed: ' + r.url().slice(-60)));
    page.on('error', e => errors.push('CRASH: ' + e));
    try {
      await page.goto(BASE + file, { waitUntil: 'load', timeout: 60000 });
      const where = () => page.evaluate(() => { const f = window.frames && typeof frames !== 'undefined' && frames[front]; return (f && f._info ? f._info.path : '(no screen yet)') + ' | ' + (document.getElementById('title') ? document.getElementById('title').textContent : document.getElementById('over').textContent.slice(0, 30)); });
      const seen = [];
      for (const t of [4, 9, 16, 26, 40]) { await sleep((t - (seen.length ? [4, 9, 16, 26, 40][seen.length - 1] : 0)) * 1000); seen.push(t + 's: ' + await where()); }
      await page.screenshot({ path: 'shots/phone-' + file.replace('.html', '') + '-' + name + '.png' });
      console.log('\n' + file + ' ' + name + '\n  ' + seen.join('\n  ') + '\n  errors: ' + (errors.length ? '\n    ' + [...new Set(errors)].join('\n    ') : 'none'));
    } catch (e) { console.log('\n' + file + ' ' + name + ' FAILED: ' + String(e).slice(0, 300), errors); }
    await page.close();
  }
  await browser.close();
})();
