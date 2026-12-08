# Party Quiz

A Jeopardy-style board for a live party. One person hosts from a laptop and a projector. Teams answer out loud. The host reveals the answer and awards the points.

There is no account, no database, and no connection to another service. Scores stay in this browser on this computer.

Clue content lives in `public/questions.js` and media under `public/images/` and `public/media/`. Keep those out of this README so the board is not spoiled in the project docs.

## Play on GitHub Pages

1. In the GitHub repository, open **Settings → Pages** and set the build source to **GitHub Actions**.
2. Push a commit to `main`, or run **Deploy to GitHub Pages** from the **Actions** tab.
3. When the deployment finishes, open its `github-pages` environment link or the URL shown under **Settings → Pages**.

The workflow publishes the `public` folder. That link is the game; guests do not need it if you are projecting your own screen.

## Play on the host laptop

From the project folder:

```bash
cd public
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080`.

After the site has loaded once from Pages or from that local server, a refresh can still open if the network drops. Use the same browser. A different browser, a private window, or **New game** starts from scratch.

## How to run the party

1. On the start screen, edit the team names. Use **Add team** or **Remove** until you have the right number. The game allows 2 to 12 teams.
2. Leave the score label as **Points**, or choose **$** or type your own word.
3. Press **Start the game**.
4. Click a point value. Read the clue. Click a picture to enlarge it. Use the play and pause controls on a clip.
5. Press **Reveal answer**. Tick the team or teams, change the number if you want to give fewer points, then press **Add points**.
6. The tile is marked **Played** and will not open again.
7. **Present** fills the screen and hides the scoring panel. **Score this clue** or **Show scoring** brings it back. **End presentation** leaves that view.
8. **Adjust scores** adds or deducts points without reopening a clue.
9. **New game** clears names, scores, and played clues after you confirm.

**Esc** or the browser back button returns to the board from a clue. Use **← Board** above the clue anytime. Played tiles can be opened again to view only. After you add points, the game returns to the board automatically. **End game** in Settings opens the final scores page. Host tools live under **Settings**.

For a closest-guess clue, type each guess and the real number, then press **Find closest**. You can leave a tie ticked or untick a team. **Hide the real answer while you type** keeps that number masked on a projector.

## What is on the board

Draft clues and clues that still need a file are not tiles. The start screen lists them. Empty slots are not added to make the columns match.

A clue appears on the board when `status` is `"ready"`, `answers` has the real answer, and any required file is in the folder. Change `"draft"` to `"ready"` only after that is true.

## Add a picture or clip

Use the exact file name from the clue’s `media` entry, including the extension. Put pictures in `public/images/` and audio or video in `public/media/`. Refresh the page. A required clue appears on the board only after its file loads.

If both a video and a picture exist for the same clip, the video is used. For a YouTube clip, the embed needs network access.

On GitHub Pages, commit and push the new file to `main`, wait for the deployment, then refresh the Pages site.

## Edit a clue

Clues live in `public/questions.js`. You do not need to change the other files.

```javascript
{
  id: "example-clue",
  category: "Example Category",
  points: 100,
  status: "ready",
  answerType: "one",
  answerMode: "one",
  participation: "any",
  prompt: "The clue text shown to the room.",
  answers: ["correct answer"],
  alsoAccept: ["alternate spelling"]
}
```

- `answerType` is `one`, `choose-all`, `closest`, or `performance`.
- `answerMode` is `one` (show the first answer), `any` (any listed answer is full credit), `all` (they should get every answer), or `ordered` (picture order).
- `participation` is `any` (you pick who scores), `one` (you pick the team that answered), or `every` (every team has a guess).
- `options` is the list shown before the answer, for a choose-all clue.
- `hostNotes` is shown to the host after the reveal.
- `holdNote` is the start-screen reason a draft is waiting. Do not put the answer in it.
- `hideAnswerText: true` hides the text answer; a clue with this setting needs required answer media instead.
- `media.required` keeps the clue off the board until one of `sources` loads. A clue can list a video and a picture; the first file that loads is used.
- `media.show` is `"question"` (default, shown with the clue) or `"answer"` (shown only after Reveal answer).
- For a YouTube clip, use `kind: "youtube"` and `videoId: "xxxxxxxxxxx"` (11 characters). The host can play, pause, and resume with the embed controls. Needs network access.
- On a video or YouTube source, optional `startAt` and `endAt` values set the clip’s start and stop times in whole-number seconds. For example, `startAt: 42, endAt: 55` plays from 0:42 and stops at 0:55. `autoplay: true` attempts playback when the media appears; the browser may still require a click.

To check the file after an edit:

```bash
node scripts/check-quiz.js
```
