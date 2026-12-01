// When does each step start in a loop of each look? Prints seconds from the start of the loop (the recordings
// in video/ start at the same instant), to build the chapter list of the review pages.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:4190/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const all = {};
  for (const file of ['show-solo.html', 'show2-solo.html', 'show3.html']) {
    const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
    const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
    await page.goto(BASE + file + '?bare', { waitUntil: 'load' });
    await sleep(6000);
    const three = file === 'show3.html';
    await page.evaluate(three => {
      window.__marks = []; const t0 = performance.now();
      const add = label => window.__marks.push([+((performance.now() - t0) / 1000).toFixed(1), label]);
      if (three) {
        const orig = window.runScene; window.runScene = function (name) { add(name); return orig.apply(this, arguments); };
        TOK++; play(); window.__mark = LOOPID;
      } else {
        let last = null;
        setInterval(() => {
          const outro = document.getElementById('outro').classList.contains('is-on');
          const label = outro ? 'end card' : document.getElementById('copy').classList.contains('is-out') ? null : document.getElementById('step').textContent.trim() + ' | ' + document.getElementById('title').textContent.trim();
          if (label && label !== last) { last = label; add(label); }
        }, 50);
        play(0); window.__mark = runId;
      }
    }, three);
    await page.waitForFunction(three ? 'LOOPID !== window.__mark' : 'runId !== window.__mark', { timeout: 240000, polling: 100 });
    all[file] = await page.evaluate(() => window.__marks);
    console.log('\n' + file); all[file].forEach(m => console.log('  ' + String(m[0]).padStart(5), m[1]));
    await browser.close();
  }
  fs.mkdirSync(path.resolve(__dirname, '..', 'video'), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, '..', 'video', 'timings.json'), JSON.stringify(all, null, 1));
})();
