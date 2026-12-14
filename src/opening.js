// The opening: a paper toy theatre, drawn on one canvas behind the title screen.
//
//   sailing  The ship potters about in front of Champlain's map until somebody clicks.
//   attack   The Kraken takes it. Times are in CUES, in seconds after the click.
//   title    The arms come back up holding the ship's sail, with the name of the game on it. Runs for ever.
//
// Everything is measured in units where the stage is always 900 high and W wide.

import mapUrl from './img/map.webp';
import shipUrl from './img/cut-ship.webp';
import boatUrl from './img/cut-boat.webp';
import whaleUrl from './img/cut-whale.webp';
import serpentUrl from './img/cut-serpent.webp';
import headUrl from './img/kraken-head.svg';
import browUrl from './img/kraken-brow.svg';

const H = 900;
const INK = '#261b12';
const PAPER = '#f4ebd6';
const EDGE = '#fbf4e4'; // the cut edge of a piece of paper
const SKIN = '#a9c6c9';
const SKIN_DARK = '#6d9aa3';

const CUES = { arms: 1.1, grab: 2.9, lift: 3.5, plunge: 4.5, splash: 4.95, sunk: 5.5, rise: 6.5, title: 8.2 };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // overshoots, then settles
const during = (t, from, to, ease = inOut) => ease(clamp((t - from) / (to - from)));
const between = (a, b) => a + Math.random() * (b - a);

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});
function sheetOf(w, h, scale, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.lineCap = g.lineJoin = 'round';
  draw(g);
  return { canvas, w, h };
}

// ------------------------------------------------------------------ Pieces of paper

// A strip of sea. It repeats every `period`, so it can slide along for ever.
function waveSheet(W, scale, { period, dip, wash, line, deep }) {
  const w = (Math.ceil(W / period) + 2) * period;
  const crest = (x) => 12 + dip * Math.sin(Math.PI * ((x / period) % 1)) ** 0.8;
  const trace = (g, dy) => {
    g.beginPath();
    g.moveTo(0, crest(0) + dy);
    for (let x = 4; x <= w; x += 4) g.lineTo(x, crest(x) + dy);
  };
  const sheet = sheetOf(w, deep, scale, (g) => {
    const solid = (dy, color) => { trace(g, dy); g.lineTo(w, deep); g.lineTo(0, deep); g.fillStyle = color; g.fill(); };
    solid(-5, 'rgba(38, 27, 18, 0.16)');
    solid(0, EDGE);
    solid(7, wash);
    g.strokeStyle = g.fillStyle = line;
    trace(g, 7.5);
    g.lineWidth = 2.6;
    g.stroke();
    for (let x0 = 0; x0 < w; x0 += period) {
      // strokes tucked under each crest, then loose ripples further down
      for (let k = 0; k < 3; k++) {
        const y = 22 + k * 6;
        g.lineWidth = 2.2 - k * 0.5;
        g.beginPath();
        g.moveTo(x0 + 3, y);
        g.quadraticCurveTo(x0 + period * 0.12, y + dip * 0.75, x0 + period * (0.3 - k * 0.05), y + dip * 0.95);
        g.moveTo(x0 + period - 3, y);
        g.quadraticCurveTo(x0 + period * 0.9, y + dip * 0.7, x0 + period * (0.76 + k * 0.05), y + dip * 0.9);
        g.stroke();
      }
      for (let r = 0; r < (deep - dip - 50) / 34; r++) {
        const y = 50 + dip + r * 34;
        const x = x0 + period * ((r * 0.37 + 0.12) % 0.8);
        const len = period * (0.28 + ((r * 7) % 5) * 0.04);
        g.lineWidth = 1.7;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + len * 0.3, y - 9, x + len * 0.5, y + 7, x + len, y - 3);
        g.stroke();
      }
    }
  });
  return { ...sheet, period };
}

function cloudSheet(scale, lumps) {
  return sheetOf(460, 210, scale, (g) => {
    const blob = (grow, color) => {
      g.fillStyle = color;
      g.beginPath();
      for (const [x, y, r] of lumps) { g.moveTo(x + r + grow, y); g.arc(x, y, r + grow, 0, 7); }
      g.fill();
    };
    blob(9, EDGE);
    blob(2, INK);
    blob(0, '#51717c');
    g.strokeStyle = INK;
    for (const [x, y, r] of lumps) {
      for (let k = 0; k < 4; k++) {
        g.lineWidth = 2.2 - k * 0.4;
        g.beginPath();
        g.arc(x, y, r - 7 - k * 7, 0.35 + k * 0.12, 1.6 - k * 0.12);
        g.stroke();
      }
    }
  });
}

