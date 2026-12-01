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

// The quiz the phones open is hosted with the landing page, at /demo/ of the PharmOfCourse site (their repository
// keeps its own copy of play.html, with the analytics). The videos and the big screen stay in this repository.
// The codes always send phones to that address, wherever this page runs: the published site, a local preview
// or the offline folder (the big screen still needs internet for a live quiz). Keep the final "/".
const QUIZ_PUBLIC = 'https://www.pharmofcourse.com/demo/';
// Live quiz: ?r=<room> links the phone to the big screen showing that room.
function quizJoinUrl(){ return new URL('play.html?r=' + quizRoom(), QUIZ_PUBLIC).href; }
// The same page without a big screen: the phone asks the questions itself.
function quizSoloUrl(){ return new URL('play.html?solo=1', QUIZ_PUBLIC).href; }

// Draws the code as one crisp SVG that fills `el`. Needs vendor/qrcode.js.
function quizDrawQR(el, text){
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
  el.innerHTML = '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="Code to join the quiz" style="display:block;width:100%;height:100%"><path fill="#173f35" d="' + d + '"/></svg>';
}

/* ------------------------------------------------------------------
   The questions: two from Top Drugs and one from Calculations (Miguel, 2026-12-01). They are still samples
   written by us; the clients are to send the three they want.
   `right` is the position of the correct option, starting at 0.
------------------------------------------------------------------- */
const QUESTIONS = [
  { text: "Which of these medications is an ACE inhibitor?",
    options: ["Losartan", "Lisinopril", "Amlodipine", "Metoprolol"], right: 1,
    why: "Lisinopril is an ACE inhibitor. Losartan is an ARB, amlodipine is a calcium channel blocker, and metoprolol is a beta blocker." },
  { text: "What is the brand name of atorvastatin?",
    options: ["Zocor", "Crestor", "Pravachol", "Lipitor"], right: 3,
    why: "Atorvastatin is Lipitor. Zocor is simvastatin, Crestor is rosuvastatin, and Pravachol is pravastatin." },
  { text: "A prescription reads: take 1 tablet twice a day for 30 days. How many tablets should be dispensed?",
    options: ["30 tablets", "45 tablets", "60 tablets", "90 tablets"], right: 2,
    why: "1 tablet × 2 times a day = 2 tablets a day. 2 × 30 days = 60 tablets." },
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
// "Learn more" on the last phone screen (it opens the landing page). Empty = the button is not shown.
const QUIZ_APP_URL = 'https://www.pharmofcourse.com/?utm_source=conference&utm_medium=quiz';

function quizSaveLead(lead){
  if (!QUIZ_POSTHOG_KEY || /@example\.com$/i.test(String(lead.email).trim())) return false;   // test addresses are never sent
  const email = String(lead.email).trim().toLowerCase();
  const body = JSON.stringify({ api_key: QUIZ_POSTHOG_KEY, event: 'conference_quiz_played', distinct_id: email,
    properties: { email, name: lead.name, source: 'conference_quiz', mode: lead.mode, score: lead.score, correct: lead.correct,
      $set: { email, name: lead.name } } });
  try { fetch(QUIZ_POSTHOG_HOST + '/capture/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch (e) {}
  return true;
}
