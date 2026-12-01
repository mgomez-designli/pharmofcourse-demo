// The phone quiz lives on the PharmOfCourse site; the videos and the big screen live here. This checks the two
// halves together:
//   1. the codes of the three looks and of the big screen point to the new address;
//   2. a live quiz: this repository's big screen, with two phones playing the copy hosted at the new address;
//   3. the play-alone game at the new address, from the first screen to "Learn more";
//   4. play.html at the old GitHub Pages address sends the phone to the new one with every parameter, and the
//      videos at the old address do not redirect.
//   node tools/domain-test.js                      phones at QUIZ_PUBLIC (the real site)
//   PHONE=http://127.0.0.1:4191/demo/ node tools/domain-test.js      phones at another copy of the landing's /demo/
// Needs `node serve.js` running, internet (the live quiz uses the public PeerJS service) and, for step 4, dist/.
// The players use @example.com addresses, which the quiz never sends to analytics.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:4190/';
const OLD = 'https://mgomez-designli.github.io/pharmofcourse-demo/';
const dist = path.resolve(__dirname, '..', 'dist');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (ok, text) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + text); };

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const errors = [];
  const watch = (page, who) => { page.on('pageerror', e => errors.push(who + ': ' + e)); page.on('console', m => { if (m.type() === 'error') errors.push(who + ': ' + m.text()); }); };

  // 1. The codes.
  const tv = await browser.newPage(); await tv.setViewport({ width: 1920, height: 1080 }); watch(tv, 'big screen');
  await tv.goto(BASE + 'quiz.html', { waitUntil: 'load' });
  const PUBLIC = await tv.evaluate(() => QUIZ_PUBLIC);
  const PHONE = process.env.PHONE || PUBLIC;
  console.log('QUIZ_PUBLIC:', PUBLIC, '| phones in this run play at:', PHONE);
  check(PUBLIC === 'https://www.pharmofcourse.com/demo/', 'QUIZ_PUBLIC is the new address, with the final "/"');
  for (const look of ['show3.html', 'show2.html', 'show.html']) {
    const p = await browser.newPage(); await p.goto(BASE + look, { waitUntil: 'load' }); await sleep(2500);
    const got = await p.evaluate(() => ({ url: quizSoloUrl(), drawn: !!document.querySelector('#outro-qr svg path') }));
    check(got.drawn && got.url === PUBLIC + 'play.html?solo=1', look + ' code -> ' + got.url);
    await p.close();
  }
  await tv.waitForFunction(() => document.getElementById('status').textContent.startsWith('Ready'), { timeout: 20000 });
  const room = await tv.evaluate(() => quizRoom());
  const join = await tv.evaluate(() => quizJoinUrl());
  check(join === PUBLIC + 'play.html?r=' + room, 'big screen code (page on ' + new URL(BASE).host + ') -> ' + join);
  check(await tv.evaluate(() => QUIZ_PREFIX) === 'pharmofcourse-quiz-', 'room prefix is pharmofcourse-quiz-');

  // 2. Live quiz across the two sites.
  const phones = [];
  for (const who of [{ name: 'Ana', email: 'ana@example.com' }, { name: 'Luis', email: 'luis@example.com' }]) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); watch(p, who.name);
    const res = await p.goto(PHONE + 'play.html?r=' + room, { waitUntil: 'load' });
    if (who.name === 'Ana') check(res.status() === 200 && !!(await p.$('#join')), 'phone page answers at ' + PHONE + 'play.html (' + res.status() + ')');
    if (!(await p.$('#join'))) throw new Error('the quiz is not at ' + PHONE + ' yet');
    await p.type('#name', who.name); await p.type('#email', who.email); await p.click('#join button');
    phones.push({ ...who, p });
  }
  await tv.waitForFunction(() => players.size === 2, { timeout: 30000 });
  check(true, 'both phones reached the big screen: ' + (await tv.$$eval('#chips span', a => a.map(e => e.textContent))).join(', '));
  const right = await tv.evaluate(() => QUESTIONS.map(q => q.right));
  await tv.keyboard.press('Space');
  for (let i = 0; i < right.length; i++) {
    await phones[0].p.waitForFunction(n => document.getElementById('q-step').textContent.startsWith('Question ' + n) && !document.querySelector('#q-opts button').disabled, { timeout: 15000 }, i + 1);
    const same = await phones[0].p.$eval('#q-text', e => e.textContent) === await tv.evaluate(n => QUESTIONS[n].text, i);
    await sleep(700); await phones[0].p.click('#q-opts button:nth-child(' + (right[i] + 1) + ')'); await phones[0].p.click('#q-next');
    await sleep(1500); await phones[1].p.click('#q-opts button:nth-child(' + ((right[i] + 1) % 4 + 1) + ')'); await phones[1].p.click('#q-next');
    await tv.waitForFunction(() => phase === 'reveal', { timeout: 15000 }); await sleep(400);
    check(same, 'question ' + (i + 1) + ' is the same on both sides | Ana: ' + await phones[0].p.$eval('#q-note', e => e.textContent) + ' | Luis: ' + await phones[1].p.$eval('#q-note', e => e.textContent));
    await tv.keyboard.press('Space');
  }
  await tv.waitForFunction(() => phase === 'final', { timeout: 15000 }); await sleep(600);
  const winner = await tv.$eval('#w-name', e => e.textContent);
  check(winner === 'Ana', 'winner on the big screen: ' + winner + ' ' + await tv.$eval('#w-score', e => e.textContent));
  for (const ph of phones) console.log('     ' + ph.name + ' sees: ' + await ph.p.$eval('#f-title', e => e.textContent) + ' ' + await ph.p.$eval('#f-place', e => e.textContent));
  await phones[0].p.screenshot({ path: 'shots/domain-live-final.png' });

  // 3. Play alone at the new address.
  const solo = await (await browser.createBrowserContext()).newPage(); await solo.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); watch(solo, 'solo');
  await solo.goto(PHONE + 'play.html?solo=1', { waitUntil: 'load' });
  await solo.type('#name', 'Ana');
  if (await solo.$eval('#email-field', e => !e.hidden)) await solo.type('#email', 'ana@example.com');
  await solo.click('#join button');
  for (let i = 0; i < right.length; i++) {
    await solo.waitForFunction(n => document.getElementById('q-step').textContent.startsWith('Question ' + n) && !document.querySelector('#q-opts button').disabled, { timeout: 8000 }, i + 1);
    await sleep(500); await solo.click('#q-opts button:nth-child(' + (right[i] + 1) + ')'); await solo.click('#q-next'); await sleep(300); await solo.click('#q-next');
  }
  await sleep(400);
  const end = await solo.evaluate(() => ({ title: document.getElementById('f-title').textContent, place: document.getElementById('f-place').textContent + ' ' + document.getElementById('f-place-label').textContent,
    more: (a => a.hidden ? '(hidden)' : a.href)(document.getElementById('app-link')) }));
  check(/3/.test(end.place), 'play alone, all three answered: ' + end.title + ' | ' + end.place + ' | Learn more -> ' + end.more);
  await solo.screenshot({ path: 'shots/domain-solo-final.png' });

  // 4. The old address. Its pages are answered from dist/ and the new site by a blank page, so this step
  //    does not depend on either being online.
  const old = await (await browser.createBrowserContext()).newPage(); await old.setRequestInterception(true);
  old.on('request', r => {
    const u = new URL(r.url());
    if (r.url().startsWith(OLD)) {
      const file = path.join(dist, decodeURIComponent(u.pathname.slice(new URL(OLD).pathname.length)) || 'index.html');
      return fs.existsSync(file) && fs.statSync(file).isFile()
        ? r.respond({ status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) })
        : r.respond({ status: 404, body: '' });
    }
    if (u.hostname === 'www.pharmofcourse.com') return r.respond({ status: 200, contentType: 'text/html', body: '<title>new site</title>' });
    r.abort();
  });
  for (const q of ['?solo=1', '?r=ABCDE', '?r=ABCDE&utm_source=booth&utm_medium=qr#top', '']) {
    await old.goto(OLD + 'play.html' + q, { waitUntil: 'load' }); await sleep(300);
    check(old.url() === 'https://www.pharmofcourse.com/demo/play.html' + q, 'old play.html' + q + ' -> ' + old.url());
  }
  for (const look of ['show3.html', 'show2.html', 'show.html', 'quiz.html']) {
    await old.goto(OLD + look, { waitUntil: 'load' }); await sleep(300);
    check(old.url() === OLD + look, 'old ' + look + ' stays where it is');
  }

  check(!errors.length, 'page errors: ' + (errors.length ? errors.join(' | ') : 'none'));
  await browser.close();
  console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('STOPPED:', e.message); process.exit(1); });
