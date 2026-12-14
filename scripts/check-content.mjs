// Content verification script (run via `npm run check` and GitHub Actions)
import { readFileSync } from 'node:fs';
import { WEATHER, SURPRISES, DARES, BOTTLES } from '../src/surprises.js';
import { VALUES, CATEGORIES, FINALS, GROUPS, BOARD_SIZE, cluesFor } from '../src/content.js';

// plates.js imports pictures, which plain Node can't load, so read the names from its text.
const platesText = readFileSync(new URL('../src/plates.js', import.meta.url), 'utf8');
const plateNames = [...platesText.split('PLATES = {')[1].split('};')[0].matchAll(/^\s*'?([\w-]+)'?[:,]/gm)].map((m) => m[1]);

let errors = 0;
let total = 0;
const seenClues = new Set();
function fail(msg) {
  console.error('CHECK FAILED:', msg);
  errors++;
}

if (VALUES.length !== 5) fail(`Expected 5 point values, got ${VALUES.length}`);
if (CATEGORIES.length < BOARD_SIZE) fail(`A board needs ${BOARD_SIZE} categories, got ${CATEGORIES.length}`);
if (new Set(CATEGORIES.map((c) => c.id)).size !== CATEGORIES.length) fail('Two categories have the same id');
for (const group of GROUPS) {
  if (!FINALS.some((f) => f.group === group.id)) fail(`"${group.name}" has no Last Voyage`);
}

for (const [ci, cat] of CATEGORIES.entries()) {
  if (!cat.id?.trim() || !cat.name?.trim()) fail(`Category ${ci} is missing an id or a name`);
  if (!Array.isArray(cat.clues) || cat.clues.length !== VALUES.length) {
    fail(`Category "${cat.name}" must have clues for ${VALUES.length} values`);
    continue;
  }
  const isTerm = cat.group === 'term';
  for (const [ri, value] of VALUES.entries()) {
    const pool = cluesFor(cat, ri);
    if (pool.length < (isTerm ? 2 : 4)) fail(`${cat.name} (${value}): only ${pool.length} clues`);
    for (const clue of pool) checkClue(clue, `${cat.name} (${value}) "${clue.clue?.slice(0, 40)}"`, isTerm ? 90 : 160);
  }
}

function checkClue(clue, label, longest) {
  total++;
  if (!clue.clue?.trim()) {
    fail(`${label}: missing clue text`);
    return;
  }
  if (seenClues.has(clue.clue)) fail(`${label}: the same clue appears twice`);
  seenClues.add(clue.clue);
  if (!clue.answer?.trim()) fail(`${label}: missing answer text`);
  if (clue.clue.length > longest) fail(`${label}: clue is over ${longest} characters, too long to read off a board (${clue.clue.length} characters)`);
  if (clue.image) {
    if (!plateNames.includes(clue.image.src)) fail(`${label}: no picture called "${clue.image.src}" in src/plates.js`);
    if (!clue.image.alt?.trim()) fail(`${label}: picture needs alt text`);
  }
  if (!Array.isArray(clue.choices) || clue.choices.length !== 4) {
    fail(`${label}: must have exactly 4 choices for 1v1 mode`);
    return;
  }
  const right = clue.choices[clue.correct]?.length;
  if (clue.choices.every((c, i) => i === clue.correct || c.length < right - 3)) fail(`${label}: the right choice is the longest, so it gives itself away`);
  if (new Set(clue.choices.map((c) => c.trim().toLowerCase())).size !== 4) fail(`${label}: duplicate choices detected`);
  if (!Number.isInteger(clue.correct) || clue.correct < 0 || clue.correct > 3) fail(`${label}: invalid correct choice index (${clue.correct})`);
}

for (const f of FINALS) {
  if (!f.category || !f.clue || !f.answer) fail(`Last Voyage "${f.category}" is missing required fields`);
  if (f.clue?.length > 160) fail(`Last Voyage "${f.category}" is too long (${f.clue.length} characters)`);
}

for (const w of WEATHER) for (const id of w.surprises) if (!SURPRISES[id]) fail(`Weather "${w.name}" has an unknown surprise "${id}"`);
for (const d of DARES) if (!d.text?.trim() || !(d.secs > 0) || d.text.length > 110) fail(`Dare "${d.text}" needs short text and a time`);
for (const b of BOTTLES) if (!b.text?.trim() || (!b.swap && typeof b.change !== 'function')) fail(`Bottle "${b.id}" does nothing`);

if (errors > 0) process.exit(1);
console.log(`Content check passed: ${CATEGORIES.length} categories, ${total} clues, ${FINALS.length} Last Voyage questions.`);
