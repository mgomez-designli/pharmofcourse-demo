// Checks the third look (show3.html): the video runs, a click on the phone hands it over, the presenter can move
// through the app and answer a quiz question, the quiz code shows on demand, and the video comes back.
//   node tools/show3-test.js            (needs `node serve.js` running; BASE=<url> tests another copy)
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:4190/';
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || /scene failed|watchdog/.test(m.text())) errors.push(m.text()); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shot = n => page.screenshot({ path: 'shots/v3-' + n + '.png' });
  const state = () => page.evaluate(() => ({ mode, live: document.body.className, page: (frames[front]._info || {}).page, path: (frames[front]._info || {}).path,
    count: (frames[front]._info || {}).count, title: document.getElementById('live-title').textContent, end: document.getElementById('end').style.opacity }));
  const ok = (name, cond, extra) => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + JSON.stringify(extra) : '')); if (!cond) process.exitCode = 1; };
  const appFrame = async () => { const src = await page.evaluate(() => frames[front].contentWindow.location.href); return page.frames().find(f => f.url() === src); };

  // Real mouse clicks at the true on-screen point (the phone is scaled up, so map app coordinates to the page).
  const click = async sel => {
    const f = await appFrame(), el = await f.waitForSelector(sel, { visible: true });
    await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(250);
    const r = await el.evaluate(e => { const b = e.getBoundingClientRect(); return [b.left + Math.min(b.width / 2, 120), b.top + b.height / 2]; });
    const p = await page.evaluate(() => { const b = frames[front].getBoundingClientRect(); return [b.left, b.top, b.width / 390]; });
    await page.mouse.click(p[0] + r[0] * p[2], p[1] + r[1] * p[2]);
  };

  await page.goto(BASE + 'show3.html', { waitUntil: 'load' });
  await sleep(5200);                                              // the value proposition opens the video
  await sleep(4300); await shot('pointer');                       // first tap: the pointer on the chip
  await sleep(2200); await shot('open');
  await sleep(9500); await shot('twenty');
  await sleep(8500); await shot('pass');                          // "Daily quiz · 80% to pass"

  // Hand-over while the video is in the quiz.
  await sleep(6000);
  await page.mouse.click(960 + 200, 540);                          // wherever the phone is, V is the sure way
  await page.keyboard.press('v');
  await sleep(1500);
  let s = await state(); ok('takeover -> live', s.mode === 'live' && /live/.test(s.live), s);
  await shot('live');

  // The presenter moves through the app with the buttons and with real clicks inside the phone.
  await page.click('[data-go="curriculum.html"]'); await sleep(1500);
  s = await state(); ok('button: curriculum', s.page === 'curriculum', s);
  await page.click('[data-go="quiz-prep.html?course=foundations&day=1"]'); await sleep(1500);
  await click('button[type=submit]'); await sleep(1800);
  s = await state(); ok('quiz opens in the phone', s.page === 'quiz', s);
  await click('#quiz-options label:nth-of-type(2)'); await sleep(300);
  await click('#quiz-submit'); await sleep(900);
  const s2 = await state(); ok('answering moves the quiz on', s2.count !== s.count && /of 12/.test(s2.title), { before: s.count, after: s2.count, title: s2.title });
  await shot('live-quiz');

  // Quiz code on demand, then back.
  await page.click('#tools [data-do="showCode"]'); await sleep(1600);
  s = await state(); ok('quiz code held', s.mode === 'code' && s.end === '1', s);
  const qr = await page.evaluate(() => !!document.querySelector('#outro-qr svg path') && quizSoloUrl());
  ok('code points to the three questions on the phone', /play\.html\?solo=1$/.test(qr), { qr });
  await shot('code');
  await sleep(9000);
  s = await state(); ok('code stays up', s.mode === 'code' && s.end === '1');
  await page.click('#codetools [data-do="takeover"]'); await sleep(1500);
  s = await state(); ok('code -> live demo', s.mode === 'live', s);
  await page.keyboard.press('q'); await sleep(800);
  await page.click('#codetools [data-do="resume"]'); await sleep(6000);
  s = await state(); ok('back to video', s.mode === 'video' && s.live === '', s);
  await shot('resumed');

  // The loop must keep going by itself to the end card and around.
  await sleep(27000);
  await page.keyboard.press('q'); await sleep(1200); s = await state(); ok('Q during the video shows the code', s.mode === 'code');
  await page.keyboard.press('q'); await sleep(8000); s = await state(); ok('Q again returns to the video', s.mode === 'video', s);
  ok('no errors', !errors.length, errors);
  await browser.close();
})();
