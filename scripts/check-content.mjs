// Content verification script (run via `npm run check` and GitHub Actions)
import { readFileSync } from 'node:fs';
import { VALUES, CATEGORIES, FINAL_JEOPARDY } from '../src/content.js';

// plates.js imports pictures, which plain Node can't load, so read the names from its text.
const platesText = readFileSync(new URL('../src/plates.js', import.meta.url), 'utf8');
const plateNames = [...platesText.split('PLATES = {')[1].split('};')[0].matchAll(/^\s*'?([\w-]+)'?[:,]/gm)].map((m) => m[1]);

let errors = 0;
function fail(msg) {
  console.error('CHECK FAILED:', msg);
  errors++;
}

if (VALUES.length !== 5) fail(`Expected 5 point values, got ${VALUES.length}`);
if (CATEGORIES.length !== 6) fail(`Expected 6 categories, got ${CATEGORIES.length}`);

for (const [ci, cat] of CATEGORIES.entries()) {
  if (!cat.name?.trim()) fail(`Category ${ci} is missing a name`);
  if (!Array.isArray(cat.clues) || cat.clues.length !== VALUES.length) {
    fail(`Category "${cat.name}" must have ${VALUES.length} clues`);
    continue;
  }
  for (const [ri, clue] of cat.clues.entries()) {
    const label = `${cat.name} (${VALUES[ri]})`;
    if (!clue.clue?.trim()) fail(`${label}: missing clue text`);
    if (!clue.answer?.trim()) fail(`${label}: missing answer text`);
    if (clue.clue?.length > 160) fail(`${label}: clue is too long to read off a board (${clue.clue.length} characters)`);
    if (clue.image) {
      if (!plateNames.includes(clue.image.src)) fail(`${label}: no picture called "${clue.image.src}" in src/plates.js`);
      if (!clue.image.alt?.trim()) fail(`${label}: picture needs alt text`);
    }
    if (!clue.source?.trim()) fail(`${label}: missing source citation`);
    if (!Array.isArray(clue.choices) || clue.choices.length !== 4) {
      fail(`${label}: must have exactly 4 choices for 1v1 mode`);
    } else {
      const right = clue.choices[clue.correct]?.length;
      if (clue.choices.every((c, i) => i === clue.correct || c.length < right - 3)) fail(`${label}: the right choice is the longest, so it gives itself away`);
      const unique = new Set(clue.choices.map((c) => c.trim().toLowerCase()));
      if (unique.size !== 4) fail(`${label}: duplicate choices detected`);
      if (typeof clue.correct !== 'number' || clue.correct < 0 || clue.correct > 3) {
        fail(`${label}: invalid correct choice index (${clue.correct})`);
      }
    }
  }
}

if (!FINAL_JEOPARDY.category || !FINAL_JEOPARDY.clue || !FINAL_JEOPARDY.answer) {
  fail('Final Jeopardy is missing required fields');
}
if (!Array.isArray(FINAL_JEOPARDY.choices) || FINAL_JEOPARDY.choices.length !== 4) {
  fail('Final Jeopardy must have 4 choices');
}

if (errors > 0) {
  process.exit(1);
}
console.log(`Content check passed: ${CATEGORIES.length} categories, ${CATEGORIES.length * VALUES.length} clues + Final Jeopardy.`);
