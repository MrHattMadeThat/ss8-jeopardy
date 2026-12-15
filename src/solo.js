// Solo: The Voyage. One student sails across the map, and the Kraken follows. The plan is in docs/SOLO.md.
//
// Each stop the sea forks: shallow water is an easy question that carries you a little way, deep water a hard one
// that carries you far. A wrong answer lets the Kraken gain, and the question goes into its hold to be asked again.
// What a student gets right fills in their chart, saved on this computer under their name.

import { CATEGORIES, GROUPS, VALUES, cluesFor } from './content.js';
import { PLATES, VIGNETTES, CUTOUTS } from './plates.js';

// The "learn more" links, once src/links.js exists (docs/LEARN_MORE.md)
const LINKS = Object.values(import.meta.glob('./links.js', { eager: true }))[0]?.LINKS ?? {};

const STORE = 'ss8-jeopardy-solo';
const DIST = [5, 6.5, 8.5, 10.5, 12.5]; // how far each depth of question carries the ship
const CREEP = 1.5; // the Kraken gains this much every stop
const BITE = 10; // and this much more for a wrong answer
const START_GAP = 24;
const WIND_SECS = 30;
const DEPTH = ['Shallows', 'Shallows', 'Open water', 'Deep water', 'Deep water'];
const MONSTERS = [VIGNETTES.kraken, CUTOUTS.serpent, VIGNETTES.whale, VIGNETTES.tentacle];

const catById = (id) => CATEGORIES.find((c) => c.id === id);
const anyOf = (list) => list[Math.floor(Math.random() * list.length)];
const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const everyClue = (cat) => VALUES.flatMap((_, r) => cluesFor(cat, r).map((clue) => ({ cat, row: r, clue })));

// ------------------------------------------------------------------ saved charts

function readStore() {
  try {
    const all = JSON.parse(localStorage.getItem(STORE));
    return all && typeof all.captains === 'object' ? all : { captains: {} };
  } catch {
    return { captains: {} };
  }
}
function writeStore(all) {
  try {
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    // storage unavailable: the voyage still works, it just isn't kept
  }
}
const blankCaptain = () => ({ right: {}, voyages: 0, ports: 0, last: null });

// How much of a category this captain has charted
function charted(captain, cat) {
  const all = everyClue(cat);
  const done = all.filter(({ clue }) => captain.right[clue.clue]).length;
  return { done, total: all.length, whole: done === all.length };
}

