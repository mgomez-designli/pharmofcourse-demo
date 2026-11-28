// Local preview server for the conference video.
// "/"      -> this folder (the video stage)
// "/app/*" -> the PharmOfCourse-v2 prototype, read-only (the real app screens)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 4190);
const HERE = __dirname;
const APP = path.resolve(HERE, '..', 'PharmOfCourse-v2');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
};

http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  let root = HERE;
  // STATIC=1 (set by the launcher inside dist/): the app screens are already in ./app, serve the folder as it is.
  if (!process.env.STATIC && (url === '/app' || url.startsWith('/app/'))) { root = APP; url = url.slice(4) || '/'; }
  if (url.endsWith('/')) url += 'index.html';
  const file = path.normalize(path.join(root, url));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    // App screens get the demo's helper added as they are served (the prototype's own files stay untouched).
    if (root === APP && file.endsWith('.html')) {
      const html = fs.readFileSync(file, 'utf8').replace(/<head[^>]*>/, m => m + '<script src="/app-agent.js"></script>');
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      return res.end(html);
    }
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) { // video seeking
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Number(range[2]) : stat.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Length': stat.size });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Conference video preview: http://localhost:${PORT}/`));
