// Review pages for GitHub Pages: one page per video option where the clients write comments tied to the exact
// second of the video, and everyone who opens the link sees everyone's comments.
// GitHub Pages only serves files and GitHub takes no writing without an account, so the comments live in a
// Firebase Realtime Database, read and written from the page over its plain web address (no library, no sign-in).
// The database rules in tools/review-db-rules.json let anyone with the link read, add, edit, approve and delete
// a comment. Deleting only hides it (deleted: true): nothing is ever erased from the page, so a comment deleted
// by mistake can be brought back in the Firebase console. The time and the name of a comment cannot be changed.
//   REVIEW_DB=https://<project>-default-rtdb.firebaseio.com node tools/build-review-pages.js
//                                                    (after tools/build-review.js, which makes video/small/)
// Output: video/pages/ (index.html, option-N.html, option-N.mp4). Publish it as the "review/" folder of the site.
const fs = require('fs');
const path = require('path');
const { OPTIONS } = require('./review-moments.js');
const dir = path.resolve(__dirname, '..', 'video');
const out = path.join(dir, 'pages');
const db = (process.env.REVIEW_DB || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(db)) throw new Error('Set REVIEW_DB to the address of the Firebase Realtime Database (see the top of this file).');
fs.mkdirSync(out, { recursive: true });

const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const CSS = `
:root{--bg:#0f2b24;--panel:#163a31;--line:rgba(255,255,255,.14);--fg:#f6f7f2;--muted:#b9c9c1;--lime:#b7d24a;--ink:#10231d;--warn:#ffd27a}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{width:min(100% - 32px,1080px);margin:0 auto;padding:28px 0 72px}
a{color:var(--lime)}
.eyebrow{margin:0 0 8px;color:var(--lime);font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
h1{margin:0 0 14px;font-size:clamp(28px,4.4vw,40px);line-height:1.15;letter-spacing:-.02em}
h2{margin:0 0 4px;font-size:21px;letter-spacing:-.01em}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px;padding:0;list-style:none}
.tabs a{display:block;padding:8px 16px;border:1px solid var(--line);border-radius:999px;color:var(--fg);text-decoration:none;font-weight:600}
.tabs a[aria-current]{background:var(--lime);border-color:var(--lime);color:var(--ink)}
.how{margin:0 0 22px;padding:14px 20px 14px 40px;max-width:74ch;background:var(--panel);border:1px solid var(--line);border-radius:12px;color:var(--muted)}
.how li{padding:2px 0 2px 4px}
.how b{color:var(--fg);font-weight:600}
video{display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:14px;border:1px solid var(--line)}
.marks{position:relative;height:18px;margin:8px 0 0;border-radius:9px;background:var(--panel);border:1px solid var(--line)}
.marks button{position:absolute;top:2px;width:12px;height:12px;margin-left:-6px;padding:0;border:2px solid var(--lime);border-radius:50%;background:var(--lime);cursor:pointer}
.marks button.ok{background:transparent}
.marks button:focus-visible,.t:focus-visible,.btn:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid #fff;outline-offset:2px}
.box{margin:18px 0 30px;padding:18px 20px 20px;border:2px solid var(--lime);border-radius:12px;background:rgba(183,210,74,.08)}
.pinlabel{margin:0 0 4px;color:var(--muted);font-size:14px}
.pin{margin:0 0 14px;color:var(--lime);font-size:clamp(20px,3vw,26px);font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums}
label{display:block;margin:0 0 6px;font-weight:600}
textarea,input[type=text]{display:block;width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:#0b211b;color:var(--fg);font:inherit}
textarea{min-height:96px;resize:vertical}
input[type=text]{max-width:340px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:12px}
.btn{padding:11px 18px;border:1px solid var(--lime);border-radius:10px;background:var(--lime);color:var(--ink);font:inherit;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
.btn.ghost{background:transparent;color:var(--lime)}
.btn.small{padding:6px 12px;font-size:14px;font-weight:600}
.btn[disabled]{opacity:.45;cursor:not-allowed}
.note{color:var(--muted);font-size:14.5px}
.status{min-height:1.5em;margin:10px 0 0;color:var(--warn);font-size:14.5px}
.hint{margin:0 0 14px;color:var(--muted);font-size:14.5px}
section{margin:0 0 34px}
ol.list{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.list li{display:flex;align-items:flex-start;gap:16px;padding:13px 16px;border-top:1px solid var(--line)}
.list li:first-child{border-top:0}
.list li.is-now{background:var(--panel)}
.list li.is-now .l{font-weight:600}
.t{flex:none;min-width:64px;padding:7px 10px;border:1px solid var(--lime);border-radius:8px;background:transparent;color:var(--lime);font:inherit;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer}
.t:hover,li.is-now .t{background:var(--lime);color:var(--ink)}
.l{min-width:0;flex:1}
.where{display:block;color:var(--muted);font-size:14px}
.text{display:block;white-space:pre-wrap;overflow-wrap:anywhere}
.acts{flex:none;display:flex;flex-wrap:wrap;gap:8px}
.badge{display:inline-block;margin-left:8px;padding:1px 9px;border-radius:999px;background:var(--lime);color:var(--ink);font-size:12.5px;font-weight:700}
.list li.is-approved .text{color:var(--muted)}
.list textarea{min-height:72px;margin-top:6px}
.empty{padding:16px;border:1px dashed var(--line);border-radius:12px;color:var(--muted)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:0;padding:0;list-style:none}
.cards a{display:block;padding:22px 20px;border:1px solid var(--line);border-radius:14px;background:var(--panel);color:var(--fg);text-decoration:none}
.cards b{display:block;font-size:22px;color:var(--lime)}
@media (max-width:560px){.list li{flex-wrap:wrap}.acts{width:100%;padding-left:80px}}
`;

