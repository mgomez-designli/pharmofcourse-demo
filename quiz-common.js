// Shared by the big screen (quiz.html), the end card of show.html and the phones (play.html).
// The room code is made once per browser, so the code shown at the end of the video and the one in the
// quiz lobby are the same. Everything the quiz keeps on this computer starts with "poc-quiz-".
const QUIZ_PREFIX = 'pharmofcourse-quiz-';

function quizRoom(){
  let r = null;
  try { r = localStorage.getItem('poc-quiz-room'); } catch (e) {}
  if (!r || !/^[A-Z2-9]{5}$/.test(r)){
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    r = Array.from(crypto.getRandomValues(new Uint8Array(5)), n => abc[n % abc.length]).join('');
    try { localStorage.setItem('poc-quiz-room', r); } catch (e) {}
  }
  return r;
}

// Phones cannot open a page that lives on this computer. When the big screen runs from the offline folder or a
// local preview, the code sends phones to the published site instead (the big screen still needs internet).
const QUIZ_PUBLIC = 'https://mgomez-designli.github.io/pharmofcourse-demo/';
function quizJoinUrl(){
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  return new URL('play.html?r=' + quizRoom(), local ? QUIZ_PUBLIC : location.href).href;
}

// Draws the code as one crisp SVG that fills `el`. Needs vendor/qrcode.js.
function quizDrawQR(el, text){
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
  el.innerHTML = '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="Code to join the quiz" style="display:block;width:100%;height:100%"><path fill="#173f35" d="' + d + '"/></svg>';
}
