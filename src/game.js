import { VALUES, CATEGORIES, GROUPS, FINALS, BOARD_SIZE, cluesFor } from './content.js';
import { WEATHER, SURPRISES, PLUNDER, DARES, BOTTLES } from './surprises.js';
import { PLATES, VIGNETTES, CUTOUTS } from './plates.js';
import { createOpening } from './opening.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { toCsv, downloadCsv, localDateStamp } from './scores.js';

// Bump the version when clues move: a saved game remembers each clue by its place in the list.
const SAVE_PREFIX = 'ss8-jeopardy-v3-';
const OLD_SAVE_PREFIX = 'ss8-jeopardy-v2-';
const SEEN_KEY = 'ss8-jeopardy-seen';
const MAX_TEAMS = 10;
const TERM_IDS = CATEGORIES.filter((c) => c.group === 'term').map((c) => c.id);
const catById = (id) => CATEGORIES.find((c) => c.id === id);
const TIMER_OPTIONS = [0, 15, 20, 30, 45];
const LETTERS = ['A', 'B', 'C', 'D'];

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const btn = (text, cls, onClick) => {
  const b = el('button', cls ? `g-btn ${cls}` : 'g-btn', text);
  b.type = 'button';
  b.onclick = onClick;
  return b;
};

const withSign = (n) => (n > 0 ? '+' : '') + fmtPts(n);
const fmtPts = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-CA');
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const GHOST_MS = 3800;
const keyOf = (c, r) => `${c}-${r}`;

function shuffleIndices(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Teams that steal share the points, rounded to the nearest 5 so scores stay easy to read.
const shareOf = (value, winners) => Math.round(value / winners / 5) * 5;

// Which clues this computer has already used, so the next game gets different ones.
function readSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY)) || {};
  } catch {
    return {};
  }
}

function pickFresh(key, options) {
  const seen = readSeen()[key] || [];
  const fresh = options.filter((i) => !seen.includes(i));
  const pool = fresh.length ? fresh : options;
  return pool[Math.floor(Math.random() * pool.length)];
}

function markSeen(key, pick, total) {
  const all = readSeen();
  const seen = [...(all[key] || []).filter((i) => i !== pick), pick];
  all[key] = seen.length >= total ? [pick] : seen; // all used: start over, but not with this one
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(all));
  } catch {
    // storage unavailable
  }
}

