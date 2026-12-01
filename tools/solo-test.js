// Plays the quiz on one phone with no big screen, and checks which code the video's end card shows with and
// without internet.   node tools/solo-test.js
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:4190/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const errors = [];
  const p = await browser.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(BASE + 'play.html?solo=1', { waitUntil: 'load' });
  console.log('first screen:', await p.$eval('#join-title', e => e.textContent), '| asks for email:', await p.$eval('#email-field', e => !e.hidden));
  await p.screenshot({ path: 'shots/solo-join.png' });
  await p.type('#name', 'Ana');
  if (await p.$eval('#email-field', e => !e.hidden)) await p.type('#email', 'ana@example.com');
  await p.click('#join button');
  const right = await p.evaluate(() => QUESTIONS.map(q => q.right));
  for (let i = 0; i < right.length; i++) {
    await p.waitForFunction(n => document.getElementById('q-step').textContent.startsWith('Question ' + n) && !document.querySelector('#q-opts button').disabled, { timeout: 8000 }, i + 1);
    await sleep(600);
    await p.click('#q-opts button:nth-child(' + ((i === 1 ? (right[i] + 1) % 4 : right[i]) + 1) + ')');   // the second one wrong on purpose
    if (i === 0) await p.screenshot({ path: 'shots/solo-question.png' });
    await p.click('#q-next');                                       // choose, then submit
    await sleep(300);
    console.log('question', i + 1, '|', await p.$eval('#q-note', e => e.textContent));
    if (i === 0) await p.screenshot({ path: 'shots/solo-reveal.png' });
    await p.click('#q-next');
  }
  await sleep(300);
  console.log('end:', await p.$eval('#f-title', e => e.textContent), '|', await p.$eval('#f-place', e => e.textContent), await p.$eval('#f-place-label', e => e.textContent),
    '| points shown:', await p.$eval('.score-facts', e => !e.hidden), '| last button:', await p.$eval('#app-link', e => e.hidden ? '(hidden)' : e.textContent.trim() + ' -> ' + e.href), '| discount on the page:', await p.evaluate(() => /discount/i.test(document.body.innerText)));
  await p.screenshot({ path: 'shots/solo-final.png' });

  // The end card of the video: live code with internet, play-alone code without.
  const tv = await browser.newPage(); await tv.setViewport({ width: 1920, height: 1080 });
  await tv.goto(BASE + 'show.html', { waitUntil: 'load' }); await sleep(2500);
  const card = () => tv.evaluate(() => document.getElementById('join-title').textContent + ' ' + document.getElementById('join-sub').textContent);
  console.log('end card with internet:   ', await card());
  await tv.setRequestInterception(true);
  tv.on('request', r => r.url().startsWith('http://localhost:') || r.url().startsWith('data:') ? r.continue() : r.abort());
  await tv.reload({ waitUntil: 'load' }); await sleep(2500);
  console.log('end card without internet:', await card());
  await tv.evaluate(() => document.getElementById('outro').classList.add('is-on')); await sleep(900);
  await tv.screenshot({ path: 'shots/show-endcard-solo.png' });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
