import { VALUES, CATEGORIES, FINAL_JEOPARDY } from './content.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { toCsv, downloadCsv, localDateStamp } from './scores.js';

const SAVE_PREFIX = 'ss8-jeopardy-v2-';
const MAX_TEAMS = 10;
const TIMERS = [0, 15, 20, 30, 45, 60];
const LETTERS = ['A', 'B', 'C', 'D'];

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const btn = (text, cls, onClick) => {
  const b = el('button', cls ? `paint-button ${cls}` : 'paint-button', text);
  b.type = 'button';
  b.onclick = onClick;
  return b;
};

const fmtPts = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-CA');
const keyOf = (c, r) => `${c}-${r}`;

function shuffleIndices(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function mountJeopardy({ topbar, stage, scorebar }) {
  let setupMode = 'class'; // 'class' (SMART Board) | 'duel' (Lab 1v1)
  let state = { screen: 'setup' };
  let undoStack = [];
  let editingScores = false;
  let timer = null; // { remainingMs, totalMs, lastTick, paused, done, raf }
  let ddDraft = null; // { team, bet }
  let selectedTeam = null;

  // ------------------------------------------------------------------ storage

  const saveKeyFor = (mode) => SAVE_PREFIX + mode;

  function loadSaved(mode) {
    try {
      const raw = JSON.parse(localStorage.getItem(saveKeyFor(mode)));
      if (raw && raw.mode === mode && Array.isArray(raw.teams) && raw.teams.length >= 2) {
        return raw;
      }
    } catch {
      // ignore corrupted save
    }
    return null;
  }

  function saveState() {
    if (state && state.screen !== 'setup' && state.mode) {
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
    state = JSON.parse(undoStack.pop());
    ddDraft = null;
    selectedTeam = defaultTeamForOpenClue();
    saveState();
    render();
  }

  // ------------------------------------------------------------------ helpers

  const clueAt = (key) => {
    const [c, r] = key.split('-').map(Number);
    return { c, r, cat: CATEGORIES[c], clue: CATEGORIES[c].clues[r], value: VALUES[r] };
  };

  const totalSquares = () => CATEGORIES.length * VALUES.length;
  const playedCount = () => Object.keys(state.used || {}).length;
  const allUsed = () => playedCount() >= totalSquares();

  function defaultTeamForOpenClue() {
    const o = state.open;
    if (!o) return null;
    if (o.dd) return o.dd.team;
    if (state.mode === 'duel') return o.buzzed;
    if (!o.tried.includes(state.control)) return state.control;
    const next = state.teams.findIndex((_, i) => !o.tried.includes(i));
    return next >= 0 ? next : null;
  }

  function startNewGame({ mode, names, seconds, stealRule }) {
    const cats = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 2);
    const dd = cats.map((c) => keyOf(c, 1 + Math.floor(Math.random() * 4)));
    state = {
      screen: 'board',
      mode,
      started: localDateStamp(),
      seconds,
      stealRule,
      teams: names.map((name) => ({ name, score: 0 })),
      control: 0,
      used: {},
      dd,
      open: null,
      fj: null,
      log: [],
    };
    undoStack = [];
    editingScores = false;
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
    const num = stage.querySelector('.timer-num');
    if (!track || !fill || !num) return;
    const frac = Math.max(0, timer.remainingMs / timer.totalMs);
    fill.style.transform = `scaleX(${frac})`;
    const secsLeft = Math.ceil(timer.remainingMs / 1000);
    num.textContent = timer.remainingMs > 0
      ? (timer.paused ? `${secsLeft}s (Paused)` : `${secsLeft}s`)
      : 'TIME UP';
    track.classList.toggle('low', timer.remainingMs > 0 && secsLeft <= 5);
    track.classList.toggle('out', timer.remainingMs <= 0);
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

  // ------------------------------------------------------------------ clue actions

  function openClue(key) {
    editingScores = false;
    pushUndo();
    const isDD = state.dd.includes(key);
    const isDuel = state.mode === 'duel';
    state.screen = 'clue';
    state.open = {
      key,
      tried: [],
      revealed: false,
      last: null,
      hintsShown: false,
      order: shuffleIndices(4),
      eliminated: [],
      buzzed: isDuel && isDD ? state.control : null,
      dd: isDD ? { team: state.control, bet: null } : null,
    };
    ddDraft = isDD ? { team: state.control, bet: '' } : null;
    selectedTeam = isDuel ? (isDD ? state.control : null) : state.control;
    saveState();
    if (isDD) sfx.dailyDouble();
    else sfx.select();
    render();
    if (!isDD && !isDuel) startTimer();
  }

  function cancelClue() {
    const o = state.open;
    if (!o || o.tried.length || o.revealed) return;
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

    if (!isRight) {
      o.eliminated.push(originalIdx);
    }

    scoreAttempt(playerIdx, isRight);

    // In 1v1, if the first player missed, auto-hand the steal directly to the other player
    if (!isRight && !o.revealed && state.mode === 'duel') {
      const other = playerIdx === 0 ? 1 : 0;
      o.buzzed = other;
      selectedTeam = other;
      saveState();
      render();
    }
  }

  function duelPassSteal() {
    const o = state.open;
    if (!o || state.mode !== 'duel' || o.revealed || o.dd || !o.tried.length) return;
    revealAnswer();
  }

  function judgeSelected(isRight) {
    const o = state.open;
    if (!o || o.revealed) return;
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
      result = isRight ? 'Daily Double right' : 'Daily Double wrong';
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
    stopTimer();
    pushUndo();
    state.screen = 'final';
    state.open = null;
    state.fj = {
      phase: 'wager', // 'wager' | 'clue' | 'answer'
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
      result: isRight ? 'Final Jeopardy right' : 'Final Jeopardy wrong',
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
          state.mode === 'duel' ? 'Lab 1v1' : 'SMART Board',
          state.started,
          t.score,
          mine.filter((e) => /right/i.test(e.result)).length,
          mine.filter((e) => e.result === 'Steal wrong').length,
          mine.filter((e) => e.result.startsWith('Daily Double')).length,
        ];
      })
      .sort((a, b) => b[3] - a[3]);

    const summary = toCsv(['Name', 'Mode', 'Date', 'Score', 'Right', 'Wrong Steals', 'Daily Doubles'], standings);
    const rows = state.log.map((e) => {
      const tName = e.team == null ? '' : state.teams[e.team].name;
      if (!e.key) return ['', '', '', '', tName, e.result, e.points];
      if (e.key === 'FINAL') return [FINAL_JEOPARDY.category, 'Final', FINAL_JEOPARDY.clue, FINAL_JEOPARDY.answer, tName, e.result, e.points];
      const { cat, clue, value } = clueAt(e.key);
      return [cat.name, value, clue.clue, clue.answer, tName, e.result, e.points];
    });
    const log = toCsv(['Category', 'Value', 'Clue', 'Answer', 'Name', 'Result', 'Points'], rows);
    downloadCsv(`ss8-jeopardy-${state.mode}-${localDateStamp()}.csv`, summary + '\r\n\r\n' + log);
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
    if (state.screen === 'setup') renderSetup();
    else if (state.screen === 'board') renderBoard();
    else if (state.screen === 'clue') renderClue();
    else if (state.screen === 'final') renderFinalJeopardy();
    else if (state.screen === 'end') renderEnd();
    renderScorebar();
  }

  function renderTopbar() {
    topbar.replaceChildren();
    const brand = el('div', 'brand');
    const modeTag = state.screen === 'setup'
      ? 'Grade 8 Social Studies · Term Review'
      : state.mode === 'duel'
        ? 'Grade 8 Social Studies · Lab 1v1'
        : 'Grade 8 Social Studies · SMART Board';
    brand.append(el('span', 'eyebrow', modeTag), el('strong', null, 'Term Review Jeopardy'));
    topbar.append(brand);

    if (state.screen === 'board') {
      const turn = el('div', 'turn-pill');
      turn.append(
        'Picking: ',
        el('b', null, state.teams[state.control].name),
        el('small', null, state.mode === 'class' ? ' (tap a team below to switch)' : ' · picks the next square')
      );
      topbar.append(turn);
    }

    const tools = el('div', 'toolbar');

    if (state.screen === 'board') {
      if (state.mode === 'class') {
        tools.append(
          btn(editingScores ? 'Done Fixing' : 'Fix Scores', editingScores ? 'gold' : '', () => {
            editingScores = !editingScores;
            render();
          })
        );
      }
      tools.append(btn('Final Jeopardy', 'primary', startFinalJeopardy));
      tools.append(btn('End Game', '', () => {
        if (confirm('End the game and show the final standings?')) finishGame();
      }));
    }

    if (state.screen !== 'setup') {
      const u = btn('Undo', '', doUndo);
      u.disabled = !undoStack.length;
      tools.append(u);
    }

    tools.append(
      btn(isMuted() ? 'Sound Off' : 'Sound On', 'ghost', () => {
        setMuted(!isMuted());
        renderTopbar();
      }),
      btn(document.fullscreenElement ? 'Exit Full' : 'Fullscreen', 'ghost', toggleFullscreen)
    );

    if (state.screen === 'board') {
      tools.append(btn('Menu', 'ghost', () => {
        stopTimer();
        setupMode = state.mode || 'class';
        state = { screen: 'setup' };
        render();
      }));
    }

    topbar.append(tools);
  }

  function renderSetup() {
    const card = el('section', 'paper-card paint-paper');
    card.append(
      el('p', 'eyebrow', 'Grade 8 Social Studies · Term Review'),
      el('h1', null, 'Choose how to play')
    );

    // Mode tabs: SMART Board vs Lab 1v1
    const tabs = el('div', 'mode-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Play mode');

    const classTab = el('button', 'mode-tab');
    classTab.type = 'button';
    classTab.setAttribute('aria-pressed', String(setupMode === 'class'));
    classTab.append(
      el('strong', null, 'SMART Board (Whole Class)'),
      el('span', null, '2–10 teams · Teacher runs the board · Open clues with optional A–D hints, steals, Daily Doubles & CSV export.')
    );
    classTab.onclick = () => { setupMode = 'class'; render(); };

    const duelTab = el('button', 'mode-tab');
    duelTab.type = 'button';
    duelTab.setAttribute('aria-pressed', String(setupMode === 'duel'));
    duelTab.append(
      el('strong', null, 'Lab 1v1 (Two Students)'),
      el('span', null, '2 players on one screen · Keyboard buzzers (A vs L) or tap · Auto-graded multiple choice, steals & instant rematch.')
    );
    duelTab.onclick = () => { setupMode = 'duel'; render(); };

    tabs.append(classTab, duelTab);
    card.append(tabs);

    // Saved game resume strip (per mode)
    const saved = loadSaved(setupMode);
    if (saved && saved.screen !== 'end') {
      const strip = el('div', 'resume-strip');
      const played = Object.keys(saved.used || {}).length;
      strip.append(
        el('p', null, `Saved ${setupMode === 'duel' ? 'Lab 1v1' : 'SMART Board'} game (${saved.started}): ${saved.teams.length} ${setupMode === 'duel' ? 'players' : 'teams'}, ${played} of ${totalSquares()} squares played.`),
        btn('Carry On Saved Game', 'primary', () => {
          state = saved;
          if (state.screen === 'setup') state.screen = 'board';
          undoStack = [];
          selectedTeam = defaultTeamForOpenClue();
          render();
        })
      );
      card.append(strip);
    }

    const isDuel = setupMode === 'duel';
    let teamCount = isDuel ? 2 : Math.min(MAX_TEAMS, Math.max(2, saved?.teams?.length || 4));
    let timerSec = saved?.seconds ?? (isDuel ? 20 : 25);
    let stealRule = saved?.stealRule || 'classroom';
    const existingNames = saved?.teams?.map((t) => t.name) || [];

    card.append(el('h2', null, isDuel ? 'Players & Rules' : 'Teams & Rules'));
    const controls = el('div', 'setup-row');

    let teamSel = null;
    if (!isDuel) {
      const fTeams = el('div', 'field-box');
      fTeams.append(el('label', null, 'Teams'));
      teamSel = el('select');
      for (let n = 2; n <= MAX_TEAMS; n++) {
        teamSel.append(new Option(`${n} teams`, n, false, n === teamCount));
      }
      fTeams.append(teamSel);
      controls.append(fTeams);
    }

    const fTimer = el('div', 'field-box');
    fTimer.append(el('label', null, 'Timer'));
    const timerSel = el('select');
    for (const s of TIMERS) {
      timerSel.append(new Option(s ? `${s} seconds` : 'No timer', s, false, s === timerSec));
    }
    fTimer.append(timerSel);

    const fRule = el('div', 'field-box');
    fRule.append(el('label', null, 'Wrong Answer'));
    const ruleSel = el('select');
    ruleSel.append(
      new Option('First miss free · Wrong steal loses', 'classroom', false, stealRule === 'classroom'),
      new Option('Classic · Every wrong loses points', 'classic', false, stealRule === 'classic')
    );
    fRule.append(ruleSel);

    controls.append(fTimer, fRule);
    card.append(controls);

    const nameGrid = el('div', 'name-grid' + (isDuel ? ' two-col' : ''));
    const drawNames = () => {
      const typed = [...nameGrid.querySelectorAll('input')].map((x) => x.value);
      nameGrid.replaceChildren();
      for (let i = 0; i < teamCount; i++) {
        const inp = el('input', 'name-input');
        inp.type = 'text';
        inp.maxLength = 18;
        inp.placeholder = isDuel
          ? (i === 0 ? 'Player 1 (Key: A)' : 'Player 2 (Key: L)')
          : `Group ${i + 1}`;
        inp.value = typed[i] ?? existingNames[i] ?? '';
        inp.setAttribute('aria-label', isDuel ? `Player ${i + 1} name` : `Group ${i + 1} name`);
        nameGrid.append(inp);
      }
    };
    if (teamSel) {
      teamSel.onchange = () => { teamCount = Number(teamSel.value); drawNames(); };
    }
    drawNames();
    card.append(nameGrid);

    const rules = el('p', 'rules-box');
    if (isDuel) {
      rules.append(
        el('strong', null, 'Lab 1v1 Controls: '),
        'Read the clue, then buzz in — Player 1 presses ',
        el('span', 'kbd', 'A'),
        ' and Player 2 presses ',
        el('span', 'kbd', 'L'),
        ' (or click your buzzer). Pick from 4 choices (keys ',
        el('span', 'kbd', '1'),
        '–',
        el('span', 'kbd', '4'),
        ' or click). A miss lets the other player steal. Two hidden Daily Doubles pay double the wager!'
      );
    } else {
      rules.append(
        el('strong', null, 'SMART Board Flow: '),
        'Tap a square to open the clue. The picking group is pre-selected at the bottom — tap ',
        el('strong', null, '✓ Correct'),
        ' or ',
        el('strong', null, '✗ Wrong'),
        '. On a steal, tap any group chip at the bottom to switch. Need help? Tap ',
        el('strong', null, 'Show Hints'),
        ' for 4 choices, or ',
        el('strong', null, 'Cancel Square'),
        ' if you tapped the wrong tile.'
      );
    }
    card.append(rules);

    const foot = el('div', 'setup-row');
    foot.append(
      btn(isDuel ? 'Start 1v1 Match' : 'Start Class Game', 'gold big', () => {
        const names = [...nameGrid.querySelectorAll('input')].map(
          (x, i) => x.value.trim() || (isDuel ? `Player ${i + 1}` : `Group ${i + 1}`)
        );
        startNewGame({
          mode: setupMode,
          names,
          seconds: Number(timerSel.value),
          stealRule: ruleSel.value,
        });
      })
    );
    card.append(foot);
    stage.append(card);
  }

  function renderBoard() {
    const grid = el('div', 'board-grid');
    for (const cat of CATEGORIES) {
      grid.append(el('div', 'cat-cell', cat.name));
    }
    VALUES.forEach((val, r) => {
      CATEGORIES.forEach((cat, c) => {
        const key = keyOf(c, r);
        const used = state.used[key];
        const tile = el('button', 'board-tile', used ? '' : String(val));
        tile.type = 'button';
        tile.disabled = !!used;
        tile.setAttribute('aria-label', used ? `${cat.name}, ${val}: played` : `${cat.name} for ${val}`);
        if (used) {
          tile.append(el('span', 'tile-winner', used.by != null ? state.teams[used.by].name : '—'));
        } else {
          tile.onclick = () => openClue(key);
        }
        grid.append(tile);
      });
    });
    stage.append(grid);
  }

  function renderClue() {
    const o = state.open;
    const { cat, clue, value } = clueAt(o.key);
    const isDuel = state.mode === 'duel';
    const card = el('section', 'clue-card');

    // Header
    const head = el('header', 'clue-head');
    head.append(el('span', 'clue-cat', cat.name));
    const valText = !o.dd
      ? fmtPts(value)
      : o.dd.bet == null
        ? 'Daily Double'
        : `Daily Double · ${state.teams[o.dd.team].name} bets ${fmtPts(o.dd.bet)}`;
    head.append(el('span', 'clue-val', valText));
    card.append(head);

    // Daily Double wager step
    if (o.dd && o.dd.bet == null) {
      ddDraft ||= { team: o.dd.team, bet: '' };
      const team = state.teams[ddDraft.team];
      const maxBet = Math.max(team.score, 500);

      const body = el('div', 'clue-body');
      body.append(el('p', 'dd-banner', 'Daily Double!'));

      if (!isDuel) {
        body.append(el('p', 'dd-note', 'Who is playing this Daily Double?'));
        const whoRow = el('div', 'dd-row');
        state.teams.forEach((t, i) => {
          whoRow.append(
            btn(`${t.name} (${fmtPts(t.score)})`, i === ddDraft.team ? 'gold' : '', () => {
              ddDraft.team = i;
              ddDraft.bet = '';
              selectedTeam = i;
              render();
            })
          );
        });
        body.append(whoRow);
      }

      const betNote = el('p', 'dd-note');
      betNote.append(
        el('b', null, team.name),
        ' bets between ',
        el('b', null, `0 and ${fmtPts(maxBet)}`),
        '. Right wins ',
        el('b', null, 'double'),
        ' the bet; wrong loses the bet. No steals.'
      );
      body.append(betNote);

      const betRow = el('div', 'dd-row');
      const presets = [...new Set([100, 200, 300, 500, maxBet])].filter((v) => v <= maxBet).sort((a, b) => a - b);
      for (const p of presets) {
        betRow.append(
          btn(p === maxBet ? `All In (${fmtPts(p)})` : fmtPts(p), 'gold big', () => placeDailyDoubleBet(p))
        );
      }

      const custom = el('div', 'dd-custom');
      const inp = el('input');
      inp.type = 'number';
      inp.min = 0;
      inp.max = maxBet;
      inp.step = 50;
      inp.value = ddDraft.bet !== '' ? ddDraft.bet : Math.min(200, maxBet);
      inp.setAttribute('aria-label', 'Custom wager');
      const minus = btn('−50', '', () => {
        inp.value = Math.max(0, (Number(inp.value) || 0) - 50);
        ddDraft.bet = inp.value;
      });
      const plus = btn('+50', '', () => {
        inp.value = Math.min(maxBet, (Number(inp.value) || 0) + 50);
        ddDraft.bet = inp.value;
      });
      const goBet = btn('Bet', 'good', () => placeDailyDoubleBet(inp.value));
      inp.oninput = () => { ddDraft.bet = inp.value; };
      inp.onkeydown = (e) => { if (e.key === 'Enter') placeDailyDoubleBet(inp.value); };
      custom.append(minus, inp, plus, goBet);
      betRow.append(custom);

      body.append(betRow);
      card.append(body);
      stage.append(card);
      return;
    }

    // Main Clue Body
    const body = el('div', 'clue-body');
    body.append(el('p', 'clue-text', clue.clue));

    // Lab 1v1: Buzzer phase OR Choice phase
    if (isDuel && !o.revealed) {
      if (o.buzzed == null && !o.dd) {
        const bzRow = el('div', 'buzzer-row');
        state.teams.forEach((t, i) => {
          const b = el('button', `buzzer-btn ${i === 0 ? 'p1' : 'p2'}`);
          b.type = 'button';
          b.disabled = o.tried.includes(i);
          b.onclick = () => duelBuzz(i);
          b.append(el('span', 'buzzer-name', t.name));
          const keyLine = el('span', 'buzzer-key');
          keyLine.append('Press ', el('kbd', null, i === 0 ? 'A' : 'L'), ' or tap to buzz');
          b.append(keyLine);
          bzRow.append(b);
        });
        body.append(bzRow);
      } else {
        body.append(buildChoiceGrid(clue, o, true));
      }
    } else if (!isDuel && !o.revealed && o.hintsShown) {
      // SMART Board optional A-D hints (non-clickable)
      body.append(buildChoiceGrid(clue, o, false));
    }

    // Revealed Answer Card
    if (o.revealed) {
      const ans = el('div', 'answer-paper');
      const meta = el('div', 'answer-meta');
      meta.append(
        el('span', 'answer-label', 'Answer'),
        el('span', 'answer-source', `Source: ${clue.source}`)
      );
      ans.append(meta, el('p', 'answer-text', clue.answer));
      body.append(ans);

      if (o.last) {
        const tName = state.teams[o.last.team].name;
        const msg = o.last.right
          ? `✓ ${tName} earns +${fmtPts(o.last.points)}`
          : o.last.points
            ? `✗ ${tName} loses ${fmtPts(Math.abs(o.last.points))}`
            : `✗ ${tName} missed (no points lost)`;
        body.append(el('p', 'result-note ' + (o.last.right ? 'win' : 'miss'), msg));
      }
    }

    card.append(body);

    // Timer bar (SMART Board always when timer > 0; Duel when buzzed or DD)
    const showTimer = state.seconds && !o.revealed && (!isDuel || o.buzzed != null || o.dd);
    if (showTimer) {
      const tRow = el('div', 'timer-row');
      const track = el('div', 'timer-track');
      track.append(el('div', 'timer-fill'), el('div', 'timer-num', `${state.seconds}s`));
      const pauseBtn = btn(timer?.paused ? 'Resume' : 'Pause', 'ghost', togglePauseTimer);
      pauseBtn.setAttribute('data-pause-btn', '1');
      tRow.append(track, pauseBtn);
      if (!isDuel) tRow.append(btn('+10s', 'ghost', () => addTime(10)));
      card.append(tRow);
      requestAnimationFrame(updateTimerDom);
    }

    // Clue Footer Controls
    const foot = el('footer', 'clue-foot');
    const actions = el('div', 'clue-actions');

    if (o.revealed) {
      foot.append(el('div', 'clue-status', allUsed() ? 'Last square played!' : 'Ready for the next square.'));
      const back = btn(allUsed() ? 'Final Standings →' : '← Back to Board', 'gold big', returnToBoard);
      actions.append(back);
      setTimeout(() => back.focus(), 0);
    } else if (isDuel) {
      const status = el('div', 'clue-status');
      if (o.dd) {
        status.append(el('b', null, state.teams[o.dd.team].name), ' — pick your answer (keys 1–4 or click).');
      } else if (o.buzzed == null) {
        status.append('Buzz in to answer: ', el('b', null, `${state.teams[0].name} [A]`), ' vs ', el('b', null, `${state.teams[1].name} [L]`));
        actions.append(btn('Nobody Knows', 'ghost', revealAnswer));
      } else if (o.tried.length > 0) {
        status.append(el('b', null, state.teams[o.buzzed].name), ' can steal! ', el('span', 'steal-badge', `Wrong steal loses ${fmtPts(value)}`));
        actions.append(btn('Pass (No Steal)', 'ghost', duelPassSteal));
      } else {
        status.append(el('b', null, state.teams[o.buzzed].name), ' buzzed in — pick a choice (keys 1–4 or click).');
      }
      foot.append(status);
    } else {
      // SMART Board judging controls
      const activeIdx = o.dd ? o.dd.team : selectedTeam;
      const activeName = activeIdx != null ? state.teams[activeIdx].name : 'No group';
      const isSteal = !o.dd && o.tried.length > 0;
      const gain = o.dd ? 2 * o.dd.bet : value;
      const lose = o.dd ? o.dd.bet : (state.stealRule === 'classic' || isSteal ? value : 0);

      const status = el('div', 'clue-status');
      if (o.dd) {
        status.append('Judging: ', el('b', null, activeName));
      } else if (isSteal) {
        status.append('Answering: ', el('b', null, activeName), el('span', 'steal-badge', 'Steal open · tap team below'));
      } else {
        status.append('Answering: ', el('b', null, activeName), ' (tap any group below to switch)');
      }
      foot.append(status);

      const yes = btn(`✓ Correct (+${fmtPts(gain)})`, 'good big', () => judgeSelected(true));
      const no = btn(lose ? `✗ Wrong (−${fmtPts(lose)})` : '✗ Wrong (Free)', 'bad big', () => judgeSelected(false));
      if (activeIdx == null) {
        yes.disabled = true;
        no.disabled = true;
      }
      actions.append(yes, no);

      if (!o.dd) {
        actions.append(
          btn(o.hintsShown ? 'Hide Hints' : 'Show Hints', 'ghost', () => {
            o.hintsShown = !o.hintsShown;
            render();
          }),
          btn('Show Answer', 'ghost', revealAnswer)
        );
        if (o.tried.length === 0) {
          actions.append(btn('Cancel Square', 'ghost', cancelClue));
        }
      }
    }

    foot.append(actions);
    card.append(foot);
    stage.append(card);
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
    const card = el('section', 'clue-card');
    const head = el('header', 'clue-head');
    head.append(
      el('span', 'clue-cat', `Final Jeopardy · ${FINAL_JEOPARDY.category}`),
      el('span', 'clue-val', fj.phase === 'wager' ? 'Wagers' : 'Final Clue')
    );
    card.append(head);

    const body = el('div', 'clue-body');

    if (fj.phase === 'wager') {
      body.append(el('p', 'dd-banner', FINAL_JEOPARDY.category));
      body.append(el('p', 'dd-note', 'Each side writes down a wager (up to their score, or up to 500 if below 500). Set the wagers below, then reveal the Final Clue.'));

      const grid = el('div', 'fj-grid');
      state.teams.forEach((t, i) => {
        const maxW = Math.max(t.score, 500);
        const box = el('div', 'fj-card');
        const ch = el('div', 'fj-head');
        ch.append(el('span', null, t.name), el('span', null, `Max ${fmtPts(maxW)}`));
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
          btn('0', '', () => { fj.wagers[i] = 0; inp.value = 0; }),
          btn('Half', '', () => { const h = Math.round(maxW / 2 / 50) * 50; fj.wagers[i] = h; inp.value = h; }),
          btn('All In', 'gold', () => { fj.wagers[i] = maxW; inp.value = maxW; })
        );
        box.append(ch, inp, qRow);
        grid.append(box);
      });
      body.append(grid);
    } else {
      body.append(el('p', 'clue-text', FINAL_JEOPARDY.clue));
      if (fj.phase === 'answer') {
        const ans = el('div', 'answer-paper');
        const meta = el('div', 'answer-meta');
        meta.append(
          el('span', 'answer-label', 'Answer'),
          el('span', 'answer-source', `Source: ${FINAL_JEOPARDY.source}`)
        );
        ans.append(meta, el('p', 'answer-text', FINAL_JEOPARDY.answer));
        body.append(ans);

        const grid = el('div', 'fj-grid');
        state.teams.forEach((t, i) => {
          const w = fj.wagers[i] || 0;
          const judged = fj.judged[i];
          const box = el('div', 'fj-card');
          const ch = el('div', 'fj-head');
          ch.append(el('span', null, t.name), el('span', null, `Bet ${fmtPts(w)}`));
          const jRow = el('div', 'fj-row');
          jRow.append(
            btn('✓ Right', judged === true ? 'good' : '', () => judgeFinalTeam(i, true)),
            btn('✗ Wrong', judged === false ? 'bad' : '', () => judgeFinalTeam(i, false))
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
        btn('← Back to Board', 'ghost', () => { state.screen = 'board'; saveState(); render(); }),
        btn('Reveal Final Clue →', 'gold big', () => {
          pushUndo();
          fj.phase = 'clue';
          saveState();
          sfx.select();
          render();
          if (state.seconds) startTimer(Math.max(state.seconds, 45));
        })
      );
    } else if (fj.phase === 'clue') {
      if (state.seconds) {
        const tRow = el('div', 'timer-row');
        tRow.style.flex = '1';
        const track = el('div', 'timer-track');
        track.append(el('div', 'timer-fill'), el('div', 'timer-num', `${Math.max(state.seconds, 45)}s`));
        const pauseBtn = btn(timer?.paused ? 'Resume' : 'Pause', 'ghost', togglePauseTimer);
        pauseBtn.setAttribute('data-pause-btn', '1');
        tRow.append(track, pauseBtn);
        foot.append(tRow);
        requestAnimationFrame(updateTimerDom);
      } else {
        foot.append(el('div', 'clue-status', 'Give everyone time to write their final answer.'));
      }
      foot.append(btn('Show Answer & Score →', 'gold big', () => {
        stopTimer();
        pushUndo();
        fj.phase = 'answer';
        saveState();
        render();
      }));
    } else {
      foot.append(
        el('div', 'clue-status', 'Mark each team Right or Wrong, then finish.'),
        btn('Final Standings →', 'gold big', finishGame)
      );
    }

    card.append(foot);
    stage.append(card);
  }

  function renderEnd() {
    const card = el('section', 'paper-card paint-paper');
    card.append(
      el('p', 'eyebrow', state.mode === 'duel' ? 'Lab 1v1 · Match Complete' : 'Class Jeopardy · Term Review'),
      el('h1', null, 'Final Scores')
    );

    const ranked = state.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
    const topScore = ranked[0]?.score ?? 0;

    const ol = el('ol', 'standings');
    ranked.forEach((t) => {
      const li = el('li', t.score === topScore ? 'top' : '');
      li.append(el('span', null, t.name), el('b', null, fmtPts(t.score)));
      ol.append(li);
    });
    card.append(ol);

    const row = el('div', 'setup-row');
    if (state.mode === 'duel') {
      row.append(
        btn('Play Rematch', 'gold big', () => {
          startNewGame({
            mode: 'duel',
            names: state.teams.map((t) => t.name),
            seconds: state.seconds,
            stealRule: state.stealRule,
          });
        })
      );
    }
    row.append(btn('Download Scores (.csv)', state.mode === 'class' ? 'primary big' : '', exportCsv));
    if (!allUsed()) {
      row.append(btn('Back to Board', '', () => { state.screen = 'board'; saveState(); render(); }));
    }
    row.append(
      btn('New Game', '', () => {
        setupMode = state.mode || 'class';
        state = { screen: 'setup' };
        undoStack = [];
        render();
      })
    );
    card.append(row);
    stage.append(card);
  }

  function renderScorebar() {
    scorebar.replaceChildren();
    if (!state || state.screen === 'setup') {
      scorebar.hidden = true;
      return;
    }
    scorebar.hidden = false;

    const onBoard = state.screen === 'board';
    const onClue = state.screen === 'clue' && state.open && !state.open.revealed && !(state.open.dd && state.open.dd.bet == null);
    const isDuel = state.mode === 'duel';
    const isDD = state.open?.dd != null;

    state.teams.forEach((t, i) => {
      const tried = !!(state.open && state.open.tried.includes(i));
      const chip = el('div', 'team-chip');

      if (onBoard && i === state.control) chip.classList.add('control');
      if (onClue && !tried) {
        const isAnswering = isDD
          ? state.open.dd.team === i
          : isDuel
            ? state.open.buzzed === i
            : selectedTeam === i;
        if (isAnswering) chip.classList.add('answering');
      }
      if (tried) chip.classList.add('tried');

      const main = el('button', 'team-chip-btn');
      main.type = 'button';

      const canPickOnBoard = onBoard && !editingScores && !isDuel;
      const canSelectOnClue = onClue && !isDuel && !isDD && !tried;

      if (canPickOnBoard) {
        main.title = `${t.name} picks next`;
        main.onclick = () => { pushUndo(); state.control = i; saveState(); render(); };
      } else if (canSelectOnClue) {
        main.title = `Select ${t.name} to judge`;
        main.onclick = () => { selectedTeam = i; render(); };
      } else {
        main.disabled = true;
      }

      main.append(el('span', 'team-name', t.name));
      main.append(el('span', 'team-score' + (t.score < 0 ? ' neg' : ''), fmtPts(t.score)));

      if (tried) {
        main.append(el('span', 'team-tag', '✗ Tried'));
      } else if (onClue && (isDD ? state.open.dd.team === i : isDuel ? state.open.buzzed === i : selectedTeam === i)) {
        main.append(el('span', 'team-tag', '▲ Answering'));
      } else if (onBoard && i === state.control) {
        main.append(el('span', 'team-tag', '★ Picking'));
      } else if (isDuel && onClue && !isDD && state.open.buzzed == null) {
        main.append(el('span', 'team-tag', i === 0 ? 'Key: A' : 'Key: L'));
      }

      chip.append(main);

      if (onBoard && editingScores && !isDuel) {
        const adj = el('div', 'team-adjust');
        const minus = el('button', '', '−100');
        minus.type = 'button';
        minus.onclick = () => adjustScore(i, -100);
        const plus = el('button', '', '+100');
        plus.type = 'button';
        plus.onclick = () => adjustScore(i, 100);
        adj.append(minus, plus);
        chip.append(adj);
      }

      scorebar.append(chip);
    });
  }

  // ------------------------------------------------------------------ keyboard

  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;

    const k = e.key.toLowerCase();

    // Lab 1v1 buzzer keys: A (Player 1) & L (Player 2)
    if (state.screen === 'clue' && state.mode === 'duel' && state.open && !state.open.revealed && !state.open.dd) {
      if (state.open.buzzed == null) {
        if (k === 'a') { e.preventDefault(); duelBuzz(0); return; }
        if (k === 'l') { e.preventDefault(); duelBuzz(1); return; }
      } else if (['1', '2', '3', '4'].includes(k)) {
        const displayIdx = Number(k) - 1;
        const origIdx = state.open.order[displayIdx];
        if (origIdx != null && !state.open.eliminated.includes(origIdx)) {
          e.preventDefault();
          duelPickChoice(origIdx);
          return;
        }
      }
    }

    // Lab 1v1 Daily Double choices via keys 1–4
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
