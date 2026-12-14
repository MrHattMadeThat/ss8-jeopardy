# Grade 8 Social Studies · Term Review Jeopardy

A classroom and lab review game covering the full Grade 8 Social Studies term:

1. **Empowerment & Rights** (*Chapter 1: Empowerment*)
2. **Woven Words** (*Wampum & the Haudenosaunee Confederacy*)
3. **The Island (1604)** (*St. Croix Island, Passamaquoddy, Port Royal & Acadie*)
4. **Dikes & Neutrality** (*Aboiteaux, salt marshes, 1713 & Acadian neutrality*)
5. **The Upheaval & Return** (*1755, Le Grand Dérangement, 1764 return & 15 August*)
6. **Primary or Secondary?** (*Source classification, "It depends on the question!", corroboration*)

## Two Play Modes

- **SMART Board (Whole Class):** 2–10 named groups, teacher-run open clues (with optional **Show Hints** for 4 choices), unified bottom scorebar, **Cancel Square**, **Fix Scores** (`−100`/`+100`), **Undo**, 2 hidden **Daily Doubles** (2× bet), **Final Jeopardy**, auto-save across reloads, and **CSV export**.
- **Lab 1v1 (Two Students):** Two players on one computer using keyboard buzzers (`A` vs `L`, or click/tap) and auto-graded multiple choice (`1`–`4` or click/tap), with steals, Daily Doubles, source citations, and instant rematch.

## Development & GitHub Pages

```bash
npm install
npm run dev      # local dev server on http://localhost:5660
npm run check    # validates all 6 categories, 30 clues, choices, and Final Jeopardy
npm run build    # builds static site to dist/
```

Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions** — the included workflow (`.github/workflows/deploy.yml`) automatically runs `npm run check`, builds `dist/`, and deploys.
