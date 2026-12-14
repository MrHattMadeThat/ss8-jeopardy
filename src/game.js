import { VALUES, CATEGORIES, FINAL_JEOPARDY } from './content.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { toCsv, downloadCsv, localDateStamp } from './scores.js';

const SAVE_PREFIX = 'ss8-jeopardy-v2-';
const MAX_TEAMS = 10;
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
  let setup = {
    mode: 'class', // 'class' | 'duel'
    teamCount: 4,
    seconds: 25,
    stealRule: 'classroom',
    names: [],
  };

  let state = { screen: 'setup' };
  let undoStack = [];
  let editingScores = false;
  let menuOpen = false;
  let timer = null;
  let ddDraft = null;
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

  function syncSetupFromSave(mode) {
    const saved = loadSaved(mode);
    setup.mode = mode;
    if (saved) {
      setup.teamCount = mode === 'duel' ? 2 : Math.min(MAX_TEAMS, Math.max(2, saved.teams.length));
      setup.seconds = TIMER_OPTIONS.includes(saved.seconds) ? saved.seconds : 20;
      setup.stealRule = saved.stealRule || 'classroom';
      setup.names = saved.teams.map((t) => t.name);
    } else {
      setup.teamCount = mode === 'duel' ? 2 : Math.max(2, setup.teamCount || 4);
      setup.seconds = 20;
      setup.names = [];
    }
  }
  syncSetupFromSave('class');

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
    menuOpen = false;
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
  const allUsed = () => Object.keys(state.used || {}).length >= totalSquares();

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
    fill.style.transform = `scaleX(${frac})`;
    const secsLeft = Math.ceil(timer.remainingMs / 1000);
    readout.textContent = timer.remainingMs > 0
      ? (timer.paused ? `${secsLeft}s · Paused` : `${secsLeft}s`)
      : 'Time';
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
    menuOpen = false;
    stopTimer();
    pushUndo();
    state.screen = 'final';
    state.open = null;
    state.fj = {
      phase: 'wager',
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
    if (state.screen === 'setup') {
      topbar.hidden = true;
      return;
    }
    topbar.hidden = false;

    const brand = el('div', 'brand');
    brand.append(
      el('span', 'brand-title', 'Jeopardy'),
      el('span', 'brand-mode', state.mode === 'duel' ? 'Lab 1v1' : 'Classroom')
    );
    topbar.append(brand);

    if (state.screen === 'board') {
      const turn = el('div', 'turn-badge');
      turn.append(el('span', 'turn-dot'), el('strong', null, state.teams[state.control].name), ' picks');
      topbar.append(turn);
    }

    const tools = el('div', 'toolbar');

    if (editingScores && state.screen === 'board') {
      tools.append(btn('Done Editing', 'gold', () => { editingScores = false; render(); }));
    }

    const u = btn('Undo', 'quiet', doUndo);
    u.disabled = !undoStack.length;
    tools.append(u);

    tools.append(
      btn(isMuted() ? 'Muted' : 'Sound', 'quiet', () => {
        setMuted(!isMuted());
        renderTopbar();
      }),
      btn(document.fullscreenElement ? 'Exit Full' : 'Fullscreen', 'quiet', toggleFullscreen)
    );

    // Consolidated Game Menu popover
    if (state.screen === 'board') {
      const wrap = el('div', 'menu-wrap');
      const mBtn = btn('Menu ▾', '', (e) => {
        e.stopPropagation();
        menuOpen = !menuOpen;
        pop.hidden = !menuOpen;
      });
      const pop = el('div', 'menu-pop');
      pop.hidden = !menuOpen;

      if (state.mode === 'class') {
        pop.append(btn(editingScores ? 'Done Editing Scores' : 'Edit Scores (±100)', '', () => {
          editingScores = !editingScores;
          menuOpen = false;
          render();
        }));
      }
      pop.append(
        btn('Final Jeopardy', '', startFinalJeopardy),
        btn('Export Scores (.csv)', '', () => { menuOpen = false; exportCsv(); renderTopbar(); }),
        el('div', 'menu-sep'),
        btn('End Game', '', () => {
          menuOpen = false;
          if (confirm('End the game and show final standings?')) finishGame();
          else renderTopbar();
        }),
        btn('Title Screen', '', () => {
          stopTimer();
          menuOpen = false;
          syncSetupFromSave(state.mode || 'class');
          state = { screen: 'setup' };
          render();
        })
      );

      wrap.append(mBtn, pop);
      tools.append(wrap);
    }

    topbar.append(tools);
  }

  function renderSetup() {
    const wrap = el('div', 'title-stage');

    // Hero title
    const hero = el('header', 'hero');
    hero.append(
      el('p', 'hero-kicker', 'Grade 8 Social Studies'),
      el('h1', 'hero-title', 'Jeopardy')
    );
    const rule = el('div', 'hero-rule');
    rule.append(el('span', 'hero-diamond'));
    hero.append(rule);
    wrap.append(hero);

    // Unified dark-slate setup cabinet
    const panel = el('section', 'setup-panel');

    // Mode tabs
    const modeBar = el('div', 'mode-bar');
    modeBar.setAttribute('role', 'group');

    const classOpt = el('button', 'mode-opt');
    classOpt.type = 'button';
    classOpt.setAttribute('aria-pressed', String(setup.mode === 'class'));
    classOpt.append(el('strong', null, 'Classroom'), el('span', null, 'SMART Board · 2–10 Teams'));
    classOpt.onclick = () => { syncSetupFromSave('class'); render(); };

    const duelOpt = el('button', 'mode-opt');
    duelOpt.type = 'button';
    duelOpt.setAttribute('aria-pressed', String(setup.mode === 'duel'));
    duelOpt.append(el('strong', null, 'Lab 1v1'), el('span', null, 'Two Players · Buzz-In'));
    duelOpt.onclick = () => { syncSetupFromSave('duel'); render(); };

    modeBar.append(classOpt, duelOpt);
    panel.append(modeBar);

    const body = el('div', 'setup-body');
    const isDuel = setup.mode === 'duel';

    // Resume saved game if present
    const saved = loadSaved(setup.mode);
    if (saved && saved.screen !== 'end') {
      const played = Object.keys(saved.used || {}).length;
      const banner = el('div', 'resume-banner');
      const p = el('p');
      p.append(
        `Saved ${isDuel ? '1v1 Match' : 'Class Game'} `,
        el('span', null, `· ${played} of ${totalSquares()} played`)
      );
      banner.append(
        p,
        btn('Resume', 'gold', () => {
          state = saved;
          if (state.screen === 'setup') state.screen = 'board';
          undoStack = [];
          selectedTeam = defaultTeamForOpenClue();
          render();
        })
      );
      body.append(banner);
    }

    // Roster header + team count stepper
    const rHead = el('div', 'section-head');
    rHead.append(el('span', 'section-label', isDuel ? 'Players' : 'Teams'));

    if (!isDuel) {
      const step = el('div', 'stepper');
      const dec = el('button', null, '−');
      dec.type = 'button';
      dec.disabled = setup.teamCount <= 2;
      dec.onclick = () => {
        captureTypedNames();
        setup.teamCount = Math.max(2, setup.teamCount - 1);
        render();
      };
      const inc = el('button', null, '+');
      inc.type = 'button';
      inc.disabled = setup.teamCount >= MAX_TEAMS;
      inc.onclick = () => {
        captureTypedNames();
        setup.teamCount = Math.min(MAX_TEAMS, setup.teamCount + 1);
        render();
      };
      step.append(dec, el('span', null, `${setup.teamCount} Teams`), inc);
      rHead.append(step);
    }
    body.append(rHead);

    // Roster plaques
    const rGrid = el('div', 'roster-grid' + (isDuel ? ' two' : ''));
    const count = isDuel ? 2 : setup.teamCount;
    for (let i = 0; i < count; i++) {
      const slot = el('div', 'roster-slot' + (isDuel ? (i === 0 ? ' p1' : ' p2') : ''));
      slot.append(el('span', 'roster-num', isDuel ? (i === 0 ? 'A' : 'L') : String(i + 1)));
      const inp = el('input');
      inp.type = 'text';
      inp.maxLength = 18;
      inp.placeholder = isDuel ? `Player ${i + 1}` : `Team ${i + 1}`;
      inp.value = setup.names[i] || '';
      inp.setAttribute('aria-label', isDuel ? `Player ${i + 1}` : `Team ${i + 1}`);
      inp.oninput = () => { setup.names[i] = inp.value; };
      slot.append(inp);
      rGrid.append(slot);
    }
    body.append(rGrid);

    // Segmented options row (no browser <select> dropdowns)
    const opts = el('div', 'options-row');

    const tGroup = el('div', 'opt-group');
    tGroup.append(el('span', 'section-label', 'Timer'));
    const tSeg = el('div', 'seg');
    for (const s of TIMER_OPTIONS) {
      const b = el('button', null, s ? `${s}s` : 'Off');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(setup.seconds === s));
      b.onclick = () => { setup.seconds = s; render(); };
      tSeg.append(b);
    }
    tGroup.append(tSeg);

    const rGroup = el('div', 'opt-group');
    rGroup.append(el('span', 'section-label', 'Misses'));
    const rSeg = el('div', 'seg');
    for (const [id, label] of [['classroom', 'Free 1st Miss'], ['classic', 'Classic (−Pts)']]) {
      const b = el('button', null, label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(setup.stealRule === id));
      b.onclick = () => { setup.stealRule = id; render(); };
      rSeg.append(b);
    }
    rGroup.append(rSeg);

    opts.append(tGroup, rGroup);
    body.append(opts);

    // Footer: compact key hint + Start button
    const foot = el('div', 'setup-footer');
    const hint = el('div', 'key-hint');
    if (isDuel) {
      hint.append(
        'Buzz: ',
        el('span', 'key-cap', 'A'),
        ' vs ',
        el('span', 'key-cap', 'L'),
        ' · Choices: ',
        el('span', 'key-cap', '1–4')
      );
    } else {
      hint.append('2 Daily Doubles · Right wins 2× wager');
    }

    const startBtn = btn(isDuel ? 'Start 1v1' : 'Play', 'gold lg', () => {
      captureTypedNames();
      const names = Array.from({ length: count }, (_, i) =>
        (setup.names[i] || '').trim() || (isDuel ? `Player ${i + 1}` : `Team ${i + 1}`)
      );
      startNewGame({
        mode: setup.mode,
        names,
        seconds: setup.seconds,
        stealRule: setup.stealRule,
      });
    });

    foot.append(hint, startBtn);
    body.append(foot);

    panel.append(body);
    wrap.append(panel);
    stage.append(wrap);
  }

  function captureTypedNames() {
    const inputs = stage.querySelectorAll('.roster-slot input');
    inputs.forEach((inp, i) => { setup.names[i] = inp.value; });
  }

  function renderBoard() {
    const frame = el('div', 'board-frame');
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
        tile.setAttribute('aria-label', used ? `${cat.name} ${val} played` : `${cat.name} for ${val}`);
        if (used) {
          if (used.by != null) tile.append(el('span', 'tile-winner', state.teams[used.by].name));
        } else {
          tile.onclick = () => openClue(key);
        }
        grid.append(tile);
      });
    });
    frame.append(grid);
    stage.append(frame);
  }

  function renderClue() {
    const o = state.open;
    const { cat, clue, value } = clueAt(o.key);
    const isDuel = state.mode === 'duel';
    const card = el('section', 'clue-card');

    const head = el('header', 'clue-head');
    head.append(el('span', 'clue-cat', cat.name));
    const valText = !o.dd
      ? fmtPts(value)
      : o.dd.bet == null
        ? 'Daily Double'
        : `Daily Double · ${fmtPts(o.dd.bet)}`;
    head.append(el('span', 'clue-val', valText));
    card.append(head);

    // Daily Double Wager
    if (o.dd && o.dd.bet == null) {
      ddDraft ||= { team: o.dd.team, bet: '' };
      const team = state.teams[ddDraft.team];
      const maxBet = Math.max(team.score, 500);

      const body = el('div', 'clue-body');
      body.append(el('p', 'dd-banner', 'Daily Double'));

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
      note.append(el('b', null, team.name), ` · Wager 0–${fmtPts(maxBet)} · Right wins 2×`);
      body.append(note);

      const betRow = el('div', 'dd-row');
      const presets = [...new Set([100, 200, 300, 500, maxBet])].filter((v) => v <= maxBet).sort((a, b) => a - b);
      for (const p of presets) {
        betRow.append(btn(p === maxBet ? `All In (${fmtPts(p)})` : fmtPts(p), 'gold lg', () => placeDailyDoubleBet(p)));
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
      const lock = btn('Lock', 'gold', () => placeDailyDoubleBet(inp.value));
      inp.oninput = () => { ddDraft.bet = inp.value; };
      inp.onkeydown = (e) => { if (e.key === 'Enter') placeDailyDoubleBet(inp.value); };
      custom.append(minus, inp, plus, lock);
      betRow.append(custom);

      body.append(betRow);
      card.append(body);
      stage.append(card);
      return;
    }

    // Active Clue Body
    const body = el('div', 'clue-body');
    body.append(el('p', 'clue-text', clue.clue));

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
          kLine.append(el('kbd', null, i === 0 ? 'A' : 'L'), ' Buzz In');
          b.append(kLine);
          bzRow.append(b);
        });
        body.append(bzRow);
      } else {
        body.append(buildChoiceGrid(clue, o, true));
      }
    } else if (!isDuel && !o.revealed && o.hintsShown) {
      body.append(buildChoiceGrid(clue, o, false));
    }

    if (o.revealed) {
      const ans = el('div', 'answer-paper');
      const meta = el('div', 'answer-meta');
      meta.append(el('span', 'answer-label', 'Answer'), el('span', 'answer-source', clue.source));
      ans.append(meta, el('p', 'answer-text', clue.answer));
      body.append(ans);

      if (o.last) {
        const tName = state.teams[o.last.team].name;
        const msg = o.last.right
          ? `${tName}  +${fmtPts(o.last.points)}`
          : o.last.points
            ? `${tName}  −${fmtPts(Math.abs(o.last.points))}`
            : `${tName}  ·  No points lost`;
        body.append(el('p', 'result-note ' + (o.last.right ? 'win' : 'miss'), msg));
      }
    }

    card.append(body);

    // Sleek timer bar
    const showTimer = state.seconds && !o.revealed && (!isDuel || o.buzzed != null || o.dd);
    if (showTimer) {
      const tRow = el('div', 'timer-row');
      const track = el('div', 'timer-track');
      track.append(el('div', 'timer-fill'));
      const readout = el('span', 'timer-readout', `${state.seconds}s`);
      const pauseBtn = btn(timer?.paused ? 'Resume' : 'Pause', 'quiet', togglePauseTimer);
      pauseBtn.setAttribute('data-pause-btn', '1');
      tRow.append(track, readout, pauseBtn);
      if (!isDuel) tRow.append(btn('+10s', 'quiet', () => addTime(10)));
      card.append(tRow);
      requestAnimationFrame(updateTimerDom);
    }

    // Minimal clue footer
    const foot = el('footer', 'clue-foot');
    const actions = el('div', 'clue-actions');

    if (o.revealed) {
      foot.append(el('div', 'clue-status', ''));
      const back = btn(allUsed() ? 'Final Standings →' : 'Back to Board', 'gold lg', returnToBoard);
      actions.append(back);
      setTimeout(() => back.focus(), 0);
    } else if (isDuel) {
      const status = el('div', 'clue-status');
      if (o.dd) {
        status.append(el('b', null, state.teams[o.dd.team].name));
      } else if (o.buzzed == null) {
        status.append('Buzz to answer');
        actions.append(btn('Reveal Answer', 'quiet', revealAnswer));
      } else if (o.tried.length > 0) {
        status.append(el('b', null, state.teams[o.buzzed].name), el('span', 'steal-tag', `Steal · −${fmtPts(value)} on miss`));
        actions.append(btn('Pass', 'quiet', revealAnswer));
      } else {
        status.append(el('b', null, state.teams[o.buzzed].name));
      }
      foot.append(status);
    } else {
      const activeIdx = o.dd ? o.dd.team : selectedTeam;
      const activeName = activeIdx != null ? state.teams[activeIdx].name : '—';
      const isSteal = !o.dd && o.tried.length > 0;
      const gain = o.dd ? 2 * o.dd.bet : value;
      const lose = o.dd ? o.dd.bet : (state.stealRule === 'classic' || isSteal ? value : 0);

      const status = el('div', 'clue-status');
      status.append(el('b', null, activeName));
      if (isSteal) status.append(el('span', 'steal-tag', 'Steal'));
      foot.append(status);

      const yes = btn(`✓ Correct (+${fmtPts(gain)})`, 'good lg', () => judgeSelected(true));
      const no = btn(lose ? `✗ Wrong (−${fmtPts(lose)})` : '✗ Wrong (Free)', 'bad lg', () => judgeSelected(false));
      if (activeIdx == null) {
        yes.disabled = true;
        no.disabled = true;
      }
      actions.append(yes, no);

      if (!o.dd) {
        actions.append(
          btn(o.hintsShown ? 'Hide Hints' : 'Hints', 'quiet', () => { o.hintsShown = !o.hintsShown; render(); }),
          btn('Reveal', 'quiet', revealAnswer)
        );
        if (o.tried.length === 0) {
          actions.append(btn('Cancel', 'quiet', cancelClue));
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
          btn('0', 'quiet', () => { fj.wagers[i] = 0; inp.value = 0; }),
          btn('Half', 'quiet', () => { const h = Math.round(maxW / 2 / 50) * 50; fj.wagers[i] = h; inp.value = h; }),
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
        meta.append(el('span', 'answer-label', 'Answer'), el('span', 'answer-source', FINAL_JEOPARDY.source));
        ans.append(meta, el('p', 'answer-text', FINAL_JEOPARDY.answer));
        body.append(ans);

        const grid = el('div', 'fj-grid');
        state.teams.forEach((t, i) => {
          const w = fj.wagers[i] || 0;
          const judged = fj.judged[i];
          const box = el('div', 'fj-card');
          const ch = el('div', 'fj-head');
          ch.append(el('span', null, t.name), el('span', null, fmtPts(w)));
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
        btn('Reveal Clue →', 'gold lg', () => {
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
        track.append(el('div', 'timer-fill'));
        const readout = el('span', 'timer-readout', `${Math.max(state.seconds, 45)}s`);
        const pauseBtn = btn(timer?.paused ? 'Resume' : 'Pause', 'quiet', togglePauseTimer);
        pauseBtn.setAttribute('data-pause-btn', '1');
        tRow.append(track, readout, pauseBtn);
        foot.append(tRow);
        requestAnimationFrame(updateTimerDom);
      } else {
        foot.append(el('div', 'clue-status', ''));
      }
      foot.append(btn('Show Answer →', 'gold lg', () => {
        stopTimer();
        pushUndo();
        fj.phase = 'answer';
        saveState();
        render();
      }));
    } else {
      foot.append(
        el('div', 'clue-status', ''),
        btn('Final Standings →', 'gold lg', finishGame)
      );
    }

    card.append(foot);
    stage.append(card);
  }

  function renderEnd() {
    const panel = el('section', 'end-panel');
    const head = el('header', 'end-head');
    head.append(
      el('p', 'hero-kicker', state.mode === 'duel' ? 'Lab 1v1' : 'Classroom'),
      el('h1', null, 'Final Scores')
    );
    panel.append(head);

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
          });
        })
      );
    }
    row.append(btn('Export CSV', state.mode === 'class' ? 'gold lg' : '', exportCsv));
    if (!allUsed()) {
      row.append(btn('Back to Board', 'quiet', () => { state.screen = 'board'; saveState(); render(); }));
    }
    row.append(
      btn('Title Screen', 'quiet', () => {
        syncSetupFromSave(state.mode || 'class');
        state = { screen: 'setup' };
        undoStack = [];
        render();
      })
    );
    panel.append(row);
    stage.append(panel);
  }

  function renderScorebar() {
    scorebar.replaceChildren();
    if (!state || state.screen === 'setup' || state.screen === 'end') {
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
        main.onclick = () => { pushUndo(); state.control = i; saveState(); render(); };
      } else if (canSelectOnClue) {
        main.onclick = () => { selectedTeam = i; render(); };
      } else {
        main.disabled = true;
      }

      main.append(el('span', 'team-name', t.name));
      main.append(el('span', 'team-score' + (t.score < 0 ? ' neg' : ''), fmtPts(t.score)));

      if (tried) {
        main.append(el('span', 'team-tag', 'Tried'));
      } else if (onClue && (isDD ? state.open.dd.team === i : isDuel ? state.open.buzzed === i : selectedTeam === i)) {
        main.append(el('span', 'team-tag', 'Answering'));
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
