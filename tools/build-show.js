// Builds show.html (the video that hands the phone over to the presenter) from index.html (the video).
// Run after changing the storyboard in index.html:  node tools/build-show.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function build(src, out){
let h = fs.readFileSync(path.join(root, src), 'utf8');
const rep = (a, b) => { if (!h.includes(a)) throw new Error('index.html changed, cannot find: ' + a.slice(0, 70)); h = h.replace(a, () => b); };

h = h.replace(/How it works \([^)]*\)/, 'Video + live demo');
rep('<body>', '<body class="clean">');

/* ---- styles ---- */
rep('/* Open and close cards */', `/* Video mode: the phone is covered by a click target. One click hands the phone to the presenter. */
.takeover{position:absolute;inset:0;z-index:8;cursor:pointer}
body.live .takeover{display:none}
body.live .rail{display:none}
.hint{position:absolute;left:130px;bottom:40px;font-size:20px;font-weight:500;color:rgba(255,255,255,.42);letter-spacing:.01em}
.hint b{font-weight:600;color:rgba(255,255,255,.62)}
body.live .hint,body.bare .hint{display:none}
/* Live mode: presenter shortcuts. Small on purpose, the audience should look at the phone. */
.tools{position:absolute;left:130px;bottom:74px;display:none;gap:12px;flex-wrap:wrap;max-width:1100px}
body.live .tools{display:flex}
body.bare .tools{display:none}
.tools button{font:600 22px/1 inherit;font-family:inherit;color:var(--lime-soft);background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.2);
  border-radius:99px;padding:15px 24px;cursor:pointer;transition:background .15s,border-color .15s}
.tools button:hover{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.45)}
.tools button:focus-visible{outline:3px solid var(--lime);outline-offset:3px}
.tools button.primary{color:var(--forest);background:var(--lime);border-color:var(--lime)}
.tools button.primary:hover{background:#c3d766}
.tools .sep{width:1px;background:rgba(255,255,255,.2);margin:6px 4px}
body.live .tap.is-on{animation:tap-live .55s ease-out forwards}
@keyframes tap-live{0%{opacity:1;transform:scale(.7)}60%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.3)}}

/* End card: the code to join the live quiz */
#outro img{width:190px;border-radius:40px;padding:18px 20px}
#outro h1{margin-top:36px;font-size:96px}
.join{margin-top:54px;display:flex;align-items:center;gap:40px;text-align:left;padding:26px 44px 26px 26px;border-radius:40px;background:var(--paper);color:var(--forest)}
.join .qr{width:300px;height:300px;flex:none}
.join b{display:block;font-size:54px;font-weight:700;letter-spacing:-.03em;line-height:1.05}
.join span{display:block;margin-top:14px;font-size:32px;font-weight:500;color:#3f4843;max-width:520px;line-height:1.25}

/* Open and close cards */`);

rep('<p>NAPLEX review, one clear next step every day.</p></div>', `<p>NAPLEX review, one clear next step every day.</p>
    <div class="join"><div class="qr" id="outro-qr"></div><div><b id="join-title">Live quiz next.</b><span id="join-sub">Scan to join. Three questions, one winner.</span></div></div></div>`);
rep('OUTRO_MS = 3200', 'OUTRO_MS = 15000');

/* ---- markup ---- */
rep('<div class="rail" id="rail"></div>', `<div class="rail" id="rail"></div>
  <div class="hint">Click the phone to take over · <b>V</b> returns to the video · <b>Q</b> shows the quiz code</div>
  <div class="tools" id="tools">
    <button type="button" class="primary" id="resume">▶ Back to video</button>
    <span class="sep"></span>
    <button type="button" data-go="home.html">Home</button>
    <button type="button" data-go="session.html?course=foundations&day=1">Today’s session</button>
    <button type="button" data-go="quiz-prep.html?course=foundations&day=1">Quiz</button>
    <button type="button" data-go="curriculum.html">Curriculum</button>
    <button type="button" data-go="progress.html">Progress</button>
    <span class="sep"></span>
    <button type="button" id="startover">Start over</button>
    <button type="button" id="openquiz">Quiz code</button>
  </div>`);
rep('<div class="tap" id="tap"></div>', '<div class="tap" id="tap"></div>\n    <div class="takeover" id="takeover" title="Click to take over"></div>');
h = h.replace(/<div id="bar">[\s\S]*?<\/div>\n\n<script>/, `<script src="vendor/qrcode.js"></script>
<script src="quiz-common.js"></script>
<script>`);

