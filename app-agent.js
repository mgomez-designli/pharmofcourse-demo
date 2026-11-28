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
    else if (m.cmd === 'click'){ var c = find(m.sel); if (c) c.click(); }
    else if (m.cmd === 'reset'){ try { Object.keys(localStorage).forEach(function(k){ if (k.indexOf('poc-quiz-') !== 0) localStorage.removeItem(k); }); } catch (x) {} }
  });
})();
