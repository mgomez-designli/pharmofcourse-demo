// Runs inside each app screen when it is shown in the demo's phone. The demo page cannot reach into the screen
// when the folder is opened straight from disk (every file counts as a separate site there), so the screen does
// what the demo asks and reports back with messages instead. Opened on its own, an app screen ignores this file.
(function(){
  if (window.parent === window) return;
  var root = document.documentElement;
  var send = function(m){ m.poc = 1; try { window.parent.postMessage(m, '*'); } catch (e) {} };
  var scroller = function(){ return document.scrollingElement || root; };
  var info = function(){
    var n = document.getElementById('quiz-count');
    return { page: document.body ? (document.body.dataset.page || '') : '', count: n ? n.textContent : '',
      path: location.pathname.split('/').pop() + location.search };
  };

  // The same insets the prototype's own phone preview gives the app; no scrollbars.
  root.style.setProperty('--device-top', '44px');
  root.style.setProperty('--device-bottom', '28px');
  var st = document.createElement('style');
  st.textContent = 'html{scrollbar-width:none;scroll-behavior:auto!important}::-webkit-scrollbar{display:none}';
  (document.head || root).appendChild(st);

  var typing = function(t){ return !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && ['radio', 'checkbox', 'button', 'submit'].indexOf(t.type) < 0)); };
  window.addEventListener('pagehide', function(){ send({ ev: 'pagehide' }); });
  document.addEventListener('pointerdown', function(e){ send({ ev: 'pointer', x: e.clientX, y: e.clientY }); }, true);
  document.addEventListener('wheel', function(){ send({ ev: 'wheel' }); }, { passive: true });
  document.addEventListener('keydown', function(e){ if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return; send({ ev: 'key', key: e.key, code: e.code }); });

  var queued = false;
  var changed = function(){ if (queued) return; queued = true; requestAnimationFrame(function(){ queued = false; send({ ev: 'change', info: info() }); }); };
  var ready = function(){
    send({ ev: 'ready', info: info() });
    if (document.body) new MutationObserver(changed).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  window.addEventListener('load', function(){ send({ ev: 'ready', info: info() }); });

  var find = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){ return e.getClientRects().length; })[0]; };
  window.addEventListener('message', function(e){
    var m = e.data; if (!m || m.poc !== 1 || e.source !== window.parent) return;
    var el = scroller();
    if (m.cmd === 'scroll') el.scrollTop = m.y;
    else if (m.cmd === 'metrics') send({ ev: 'reply', n: m.n, top: el.scrollTop, max: el.scrollHeight - el.clientHeight, info: info() });
    else if (m.cmd === 'rect'){
      var t = find(m.sel), r = t && t.getBoundingClientRect();
      send({ ev: 'reply', n: m.n, top: el.scrollTop, rect: r ? { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom } : null });
    }
    else if (m.cmd === 'text'){ var x = find(m.sel); send({ ev: 'reply', n: m.n, text: x ? x.textContent : null }); }
    else if (m.cmd === 'click'){ var c = find(m.sel); if (c) c.click(); }
    else if (m.cmd === 'reset'){ try { Object.keys(localStorage).forEach(function(k){ if (k.indexOf('poc-quiz-') !== 0) localStorage.removeItem(k); }); } catch (x) {} }
  });
})();

