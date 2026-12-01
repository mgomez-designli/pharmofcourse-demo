# PharmOfCourse conference demo

The "how the app works" video for the conference booth, in three looks. Each look is a web page that plays the
video in a loop, hands the phone to the presenter as a live demo on a click, and ends on a code for a short quiz
the audience plays on their own phones.

Published site (branch `gh-pages`): https://mgomez-designli.github.io/pharmofcourse-demo/

## The three looks

| Clients call it | Look | Page | How it is made |
|---|---|---|---|
| Option 1 | Third look ("Breakout") | `show3.html` | Edited by hand |
| Option 2 | Second look | `show2.html` | Generated, do not edit |
| Option 3 | First look | `show.html` | Generated, do not edit |

- The storyboard of looks one and two is the `SCENES` array at the top of the script in `index.html`. Edit it
  there, then run `node tools/build-show.js`, which rebuilds `show*.html`, `show2*.html` and `video2.html`.
  The second look's styling lives in `v2/stage.css`.
- `show3.html` is not generated: edit it directly.
- In all three looks the video ends on a code that opens the play-alone game (`play.html?solo=1`) on each
  person's phone. Nothing links the phones to the presenting computer. Q (or the "Quiz code" button) keeps the
  code on the screen.
- `show-live.html` and `show2-live.html` (code that joins a quiz run from the big screen, `quiz.html`) are kept
  for reference; nothing links to them. The `-solo` pages are the same as `show.html` and `show2.html`.

Other pages: `index.html` (video only, first look), `video2.html` (video only, second look), `live.html` (live
demo only), `quiz.html` (live quiz, big screen), `play.html` (the quiz on a phone; `?solo=1` plays alone).
The three questions (two from Top Drugs, one from Calculations), the "Learn more" address and where the results
go are in `quiz-common.js`. Played alone, the game has no points: it shows how many answers were right.

## Run it locally

Requirements: Node.js, and the `PharmOfCourse-v2` prototype folder **next to this one**. The phone shows that
prototype's real screens; `serve.js` serves it at `/app/*`. This repository never edits it: every change to what
the app screens show is done from `app-agent.js`, which runs inside each screen.

```
npm install
node serve.js
```

Then open http://localhost:4190/ (`show3.html`, `show2.html`, `show.html`). `?clean` hides the review strip on
the video-only pages. Restart `node serve.js` after editing it.

## Build and publish

- `node tools/build-dist.js` writes `dist/`: a self-contained copy (app screens included) that also opens
  straight from disk with no internet.
- `node tools/build-third.js` and `node tools/build-client.js` (both after build-dist) write the offline
  packages handed to the clients.
- Publishing: copy `dist/` over a checkout of `gh-pages` and push normally. That branch also holds a `review/`
  folder that is not in `dist/`, so never replace the branch with a force-push.

## Moving it to the PharmOfCourse domain

The site is static: the contents of `dist/` (after `node tools/build-dist.js`) are all that has to be hosted.
Before building for the new address, change two constants in `quiz-common.js`:

- `QUIZ_PUBLIC`: the address the code on the end card sends phones to. It is written out in full because the
  demo is also presented from a folder on disk, which phones cannot reach. Set it to the new address of the
  site, ending in `/` (today: the GitHub Pages address above).
- `QUIZ_APP_URL`: where the "Learn more" button at the end of the game goes.

Then rebuild (`build-dist`, `build-third`, `build-client`), host `dist/`, and hand out the new offline zips:
the code inside the zips already given to the clients keeps pointing at the old address, which must stay up
until they have the new ones. The printed pieces carry their own code; check where it points before the old
address is taken down.

## Tests and recordings

The scripts in `tools/` use `puppeteer-core` with the Chrome installed on the machine.

- `node tools/show-test.js`, `node tools/show3-test.js`: video and hand-over to the live demo.
- `node tools/quiz-test.js`, `node tools/solo-test.js`: the quiz, live and play-alone.
- `node tools/file-test.js`, `node tools/file3-test.js`: `dist/` opened from disk without internet.
- `node tools/phone-test.js`: phone emulation.
- `node tools/record.js`, then `FFMPEG=<path to ffmpeg> node tools/encode.js`: MP4 of each look (written to
  `video/`, which is not in the repository).
- `node tools/build-review.js`: review pages with the video inside, for collecting comments.

## Known gaps

- Tested in Chrome. Safari on a Mac and real iPhones are not fully verified.
- The quiz questions are samples, to be replaced with the clients' own.
- The live quiz connects the phones to the big screen through the public PeerJS service; there is no backend.