export function createSolo({ stage, world, sfx, el, btn, wipeTo, toTitle, soundButton, fullButton, calm, redraw }) {
  let s = { phase: 'name' }; // everything on the Solo screens
  let ticker = null; // the wind's clock
  let fresh = false; // a screen's entrance plays once

  const go = (change) => wipeTo(() => { change(); redraw(); });

  const captain = () => readStore().captains[s.name] ?? blankCaptain();
  function keep(change) {
    const all = readStore();
    all.captains[s.name] = change(all.captains[s.name] ?? blankCaptain());
    writeStore(all);
  }

  // ---------------------------------------------------------------- the voyage

  function setSail() {
    const v = s.voyage;
    const stops = s.course.stops;
    s.voyage = {
      cats: s.course.cats,
      stops,
      length: stops * 8.6,
      ship: 0,
      kraken: -START_GAP,
      stop: 0,
      streak: 0,
      spyglass: 1,
      hold: [],
      asked: [],
      right: 0,
      wrong: 0,
      escapes: 0,
      seen: { bottle: 0, pirates: 0, fog: 0 },
      firstRight: [],
      wind: s.course.wind,
    };
    if (v) s.voyage.spyglass = 1;
    nextStop();
  }

  // A clue from this category and depth: one this captain hasn't got right yet if there is one.
  function pickClue(catId, row) {
    const v = s.voyage;
    const pool = cluesFor(catById(catId), row).filter((c) => !v.asked.includes(c.clue));
    if (!pool.length) return null;
    const mine = captain();
    const unknown = pool.filter((c) => !mine.right[c.clue]);
    return anyOf(unknown.length ? unknown : pool);
  }
  function offer(rows) {
    const v = s.voyage;
    for (let tries = 0; tries < 30; tries++) {
      const cat = anyOf(v.cats);
      const row = anyOf(rows);
      const clue = pickClue(cat, row);
      if (clue) return { cat, row, clue };
    }
    return null;
  }

  function nextStop() {
    const v = s.voyage;
    if (v.ship >= v.length) return finish('port');
    if (v.kraken >= v.ship) {
      s.phase = 'caught';
      fresh = true;
      sfx.kraken();
      return;
    }
    if (v.stop >= v.stops * 2) return finish('becalmed'); // so a voyage always ends
    const due = v.hold.find((h) => v.stop - h.at >= 2);
    const roll = Math.random();
    if (due) {
      v.hold = v.hold.filter((h) => h !== due);
      s.fork = [{ ...due, kind: 'hold' }];
    } else if (v.stop >= 2 && roll < 0.13 && v.seen.bottle < 2) {
      v.seen.bottle++;
      s.phase = 'bottle';
      s.bottle = Math.random() < 0.5 ? 'wind' : 'spyglass';
      fresh = true;
      sfx.surprise();
      return;
    } else if (v.stop >= 3 && roll < 0.24 && v.seen.pirates < 1) {
      v.seen.pirates++;
      s.phase = 'pirates';
      s.fork = [{ ...offer([4, 3]), kind: 'pirates' }];
      fresh = true;
      sfx.pirates();
      return;
    } else if (v.stop >= 2 && roll < 0.34 && v.seen.fog < 1) {
      v.seen.fog++;
      s.fork = [{ ...offer([0, 1, 2, 3, 4]), kind: 'fog' }];
      world.ghost(3.2);
      sfx.ghost();
    } else {
      s.fork = [{ ...offer([0, 1]), kind: 'shallow' }, { ...offer([3, 4]), kind: 'deep' }].filter((f) => f.clue);
      if (!s.fork.length) return finish('becalmed');
    }
    s.phase = 'fork';
  }

  function ask(choice) {
    const v = s.voyage;
    v.asked.push(choice.clue.clue);
    s.q = { ...choice, order: shuffled(4), out: [], picked: null, left: WIND_SECS };
    s.phase = 'question';
    sfx.select();
    if (v.wind) startWind();
  }

  function startWind() {
    stopWind();
    const started = performance.now();
    const tick = () => {
      if (s.phase !== 'question') return;
      s.q.left = Math.max(0, WIND_SECS - (performance.now() - started) / 1000);
      const fill = stage.querySelector('.timer-fill');
      if (fill) fill.style.clipPath = `inset(0 ${(1 - s.q.left / WIND_SECS) * 100}% 0 0)`;
      const read = stage.querySelector('.timer-readout');
      if (read) read.textContent = String(Math.ceil(s.q.left));
      if (s.q.left <= 0) { sfx.timeUp(); answer(-1); return; }
      ticker = requestAnimationFrame(tick);
    };
    ticker = requestAnimationFrame(tick);
  }
  function stopWind() {
    if (ticker) cancelAnimationFrame(ticker);
    ticker = null;
  }

  function useSpyglass() {
    const q = s.q;
    if (!s.voyage.spyglass || q.out.length) return;
    s.voyage.spyglass--;
    q.out = shuffled(4).filter((i) => i !== q.clue.correct).slice(0, 2);
    sfx.select();
    redraw();
  }

  function answer(picked) {
    const v = s.voyage;
    const q = s.q;
    if (q.picked != null) return;
    stopWind();
    q.picked = picked;
    q.right = picked === q.clue.correct;
    const was = { ship: v.ship, kraken: v.kraken };
    if (q.kind === 'kraken') {
      if (q.right) { v.kraken = v.ship - START_GAP; v.escapes++; } else v.sunk = true;
    } else if (q.right) {
      const far = (q.kind === 'fog' ? DIST[4] : DIST[q.row]) * (v.streak >= 3 ? 2 : 1);
      v.ship += far;
      v.streak++;
      if (q.kind === 'pirates') v.spyglass++;
    } else {
      v.streak = 0;
      v.kraken += BITE;
      if (q.kind === 'pirates') { if (v.spyglass) v.spyglass--; else v.kraken += 6; }
      if (!v.hold.some((h) => h.clue.clue === q.clue.clue)) v.hold.push({ cat: q.cat, row: q.row, clue: q.clue, at: v.stop });
    }
    if (q.kind !== 'kraken') v.kraken += CREEP;
    if (q.right) {
      v.right++;
      v.hold = v.hold.filter((h) => h.clue.clue !== q.clue.clue);
      if (!captain().right[q.clue.clue]) v.firstRight.push(q.cat);
      keep((c) => ({ ...c, right: { ...c.right, [q.clue.clue]: true } }));
      sfx.correct();
    } else {
      v.wrong++;
      sfx.wrong();
    }
    q.moved = { ship: v.ship - was.ship, kraken: v.kraken - was.kraken };
    v.stop++;
    s.phase = 'answer';
    redraw();
  }

  function sailOn() {
    go(() => { if (s.phase === 'answer') { if (s.voyage.sunk) finish('sunk'); else nextStop(); } });
  }

  function finish(how) {
    const v = s.voyage;
    stopWind();
    s.phase = 'end';
    s.how = how;
    fresh = true;
    keep((c) => ({ ...c, voyages: c.voyages + 1, ports: c.ports + (how === 'port' ? 1 : 0), last: new Date().toISOString() }));
    if (how === 'port') sfx.fanfare();
    else if (how === 'sunk') sfx.splash();
  }

  // ---------------------------------------------------------------- save files

  function saveFile() {
    const data = { game: 'here-be-monsters-solo', version: 1, name: s.name, chart: captain() };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `here-be-monsters-${s.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'chart'}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Opening a save file adds it to whatever this computer already has under that name.
  function openFile(file) {
    file.text().then((text) => {
      const data = JSON.parse(text);
      if (data?.game !== 'here-be-monsters-solo' || typeof data.name !== 'string' || typeof data.chart?.right !== 'object') throw new Error('not a chart');
      s.name = data.name.slice(0, 30);
      keep((c) => ({
        right: { ...c.right, ...data.chart.right },
        voyages: Math.max(c.voyages, data.chart.voyages || 0),
        ports: Math.max(c.ports, data.chart.ports || 0),
        last: c.last || data.chart.last || null,
      }));
      s.phase = 'course';
      s.note = null;
      redraw();
    }).catch(() => {
      s.note = 'That file is not a saved chart from this game.';
      redraw();
    });
  }

  // ---------------------------------------------------------------- drawing it

  // The route along the top: port at the right, the ship, and the Kraken behind.
  function route() {
    const v = s.voyage;
    const bar = el('div', 'voyage-bar');
    const along = (x) => `${Math.max(0, Math.min(100, (x / v.length) * 100))}%`;
    const line = el('div', 'voyage-line');
    for (let i = 1; i < 10; i++) line.append(Object.assign(el('i'), { style: `left: ${i * 10}%` }));
    const ship = el('img', 'voyage-ship');
    ship.src = CUTOUTS.ship;
    ship.alt = '';
    ship.style.left = along(v.ship);
    const kraken = el('img', 'voyage-kraken');
    kraken.src = VIGNETTES.tentacle;
    kraken.alt = '';
    kraken.style.left = along(Math.max(0, v.kraken));
    const port = el('span', 'voyage-port', 'Port');
    line.append(kraken, ship, port);
    const facts = el('div', 'voyage-facts');
    const gap = Math.max(0, Math.round(v.ship - v.kraken));
    facts.append(
      el('span', null, `Stop ${v.stop + (s.phase === 'answer' ? 0 : 1)}`),
      el('span', 'spyglasses', `Spyglass: ${v.spyglass}`),
      el('span', gap < 12 ? 'danger' : null, gap < 12 ? 'The Kraken is close!' : `The Kraken is ${gap} leagues behind`),
    );
    if (v.streak >= 3) facts.append(el('span', 'full-sails', 'Full sails! Twice as far'));
    bar.append(line, facts);
    bar.setAttribute('aria-label', `The ship is ${Math.round((v.ship / v.length) * 100)}% of the way to port.`);
    return bar;
  }

  function tools() {
    const box = el('div', 'solo-tools');
    if (s.name) box.append(el('span', 'solo-name', s.name));
    box.append(soundButton(), fullButton());
    if (s.voyage && !['end', 'course', 'name', 'chart'].includes(s.phase)) {
      box.append(btn('Leave the voyage', 'quiet', () => {
        if (!confirm('Leave this voyage? What you got right is already saved on your chart.')) return;
        go(() => { stopWind(); s.voyage = null; s.phase = 'course'; });
      }));
    } else {
      box.append(btn('Title page', 'quiet', () => wipeTo(toTitle)));
    }
    return box;
  }

  // The scene title and the card that comes up under it (like the surprises in a class game)
  function scene(name, cls = '') {
    const page = el('div', `scene-page solo ${cls}${fresh ? ' enter' : ''}`);
    const title = el('h2', 'scene-title');
    title.append(el('span', null, name));
    const card = el('section', 'scene-card');
    page.append(title, card);
    return { page, card };
  }

  function draw() {
    stage.replaceChildren();
    const top = el('div', 'solo-top');
    top.append(s.voyage && !['end', 'chart', 'course'].includes(s.phase) ? route() : el('div', 'solo-brand', 'Here Be Monsters: Solo'), tools());
    stage.append(top);
    const page = {
      name: drawName, course: drawCourse, chart: drawChart, fork: drawFork, question: drawQuestion,
      answer: drawAnswer, bottle: drawBottle, pirates: drawPirates, caught: drawCaught, end: drawEnd,
    }[s.phase]();
    stage.append(page);
    fresh = false;
    page.querySelector('input:not([type="file"]), .g-btn.gold, .choice-btn')?.focus({ preventScroll: true });
  }

  function sheetPage(title, cls) {
    const page = el('div', `solo-sheet-page ${cls}`);
    const sheet = el('section', 'sheet solo-sheet');
    const inner = el('div', 'sheet-inner');
    inner.append(el('h2', 'setup-title', title));
    sheet.append(inner);
    page.append(sheet);
    return { page, inner };
  }

  function drawName() {
    const { page, inner } = sheetPage('Who is sailing?', 'solo-name-page');
    inner.append(el('p', 'setup-sub', 'Your chart is saved on this computer under your name.'));
    const row = el('form', 'solo-name-row');
    const input = el('input');
    input.maxLength = 30;
    input.placeholder = 'Your first name';
    input.value = s.name ?? '';
    input.setAttribute('aria-label', 'Your first name');
    const go = btn('Next', 'gold lg', () => {});
    go.type = 'submit';
    row.onsubmit = (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (!name) { input.focus(); return; }
      s.name = name;
      s.phase = 'course';
      redraw();
    };
    row.append(input, go);
    inner.append(row);
    const names = Object.keys(readStore().captains).sort((a, b) => a.localeCompare(b));
    if (names.length) {
      inner.append(el('p', 'section-label', 'Sailed here before?'));
      const list = el('div', 'solo-captains');
      for (const name of names.slice(0, 24)) list.append(btn(name, '', () => { s.name = name; s.phase = 'course'; redraw(); }));
      inner.append(list);
    }
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    file.onchange = () => file.files[0] && openFile(file.files[0]);
    inner.append(file, btn('Open a saved chart', 'quiet', () => file.click()));
    if (s.note) inner.append(el('p', 'setup-hint', s.note));
    return page;
  }

  function drawCourse() {
    s.course ||= { group: 'term', cats: CATEGORIES.filter((c) => c.group === 'term').map((c) => c.id), stops: 12, wind: false, picking: false };
    const c = s.course;
    const { page, inner } = sheetPage('Where will you sail?', 'solo-course');
    const seas = el('div', 'solo-seas');
    for (const g of GROUPS) {
      const ids = CATEGORIES.filter((cat) => cat.group === g.id).map((cat) => cat.id);
      const on = !c.picking && c.group === g.id;
      const b = btn(g.name, '', () => { c.group = g.id; c.cats = ids; c.picking = false; redraw(); });
      b.className = 'weather-card';
      b.setAttribute('aria-pressed', String(on));
      b.append(el('span', null, `${ids.length} categories`));
      seas.append(b);
    }
    inner.append(seas);
    const pick = btn(c.picking ? 'Pick your own categories:' : 'Or pick your own categories', 'quiet', () => { c.picking = true; redraw(); });
    inner.append(pick);
    if (c.picking) {
      const cols = el('div', 'cat-cols');
      for (const g of GROUPS) {
        const col = el('div', 'cat-group');
        col.append(el('div', 'cat-group-name', g.name));
        for (const cat of CATEGORIES.filter((x) => x.group === g.id)) {
          const on = c.cats.includes(cat.id);
          const b = el('button', 'cat-pick', cat.name);
          b.type = 'button';
          b.setAttribute('aria-pressed', String(on));
          b.onclick = () => { c.cats = on ? c.cats.filter((id) => id !== cat.id) : [...c.cats, cat.id]; redraw(); };
          col.append(b);
        }
        cols.append(col);
      }
      inner.append(cols);
    }
    const opts = el('div', 'rules-line');
    const seg = (items, now, set) => {
      const box = el('div', 'seg');
      for (const [value, label] of items) {
        const b = el('button', null, label);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(now === value));
        b.onclick = () => { set(value); redraw(); };
        box.append(b);
      }
      return box;
    };
    opts.append(
      seg([[6, 'Quick voyage'], [12, 'Full voyage']], c.stops, (v) => { c.stops = v; }),
      seg([[false, 'No clock'], [true, `Wind: ${WIND_SECS} seconds a question`]], c.wind, (v) => { c.wind = v; }),
    );
    inner.append(opts);
    const foot = el('div', 'setup-footer');
    foot.append(btn('Your chart', 'quiet', () => { s.phase = 'chart'; redraw(); }), btn('Not you?', 'quiet', () => { s.phase = 'name'; redraw(); }));
    if (!c.cats.length) foot.append(el('span', 'setup-hint', 'Pick at least one category'));
    const go = el('button', 'seal-btn', 'Set sail');
    go.type = 'button';
    go.disabled = !c.cats.length;
    go.onclick = () => wipeTo(() => { setSail(); fresh = true; redraw(); });
    inner.append(foot);
    page.firstChild.append(go);
    return page;
  }

  function drawChart() {
    const mine = captain();
    const { page, inner } = sheetPage(`${s.name}'s chart`, 'solo-chart');
    inner.append(el('p', 'setup-sub', 'Get every question in a category right, and its monster swims away.'));
    const seas = el('div', 'chart-seas');
    let n = 0;
    for (const g of GROUPS) {
      const sea = el('div', 'chart-sea');
      sea.append(el('div', 'cat-group-name', g.name));
      const grid = el('div', 'chart-grid');
      for (const cat of CATEGORIES.filter((x) => x.group === g.id)) {
        const { done, total, whole } = charted(mine, cat);
        const box = el('div', 'chart-corner' + (whole ? ' charted' : ''));
        box.style.setProperty('--sunk', `${(done / total) * 100}%`);
        box.style.setProperty('--fade', String(1 - (done / total) * 0.6));
        box.style.setProperty('--at', `${(n * 37) % 100}% ${(n * 61) % 100}%`);
        if (!whole) {
          const img = el('img', 'chart-monster');
          img.src = MONSTERS[n % MONSTERS.length];
          img.alt = '';
          box.append(img);
        }
        box.append(el('strong', null, cat.name), el('span', null, whole ? 'Charted!' : `${done} of ${total}`));
        grid.append(box);
        n++;
      }
      sea.append(grid);
      seas.append(sea);
    }
    inner.append(seas);
    const foot = el('div', 'setup-footer');
    foot.append(
      el('span', 'opt-note', `${mine.voyages} voyage${mine.voyages === 1 ? '' : 's'}, ${mine.ports} safe in port`),
      btn('Save your chart to a file', 'quiet', saveFile),
      btn('Back', 'gold lg', () => { s.phase = s.voyage && s.how == null ? 'course' : 'course'; redraw(); }),
    );
    inner.append(foot);
    return page;
  }

  function drawFork() {
    const v = s.voyage;
    const only = s.fork.length === 1 ? s.fork[0] : null;
    const name = !only ? 'Which way?' : only.kind === 'hold' ? 'The Kraken asks again' : only.kind === 'fog' ? 'Fog!' : 'Which way?';
    const { page, card } = scene(name, 'fork');
    if (only?.kind === 'hold') card.append(el('p', 'dd-note', 'You missed this one before. It is back. Get it right and it leaves the hold.'));
    if (only?.kind === 'fog') card.append(el('p', 'dd-note', "The Ghost Ship's fog: you can't see how deep the water is. Get it right and you sail as far as deep water."));
    const row = el('div', 'fork-row');
    for (const f of s.fork) {
      const deep = f.kind === 'deep' || (f.row >= 3 && f.kind === 'hold');
      const b = el('button', `fork-card ${f.kind}${deep ? ' deep' : ''}`);
      b.type = 'button';
      const far = f.kind === 'fog' ? DIST[4] : DIST[f.row];
      b.append(
        el('strong', null, f.kind === 'fog' ? 'Into the fog' : f.kind === 'hold' ? 'Face it again' : DEPTH[f.row]),
        el('span', 'fork-cat', catById(f.cat).name),
        el('span', 'fork-far', f.kind === 'fog' ? '? questions this hard' : `${VALUES[f.row]} question`),
        el('span', 'fork-far', `Sails ${Math.round(far * (v.streak >= 3 ? 2 : 1))} leagues`),
      );
      b.onclick = () => { ask(f); redraw(); };
      row.append(b);
    }
    card.append(row);
    return page;
  }

  function drawQuestion() {
    const q = s.q;
    const v = s.voyage;
    const title = { kraken: 'Escape the Kraken!', pirates: 'Pirates!', hold: 'The Kraken asks again', fog: 'In the fog' }[q.kind] ?? catById(q.cat).name;
    const { page, card } = scene(title, 'small');
    card.append(question(q, false));
    const foot = el('div', 'clue-foot');
    const left = el('div', 'clue-status');
    left.append(el('b', null, catById(q.cat).name), ` · ${q.kind === 'fog' ? '???' : VALUES[q.row]}`);
    const actions = el('div', 'clue-actions');
    const spy = btn(v.spyglass ? `Use a spyglass (${v.spyglass})` : 'No spyglass left', 'quiet', useSpyglass);
    spy.disabled = !v.spyglass || q.out.length > 0;
    actions.append(spy);
    foot.append(left, actions);
    if (v.wind) {
      const t = el('div', 'timer-row');
      const track = el('div', 'timer-track');
      track.append(el('div', 'timer-fill'));
      t.append(track, el('span', 'timer-readout', String(Math.ceil(q.left))));
      card.append(t);
    }
    card.append(foot);
    return page;
  }

  // The question with its four choices. Once answered, the right one is marked.
  function question(q, done) {
    const body = el('div', 'clue-body small');
    const plate = q.clue.image && PLATES[q.clue.image.src];
    if (plate && !done) {
      body.classList.add('with-plate');
      const img = el('img', 'solo-plate');
      img.src = plate;
      img.alt = q.clue.image.alt || '';
      body.append(img);
    }
    body.append(el('p', 'clue-text', q.clue.clue));
    const grid = el('div', 'choice-grid');
    q.order.forEach((orig, n) => {
      const gone = q.out.includes(orig);
      const b = el('button', 'choice-btn' + (gone ? ' eliminated' : '') + (done && orig === q.clue.correct ? ' right' : '') + (done && orig === q.picked && !q.right ? ' wrong' : ''));
      b.type = 'button';
      b.disabled = done || gone;
      b.append(el('span', 'choice-letter', String(n + 1)), el('span', null, q.clue.choices[orig]));
      if (!done && !gone) b.onclick = () => answer(orig);
      grid.append(b);
    });
    body.append(grid);
    return body;
  }

  function drawAnswer() {
    const q = s.q;
    const v = s.voyage;
    const title = q.kind === 'kraken' ? (q.right ? 'You got away!' : 'Down you go!') : q.right ? 'Right!' : q.picked === -1 ? 'Out of wind' : 'Not quite';
    const { page, card } = scene(title, `small ${q.right ? 'won' : 'lost'}`);
    card.append(question(q, true));
    const ans = el('div', 'answer-paper');
    ans.append(el('p', 'answer-text', q.clue.answer));
    if (q.clue.note) ans.append(el('p', 'answer-note', q.clue.note));
    const links = LINKS[q.clue.clue] ?? [];
    if (links.length) {
      const more = el('p', 'learn-more');
      more.append(el('span', null, 'Learn more: '));
      for (const link of links.slice(0, 2)) {
        const a = el('a', null, link.title);
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener';
        more.append(a, el('span', 'learn-site', ` (${link.kind === 'source' ? 'the original, ' : ''}${link.site}${link.video ? ', video' : ''})`));
      }
      ans.append(more);
    }
    card.append(ans);
    const what = el('p', `result-note ${q.right ? 'win' : 'loss'}`);
    if (q.kind === 'kraken') what.textContent = q.right ? 'The Kraken lets go. Sail on!' : 'The Kraken pulls your ship under.';
    else if (q.right) what.textContent = `You sail ${Math.round(q.moved.ship)} leagues.${q.kind === 'pirates' ? ' And you take the pirates’ spyglass!' : ''}`;
    else what.textContent = `The Kraken gains on you. This question goes into its hold, and it will come back.${q.kind === 'pirates' ? ' The pirates take a spyglass.' : ''}`;
    card.append(what);
    const foot = el('div', 'clue-foot');
    foot.append(btn(v.sunk ? 'See your voyage' : 'Sail on', 'gold lg', sailOn));
    card.append(foot);
    return page;
  }

  function drawBottle() {
    const { page, card } = scene('Message in a Bottle');
    const v = s.voyage;
    if (s.bottle === 'wind') {
      card.append(el('p', 'clue-text letter', '"A fair wind is coming. Hoist every sail!"'), el('p', 'result-note win', 'You sail 8 leagues for free.'));
    } else {
      card.append(el('p', 'clue-text letter', '"Whoever finds this, take my spyglass. It sees through trouble."'), el('p', 'result-note win', 'One more spyglass: it takes away two wrong choices.'));
    }
    const foot = el('div', 'clue-foot');
    foot.append(btn('Sail on', 'gold lg', () => go(() => {
      if (s.phase !== 'bottle') return;
      if (s.bottle === 'wind') v.ship += 8;
      else v.spyglass++;
      sfx.correct();
      nextStop();
    })));
    card.append(foot);
    return page;
  }

  function drawPirates() {
    const { page, card } = scene('Pirates!');
    card.append(el('p', 'dd-note', 'They want a hard question answered. Get it right and take their spyglass. Get it wrong and they take one of yours.'));
    const foot = el('div', 'clue-foot');
    foot.append(btn('Show the question', 'gold lg', () => go(() => s.phase === 'pirates' && ask(s.fork[0]))));
    card.append(foot);
    return page;
  }

  function drawCaught() {
    const { page, card } = scene('The Kraken!');
    card.append(el('p', 'dd-note', 'It has caught your ship. Answer one hard question to get away. Miss it, and your voyage ends here.'));
    const foot = el('div', 'clue-foot');
    foot.append(btn('Fight the Kraken', 'gold lg', () => go(() => {
      if (s.phase !== 'caught') return;
      const pick = offer([4]) ?? offer([3]) ?? offer([0, 1, 2]);
      if (pick) ask({ ...pick, kind: 'kraken' });
      else finish('becalmed');
    })));
    card.append(foot);
    return page;
  }

  function drawEnd() {
    const v = s.voyage;
    const head = { port: 'Safe in port!', sunk: 'Sunk by the Kraken', becalmed: 'The wind dies' }[s.how];
    const { page, card } = scene(head, 'end');
    const lines = el('div', 'solo-results');
    lines.append(
      el('p', null, `${v.right} right, ${v.wrong} wrong, ${v.stop} stops.${v.escapes ? ` You got away from the Kraken ${v.escapes === 1 ? 'once' : `${v.escapes} times`}.` : ''}`),
    );
    const newly = [...new Set(v.firstRight)];
    if (newly.length) lines.append(el('p', 'result-note win', `New on your chart: ${newly.length === 1 ? 'a question' : `${v.firstRight.length} questions`} in ${newly.map((id) => catById(id).name).join(', ')}.`));
    card.append(lines);
    if (v.hold.length) {
      const hold = el('div', 'solo-hold');
      hold.append(el('p', 'section-label', 'Still in the Kraken’s hold:'));
      const list = el('ul');
      for (const h of v.hold) {
        const li = el('li');
        li.append(el('span', null, h.clue.clue), el('b', null, h.clue.answer));
        list.append(li);
      }
      hold.append(list);
      card.append(hold);
    }
    const foot = el('div', 'clue-foot');
    foot.append(
      btn('Sail again', 'gold lg', () => go(() => { if (s.phase === 'end') { setSail(); fresh = true; } })),
      btn('Your chart', 'quiet', () => go(() => { s.phase = 'chart'; })),
      btn('Change course', 'quiet', () => go(() => { s.voyage = null; s.phase = 'course'; })),
      btn('Save your chart to a file', 'quiet', saveFile),
    );
    card.append(foot);
    return page;
  }

  // ---------------------------------------------------------------- the scenery behind it

  function scenery() {
    const v = s.voyage;
    if (!v || ['name', 'course', 'chart'].includes(s.phase)) return { name: 'setup' };
    if (s.phase === 'bottle') return { name: 'bottle', key: `solo-${v.stop}` };
    if (s.phase === 'pirates') return { name: 'pirates', key: `solo-${v.stop}` };
    if (s.phase === 'caught' || (s.phase === 'end' && s.how === 'sunk')) return { name: 'kraken', key: `solo-${v.stop}-${s.phase}` };
    if (s.phase === 'end' && s.how === 'port') return { name: 'home' };
    return { name: 'sail', ship: Math.min(1, v.ship / v.length), gap: Math.max(0, v.ship - v.kraken), full: v.streak >= 3 };
  }

  // Keys: 1 to 4 answer, Enter sails on
  document.addEventListener('keydown', (e) => {
    if (!stage.querySelector('.solo') || e.target.matches('input') || document.getElementById('app').inert) return;
    if (s.phase === 'question' && ['1', '2', '3', '4'].includes(e.key)) {
      const orig = s.q.order[Number(e.key) - 1];
      if (!s.q.out.includes(orig)) { e.preventDefault(); answer(orig); }
    }
  });

  if (import.meta.env.DEV) window.__solo = () => s; // for checking by hand

  return {
    open() { s = { phase: 'name', name: s.name, course: s.course }; fresh = true; },
    render: draw,
    scenery,
    stop: stopWind,
    get calm() { return calm; },
  };
}