// Extra practice: every daily quiz brings back two questions the student already answered, at random points, so
// the material sticks. They are marked, they do not count toward the score, and the quiz shows 12 questions
// instead of 10. The quiz engine itself is untouched: this swaps what the question card shows and holds back the
// submit, then puts the real question back.
(function(){
  if (window.parent === window) return;
  var KEY = 'poc-extra', TOTAL = 10, EXTRA = 2;
  var $ = function(id){ return document.getElementById(id); };
  var rnd = function(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); };

  var start = function(){
    var page = document.body.dataset.page;
    if (page === 'quiz-prep') return prep();
    if (page !== 'quiz' || /[?&]source=checkpoint/.test(location.search)) return;
    var count = $('quiz-count'), form = $('quiz-form'), opts = $('quiz-options'), submit = $('quiz-submit');
    if (!count || !form || !opts || !submit) return;
    var preview = /[?&]q=/.test(location.search);

    // Which quiz this is: the saved draft's start time tells one attempt from the next.
    var draftId = function(){
      try { var s = JSON.parse(localStorage.getItem('pharmofcourse-app-v1') || '{}'), d = s.drafts || {}, out = [];
        Object.keys(d).forEach(function(k){ out.push(k + ':' + d[k].day + ':' + d[k].startedAt); }); return out.sort().join('|'); } catch (e) { return ''; }
    };
    var rec = null;
    if (!preview) { try { rec = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} }
    var id = preview ? 'preview' : draftId();
    if (!rec || rec.id !== id) rec = { id: id, pos: preview ? [3, 8] : [rnd(2, 4), rnd(6, 9)], done: [], used: [], seen: {} };
    var keep = function(){ if (preview) return; try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {} };

    var active = null, stash = null, banner = null;
    var cleanOptions = function(){ var d = document.createElement('div'); d.innerHTML = opts.innerHTML;
      Array.prototype.forEach.call(d.querySelectorAll('input'), function(i){ i.removeAttribute('checked'); }); return d.innerHTML; };
    var paint = function(i, extra){
      var before = rec.pos.filter(function(p){ return extra ? p < i : p <= i; }).length, shown = i + before, all = TOTAL + EXTRA, html = '';
      count.innerHTML = 'Question ' + (shown + 1) + '<span> / ' + all + '</span>';
      for (var k = 0; k < all; k++) html += '<span' + (k < shown ? ' data-done' : k === shown ? ' data-current' : '') + '></span>';
      var bar = $('quiz-progress'); if (bar) { bar.innerHTML = html; bar.setAttribute('aria-valuenow', shown); bar.setAttribute('aria-valuemax', all); }
    };
    var sync = function(){
      var m = /Question\s+(\d+)\s*\/\s*(\d+)/.exec(count.textContent); if (!m || Number(m[2]) !== TOTAL) return;   // only the engine writes "/ 10"
      var i = Number(m[1]) - 1;
      if (!rec.seen[i]) { rec.seen[i] = { topic: $('quiz-topic').textContent, question: $('quiz-question').textContent, options: cleanOptions() }; keep(); }
      var due = !preview && rec.pos.indexOf(i) >= 0 && rec.done.indexOf(i) < 0;
      var pool = []; for (var k = 0; k < i - 1; k++) if (rec.seen[k] && rec.used.indexOf(k) < 0) pool.push(k);
      if (due && rec.pick != null && rec.pickAt === i) pool = [rec.pick];          // same question again after a reload
      if (!due || !pool.length) { paint(i, false); watch.takeRecords(); return; }
      var pick = pool[rnd(0, pool.length - 1)], q = rec.seen[pick];
      rec.pick = pick; rec.pickAt = i; keep();
      active = i;
      stash = { topic: $('quiz-topic').textContent, question: $('quiz-question').textContent, options: cleanOptions(), submit: submit.innerHTML };
      $('quiz-topic').textContent = q.topic; $('quiz-question').textContent = q.question; opts.innerHTML = q.options;
      submit.innerHTML = stash.submit.replace('Finish quiz', 'Submit &amp; continue'); submit.disabled = true;
      banner = document.createElement('div');
      banner.setAttribute('role', 'note'); banner.id = 'extra-note';
      banner.style.cssText = 'display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:var(--radius-md,12px);background:var(--brand-secondary-200,#e1e8b8);color:var(--brand-primary-800,#173f35);font-size:var(--text-sm,14px);line-height:1.35';
      banner.innerHTML = '<strong>Extra practice</strong><span>You answered this one earlier. It doesn’t count toward your score.</span>';
      form.insertBefore(banner, form.firstChild);
      paint(i, true); window.scrollTo(0, 0); watch.takeRecords();
    };
    var finish = function(){
      var i = active; active = null;
      rec.done.push(i); rec.used.push(rec.pick); rec.pick = null; keep();
      if (banner) banner.remove(); banner = null;
      $('quiz-topic').textContent = stash.topic; $('quiz-question').textContent = stash.question; opts.innerHTML = stash.options;
      submit.innerHTML = stash.submit; submit.disabled = true; stash = null;
      paint(i, false); window.scrollTo(0, 0); watch.takeRecords();
    };
    // While an extra question is on screen, its answer and its submit never reach the quiz engine.
    document.addEventListener('change', function(e){ if (active == null || !opts.contains(e.target)) return; e.stopPropagation(); submit.disabled = false; }, true);
    document.addEventListener('submit', function(e){ if (active == null) return; e.preventDefault(); e.stopPropagation();
      if (opts.querySelector('input:checked')) finish(); }, true);
    // The demo's video asks for fixed places so the storyboard always meets an extra question at the same step.
    window.addEventListener('message', function(e){ var m = e.data; if (!m || m.poc !== 1 || e.source !== window.parent || m.cmd !== 'extraAt') return;
      if (preview || rec.done.length || active != null) return; rec.pos = m.pos; keep(); sync(); });

    var watch = new MutationObserver(function(){ if (active == null) sync(); });
    watch.observe(count, { childList: true, subtree: true, characterData: true });
    sync();
  };

  // The quiz overview says what to expect.
  var prep = function(){
    var add = function(){
      var h = $('prep-h'), p = h && h.nextElementSibling;
      if (!p || p.dataset.extra || p.textContent.indexOf('Ten questions') !== 0) return;
      p.dataset.extra = '1'; p.appendChild(document.createTextNode(' Two earlier questions come back as extra practice. They don’t count toward your score.'));
    };
    add(); var root = $('prep'); if (root) new MutationObserver(add).observe(root, { childList: true, subtree: true });
  };

  // The app draws its screens with a deferred script; wait until that has run.
  if (document.readyState === 'complete') start(); else window.addEventListener('DOMContentLoaded', function(){ setTimeout(start, 0); });
})();

// No explanations: the app does not explain answers. Passing a quiz reveals the correct answer of every question
// the student missed, and that is all. The prototype still carries sample explanations, so in the demo they are
// hidden and the sentences that promise them are reworded. The prototype itself is untouched.
(function(){
  if (window.parent === window) return;
  var WORDS = [
    ['Pass the quiz to see explanations.', 'Pass the quiz to see the correct answers.'],
    ['Correct answers and explanations unlock on a passed attempt.', 'Correct answers unlock on a passed attempt.'],
    ['Pass this quiz to reveal the correct answer and explanation.', 'Pass this quiz to reveal the correct answer.'],
    ['Your answers, explained', 'Your answers'],
    // Module names are written with capitals (Miguel, 2026-11-30); the prototype has them in sentence case.
    ['Foundational knowledge', 'Foundational Knowledge'],
    ['Top drugs', 'Top Drugs'],
  ];
  var st = document.createElement('style');
  st.textContent = '.review-item__body>p.small:not(.review-locked){display:none!important}body[data-page="result"] p.caption{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
  var tidy = function(){
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) for (var i = 0; i < WORDS.length; i++) if (n.nodeValue.indexOf(WORDS[i][0]) >= 0) n.nodeValue = n.nodeValue.replace(WORDS[i][0], WORDS[i][1]);
  };
  var go = function(){ tidy(); new MutationObserver(tidy).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
