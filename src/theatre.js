// The paper toy theatre: waves, clouds, the Kraken and splashes, drawn on a canvas.
// The opening (opening.js) and the game's own scenery (world.js) are both played on it.
//
// Everything is measured in units where the stage is always 900 high and W wide.

import mapUrl from './img/map.webp';
import shipUrl from './img/cut-ship.webp';
import boatUrl from './img/cut-boat.webp';
import whaleUrl from './img/cut-whale.webp';
import serpentUrl from './img/cut-serpent.webp';
import headUrl from './img/kraken-head.svg';
import browUrl from './img/kraken-brow.svg';

export const H = 900;
export const INK = '#261b12';
export const PAPER = '#f4ebd6';
export const EDGE = '#fbf4e4'; // the cut edge of a piece of paper
const SKIN = '#a9c6c9';
const SKIN_DARK = '#6d9aa3';
export const WASH = ['#bfd5d5', '#9dbfc3', '#6d9aa3', '#1d4c5c']; // the sheets of sea, far to near

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export const out = (t) => 1 - (1 - t) ** 3;
export const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // overshoots, then settles
export const during = (t, from, to, ease = inOut) => ease(clamp((t - from) / (to - from)));
export const between = (a, b) => a + Math.random() * (b - a);

export const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});
export function sheetOf(w, h, scale, draw) {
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
export function waveSheet(W, scale, { period, dip, wash, line, deep }) {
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

export function cloudSheet(scale, lumps) {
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
export function withEdge(img, w, h, scale, pad = 8) {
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

// ------------------------------------------------------------------ The Kraken's arms

// The same arm as scripts/draw-monsters.mjs draws, but live, so it can bend.
// bend leans the whole arm over; curl rolls up its tip.
export function armPoints({ x, y, angle, length, width, bend, curl, curlFrom = 0.45, side = 1, sway = 0 }) {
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
export function inkArm(g, arm) {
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

export const ARM_PAD = 12;
export function straightArm(scale, length, width) {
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

export function bendArm(g, strip, arm, base) {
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
      if (p.y > (arm.floor ?? 850)) continue; // under the sea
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

export const UP = -Math.PI / 2;
export const mixArm = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
// m = 1 leans right, -1 is the same arm in a mirror
export const mirrored = (m, { lean, bend, curl, ...rest }) => ({ ...rest, angle: UP + lean * m, bend: bend * m, curl: curl * m, side: m });

// ------------------------------------------------------------------ The theatre

const PICTURES = { map: mapUrl, ship: shipUrl, boat: boatUrl, whale: whaleUrl, serpent: serpentUrl, head: headUrl, brow: browUrl };
const loaded = new Map(); // every stage shares one copy of each picture
const picture = (src) => {
  if (!loaded.has(src)) loaded.set(src, loadImage(src));
  return loaded.get(src);
};

/**
 * One stage. `draw(T)` paints a picture, `step(T, dt)` moves things along, and `fitted(T)` runs when the size changes.
 * The moving parts everybody needs (sea, splashes, the Kraken) are methods on T.
 */
export function createTheatre(canvas, { calm = false, pictures = {}, draw, step = () => {}, fitted = () => {}, ready = () => {}, autoplay = true, fps = 60 }) {
  const g = canvas.getContext('2d');
  let W = 1600;
  let scale = 1;
  let pics = null;
  let sheets = null;
  let time = 0; // since the curtain went up
  let raf = 0;
  let last = 0;
  let stopped = false;
  let playing = false;
  let quality = 1;
  const pace = { frames: 0, since: 0 };
  let drops = [];
  let crowns = [];
  let look = [0, 0]; // where the Kraken is looking
  const aim = [0, 0];
  const strips = new Map(); // the straight arms, by name
  const cuts = new Map(); // pictures with a cut edge, by name

  function cutSheets() {
    strips.clear();
    cuts.clear();
    const wave = (opts) => waveSheet(W, scale, opts);
    sheets = {
      seas: [
        wave({ period: 150, dip: 16, wash: WASH[0], line: INK, deep: 150 }),
        wave({ period: 185, dip: 20, wash: WASH[1], line: INK, deep: 170 }),
        wave({ period: 225, dip: 25, wash: WASH[2], line: INK, deep: 200 }),
        wave({ period: 275, dip: 30, wash: WASH[3], line: '#7fa9b3', deep: 340 }),
      ],
      clouds: [
        cloudSheet(scale, [[90, 120, 60], [170, 90, 74], [270, 100, 82], [360, 130, 58], [220, 145, 50]]),
        cloudSheet(scale, [[80, 135, 48], [150, 105, 66], [240, 85, 70], [330, 115, 64], [395, 145, 42], [240, 150, 46]]),
      ],
      head: withEdge(pics.head, 320, 368, scale),
      backdrop: backdropSheet(),
    };
    fitted(T);
  }

  // The top of Champlain's map, painted once
  function backdropSheet() {
    return sheetOf(W, H, scale, (s) => {
      s.fillStyle = PAPER;
      s.fillRect(0, 0, W, H);
      const mh = Math.max(620, (W + 60) * (620 / 1794));
      s.globalAlpha = 0.62;
      s.drawImage(pics.map, 0, 0, 1794, 620, (W - (mh * 1794) / 620) / 2, -10, (mh * 1794) / 620, mh);
    });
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
    if (pics) { cutSheets(); paint(); }
  }
  // On a tall narrow screen the stage is wider than the window, so it is squeezed in from the top.
  const squeeze = () => canvas.width / (W * scale);

  function paint() {
    if (!sheets) return;
    g.setTransform(scale * squeeze(), 0, 0, scale, 0, 0);
    if (T.shake > 0.3 && !calm) g.translate(Math.sin(time * 71) * T.shake, Math.cos(time * 83) * T.shake * 0.7);
    draw(T);
  }

  function move(dt) {
    time += dt;
    step(T, dt);
    for (const d of drops) { d.age += dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    drops = drops.filter((d) => d.y < 940);
    for (const c of crowns) c.age += dt;
    crowns = crowns.filter((c) => c.age < 0.9);
    T.shake *= 0.02 ** dt;
    for (const i of [0, 1]) look[i] += (aim[i] - look[i]) * Math.min(1, dt * 5);
  }

  // ---------------------------------------------------------------- Things to draw

  function splash(x, y, count, force, crown = 0) {
    for (let i = 0; i < count && !calm; i++) {
      drops.push({ x: x + between(-60, 60) * (0.4 + force / 900), y, vx: between(-0.6, 0.6) * force, vy: -between(0.45, 1.15) * force, r: between(5, 13), age: 0 });
    }
    if (crown && !calm) crowns.push({ x, y, size: crown, age: 0 });
  }

  function drawArm(name, arm) {
    if (!strips.has(name)) strips.set(name, straightArm(scale, Math.round(arm.full ?? arm.length), arm.width));
    bendArm(g, strips.get(name), arm, g.getTransform());
  }

  // `solid` colours in everything below the sheet, so nothing shows under it.
  function drawSea(i, top, rough = 0, solid = i === 3) {
    const sheet = sheets.seas[i];
    const way = i % 2 ? 1 : -1;
    const t = time * (0.5 + i * 0.07);
    const slide = way * (t * 14 + Math.sin(t * 1.3) * 12);
    const x = ((slide % sheet.period) + sheet.period) % sheet.period - sheet.period;
    const y = top + Math.sin(t * 1.7 + i * 1.9) * (4 + i + rough * 7);
    if (y > H + 10) return;
    g.drawImage(sheet.canvas, x, y, sheet.w, sheet.h);
    if (solid && y + sheet.h < H) { g.fillStyle = WASH[i]; g.fillRect(-40, y + sheet.h - 2, W + 80, H); }
  }

  function drawBackdrop(rough) {
    g.fillStyle = PAPER;
    g.fillRect(-40, -40, W + 80, H + 80);
    g.drawImage(sheets.backdrop.canvas, 0, 0, W, H);
    if (rough > 0) { g.fillStyle = `rgba(24, 52, 66, ${0.72 * rough})`; g.fillRect(-40, -40, W + 80, H + 80); }
  }

  // Clouds slide in on their strings: 0 is out of sight, 1 is right in
  function drawClouds(inward) {
    if (inward <= 0) return;
    for (const [i, side, reach, y, size] of [[0, -1, 0.2, 4, 1.15], [1, 1, 0.2, 14, 1.1], [1, -1, 0.02, 120, 0.9], [0, 1, 0.04, 130, 0.85]]) {
      const sheet = sheets.clouds[i];
      const x = side < 0 ? mix(-520, W * reach - 60, inward) : mix(W + 60, W * (1 - reach) - 400, inward);
      g.drawImage(sheet.canvas, x + Math.sin(time * 0.6 + i + y) * 9, y - 30, sheet.w * size, sheet.h * size);
    }
  }

  // A picture on its own cut piece of paper. `before` can paint on it first.
  function cutout(name, w, h, dress) {
    if (!cuts.has(name)) cuts.set(name, dress ? sheetOf(w, h, scale, dress) : withEdge(pics[name], w, h, scale));
    return cuts.get(name);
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

  // ---------------------------------------------------------------- Running it

  function frame(now) {
    if (stopped || !playing) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / T.fps - 4) return;
    // Keep to the clock however few pictures a second we manage, in small steps so nothing jumps.
    let passed = Math.min(0.5, (now - last) / 1000 || 0);
    last = now;
    for (; passed > 0; passed -= 0.04) move(Math.min(0.04, passed));
    // A slow computer gets a softer picture and not a jerky one.
    if (++pace.frames === 45) {
      if (pace.since && now - pace.since > 45 * Math.max(30, 1500 / T.fps) && quality > 0.5 && !document.hidden) { quality -= 0.25; fit(); }
      pace.frames = 0;
      pace.since = now;
    }
    paint();
  }
  function follow(e) {
    const box = canvas.getBoundingClientRect();
    aim[0] = clamp(((e.clientX - box.left) / box.width - 0.5) * 2.4, -1, 1);
    aim[1] = clamp(((e.clientY - box.top) / box.height - 0.65) * 2.4, -1, 1);
  }
  const resizer = new ResizeObserver(fit);
  resizer.observe(canvas);
  window.addEventListener('pointermove', follow);

  const T = {
    g,
    shake: 0,
    fps,
    get W() { return W; },
    get scale() { return scale; },
    get time() { return time; },
    get pics() { return pics; },
    get sheets() { return sheets; },
    get look() { return look; },
    get wet() { return drops.length + crowns.length > 0; },
    get playing() { return playing; },
    drawArm, drawSea, drawBackdrop, drawClouds, drawHead, drawSplashes, piece, cutout, splash, paint, move,
    dry() { drops = []; crowns = []; T.shake = 0; },
    play() {
      if (playing || stopped || !pics) return;
      playing = true;
      pace.frames = pace.since = 0;
      raf = requestAnimationFrame((now) => { last = now; frame(now); });
    },
    pause() { playing = false; cancelAnimationFrame(raf); },
    /** For checking one moment by hand: run forward without waiting for it. */
    run(seconds) {
      for (let t = 0; t < seconds; t += 1 / 60) move(1 / 60);
      paint();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      resizer.disconnect();
      window.removeEventListener('pointermove', follow);
    },
  };

  const wanted = { ...PICTURES, ...pictures };
  Promise.all([
    Promise.all(Object.values(wanted).map(picture)),
    // lettering is painted once, so the type has to be ready
    Promise.all(["400 80px 'IM Fell Double Pica'", "italic 400 20px 'Libre Caslon Text'"].map((f) => document.fonts.load(f))).catch(() => {}),
  ]).then(([list]) => {
    if (stopped) return;
    pics = Object.fromEntries(Object.keys(wanted).map((name, i) => [name, list[i]]));
    fit();
    canvas.classList.add('ready');
    ready(T);
    if (!calm && autoplay) T.play();
  });
  return T;
}
