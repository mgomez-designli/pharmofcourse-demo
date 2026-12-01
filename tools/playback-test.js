// How smoothly does a review page play its video? Counts the frames the browser really presents over 20 s and the
// gaps between them.   FILE=<html file> [HEADFUL=1] node tools/playback-test.js
const puppeteer = require('puppeteer-core');
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
  const file = path.resolve(process.env.FILE);
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: process.env.HEADFUL ? false : 'new',
    args: ['--autoplay-policy=no-user-gesture-required', '--window-size=1400,900', '--window-position=-2600,0', '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows'], defaultViewport: process.env.HEADFUL ? null : { width: 1400, height: 900 } });
  const page = (await browser.pages())[0];
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await page.waitForFunction('document.getElementById("v").readyState >= 2', { timeout: 30000 });
  const r = await page.evaluate(async () => {
    const v = document.getElementById('v'); v.muted = true; v.currentTime = +(new URLSearchParams(location.search).get('from') || 5);
    await new Promise(r => v.addEventListener('seeked', r, { once: true }));
    const gaps = []; let last = 0, media0 = 0, n = 0;
    const cb = (now, meta) => { if (last) gaps.push(now - last); else media0 = meta.mediaTime; last = now; n++; v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb);
    const t0 = performance.now(); await v.play(); await new Promise(r => setTimeout(r, 20000)); v.pause();
    const q = v.getVideoPlaybackQuality(), s = [...gaps].sort((a, b) => a - b), c = a => gaps.filter(x => x > a).length;
    return { presented: n, perSecond: +(n / 20).toFixed(1), mediaAdvanced: +(v.currentTime - media0).toFixed(1), wall: +((performance.now() - t0) / 1000).toFixed(1), dropped: q.droppedVideoFrames, total: q.totalVideoFrames,
      gapMedian: +s[s.length >> 1].toFixed(1), gapP95: +s[Math.floor(s.length * .95)].toFixed(0), gapMax: +s[s.length - 1].toFixed(0), over34: c(34), over50: c(50), over100: c(100) };
  });
  console.log(path.basename(file), JSON.stringify(r));
  await browser.close();
})().catch(e => { console.log('ERROR', String(e).slice(0, 300)); process.exit(1); });
