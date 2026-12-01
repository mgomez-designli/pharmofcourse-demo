// One self-contained page with the three print designs (flyer, 4 x 6 card, business card), to upload to dshare so
// the clients can comment on them. The designs come from Miguel's Claude Design canvas "PharmOfCourse Flyer"; their
// sources are copied in print-review/src/ (artboard files + the two images). The other two artboards of that canvas
// (the 60-second challenge) are left out on purpose: he asked for these three only.
//   node tools/build-print-review.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'print-review', 'src');
const ACCENT = '#b1c74b';                                           // the canvas's default accent
const uri = (file, type) => `data:${type};base64,` + fs.readFileSync(file).toString('base64');
const IMAGES = { '/_blob/224bfdffda061b36ffbc48d13cae7379': uri(path.join(src, 'logo.png'), 'image/png'),
                 '/_blob/cccc52c0e5d349e5f470c8ed6b345285': uri(path.join(src, 'home-screen.png'), 'image/png') };
const FONTS = ['latin', 'latin-ext'].map(s => uri(path.join(root, 'fonts', `plus-jakarta-sans-${s}.woff2`), 'font/woff2'));

const board = file => {
  const h = fs.readFileSync(path.join(src, file), 'utf8');
  let body = h.slice(h.indexOf('</helmet>') + 9, h.indexOf('</x-dc>')).trim().replace(/\{\{accent\}\}/g, ACCENT);
  for (const k in IMAGES) body = body.split(k).join(IMAGES[k]);
  if (/\{\{|\/_blob\//.test(body)) throw new Error(file + ': something was not replaced');
  return body;
};
const PIECES = [
  { file: 'Main.dc.html', name: 'Flyer', size: 'Letter · 8.5 × 11 in', w: 816, h: 1056 },
  { file: 'Card.dc.html', name: 'Card', size: '4 × 6 in', w: 384, h: 576 },
  { file: 'BusinessCard.dc.html', name: 'Business card', size: '3.5 × 2 in', w: 336, h: 192 }
];
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PharmOfCourse print designs</title>
<style>
@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-weight:200 800;font-display:swap;src:url(${FONTS[1]}) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-weight:200 800;font-display:swap;src:url(${FONTS[0]}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#e9ece6;color:#173f35;font:16px/1.55 'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
main{width:min(100% - 32px,1260px);margin:0 auto;padding:36px 0 72px}
.eyebrow{margin:0 0 8px;color:#5f6e27;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
h1.page{margin:0 0 14px;font-size:clamp(28px,4.4vw,40px);line-height:1.15;letter-spacing:-.02em}
.how{margin:0 0 36px;max-width:70ch;color:#3f4843}
.how b{color:#173f35}
.grid{display:grid;grid-template-columns:minmax(0,816px) minmax(0,384px);gap:48px 56px;align-items:start;justify-content:center}
.side{display:grid;gap:48px}
section,.side{min-width:0}
h2.piece{margin:0 0 12px;font-size:19px;letter-spacing:-.01em}
h2.piece span{margin-left:8px;color:#5b645f;font-size:14px;font-weight:500}
.fit{position:relative;max-width:100%}
.sheet{transform-origin:0 0;box-shadow:0 10px 30px rgba(23,63,53,.18)}
@media (max-width:1100px){.grid{grid-template-columns:minmax(0,816px)}}
</style>
</head>
<body>
<main>
  <p class="eyebrow">PharmOfCourse · Conference print</p>
  <h1 class="page">Print designs</h1>
  <p class="how"><b>How to give feedback:</b> press <b>Comment</b> at the top of this page, then click the part of a design you would change and write your comment.</p>
  <div class="grid">
    <section><h2 class="piece">${PIECES[0].name}<span>${PIECES[0].size}</span></h2><div class="fit" data-w="${PIECES[0].w}" data-h="${PIECES[0].h}"><div class="sheet" style="width:${PIECES[0].w}px;height:${PIECES[0].h}px">
${board(PIECES[0].file)}
    </div></div></section>
    <div class="side">
${PIECES.slice(1).map(p => `      <section><h2 class="piece">${p.name}<span>${p.size}</span></h2><div class="fit" data-w="${p.w}" data-h="${p.h}"><div class="sheet" style="width:${p.w}px;height:${p.h}px">
${board(p.file)}
      </div></div></section>`).join('\n')}
    </div>
  </div>
</main>
<script>
// Each design keeps its real size in CSS pixels and is scaled down as one piece when the window is narrower.
(function(){
  var fit = function(){
    [].forEach.call(document.querySelectorAll('.fit'), function(f){
      var w = +f.dataset.w, h = +f.dataset.h, s = Math.min(1, f.parentNode.clientWidth / w);
      f.style.width = w * s + 'px'; f.style.height = h * s + 'px'; f.firstElementChild.style.transform = s < 1 ? 'scale(' + s + ')' : '';
    });
  };
  fit(); addEventListener('resize', fit);
})();
</script>
</body>
</html>
`;
const out = path.join(root, 'print-review', 'PharmOfCourse print designs.html');
fs.writeFileSync(out, html);
console.log(path.basename(out), (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
