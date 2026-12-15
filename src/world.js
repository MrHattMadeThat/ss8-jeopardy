// The scenery behind the game, and the waves in front of it. Both are played on the theatre in theatre.js.
//
//   back   Always there. Low water under the board, or a whole scene when a surprise comes up (SCENES).
//   front  Empty until something happens: a wave rolls up, the Kraken grabs the board, the Ghost Ship goes by.
//
// Nothing here knows the rules. game.js says which view it wants and where the page leaves room for it.

import { createTheatre, withEdge, armPoints, mirrored, mixArm, clamp, mix, during, inOut, out, back, H, INK, EDGE, WASH } from './theatre.js';
import rogerUrl from './img/jolly-roger.svg';
import bottleUrl from './img/piece-bottle.svg';
import plankUrl from './img/piece-plank.svg';
import bootUrl from './img/piece-boot.svg';
import finUrl from './img/piece-fin.svg';
import die1Url from './img/piece-die-1.svg';
import die2Url from './img/piece-die-2.svg';

const LOW = [728, 756, 796, 850]; // the water under the board: it shows between the board and the team cards
const CHUNK = { ship: [455, 442], boat: [136, 150], whale: [250, 111], serpent: [190, 113] };
const deep = (t) => t * t;

// ------------------------------------------------------------------ The scenes
//
// `b` is where the water meets the page, `k` is how big things can be, `t` is seconds since the scene began.
// `far` goes behind all the water, `mid` among the waves, and `near` in front of them.
// `at` is what happens when: [seconds, (T, place) => {}].

const puffs = (T, list, t) => {
  for (const [x, y, size, born] of list) {
    const age = t - born;
    if (age < 0 || age > 1.6) continue;
    const s = size * (0.35 + 0.75 * out(clamp(age / 0.5))) * (1 - deep(clamp((age - 0.7) / 0.9)));
    if (s < 0.02) continue;
    const { g } = T;
    g.save();
    g.translate(x - age * 30 * size, y - age * 46);
    g.scale(s, s);
    const lumps = [[-34, 8, 30], [4, -14, 40], [40, 6, 30], [4, 22, 30]];
    for (const [grow, color] of [[9, EDGE], [3, INK], [0, '#e7d9bc']]) {
      g.fillStyle = color;
      g.beginPath();
      for (const [a, c, r] of lumps) { g.moveTo(a + r + grow, c); g.arc(a, c, r + grow, 0, 7); }
      g.fill();
    }
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.beginPath();
    for (const [a, c, r] of lumps) { g.moveTo(a + (r - 8) * Math.cos(0.4), c + (r - 8) * Math.sin(0.4)); g.arc(a, c, r - 8, 0.4, 1.7); }
    g.stroke();
    g.restore();
  }
};

// The sun off the corner of an old map
function sun(T, x, y, r) {
  const { g, time } = T;
  g.save();
  g.translate(x, y);
  g.rotate(time * 0.05);
  const star = (grow) => {
    g.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const reach = i % 2 ? r * 1.12 : r * (i % 4 ? 1.5 : 1.85);
      g.lineTo(Math.cos(a) * (reach + grow), Math.sin(a) * (reach + grow));
    }
    g.closePath();
    g.fill();
  };
  g.lineJoin = 'round';
  g.fillStyle = EDGE;
  star(12);
  g.fillStyle = '#d9ae62';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  star(0);
  g.stroke();
  g.lineWidth = 1.8;
  g.beginPath();
  for (let i = 0; i < 32; i += 2) {
    const a = (i / 32) * Math.PI * 2 + 0.05;
    g.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
    g.lineTo(Math.cos(a - 0.04) * r * 1.4, Math.sin(a - 0.04) * r * 1.4);
  }
  g.stroke();
  g.fillStyle = '#e8c987';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  g.stroke();
  g.rotate(-time * 0.05);
  g.lineWidth = 2;
  for (let i = 0; i < 9 && r - 7 - i * 5 > 4; i++) {
    g.beginPath();
    g.arc(0, 0, r - 7 - i * 5, 0.25 + i * 0.06, 1.75 - i * 0.07);
    g.stroke();
  }
  g.restore();
}

// Somebody leaps out of the water and back in
function leap(T, who, { t, from, to, y, high, size = 1, tilt = 0.35 }) {
  if (t <= 0 || t >= 1) return;
  const [w, h] = CHUNK[who];
  T.piece(T.pics[who], mix(from, to, t), y - Math.sin(t * Math.PI) * high, w * size, h * size, { turn: mix(tilt, -tilt, t) * (to < from ? 1 : -1), flip: to < from ? 1 : -1 });
}