/* ---- script ---- */
rep("let front = 0, runId = 0, paused = false, elapsed = 0, lastTick = performance.now();",
`let front = 0, runId = 0, paused = false, elapsed = 0, lastTick = performance.now();
let mode = 'video';      // 'video' = the storyboard plays by itself · 'live' = the presenter drives the phone
let visible = 0;         // which of the two frames is on screen right now
let sceneNow = 0;        // the caption the video is on (where "Back to video" picks up)`);

rep("function appEvent(frame, m){}",
`// Live mode: mark each click so the room can follow the mouse, keep the caption in step with the screen
// (the quiz redraws in place), and let the keyboard shortcuts work while the mouse is inside the phone.
function appEvent(frame, m){
  if (m.ev === 'pointer'){
    if (mode !== 'live') return; active();
    const dot = $('tap'); dot.style.left = m.x + 'px'; dot.style.top = m.y + 'px';
    dot.classList.remove('is-on'); void dot.offsetWidth; dot.classList.add('is-on');
  }
  else if (m.ev === 'wheel') active();
  else if (m.ev === 'key') keys({ key: m.key, code: m.code, target: document.body, preventDefault(){} });
  else if ((m.ev === 'ready' || m.ev === 'change') && mode === 'live' && frame === frames[front]) liveCaption();
}`);

rep("  const id = ++runId;\n", "  const id = ++runId;\n  mode = 'video'; document.body.classList.remove('live'); visible = front; clearTimeout(idleTimer);\n");
rep("      setCopy(i); $('copy').classList.remove('is-out');", "      sceneNow = i; setCopy(i); $('copy').classList.remove('is-out');");
rep("      nxt.style.opacity = '';\n", "      nxt.style.opacity = ''; visible = 1 - front;\n");

