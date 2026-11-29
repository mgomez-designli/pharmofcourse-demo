// Builds dist/: a self-contained static folder that any static host can serve, or a laptop with no internet.
//   node tools/build-dist.js
// Only the combined page (video + live demo + quiz) is delivered, in its two looks:
//   "/" (also /show.html) = first look · /show2.html = second look · /show3.html = third look (edited by hand). The video-only and live-only pages stay local.
// It also writes PharmOfCourse-demo-offline.zip next to dist/ (the same folder, zipped, to hand over).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const app = path.resolve(root, '..', 'PharmOfCourse-v2');   // the real app screens (read-only source)
const dist = path.join(root, 'dist');
const home = 'show.html';

require('./build-show.js');                                   // show.html always matches the current storyboard

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'app'), { recursive: true });
for (const dir of ['pages', 'css', 'js', 'assets']) fs.cpSync(path.join(app, dir), path.join(dist, 'app', dir), { recursive: true });
fs.copyFileSync(path.join(root, 'show.html'), path.join(dist, 'show.html'));
fs.copyFileSync(path.join(root, home), path.join(dist, 'index.html'));
// The live quiz: big screen, phones, and the two small libraries they use (the quiz itself needs internet).
for (const f of ['quiz.html', 'play.html', 'quiz-common.js', 'show-live.html', 'show-solo.html', 'show2.html', 'show2-live.html', 'show2-solo.html', 'show3.html']) fs.copyFileSync(path.join(root, f), path.join(dist, f));
fs.cpSync(path.join(root, 'vendor'), path.join(dist, 'vendor'), { recursive: true });
fs.writeFileSync(path.join(dist, '.nojekyll'), '');           // GitHub Pages: serve the files exactly as they are

// Each app screen carries the demo's helper, so the phone works even when the folder is opened straight from disk.
fs.copyFileSync(path.join(root, 'app-agent.js'), path.join(dist, 'app-agent.js'));
for (const f of fs.readdirSync(path.join(dist, 'app', 'pages')).filter(f => f.endsWith('.html'))) {
  const p = path.join(dist, 'app', 'pages', f), t = fs.readFileSync(p, 'utf8');
  if (!/<head[^>]*>/.test(t)) throw new Error('No <head> in app page ' + f);
  fs.writeFileSync(p, t.replace(/<head[^>]*>/, m => m + '<script src="../../app-agent.js"></script>'));
}
// The file to double-click. It only forwards to the demo.
fs.writeFileSync(path.join(dist, 'OPEN THE DEMO.html'), '<!doctype html><meta charset="utf-8"><title>PharmOfCourse demo</title><meta http-equiv="refresh" content="0;url=index.html"><a href="index.html">Open the PharmOfCourse demo</a>\n');
fs.writeFileSync(path.join(dist, 'OPEN THE DEMO - third look.html'), '<!doctype html><meta charset="utf-8"><title>PharmOfCourse demo</title><meta http-equiv="refresh" content="0;url=show3.html"><a href="show3.html">Open the PharmOfCourse demo (third look)</a>\n');
fs.writeFileSync(path.join(dist, 'OPEN THE DEMO - second look.html'), '<!doctype html><meta charset="utf-8"><title>PharmOfCourse demo</title><meta http-equiv="refresh" content="0;url=show2.html"><a href="show2.html">Open the PharmOfCourse demo (second look)</a>\n');

// Fonts travel with the folder, so nothing is fetched from the internet. The app's own stylesheet imports
// Google Fonts; in this copy that import points at the bundled files instead (the source prototype is untouched).
fs.cpSync(path.join(root, 'fonts'), path.join(dist, 'fonts'), { recursive: true });
const baseCss = path.join(dist, 'app', 'css', 'base.css');
const css = fs.readFileSync(baseCss, 'utf8');
const marker = "@import url('https://fonts.googleapis.com";
const at = css.indexOf(marker);
if (at < 0) throw new Error('The Google Fonts import in the app stylesheet was not found; the offline copy would need internet.');
const end = css.indexOf(';', at) + 1;
fs.writeFileSync(baseCss, css.slice(0, at) + "@import url('../../fonts/fonts.css');" + css.slice(end));

