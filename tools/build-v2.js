// Builds video2.html: the same video as index.html in the second look (cream and forest scenes, big two-line
// headlines, a phone that changes sides, a stick pointer). Storyboard and behaviour come from index.html, the
// styles from v2/stage.css. Each scene's `v2` entry in the storyboard gives its two lines, side, tone and sticker.
// Run through tools/build-show.js, which also makes show2.html (this look with the hand-over to the presenter).
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

module.exports = function buildV2(){
  let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const rep = (a, b) => { if (!h.includes(a)) throw new Error('index.html changed, cannot find: ' + a.slice(0, 70)); h = h.replace(a, () => b); };

  const s0 = h.indexOf('<style>'), s1 = h.indexOf('</style>');
  if (s0 < 0 || s1 < 0) throw new Error('index.html changed, cannot find the styles');
  h = h.slice(0, s0) + '<style>\n' + fs.readFileSync(path.join(root, 'v2', 'stage.css'), 'utf8') + h.slice(s1);

  rep('How it works (conference video preview)', 'How it works (second look)');
  rep('<div id="fit"><div id="stage">', `<div id="fit"><div id="stage" data-side="right" data-tone="cream">
  <div class="decor"><div class="disc"></div><i class="pill"></i><i class="pill is-full is-small"></i><i class="pill is-small"></i><i class="pill is-full"></i><i class="pill is-small"></i><i class="pill"></i></div>`);
  rep('<div class="phone-wrap" id="phone"><div class="phone">', '<div class="phone-wrap" id="phone"><div class="badge" id="badge"></div><div class="phone">');

  // The caption: two lines that rise word by word, the second one marked. Also moves the stage to the scene's look.
  const c0 = h.indexOf('function caption(step, title, sub, scene){'), c1 = h.indexOf('function setCopy(i){');
  if (c0 < 0 || c1 < 0) throw new Error('index.html changed, cannot find caption()');
  h = h.slice(0, c0) + `const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// A caption without its own two lines (the live demo's) is split at its first sentence, or near the middle.
function twoLines(t){
  const dot = t.indexOf('. ');
  if (dot > 0 && dot < t.length - 2) return [t.slice(0, dot + 1), t.slice(dot + 2)];
  const words = t.split(' '); if (words.length < 4) return [t];
  let best = 1, gap = Infinity;
  for (let n = 1; n < words.length; n++){ const d = Math.abs(words.slice(0, n).join(' ').length - t.length / 2); if (d < gap){ gap = d; best = n; } }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}
let sideNow = 'right';
function look(scene){
  const stage = $('stage'), v = (scene && scene.v2) || {}, live = document.body.classList.contains('live');
  const side = live ? 'right' : v.side || 'right';
  stage.dataset.tone = live ? 'cream' : v.tone || 'cream';
  if (side !== sideNow){
    const p = $('phone'); p.classList.remove('is-moving', 'to-left'); void p.offsetWidth;
    p.classList.add('is-moving'); if (side === 'left') p.classList.add('to-left');
    sideNow = side;
  }
  stage.dataset.side = side;
  const badge = $('badge'), text = live ? '' : v.badge || '';
  if (text !== badge.textContent || !text){
    badge.classList.remove('is-on');
    if (text) setTimeout(() => { badge.textContent = text; badge.classList.add('is-on'); }, 320); else badge.textContent = '';
  }
}
function caption(step, title, sub, scene){
  const lines = scene && scene.v2 ? [scene.v2.a, scene.v2.b] : twoLines(title);
  // When the phone is about to cross to the other side, the words wait until it is out of the way.
  const next = document.body.classList.contains('live') ? 'right' : (scene && scene.v2 && scene.v2.side) || 'right';
  $('copy').style.setProperty('--base', next !== sideNow ? '620ms' : '0ms');
  let n = 0;
  $('step').textContent = step;
  $('title').style.fontSize = '';
  $('title').innerHTML = lines.map((line, k) => {
    const words = line.split(' ').map(w => '<span class="w" style="--d:' + (n++) + '">' + esc(w) + '</span>').join(' ');
    return k === lines.length - 1 && lines.length > 1 ? '<span class="line hl"><span class="mark">' + words + '</span></span>' : '<span class="line">' + words + '</span>';
  }).join('');
  $('sub').textContent = sub;
  for (const el of [$('sub'), $('step')]){ el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  // Long lines shrink until they fit the column.
  const box = $('title'); let size = 118;
  const wide = () => [...box.children].some(l => l.scrollWidth > l.clientWidth + 1);
  while (size > 64 && wide()){ size -= 4; box.style.fontSize = size + 'px'; }
  look(scene);
}
` + h.slice(c1);

  fs.writeFileSync(path.join(root, 'video2.html'), h);
  return 'video2.html';
};
