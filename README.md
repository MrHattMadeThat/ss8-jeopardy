# Grade 8 Social Studies · Term Review Jeopardy

A classroom and lab review game. A board is any six categories, picked on the title page from three groups:

- **This term** (from the class readings): Empowerment, Woven Words, People of the Dawn, The Island, The Upheaval,
  Primary or Secondary?
- **Canada and geography**: Provinces and Territories, Capital Cities, Land and Water, Maps and Globes, Around the
  World, All About Canada
- **Culture and fun**: Culture, Money and Trade, Close to Home, Invented by Canadians, What's for Supper?

Clues are 160 characters or fewer and ask one thing. `note` is the teacher's line under the answer (what else to
accept). `image` shows a picture with the clue.

- `src/content.js`: the term clues, one for each square, reworded from the unit tests rather than copied.
- `src/geography.js` and `src/culture.js`: at least four clues for each square. The game picks one that computer has
  not used lately, so about four games go by before a clue comes back. To add one, add a line.

The look is a printed sheet from Champlain's *Voyages* (1613): all the styling is in `src/sheet.css`. Where the
pictures come from is in `docs/PICTURES.md`.

## Two Play Modes

- **SMART Board (Whole Class):** 2–10 named groups and open clues (with optional **Show choices**). If the first team
  misses, every other team **writes down** an answer. The teacher shows the answer and taps each team that was right, and
  they split the points (rounded to the nearest 5). A wrong steal costs nothing. If several teams steal, the one with the
  lowest score picks next. Also **Put it back**, **Fix scores**, **Undo**, 0–6 hidden **Daily Doubles** (right wins
  double the bet), **Final Jeopardy** matched to the board, auto-save and **CSV export**.
- **Lab 1v1 (Two Students):** Two players on one computer using keyboard buzzers (`A` vs `L`, or click/tap) and auto-graded multiple choice (`1`–`4` or click/tap), with steals, Daily Doubles, source citations, and instant rematch.

## Development & GitHub Pages

```bash
npm install
npm run dev      # local dev server on http://localhost:5660
npm run check    # validates every category, clue, choice and Final Jeopardy
npm run build    # builds static site to dist/
```

Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions** — the included workflow (`.github/workflows/deploy.yml`) automatically runs `npm run check`, builds `dist/`, and deploys.