export function mountJeopardy({ topbar, stage, scorebar }) {
  let setup = {
    mode: 'class', // 'class' | 'duel'
    teamCount: 4,
    seconds: 25,
    stealRule: 'classroom',
    ddCount: 2,
    weather: 'choppy',
    cats: [...TERM_IDS],
    names: [],
  };

  let state = { screen: 'title' };
  let undoStack = [];
  let editingScores = false;
  let menuOpen = false;
  let timer = null;
  let ddDraft = null;
  let selectedTeam = null;
  let opening = null; // the title screen's moving picture, while it is up
  let titleSeen = false; // the Kraken only takes the ship once a visit
  let playEntrance = false; // a surprise's animation runs once, not every time the page redraws

  // ------------------------------------------------------------------ storage

  const saveKeyFor = (mode) => SAVE_PREFIX + mode;

  function loadSaved(mode) {
    try {
      const raw = JSON.parse(localStorage.getItem(saveKeyFor(mode)));
      if (raw && raw.mode === mode && Array.isArray(raw.teams) && raw.teams.length >= 2) {
        // Games saved before the board could be changed were always the six term categories.
        raw.board ||= TERM_IDS.map((id) => ({ id, picks: VALUES.map(() => 0) }));
        raw.events ||= {};
        raw.values ||= {};
        const clueExists = raw.board.every((b) => catById(b.id) && VALUES.every((_, r) => cluesFor(catById(b.id), r)[b.picks[r]]));
        return clueExists ? raw : null;
      }
    } catch {
      // ignore corrupted save
    }
    return null;
  }

  // Team names typed before the questions changed are still worth keeping.
  function oldTeamNames(mode) {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_SAVE_PREFIX + mode));
      return Array.isArray(old?.teams) ? old.teams.map((t) => String(t.name)) : [];
    } catch {
      return [];
    }
  }

  function syncSetupFromSave(mode) {
    const saved = loadSaved(mode);
    setup.mode = mode;
    if (saved) {
      setup.teamCount = mode === 'duel' ? 2 : Math.min(MAX_TEAMS, Math.max(2, saved.teams.length));
      setup.seconds = TIMER_OPTIONS.includes(saved.seconds) ? saved.seconds : 20;
      setup.stealRule = saved.stealRule || 'classroom';
      setup.names = saved.teams.map((t) => t.name);
      setup.ddCount = saved.dd.length;
      if (mode === 'class') setup.weather = saved.weather || 'choppy';
      setup.cats = saved.board.map((b) => b.id);
    } else {
      setup.teamCount = mode === 'duel' ? 2 : Math.max(2, setup.teamCount || 4);
      setup.seconds = 20;
      setup.names = oldTeamNames(mode);
      if (mode === 'class' && setup.names.length >= 2) setup.teamCount = Math.min(MAX_TEAMS, setup.names.length);
    }
  }
  syncSetupFromSave('class');

  function saveState() {
    if (state && state.mode) {
      try {
        localStorage.setItem(saveKeyFor(state.mode), JSON.stringify(state));
      } catch {
        // storage unavailable
      }
    }
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 80) undoStack.shift();
  }

  function doUndo() {
    if (!undoStack.length) return;
    stopTimer();
    menuOpen = false;
    state = JSON.parse(undoStack.pop());
    ddDraft = null;
    selectedTeam = defaultTeamForOpenClue();
    saveState();
    render();
  }

  // ------------------------------------------------------------------ helpers

  // What a square is worth now. The Ghost Ship swaps values, and the Kraken multiplies the square it holds.
  const worth = (key) => {
    const base = state.values[key] ?? VALUES[Number(key.split('-')[1])];
    return state.kraken?.key === key ? base * state.kraken.times : base;
  };
  const unplayed = () => {
    const keys = [];
    for (let c = 0; c < BOARD_SIZE; c++) VALUES.forEach((_, r) => { if (!state.used[keyOf(c, r)]) keys.push(keyOf(c, r)); });
    return keys;
  };
  const anyOf = (list) => list[Math.floor(Math.random() * list.length)];

  const clueAt = (key) => {
    const [c, r] = key.split('-').map(Number);
    const { id, picks } = state.board[c];
    const cat = catById(id);
    return { c, r, cat, clue: cluesFor(cat, r)[picks[r]], value: worth(key) };
  };

  const totalSquares = () => BOARD_SIZE * VALUES.length;
  const finalQuestion = () => FINALS[state.fj?.question ?? 0];

  // Class games: once the first team misses, every other team writes an answer.
  // On the Kraken's square everyone writes from the start (o.everyone).
  const isWrittenSteal = () => {
    const o = state.open;
    return !!o && state.mode === 'class' && !o.dd && !o.revealed && (o.everyone || o.tried.length > 0);
  };
  const allUsed = () => Object.keys(state.used || {}).length >= totalSquares();

  function defaultTeamForOpenClue() {
    const o = state.open;
    if (!o) return null;
    if (o.dd) return o.dd.team;
    if (state.mode === 'duel') return o.buzzed;
    return o.tried.length || o.everyone ? null : state.control;
  }

  function startNewGame({ mode, names, seconds, stealRule, ddCount, cats, weather }) {
    const board = CATEGORIES.filter((cat) => cats.includes(cat.id)).map((cat) => ({
      id: cat.id,
      picks: VALUES.map((_, r) => pickFresh(`${cat.id}-${r}`, cluesFor(cat, r).map((_, i) => i))),
    }));
    // At most one Daily Double in a category, and never on a 100.
    const dd = shuffleIndices(BOARD_SIZE).slice(0, ddCount).map((c) => keyOf(c, 1 + Math.floor(Math.random() * 4)));
    // Surprises go behind squares with no Gamble. The Ghost Ship needs a big square to haunt.
    const free = shuffleIndices(BOARD_SIZE * VALUES.length)
      .map((i) => keyOf(i % BOARD_SIZE, Math.floor(i / BOARD_SIZE)))
      .filter((key) => !dd.includes(key));
    const events = {};
    if (mode === 'class') {
      for (const id of WEATHER.find((w) => w.id === weather).surprises) {
        const at = free.findIndex((key) => id !== 'ghost' || Number(key.split('-')[1]) >= 3);
        events[free.splice(at, 1)[0]] = id;
      }
    }
    state = {
      screen: 'board',
      mode,
      started: localDateStamp(),
      seconds,
      stealRule,
      teams: names.map((name) => ({ name, score: 0 })),
      control: 0,
      board,
      weather,
      events,
      values: {},
      kraken: null,
      used: {},
      dd,
      open: null,
      fj: null,
      log: [],
    };
    undoStack = [];
    editingScores = false;
    menuOpen = false;
    ddDraft = null;
    selectedTeam = null;
    saveState();
    render();
  }

  // ------------------------------------------------------------------ timer

  function startTimer(overrideSeconds) {
    stopTimer();
    const secs = overrideSeconds ?? state.seconds;
    if (!secs) return;
    timer = {
      remainingMs: secs * 1000,
      totalMs: secs * 1000,
      lastTick: performance.now(),
      paused: false,
      done: false,
      raf: null,
    };
    tickTimer();
  }

  function tickTimer() {
    if (!timer) return;
    const now = performance.now();
    if (!timer.paused) {
      timer.remainingMs = Math.max(0, timer.remainingMs - (now - timer.lastTick));
    }
    timer.lastTick = now;
    updateTimerDom();
    if (timer.remainingMs <= 0) {
      if (!timer.done) {
        timer.done = true;
        sfx.timeUp();
      }
      return;
    }
    timer.raf = requestAnimationFrame(tickTimer);
  }

  function updateTimerDom() {
    if (!timer) return;
    const track = stage.querySelector('.timer-track');
    const fill = stage.querySelector('.timer-fill');
    const readout = stage.querySelector('.timer-readout');
    if (!track || !fill || !readout) return;
    const frac = Math.max(0, timer.remainingMs / timer.totalMs);
    fill.style.clipPath = `inset(0 ${(1 - frac) * 100}% 0 0)`;
    const secsLeft = Math.ceil(timer.remainingMs / 1000);
    readout.textContent = timer.remainingMs > 0
      ? (timer.paused ? 'Paused' : String(secsLeft))
      : 'Time!';
    track.classList.toggle('low', timer.remainingMs > 0 && secsLeft <= 5);
    track.classList.toggle('out', timer.remainingMs <= 0);
    readout.classList.toggle('out', timer.remainingMs <= 0);
  }

  function togglePauseTimer() {
    if (!timer || timer.done) return;
    timer.paused = !timer.paused;
    timer.lastTick = performance.now();
    const pauseBtn = stage.querySelector('[data-pause-btn]');
    if (pauseBtn) pauseBtn.textContent = timer.paused ? 'Resume' : 'Pause';
    updateTimerDom();
  }

  function addTime(extraSec) {
    if (!state.seconds) return;
    if (!timer || timer.done) {
      startTimer(extraSec);
    } else {
      timer.remainingMs += extraSec * 1000;
      timer.totalMs = Math.max(timer.totalMs, timer.remainingMs);
      timer.done = false;
      updateTimerDom();
    }
  }

  function stopTimer() {
    if (timer?.raf) cancelAnimationFrame(timer.raf);
    timer = null;
  }

  // ------------------------------------------------------------------ actions

  function openClue(key) {
    editingScores = false;
    menuOpen = false;
    pushUndo();
    const { c, r, cat } = clueAt(key);
    markSeen(`${cat.id}-${r}`, state.board[c].picks[r], cluesFor(cat, r).length);
    const isDD = state.dd.includes(key);
    const isDuel = state.mode === 'duel';
    let event = isDD ? null : state.kraken?.key === key ? 'kraken' : state.events[key] || null;
    let ghost = null;
    if (event === 'kraken' && !state.kraken) state.kraken = { key, times: 2 };
    if (event === 'ghost') {
      ghost = hauntSquare(key);
      if (!ghost) event = null; // nothing small left to swap with
    }
    state.screen = 'clue';
    state.open = {
      key,
      worth: worth(key),
      tried: [],
      revealed: false,
      last: null,
      hintsShown: false,
      order: shuffleIndices(4),
      eliminated: [],
      buzzed: isDuel && isDD ? state.control : null,
      dd: isDD ? { team: state.control, bet: null } : null,
      event,
      ghost,
      intro: !!event && event !== 'ghost',
    };
    const o = state.open;
    ddDraft = isDD ? { team: state.control, bet: '' } : null;
    selectedTeam = isDuel ? (isDD ? state.control : null) : state.control;
    playEntrance = isDD || !!event;
    saveState();
    if (isDD) sfx.dailyDouble();
    else if (event) (sfx[event] || sfx.surprise)();
    else sfx.select();
    render();
    if (ghost) {
      // Let the ship go by before the clock starts.
      setTimeout(() => {
        if (state.open === o && !timer && !o.revealed && !o.tried.length) startTimer();
      }, GHOST_MS);
    } else if (!isDD && !isDuel && !o.intro) startTimer();
  }

  // ------------------------------------------------------------------ surprises

  // The Ghost Ship: this big square trades values with a small one, in the same category if it can.
  function hauntSquare(key) {
    const from = worth(key);
    const col = key.split('-')[0];
    const small = unplayed().filter((k) => k !== key && !state.dd.includes(k) && !state.events[k] && state.kraken?.key !== k && worth(k) < from);
    const lowest = (keys) => keys.filter((k) => worth(k) <= 200);
    const pool = [lowest(small.filter((k) => k.split('-')[0] === col)), lowest(small), small].find((keys) => keys.length);
    if (!pool) return null;
    const other = anyOf(pool);
    const to = worth(other);
    state.values[key] = to;
    state.values[other] = from;
    return { from, to, other };
  }

  // Nobody beat it, so the Kraken takes hold of another square, where everyone can see it.
  function moveKraken() {
    const times = state.kraken.times + 1;
    const keys = unplayed().filter((k) => k !== state.open.key && !state.dd.includes(k));
    const key = anyOf(keys);
    state.kraken = key ? { key, times } : null;
    if (key) delete state.events[key];
  }

  function leaveIntro() {
    const o = state.open;
    pushUndo();
    o.intro = false;
    if (o.event === 'kraken') o.everyone = true;
    selectedTeam = defaultTeamForOpenClue();
    saveState();
    sfx.select();
    render();
    startTimer();
  }

  function dealDare() {
    const i = pickFresh('dares', DARES.map((_, n) => n));
    markSeen('dares', i, DARES.length);
    state.open.dare = i;
  }

  function takeDare() {
    pushUndo();
    stopTimer();
    state.open.intro = false;
    dealDare();
    saveState();
    sfx.select();
    render();
  }

  function refuseDare() {
    pushUndo();
    state.open.intro = false;
    state.open.event = null;
    saveState();
    render();
    startTimer();
  }

  function finishDare(did) {
    const o = state.open;
    pushUndo();
    stopTimer();
    const team = state.control;
    const points = did ? o.worth : 0;
    state.teams[team].score += points;
    state.log.push({ key: o.key, team, result: did ? 'Dare done' : 'Dare missed', points, at: new Date().toISOString() });
    state.used[o.key] = { by: did ? team : null, how: 'Dare' };
    o.revealed = true;
    o.lines = [did ? `${state.teams[team].name} wins ${fmtPts(points)}` : 'So close! No points, but nothing lost.'];
    o.last = { team, points, right: did };
    if (did) sfx.correct();
    else sfx.wrong();
    saveState();
    render();
  }

  // Change several scores at once, and write each change in the log.
  function applyScores(changes, result) {
    const at = new Date().toISOString();
    state.teams.forEach((t, i) => {
      if (!changes[i]) return;
      t.score += changes[i];
      state.log.push({ key: state.open.key, team: i, result, points: changes[i], at });
    });
  }

  function openBottle(holder) {
    const o = state.open;
    pushUndo();
    const i = pickFresh('bottles', BOTTLES.map((_, n) => n));
    markSeen('bottles', i, BOTTLES.length);
    o.intro = false;
    o.bottle = { holder, message: i };
    const { change, others = 0, swap } = BOTTLES[i];
    if (!swap) {
      const mine = change(state.teams[holder].score, state.teams.length);
      const changes = state.teams.map((_, t) => (t === holder ? mine : others));
      applyScores(changes, 'Bottle');
      o.lines = [];
      if (mine) o.lines.push(`${state.teams[holder].name}: ${withSign(mine)}`);
      if (others) o.lines.push(`Everyone else: ${withSign(others)}`);
      finishBottle(mine >= 0);
    } else {
      sfx.surprise();
    }
    saveState();
    render();
  }

  function finishBottle(good) {
    state.open.revealed = true;
    state.open.good = good;
    state.used[state.open.key] = { by: null, how: 'Bottle' };
    if (good) sfx.correct();
    else sfx.wrong();
  }

  function swapScores(target) {
    const o = state.open;
    pushUndo();
    const { holder } = o.bottle;
    const gap = state.teams[target].score - state.teams[holder].score;
    applyScores(state.teams.map((_, i) => (i === holder ? gap : i === target ? -gap : 0)), 'Bottle swap');
    o.lines = [`${state.teams[holder].name} and ${state.teams[target].name} trade scores`];
    finishBottle(gap >= 0);
    saveState();
    render();
  }

  function raid(target) {
    const o = state.open;
    pushUndo();
    applyScores(state.teams.map((_, i) => (i === o.raid.by ? PLUNDER : i === target ? -PLUNDER : 0)), 'Raid');
    o.raid.from = target;
    sfx.pirates();
    saveState();
    render();
  }

  function cancelClue() {
    const o = state.open;
    if (!o || o.tried.length || o.revealed || o.event) return;
    stopTimer();
    pushUndo();
    state.open = null;
    state.screen = 'board';
    ddDraft = null;
    selectedTeam = null;
    saveState();
    render();
  }

  function placeDailyDoubleBet(betAmount) {
    const teamIdx = ddDraft.team;
    const maxBet = Math.max(state.teams[teamIdx].score, 500);
    const bet = Math.round(Number(betAmount));
    if (Number.isNaN(bet) || bet < 0 || bet > maxBet) return;
    pushUndo();
    state.open.dd = { team: teamIdx, bet };
    if (state.mode === 'duel') state.open.buzzed = teamIdx;
    selectedTeam = teamIdx;
    ddDraft = null;
    saveState();
    sfx.select();
    render();
    startTimer();
  }

  function duelBuzz(playerIdx) {
    const o = state.open;
    if (!o || state.mode !== 'duel' || o.revealed || o.dd) return;
    if (o.buzzed != null || o.tried.includes(playerIdx)) return;
    pushUndo();
    o.buzzed = playerIdx;
    selectedTeam = playerIdx;
    saveState();
    sfx.buzz();
    render();
    if (state.seconds) startTimer(Math.min(state.seconds, 15));
  }

  function duelPickChoice(originalIdx) {
    const o = state.open;
    if (!o || state.mode !== 'duel' || o.revealed) return;
    const playerIdx = o.dd ? o.dd.team : o.buzzed;
    if (playerIdx == null || o.eliminated.includes(originalIdx)) return;

    const { clue } = clueAt(o.key);
    const isRight = originalIdx === clue.correct;

    if (!isRight) o.eliminated.push(originalIdx);
    scoreAttempt(playerIdx, isRight);

    if (!isRight && !o.revealed && state.mode === 'duel') {
      const other = playerIdx === 0 ? 1 : 0;
      o.buzzed = other;
      selectedTeam = other;
      saveState();
      render();
    }
  }

  function judgeSelected(isRight) {
    const o = state.open;
    if (!o || o.revealed || isWrittenSteal()) return;
    const i = o.dd ? o.dd.team : selectedTeam;
    if (i == null || o.tried.includes(i)) return;
    scoreAttempt(i, isRight);
  }

  function scoreAttempt(i, isRight) {
    const o = state.open;
    pushUndo();
    const { value } = clueAt(o.key);
    const team = state.teams[i];
    let points = 0;
    let result = '';

    if (o.dd) {
      points = isRight ? 2 * o.dd.bet : -o.dd.bet;
      result = isRight ? 'Gamble right' : 'Gamble wrong';
    } else if (isRight) {
      points = value;
      result = o.tried.length ? 'Steal right' : 'Right';
    } else {
      const isSteal = o.tried.length > 0;
      if (state.stealRule === 'classic' || isSteal) {
        points = -value;
        result = isSteal ? 'Steal wrong' : 'Wrong';
      } else {
        points = 0;
        result = 'Wrong (free)';
      }
    }

    team.score += points;
    state.log.push({ key: o.key, team: i, result, points, at: new Date().toISOString() });
    o.last = { team: i, points, right: isRight };

    if (isRight) sfx.correct();
    else sfx.wrong();

    if (isRight || o.dd) {
      state.used[o.key] = { by: isRight ? i : null, how: result };
      if (isRight) state.control = i;
      if (isRight && o.event === 'pirates') o.raid = { by: i, from: null };
      o.revealed = true;
      stopTimer();
    } else {
      o.tried.push(i);
      if (o.tried.length >= state.teams.length) {
        o.revealed = true;
        state.used[o.key] = { by: null, how: 'Nobody' };
        stopTimer();
      } else {
        selectedTeam = defaultTeamForOpenClue();
        startTimer();
      }
    }

    saveState();
    render();
  }

  function showStealAnswer() {
    if (!isWrittenSteal() || state.open.judging) return;
    pushUndo();
    stopTimer();
    state.open.judging = true;
    state.open.stealRight = [];
    saveState();
    render();
  }

  function toggleStealRight(i) {
    const o = state.open;
    if (!o?.judging || o.revealed || o.tried.includes(i)) return;
    o.stealRight = o.stealRight.includes(i) ? o.stealRight.filter((t) => t !== i) : [...o.stealRight, i];
    saveState();
    render();
  }

  function awardSteal() {
    const o = state.open;
    if (!o?.judging || o.revealed) return;
    pushUndo();
    const right = [...o.stealRight].sort((a, b) => a - b);
    const each = right.length ? shareOf(clueAt(o.key).value, right.length) : 0;
    const at = new Date().toISOString();
    state.teams.forEach((t, i) => {
      if (o.tried.includes(i)) return;
      const won = right.includes(i);
      if (won) t.score += each;
      state.log.push({ key: o.key, team: i, result: `${o.everyone ? 'Kraken' : 'Steal'} ${won ? 'right' : 'wrong'}`, points: won ? each : 0, at });
    });
    // The next pick goes to the team that stole it, or to the lowest score if several did.
    if (right.length) state.control = right.reduce((low, i) => (state.teams[i].score < state.teams[low].score ? i : low));
    state.used[o.key] = { by: right.length === 1 ? right[0] : null, shared: right, how: right.length ? 'Steal' : 'Nobody' };
    o.last = { shared: right, points: each };
    if (o.everyone) {
      if (right.length) state.kraken = null;
      else moveKraken();
    }
    if (o.event === 'pirates' && right.length === 1) o.raid = { by: right[0], from: null };
    o.judging = false;
    o.revealed = true;
    if (right.length) sfx.correct();
    else sfx.wrong();
    saveState();
    render();
  }

  function revealAnswer() {
    if (!state.open) return;
    pushUndo();
    stopTimer();
    state.open.revealed = true;
    if (!state.used[state.open.key]) {
      state.used[state.open.key] = { by: null, how: 'Nobody' };
      state.log.push({ key: state.open.key, team: null, result: 'Nobody', points: 0, at: new Date().toISOString() });
    }
    saveState();
    render();
  }

  function returnToBoard() {
    stopTimer();
    if (state.open && !state.used[state.open.key]) {
      pushUndo();
      state.used[state.open.key] = { by: null, how: 'Nobody' };
    }
    state.open = null;
    state.screen = allUsed() ? 'end' : 'board';
    selectedTeam = null;
    saveState();
    render();
  }

  function adjustScore(teamIdx, delta) {
    pushUndo();
    state.teams[teamIdx].score += delta;
    state.log.push({
      key: '',
      team: teamIdx,
      result: delta > 0 ? 'Teacher +' : 'Teacher −',
      points: delta,
      at: new Date().toISOString(),
    });
    saveState();
    renderScorebar();
  }

  function startFinalJeopardy() {
    editingScores = false;
    menuOpen = false;
    stopTimer();
    pushUndo();
    state.screen = 'final';
    state.open = null;
    // Match the question to the board: the group with the most categories on it.
    const count = (group) => state.board.filter((b) => catById(b.id).group === group).length;
    const most = Math.max(...GROUPS.map((g) => count(g.id)));
    const options = FINALS.map((_, i) => i).filter((i) => count(FINALS[i].group) === most);
    state.fj = {
      phase: 'wager',
      question: pickFresh('final', options),
      wagers: state.teams.map(() => 0),
      judged: state.teams.map(() => null),
    };
    saveState();
    sfx.dailyDouble();
    render();
  }

  function judgeFinalTeam(i, isRight) {
    const fj = state.fj;
    if (fj.judged[i] === isRight) return;
    pushUndo();
    const w = fj.wagers[i] || 0;
    if (fj.judged[i] === true) state.teams[i].score -= w;
    if (fj.judged[i] === false) state.teams[i].score += w;
    fj.judged[i] = isRight;
    const pts = isRight ? w : -w;
    state.teams[i].score += pts;
    state.log.push({
      key: 'FINAL',
      team: i,
      result: isRight ? 'Last Voyage right' : 'Last Voyage wrong',
      points: pts,
      at: new Date().toISOString(),
    });
    if (isRight) sfx.correct();
    else sfx.wrong();
    saveState();
    render();
  }

  function finishGame() {
    stopTimer();
    menuOpen = false;
    pushUndo();
    state.screen = 'end';
    state.open = null;
    saveState();
    sfx.correct();
    render();
  }

  function exportCsv() {
    const standings = state.teams
      .map((t, i) => {
        const mine = state.log.filter((e) => e.team === i);
        return [
          t.name,
          state.mode === 'duel' ? 'Lab 1v1' : 'Classroom',
          state.started,
          t.score,
          mine.filter((e) => /right/i.test(e.result)).length,
          mine.filter((e) => e.result === 'Steal wrong').length,
          mine.filter((e) => /^(Gamble|Daily Double)/.test(e.result)).length,
        ];
      })
      .sort((a, b) => b[3] - a[3]);

    const summary = toCsv(['Name', 'Mode', 'Date', 'Score', 'Right', 'Wrong Steals', "Sailor's Gambles"], standings);
    const rows = state.log.map((e) => {
      const tName = e.team == null ? '' : state.teams[e.team].name;
      if (!e.key) return ['', '', '', '', tName, e.result, e.points];
      if (e.key === 'FINAL') return [finalQuestion().category, 'Final', finalQuestion().clue, finalQuestion().answer, tName, e.result, e.points];
      const { cat, clue, value } = clueAt(e.key);
      return [cat.name, value, clue.clue, clue.answer, tName, e.result, e.points];
    });
    const log = toCsv(['Category', 'Value', 'Clue', 'Answer', 'Name', 'Result', 'Points'], rows);
    downloadCsv(`here-be-monsters-${state.mode}-${localDateStamp()}.csv`, summary + '\r\n\r\n' + log);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // ------------------------------------------------------------------ render

  function render() {
    renderTopbar();
    stage.replaceChildren();
    opening?.stop();
    opening = null;
    if (state.screen === 'title') renderTitle();
    else if (state.screen === 'setup') renderSetup();
    else if (state.screen === 'board') renderBoard();
    else if (state.screen === 'clue') renderClue();
    else if (state.screen === 'final') renderFinalJeopardy();
    else if (state.screen === 'end') renderEnd();
    renderScorebar();
  }

  // A printed sheet: degree border outside, ruled page inside.
  function makeSheet(cls, tag = 'section') {
    const sheet = el(tag, `sheet ${cls}`);
    const inner = el('div', 'sheet-inner');
    sheet.append(inner);
    return { sheet, inner };
  }

  function vignette(name) {
    const img = el('img', 'vignette');
    img.src = VIGNETTES[name];
    img.alt = '';
    return img;
  }

  function renderTopbar() {
    topbar.replaceChildren();
    if (!state.mode) {
      topbar.hidden = true;
      return;
    }
    topbar.hidden = false;

    const brand = el('div', 'brand');
    brand.append(
      el('span', 'brand-title', 'Here Be Monsters'),
      el('span', 'brand-mode', 'Grade 8 Social Studies')
    );
    topbar.append(brand);

    if (state.screen === 'board') {
      const turn = el('div', 'turn-badge');
      turn.append(el('strong', null, state.teams[state.control].name), ' picks a square');
      topbar.append(turn);
    }

    const tools = el('div', 'toolbar');

    if (editingScores && state.screen === 'board') {
      tools.append(btn('Done fixing scores', 'gold', () => { editingScores = false; render(); }));
    }

    const u = btn('Undo', 'quiet', doUndo);
    u.disabled = !undoStack.length;
    tools.append(u);

    tools.append(
      btn(isMuted() ? 'Turn sound on' : 'Mute', 'quiet', () => {
        setMuted(!isMuted());
        renderTopbar();
      }),
      btn(document.fullscreenElement ? 'Exit full screen' : 'Full screen', 'quiet', toggleFullscreen)
    );

    // Consolidated Game Menu popover
    if (state.screen === 'board') {
      const wrap = el('div', 'menu-wrap');
      const mBtn = btn('Menu', '', (e) => {
        e.stopPropagation();
        menuOpen = !menuOpen;
        pop.hidden = !menuOpen;
      });
      const pop = el('div', 'menu-pop');
      pop.hidden = !menuOpen;

      if (state.mode === 'class') {
        pop.append(btn(editingScores ? 'Done fixing scores' : 'Fix scores', '', () => {
          editingScores = !editingScores;
          menuOpen = false;
          render();
        }));
      }
      pop.append(
        btn('The Last Voyage', '', startFinalJeopardy),
        btn('Save scores to a file', '', () => { menuOpen = false; exportCsv(); renderTopbar(); }),
        el('div', 'menu-sep'),
        btn('End game', '', () => {
          menuOpen = false;
          if (confirm('End the game and show final standings?')) finishGame();
          else renderTopbar();
        }),
        btn('Title page', '', goToTitle)
      );

      wrap.append(mBtn, pop);
      tools.append(wrap);
    }

    topbar.append(tools);
  }

  // ------------------------------------------------------------------ title screen

  // A sheet of sea rolls up over the window, and the next screen is there when it has passed.
  function wipeTo(next) {
    if (calmMotion()) { next(); return; }
    if (document.querySelector('.wave-wipe')) return;
    const wave = el('div', 'wave-wipe');
    document.body.append(wave);
    sfx.wave();
    setTimeout(next, 520);
    setTimeout(() => wave.remove(), 1150);
  }

  function goToTitle() {
    stopTimer();
    menuOpen = false;
    undoStack = [];
    state = { screen: 'title' };
    render();
  }

  function soundButton() {
    const b = btn(isMuted() ? 'Turn sound on' : 'Mute', 'quiet', () => {
      setMuted(!isMuted());
      b.textContent = isMuted() ? 'Turn sound on' : 'Mute';
    });
    return b;
  }

  function renderTitle() {
    const wrap = el('div', 'title-screen');
    const canvas = el('canvas', 'title-canvas');
    canvas.setAttribute('aria-hidden', 'true');

    const begin = btn('Click anywhere to begin', 'title-begin', () => {});

    const modes = el('nav', 'title-modes');
    modes.setAttribute('aria-label', 'Choose a game');
    const card = (mode, name, sub, pictures) => {
      const b = el('button', `title-card ${mode}`);
      b.type = 'button';
      const art = el('span', 'title-card-art');
      for (const src of pictures) {
        const img = el('img');
        img.src = src;
        img.alt = '';
        art.append(img);
      }
      b.append(art, el('strong', null, name), el('span', 'title-card-sub', sub));
      if (mode === 'solo') {
        b.disabled = true;
      } else {
        const saved = loadSaved(mode);
        if (saved && saved.screen !== 'end') b.append(el('span', 'title-card-tag', 'Game in progress'));
        b.onclick = () => wipeTo(() => openSetup(mode));
      }
      return b;
    };
    modes.append(
      card('class', 'Whole class', '2 to 10 teams', [CUTOUTS.ship]),
      card('duel', 'Duel', 'Two players, one computer', [CUTOUTS.serpent, CUTOUTS.serpent]),
      card('solo', 'Solo', 'Coming soon', [CUTOUTS.boat])
    );

    const tools = el('div', 'title-tools');
    const full = btn('Full screen', 'quiet', toggleFullscreen);
    tools.append(soundButton(), full);

    const showModes = () => {
      titleSeen = true;
      wrap.classList.add('open');
      begin.remove();
      modes.inert = false;
    };
    modes.inert = true;
    const seen = titleSeen || calmMotion();
    const scene = createOpening(canvas, {
      calm: calmMotion(),
      startAtTitle: seen,
      onCue: (cue) => {
        if (cue === 'title') showModes();
        sfx[{ begin: 'dread', arms: 'kraken', grab: 'grab', splash: 'splash', rise: 'splash', title: 'fanfare' }[cue]]?.();
      },
    });
    opening = scene;
    if (seen) showModes();

    // One click wakes the Kraken. Another skips ahead, for a teacher in a hurry.
    wrap.onclick = (e) => {
      if (wrap.classList.contains('open') || e.target.closest('.title-tools')) return;
      if (!scene.started) {
        begin.textContent = 'Click to skip';
        begin.classList.add('skip');
        scene.begin();
      } else {
        scene.skip();
      }
    };

    wrap.append(canvas, el('h1', 'sr-only', 'Here Be Monsters'), ...(seen ? [] : [begin]), modes, tools,
      el('p', 'plate-credit', 'Cut from Samuel de Champlain’s map of St. Croix Island, 1613'));
    stage.append(wrap);
    if (!seen) begin.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ setting up a game
  // One question on each page. Everything is remembered from last time, so a class in a hurry can press Next, Next, Set sail.

  function openSetup(mode) {
    syncSetupFromSave(mode);
    const saved = loadSaved(mode);
    setup.step = saved && saved.screen !== 'end' ? -1 : 0;
    setup.lastStep = setup.step;
    setup.showRules = false;
    state = { screen: 'setup' };
    render();
  }

  const setupSteps = () => (setup.mode === 'duel' ? ['Players', 'Categories', 'Rules'] : ['Teams', 'Categories', 'Weather']);

  function goToStep(n) {
    captureTypedNames();
    setup.step = n;
    setup.showRules = false;
    render();
  }

  function setSail() {
    captureTypedNames();
    const isDuel = setup.mode === 'duel';
    const names = Array.from({ length: isDuel ? 2 : setup.teamCount }, (_, i) =>
      (setup.names[i] || '').trim() || (isDuel ? `Player ${i + 1}` : `Team ${i + 1}`)
    );
    wipeTo(() => startNewGame({
      mode: setup.mode,
      names,
      seconds: setup.seconds,
      stealRule: setup.stealRule,
      ddCount: setup.ddCount,
      cats: setup.cats,
      weather: isDuel ? 'calm' : setup.weather,
    }));
  }

  function renderSetup() {
    const wrap = el('div', 'title-stage');
    const { sheet, inner: panel } = makeSheet('setup-panel');
    const moved = setup.step !== setup.lastStep;

    const head = el('header', 'setup-head');
    head.append(
      btn('Title page', 'quiet', () => { captureTypedNames(); wipeTo(goToTitle); }),
      el('span', 'setup-brand', setup.mode === 'duel' ? 'Duel' : 'Whole class')
    );
    panel.append(head);

    const body = el('div', 'setup-body' + (moved ? (setup.step > setup.lastStep ? ' from-right' : ' from-left') : ''));
    const foot = el('div', 'setup-footer');
    const holder = el('div', 'setup-wrap');
    holder.append(sheet);

    if (setup.step < 0) {
      buildResume(body, foot);
    } else {
      head.append(buildRoute());
      [setup.mode === 'duel' ? buildPlayers : buildTeams, buildCategoryPicker, setup.mode === 'duel' ? buildDuelRules : buildWeather][setup.step](body);

      const missing = BOARD_SIZE - setup.cats.length;
      const needMore = missing ? `Pick ${missing} more ${missing === 1 ? 'category' : 'categories'}` : '';
      const backBtn = btn('Back', 'lg', () => goToStep(setup.step - 1));
      if (setup.step === 0) backBtn.style.visibility = 'hidden';
      foot.append(backBtn, el('span', 'setup-hint', setup.step ? needMore : ''));
      if (setup.step < 2) {
        const next = btn('Next', 'gold lg', () => goToStep(setup.step + 1));
        next.disabled = setup.step === 1 && missing > 0;
        foot.append(next);
      } else {
        const go = btn('Set sail', 'seal-btn', setSail);
        go.disabled = missing > 0;
        holder.append(go);
      }
    }
    panel.append(body, foot);
    setup.lastStep = setup.step;

    wrap.append(holder, el('p', 'plate-credit', 'St. Croix Island, drawn by Samuel de Champlain, printed 1613'));
    stage.append(wrap);
  }

  // The three pages as a voyage: a dashed line with a little ship on it.
  function buildRoute() {
    const route = el('nav', 'route');
    route.setAttribute('aria-label', 'Steps');
    setupSteps().forEach((name, i) => {
      const b = el('button', 'route-stop' + (i < setup.step ? ' done' : ''));
      b.type = 'button';
      if (i === setup.step) b.setAttribute('aria-current', 'step');
      b.append(el('i', null, ''), name);
      b.onclick = () => goToStep(i);
      route.append(b);
    });
    const ship = el('img', 'route-ship');
    ship.src = CUTOUTS.ship;
    ship.alt = '';
    const put = (step) => ship.style.setProperty('--at', Math.max(0, step) / 2);
    put(setup.lastStep);
    const to = setup.step;
    requestAnimationFrame(() => requestAnimationFrame(() => put(to)));
    route.append(ship);
    return route;
  }

  function buildResume(body, foot) {
    const saved = loadSaved(setup.mode);
    const played = Object.keys(saved.used || {}).length;
    body.classList.add('resume');
    const list = el('ul', 'resume-scores');
    for (const t of saved.teams) {
      const li = el('li');
      li.append(el('span', null, t.name), el('b', null, fmtPts(t.score)));
      list.append(li);
    }
    body.append(
      el('h2', 'setup-title', 'You have a game in progress'),
      el('p', 'setup-sub', `${played} of ${totalSquares()} squares played`),
      list
    );
    foot.append(
      btn('Start a new game', 'lg', () => goToStep(0)),
      btn('Keep playing', 'gold lg', () => wipeTo(() => {
        state = saved;
        undoStack = [];
        selectedTeam = defaultTeamForOpenClue();
        render();
      }))
    );
  }

  function nameSlot(i, number, placeholder) {
    const slot = el('label', 'roster-slot');
    const inp = el('input');
    inp.type = 'text';
    inp.maxLength = 18;
    inp.placeholder = placeholder;
    inp.value = setup.names[i] || '';
    inp.setAttribute('aria-label', placeholder);
    inp.oninput = () => { setup.names[i] = inp.value; };
    inp.onkeydown = (e) => {
      if (e.key !== 'Enter') return;
      const all = [...stage.querySelectorAll('.roster-slot input')];
      (all[all.indexOf(inp) + 1] || stage.querySelector('.setup-footer .gold'))?.focus();
    };
    if (number) slot.append(el('span', 'roster-num', number));
    slot.append(inp);
    return slot;
  }

  function buildTeams(body) {
    body.append(el('h2', 'setup-title', 'How many teams?'));
    const counts = Array.from({ length: MAX_TEAMS - 1 }, (_, i) => [i + 2, String(i + 2)]);
    const pick = segment(counts, setup.teamCount, (n) => { captureTypedNames(); setup.teamCount = n; });
    pick.classList.add('big');
    const grid = el('div', 'roster-grid');
    for (let i = 0; i < setup.teamCount; i++) grid.append(nameSlot(i, String(i + 1), `Team ${i + 1}`));
    body.append(pick, el('p', 'setup-sub', 'Name your teams, or leave them as they are.'), grid);
  }

  function buildPlayers(body) {
    body.append(el('h2', 'setup-title', 'Who is playing?'));
    const pair = el('div', 'player-pair');
    ['A', 'L'].forEach((key, i) => {
      const box = el('div', 'player-box');
      const line = el('p', null, 'Buzz with ');
      line.append(el('span', 'key-cap', key));
      box.append(nameSlot(i, '', `Player ${i + 1}`), line);
      pair.append(box);
    });
    const how = el('p', 'setup-sub', 'Then answer with ');
    how.append(el('span', 'key-cap', '1'), ' to ', el('span', 'key-cap', '4'));
    body.append(pair, how);
  }

  // A row of buttons where one is chosen.
  function segment(options, current, choose) {
    const seg = el('div', 'seg');
    for (const [id, label] of options) {
      const b = el('button', null, label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(current === id));
      b.onclick = () => { choose(id); render(); };
      seg.append(b);
    }
    return seg;
  }

  function buildRules() {
    const opts = el('div', 'options-row');
    const row = (name, note, seg) => {
      const r = el('div', 'opt-group');
      const label = el('div', 'opt-label');
      label.append(el('span', 'section-label', name), el('span', 'opt-note', note));
      r.append(label, seg);
      opts.append(r);
    };
    row("Sailor's Gambles", 'Hidden squares where you bet your points', segment(
      Array.from({ length: BOARD_SIZE + 1 }, (_, n) => [n, n ? String(n) : 'None']), setup.ddCount, (n) => { setup.ddCount = n; }));
    row('Seconds to answer', 'You can pause the clock at any time', segment(
      TIMER_OPTIONS.map((s) => [s, s ? String(s) : 'Off']), setup.seconds, (s) => { setup.seconds = s; }));
    row('First wrong answer', setup.mode === 'duel' ? 'A wrong steal always loses points' : 'A wrong steal never loses points', segment(
      [['classroom', 'Costs nothing'], ['classic', 'Loses points']], setup.stealRule, (id) => { setup.stealRule = id; }));
    return opts;
  }

  function buildDuelRules(body) {
    body.append(el('h2', 'setup-title', 'Choose your rules'), buildRules());
  }

  function buildWeather(body) {
    if (setup.showRules) {
      body.append(
        el('h2', 'setup-title', 'Change the rules'),
        buildRules(),
        btn('Done', 'lg', () => { setup.showRules = false; render(); })
      );
      return;
    }
    body.append(el('h2', 'setup-title', 'How rough is the sea?'));
    const cards = el('div', 'weather-cards');
    const about = { calm: ['whale', 'Just questions'], choppy: ['ship', 'One of each surprise'], storm: ['kraken', 'Surprises everywhere'] };
    for (const w of WEATHER) {
      const [picture, line] = about[w.id];
      const n = w.surprises.length;
      const b = el('button', `weather-card ${w.id}`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(setup.weather === w.id));
      b.onclick = () => { setup.weather = w.id; render(); };
      b.append(vignette(picture), el('strong', null, w.name), el('span', null, line), el('span', 'weather-count', n ? `${n} surprises` : 'No surprises'));
      cards.append(b);
    }
    body.append(cards);

    const gambles = setup.ddCount === 1 ? "1 Sailor's Gamble" : `${setup.ddCount || 'No'} Sailor's Gambles`;
    const line = el('div', 'rules-line');
    line.append(
      el('span', null, `${gambles}. ${setup.seconds ? `${setup.seconds} seconds to answer` : 'No clock'}. A first wrong answer ${setup.stealRule === 'classic' ? 'loses points' : 'costs nothing'}.`),
      btn('Change rules', 'quiet', () => { setup.showRules = true; render(); })
    );
    body.append(line);
  }

  function buildCategoryPicker(body) {
    const full = setup.cats.length >= BOARD_SIZE;
    const choose = (ids) => { setup.cats = ids; render(); };

    const title = el('div', 'section-head');
    const quick = el('div', 'cat-quick');
    quick.append(
      btn('This term', '', () => choose([...TERM_IDS])),
      btn('Surprise me', '', () => choose(GROUPS.flatMap((g) => {
        const ids = CATEGORIES.filter((c) => c.group === g.id).map((c) => c.id);
        return shuffleIndices(ids.length).slice(0, BOARD_SIZE / GROUPS.length).map((i) => ids[i]);
      }))),
      btn('Clear', 'quiet', () => choose([]))
    );
    title.append(el('h2', 'setup-title', 'Pick six categories'), quick);
    body.append(title);

    const cols = el('div', 'cat-cols');
    for (const group of GROUPS) {
      const box = el('div', 'cat-group');
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', group.name);
      box.append(el('span', 'cat-group-name', group.name));
      for (const cat of CATEGORIES.filter((c) => c.group === group.id)) {
        const on = setup.cats.includes(cat.id);
        const b = el('button', 'cat-pick', cat.name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(on));
        b.disabled = full && !on;
        b.onclick = () => choose(on ? setup.cats.filter((id) => id !== cat.id) : [...setup.cats, cat.id]);
        box.append(b);
      }
      cols.append(box);
    }
    body.append(cols);
    if (full) body.append(el('p', 'setup-sub', 'That makes six. To swap one, click it to take it off.'));
  }

  function captureTypedNames() {
    const inputs = stage.querySelectorAll('.roster-slot input');
    inputs.forEach((inp, i) => { setup.names[i] = inp.value; });
  }

  function renderBoard() {
    const { sheet: frame, inner: grid } = makeSheet('board-frame', 'div');
    grid.classList.add('board-grid');
    const cats = state.board.map((b) => catById(b.id));
    for (const cat of cats) {
      grid.append(el('div', 'cat-cell', cat.name));
    }
    VALUES.forEach((val, r) => {
      cats.forEach((cat, c) => {
        const key = keyOf(c, r);
        const used = state.used[key];
        const held = !used && state.kraken?.key === key;
        const haunted = !used && state.values[key] != null;
        const now = worth(key);
        const tile = el('button', 'board-tile' + (held ? ' held' : '') + (haunted ? ' haunted' : ''), used ? '' : String(now));
        tile.type = 'button';
        tile.disabled = !!used;
        tile.setAttribute('aria-label', used ? `${cat.name} ${val} played` : `${cat.name} for ${now}${held ? ', held by the Kraken' : ''}`);
        if (used) {
          if (used.by != null) tile.append(el('span', 'tile-winner', state.teams[used.by].name));
          else if (used.shared?.length === 2) tile.append(el('span', 'tile-winner', used.shared.map((i) => state.teams[i].name).join(' + ')));
          else if (used.shared?.length) tile.append(el('span', 'tile-winner', `${used.shared.length} teams`));
        } else {
          if (held) tile.append(vignette('tentacle'));
          if (haunted && !held) tile.append(vignette('ship'));
          tile.onclick = () => openClue(key);
        }
        grid.append(tile);
      });
    });
    stage.append(frame);
  }

  // The picture for a surprise. The first time it shows, a wax seal cracks open over it.
  function entrance(name) {
    const box = el('div', 'entrance');
    box.append(vignette(name));
    if (playEntrance) {
      for (const half of ['left', 'right']) {
        const img = vignette('seal');
        img.className = `seal-half ${half}`;
        box.append(img);
      }
      playEntrance = false;
    }
    return box;
  }

  function teamRow(teams, label, onPick) {
    const row = el('div', 'steal-row');
    row.style.setProperty('--across', Math.min(5, teams.length));
    for (const i of teams) {
      const b = el('button', 'steal-team', label(i));
      b.type = 'button';
      b.onclick = () => onPick(i);
      row.append(b);
    }
    return row;
  }

  function buildTimerRow(seconds, canAdd) {
    const tRow = el('div', 'timer-row');
    const track = el('div', 'timer-track');
    track.append(el('div', 'timer-fill'));
    const pauseBtn = btn(timer?.paused ? 'Resume' : 'Pause', 'quiet', togglePauseTimer);
    pauseBtn.setAttribute('data-pause-btn', '1');
    tRow.append(track, el('span', 'timer-readout', String(seconds)), pauseBtn);
    if (canAdd) tRow.append(btn('10 more seconds', 'quiet', () => addTime(10)));
    requestAnimationFrame(updateTimerDom);
    return tRow;
  }

  // The Kraken and the pirates say hello, then the question follows. The dare and the bottle take its place.
  function renderSurprise() {
    const o = state.open;
    const { cat } = clueAt(o.key);
    const me = state.teams[state.control].name;
    const everyone = state.teams.map((_, i) => i);
    const { sheet, inner: card } = makeSheet('clue-card surprise' + (o.intro ? '' : ' opened') + (state.teams.length > 5 ? ' many' : ''));
    const head = el('header', 'clue-head');
    head.append(el('span', 'clue-cat', cat.name), el('span', 'clue-val', fmtPts(o.worth)));
    const body = el('div', 'clue-body');
    const foot = el('footer', 'clue-foot');
    const status = el('div', 'clue-status');
    const actions = el('div', 'clue-actions');
    let row = null;
    body.append(entrance(o.event), el('p', 'dd-banner', SURPRISES[o.event].name));
    const say = (text) => body.append(el('p', 'dd-note', text));

    if (o.event === 'kraken') {
      const { times } = state.kraken;
      say(`It has hold of this square, so it is worth ${times === 2 ? 'double' : `${times} times as much`}: ${fmtPts(o.worth)}.`);
      say('Every team writes an answer. If nobody is right, it grabs another square, and the prize grows.');
      actions.append(btn('Fight the Kraken', 'gold lg', leaveIntro));
    } else if (o.event === 'pirates') {
      say(`${me}, get this one right and you can raid any team for ${fmtPts(PLUNDER)} points.`);
      actions.append(btn('Show the question', 'gold lg', leaveIntro));
    } else if (o.event === 'dare' && o.intro) {
      say(`${me}, send up one brave sailor. Do the dare and win ${fmtPts(o.worth)}. Miss it and lose nothing.`);
      actions.append(btn('We take the dare', 'gold lg', takeDare), btn('No thanks, ask us a question', 'quiet', refuseDare));
    } else if (o.event === 'dare') {
      const dare = DARES[o.dare];
      body.append(el('p', 'clue-text', dare.text));
      if (o.revealed) {
        body.append(el('p', 'result-note ' + (o.last.right ? 'win' : 'miss'), o.lines[0]));
      } else {
        status.append(el('b', null, me), ` has ${dare.secs} seconds`);
        if (timer) row = buildTimerRow(dare.secs, false);
        else actions.append(btn('Start the clock', 'gold lg', () => { startTimer(dare.secs); render(); }));
        actions.append(
          btn(`✓ Did it, +${fmtPts(o.worth)}`, 'good lg', () => finishDare(true)),
          btn('✗ Missed it', 'bad lg', () => finishDare(false))
        );
        if (!timer) actions.append(btn('Different dare', 'quiet', () => { pushUndo(); dealDare(); saveState(); render(); }));
      }
    } else if (o.intro) {
      say(`${me}, this bottle has washed up beside your ship. The message could be wonderful. It could be terrible.`);
      say('Keep it, or throw it to another team? Choose before you open it.');
      row = teamRow(everyone.filter((i) => i !== state.control), (i) => (state.teams.length > 5 ? '' : 'Throw it to ') + state.teams[i].name, openBottle);
      actions.append(btn('Keep it', 'gold lg', () => openBottle(state.control)));
    } else {
      const { holder, message } = o.bottle;
      body.append(el('p', 'dd-note', `${state.teams[holder].name} opens the bottle.`), el('p', 'clue-text letter', BOTTLES[message].text));
      if (o.revealed) {
        for (const line of o.lines) body.append(el('p', 'result-note ' + (o.good ? 'win' : 'loss'), line));
      } else {
        status.append(el('b', null, state.teams[holder].name), ', who do you trade with?');
        row = teamRow(everyone.filter((i) => i !== holder), (i) => `${state.teams[i].name}: ${fmtPts(state.teams[i].score)}`, swapScores);
      }
    }

    if (o.revealed) {
      const back = btn(allUsed() ? 'See final scores' : 'Back to the board', 'gold lg', returnToBoard);
      actions.append(back);
      setTimeout(() => back.focus(), 0);
    }
    card.append(head, body);
    if (row) card.append(row);
    foot.append(status, actions);
    card.append(foot);
    stage.append(sheet);
  }

  // The Ghost Ship sails over the question: the words go wavy and one value turns into the other.
  function playGhost(card, textEl, valEl, ghost) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ghost-filter');
    svg.innerHTML = '<filter id="ghost-waves" x="-20%" y="-40%" width="140%" height="180%"><feTurbulence type="turbulence" baseFrequency="0.006 0.022" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    const noise = svg.querySelector('feTurbulence');
    const push = svg.querySelector('feDisplacementMap');
    const ship = vignette('ship');
    ship.className = 'ghost-ship';
    card.append(svg, ship);
    textEl.style.filter = valEl.style.filter = 'url(#ghost-waves)';
    const start = performance.now();
    const tick = (now) => {
      if (!textEl.isConnected) return;
      const t = Math.min(1, (now - start) / GHOST_MS);
      push.setAttribute('scale', (Math.sin(t * Math.PI) * 90).toFixed(1));
      noise.setAttribute('baseFrequency', `${(0.006 + 0.003 * Math.sin(t * 9)).toFixed(5)} ${(0.022 + 0.008 * Math.sin(t * 13)).toFixed(5)}`);
      valEl.textContent = fmtPts(t < 0.5 ? ghost.from : ghost.to);
      if (t < 1) requestAnimationFrame(tick);
      else {
        textEl.style.filter = valEl.style.filter = '';
        svg.remove();
        ship.remove();
      }
    };
    valEl.textContent = fmtPts(ghost.from);
    requestAnimationFrame(tick);
  }

  function renderClue() {
    const o = state.open;
    if (o.intro || o.dare != null || o.bottle) {
      renderSurprise();
      return;
    }
    const { cat, clue } = clueAt(o.key);
    const value = o.worth ?? clueAt(o.key).value;
    const isDuel = state.mode === 'duel';
    const stealing = isWrittenSteal();
    const answerShown = o.revealed || (stealing && o.judging);
    const { sheet, inner: card } = makeSheet('clue-card');

    const head = el('header', 'clue-head');
    head.append(el('span', 'clue-cat', cat.name));
    const valText = !o.dd
      ? fmtPts(value)
      : o.dd.bet == null
        ? "Sailor's Gamble"
        : `Gamble: ${fmtPts(o.dd.bet)}`;
    const valEl = el('span', 'clue-val', valText);
    head.append(valEl);
    card.append(head);
    if (o.ghost) {
      const { to, from, other } = o.ghost;
      const there = clueAt(other).cat.name;
      const where = there === cat.name ? 'in this category' : `in ${there}`;
      card.append(el('p', 'event-note' + (playEntrance ? ' late' : ''), `The Ghost Ship! This question is only worth ${fmtPts(to)}. The ${fmtPts(to)} ${where} is now worth ${fmtPts(from)}.`));
    } else if (o.event === 'kraken' && !o.revealed) {
      card.append(el('p', 'event-note', 'The Kraken: every team, write down your answer.'));
    } else if (o.event === 'pirates' && !o.revealed) {
      card.append(el('p', 'event-note', `Pirates! Get it right and raid another team for ${fmtPts(PLUNDER)}.`));
    }

    // Daily Double Wager
    if (o.dd && o.dd.bet == null) {
      ddDraft ||= { team: o.dd.team, bet: '' };
      const team = state.teams[ddDraft.team];
      const maxBet = Math.max(team.score, 500);

      const body = el('div', 'clue-body');
      body.append(entrance('dice'), el('p', 'dd-banner', "The Sailor's Gamble"));

      if (!isDuel) {
        const whoRow = el('div', 'dd-row');
        state.teams.forEach((t, i) => {
          whoRow.append(
            btn(t.name, i === ddDraft.team ? 'gold' : 'quiet', () => {
              ddDraft.team = i;
              ddDraft.bet = '';
              selectedTeam = i;
              render();
            })
          );
        });
        body.append(whoRow);
      }

      const note = el('p', 'dd-note');
      note.append(el('b', null, team.name), ` can gamble up to ${fmtPts(maxBet)}. Right wins double the bet. Wrong loses it.`);
      body.append(note);

      const betRow = el('div', 'dd-row');
      const presets = [...new Set([100, 200, 300, 500, maxBet])].filter((v) => v <= maxBet).sort((a, b) => a - b);
      for (const p of presets) {
        betRow.append(btn(p === maxBet && p > 500 ? `All ${fmtPts(p)}` : fmtPts(p), 'lg', () => placeDailyDoubleBet(p)));
      }

      const custom = el('div', 'dd-custom');
      const inp = el('input');
      inp.type = 'number';
      inp.min = 0;
      inp.max = maxBet;
      inp.step = 50;
      inp.value = ddDraft.bet !== '' ? ddDraft.bet : Math.min(200, maxBet);
      const minus = btn('−50', 'quiet', () => {
        inp.value = Math.max(0, (Number(inp.value) || 0) - 50);
        ddDraft.bet = inp.value;
      });
      const plus = btn('+50', 'quiet', () => {
        inp.value = Math.min(maxBet, (Number(inp.value) || 0) + 50);
        ddDraft.bet = inp.value;
      });
      const lock = btn('Bet', 'gold', () => placeDailyDoubleBet(inp.value));
      inp.oninput = () => { ddDraft.bet = inp.value; };
      inp.onkeydown = (e) => { if (e.key === 'Enter') placeDailyDoubleBet(inp.value); };
      custom.append(minus, inp, plus, lock);
      betRow.append(custom);

      body.append(betRow);
      card.append(body);
      stage.append(sheet);
      return;
    }

    // Active Clue Body
    const plateSrc = clue.image && PLATES[clue.image.src];
    const choicesShown = !answerShown && (isDuel ? o.buzzed != null || !!o.dd : o.hintsShown);
    const bodyWrap = el('div', 'clue-body' + (plateSrc ? ' has-plate' : '') + (answerShown || choicesShown ? ' small' : ''));
    let body = bodyWrap;
    if (plateSrc) {
      const fig = el('figure', 'plate');
      const img = el('img');
      img.src = plateSrc;
      img.alt = clue.image.alt || '';
      fig.append(img);
      if (clue.image.caption) fig.append(el('figcaption', null, clue.image.caption));
      body = el('div', 'clue-main');
      bodyWrap.append(fig, body);
    }
    const textEl = el('p', 'clue-text', clue.clue);
    body.append(textEl);
    if (o.ghost && playEntrance && !o.revealed && !matchMedia('(prefers-reduced-motion: reduce)').matches) playGhost(card, textEl, valEl, o.ghost);
    playEntrance = false;

    if (isDuel && !o.revealed) {
      if (o.buzzed == null && !o.dd) {
        const bzRow = el('div', 'buzzer-row');
        state.teams.forEach((t, i) => {
          const b = el('button', `buzzer-btn ${i === 0 ? 'p1' : 'p2'}`);
          b.type = 'button';
          b.disabled = o.tried.includes(i);
          b.onclick = () => duelBuzz(i);
          b.append(el('span', 'buzzer-name', t.name));
          const kLine = el('span', 'buzzer-key');
          kLine.append('Press ', el('kbd', null, i === 0 ? 'A' : 'L'));
          b.append(kLine);
          bzRow.append(b);
        });
        body.append(bzRow);
      } else {
        body.append(buildChoiceGrid(clue, o, true));
      }
    } else if (!isDuel && choicesShown) {
      body.append(buildChoiceGrid(clue, o, false));
    }

    if (answerShown) {
      body.append(buildAnswer(clue));

      if (o.revealed && o.last?.shared) {
        const names = o.last.shared.map((i) => state.teams[i].name);
        const msg = names.length === 0
          ? (o.everyone ? 'Nobody beat the Kraken' : 'Nobody stole it')
          : names.length === 1
            ? `${names[0]} ${o.everyone ? 'beats the Kraken and wins' : 'steals'} ${fmtPts(o.last.points)}`
            : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} get ${fmtPts(o.last.points)} each`;
        body.append(el('p', 'result-note ' + (names.length ? 'win' : 'miss'), msg));
        if (o.everyone && !names.length && state.kraken) {
          const next = clueAt(state.kraken.key);
          body.append(el('p', 'result-note loss', `It grabs a square in ${next.cat.name}. That one is now worth ${fmtPts(next.value)}!`));
        }
        body.append(el('p', 'next-pick', `${state.teams[state.control].name} picks next`));
      } else if (o.revealed && o.last) {
        const tName = state.teams[o.last.team].name;
        const msg = o.last.right
          ? `${tName} wins ${fmtPts(o.last.points)}`
          : o.last.points
            ? `${tName} loses ${fmtPts(Math.abs(o.last.points))}`
            : `${tName} loses nothing`;
        body.append(el('p', 'result-note ' + (o.last.right ? 'win' : 'miss'), msg));
      }
      if (o.raid?.from != null) {
        body.append(el('p', 'result-note loss', `${state.teams[o.raid.by].name} raids ${state.teams[o.raid.from].name} and takes ${fmtPts(PLUNDER)}!`));
      }
    }

    card.append(bodyWrap);

    if (stealing && o.judging) {
      bodyWrap.classList.add('judging');
      const row = el('div', 'steal-row');
      row.style.setProperty('--across', Math.min(5, state.teams.length - o.tried.length));
      state.teams.forEach((t, i) => {
        if (o.tried.includes(i)) return;
        const on = o.stealRight.includes(i);
        const b = el('button', 'steal-team', `${on ? '✓ ' : ''}${t.name}`);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(on));
        b.onclick = () => toggleStealRight(i);
        row.append(b);
      });
      card.append(row);
    }

    // Timer (the map's scale bar)
    const showTimer = state.seconds && !answerShown && (!isDuel || o.buzzed != null || o.dd);
    if (showTimer) {
      card.append(buildTimerRow(state.seconds, !isDuel));
    }

    const raiding = o.raid && o.raid.from == null;
    if (raiding) {
      card.append(teamRow(state.teams.map((_, i) => i).filter((i) => i !== o.raid.by), (i) => `${state.teams[i].name}: ${fmtPts(state.teams[i].score)}`, raid));
    }

    // Minimal clue footer
    const foot = el('footer', 'clue-foot');
    const actions = el('div', 'clue-actions');

    if (raiding) {
      const status = el('div', 'clue-status');
      status.append(el('b', null, state.teams[o.raid.by].name), `, who do you raid for ${fmtPts(PLUNDER)}?`);
      foot.append(status);
    } else if (o.revealed) {
      foot.append(el('div', 'clue-status', ''));
      const back = btn(allUsed() ? 'See final scores' : 'Back to the board', 'gold lg', returnToBoard);
      actions.append(back);
      setTimeout(() => back.focus(), 0);
    } else if (isDuel) {
      const status = el('div', 'clue-status');
      if (o.dd) {
        status.append(el('b', null, state.teams[o.dd.team].name));
      } else if (o.buzzed == null) {
        status.append('Read the question, then buzz in.');
        actions.append(btn('Show answer', 'quiet', revealAnswer));
      } else if (o.tried.length > 0) {
        status.append(el('b', null, state.teams[o.buzzed].name), el('span', 'steal-tag', `can steal, but a wrong answer loses ${fmtPts(value)}`));
        actions.append(btn('Pass', 'quiet', revealAnswer));
      } else {
        status.append(el('b', null, state.teams[o.buzzed].name));
      }
      foot.append(status);
    } else if (stealing && o.judging) {
      const n = o.stealRight.length;
      foot.append(el('div', 'clue-status', 'Tap every team that wrote the right answer.'));
      const each = n ? fmtPts(shareOf(value, n)) : '';
      actions.append(btn(n === 0 ? 'Nobody got it' : n === 1 ? `Give them ${each}` : `Give them ${each} each`, n ? 'good lg' : 'gold lg', awardSteal));
    } else if (stealing) {
      const status = el('div', 'clue-status');
      if (o.everyone) status.append(el('b', null, 'Everyone!'), ' Write down your answer.');
      else status.append(el('b', null, 'Steal!'), ' Every other team, write down your answer.');
      foot.append(status);
      actions.append(
        btn('Show the answer', 'gold lg', showStealAnswer),
        btn(o.hintsShown ? 'Hide choices' : 'Show choices', 'quiet', () => { o.hintsShown = !o.hintsShown; render(); })
      );
    } else {
      const activeIdx = o.dd ? o.dd.team : selectedTeam;
      const activeName = activeIdx != null ? state.teams[activeIdx].name : '—';
      const gain = o.dd ? 2 * o.dd.bet : value;
      const lose = o.dd ? o.dd.bet : (state.stealRule === 'classic' ? value : 0);

      const status = el('div', 'clue-status');
      status.append(el('b', null, activeName), ' to answer');
      foot.append(status);

      const yes = btn(`✓ Right, +${fmtPts(gain)}`, 'good lg', () => judgeSelected(true));
      const no = btn(lose ? `✗ Wrong, −${fmtPts(lose)}` : '✗ Wrong', 'bad lg', () => judgeSelected(false));
      if (activeIdx == null) {
        yes.disabled = true;
        no.disabled = true;
      }
      actions.append(yes, no);

      if (!o.dd) {
        actions.append(
          btn(o.hintsShown ? 'Hide choices' : 'Show choices', 'quiet', () => { o.hintsShown = !o.hintsShown; render(); }),
          btn('Show answer', 'quiet', revealAnswer)
        );
        if (!o.event) actions.append(btn('Put it back', 'quiet', cancelClue));
      }
    }

    foot.append(actions);
    card.append(foot);
    stage.append(sheet);
  }

  function buildAnswer(clue) {
    const ans = el('div', 'answer-paper');
    ans.append(el('p', 'answer-text', clue.answer));
    if (clue.note) ans.append(el('p', 'answer-note', clue.note));
    if (clue.source) ans.append(el('p', 'answer-source', clue.source));
    return ans;
  }

  function buildChoiceGrid(clue, o, interactive) {
    const grid = el('div', 'choice-grid');
    o.order.forEach((origIdx, displayIdx) => {
      const eliminated = o.eliminated.includes(origIdx);
      const b = el('button', 'choice-btn' + (eliminated ? ' eliminated' : '') + (!interactive ? ' hint-only' : ''));
      b.type = 'button';
      b.disabled = !interactive || eliminated;
      b.append(
        el('span', 'choice-letter', interactive ? String(displayIdx + 1) : LETTERS[displayIdx]),
        el('span', null, clue.choices[origIdx])
      );
      if (interactive && !eliminated) {
        b.onclick = () => duelPickChoice(origIdx);
      }
      grid.append(b);
    });
    return grid;
  }

  function renderFinalJeopardy() {
    const fj = state.fj;
    const { sheet, inner: card } = makeSheet('clue-card final' + (state.teams.length > 4 ? ' many' : ''));
    const head = el('header', 'clue-head');
    head.append(
      el('span', 'clue-cat', 'The Last Voyage'),
      el('span', 'clue-val', fj.phase === 'wager' ? 'Place your bets' : finalQuestion().category)
    );
    card.append(head);

    const body = el('div', 'clue-body');

    if (fj.phase === 'wager') {
      body.append(vignette('ship'), el('p', 'dd-banner', finalQuestion().category));
      const grid = el('div', 'fj-grid');
      state.teams.forEach((t, i) => {
        const maxW = Math.max(t.score, 500);
        const box = el('div', 'fj-card');
        const ch = el('div', 'fj-head');
        ch.append(el('span', null, t.name), el('span', null, `up to ${fmtPts(maxW)}`));
        const inp = el('input');
        inp.type = 'number';
        inp.min = 0;
        inp.max = maxW;
        inp.step = 50;
        inp.value = fj.wagers[i] ?? 0;
        inp.oninput = () => {
          fj.wagers[i] = Math.max(0, Math.min(maxW, Math.round(Number(inp.value) || 0)));
        };
        const qRow = el('div', 'fj-row');
        qRow.append(
          btn('0', 'quiet', () => { fj.wagers[i] = 0; inp.value = 0; }),
          btn('Half', 'quiet', () => { const h = Math.round(maxW / 2 / 50) * 50; fj.wagers[i] = h; inp.value = h; }),
          btn('All', 'quiet', () => { fj.wagers[i] = maxW; inp.value = maxW; })
        );
        box.append(ch, inp, qRow);
        grid.append(box);
      });
      body.append(grid);
    } else {
      if (fj.phase === 'answer') body.classList.add('small');
      body.append(el('p', 'clue-text', finalQuestion().clue));
      if (fj.phase === 'answer') {
        body.append(buildAnswer(finalQuestion()));

        const grid = el('div', 'fj-grid');
        state.teams.forEach((t, i) => {
          const w = fj.wagers[i] || 0;
          const judged = fj.judged[i];
          const box = el('div', 'fj-card');
          const ch = el('div', 'fj-head');
          ch.append(el('span', null, t.name), el('span', null, `bet ${fmtPts(w)}`));
          const jRow = el('div', 'fj-row');
          jRow.append(
            btn('✓ Right', judged === true ? 'good' : 'quiet', () => judgeFinalTeam(i, true)),
            btn('✗ Wrong', judged === false ? 'bad' : 'quiet', () => judgeFinalTeam(i, false))
          );
          box.append(ch, jRow);
          grid.append(box);
        });
        body.append(grid);
      }
    }

    card.append(body);

    const foot = el('footer', 'clue-foot');
    if (fj.phase === 'wager') {
      foot.append(
        btn('Back', 'quiet', () => { state.screen = 'board'; saveState(); render(); }),
        btn('Change the topic', 'quiet', () => {
          fj.question = ((fj.question ?? 0) + 1) % FINALS.length;
          saveState();
          render();
        }),
        btn('Show the question', 'gold lg', () => {
          pushUndo();
          markSeen('final', fj.question ?? 0, FINALS.length);
          fj.phase = 'clue';
          saveState();
          sfx.select();
          render();
          if (state.seconds) startTimer(Math.max(state.seconds, 45));
        })
      );
    } else if (fj.phase === 'clue') {
      if (state.seconds) {
        const tRow = buildTimerRow(Math.max(state.seconds, 45), false);
        tRow.style.flex = '1';
        foot.append(tRow);
      } else {
        foot.append(el('div', 'clue-status', ''));
      }
      foot.append(btn('Show the answer', 'gold lg', () => {
        stopTimer();
        pushUndo();
        fj.phase = 'answer';
        saveState();
        render();
      }));
    } else {
      foot.append(
        el('div', 'clue-status', ''),
        btn('See final scores', 'gold lg', finishGame)
      );
    }

    card.append(foot);
    stage.append(sheet);
  }

  function renderEnd() {
    const wrap = el('div', 'end-stage');
    const { sheet, inner: panel } = makeSheet('end-panel');
    panel.append(el('h1', null, 'Final scores'));

    const ranked = state.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
    const topScore = ranked[0]?.score ?? 0;

    const ol = el('ol', 'standings');
    ranked.forEach((t) => {
      const li = el('li', t.score === topScore ? 'top' : '');
      li.append(el('span', null, t.name), el('b', null, fmtPts(t.score)));
      ol.append(li);
    });
    panel.append(ol);

    const row = el('div', 'end-actions');
    if (state.mode === 'duel') {
      row.append(
        btn('Rematch', 'gold lg', () => {
          startNewGame({
            mode: 'duel',
            names: state.teams.map((t) => t.name),
            seconds: state.seconds,
            stealRule: state.stealRule,
            ddCount: state.dd.length,
            cats: state.board.map((b) => b.id),
            weather: 'calm',
          });
        })
      );
    }
    row.append(btn('Save scores to a file', state.mode === 'class' ? 'gold lg' : '', exportCsv));
    if (!allUsed()) {
      row.append(btn('Back to the board', 'quiet', () => { state.screen = 'board'; saveState(); render(); }));
    }
    row.append(
      btn('Title page', 'quiet', goToTitle)
    );
    panel.append(row);
    wrap.append(sheet);
    stage.append(wrap);
  }

  function renderScorebar() {
    scorebar.replaceChildren();
    if (!state.mode || state.screen === 'end') {
      scorebar.hidden = true;
      return;
    }
    scorebar.hidden = false;

    scorebar.classList.toggle('many', state.teams.length > 5);

    const onBoard = state.screen === 'board';
    const onClue = state.screen === 'clue' && state.open && !state.open.revealed && !state.open.intro && !state.open.bottle && !(state.open.dd && state.open.dd.bet == null);
    const isDuel = state.mode === 'duel';
    const isDD = state.open?.dd != null;
    const stealing = isWrittenSteal();
    const judging = stealing && !!state.open.judging;

    state.teams.forEach((t, i) => {
      const tried = !!(state.open && state.open.tried.includes(i));
      const chip = el('div', 'team-chip');

      if (onBoard && i === state.control) chip.classList.add('control');
      const stealWon = judging && state.open.stealRight.includes(i);
      const isAnswering = onClue && !tried && (stealing
        ? !judging || stealWon
        : isDD
          ? state.open.dd.team === i
          : isDuel
            ? state.open.buzzed === i
            : selectedTeam === i);
      if (isAnswering) chip.classList.add('answering');
      if (tried) chip.classList.add('tried');

      const main = el('button', 'team-chip-btn');
      main.type = 'button';

      const canPickOnBoard = onBoard && !editingScores && !isDuel;
      const canSelectOnClue = onClue && !isDuel && !isDD && !tried && !stealing && state.open.dare == null;

      if (canPickOnBoard) {
        main.onclick = () => { pushUndo(); state.control = i; saveState(); render(); };
      } else if (judging && !tried) {
        main.onclick = () => toggleStealRight(i);
      } else if (canSelectOnClue) {
        main.onclick = () => { selectedTeam = i; render(); };
      } else {
        main.disabled = true;
      }

      main.append(el('span', 'team-name', t.name));
      main.append(el('span', 'team-score' + (t.score < 0 ? ' neg' : ''), fmtPts(t.score)));

      if (tried) {
        main.append(el('span', 'team-tag', 'Tried'));
      } else if (isAnswering) {
        main.append(el('span', 'team-tag', stealWon ? 'Right' : stealing ? 'Writing' : 'Answering'));
      } else if (onBoard && i === state.control) {
        main.append(el('span', 'team-tag', 'Picking'));
      }

      chip.append(main);

      if (onBoard && editingScores && !isDuel) {
        const adj = el('div', 'team-adjust');
        const minus = el('button', null, '−100');
        minus.type = 'button';
        minus.onclick = () => adjustScore(i, -100);
        const plus = el('button', null, '+100');
        plus.type = 'button';
        plus.onclick = () => adjustScore(i, 100);
        adj.append(minus, plus);
        chip.append(adj);
      }

      scorebar.append(chip);
    });
  }

  // Close popover menu on outside click
  document.addEventListener('click', () => {
    if (menuOpen) {
      menuOpen = false;
      const pop = topbar.querySelector('.menu-pop');
      if (pop) pop.hidden = true;
    }
  });

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    const k = e.key.toLowerCase();

    if (state.screen === 'clue' && state.mode === 'duel' && state.open && !state.open.revealed && !state.open.dd) {
      if (state.open.buzzed == null) {
        if (k === 'a') { e.preventDefault(); duelBuzz(0); return; }
        if (k === 'l') { e.preventDefault(); duelBuzz(1); return; }
      } else if (['1', '2', '3', '4'].includes(k)) {
        const origIdx = state.open.order[Number(k) - 1];
        if (origIdx != null && !state.open.eliminated.includes(origIdx)) {
          e.preventDefault();
          duelPickChoice(origIdx);
          return;
        }
      }
    }

    if (state.screen === 'clue' && state.mode === 'duel' && state.open?.dd?.bet != null && !state.open.revealed) {
      if (['1', '2', '3', '4'].includes(k)) {
        const origIdx = state.open.order[Number(k) - 1];
        if (origIdx != null) {
          e.preventDefault();
          duelPickChoice(origIdx);
          return;
        }
      }
    }

    if (e.key === ' ' && state.screen === 'clue' && timer && !state.open?.revealed) {
      e.preventDefault();
      togglePauseTimer();
    } else if (e.key === 'Escape' && state.screen === 'clue' && state.open && !state.open.tried.length && !state.open.revealed && !state.open.dd) {
      cancelClue();
    } else if ((e.ctrlKey || e.metaKey) && k === 'z' && undoStack.length) {
      e.preventDefault();
      doUndo();
    }
  });

  document.addEventListener('fullscreenchange', () => renderTopbar());

  render();
}
