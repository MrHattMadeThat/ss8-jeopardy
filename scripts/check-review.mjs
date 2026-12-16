// Checks review/suggestions.js against the same rules as the game's own questions. Run: node scripts/check-review.mjs
import { VALUES, CATEGORIES, FINALS, cluesFor } from '../src/content.js';
import { SUGGESTIONS, FINAL_SUGGESTIONS, FRESH } from '../review/suggestions.js';

let errors = 0, total = 0, swaps = 0;
const fail = (msg) => { console.error('CHECK FAILED:', msg); errors++; };
const seen = new Set(CATEGORIES.flatMap((c) => VALUES.flatMap((_, r) => cluesFor(c, r).map((q) => q.clue))));

for (const clue of FRESH) if (!seen.has(clue)) fail(`Not in the game: "${clue}"`);
for (const id of Object.keys(SUGGESTIONS)) if (!CATEGORIES.some((c) => c.id === id)) fail(`No category "${id}"`);
for (const cat of CATEGORIES) {
  const list = SUGGESTIONS[cat.id] ?? [];
  for (const s of list) {
    const label = `${cat.name} ${s.value} "${s.clue.slice(0, 40)}"`;
    total++;
    if (seen.has(s.clue)) fail(`${label}: already used`);
    seen.add(s.clue);
    if (s.clue.length > (cat.group === 'term' ? 90 : 160)) fail(`${label}: too long (${s.clue.length})`);
    if (s.choices.length !== 4 || new Set(s.choices.map((c) => c.toLowerCase())).size !== 4) fail(`${label}: needs 4 different choices`);
    if (s.choices.slice(1).every((c) => c.length < s.choices[0].length - 3)) fail(`${label}: the right choice is the longest`);
    if (!s.old) continue;
    swaps++;
    const hits = cluesFor(cat, VALUES.indexOf(s.value)).filter((q) => q.clue.startsWith(s.old));
    if (hits.length !== 1) fail(`${label}: "${s.old}" matches ${hits.length} questions`);
  }
}
for (const s of FINAL_SUGGESTIONS) {
  if (FINALS.filter((f) => f.group === s.group && f.clue.startsWith(s.old)).length !== 1) fail(`Last Voyage "${s.old}" not found`);
}
if (errors) process.exit(1);
console.log(`Review check passed: ${total} suggestions, ${swaps} of them for questions that may be too hard.`);