// Browsers keep a copy of each page for a while, and a page from one build next to a script from another breaks.
// Every build gets a stamp: scripts are requested with it, and each page checks the stamp once when it opens and
// reloads itself if the site has a newer build.
const stamp = Date.now().toString(36);
fs.writeFileSync(path.join(dist, 'version.json'), JSON.stringify({ v: stamp }));
const fresh = `<script>(function(){var v='${stamp}';fetch('version.json?'+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){
  if(!j.v||j.v===v)return;try{if(sessionStorage.getItem('poc-build')===j.v)return;sessionStorage.setItem('poc-build',j.v)}catch(e){}
  var u=new URL(location.href);u.searchParams.set('v',j.v);location.replace(u.href)}).catch(function(){})})();</script>`;
for (const f of fs.readdirSync(dist).filter(f => f.endsWith('.html') && !f.startsWith('OPEN THE DEMO'))) {
  let t = fs.readFileSync(path.join(dist, f), 'utf8');
  for (const src of ['quiz-common.js', 'vendor/peerjs.min.js', 'vendor/qrcode.js']) t = t.split('src="' + src + '"').join('src="' + src + '?v=' + stamp + '"');
  if (!t.includes('<head>')) throw new Error('No <head> in ' + f);
  fs.writeFileSync(path.join(dist, f), t.replace('<head>', '<head>\n' + fresh));
}

// Offline launchers: nothing to install. Windows uses its built-in PowerShell, Mac its built-in Ruby or Python.
fs.copyFileSync(path.join(root, 'offline', 'serve.ps1'), path.join(dist, 'serve.ps1'));
fs.copyFileSync(path.join(root, 'offline', 'READ ME.txt'), path.join(dist, 'READ ME.txt'));
fs.writeFileSync(path.join(dist, 'START.bat'),
  ['@echo off', 'title PharmOfCourse demo', 'powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"', ''].join('\r\n'));
fs.writeFileSync(path.join(dist, 'start.command'), [
  '#!/bin/sh',
  '# PharmOfCourse demo - local launcher for Mac. Needs nothing installed and no internet.',
  'cd "$(dirname "$0")"',
  'PORT=4190',
  'echo; echo "  PharmOfCourse demo is running at http://localhost:$PORT/"',
  'echo "  Keep this window open while you present. Close it to stop."; echo',
  '(sleep 1; open "http://localhost:$PORT/") &',
  'if [ -x /usr/bin/ruby ]; then exec /usr/bin/ruby -run -e httpd . -p $PORT --bind-address=127.0.0.1 2>/dev/null',
  'else exec python3 -m http.server $PORT --bind 127.0.0.1 2>/dev/null; fi',
  ''].join('\n'), { mode: 0o755 });

// Nothing in the folder may load from the internet.
let files = 0, bytes = 0;
(function walk(d){
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    files++; bytes += fs.statSync(p).size;
    if (['.html', '.css'].includes(path.extname(e.name))) {
      const text = fs.readFileSync(p, 'utf8');
      for (const bad of ['fonts.googleapis.com', 'fonts.gstatic.com', 'src="http', "@import url('http", '@import url("http', 'rel="stylesheet" href="http'])
        if (text.includes(bad)) throw new Error('Loads from the internet (' + bad + '): ' + p);
    }
  }
})(dist);

// The zip to hand over. PowerShell's own zipper, so nothing extra is needed on this machine.
const zip = path.join(root, 'PharmOfCourse-demo-offline.zip');
fs.rmSync(zip, { force: true });
try {
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${dist}\\*' -DestinationPath '${zip}'`], { stdio: 'pipe' });
} catch (e) { console.warn('Zip not written (dist/ itself is fine): ' + String(e.message).split('\n')[0]); }

console.log(`dist/ ready: ${files} files, ${(bytes / 1048576).toFixed(1)} MB. "/" opens ${home}.` + (fs.existsSync(zip) ? ` Zip: ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB.` : ''));
