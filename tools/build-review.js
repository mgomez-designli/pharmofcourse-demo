// Review pages for the clients: one self-contained HTML file per option (the video is inside the file), made to
// be uploaded to dshare (share.lab.designli.io). Comments are dshare's own: its "Comment" button pins a comment on
// an element of the page and quotes that element's text. So the page keeps one box under the video whose text is
// always the video's time and moment ("0:42 · Each answer locks when you submit."): a comment pinned on it carries
// the exact second by itself. The same text sits inside the <video> tag (its fallback content, never drawn), so a
// comment pinned on the video itself, which is where people click first, carries it too. The page stores and
// sends nothing.
//   FFMPEG=<path to ffmpeg.exe> node tools/build-review.js      (after tools/record.js)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const dir = path.resolve(__dirname, '..', 'video');
const out = path.join(dir, 'review');
fs.mkdirSync(out, { recursive: true });

const { OPTIONS } = require('./review-moments.js');   // the moments of each option, shared with build-review-pages.js
const speed = key => { try { const s = JSON.parse(fs.readFileSync(path.join(dir, 'raw', key + '.json'), 'utf8')).slow; return s > 1 ? `setpts=PTS/${s},` : ''; } catch (e) { return ''; } };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const o of OPTIONS) {
  // The small copy of the video is kept in video/small/ and reused unless the recording is newer (FRESH=1 forces it).
  const rawFile = ['.mp4', '.webm'].map(x => path.join(dir, 'raw', o.raw + x)).find(p => fs.existsSync(p)), small = path.join(dir, 'small', o.raw + '.mp4');
  fs.mkdirSync(path.dirname(small), { recursive: true });
  if (process.env.FRESH || !fs.existsSync(small) || fs.statSync(small).mtimeMs < fs.statSync(rawFile).mtimeMs)
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', rawFile, '-an', '-vf', speed(o.raw) + 'fps=60,scale=1280:720:flags=lanczos',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', small], { stdio: 'inherit' });
  const b64 = fs.readFileSync(small).toString('base64');
  const rows = o.moments.map(([t, label]) =>
    `<li data-t="${t}"><button type="button" class="t" data-t="${t}">${clock(t)}</button><span class="l">${esc(label)}</span></li>`).join('\n      ');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PharmOfCourse video · Option ${o.n}</title>
<style>
:root{--bg:#0f2b24;--panel:#163a31;--line:rgba(255,255,255,.14);--fg:#f6f7f2;--muted:#b9c9c1;--lime:#b7d24a;--ink:#10231d}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{width:min(100% - 32px,1080px);margin:0 auto;padding:36px 0 72px}
.eyebrow{margin:0 0 8px;color:var(--lime);font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
h1{margin:0 0 16px;font-size:clamp(28px,4.4vw,40px);line-height:1.15;letter-spacing:-.02em}
.how{margin:0 0 24px;padding:16px 20px 16px 40px;max-width:74ch;background:var(--panel);border:1px solid var(--line);border-radius:12px;color:var(--muted)}
.how li{display:list-item;padding:2px 0 2px 4px;border:0}
.how b{color:var(--fg);font-weight:600}
video{display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:14px;border:1px solid var(--line)}
.pinlabel{margin:16px 0 6px;color:var(--muted);font-size:14px}
.pin.is-playing{opacity:.55}
.pin{margin:0 0 32px;transition:opacity .2s;padding:16px 20px;border:2px solid var(--lime);border-radius:12px;background:rgba(183,210,74,.1);color:var(--lime);font-size:clamp(20px,3vw,26px);font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums}
h2{margin:0 0 4px;font-size:21px;letter-spacing:-.01em}
.hint{margin:0 0 14px;color:var(--muted);font-size:14.5px}
ol.moments{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.moments li{display:flex;align-items:center;gap:16px;padding:13px 16px;border-top:1px solid var(--line)}
.moments li:first-child{border-top:0}
.moments li.is-now{background:var(--panel)}
.moments li.is-now .l{font-weight:600}
.t{flex:none;min-width:64px;padding:7px 10px;border:1px solid var(--lime);border-radius:8px;background:transparent;color:var(--lime);font:inherit;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer}
.t:hover,li.is-now .t{background:var(--lime);color:var(--ink)}
.t:focus-visible{outline:3px solid #fff;outline-offset:2px}
.l{min-width:0}
footer{margin-top:26px;color:var(--muted);font-size:14px}
</style>
</head>
<body>
<main>
  <p class="eyebrow">PharmOfCourse · Conference video</p>
  <h1>Option ${o.n}</h1>
  <ol class="how">
    <li><b>Pause the video</b> where you would change something.</li>
    <li>Press <b>Comment</b> at the top of this page.</li>
    <li><b>Click the video</b> and write your comment. The time of the video is attached to it for you.</li>
  </ol>
  <video id="v" controls playsinline preload="metadata" src="data:video/mp4;base64,${b64}">0:00 · ${esc(o.moments[0][1])}</video>
  <p class="pinlabel">Pause the video to see the exact moment you are at:</p>
  <p class="pin" id="pin">0:00 · ${esc(o.moments[0][1])}</p>
  <h2>Moments in this video</h2>
  <p class="hint">Click a time to jump there.</p>
  <ol class="moments" id="moments">
      ${rows}
  </ol>
  <footer>The closing card carries a code. Scanning it opens three sample NAPLEX questions on your own phone.</footer>
</main>
<script>
(function(){
  var v = document.getElementById('v'), pin = document.getElementById('pin'), rows = [].slice.call(document.querySelectorAll('#moments li'));
  var clock = function(s){ return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); };
  var playing = false;
  var show = function(force){
    force = force === true;
    var t = v.currentTime, now = rows[0];
    rows.forEach(function(r){ if (+r.dataset.t <= t + .05) now = r; });
    rows.forEach(function(r){ if (r.classList.contains('is-now') !== (r === now)) r.classList.toggle('is-now', r === now); });
    // The two texts a pinned comment quotes (the green box, and the text inside the video tag) are NOT rewritten
    // while the video plays: changing the page once a second made the video stutter (measured 2026-11-30, worse
    // inside dshare). They are brought up to date when the video stops, and just before any click or key press.
    if (playing && !force) return;
    var text = clock(t) + ' · ' + now.querySelector('.l').textContent;
    if (pin.textContent !== text){ pin.textContent = text; v.textContent = text; }
  };
  ['timeupdate', 'seeked', 'loadedmetadata'].forEach(function(e){ v.addEventListener(e, show); });
  v.addEventListener('play', function(){ playing = true; pin.classList.add('is-playing'); });
  ['pause', 'ended', 'waiting'].forEach(function(e){ v.addEventListener(e, function(){ playing = e === 'waiting' ? playing : false; if (!playing) pin.classList.remove('is-playing'); show(true); }); });
  // Someone about to comment without pausing: the texts are made exact before dshare reads them.
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function(e){ addEventListener(e, function(){ show(true); }, true); });
  document.getElementById('moments').addEventListener('click', function(e){
    var b = e.target.closest('.t'); if (!b) return;
    v.currentTime = +b.dataset.t + .05; v.pause(); show(true);
  });
  show(true);
})();
</script>
</body>
</html>
`;
  const file = path.join(out, `PharmOfCourse video - Option ${o.n}.html`);
  fs.writeFileSync(file, html);
  console.log(path.basename(file), (fs.statSync(file).size / 1048576).toFixed(1) + ' MB');
}