function flag(T, x, y, w, h) {
  const sheet = T.cutout('roger', 520, 420);
  const { g, time } = T;
  const art = sheet.canvas;
  const n = T.calm ? 1 : 40;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const wave = T.calm ? 0 : Math.sin(u * 7 - time * 5) * 0.035 * Math.min(1, u * 2.5);
    g.drawImage(art, u * art.width, 0, art.width / n, art.height, x + u * w, y + wave * h, w / n + 0.8, h);
  }
}

const SCENES = {
  kraken: {
    rough: 1, clouds: 1,
    at: [[0.25, (T, p) => T.splash(p.cx, p.b - 10, 30, 700, 1.3)]],
    mid(T, { t, cx, b, k, W, worth }) {
      const { time } = T;
      for (const [m, x, wait, length] of [[1, -0.36, 0.1, 560], [-1, 0.37, 0.25, 600]]) {
        const up = during(t, wait, wait + 0.8, back);
        T.drawArm(`back${m}`, { ...mirrored(m, { length: length * k, width: 78 * k, lean: -0.3, bend: 0.35, curl: 5, curlFrom: 0.48 }), full: length, x: cx + W * x * 0.85, y: b + 130 + (1 - up) * 800, sway: Math.sin(time * 1.5 + m) * 0.4 });
      }
      const size = Math.min(1.2, (b - 84) / 300);
      const nap = time % 4.3;
      T.drawHead(cx, b - 286 * size + (1 - during(t, 0.2, 1, back)) * 460 + Math.sin(time * 1.2) * 5, size, {
        mad: t < 2.4 ? 1 : 0.45 + 0.55 * (Math.sin(time * 0.7) > 0.4 ? 1 : 0),
        blink: t > 2 && nap < 0.24 && !T.calm ? Math.sin((nap / 0.24) * Math.PI) : 0,
      });
      // one arm has the square
      const up = during(t, 0.45, 1.2, back);
      const arm = { ...mirrored(1, { length: 500 * k, width: 62 * k, lean: -0.22, bend: 0.3, curl: 5.4, curlFrom: 0.5 }), full: 500, x: cx - 270 * k, y: b + 90 + (1 - up) * 700, sway: Math.sin(time * 1.9) * 0.25 };
      const pts = armPoints(arm);
      const held = pts[Math.round(pts.length * 0.78)];
      const card = worth == null ? null : T.cutout(`square${worth}`, 190, 130, (g) => {
        g.fillStyle = EDGE;
        g.fillRect(4, 4, 182, 122);
        g.fillStyle = WASH[1];
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(14, 14, 162, 102);
        g.strokeRect(14, 14, 162, 102);
        g.fillStyle = '#a21f24';
        g.textAlign = 'center';
        g.font = "400 62px 'Libre Caslon Text', Georgia, serif";
        g.fillText(String(worth), 95, 87, 150);
      });
      T.drawArm('holds', arm);
      if (card) T.piece(card.canvas, held.x, held.y, 190 * k, 130 * k, { turn: -0.12 + Math.sin(time * 1.9) * 0.08, pivot: [0.42, 0.3] });
      const wave = during(t, 0.6, 1.3, back);
      T.drawArm('waves', { ...mirrored(-1, { length: 420 * k, width: 58 * k, lean: -0.45, bend: 0.25, curl: 6, curlFrom: 0.42 }), full: 420, x: cx + 268 * k, y: b + 90 + (1 - wave) * 600, sway: Math.sin(time * 1.7 + 2) * 0.5 });
    },
  },

  pirates: {
    rough: 0.62, clouds: 0.9,
    at: [
      [1.2, (T, p) => { T.shake = 9; p.sound('cannon'); }],
      [1.42, (T, p) => { T.shake = 11; p.sound('cannon'); T.splash(p.cx - 260 * p.k, p.b - 6, 18, 620, 0.8); }],
      [1.68, (T, p) => { T.shake = 13; p.sound('cannon'); T.splash(p.cx + 20, p.b - 6, 24, 720, 1); }],
    ],
    far(T, { t, cx, b, k, W }) {
      const tall = Math.min(b - 70, 430) * 1.06;
      const up = during(t, 0.35, 1.2, back);
      const w = (tall * 520) / 420;
      flag(T, cx - Math.min(W * 0.36, w * 1.02), b + 34 - tall + (1 - up) * (tall + 120), w, tall);
    },
    mid(T, { t, cx, b, k, W }) {
      const ship = T.cutout('pirate', 455, 442, (g) => {
        g.drawImage(T.pics.ship, 0, 0, 455, 442);
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(38, 30, 34, 0.42)';
        g.fillRect(0, 0, 455, 442);
        g.globalCompositeOperation = 'source-over';
        g.save(); // the ship is drawn back to front, so the skull has to be as well
        g.translate(265, 0);
        g.scale(-1, 1);
        g.drawImage(withEdge(T.pics.roger, 130, 105, T.scale, 4).canvas, 0, 0, 87, 71);
        g.restore();
      });
      const x = mix(W + 330, cx + Math.min(W * 0.24, 330 * k + 60), during(t, 0, 1.15, out));
      const kick = [1.2, 1.42, 1.68].reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 7) : 0), 0);
      T.piece(ship.canvas, x + kick * 14, b - 6 + Math.sin(T.time * 1.8) * 8, 455 * k, 442 * k, { flip: -1, turn: Math.sin(T.time * 1.4) * 0.05 + kick * 0.05, pivot: [0.44, 0.9] });
      puffs(T, [[x - 190 * k, b - 78 * k, 0.9, 1.2], [x - 150 * k, b - 60 * k, 1.1, 1.42], [x - 200 * k, b - 66 * k, 1.25, 1.68]], t);
    },
  },

  bottle: {
    rough: 0, clouds: 0.25,
    at: [[1.05, (T, p) => T.splash(p.cx, p.b - 20, 22, 560, 0.9)]],
    far(T, { t, cx, b, k, W }) {
      sun(T, cx + W * 0.27, mix(b + 190, b - 235 * k, during(t, 0, 1.4, out)), 74 * k);
    },
    mid(T, { t, b, k, W }) {
      leap(T, 'whale', { t: ((t + 3.6) % 9) / 1.9, from: W * 0.3, to: W * 0.1, y: b + 60, high: 270 * k, size: 1.15 * k });
    },
    near(T, { t, cx, b, k }) {
      // it skips in over the waves, then bobs
      const go = during(t, 0.05, 1.05, (x) => x);
      const hop = Math.abs(Math.cos(go * Math.PI * 2.5)) * (1 - go) * 190;
      const sheet = T.cutout('bottle', 520, 340);
      const size = 1.12 * k;
      T.piece(sheet.canvas, mix(-340, cx, go), b - 168 * k - hop + Math.sin(T.time * 1.7) * 9, sheet.w * size, sheet.h * size, { turn: -0.3 + (go - 1) * 5 + Math.sin(T.time * 1.3) * 0.1, pivot: [0.49, 0.5] });
    },
  },

  dare: {
    rough: 0.12, clouds: 0.5,
    at: [[2.35, (T, p) => p.sound('creak')]],
    mid(T, { t, cx, b, W }) {
      const { time } = T;
      const q = clamp((b - 60) / 262, 0.8, 1.5);
      const x0 = Math.min(-34 * q, cx - 420 * q) - (1 - during(t, 0, 0.75, back)) * 460 * q;
      const y0 = b + 44 - 290 * q + Math.sin(time * 1.2) * 4;
      const hull = T.cutout('plank', 430, 290);
      // more of the ship, out to the edge of the window
      const { g } = T;
      g.fillStyle = '#b98f5a';
      if (x0 > 0) g.fillRect(-60, y0 + 46 * q, x0 + 70 * q, 290 * q);
      g.drawImage(hull.canvas, x0 - 8, y0 - 8, hull.w * q, hull.h * q);

      // the serpent has noticed
      const up = during(t, 0.9, 1.6, back);
      T.piece(T.pics.serpent, cx + Math.min(W * 0.33, 430 * q), b + 66 + (1 - up) * 340 + Math.sin(time * 1.6) * 8, 330 * q, 196 * q, { turn: Math.sin(time * 1.1) * 0.05 });

      // two boots walk out to the end, and stop
      const boot = T.cutout('boot', 90, 100);
      const sag = (x) => 112 + (x - 52) * 0.07 + ((x - 52) / 366) ** 2 * 14;
      const stride = clamp((t - 0.75) / 1.6) * 5;
      for (const i of [0, 1]) {
        const steps = clamp((stride - i * 0.5), 0, 4.5);
        const whole = Math.floor(steps);
        const part = steps - whole;
        const x = 158 + i * 52 + (whole + inOut(part)) * 32;
        const shiver = t > 2.4 && !T.calm ? Math.sin(time * 46 + i * 2) * 1.6 : 0;
        g.drawImage(boot.canvas, x0 + (x - 12 + shiver) * q, y0 + (sag(x + 22) - 76 - Math.sin(part * Math.PI) * 20) * q, boot.w * q, boot.h * q);
      }
    },
    near(T, { t, cx, b, W }) {
      const fin = T.cutout('fin', 140, 106);
      for (const [i, wide, speed, size, y] of [[0, 0.3, 0.8, 1, -34], [1, 0.2, -1.05, 0.72, -62], [2, 0.36, 0.62, 0.6, -78]]) {
        const a = T.time * speed + i * 2.2;
        const up = during(t, 0.6 + i * 0.25, 1.2 + i * 0.25, back);
        const go = -Math.sin(a) * Math.sign(speed);
        T.piece(fin.canvas, cx + 60 + Math.cos(a) * W * wide, b + y + 60 + (1 - up) * 130 + Math.sin(a * 2) * 7, fin.w * size, fin.h * size, { flip: clamp(go * 4, -1, 1), turn: Math.sin(a * 3) * 0.04 });
      }
    },
  },

  gamble: {
    rough: 0.2, clouds: 0.7,
    at: [
      [0.12, (T, p) => { T.splash(p.cx, p.b, 20, 700, 0.9); p.sound('splash'); }],
      [1.2, (T, p) => { T.splash(p.cx - 170 * p.k, p.b - 20, 16, 520, 0.7); p.sound('knock'); }],
      [1.36, (T, p) => { T.splash(p.cx + 170 * p.k, p.b - 20, 16, 520, 0.7); p.sound('knock'); }],
    ],
    mid(T, { t, b, k, W }) {
      leap(T, 'whale', { t: ((t + 5.4) % 8) / 1.9, from: W * 0.24, to: W * 0.06, y: b + 60, high: 250 * k, size: k });
      const bob = during(t, 0.7, 1.4, back);
      T.piece(T.pics.serpent, W * 0.87, b + 46 + (1 - bob) * 260 + Math.sin(T.time * 1.5) * 8, 250 * k, 149 * k, { turn: Math.sin(T.time) * 0.06 });
    },
    near(T, { t, cx, b, k }) {
      for (const [m, start] of [[-1, 0.1], [1, 0.26]]) {
        const fly = clamp((t - start) / 1.1);
        const size = 236 * k;
        const rest = b - 84 * k + Math.sin(T.time * 1.6 + m) * 8;
        const y = fly < 1 ? mix(b + 260, rest, fly) - Math.sin(fly * Math.PI) * 300 * k : rest;
        const turn = fly < 1 ? m * (1 - fly) * 9 : Math.sin(T.time * 1.1 + m) * 0.09;
        const face = fly < 1 ? (Math.floor(t * 9) + (m > 0 ? 1 : 0)) % 2 : m > 0 ? 1 : 0;
        const die = T.cutout(face ? 'die2' : 'die1', 220, 220);
        T.piece(die.canvas, cx + m * mix(40, 170, fly) * k, y, size, size, { turn: turn + m * 0.12, pivot: [0.5, 0.5] });
      }
    },
  },

  // The Last Voyage: home is a long way off
  voyage: {
    rough: 0.85, clouds: 1,
    at: [[0.5, (T, p) => p.sound('splash')]],
    mid(T, { t, cx, b, k, W }) {
      const { time } = T;
      for (const m of [1, -1]) {
        const up = during(t, 0.5, 1.4, back);
        T.drawArm(`far${m}`, { ...mirrored(m, { length: 520, width: 74, lean: -0.25, bend: 0.35, curl: 5.2, curlFrom: 0.46 }), x: cx - m * W * 0.4, y: b + 190 + (1 - up) * 560, sway: Math.sin(time * 1.4 + m) * 0.45 });
      }
      const s = Math.min(1, (b - 60) / 400);
      T.piece(T.pics.ship, mix(-300, cx, during(t, 0, 1.6, out)) + Math.sin(time * 0.5) * 40, b + 6 + Math.sin(time * 1.7) * 14, 455 * s, 442 * s, { turn: Math.sin(time * 1.4) * 0.13, pivot: [0.44, 0.9] });
    },
  },

  // Solo: the voyage. `view.ship` is how far along (0 to 1), `view.gap` how far behind the Kraken is, in stops' worth.
  sail: {
    rough: (v) => clamp(0.55 - v.gap / 60), clouds: (v) => clamp(0.9 - v.gap / 50, 0.2, 1),
    at: [],
    far(T, { b, k, W, sail: s }) {
      // the port comes over the horizon near the end
      const near = clamp((s.ship - 0.72) / 0.28);
      if (near <= 0) return;
      const { g } = T;
      const x = mix(W + 60, W * 0.8, out(near));
      const y = b - 40;
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      const hill = () => { g.beginPath(); g.moveTo(-260, 60); g.bezierCurveTo(-200, -40, -120, -70, -30, -74); g.bezierCurveTo(60, -78, 150, -60, 300, 40); g.lineTo(300, 90); g.lineTo(-260, 90); g.closePath(); };
      g.lineJoin = 'round';
      g.strokeStyle = EDGE;
      g.lineWidth = 16;
      hill();
      g.stroke();
      g.fillStyle = '#cdbb92';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.fill();
      g.stroke();
      g.lineWidth = 1.6;
      for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-190 + i * 44, -30 + Math.abs(i - 4) * 9); g.lineTo(-176 + i * 44, -6 + Math.abs(i - 4) * 9); g.stroke(); }
      // a little fort, and a flag that means home
      g.fillStyle = EDGE;
      for (const [hx, w, h] of [[-70, 46, 40], [-18, 62, 52], [50, 40, 34]]) { g.fillRect(hx, -70 - h, w, h + 6); g.strokeRect(hx, -70 - h, w, h + 6); g.beginPath(); g.moveTo(hx - 4, -70 - h); g.lineTo(hx + w / 2, -96 - h); g.lineTo(hx + w + 4, -70 - h); g.closePath(); g.fillStyle = '#a21f24'; g.fill(); g.stroke(); g.fillStyle = EDGE; }
      g.beginPath(); g.moveTo(13, -122); g.lineTo(13, -200); g.stroke();
      g.fillStyle = '#1d4c5c';
      g.beginPath(); g.moveTo(13, -200); g.quadraticCurveTo(40, -194 + Math.sin(T.time * 4) * 4, 64, -198); g.lineTo(62, -176); g.quadraticCurveTo(40, -174 + Math.sin(T.time * 4 + 1) * 4, 13, -178); g.closePath(); g.fill(); g.stroke();
      g.restore();
    },
    mid(T, { b, k, W, sail: s }) {
      const { time } = T;
      const x = W * 0.46;
      // the Kraken: further back is smaller and lower; close behind, its arms come up
      const gap = clamp(s.gap / 40);
      const close = clamp(1 - s.gap / 14);
      const hx = x - mix(240, W * 0.4, gap) * k;
      const size = mix(0.62, 0.34, gap) * k;
      T.drawHead(hx, b - 150 * size - 30 * close + Math.sin(time * 1.3) * 6, size, { mad: close > 0.3 ? 1 : 0.5, gaze: [1, -0.2] });
      if (close > 0.02) {
        for (const m of [1, -1]) {
          T.drawArm(`chase${m}`, { ...mirrored(-m, { length: 380, width: 52, lean: -0.3 + m * 0.25, bend: 0.3, curl: 5, curlFrom: 0.45 }), x: hx + m * 90 * k + 40, y: b + 110 + (1 - close) * 400, sway: Math.sin(time * 1.6 + m) * 0.4 });
        }
      }
      const full = s.full ? 1 : 0;
      T.piece(T.pics.ship, x, b + 8 + Math.sin(time * 1.9) * 8, 455 * k, 442 * k, { turn: Math.sin(time * 1.5) * 0.05 - full * 0.05 - (s.moving ?? 0) * 0.04, pivot: [0.44, 0.9] });
    },
  },

  // Final scores: safe in harbour
  home: {
    rough: 0, clouds: 0.3, fixed: 660,
    at: [],
    far(T, { t, b, W }) {
      sun(T, W * 0.1, mix(b + 200, 210, during(t, 0.1, 1.6, out)), 78);
    },
    mid(T, { t, b, W }) {
      const { time } = T;
      leap(T, 'whale', { t: ((t + 6) % 9) / 2, from: W * 0.5, to: W * 0.36, y: b + 60, high: 300, size: 1.1 });
      T.piece(T.pics.ship, mix(-300, W * 0.25, during(t, 0, 1.8, out)), b + 8 + Math.sin(time * 1.5) * 7, 540, 524, { turn: Math.sin(time * 1.2) * 0.035, pivot: [0.44, 0.88] });
    },
    near(T, { t, b, W }) {
      T.piece(T.pics.serpent, W * 0.09, b + 66 + (1 - during(t, 1, 1.7, back)) * 260 + Math.sin(T.time * 1.7) * 8, 230, 137, { flip: -1, turn: Math.sin(T.time * 1.2) * 0.06 });
    },
    // flags and paper, thrown from the rigging
    last(T, { t, W }) {
      if (T.calm || t > 11) return;
      const { g } = T;
      g.strokeStyle = INK;
      g.lineWidth = 1.2;
      for (let i = 0; i < 70; i++) {
        const age = t - 0.5 - (i % 14) * 0.16;
        if (age < 0) continue;
        const y = -40 + age * (120 + ((i * 37) % 90));
        if (y > H) continue;
        g.save();
        g.translate(((i * 211) % 1000) / 1000 * W + Math.sin(age * 2 + i) * 26, y);
        g.rotate(age * 2 + i);
        g.scale(1, Math.cos(age * 5 + i));
        g.fillStyle = ['#a21f24', '#d9ae62', '#9dbfc3', EDGE, '#1d4c5c'][i % 5];
        g.fillRect(-9, -6, 18, 12);
        g.strokeRect(-9, -6, 18, 12);
        g.restore();
      }
    },
  },
};

