// The packages the clients download from Google Drive: one zip per option, each opened by a double-click on
// "OPEN THE DEMO.html" (Miguel, 2026-11-30: one zip for each option, not one zip with the three inside).
// Run tools/build-dist.js first: it takes its files from dist/.
//   node tools/build-client.js
//   node tools/build-client.js --no-downloads   builds them without touching the copies in Downloads
// Options are numbered as the clients see them on the review platform:
//   Option 1 = third look (show3.html) · Option 2 = second look (show2-solo.html) · Option 3 = first look (show-solo.html).
// For looks one and two the page is the one whose end card is always the play-alone quiz, like Option 1, so the
// code works with nobody running a live quiz.
// Writes dist-client/Option N/ and dist-client/PharmOfCourse-demo - Option N.zip, plus copies of the zips in Downloads.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const base = path.join(root, 'dist-client');
const down = path.join(os.homedir(), 'Downloads');
const SKIP = new Set(['START.bat', 'serve.ps1', 'start.command', 'READ ME.txt', '.nojekyll', 'index.html']);
const OPTIONS = [
  { n: 1, page: 'show3.html', readme: 'READ ME - third look.txt', drop: ['show.html', 'show-live.html', 'show-solo.html', 'show2.html', 'show2-live.html', 'show2-solo.html'] },
  { n: 2, page: 'show2-solo.html', readme: 'READ ME - option.txt', drop: ['show3.html', 'show.html', 'show-live.html', 'show-solo.html'] },
  { n: 3, page: 'show-solo.html', readme: 'READ ME - option.txt', drop: ['show3.html', 'show2.html', 'show2-live.html', 'show2-solo.html'] },
];

fs.rmSync(base, { recursive: true, force: true });
for (const o of OPTIONS) {
  const out = path.join(base, 'Option ' + o.n);
  fs.mkdirSync(out, { recursive: true });
  for (const e of fs.readdirSync(dist, { withFileTypes: true })) {
    if (SKIP.has(e.name) || o.drop.includes(e.name) || e.name.startsWith('OPEN THE DEMO')) continue;
    fs.cpSync(path.join(dist, e.name), path.join(out, e.name), { recursive: true });
  }
  fs.writeFileSync(path.join(out, 'OPEN THE DEMO.html'),
    `<!doctype html><meta charset="utf-8"><title>PharmOfCourse demo</title><meta http-equiv="refresh" content="0;url=${o.page}"><a href="${o.page}">Open the PharmOfCourse demo (Option ${o.n})</a>\n`);
  fs.writeFileSync(path.join(out, 'READ ME.txt'), fs.readFileSync(path.join(root, 'offline', o.readme), 'utf8').replace(/\r?\n/g, '\r\n'));
  const name = `PharmOfCourse-demo - Option ${o.n}.zip`, zip = path.join(base, name);
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${out}\\*' -DestinationPath '${zip}'`], { stdio: 'pipe' });
  if (!process.argv.includes('--no-downloads') && fs.existsSync(down)) fs.copyFileSync(zip, path.join(down, name));
  console.log(`${name}: ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB, opens ${o.page}`);
}
