# Grade 8 Social Studies · Term Review Jeopardy

A classroom and lab review game covering the full Grade 8 Social Studies term:

1. **Empowerment** (power, authority, the Charter)
2. **Woven Words** (wampum, the Haudenosaunee, the Hiawatha Belt)
3. **People of the Dawn** (the Wabanaki, canoes, choosing a chief)
4. **The Island** (St. Croix Island and early Acadie)
5. **The Upheaval** (dikes, staying neutral, 1755 and after)
6. **Primary or Secondary?** (sources, and what they can tell us)

Clues are in `src/content.js`: one question each, 160 characters or fewer, reworded from the unit tests rather than
copied. `note` is the teacher's line under the answer (what else to accept). `image` shows a picture with the clue.

The look is a printed sheet from Champlain's *Voyages* (1613): all the styling is in `src/sheet.css`. Where the
pictures come from is in `docs/PICTURES.md`.

## Two Play Modes

- **SMART Board (Whole Class):** 2–10 named groups, teacher-run open clues (with optional **Show choices** for 4 choices), unified bottom scorebar, **Put it back**, **Fix scores** (`−100`/`+100`), **Undo**, 2 hidden **Daily Doubles** (2× bet), **Final Jeopardy**, auto-save across reloads, and **CSV export**.
- **Lab 1v1 (Two Students):** Two players on one computer using keyboard buzzers (`A` vs `L`, or click/tap) and auto-graded multiple choice (`1`–`4` or click/tap), with steals, Daily Doubles, source citations, and instant rematch.

## Development & GitHub Pages

```bash
npm install
npm run dev      # local dev server on http://localhost:5660
npm run check    # validates all 6 categories, 30 clues, choices, and Final Jeopardy
npm run build    # builds static site to dist/
```

Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions** — the included workflow (`.github/workflows/deploy.yml`) automatically runs `npm run check`, builds `dist/`, and deploys.
