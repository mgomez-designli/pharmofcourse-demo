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
// The same page without a big screen: the phone asks the questions itself. Used when this computer has no internet.
function quizSoloUrl(){ return new URL('play.html?solo=1', QUIZ_PUBLIC).href; }

// Draws the code as one crisp SVG that fills `el`. Needs vendor/qrcode.js.
function quizDrawQR(el, text){
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
  el.innerHTML = '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="Code to join the quiz" style="display:block;width:100%;height:100%"><path fill="#173f35" d="' + d + '"/></svg>';
}

/* ------------------------------------------------------------------
   The questions. Sample calculations, to be replaced with the real ones.
   `right` is the position of the correct option, starting at 0.
------------------------------------------------------------------- */
const QUESTIONS = [
  { text: "A patient weighs 176 lb. The order is 5 mg/kg/day in two equally divided doses. How many milligrams is each dose?",
    options: ["200 mg", "400 mg", "440 mg", "880 mg"], right: 0,
    why: "176 lb ÷ 2.2 = 80 kg. 80 kg × 5 mg/kg = 400 mg a day, split in two." },
  { text: "How many grams of dextrose are in 500 mL of D5W?",
    options: ["5 g", "25 g", "50 g", "250 g"], right: 1,
    why: "D5W is 5 g per 100 mL. 5 g × 5 = 25 g." },
  { text: "An IV infusion runs at 125 mL per hour. How many liters infuse in 24 hours?",
    options: ["1.25 L", "2.5 L", "3 L", "12.5 L"], right: 2,
    why: "125 mL × 24 hours = 3,000 mL, which is 3 L." },
];
const QUESTION_MS = 20000;
// Points for one answer: 500 for being right, plus up to 500 for speed.
const quizPoints = (ok, ms) => ok ? 500 + Math.round(500 * (1 - Math.min(ms, QUESTION_MS) / QUESTION_MS)) : 0;


/* ------------------------------------------------------------------
   Where a phone sends the email of the person playing. Empty = nowhere (the big screen keeps its own list
   when the quiz is played live). Fill both in to record every player in PostHog, live or on their own.
------------------------------------------------------------------- */
const QUIZ_POSTHOG_KEY = 'phc_CRXUHbrYubFbB3Fdk84bF2s2vAkkWtYCAtB3WxR2eJ2x';   // the landing page's public PostHog token
const QUIZ_POSTHOG_HOST = 'https://us.i.posthog.com';
// "Get the app" on the last phone screen. Empty = the button is not shown.
const QUIZ_APP_URL = 'https://www.pharmofcourse.com/?utm_source=conference&utm_medium=quiz';

function quizSaveLead(lead){
  if (!QUIZ_POSTHOG_KEY || /@example\.com$/i.test(String(lead.email).trim())) return false;   // test addresses are never sent
  const email = String(lead.email).trim().toLowerCase();
  const body = JSON.stringify({ api_key: QUIZ_POSTHOG_KEY, event: 'conference_quiz_played', distinct_id: email,
    properties: { email, name: lead.name, source: 'conference_quiz', mode: lead.mode, score: lead.score, correct: lead.correct,
      wants_discount: !!lead.wants, $set: { email, name: lead.name } } });
  try { fetch(QUIZ_POSTHOG_HOST + '/capture/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch (e) {}
  return true;
}
