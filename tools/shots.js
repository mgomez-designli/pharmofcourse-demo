// Plays the preview in headless Chrome and saves a frame at each given second.
const puppeteer = require('puppeteer-core');
const times = process.argv.slice(2).map(Number);
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--window-size=1920,1080'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warn') errors.push(m.text()); });
  await page.goto('http://localhost:4190/' + (process.env.PAGE || '') + '?clean', { waitUntil: 'load' });
  const t0 = Date.now();
  for (const t of times) {
    await new Promise(r => setTimeout(r, Math.max(0, t * 1000 - (Date.now() - t0))));
    await page.screenshot({ path: `shots/${process.env.PAGE ? 'v2-' : ''}t${String(t).padStart(2, '0')}.png` });
  }
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
