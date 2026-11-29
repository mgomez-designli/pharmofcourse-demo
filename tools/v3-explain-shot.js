// The "correct answers" step in the three looks.
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const errors = [];
  const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (/scene failed|watchdog/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:4190/show3.html', { waitUntil: 'load' });
  await page.waitForFunction(() => /Correct answer/.test(document.getElementById('over').textContent), { timeout: 120000 });
  await sleep(2600); await page.screenshot({ path: 'shots/v3-answers.png' });
  for (const [file, shot] of [['show.html', 'v1-answers'], ['show2.html', 'v2-answers']]){
    await page.goto('http://localhost:4190/' + file, { waitUntil: 'load' }); await sleep(1500);
    await page.evaluate(() => { play(SCENES.findIndex(s => /correct answers/.test(s.title)) - 1); });
    await page.waitForFunction(() => /correct answers/.test(document.getElementById('title').textContent), { timeout: 60000 });
    await sleep(4300); await page.screenshot({ path: 'shots/' + shot + '.png' });
  }
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