// ------------------------------------------------------------------ The two stages

export function createWorld(backCanvas, frontCanvas, { calm = false, sound = () => {} } = {}) {
  let view = { name: 'board' };
  let t = 0;
  let fired = 0;
  let room = 420; // how far down the window the page leaves free for a scene
  let shown = false;
  const now = { tops: [...LOW], rough: 0, clouds: 0, loose: 0 };
  const sail = { ship: 0, gap: 30, full: false, moving: 0 }; // the voyage, eased toward what game asks for
  let boat = 0.2;

  const place = () => {
    const b = now.b;
    return { t, b, k: clamp((b - 70) / 400, 0.5, 1.15), cx: T.W / 2, W: T.W, worth: view.worth, sound, sail };
  };
  const wanted = () => {
    const scene = SCENES[view.name];
    if (!scene) return { tops: LOW, rough: view.storm ? 1 : view.loose ? 0.4 : 0, clouds: view.storm ? 1 : view.name === 'setup' ? 0.45 : view.loose ? 0.8 : 0.15, loose: view.loose ? 1 : 0, b: LOW[2] };
    const b = scene.fixed ?? clamp(room, 250, 640);
    const pick = (v) => (typeof v === 'function' ? v(view) : v);
    return { tops: [b - 74, b - 42, b - 4, Math.min(806, b + 190)], rough: pick(scene.rough), clouds: pick(scene.clouds), loose: 0, b };
  };
  function settle(amount) {
    const to = wanted();
    for (const i of [0, 1, 2, 3]) now.tops[i] = mix(now.tops[i], to.tops[i], amount);
    for (const key of ['rough', 'clouds', 'loose']) now[key] = mix(now[key], to[key], amount);
    now.b = mix(now.b ?? to.b, to.b, amount);
    if (view.ship != null) {
      const before = sail.ship;
      sail.ship = mix(sail.ship, view.ship, amount * 0.45);
      sail.gap = mix(sail.gap, view.gap, amount * 0.45);
      sail.moving = clamp((sail.ship - before) * 400);
      sail.full = view.full;
    }
  }

  function step(_, dt) {
    t += dt;
    settle(Math.min(1, dt * 3.2));
    boat += dt * 0.012;
    if (boat > 1.12) boat = -0.12;
    const at = SCENES[view.name]?.at ?? [];
    while (fired < at.length && t >= at[fired][0]) at[fired++][1](T, place());
  }

  // Small lives that go on under the board
  function shallows() {
    const { W, time, pics } = T;
    const [far, near] = now.tops;
    if (now.loose < 0.3) {
      leap(T, 'whale', { t: (time % 23) / 4, from: W * 0.93, to: W * 0.82, y: near + 34, high: 66, size: 0.44 });
      const s = ((time + 11) % 27) / 9;
      if (s < 1) T.piece(pics.serpent, W * mix(0.4, 0.2, s), near + 44 - Math.sin(s * Math.PI) * 46 + Math.sin(time * 3) * 3, 100, 60, { turn: Math.sin(time * 2) * 0.06 });
    }
    T.drawSea(0, far, now.rough, true);
    const flees = now.loose * Math.sin(time * 9) * 0.03;
    if (view.pirates) T.piece(T.pics.ship, W * boat, near + 30 + Math.sin(time * 1.4) * 4, 108, 105, { turn: Math.sin(time * 1.1) * 0.05 });
    else T.piece(pics.boat, W * boat, near + 24 + Math.sin(time * 1.4) * 4, 66, 73, { turn: Math.sin(time * 1.1) * 0.06 + flees });
  }

  function draw() {
    const { g, W, time } = T;
    const scene = SCENES[view.name];
    const p = place();
    T.drawBackdrop(now.rough * 0.85);
    T.drawClouds(now.clouds);
    if (scene) {
      scene.far?.(T, p);
      T.drawSea(0, now.tops[0], now.rough, true);
      T.drawSea(1, now.tops[1], now.rough, true);
      scene.mid?.(T, p);
    } else {
      shallows();
      T.drawSea(1, now.tops[1], now.rough, true);
      // the Kraken is loose: its arms wait on both sides of the board
      if (now.loose > 0.02) {
        for (const m of [1, -1]) {
          T.drawArm('loose', { ...mirrored(-m, { length: 820, width: 76, lean: 0.02, bend: -0.1, curl: 4.4, curlFrom: 0.62 }), x: W / 2 - m * (W / 2 - 22), y: 900 + (1 - now.loose) * 860, sway: Math.sin(time * 1.2 + m) * 0.14, floor: 910 });
        }
      }
    }
    T.drawSplashes();
    T.drawSea(2, now.tops[2], now.rough, true);
    scene?.near?.(T, p);
    T.drawSea(3, now.tops[3], now.rough, true);
    scene?.last?.(T, p);
  }

  const T = createTheatre(backCanvas, {
    calm,
    pictures: { roger: rogerUrl, bottle: bottleUrl, plank: plankUrl, boot: bootUrl, fin: finUrl, die1: die1Url, die2: die2Url },
    draw, step, autoplay: false, fps: 30,
    ready: () => { T.calm = calm; if (shown) wake(); },
  });

  function wake() {
    if (calm) { settle(1); t = 30; fired = 99; T.paint(); } else T.play();
  }

  // ---------------------------------------------------------------- In front

  const acts = []; // whatever is going on in front of the page
  let idle = true;

  const F = createTheatre(frontCanvas, {
    calm, autoplay: false,
    step: (_, dt) => { for (const a of acts) a.t += dt; },
    draw: () => {
      const { g, W } = F;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
      g.restore();
      for (const a of [...acts]) {
        while (a.at?.length && a.t >= a.at[0][0]) a.at.shift()[1]();
        if (a.t < a.dur) a.draw(a.t, W);
        else acts.splice(acts.indexOf(a), 1);
      }
      F.drawSplashes();
      if (!acts.length && !F.wet) { idle = true; F.pause(); frontCanvas.hidden = true; }
    },
  });

  function act(a) {
    if (calm || !F.pics) { for (const [, run] of a.at ?? []) run(); return; }
    acts.push({ t: 0, ...a });
    if (idle) { idle = false; frontCanvas.hidden = false; }
    F.play();
  }
  const wakeFront = () => { if (!calm && F.pics) { idle = false; frontCanvas.hidden = false; F.play(); } };

  /**
   * Waves roll up from the bottom edge, one sheet behind another, and drop away again.
   * `to` is how much of the window they cover: over 1 hides everything, and `peak` runs while it is hidden.
   */
  function surge({ to = 0.4, up = 0.42, hold = 0.06, down = 0.5, peak } = {}) {
    const lag = 0.06;
    const top = up + lag * 3;
    const rise = H * to * (to > 1 ? 1.12 : 1);
    act({
      dur: top + hold + down + lag * 3,
      at: [[top, () => peak?.()]],
      draw(s) {
        for (const i of [0, 1, 2, 3]) {
          const come = during(s, lag * i, up + lag * i, out);
          const go = during(s, top + hold + lag * (3 - i), top + hold + down + lag * (3 - i), deep);
          const lift = come * (1 - go);
          if (lift > 0.003) F.drawSea(i, mix(H + 12, H - rise + i * (to > 1 ? 50 : 34 + to * 50), lift), 1, true);
        }
      },
    });
  }

  // The Kraken takes the board itself, shakes it, and pulls it under. Times in seconds.
  function grab({ jolt, pull, peak }) {
    const CUES = { jolt: 0.95, pull: 1.45, gone: 2 };
    const arms = [
      { m: 1, x: -0.4, at: 0, length: 900, width: 92, lean: 0.02 },
      { m: -1, x: 0.41, at: 0.14, length: 880, width: 90, lean: 0 },
      { m: 1, x: -0.19, at: 0.24, length: 700, width: 80, lean: 0.12 },
      { m: -1, x: 0.17, at: 0.32, length: 660, width: 78, lean: 0.16 },
    ];
    act({
      dur: 2.9,
      at: [
        [CUES.jolt, () => { sound('grab'); F.shake = 12; jolt(); F.splash(F.W * 0.3, 860, 10, 420, 0.5); }],
        [CUES.pull, pull],
        [CUES.gone - 0.12, () => { sound('splash'); F.splash(F.W / 2, 850, 46, 950, 1.9); }],
        [CUES.gone + 0.2, peak],
      ],
      draw(s, W) {
        const gone = during(s, CUES.pull, CUES.gone, deep) * 1000;
        const grip = during(s, CUES.jolt - 0.25, CUES.jolt + 0.1, back);
        for (const [i, a] of arms.entries()) {
          if (s > CUES.gone) break;
          const come = during(s, a.at, a.at + 0.6, back);
          const loom = { length: a.length, width: a.width, lean: a.lean - 0.34, bend: 0.3, curl: 4.6, curlFrom: 0.52 };
          const hold = { length: a.length, width: a.width, lean: a.lean, bend: 0.75, curl: 4.8, curlFrom: 0.5 };
          F.drawArm(`grab${i}`, { ...mirrored(a.m, mixArm(loom, hold, grip)), x: W / 2 + a.x * W, y: 930 + (1 - come) * 980 + gone, sway: Math.sin(F.time * 3 + i) * mix(0.4, 0.08, clamp(grip)), floor: 960 });
        }
        // the sea boils over, high enough to hide the change of scene
        const come = during(s, 0.1, 0.7, out) * 0.1 + during(s, CUES.gone - 0.2, CUES.gone + 0.2, out) * 1.02;
        const lift = come * (1 - during(s, CUES.gone + 0.28, 2.8, deep));
        for (const i of [0, 1, 2, 3]) F.drawSea(i, mix(H + 12, i * 46 - 90, lift), 1, true);
      },
    });
  }

  // The Ghost Ship goes by, with its fog
  function ghost(seconds) {
    act({
      dur: seconds,
      at: [[0, () => F.cutout('ghost', 455, 442, (g) => {
        g.drawImage(F.pics.ship, 0, 0, 455, 442);
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(206, 226, 224, 0.74)';
        g.fillRect(0, 0, 455, 442);
      })]],
      draw(s, W) {
        const { g } = F;
        const u = s / seconds;
        const there = Math.min(1, Math.sin(u * Math.PI) * 2.2);
        const sail = F.cutout('ghost', 455, 442);
        g.fillStyle = `rgba(24, 52, 66, ${0.34 * there})`;
        g.fillRect(0, 0, W, H);
        const fog = (list) => {
          for (const [i, y, size, speed, from] of list) {
            const c = F.sheets.clouds[i];
            g.globalAlpha = 0.5 * there;
            g.drawImage(c.canvas, mix(from, from + speed, u) * W - 240 * size, y, c.w * size, c.h * size);
          }
          g.globalAlpha = 1;
        };
        fog([[0, 430, 1.7, 0.3, 0.02], [1, 470, 1.9, 0.26, 0.6]]);
        g.globalAlpha = 0.9;
        F.piece(sail.canvas, mix(-320, W + 320, u), 742 + Math.sin(s * 2.2) * 16, 590, 573, { turn: Math.sin(s * 1.7) * 0.07, pivot: [0.44, 0.9] });
        g.globalAlpha = 1;
        fog([[1, 560, 1.8, -0.3, 0.3], [0, 590, 2, -0.24, 0.98]]);
        for (const i of [0, 1, 2]) F.drawSea(i, mix(H + 12, 700 + i * 52, there), 1, true);
      },
    });
  }

  return {
    /** Show the scenery for a screen. Asking again for the same one changes nothing. */
    show(next) {
      shown = true;
      backCanvas.hidden = false;
      const same = next.name === view.name && next.key === view.key;
      const boarding = next.name === 'sail' && view.name !== 'sail';
      view = next;
      const scene = SCENES[next.name];
      T.fps = scene ? 60 : 30;
      if (boarding) { sail.ship = next.ship; sail.gap = next.gap; }
      if (!same && scene && (next.name !== 'sail' || boarding)) {
        // a new scene starts with its water already there: a wave is covering the change
        t = 0;
        fired = 0;
        T.dry();
        settle(1);
      }
      if (T.pics) wake();
    },
    /** Away, while the title screen plays on its own stage. */
    hide() { shown = false; T.pause(); backCanvas.hidden = true; },
    /** Where the page begins, in pixels from the top of the window. */
    room(px) {
      room = (px / window.innerHeight) * H;
      if (t < 0.1) settle(1);
      if (calm && T.pics) wake();
    },
    surge, grab, ghost,
    splash(px, py, size = 1) {
      if (calm || !F.pics) return;
      wakeFront();
      F.splash((px / window.innerWidth) * F.W, (py / window.innerHeight) * H, Math.round(18 * size), 420 * size + 160, 0.6 * size);
    },
    /** For checking by hand. */
    back: T,
    front: F,
  };
}
