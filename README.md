# Here Be Monsters

Grade 8 Social Studies. Was "Term Review Jeopardy"; the repository and web address still say `ss8-jeopardy`.

A classroom and lab review game. A board is any six categories, picked during setup from three groups:

- **This term** (from the class readings): Empowerment, Woven Words, People of the Dawn, The Island, The Upheaval,
  Primary or Secondary?
- **Canada and geography**: Provinces and Territories, Capital Cities, Land and Water, Maps and Globes, Around the
  World, All About Canada
- **Culture and fun**: Culture, Money and Trade, Close to Home, Invented by Canadians, What's for Supper?

Clues ask one thing: 90 characters or fewer for this term, 160 for the rest. `note` is the teacher's line under the answer (what else to
accept). `image` shows a picture with the clue.

- `src/term.js`: this term's clues, two for each square. Quick ones, because the class has been tested on them already.
- `src/geography.js` and `src/culture.js`: at least four clues for each square. The game picks one that computer has
  not used lately, so about four games go by before a clue comes back. To add one, add a line.

The look is a printed sheet from Champlain's *Voyages* (1613): all the styling is in `src/sheet.css`. Where the
pictures come from is in `docs/PICTURES.md`.

## Two Play Modes

- **SMART Board (Whole Class):** 2–10 named groups and open clues (with optional **Show choices**). If the first team
  misses, every other team **writes down** an answer. The teacher shows the answer and taps each team that was right, and
  they split the points (rounded to the nearest 5). A wrong steal costs nothing. If several teams steal, the one with the
  lowest score picks next. **Show answer** puts the answer up and leaves Right and Wrong on screen; after that nobody can
  steal. Also **Put it back**, **Fix scores**, **Undo**, 0–6 hidden **Sailor's Gambles** (bet
  points; right wins double the bet; you can only bet points you have, and with none it is an ordinary question), **The Last Voyage** (final question) matched to the board, auto-save and **CSV export**.
- **Lab 1v1 (Two Students):** Two players on one computer using keyboard buzzers (`A` vs `L`, or click/tap) and auto-graded multiple choice (`1`–`4` or click/tap), with steals, Sailor's Gambles, source citations, and instant rematch.

## The opening and setting up

The title screen is a paper toy theatre on one canvas (`src/opening.js`). The ship sails about until somebody clicks,
the Kraken takes it, and the arms come back up with the title on the ship's sail. A second click skips ahead. It plays
once each time the page loads; "Title page" goes straight to the title. Timings are in `CUES` at the top of the file.
With "reduce motion" turned on, the computer shows a still title. A slow computer gets a softer picture, not a jerky one.

Setting up is three short pages: teams, categories, weather (players, categories, rules for a Duel). Settings are
remembered, so a repeat game is Next, Next, Set sail. **Solo** is a voyage for one student: see `docs/SOLO.md`.

## The scenery

The whole game is played in front of the same paper theatre as the title screen.

- `src/theatre.js`: the stage, and the parts everyone uses (sheets of sea, clouds, splashes, the Kraken).
- `src/world.js`: two canvases. One sits **behind** the page: low water under the board, or a whole scene for a surprise
  (`SCENES`). One sits **in front**: the waves between screens, the Kraken taking the board, the Ghost Ship.
- `src/game.js`, "changes of scene": squares that fly open, crack their seal or tip into the sea. Nothing can be pressed
  while the scene changes. Undo skips the animations.

The squares stay plain off-white paper, with a faint tea stain that builds up to 500. The wave trim is only for the
category cards, the team cards and the foot of each page. With "reduce motion" on, every scene is a still picture.

## Surprises (whole class only)

**Weather**, the last setup page, sets how many hide on the board: Calm 0, Choppy 5, Storm 9. Scores are meant to swing.
The words, dares and bottle messages are in `src/surprises.js`; the rules are in `src/game.js`.

- **The Ghost Ship**: a big square trades values with a small one. The team is stuck with the hard question for few
  points, and an easy square on the board now pays a lot.
- **The Kraken**: the square is worth double and every team writes an answer; right teams share it. If nobody is right,
  it grabs another square in plain sight, worth 3 times as much, then 4.
- **The Captain's Dare**: one student does a dare for the points, or the team takes the question instead.
- **Pirates**: whoever gets it right takes 500 from any team.
- **Message in a Bottle**: keep it or throw it to another team, *then* open it. It may be good or bad.

## Reviewing the questions

With the dev server running, open http://localhost:5660/review/ to click Keep or Ditch on every question and on the
suggested new ones (`review/suggestions.js`). Clicks are saved in `review/decisions.json`. The page does not change the
game by itself, and it is not on the live site. `node scripts/check-review.mjs` checks the suggestions.

## Development & GitHub Pages

```bash
npm install
npm run dev      # local dev server on http://localhost:5660
npm run check    # validates every category, clue, choice and Last Voyage
npm run build    # builds static site to dist/
```

Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions** — the included workflow (`.github/workflows/deploy.yml`) automatically runs `npm run check`, builds `dist/`, and deploys.
