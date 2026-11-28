// Frames of the second look that are hard to catch by time: the pointer mid-press, a side change settled,
// the end card with the code, and the hand-over to the presenter.
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await page.goto('http://localhost:4190/show2.html', { waitUntil: 'load' });
  await sleep(2600); await page.screenshot({ path: 'shots/v2-intro.png' });
  await sleep(4200); await page.screenshot({ path: 'shots/v2-scene1.png' });
  // The pointer: ask for a tap and catch it while it presses.
  await page.evaluate(() => { tap(frames[front], '#home-course a[href*="course=foundations"]', runId, false); });
  await sleep(330); await page.screenshot({ path: 'shots/v2-pointer.png' });
  await page.evaluate(() => { play(6); }); await sleep(3300); await page.screenshot({ path: 'shots/v2-extra.png' });
  await page.evaluate(() => { play(8); }); await sleep(3000); await page.screenshot({ path: 'shots/v2-result.png' });
  await page.evaluate(() => { play(10); }); await sleep(3000); await page.screenshot({ path: 'shots/v2-path.png' });
  await page.evaluate(() => { runId++; document.getElementById('outro').classList.add('is-on'); }); await sleep(2200); await page.screenshot({ path: 'shots/v2-outro.png' });
  await page.evaluate(() => { play(4); }); await sleep(2500);
  await page.keyboard.press('v'); await sleep(1600); await page.screenshot({ path: 'shots/v2-live.png' });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