// A picture with a cut paper edge round it, like the ship's.
function withEdge(img, w, h, scale, pad = 8) {
  const stamp = sheetOf(w + pad * 2, h + pad * 2, scale, (g) => {
    g.drawImage(img, pad, pad, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = EDGE;
    g.fillRect(0, 0, w + pad * 2, h + pad * 2);
  });
  return sheetOf(w + pad * 2, h + pad * 2, scale, (g) => {
    for (let a = 0; a < 16; a++) g.drawImage(stamp.canvas, Math.cos((a / 16) * 2 * Math.PI) * pad, Math.sin((a / 16) * 2 * Math.PI) * pad, stamp.w, stamp.h);
    g.drawImage(img, pad, pad, w, h);
  });
}

// The ship's sail, torn off its mast, with the title on it.
function sailSheet(scale, w, h) {
  return sheetOf(w, h, scale, (g) => {
    const cloth = new Path2D();
    cloth.moveTo(6, 4);
    cloth.lineTo(w - 6, 4);
    cloth.quadraticCurveTo(w - 26, h * 0.5, w - 10, h * 0.84);
    const tears = 22;
    for (let i = 0; i <= tears; i++) {
      const x = mix(w - 10, 10, i / tears);
      const bite = [0.02, 0.1, 0.03, 0.07, 0.015, 0.05, 0.12, 0.04][i % 8];
      cloth.lineTo(x, h * (0.97 - bite) - Math.abs(i / tears - 0.5) * h * 0.1);
    }
    cloth.quadraticCurveTo(26, h * 0.5, 6, 4);
    cloth.closePath();
    g.fillStyle = EDGE;
    g.fill(cloth);
    g.save();
    g.clip(cloth);
    // folds hanging from the yard
    for (let i = 1; i < 12; i++) {
      const x = (w * i) / 12;
      const fold = g.createLinearGradient(x - 22, 0, x + 22, 0);
      fold.addColorStop(0, 'rgba(156, 134, 98, 0)');
      fold.addColorStop(0.5, 'rgba(156, 134, 98, 0.2)');
      fold.addColorStop(1, 'rgba(156, 134, 98, 0)');
      g.fillStyle = fold;
      g.fillRect(x - 22, 0, 44, h);
      g.strokeStyle = INK;
      for (let k = -1; k <= 1; k++) {
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x + k * 5, 0);
        g.quadraticCurveTo(x + k * 7, h * 0.07, x + k * 11, h * (0.12 + 0.04 * ((i + k) % 3)));
        g.stroke();
      }
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 3.4;
    g.stroke(cloth);

    // a patch, and stitches
    const patch = (x, y, s, turn) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.fillStyle = '#d9c7a2';
      g.fillRect(0, 0, s, s * 0.85);
      g.lineWidth = 2;
      g.strokeRect(0, 0, s, s * 0.85);
      g.beginPath();
      for (let k = 0.1; k < 1; k += 0.2) {
        for (const [x0, y0, x1, y1] of [[k, -0.1, k, 0.1], [k, 0.75, k, 0.95], [-0.1, k * 0.85, 0.1, k * 0.85], [0.9, k * 0.85, 1.1, k * 0.85]]) { g.moveTo(x0 * s, y0 * s); g.lineTo(x1 * s, y1 * s); }
      }
      g.stroke();
      g.restore();
    };
    patch(w * 0.065, h * 0.62, h * 0.12, -0.12);
    patch(w * 0.9, h * 0.22, h * 0.1, 0.2);

    g.textAlign = 'center';
    g.fillStyle = INK;
    g.font = `400 ${w * 0.12}px 'IM Fell Double Pica', Georgia, serif`;
    g.fillText('Here Be Monsters', w / 2, h * 0.54);
    g.fillStyle = '#5d4b39';
    g.font = `italic 400 ${Math.max(20, w * 0.029)}px 'Libre Caslon Text', Georgia, serif`;
    g.fillText('A Grade 8 Social Studies game for brave sailors', w / 2, h * 0.71);
  });
}

// ------------------------------------------------------------------ The Kraken's arms

// The same arm as scripts/draw-monsters.mjs draws, but live, so it can bend.
// bend leans the whole arm over; curl rolls up its tip.
function armPoints({ x, y, angle, length, width, bend, curl, curlFrom = 0.45, side = 1, sway = 0 }) {
  const steps = Math.round(length / 10);
  const pts = [];
  let a = angle;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x, y, w: (width * (1 - t) ** 0.8 + 4.5) / 2, nx: -Math.sin(a) * side, ny: Math.cos(a) * side });
    const roll = Math.max(0, (t - curlFrom) / (1 - curlFrom)) ** 1.2 * (2.2 / (1 - curlFrom));
    a += (bend + curl * roll + sway * Math.sin(t * 5)) / steps;
    x += (Math.cos(a) * length) / steps;
    y += (Math.sin(a) * length) / steps;
  }
  return pts;
}

