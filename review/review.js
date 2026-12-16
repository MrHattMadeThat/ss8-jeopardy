// Keep or ditch: a page for the teacher to go through the question bank.
// Clicks are saved in review/decisions.json by the dev server (see vite.config.js). Nothing here changes the game.
import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/700.css';
import { VALUES, CATEGORIES, FINALS, GROUPS, cluesFor } from '../src/content.js';
import { PLATES } from '../src/plates.js';
import { SUGGESTIONS, FINAL_SUGGESTIONS, FRESH } from './suggestions.js';

// One flat list. Each question knows its square, and a suggestion knows which question it would replace.
const items = [];
const need = { term: 2, geography: 4, culture: 4 }; // how many questions the game wants on each square
const add = (item) => items.push({ ...item, id: item.clue, picture: item.image?.src ?? item.image });

for (const cat of CATEGORIES) {
  for (const [row, value] of VALUES.entries()) {
    const place = { list: cat.id, square: `${cat.id}-${value}`, where: `${cat.name}, ${value}`, heading: String(value), need: need[cat.group] };
    const offers = SUGGESTIONS[cat.id].filter((s) => s.value === value);
    for (const q of cluesFor(cat, row)) {
      const offer = offers.find((s) => s.old && q.clue.startsWith(s.old));
      add({ ...q, ...place, why: offer?.why });
      if (offer) add({ ...offer, ...place, isNew: true, replaces: q.clue });
    }
    for (const s of offers.filter((o) => !o.old)) add({ ...s, ...place, isNew: true });
  }
}
for (const group of GROUPS) {
  const place = { list: 'finals', square: `finals-${group.id}`, where: `The Last Voyage, ${group.name}`, heading: group.name, need: 1 };
  for (const f of FINALS.filter((q) => q.group === group.id)) {
    const offer = FINAL_SUGGESTIONS.find((s) => s.group === group.id && f.clue.startsWith(s.old));
    add({ ...f, ...place, why: offer?.why });
    if (offer) add({ ...offer, ...place, isNew: true, replaces: f.clue });
  }
}
const byId = new Map(items.map((i) => [i.id, i]));
const current = items.filter((i) => !i.isNew);

const LISTS = [
  { title: 'Start here', lists: [{ id: 'fresh', name: 'New from Claude' }, { id: 'hard', name: 'Maybe too hard' }] },
  ...GROUPS.map((g) => ({ title: g.name, lists: CATEGORIES.filter((c) => c.group === g.id) })),
  { title: 'The end', lists: [{ id: 'finals', name: 'The Last Voyage' }, { id: 'ditched', name: 'Everything ditched' }] },
];
const listName = (id) => LISTS.flatMap((g) => g.lists).find((l) => l.id === id).name;

let decisions = {};
let open = 'fresh';

const verdict = (item) => decisions[item.id]?.verdict;
const inList = (id) => {
  if (id === 'fresh') return items.filter((i) => FRESH.includes(i.id));
  if (id === 'hard') return items.filter((i) => i.why || byId.get(i.replaces)?.why);
  if (id === 'ditched') return items.filter((i) => !i.isNew && verdict(i) === 'ditch');
  return items.filter((i) => i.list === id);
};

// ---- Saving ----
const $ = (id) => document.getElementById(id);
const unsaved = new Map();
let saving = false;
function status(text, bad = false) {
  $('saved').textContent = text;
  $('saved').classList.toggle('bad', bad);
}
async function save() {
  if (saving || !unsaved.size) return;
  saving = true;
  const batch = new Map(unsaved);
  let worked = false;
  try {
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(batch)),
    });
    worked = res.ok;
  } catch { /* the server is not running: say so below and try again */ }
  saving = false;
  if (worked) {
    for (const [id, sent] of batch) if (unsaved.get(id) === sent) unsaved.delete(id);
    status('Saved');
    save();
  } else {
    status('Not saved. Keep this page open and ask Claude to start the game server again.', true);
    setTimeout(save, 3000);
  }
}
function decide(item, change) {
  const next = { ...decisions[item.id], ...change };
  for (const key of Object.keys(next)) if (!next[key]) delete next[key];
  if (Object.keys(next).length) decisions[item.id] = { where: item.where, ...(item.isNew && { suggestion: true }), ...next };
  if (!next.verdict && !next.note) delete decisions[item.id];
  unsaved.set(item.id, decisions[item.id] ?? null);
}

// ---- Drawing ----
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, className, onClick, pressed) {
  const b = el('button', className, text);
  b.type = 'button';
  if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
  b.addEventListener('click', onClick);
  return b;
}

function drawNav() {
  const groups = LISTS.map((group) => {
    const box = el('div', 'nav-group');
    box.append(el('h2', '', group.title));
    for (const list of group.lists) {
      const asked = inList(list.id).filter((i) => !i.isNew);
      const left = asked.filter((i) => !verdict(i)).length;
      const b = button('', 'nav-item', () => show(list.id));
      if (list.id === open) b.setAttribute('aria-current', 'page');
      b.append(el('span', '', list.name), el('span', 'count', list.id === 'ditched' ? asked.length : left ? `${left} left` : 'done'));
      box.append(b);
    }
    return box;
  });
  $('nav').replaceChildren(...groups);
  const done = current.filter(verdict).length;
  const ditched = current.filter((i) => verdict(i) === 'ditch').length;
  const added = items.filter((i) => i.isNew && verdict(i) === 'keep').length;
  $('progress').textContent = `${done} of ${current.length} decided. ${ditched} ditched, ${added} new ones added.`;
}

