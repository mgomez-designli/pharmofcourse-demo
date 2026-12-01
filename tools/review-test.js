// The review pages opened from disk with internet blocked: the video loads, plays, pauses, the moments jump, and
// the green box always reads the video's time and moment (what a comment pinned on it in dshare quotes).
const puppeteer = require('puppeteer-core');
const path = require('path');
const { pathToFileURL } = require('url');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const n of [1, 2, 3]) for (const phone of [false, true]) {
    const page = await browser.newPage();
    await page.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
    const errors = [], outside = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.setRequestInterception(true);
    page.on('request', r => { if (/^(file|data|blob):/.test(r.url())) r.continue(); else { outside.push(r.url().slice(0, 80)); r.abort(); } });
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', 'video', 'review', `PharmOfCourse video - Option ${n}.html`)).href, { waitUntil: 'load' });
    await page.waitForFunction('document.getElementById("v").readyState >= 2', { timeout: 30000 });
    const pin = () => page.$eval('#pin', e => e.textContent + (e.childNodes.length === 1 ? '' : ' [MORE THAN ONE NODE]'));
    const r = { video: await page.$eval('#v', v => v.duration.toFixed(1) + ' s, ' + v.videoWidth + 'x' + v.videoHeight), start: await pin() };
    await page.evaluate(() => document.getElementById('v').play()); await sleep(3300);
    await page.evaluate(() => document.getElementById('v').pause()); await sleep(200);
    r.pausedAt = await page.$eval('#v', v => v.currentTime.toFixed(1)); r.pinPaused = await pin();
    await (await page.$$('#moments .t'))[6].click(); await sleep(600);
    r.jump = await page.$eval('#v', v => v.currentTime.toFixed(1) + (v.paused ? ' paused' : ' PLAYING')); r.pinJump = await pin();
    await page.evaluate(() => { document.getElementById('v').currentTime = 42.6; }); await sleep(500); r.pinAt42 = await pin();
    r.overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    r.stores = await page.evaluate(() => localStorage.length);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `shots/review-${n}-${phone ? 'phone' : 'desktop'}.png`, fullPage: true });
    console.log(`Option ${n} ${phone ? 'phone  ' : 'desktop'}`, JSON.stringify(r), '| errors:', errors.length ? errors : 'none', '| outside requests:', outside.length ? outside : 'none');
    await page.close();
  }
  await browser.close();
})();