// Inking a whole arm is slow work for a school computer, so each one is inked once, lying straight,
// and then bent by laying its slices along the curve (bendArm).
function inkArm(g, arm) {
  const pts = armPoints(arm);
  const last = pts.length - 1;
  const at = (i, k) => {
    const p = pts[clamp(Math.round(i), 0, last)];
    return [p.x + p.nx * p.w * k, p.y + p.ny * p.w * k];
  };
  const line = (k) => { for (let i = 1; i <= last; i++) g.lineTo(...at(i, k)); };
  const body = new Path2D();
  body.moveTo(...at(0, 1));
  for (let i = 1; i <= last; i++) body.lineTo(...at(i, 1));
  for (let i = last; i >= 0; i--) body.lineTo(...at(i, -1));

  g.fillStyle = SKIN;
  g.fill(body);
  g.fillStyle = SKIN_DARK;
  g.globalAlpha = 0.6;
  g.beginPath();
  g.moveTo(...at(0, -1));
  line(-1);
  for (let i = last; i >= 0; i--) g.lineTo(...at(i, -0.42));
  g.fill();
  g.globalAlpha = 1;

  g.strokeStyle = INK;
  g.lineWidth = 1.7;
  g.beginPath();
  for (let i = 0.5; i < last - 2; i += 0.72) {
    const p = pts[Math.round(i)];
    if (p.w < 4) break;
    const wide = Math.round(i * 10) % 3 === 0 ? -0.1 : -0.42;
    const [x0, y0] = at(i, -0.97);
    const [x1, y1] = at(i + p.w / 22, wide);
    const slip = (i % 1) * 10; // strokes fall between the points too
    const along = [p.ny, -p.nx].map((v) => v * (arm.side ?? 1) * slip);
    g.moveTo(x0 + along[0], y0 + along[1]);
    g.lineTo(x1 + along[0], y1 + along[1]);
  }
  g.stroke();

  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(...at(0, 1));
  line(1);
  g.moveTo(...at(0, -1));
  line(-1);
  g.stroke();

  const cups = [];
  for (let along = 0.6; along < last - 1; ) {
    const r = Math.max(1.5, pts[Math.round(along)].w * 0.31);
    const i = Math.floor(along);
    const [a, b] = [at(i, 0.62), at(i + 1, 0.62)];
    cups.push([mix(a[0], b[0], along - i), mix(a[1], b[1], along - i), r]);
    along += Math.max(0.36, (r * 2.35 + 0.8) / 10);
  }
  g.fillStyle = PAPER;
  g.lineWidth = 1.8;
  g.beginPath();
  for (const [x, y, r] of cups) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.beginPath();
  for (const [x, y, r] of cups) if (r > 2.8) { g.moveTo(x + r * 0.38, y); g.arc(x, y, r * 0.38, 0, 7); }
  g.fill();
}

const ARM_PAD = 12;
function straightArm(scale, length, width) {
  const arm = { x: ARM_PAD, y: width / 2 + ARM_PAD, angle: 0, length, width, bend: 0, curl: 0 };
  const [w, h] = [length + ARM_PAD * 2, width + ARM_PAD * 2];
  const edge = sheetOf(w, h, scale, (g) => {
    const pts = armPoints(arm);
    g.strokeStyle = g.fillStyle = EDGE;
    g.lineWidth = 15;
    g.beginPath();
    for (const p of pts) g.lineTo(p.x, p.y + p.w);
    for (const p of pts.reverse()) g.lineTo(p.x, p.y - p.w);
    g.closePath();
    g.fill();
    g.stroke();
  });
  return { edge, ink: sheetOf(w, h, scale, (g) => inkArm(g, arm)), length, h };
}

function bendArm(g, strip, arm, base) {
  const side = arm.side ?? 1;
  const pts = armPoints(arm);
  const last = pts.length - 1;
  const tall = strip.h * (arm.width / (strip.h - ARM_PAD * 2));
  const step = strip.length / last; // along the straight strip
  const live = arm.length / last; // along the bent arm
  const { a, b, c, d, e, f } = base;
  for (const { canvas, w } of [strip.edge, strip.ink]) {
    const k = canvas.width / w;
    for (let i = 0; i <= last; i++) {
      const p = pts[i];
      if (p.y > 850) continue; // under the sea
      const from = i === 0 ? 0 : ARM_PAD + (i - 0.75) * step;
      const to = i === last ? w : ARM_PAD + (i + 0.75) * step;
      const [ax, ay] = [p.ny * side, -p.nx * side];
      g.setTransform(
        a * ax + c * ay, b * ax + d * ay, a * p.nx + c * p.ny, b * p.nx + d * p.ny,
        a * p.x + c * p.y + e, b * p.x + d * p.y + f
      );
      g.drawImage(canvas, from * k, 0, (to - from) * k, canvas.height, ((from - ARM_PAD) / step - i) * live, -tall / 2, ((to - from) / step) * live, tall);
    }
  }
  g.setTransform(base);
}