const tabs = current => `<ul class="tabs">
    ${OPTIONS.map(o => `<li><a href="option-${o.n}.html"${o.n === current ? ' aria-current="page"' : ''}>Option ${o.n}</a></li>`).join('\n    ')}
  </ul>`;

for (const o of OPTIONS) {
  const small = path.join(dir, 'small', o.raw + '.mp4');
  if (!fs.existsSync(small)) throw new Error('Missing ' + small + ' (run tools/build-review.js first)');
  fs.copyFileSync(small, path.join(out, `option-${o.n}.mp4`));
  const rows = o.moments.map(([t, label]) =>
    `<li data-t="${t}"><button type="button" class="t" data-t="${t}">${clock(t)}</button><span class="l">${esc(label)}</span></li>`).join('\n      ');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>PharmOfCourse video · Option ${o.n} · Review</title>
<style>${CSS}</style>
</head>
<body>
<main>
  <p class="eyebrow">PharmOfCourse · Conference video · Review</p>
  <h1>Option ${o.n}</h1>
  ${tabs(o.n)}
  <ol class="how">
    <li><b>Pause the video</b> where you would change something.</li>
    <li><b>Write your name and your comment</b> in the green box.</li>
    <li>Press <b>Save comment</b>. It is saved with the time of the video, and everyone with this link can see it.</li>
  </ol>
  <video id="v" controls playsinline preload="metadata" src="option-${o.n}.mp4"></video>
  <div class="marks" id="marks" aria-label="Where your comments are in the video"></div>

  <div class="box">
    <p class="pinlabel">You are at this moment of the video:</p>
    <p class="pin" id="pin">0:00 · ${esc(o.moments[0][1])}</p>
    <label for="name">Your name</label>
    <input type="text" id="name" autocomplete="name" maxlength="60">
    <label for="text" style="margin-top:12px">What would you change here?</label>
    <textarea id="text" maxlength="2000" placeholder="Write your comment. The video pauses while you type."></textarea>
    <div class="row">
      <button type="button" class="btn" id="add">Save comment at 0:00</button>
    </div>
    <p class="status" id="addStatus" role="status"></p>
  </div>

  <section>
    <h2>Comments on Option ${o.n}</h2>
    <p class="hint">From everyone reviewing this video. Click a time to see that moment. <span id="count"></span></p>
    <p class="status" id="listStatus" role="status"></p>
    <p class="empty" id="empty">Loading the comments…</p>
    <ol class="list" id="comments" hidden></ol>
  </section>

  <section>
    <h2>Moments in this video</h2>
    <p class="hint">Click a time to jump there.</p>
    <ol class="list" id="moments">
      ${rows}
    </ol>
  </section>
</main>
<script>
(function(){
  var OPTION = ${o.n}, BASE = ${JSON.stringify(db)} + '/videoReview/option-' + OPTION, URL = BASE + '.json';
  var $ = function(id){ return document.getElementById(id); };
  var v = $('v'), pin = $('pin'), text = $('text'), add = $('add'), nameBox = $('name');
  var rows = [].slice.call(document.querySelectorAll('#moments li'));
  var clock = function(s){ return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); };
  var momentAt = function(t){ var now = rows[0]; rows.forEach(function(r){ if (+r.dataset.t <= t + .05) now = r; }); return now; };
  var labelAt = function(t){ return momentAt(t).querySelector('.l').textContent; };

  // The name is remembered in this browser as a convenience; the page works the same without it.
  try { nameBox.value = localStorage.getItem('poc-video-review-name') || ''; } catch (e) {}
  nameBox.addEventListener('input', function(){ try { localStorage.setItem('poc-video-review-name', nameBox.value); } catch (e) {} });

  var show = function(){
    var t = v.currentTime, now = momentAt(t);
    rows.forEach(function(r){ r.classList.toggle('is-now', r === now); });
    pin.textContent = clock(t) + ' · ' + now.querySelector('.l').textContent;
    if (!add.disabled) add.textContent = 'Save comment at ' + clock(t);
  };
  ['timeupdate', 'seeked', 'pause', 'loadedmetadata'].forEach(function(e){ v.addEventListener(e, show); });
  var jump = function(t){ v.currentTime = t; v.pause(); show(); v.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  $('moments').addEventListener('click', function(e){ var b = e.target.closest('.t'); if (b) jump(+b.dataset.t + .05); });

  // Typing pauses the video, so the second the comment is about stays on screen.
  text.addEventListener('input', function(){ if (!v.paused) v.pause(); $('addStatus').textContent = ''; });

  var comments = [], drawn = null, editing = null;
  var el = function(tag, cls, words){ var e = document.createElement(tag); if (cls) e.className = cls; if (words != null) e.textContent = words; return e; };
  var button = function(words, label, run){ var b = el('button', 'btn ghost small', words); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = run; return b; };
  // A change to one comment: only the fields sent are touched, the rest of the comment stays as it is.
  var change = function(c, fields, done){
    $('listStatus').textContent = '';
    return fetch(BASE + '/' + encodeURIComponent(c.id) + '.json', { method: 'PATCH', body: JSON.stringify(fields) })
      .then(function(r){ if (!r.ok) throw new Error(r.status); })
      .then(function(){ if (done) done(); return load(); })
      .catch(function(){ $('listStatus').textContent = 'That change was not saved. Check your internet connection and try again.'; });
  };
  var draw = function(){
    if (editing) return;                                    // someone is typing in the list: leave it alone
    var sig = JSON.stringify(comments) + '|' + (v.duration || 0);
    if (sig === drawn) return; drawn = sig;                 // nothing new: leave the list alone (keeps focus and scroll)
    var list = $('comments'), marks = $('marks');
    list.textContent = ''; marks.textContent = '';
    comments.forEach(function(c){
      var li = el('li', c.approved ? 'is-approved' : ''), time = el('button', 't', clock(c.t)), body = el('span', 'l');
      var where = el('span', 'where', c.name + ' · ' + labelAt(c.t) + (c.edited ? ' · edited' : '')), words = el('span', 'text', c.text), acts = el('span', 'acts');
      time.type = 'button'; time.onclick = function(){ jump(c.t); };
      if (c.approved) where.appendChild(el('span', 'badge', 'Approved'));
      body.appendChild(where); body.appendChild(words);
      var at = ' the comment by ' + c.name + ' at ' + clock(c.t);
      acts.appendChild(button(c.approved ? 'Remove approval' : 'Approve', (c.approved ? 'Remove approval from' : 'Approve') + at, function(){ change(c, { approved: !c.approved }); }));
      acts.appendChild(button('Edit', 'Edit' + at, function(){
        editing = c.id;
        var box = el('textarea'); box.maxLength = 2000; box.value = c.text; box.setAttribute('aria-label', 'Edit' + at);
        body.replaceChild(box, words); acts.textContent = '';
        var close = function(){ editing = null; drawn = null; draw(); };
        acts.appendChild(button('Save', 'Save the changes to' + at, function(){
          var now = box.value.trim();
          if (!now){ $('listStatus').textContent = 'A comment cannot be empty. Use Delete to remove it.'; box.focus(); return; }
          if (now === c.text) return close();
          change(c, { text: now, edited: { '.sv': 'timestamp' } }, function(){ editing = null; drawn = null; }).then(function(){ if (editing === c.id) box.focus(); });
        }));
        acts.appendChild(button('Cancel', 'Cancel editing' + at, close));
        box.focus();
      }));
      acts.appendChild(button('Delete', 'Delete' + at, function(){
        if (!confirm('Delete the comment by ' + c.name + ' at ' + clock(c.t) + '?')) return;
        change(c, { deleted: true }, function(){
          var s = $('listStatus'); s.textContent = 'Comment deleted. ';
          s.appendChild(button('Undo', 'Bring back' + at, function(){ change(c, { deleted: false }); }));
        });
      }));
      li.appendChild(time); li.appendChild(body); li.appendChild(acts); list.appendChild(li);
      if (v.duration){ var m = el('button', c.approved ? 'ok' : ''); m.type = 'button'; m.style.left = Math.min(100, 100 * c.t / v.duration) + '%'; m.title = clock(c.t) + ' · ' + c.name + ': ' + c.text + (c.approved ? ' (approved)' : ''); m.setAttribute('aria-label', 'Comment by ' + c.name + ' at ' + clock(c.t)); m.onclick = function(){ jump(c.t); }; marks.appendChild(m); }
    });
    var ok = comments.filter(function(c){ return c.approved; }).length;
    $('count').textContent = comments.length ? ok + ' of ' + comments.length + ' approved.' : '';
    list.hidden = !comments.length; $('empty').hidden = !!comments.length;
    $('empty').textContent = 'No comments yet. Be the first.';
  };
  v.addEventListener('loadedmetadata', draw);

  var load = function(){
    return fetch(URL, { cache: 'no-store' }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }).then(function(all){
      comments = Object.keys(all || {}).map(function(id){ var c = all[id] || {}; return { id: id, t: +c.t || 0, text: String(c.text || ''), name: String(c.name || 'No name'), at: +c.at || 0, approved: c.approved === true, deleted: c.deleted === true, edited: +c.edited || 0 }; })
        .filter(function(c){ return c.text && !c.deleted; }).sort(function(a, b){ return a.t - b.t || a.at - b.at; });
      draw();
    });
  };
  var refresh = function(){ load().catch(function(){ if (!comments.length){ $('empty').hidden = false; $('empty').textContent = 'The comments could not be loaded. Check your internet connection; this page keeps trying.'; } }); };
  refresh(); setInterval(function(){ if (!document.hidden) refresh(); }, 8000);
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) refresh(); });

  add.onclick = function(){
    var words = text.value.trim(), who = nameBox.value.trim();
    if (!who){ $('addStatus').textContent = 'Write your name first.'; nameBox.focus(); return; }
    if (!words){ $('addStatus').textContent = 'Write the comment first.'; text.focus(); return; }
    v.pause();
    var t = Math.round(v.currentTime * 10) / 10;
    add.disabled = true; add.textContent = 'Saving…'; $('addStatus').textContent = '';
    fetch(URL, { method: 'POST', body: JSON.stringify({ t: t, text: words, name: who, at: { '.sv': 'timestamp' } }) })
      .then(function(r){ if (!r.ok) throw new Error(r.status); })
      .then(function(){
        text.value = ''; $('addStatus').textContent = 'Saved at ' + clock(t) + '. Everyone with this link can see it. Press play to keep watching.';
        refresh();
      }, function(){ $('addStatus').textContent = 'The comment was not saved. Check your internet connection and press the button again; your text is still here.'; })
      .then(function(){ add.disabled = false; show(); });
  };

  window.addEventListener('beforeunload', function(e){ if (text.value.trim()){ e.preventDefault(); e.returnValue = ''; } });
  show();
})();
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(out, `option-${o.n}.html`), html);
  console.log(`option-${o.n}.html + option-${o.n}.mp4`, (fs.statSync(small).size / 1048576).toFixed(1) + ' MB');
}

fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>PharmOfCourse video · Review</title>
<style>${CSS}</style>
</head>
<body>
<main>
  <p class="eyebrow">PharmOfCourse · Conference video · Review</p>
  <h1>Three options to review</h1>
  <p class="hint" style="max-width:70ch;font-size:16px">Open each option, pause the video where you would change something and write your comment. It is saved with the time of the video, and everyone with this link can see it.</p>
  <ul class="cards">
    ${OPTIONS.map(o => `<li><a href="option-${o.n}.html"><b>Option ${o.n}</b>Watch and comment</a></li>`).join('\n    ')}
  </ul>
</main>
</body>
</html>
`);
console.log('index.html →', out, '| comments in', db);