function card(item) {
  const v = verdict(item);
  const box = el('article', ['card', item.isNew && 'new', item.replaces && 'instead', v].filter(Boolean).join(' '));
  box.dataset.id = item.id;

  const text = el('div', 'text');
  if (item.isNew) text.append(el('p', 'tag', item.replaces ? 'Try this instead' : 'New question'));
  else if (item.why) text.append(el('p', 'tag hard', `Maybe too hard. ${item.why}.`));
  if (item.category) text.append(el('p', 'small', item.category));
  text.append(el('p', 'clue', item.clue));
  if (item.picture) {
    const img = el('img', 'picture');
    img.src = PLATES[item.picture];
    img.alt = item.image?.alt ?? 'The picture that goes with this question';
    text.append(img);
  }
  text.append(el('p', 'answer', item.answer));
  if (item.note) text.append(el('p', 'small', item.note));
  if (item.choices) text.append(el('p', 'small', `Wrong choices: ${item.choices.slice(1).join(' / ')}`));

  const note = el('input', 'note');
  note.type = 'text';
  note.placeholder = 'Note to Claude (optional)';
  note.setAttribute('aria-label', `Note about: ${item.clue}`);
  note.value = decisions[item.id]?.note ?? '';
  note.addEventListener('change', () => { decide(item, { note: note.value.trim() }); save(); });
  text.append(note);

  const pick = (choice) => () => {
    decide(item, { verdict: v === choice ? null : choice }); // a second click takes it back
    // Adding a replacement means the old one goes, unless the teacher already decided to keep it.
    const old = byId.get(item.replaces);
    if (old && !verdict(old) && verdict(item) === 'keep') decide(old, { verdict: 'ditch' });
    save();
    draw(item.id, choice);
  };
  const buttons = el('div', 'buttons');
  const keep = button(item.isNew ? 'Add' : 'Keep', 'keep', pick('keep'), v === 'keep');
  const ditch = button(item.isNew ? 'No thanks' : 'Ditch', 'ditch', pick('ditch'), v === 'ditch');
  buttons.append(keep, ditch);
  box.append(text, buttons);
  return box;
}

function tally(square) {
  const all = items.filter((i) => i.square === square);
  const staying = all.filter((i) => (i.isNew ? verdict(i) === 'keep' : verdict(i) !== 'ditch')).length;
  const short = all[0].need - staying;
  return short > 0
    ? el('p', 'tally short', `Needs ${short} more`)
    : el('p', 'tally', `${staying} in the game`);
}

function draw(focusId, focusButton) {
  drawNav();
  const main = $('main');
  const list = inList(open);
  const parts = [el('h2', 'title', listName(open))];
  if (open === 'hard') parts.push(el('p', 'intro', 'I think these are the hardest ones. Under each is an easier question for the same square. "Add" puts the new one in and ditches the old one.'));
  if (open === 'fresh') parts.push(el('p', 'intro', 'I put these in the game to fill squares where you ditched questions. You have not seen them yet.'));
  if (open === 'ditched') parts.push(el('p', 'intro', list.length ? 'Click Ditch again to take it back.' : 'Nothing ditched yet.'));

  let last = null;
  const mixed = open === 'fresh' || open === 'hard' || open === 'ditched';
  for (const item of list) {
    if (item.square !== last) {
      last = item.square;
      const head = el('div', 'square');
      head.append(el('h3', '', mixed ? item.where : item.heading), tally(item.square));
      parts.push(head);
    }
    parts.push(card(item));
  }

  const left = list.filter((i) => !i.isNew && !verdict(i));
  if (left.length && open !== 'ditched') {
    parts.push(button(`Keep the other ${left.length}`, 'rest', () => {
      for (const item of left) decide(item, { verdict: 'keep' });
      save();
      draw();
    }));
  }
  const order = LISTS.flatMap((g) => g.lists.map((l) => l.id));
  const next = order[order.indexOf(open) + 1];
  if (next && !left.length) parts.push(button(`Next: ${listName(next)}`, 'rest', () => show(next)));
  main.replaceChildren(...parts);
  if (focusId) main.querySelector(`[data-id="${CSS.escape(focusId)}"] .${focusButton}`)?.focus({ preventScroll: true });
}

function show(id) {
  open = id;
  history.replaceState(null, '', `#${id}`);
  draw();
  scrollTo(0, 0);
}

async function start() {
  try {
    const res = await fetch('/api/review');
    if (!res.ok) throw new Error();
    decisions = await res.json();
  } catch {
    $('main').replaceChildren(el('p', 'intro', 'Your saved choices could not be opened. Ask Claude to start the game server, then reload this page.'));
    return;
  }
  const wanted = location.hash.slice(1);
  if (LISTS.some((g) => g.lists.some((l) => l.id === wanted))) open = wanted;
  draw();
}
addEventListener('beforeunload', (e) => { if (unsaved.size) e.preventDefault(); });
start();