const UP = -Math.PI / 2;
const mixArm = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
// m = 1 leans right, -1 is the same arm in a mirror
const mirrored = (m, { lean, bend, curl, ...rest }) => ({ ...rest, angle: UP + lean * m, bend: bend * m, curl: curl * m, side: m });

// x is measured from the ship. `loom` is the arm rearing up, `grip` is the arm round the ship.
const GRABBERS = [
  { m: 1, x: -262, at: 0, behind: true, loom: { length: 660, width: 78, lean: -0.3, bend: 0.5, curl: 4.4, curlFrom: 0.5 }, grip: { length: 660, width: 78, lean: 0, bend: 1.15, curl: 4.6, curlFrom: 0.5 } },
  { m: -1, x: 282, at: 0.25, behind: true, loom: { length: 610, width: 74, lean: -0.3, bend: 0.45, curl: 4.8, curlFrom: 0.48 }, grip: { length: 610, width: 74, lean: 0.05, bend: 1.2, curl: 4.6, curlFrom: 0.5 } },
  { m: 1, x: -200, at: 0.5, loom: { length: 520, width: 72, lean: -0.5, bend: 0.2, curl: 5.5, curlFrom: 0.45 }, grip: { length: 560, width: 72, lean: 0.3, bend: 1.1, curl: 4.2, curlFrom: 0.5 } },
  { m: -1, x: 190, at: 0.7, loom: { length: 470, width: 66, lean: -0.5, bend: 0.2, curl: 5.5, curlFrom: 0.45 }, grip: { length: 500, width: 66, lean: 0.55, bend: 0.9, curl: 4.4, curlFrom: 0.45 } },
];

// ------------------------------------------------------------------ The theatre