const start = h.indexOf('/* ---------- controls ---------- */'), end = h.indexOf('play(0);\n</script>');
if (start < 0 || end < 0) throw new Error('index.html changed, cannot find the controls block');
h = h.slice(0, start) + `/* ---------- live mode: the presenter takes the phone ---------- */
const LIVE_COPY = {
  home:        ["Pick a module. Today’s session is ready.", "No study plan to build. Home always points to your next step."],
  session:     ["Study it in about 20 minutes.", "A snapshot of the essentials, references, and a place for your own notes."],
  'quiz-prep': ["Then, the daily quiz.", "Ten questions on what you just studied, plus two earlier ones that come back as extra practice."],
  quiz:        ["What’s your answer?", "Each answer locks when you submit. Two earlier questions come back as extra practice."],
  result:      ["Pass with 80% and the next day opens.", "Passing shows the correct answer of every question you missed."],
  curriculum:  ["The whole path, already in order.", "Courses, weeks and sessions are sequenced for you."],
  progress:    ["Always know where you stand.", "Progress by module, and every quiz attempt in one place."],
  notes:       ["All your notes in one place.", "Search and filter every note across sessions."],
  _:           ["NAPLEX review, one clear next step every day.", ""],
};
let shown = null;
function liveCaption(){
  const at = frames[front]._info; if (!at) return;
  const key = LIVE_COPY[at.page] ? at.page : '_';
  let [title, sub] = LIVE_COPY[key];
  if (key === 'quiz' && at.count.trim()) title = at.count.replace(' / ', ' of ').replace('/', ' of ').replace(/ +/g, ' ').trim() + '. What’s your answer?';
  if (title + sub === shown) return;
  shown = title + sub;
  $('copy').classList.add('is-out');
  setTimeout(() => { if (mode !== 'live') return; caption('Live demo', title, sub); $('copy').classList.remove('is-out'); }, 240);
}

// Stop the video where it is and hand over the screen that is showing.
function takeover(){
  if (mode === 'live') return;
  mode = 'live'; runId++; paused = false;
  front = visible;
  const f = frames[front], other = frames[1 - front];
  f.className = ''; f.style.zIndex = 2; f.style.opacity = '';
  other.className = 'is-right'; other.style.zIndex = 1;
  $('intro').classList.remove('is-on'); $('outro').classList.remove('is-on'); $('tap').classList.remove('is-on');
  document.body.classList.add('live');
  // The video shows question 10 as a still preview, which cannot be submitted. Swap it for the real quiz.
  if (f._info && /^quiz\\.html\\?.*\\bq=/.test(f._info.path)) f.src = APP + 'quiz.html?course=foundations&day=1';
  shown = null; liveCaption(); active();
}
function resume(){ if (mode === 'live') play(sceneNow); }          // the video picks up at the step it was on
const go = page => { frames[front].src = APP + page; active(); };
function startOver(){ frames.forEach(f => tell(f, { cmd: 'reset' })); try { Object.keys(localStorage).forEach(k => { if (!k.startsWith('poc-quiz-')) localStorage.removeItem(k); }); } catch (e) {} go('home.html'); }
function full(){ document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }

// Optional: show.html?idle=60 goes back to the video after 60 s with nobody touching it (for an unattended screen).
const IDLE = Number(new URLSearchParams(location.search).get('idle')) || 0;
function active(){ clearTimeout(idleTimer); if (IDLE && mode === 'live') idleTimer = setTimeout(() => play(0), IDLE * 1000); }

/* ---------- controls ---------- */
SCENES.forEach((_, i) => { const seg = document.createElement('span'); seg.appendChild(document.createElement('i')); seg.onclick = () => play(i); $('rail').appendChild(seg); });
function toggle(){ paused = !paused; }
const typing = t => t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !['radio', 'checkbox', 'button', 'submit'].includes(t.type));  // only real text entry blocks the shortcuts
function keys(e){
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  const k = e.key.toLowerCase(); active();
  if (k === 'f') full();
  else if (k === 'h') document.body.classList.toggle('bare');
  else if (k === 'v') mode === 'live' ? resume() : takeover();        // V switches between video and live
  else if (k === 'r') mode === 'live' ? startOver() : play(0);
  else if (k === 'q') holdCode();
  else if (e.code === 'Space' && mode === 'video'){ e.preventDefault(); toggle(); }
}
document.addEventListener('keydown', keys);
$('takeover').addEventListener('click', takeover);
$('resume').onclick = resume;
$('startover').onclick = startOver;
$('openquiz').onclick = holdCode;
// Q (or the "Quiz code" button) keeps the end card with the code on the screen for as long as needed; Q again
// starts the video over. The game is always the play-alone one, as in the third look: phones open it from the
// web and nothing links them to this computer (Miguel, 2026-12-01).
let heldRun = -1;
function holdCode(){
  if (heldRun === runId){ play(0); return; }
  heldRun = ++runId; mode = 'video'; paused = false; clearTimeout(idleTimer);
  document.body.classList.remove('live');
  $('intro').classList.remove('is-on'); $('tap').classList.remove('is-on'); $('copy').classList.add('is-out'); $('outro').classList.add('is-on');
}
// The end card's code. With internet on this computer it joins the live quiz on this screen. Without it (or with
// show.html?solo) it opens the same three questions on each phone, which uses its own connection.
function endCard(live){
  quizDrawQR($('outro-qr'), live ? quizJoinUrl() : quizSoloUrl());
  $('join-title').textContent = live ? 'Live quiz next.' : 'Try three NAPLEX questions.';
  $('join-sub').textContent = live ? 'Scan to join. Three questions, one winner.' : 'Scan to play on your phone. It takes one minute.';
}
const QUIZ_MODE = 'auto';   // 'live' or 'solo' pins the end card (show-live.html and show-solo.html); 'auto' follows the internet
function checkInternet(){
  if (QUIZ_MODE !== 'auto') return endCard(QUIZ_MODE === 'live');
  if (new URLSearchParams(location.search).has('solo') || !navigator.onLine) return endCard(false);
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 5000);
  fetch(QUIZ_PUBLIC + 'quiz-common.js?' + Date.now(), { mode: 'no-cors', cache: 'no-store', signal: stop.signal })
    .then(() => endCard(true), () => endCard(false)).finally(() => clearTimeout(t));
}
checkInternet();
addEventListener('online', checkInternet); addEventListener('offline', checkInternet); setInterval(checkInternet, 60000);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
if (new URLSearchParams(location.search).has('bare')) document.body.classList.add('bare');
(function clock(now){
  if (!paused) elapsed += now - lastTick; lastTick = now;
  requestAnimationFrame(clock);
})(performance.now());

` + h.slice(end);

// `idleTimer` is used inside play(), so declare it with the other state.
rep("let sceneNow = 0;", "let idleTimer = 0;\nlet sceneNow = 0;");

// The delivered page always ends on the play-alone quiz. The -live page (code that joins a quiz run from this
// screen) is kept for reference only; nothing links to it.
fs.writeFileSync(path.join(root, out + '.html'), h.replace("const QUIZ_MODE = 'auto';", "const QUIZ_MODE = 'solo';"));
// The same page with the end card pinned: one address always ends on the live quiz, the other on the play-alone quiz.
for (const mode of ['live', 'solo']) {
  if (!h.includes("const QUIZ_MODE = 'auto';")) throw new Error('QUIZ_MODE marker missing');
  fs.writeFileSync(path.join(root, out + '-' + mode + '.html'), h.replace("const QUIZ_MODE = 'auto';", "const QUIZ_MODE = '" + mode + "';"));
}
console.log(out + '.html written (' + h.length + ' bytes)');
}

build('index.html', 'show');
// The second look: video2.html is index.html restyled, show2.html is its combined page.
build(require('./build-v2.js')(), 'show2');
