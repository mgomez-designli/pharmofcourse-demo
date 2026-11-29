// Frames of the third look that are hard to catch by time: the pointer mid-press, and the "80% to pass" headline.
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await page.goto('http://localhost:4190/show3.html', { waitUntil: 'load' });
  await page.waitForFunction(() => /every day/.test(document.getElementById('over').textContent), { timeout: 30000 });
  await sleep(2100); await page.screenshot({ path: 'shots/v3-value.png' });
  await page.waitForFunction(() => /Calculations/.test(document.getElementById('over').textContent), { timeout: 30000 });
  await sleep(2300); await page.screenshot({ path: 'shots/v3-modules.png' });
  await page.waitForFunction(() => document.getElementById('tap').classList.contains('is-on'), { timeout: 30000 });
  await sleep(300); await page.screenshot({ path: 'shots/v3-pointer.png' });
  await page.waitForFunction(() => /to pass/.test(document.getElementById('over').textContent), { timeout: 60000 });
  await sleep(1900); await page.screenshot({ path: 'shots/v3-pass.png' });
  await page.waitForFunction(() => /Extra/.test(document.getElementById('over').textContent), { timeout: 60000 });
  await sleep(2600); await page.screenshot({ path: 'shots/v3-extra.png' });
  await browser.close();
})();