export function createOpening(canvas, { calm = false, startAtTitle = false, onCue = () => {} } = {}) {
  const g = canvas.getContext('2d');
  let W = 1600;
  let scale = 1;
  let pics = null;
  let sheets = null;
  let raf = 0;
  let last = 0;
  let stopped = false;
  let quality = 1;
  const pace = { frames: 0, since: 0 };

  let time = 0; // since the curtain went up
  let cue = startAtTitle ? CUES.title + 5 : null; // since the click, or null while the ship is still sailing
  let from = null; // where the ship was at the click
  let boatX = 0.62;
  let drops = [];
  let crowns = [];
  let shake = 0;
  let look = [0, 0]; // where the Kraken is looking
  const aim = [0, 0];
  const fired = new Set(startAtTitle ? Object.keys(CUES) : []);

  const sailSize = () => {
    const w = Math.min(1060, W * 0.8);
    return [w, w * 0.345];
  };

  function cutSheets() {
    const s = scale;
    strips.clear();
    const [sw, sh] = sailSize();
    const wave = (opts) => waveSheet(W, s, opts);
    sheets = {
      seas: [
        wave({ period: 150, dip: 16, wash: '#bfd5d5', line: INK, deep: 150 }),
        wave({ period: 185, dip: 20, wash: '#9dbfc3', line: INK, deep: 170 }),
        wave({ period: 225, dip: 25, wash: '#6d9aa3', line: INK, deep: 200 }),
        wave({ period: 275, dip: 30, wash: '#1d4c5c', line: '#7fa9b3', deep: 340 }),
      ],
      clouds: [
        cloudSheet(s, [[90, 120, 60], [170, 90, 74], [270, 100, 82], [360, 130, 58], [220, 145, 50]]),
        cloudSheet(s, [[80, 135, 48], [150, 105, 66], [240, 85, 70], [330, 115, 64], [395, 145, 42], [240, 150, 46]]),
      ],
      head: withEdge(pics.head, 320, 368, s),
      sail: sailSheet(s, sw, sh),
    };
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    W = Math.max(560, (H * box.width) / box.height);
    // Sharp enough for a SMART Board, without asking too much of a lab computer.
    const wide = Math.min(1920, box.width * Math.min(1.5, window.devicePixelRatio || 1)) * quality;
    canvas.width = Math.round(wide);
    canvas.height = Math.round((wide * box.height) / box.width);
    scale = canvas.width / ((H * box.width) / box.height);
    if (pics) { cutSheets(); draw(); }
  }
  // On a tall narrow screen the stage is wider than the window, so it is squeezed in from the top.
  const squeeze = () => canvas.width / (W * scale);

  // ---------------------------------------------------------------- What happens

  const water = { ship: 668, title: 660 };
  const storm = () => {
    if (cue == null) return 0;
    return during(cue, 0.1, 1.6) - 0.66 * during(cue, CUES.rise, CUES.title);
  };
  const shipAt = () => {
    const a = time * 0.3 - 1.1;
    return { x: W * (0.5 + 0.3 * Math.sin(a)), face: clamp(Math.cos(a) * 5, -1, 1) };
  };

  function splash(x, y, count, force, crown = 0) {
    for (let i = 0; i < count && !calm; i++) {
      drops.push({ x: x + between(-60, 60) * (0.4 + force / 900), y, vx: between(-0.6, 0.6) * force, vy: -between(0.45, 1.15) * force, r: between(5, 13), age: 0 });
    }
    if (crown && !calm) crowns.push({ x, y, size: crown, age: 0 });
  }

  const events = {
    arms: () => onCue('arms'),
    grab: () => { shake = 14; onCue('grab'); },
    lift: () => splash(W / 2, water.ship, 12, 420, 0.7),
    splash: () => { shake = 22; splash(W / 2, water.ship + 10, 46, 900, 1.5); onCue('splash'); },
    rise: () => { splash(W / 2 - sailSize()[0] * 0.3, water.title, 16, 620, 0.8); splash(W / 2 + sailSize()[0] * 0.3, water.title, 16, 620, 0.8); onCue('rise'); },
    title: () => onCue('title'),
  };

  function step(dt) {
    time += dt;
    if (cue != null) {
      cue += dt;
      for (const [name, at] of Object.entries(CUES)) {
        if (cue >= at && !fired.has(name)) { fired.add(name); events[name]?.(); }
      }
    }
    // The little boat minds its own business, until it sees the arms.
    const scared = cue != null && cue > CUES.arms && cue < CUES.rise;
    boatX += dt * (scared ? 0.3 : 0.011);
    if (boatX > 1.15 && !scared) boatX = -0.15;
    for (const d of drops) { d.age += dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    drops = drops.filter((d) => d.y < 900);
    for (const c of crowns) c.age += dt;
    crowns = crowns.filter((c) => c.age < 0.9);
    shake *= 0.02 ** dt;
    for (const i of [0, 1]) look[i] += (aim[i] - look[i]) * Math.min(1, dt * 5);
  }

  // ---------------------------------------------------------------- Drawing it

  const strips = new Map(); // the straight arms, by name
  function drawArm(name, arm) {
    if (!strips.has(name)) strips.set(name, straightArm(scale, Math.round(arm.full ?? arm.length), arm.width));
    bendArm(g, strips.get(name), arm, g.getTransform());
  }

  function drawSea(i, rough) {
    const sheet = sheets.seas[i];
    const top = [556, 596, 652, 734][i];
    const way = i % 2 ? 1 : -1;
    const t = time * (0.5 + i * 0.07);
    const slide = way * (t * 14 + Math.sin(t * 1.3) * 12);
    const x = ((slide % sheet.period) + sheet.period) % sheet.period - sheet.period;
    const y = top + Math.sin(t * 1.7 + i * 1.9) * (4 + i + rough * 7);
    g.drawImage(sheet.canvas, x, y, sheet.w, sheet.h);
    // nothing shows under a sheet, whatever the size of the window
    if (i === 3) { g.fillStyle = '#1d4c5c'; g.fillRect(0, y + sheet.h - 2, W, H); }
  }

  function piece(img, x, y, w, h, { turn = 0, flip = 1, pivot = [0.5, 1] } = {}) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(Math.abs(flip) < 0.04 ? 0.04 : flip, 1);
    g.drawImage(img, -w * pivot[0], -h * pivot[1], w, h);
    g.restore();
  }

  function drawHead(x, y, size, { mad = 0, gaze = look, blink = 0 }) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    g.drawImage(sheets.head.canvas, -168, -8, sheets.head.w, sheets.head.h);
    for (const s of [1, -1]) {
      const ex = s * 64;
      const px = ex - s * 2 + gaze[0] * 13;
      const py = 224 + gaze[1] * 8;
      g.save();
      g.beginPath();
      g.ellipse(ex, 222, 36, 30, 0, 0, 7);
      g.clip();
      g.fillStyle = '#c49a62';
      g.strokeStyle = INK;
      g.lineWidth = 2.4;
      g.beginPath();
      g.ellipse(px, py, 20, 23, 0, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      g.beginPath();
      g.ellipse(px, py, 6.5 + (1 - mad) * 1.5, 19, 0, 0, 7);
      g.fill();
      g.fillStyle = EDGE;
      g.beginPath();
      g.arc(px - 7, py - 7, 4.4, 0, 7);
      g.fill();
      if (blink > 0) {
        g.fillStyle = SKIN_DARK;
        g.fillRect(ex - 40, 188, 80, 68 * blink);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(ex - 40, 188 + 68 * blink);
        g.quadraticCurveTo(ex, 200 + 68 * blink, ex + 40, 188 + 68 * blink);
        g.stroke();
      }
      g.restore();
    }
    g.drawImage(pics.brow, -160, mix(-7, 2, mad), 320, 368);
    g.restore();
  }

  function drawSail(x, y, turn) {
    const [w, h] = sailSize();
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    const folds = calm ? 1 : 60;
    const { canvas: art } = sheets.sail;
    for (let i = 0; i < folds; i++) {
      const u = i / folds;
      const ripple = calm ? 0 : Math.sin(u * 9 - time * 2.4) * 0.026 + Math.sin(u * 4 + time * 1.3) * 0.016;
      g.drawImage(art, u * art.width, 0, art.width / folds, art.height, (u - 0.5) * w, 8, w / folds + 0.8, h * (1 + ripple));
    }
    // the yard it hangs from
    const spar = () => { g.beginPath(); g.moveTo(-w / 2 - 46, -7); g.lineTo(0, -15); g.lineTo(w / 2 + 46, -7); g.lineTo(w / 2 + 46, 7); g.lineTo(0, 15); g.lineTo(-w / 2 - 46, 7); g.closePath(); };
    g.lineJoin = 'round';
    g.strokeStyle = EDGE;
    g.lineWidth = 15;
    spar();
    g.stroke();
    g.fillStyle = '#b98f5a';
    g.strokeStyle = INK;
    g.lineWidth = 3.4;
    g.fill();
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 16; i++) { const x0 = -w / 2 + (i * w) / 16; g.moveTo(x0, 5 - (i % 3) * 4); g.lineTo(x0 + w / 22, 5 - (i % 3) * 4); }
    g.stroke();
    for (let i = 0; i <= 10; i++) {
      const x0 = mix(-w / 2 + 14, w / 2 - 14, i / 10);
      g.fillStyle = EDGE;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x0, 1, 5.5, 19, 0.14, 0, 7);
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  function drawSplashes() {
    for (const c of crowns) {
      const up = out(clamp(c.age / 0.22)) * (1 - clamp((c.age - 0.3) / 0.6) ** 2);
      if (up <= 0.02) continue;
      const spikes = 9;
      g.save();
      g.translate(c.x, c.y + 96);
      g.scale(c.size * (0.8 + c.age * 0.5), c.size * up);
      for (const [color, grow] of [[EDGE, 1.12], ['#9dbfc3', 1]]) {
        g.fillStyle = color;
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-190 * grow, 40);
        for (let i = 0; i < spikes; i++) {
          const u = (i + 0.5) / spikes - 0.5;
          const tall = (230 - Math.abs(u) * 190) * (i % 2 ? 1 : 0.68) * grow;
          g.quadraticCurveTo((u - 0.02) * 360, -tall * 0.35, u * 520, -tall);
          g.quadraticCurveTo((u + 0.05) * 360, -tall * 0.3, (u + 0.5 / spikes) * 370, -26);
        }
        g.lineTo(190 * grow, 40);
        g.fill();
        if (grow === 1) g.stroke();
      }
      g.restore();
    }
    g.lineWidth = 2;
    for (const d of drops) {
      g.save();
      g.translate(d.x, d.y);
      g.rotate(Math.atan2(d.vy, d.vx) + Math.PI / 2);
      g.beginPath();
      g.moveTo(0, -d.r * 1.8);
      g.quadraticCurveTo(d.r * 1.2, d.r * 0.2, 0, d.r);
      g.quadraticCurveTo(-d.r * 1.2, d.r * 0.2, 0, -d.r * 1.8);
      g.fillStyle = d.r > 9 ? '#9dbfc3' : EDGE;
      g.strokeStyle = INK;
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  function draw() {
    if (!sheets) return;
    const c = cue ?? -1;
    const rough = storm();
    const cx = W / 2;
    g.setTransform(scale * squeeze(), 0, 0, scale, 0, 0);
    if (shake > 0.3 && !calm) g.translate(Math.sin(time * 71) * shake, Math.cos(time * 83) * shake * 0.7);

    // Backdrop: the top of Champlain's map
    g.fillStyle = PAPER;
    g.fillRect(-40, -40, W + 80, H + 80);
    const mh = Math.max(620, (W + 60) * (620 / 1794));
    g.globalAlpha = 0.62;
    g.drawImage(pics.map, 0, 0, 1794, 620, (W - (mh * 1794) / 620) / 2, -10, (mh * 1794) / 620, mh);
    g.globalAlpha = 1;
    if (rough > 0) { g.fillStyle = `rgba(24, 52, 66, ${0.72 * rough})`; g.fillRect(-40, -40, W + 80, H + 80); }

    // Clouds slide in on their strings
    const inward = c < 0 ? 0 : during(c, 0, 1.7, out) - 0.4 * during(c, CUES.rise, CUES.title);
    if (inward > 0) {
      for (const [i, side, reach, y, size] of [[0, -1, 0.2, 4, 1.15], [1, 1, 0.2, 14, 1.1], [1, -1, 0.02, 120, 0.9], [0, 1, 0.04, 130, 0.85]]) {
        const sheet = sheets.clouds[i];
        const x = side < 0 ? mix(-520, W * reach - 60, inward) : mix(W + 60, W * (1 - reach) - 400, inward);
        g.drawImage(sheet.canvas, x + Math.sin(time * 0.6 + i + y) * 9, y - 30, sheet.w * size, sheet.h * size);
      }
    }

    // Far water: a whale, a sea serpent and the little boat
    const whale = (time % 19) / 5.5;
    if (whale < 1 && (c < 0 || c > CUES.title)) {
      piece(pics.whale, W * mix(0.94, 0.8, whale), 690 - Math.sin(whale * Math.PI) * 130, 250, 111, { turn: mix(0.35, -0.35, whale) });
    }
    const serpent = ((time + 9) % 19) / 7;
    if (serpent < 1 && (c < 0 || c > CUES.title)) {
      piece(pics.serpent, W * mix(0.22, 0.06, serpent), 672 - Math.sin(serpent * Math.PI) * 96 + Math.sin(time * 4) * 4, 190, 113, { turn: Math.sin(time * 2) * 0.06 });
    }
    drawSea(0, rough);
    piece(pics.boat, W * boatX, 622 + Math.sin(time * 1.4) * 6, 136, 150, { turn: Math.sin(time * 1.1) * 0.06 + (c > CUES.arms && c < CUES.rise ? 0.12 : 0) });
    drawSea(1, rough);

    const sinking = during(c, CUES.plunge, CUES.sunk, (t) => t * t);
    const lift = during(c, CUES.lift, CUES.plunge - 0.15, out);
    const pull = sinking * 760 - lift * 96;
    const afloat = c < CUES.sunk;
    const gripped = during(c, CUES.grab - 0.28, CUES.grab + 0.12, back);

    if (c >= CUES.arms && c < CUES.sunk + 0.1) {
      // The head comes up beside the ship, to enjoy it
      const up = during(c, CUES.arms + 0.5, CUES.grab - 0.3, back) - during(c, CUES.plunge, CUES.sunk);
      drawHead(cx + Math.min(430, W * 0.33), 920 - up * 500, 1.05, { mad: 1, gaze: [-0.9, -0.25] });
    }

    const grabbers = (behind) => {
      if (c < CUES.arms || !afloat) return;
      for (const a of GRABBERS.filter((arm) => !!arm.behind === behind)) {
        const up = during(c, CUES.arms + a.at, CUES.arms + a.at + 0.75, back);
        const pose = mixArm(a.loom, a.grip, gripped);
        drawArm(`grab${a.x}`, {
          ...mirrored(a.m, pose),
          x: cx + a.x,
          y: 800 + (1 - up) * 720 + pull,
          sway: Math.sin(time * 2.6 + a.x) * mix(0.5, 0.12, clamp(gripped)),
        });
      }
    };

    if (afloat) {
      grabbers(true);
      const idle = shipAt();
      const slide = during(c, 0, CUES.arms + 0.7);
      const x = from ? mix(from.x, cx, slide) : idle.x;
      const face = from ? mix(from.face, from.face < 0 ? -1 : 1, clamp(c / 0.4)) : idle.face;
      const jitter = c > CUES.arms + 0.4 && c < CUES.plunge && !calm ? Math.sin(time * 38) * 0.012 : 0;
      const turn = Math.sin(time * 1.5) * mix(0.035, 0.07, rough) + jitter - lift * 0.16 + sinking * 0.75;
      const bob = Math.sin(time * 1.9 + 0.6) * mix(6, 11, rough);
      const [w, h] = [455, 442];
      piece(pics.ship, x, water.ship + bob + pull, w, h, { turn: turn * Math.sign(face || 1), flip: face, pivot: [0.44, 0.88] });
      grabbers(false);
    }

    if (c >= CUES.rise) {
      const settled = c - CUES.title;
      const [sw, sh] = sailSize();
      const up = during(c, CUES.rise, CUES.title - 0.35, back);
      const yard = mix(840, Math.max(58, 238 - sh / 2), up) + Math.sin(time * 1.1) * 5;
      const turn = (1 - up) * 0.16 + Math.sin(time * 0.8) * 0.008;
      const half = sw / 2 + 22;
      // two arms hold the yard, one at each end
      const holder = (m) => {
        const endY = yard - m * Math.sin(turn) * half;
        const foot = 830;
        const reach = Math.max(120, foot - endY);
        return {
          ...mirrored(m, { length: reach + 300, width: 80, lean: -0.12, bend: 0.2, curl: 6.2, curlFrom: clamp(reach / (reach + 300) - 0.16, 0.2, 0.75) }),
          full: foot - Math.max(58, 238 - sh / 2) + 300,
          x: cx - m * (half + 34),
          y: foot,
          sway: Math.sin(time * 1.3 + m) * 0.1,
        };
      };
      const headUp = during(c, CUES.rise + 0.7, CUES.title + 0.2, back);
      const nap = time % 4.3;
      drawHead(cx, mix(760, 366, headUp) + Math.sin(time * 1.2 + 1) * 5, 1, {
        mad: 0.45 + 0.55 * (Math.sin(time * 0.7) > 0.6 ? 1 : 0),
        blink: settled > 0 && nap < 0.24 && !calm ? Math.sin((nap / 0.24) * Math.PI) : 0,
      });
      // two smaller arms that wave beside the head
      for (const m of [1, -1]) {
        const wave = during(c, CUES.rise + 0.9 + (m > 0 ? 0 : 0.2), CUES.title + 0.4, back);
        drawArm('small', { ...mirrored(-m, { length: 330, width: 54, lean: -0.5, bend: 0.25, curl: 6.4, curlFrom: 0.4 }), x: cx + m * 196, y: 780 + (1 - wave) * 330, sway: Math.sin(time * 1.7 + m * 2) * 0.5 });
      }
      drawSail(cx, yard, turn);
      drawArm('holder', holder(1));
      drawArm('holder', holder(-1));
    }

    drawSea(2, rough);
    drawSplashes();
    drawSea(3, rough);
    if (rough > 0) { g.fillStyle = `rgba(20, 40, 54, ${0.2 * rough})`; g.fillRect(-40, -40, W + 80, H + 80); }
  }

  // ---------------------------------------------------------------- Running it

  function frame(now) {
    if (stopped) return;
    // Keep to the clock however few pictures a second we manage, in small steps so nothing jumps.
    let passed = Math.min(0.5, (now - last) / 1000 || 0);
    last = now;
    for (; passed > 0; passed -= 0.04) step(Math.min(0.04, passed));
    // A slow computer gets a softer picture and not a jerky one.
    if (++pace.frames === 45) {
      if (pace.since && now - pace.since > 45 * 30 && quality > 0.5 && !document.hidden) { quality -= 0.25; fit(); }
      pace.frames = 0;
      pace.since = now;
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function follow(e) {
    const box = canvas.getBoundingClientRect();
    aim[0] = clamp(((e.clientX - box.left) / box.width - 0.5) * 2.4, -1, 1);
    aim[1] = clamp(((e.clientY - box.top) / box.height - 0.65) * 2.4, -1, 1);
  }
  const resizer = new ResizeObserver(fit);
  resizer.observe(canvas);
  window.addEventListener('pointermove', follow);

  Promise.all([
    Promise.all([mapUrl, shipUrl, boatUrl, whaleUrl, serpentUrl, headUrl, browUrl].map(loadImage)),
    // the sail is painted once, so its lettering has to be ready
    Promise.all(["400 80px 'IM Fell Double Pica'", "italic 400 20px 'Libre Caslon Text'"].map((f) => document.fonts.load(f))).catch(() => {}),
  ]).then(([[map, ship, boat, whale, serpent, head, brow]]) => {
    if (stopped) return;
    pics = { map, ship, boat, whale, serpent, head, brow };
    fit();
    canvas.classList.add('ready');
    if (calm) step(0);
    else raf = requestAnimationFrame((now) => { last = now; frame(now); });
  });

  return {
    /** The first click wakes the Kraken. A second one skips to the title. */
    begin() {
      if (cue == null) { from = shipAt(); cue = 0; onCue('begin'); }
    },
    skip() {
      if (cue != null && cue >= CUES.title) return;
      for (const name of Object.keys(CUES)) fired.add(name);
      cue = CUES.title + 0.5;
      drops = [];
      crowns = [];
      shake = 0;
      draw();
      onCue('title');
    },
    get started() { return cue != null; },
    get done() { return cue != null && cue >= CUES.title; },
    /** For checking one moment by hand: run the scene forward without waiting for it. */
    run(seconds) {
      for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
      draw();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      resizer.disconnect();
      window.removeEventListener('pointermove', follow);
    },
  };
}
