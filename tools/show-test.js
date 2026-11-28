// Checks the combined page: the video plays, a click on the phone hands it over, the presenter answers a
// question for real, and "Back to video" resumes the video.
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  // OFFLINE=1: behave like a laptop with no internet. Anything not on this computer is blocked and reported.
  const outside = [];
  if (process.env.OFFLINE) { await page.setRequestInterception(true); page.on('request', r => { if (r.url().startsWith('http://localhost:') || r.url().startsWith('data:')) r.continue(); else { outside.push(r.url()); r.abort(); } }); }
  await page.goto((process.env.BASE || 'http://localhost:4190/show.html'), { waitUntil: 'load' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const state = () => page.evaluate(() => ({ mode, step: document.getElementById('step').textContent, title: document.getElementById('title').textContent,
    screen: frames[front].contentWindow.location.href.replace(/.*pages\//, '') }));
  const log = async label => console.log(label.padEnd(26), JSON.stringify(await state()));
  // A real mouse click on an element inside the visible phone screen.
  const clickIn = async sel => {
    const p = await page.evaluate(sel => {
      const f = frames[front], e = f.contentDocument.querySelector(sel); e.scrollIntoView({ block: 'center' });
      const b = e.getBoundingClientRect(), r = f.getBoundingClientRect(), s = r.width / 390;
      return [r.left + (b.left + Math.min(b.width / 2, 120)) * s, r.top + (b.top + b.height / 2) * s];
    }, sel);
    await page.mouse.click(p[0], p[1]); await sleep(1000);
  };
  const phone = async () => { const r = await page.$eval('#screen', e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await page.mouse.click(r[0], r[1]); await sleep(900); };

  await sleep(9000); await log('video playing (9 s)');
  await phone(); await log('clicked the phone');
  await page.screenshot({ path: 'shots/show-live.png' });
  await page.click('[data-go^="quiz-prep"]'); await sleep(1200); await log('Quiz button');
  await clickIn('button[type=submit]'); await log('Start quiz');
  await clickIn('#quiz-options label:nth-of-type(2)'); await clickIn('#quiz-submit'); await log('answered question 1');
  await page.click('#resume'); await sleep(5000); await log('Back to video (+5 s)');
  await page.screenshot({ path: 'shots/show-video.png' });

  // Take over while the video is on the question-10 preview: it must become the real, answerable quiz.
  await page.evaluate(() => { play(7); }); await sleep(3000); await log('video at question 12');
  await page.keyboard.press('v'); await sleep(1500); await log('pressed V');
  await page.keyboard.press('v'); await sleep(2500); await log('pressed V again');
  if (process.env.OFFLINE) console.log('requests to the internet:', outside.length ? outside : 'none');
  const font = await page.evaluate(() => document.fonts.check('600 40px "Plus Jakarta Sans"') && [...document.fonts].some(f => f.status === 'loaded'));
  console.log('brand font loaded:', font);
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
