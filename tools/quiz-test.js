// Plays a whole live quiz: the big screen plus two phones, in one browser. Needs internet (the phones reach
// the big screen through a public connection service).   node tools/quiz-test.js
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:4190/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const errors = [];
  const watch = (page, who) => { page.on('pageerror', e => errors.push(who + ': ' + e)); page.on('console', m => { if (m.type() === 'error') errors.push(who + ': ' + m.text()); }); };

  const tv = await browser.newPage(); await tv.setViewport({ width: 1920, height: 1080 }); watch(tv, 'tv');
  await tv.goto(BASE + 'quiz.html', { waitUntil: 'load' });
  await tv.waitForFunction(() => document.getElementById('status').textContent.startsWith('Ready'), { timeout: 20000 });
  const joinUrl = BASE + 'play.html?r=' + await tv.evaluate(() => quizRoom());   // the test phones use this same copy
  console.log('the code on screen points to', await tv.evaluate(() => quizJoinUrl()));
  console.log('big screen ready, phones join at', joinUrl);
  await tv.screenshot({ path: 'shots/quiz-lobby-empty.png' });

  // Each phone is its own private window, like two different people.
  const phones = [];
  for (const who of [{ name: 'Ana', email: 'ana@example.com' }, { name: 'Luis', email: 'luis@example.com' }]) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); watch(p, who.name);
    await p.goto(joinUrl, { waitUntil: 'load' });
    if (who.name === 'Ana') { await p.click('#join button'); console.log('empty form says:', await p.$eval('#join-error', e => e.textContent)); }
    await p.type('#name', who.name); await p.type('#email', who.email); await p.click('#join button');
    phones.push({ ...who, p });
  }
  await tv.waitForFunction(() => players.size === 2, { timeout: 30000 });
  console.log('lobby:', await tv.$eval('#count', e => e.textContent), '|', await tv.$$eval('#chips span', a => a.map(e => e.textContent)));
  console.log('Ana sees:', await phones[0].p.$eval('#wait-title', e => e.textContent));
  await tv.screenshot({ path: 'shots/quiz-lobby.png' });
  await phones[0].p.screenshot({ path: 'shots/quiz-phone-lobby.png' });

  // Ana always answers right and first; Luis always picks A, a little later.
  const right = await tv.evaluate(() => QUESTIONS.map(q => q.right));
  await tv.keyboard.press('Space');
  for (let i = 0; i < right.length; i++) {
    await phones[0].p.waitForFunction(n => document.getElementById('q-step').textContent.startsWith('Question ' + n) && !document.querySelector('#q-opts button').disabled, { timeout: 15000 }, i + 1);
    if (i === 0) { await tv.screenshot({ path: 'shots/quiz-question.png' }); await phones[0].p.screenshot({ path: 'shots/quiz-phone-question.png' }); }
    await sleep(700); await phones[0].p.click('#q-opts button:nth-child(' + (right[i] + 1) + ')'); await phones[0].p.click('#q-next');
    await sleep(1500); await phones[1].p.click('#q-opts button:nth-child(1)'); await phones[1].p.click('#q-next');
    await tv.waitForFunction(() => phase === 'reveal', { timeout: 15000 });      // both answered, so it reveals by itself
    await sleep(400);
    console.log('question', i + 1, '| screen:', await tv.$eval('#q-why', e => e.textContent), '| Ana:', await phones[0].p.$eval('#q-note', e => e.textContent));
    if (i === 0) { await tv.screenshot({ path: 'shots/quiz-reveal.png' }); await phones[1].p.screenshot({ path: 'shots/quiz-phone-reveal.png' }); }
    await tv.keyboard.press('Space');
  }
  await tv.waitForFunction(() => phase === 'final', { timeout: 15000 }); await sleep(600);
  console.log('winner on screen:', await tv.$eval('#w-name', e => e.textContent), await tv.$eval('#w-score', e => e.textContent), '|', await tv.$$eval('#board div', a => a.map(e => e.textContent)));
  for (const ph of phones) console.log(ph.name, 'sees:', await ph.p.$eval('#f-title', e => e.textContent), await ph.p.$eval('#f-place', e => e.textContent));
  console.log('Luis, last button:', await phones[1].p.$eval('#app-link', e => e.textContent.trim() + ' -> ' + e.href), '| discount on the page:', await phones[1].p.evaluate(() => /discount/i.test(document.body.innerText)));
  await tv.screenshot({ path: 'shots/quiz-final.png' }); await phones[1].p.screenshot({ path: 'shots/quiz-phone-final.png' });
  console.log('saved on the big screen computer:', await tv.evaluate(() => Object.values(leads())));

  // The video and the quiz share the browser: the video's "new student" reset must not erase the emails or the room.
  const room = await tv.evaluate(() => quizRoom());
  await tv.goto(BASE + 'show.html', { waitUntil: 'load' }); await sleep(4000);
  const after = await tv.evaluate(() => ({ room: quizRoom(), emails: Object.keys(JSON.parse(localStorage.getItem('poc-quiz-leads') || '{}')).length, qr: !!document.querySelector('#outro-qr svg path') }));
  console.log('after opening the video:', JSON.stringify(after), after.room === room ? '(same room)' : '(ROOM CHANGED)');
  await tv.evaluate(() => { document.getElementById('outro').classList.add('is-on'); }); await sleep(900);
  await tv.screenshot({ path: 'shots/show-endcard.png' });
  await tv.keyboard.press('q'); await sleep(2500);
  console.log('Q from the video opens:', tv.url());
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
