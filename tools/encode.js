// Turns the raw recordings in video/raw/ into MP4 files that play everywhere (H.264, 30 fps, seekable).
//   FFMPEG=<path to ffmpeg.exe> node tools/encode.js
// ffmpeg is not installed on this machine; the npm package "ffmpeg-static" brings one.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const dir = path.resolve(__dirname, '..', 'video');
// A recording made with the page's clock slowed (tools/record.js, SLOW) is sped back up by the same factor.
const speed = key => { try { const s = JSON.parse(fs.readFileSync(path.join(dir, 'raw', key + '.json'), 'utf8')).slow; return s > 1 ? `setpts=PTS/${s},` : ''; } catch (e) { return ''; } };
const NAMES = { 'look-3': 'PharmOfCourse - Option 1', 'look-2': 'PharmOfCourse - Option 2', 'look-1': 'PharmOfCourse - Option 3' };
for (const f of fs.readdirSync(path.join(dir, 'raw')).filter(f => /.(webm|mp4)$/.test(f))) {
  const key = f.replace(/.(webm|mp4)$/, ''), dst = path.join(dir, (NAMES[key] || key) + '.mp4');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', path.join(dir, 'raw', f), '-an', '-vf', speed(key) + 'fps=60,scale=1920:1080:flags=lanczos', '-c:v', 'libx264',
    '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst], { stdio: 'inherit' });
  const probe = (() => { try { execFileSync(ffmpeg, ['-hide_banner', '-i', dst], { stdio: 'pipe' }); } catch (e) { return String(e.stderr); } return ''; })();
  console.log(path.basename(dst), (fs.statSync(dst).size / 1048576).toFixed(1) + ' MB', '|', (probe.match(/Duration: [\d:.]+/) || [''])[0], '|', (probe.match(/Video: .*/) || [''])[0].slice(0, 90));
}
