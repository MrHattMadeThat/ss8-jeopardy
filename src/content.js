// The question bank: three groups of categories, in term.js, geography.js and culture.js.
// Every square holds a list of clues, and the game picks one it has not used lately.

import { TERM, TERM_FINALS } from './term.js';
import { GEOGRAPHY, GEOGRAPHY_FINALS } from './geography.js';
import { CULTURE, CULTURE_FINALS } from './culture.js';

export const VALUES = [100, 200, 300, 400, 500];

// A board is six categories, picked on the title page, where they are listed by group.
export const BOARD_SIZE = 6;
export const GROUPS = [
  { id: 'term', name: 'This term' },
  { id: 'geography', name: 'Canada and geography' },
  { id: 'culture', name: 'Culture and fun' },
];
const inGroup = (group, items) => items.map((item) => ({ ...item, group }));

export const CATEGORIES = [
  ...inGroup('term', TERM),
  ...inGroup('geography', GEOGRAPHY),
  ...inGroup('culture', CULTURE),
];
export const FINALS = [
  ...inGroup('term', TERM_FINALS),
  ...inGroup('geography', GEOGRAPHY_FINALS),
  ...inGroup('culture', CULTURE_FINALS),
];
export const cluesFor = (cat, row) => [].concat(cat.clues[row]);
