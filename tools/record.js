// Records one full loop of each look as a video file, straight from the page (Chrome captures its own tab).
//   node tools/record.js                 all three looks (the first two end on the play-alone code)
//   PAGES=show3.html node tools/record.js
// Needs `node serve.js` running. Writes raw recordings to video/raw/; tools/encode.js turns them into MP4.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:4190/';
const LOOKS = { 'show-solo.html': 'look-1', 'show2-solo.html': 'look-2', 'show3.html': 'look-3' };
const PAGES = (process.env.PAGES || Object.keys(LOOKS).join(',')).split(',');
const out = path.resolve(__dirname, '..', 'video', 'raw');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// SLOW: the page's clock runs this many times slower while it is recorded, and tools/encode.js speeds the video back
// up. Recorded at normal speed, every hiccup of the machine (an app screen loading, the encoder falling behind)
// stays in the video as a visible freeze; Miguel saw them (2026-11-30). Four times slower, a 250 ms hiccup is 60 ms.
const SLOW = +(process.env.SLOW || 4);
const MAXS = +(process.env.MAXS || 0);                 // stop after this many seconds of video (for tests)
// Runs first in every frame (the stage and the app screens inside the phone): timers, clocks and animation frames.
const slowClock = k => {
  if (k === 1 || window.__slow) return; window.__slow = k;
  const pnow = performance.now.bind(performance), dnow = Date.now.bind(Date), d0 = dnow();
  performance.now = () => pnow() / k;
  Date.now = () => d0 + (dnow() - d0) / k;
  const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame;
  window.setTimeout = (fn, ms, ...a) => st(fn, (+ms || 0) * k, ...a);
  window.setInterval = (fn, ms, ...a) => si(fn, (+ms || 0) * k, ...a);
  // The frame's own timestamp is not used: with the animation speed lowered Chrome already scales it, and a second
  // division sent every tween far off. The slowed clock is the one source of time.
  window.requestAnimationFrame = cb => raf(() => cb(performance.now()));
};
fs.mkdirSync(out, { recursive: true });

(async () => {
  for (const file of PAGES) {
    const name = LOOKS[file] || file.replace('.html', '');
    const browser = await puppeteer.launch({ protocolTimeout: 0,
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
      // Measured 2026-11-30 on this machine, frames really recorded per second at 1920 x 1080: VP9 asking for 30 = 12
      // (visibly stuck), VP8 or H.264 asking for 30 = 25, H.264 asking for 60 with the GPU on = 45. Hence these flags,
      // H.264 first and a request for 60; tools/encode.js then lays the frames on an even 30 per second.
      args: ['--window-size=1920,1080', '--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', '--hide-scrollbars',
        '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu-rasterization']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    const client = await page.createCDPSession();
    await client.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: out });
    await page.evaluateOnNewDocument(slowClock, SLOW);
    await client.send('Animation.enable'); await client.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });   // CSS and el.animate()
    await page.goto(BASE + file + '?bare', { waitUntil: 'load' });
    await sleep(6000 + 3000 * SLOW);                    // fonts, both app screens loaded and cached
    const marker = file === 'show3.html' ? 'LOOPID' : 'runId';
    const restart = file === 'show3.html' ? 'TOK++; play();' : 'play(0);';
    const started = await client.send('Runtime.evaluate', { userGesture: true, awaitPromise: true, returnByValue: true, expression: `(async () => {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, width: 1920, height: 1080, cursor: 'never' }, audio: false, preferCurrentTab: true });
      const type = ['video/mp4;codecs=avc1.640028', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      window.__ext = type.indexOf('mp4') > 0 ? 'mp4' : 'webm';
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 20000000 });
      const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      window.__rec = { rec, chunks, stream, done: new Promise(r => rec.onstop = r) };
      ${restart}
      window.__mark = ${marker}; window.__t0 = performance.now();
      rec.start(1000);
      const s = stream.getVideoTracks()[0].getSettings();
      return type + ' ' + s.width + 'x' + s.height + ' @' + s.frameRate;
    })()` });
    if (started.exceptionDetails) { console.log(file, 'could not start:', started.exceptionDetails.exception.description); await browser.close(); continue; }
    const t0 = Date.now();
    console.log(file, 'recording', started.result.value);
    await page.waitForFunction(`${marker} !== window.__mark` + (MAXS ? ` || performance.now() - window.__t0 > ${MAXS * 1000}` : ''), { timeout: 240000 * SLOW, polling: 50 });
    const secs = (Date.now() - t0) / 1000;
    for (const old of ['.mp4', '.webm']) fs.rmSync(path.join(out, name + old), { force: true });   // one recording per look
    const ext = await page.evaluate(async n => {
      const r = window.__rec; r.rec.stop(); await r.done; r.stream.getTracks().forEach(t => t.stop());
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(r.chunks, { type: 'video/' + window.__ext })); a.download = n + '.' + window.__ext; document.body.appendChild(a); a.click();
      return window.__ext;
    }, name);
    const target = path.join(out, name + '.' + ext);
    fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify({ slow: SLOW }));      // encode.js and build-review.js speed it back up
    for (let i = 0; i < 120 && !(fs.existsSync(target) && !fs.existsSync(target + '.crdownload')); i++) await sleep(500);
    await sleep(1000);
    console.log(file, '->', path.relative(process.cwd(), target), fs.existsSync(target) ? (fs.statSync(target).size / 1048576).toFixed(1) + ' MB' : 'MISSING', '| loop', (secs / SLOW).toFixed(1) + ' s of video, recorded ' + SLOW + 'x slower,', '| errors:', errors.length ? errors : 'none');
    await browser.close();
  }
})();
