// Drives the live demo the way a presenter would: real mouse clicks inside the phone.
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:4190/live.html', { waitUntil: 'networkidle0' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const app = () => page.frames().find(f => f.url().includes('/app/pages/'));
  // Real mouse clicks at the true on-screen point (the phone is scaled up, so map app coordinates to the page).
  const click = async sel => {
    const el = await app().waitForSelector(sel, { visible: true });
    await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(250);
    const r = await el.evaluate(e => { const b = e.getBoundingClientRect(); return [b.left + Math.min(b.width / 2, 120), b.top + b.height / 2]; });
    const f = await page.$eval('#app', e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width / 390]; });
    await page.mouse.click(f[0] + r[0] * f[2], f[1] + r[1] * f[2]); await sleep(900);
  };
  const caption = () => page.$eval('#title', e => e.textContent);
  const log = async label => console.log(label.padEnd(18), '|', app().url().replace(/.*pages\//, '').padEnd(48), '|', await caption());
  await sleep(600); await log('start');
  await click('#home-today a.button'); await log('open session');
  await click('#quiz-bar-go'); await log('take quiz');
  await click('button[type=submit]'); await log('start quiz');
  for (let q = 1; q <= 12; q++) {
    const note = await app().$('#extra-note'); console.log(('q' + q).padEnd(4), (await app().$eval('#quiz-count', e => e.textContent)).padEnd(18), note ? 'EXTRA  ' : '       ', (await app().$eval('#quiz-question', e => e.textContent)).slice(0, 60));
    await click(`#quiz-options label:nth-of-type(${(q % 4) + 1})`);
    if (q === 1) await page.screenshot({ path: 'shots/live-q1.png' });
    await click('#quiz-submit');
    if (q === 1 || q === 9) await log('answered q' + q);
  }
  await log('finished'); await page.screenshot({ path: 'shots/live-result.png' });
  console.log('score:', await app().$eval('.score-ring', e => e.textContent.replace(/\s+/g, ' ').trim()));
  await page.click('#restart'); await sleep(1200); await log('start over');
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
