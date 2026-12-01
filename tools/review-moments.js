// The moments of each video option, shared by the two review builds (build-review.js for dshare,
// build-review-pages.js for GitHub Pages).
// Option 1 = third look, Option 2 = second look, Option 3 = first look (Miguel's order, 2026-11-30).
const STEPS = [
  [0, 'Opening: “Your NAPLEX study plan, in your hand.”'], [5.1, 'Pick your module.'], [9.3, 'Today’s session is ready.'],
  [13.2, 'Study it in about 20 minutes.'], [19.3, 'Then, the daily quiz.'], [25.3, 'One question at a time.'],
  [33, 'Each answer locks when you submit.'], [45.6, 'Two extra questions come back.'], [54, 'Finish and see your score.'],
  [60, 'Pass with 80% and the next day opens.'], [65.8, 'Pass, and see the correct answers.'], [73.8, 'The whole path, already in order.'],
  [79.8, 'Always know where you stand.'], [84.5, 'Closing card: “Try three NAPLEX questions.”']
];
const OPTIONS = [
  { n: 1, raw: 'look-3', moments: [                 // placed by eye on frames of the recording, to the second
    [0, 'Opening: “Your NAPLEX study plan, in your hand.”'], [8, 'The three modules'], [16, 'Today’s session is ready'],
    [20, 'The session: about 20 minutes'], [28, 'Daily quiz: 80% to pass'], [33, 'Question 1: choose and lock'],
    [41, 'Choose. Submit. Lock.'], [47, 'Extra practice: two questions come back'], [55, 'The last questions'],
    [60, 'The score'], [65, '80% opens Day 2'], [69, 'Pass, and see the correct answers.'], [77, 'The curriculum, day by day'],
    [84, 'Progress'], [91, 'Closing card: “Try three NAPLEX questions.”'] ] },
  { n: 2, raw: 'look-2', moments: STEPS },
  { n: 3, raw: 'look-1', moments: STEPS }
];
module.exports = { STEPS, OPTIONS };
