// The offline package with the third look only (run tools/build-dist.js first: it takes its files from dist/).
// Writes dist-third/ and PharmOfCourse-demo.zip next to it, plus a copy of the zip in Downloads.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'dist-third');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
for (const f of ['show3.html', 'app-agent.js', 'quiz-common.js', 'version.json']) fs.copyFileSync(path.join(dist, f), path.join(out, f));
fs.copyFileSync(path.join(dist, 'vendor', 'qrcode.js'), path.join(out, 'vendor', 'qrcode.js'));
for (const d of ['app', 'fonts']) fs.cpSync(path.join(dist, d), path.join(out, d), { recursive: true });
fs.writeFileSync(path.join(out, 'OPEN THE DEMO.html'), '<!doctype html><meta charset="utf-8"><title>PharmOfCourse demo</title><meta http-equiv="refresh" content="0;url=show3.html"><a href="show3.html">Open the PharmOfCourse demo</a>\n');
fs.writeFileSync(path.join(out, 'READ ME.txt'), fs.readFileSync(path.join(root, 'offline', 'READ ME - third look.txt'), 'utf8').replace(/\r?\n/g, '\r\n'));

const zip = path.join(root, 'PharmOfCourse-demo.zip');
fs.rmSync(zip, { force: true });
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${out}\\*' -DestinationPath '${zip}'`], { stdio: 'pipe' });
const down = path.join(os.homedir(), 'Downloads');
if (fs.existsSync(down)) fs.copyFileSync(zip, path.join(down, 'PharmOfCourse-demo.zip'));
let files = 0; (function walk(d){ for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : files++; })(out);
console.log(`dist-third/ ready: ${files} files. Zip: ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB.`);
