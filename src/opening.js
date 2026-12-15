// The opening, behind the title screen. It is played on the paper theatre in theatre.js.
//
//   sailing  The ship potters about in front of Champlain's map until somebody clicks.
//   attack   The Kraken takes it. Times are in CUES, in seconds after the click.
//   title    The arms come back up holding the ship's sail, with the name of the game on it. Runs for ever.

import { createTheatre, sheetOf, mirrored, mixArm, clamp, mix, during, out, back, H, INK, EDGE } from './theatre.js';

const CUES = { arms: 1.1, grab: 2.9, lift: 3.5, plunge: 4.5, splash: 4.95, sunk: 5.5, rise: 6.5, title: 8.2 };
const SEA = [556, 596, 652, 734]; // the top of each sheet of sea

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

// x is measured from the ship. `loom` is the arm rearing up, `grip` is the arm round the ship.
const GRABBERS = [
  { m: 1, x: -262, at: 0, behind: true, loom: { length: 660, width: 78, lean: -0.3, bend: 0.5, curl: 4.4, curlFrom: 0.5 }, grip: { length: 660, width: 78, lean: 0, bend: 1.15, curl: 4.6, curlFrom: 0.5 } },
  { m: -1, x: 282, at: 0.25, behind: true, loom: { length: 610, width: 74, lean: -0.3, bend: 0.45, curl: 4.8, curlFrom: 0.48 }, grip: { length: 610, width: 74, lean: 0.05, bend: 1.2, curl: 4.6, curlFrom: 0.5 } },
  { m: 1, x: -200, at: 0.5, loom: { length: 520, width: 72, lean: -0.5, bend: 0.2, curl: 5.5, curlFrom: 0.45 }, grip: { length: 560, width: 72, lean: 0.3, bend: 1.1, curl: 4.2, curlFrom: 0.5 } },
  { m: -1, x: 190, at: 0.7, loom: { length: 470, width: 66, lean: -0.5, bend: 0.2, curl: 5.5, curlFrom: 0.45 }, grip: { length: 500, width: 66, lean: 0.55, bend: 0.9, curl: 4.4, curlFrom: 0.45 } },
];

export function createOpening(canvas, { calm = false, startAtTitle = false, onCue = () => {} } = {}) {
  let cue = startAtTitle ? CUES.title + 5 : null; // since the click, or null while the ship is still sailing
  let from = null; // where the ship was at the click
  let boatX = 0.62;
  let sail = null;
  const fired = new Set(startAtTitle ? Object.keys(CUES) : []);

  const sailSize = () => {
    const w = Math.min(1060, T.W * 0.8);
    return [w, w * 0.345];
  };

  // ---------------------------------------------------------------- What happens

  const water = { ship: 668, title: 660 };
  const storm = () => {
    if (cue == null) return 0;
    return during(cue, 0.1, 1.6) - 0.66 * during(cue, CUES.rise, CUES.title);
  };
  const shipAt = () => {
    const a = T.time * 0.3 - 1.1;
    return { x: T.W * (0.5 + 0.3 * Math.sin(a)), face: clamp(Math.cos(a) * 5, -1, 1) };
  };

  const events = {
    arms: () => onCue('arms'),
    grab: () => { T.shake = 14; onCue('grab'); },
    lift: () => T.splash(T.W / 2, water.ship, 12, 420, 0.7),
    splash: () => { T.shake = 22; T.splash(T.W / 2, water.ship + 10, 46, 900, 1.5); onCue('splash'); },
    rise: () => { T.splash(T.W / 2 - sailSize()[0] * 0.3, water.title, 16, 620, 0.8); T.splash(T.W / 2 + sailSize()[0] * 0.3, water.title, 16, 620, 0.8); onCue('rise'); },
    title: () => onCue('title'),
  };

  function step(_, dt) {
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
  }

  // ---------------------------------------------------------------- Drawing it

  function drawSail(x, y, turn) {
    const { g, time } = T;
    const [w, h] = sailSize();
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    const folds = calm ? 1 : 60;
    const { canvas: art } = sail;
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

  function draw() {
    const { g, W, time } = T;
    const c = cue ?? -1;
    const rough = storm();
    const cx = W / 2;

    T.drawBackdrop(rough);
    T.drawClouds(c < 0 ? 0 : during(c, 0, 1.7, out) - 0.4 * during(c, CUES.rise, CUES.title));

    // Far water: a whale, a sea serpent and the little boat
    const whale = (time % 19) / 5.5;
    if (whale < 1 && (c < 0 || c > CUES.title)) {
      T.piece(T.pics.whale, W * mix(0.94, 0.8, whale), 690 - Math.sin(whale * Math.PI) * 130, 250, 111, { turn: mix(0.35, -0.35, whale) });
    }
    const serpent = ((time + 9) % 19) / 7;
    if (serpent < 1 && (c < 0 || c > CUES.title)) {
      T.piece(T.pics.serpent, W * mix(0.22, 0.06, serpent), 672 - Math.sin(serpent * Math.PI) * 96 + Math.sin(time * 4) * 4, 190, 113, { turn: Math.sin(time * 2) * 0.06 });
    }
    T.drawSea(0, SEA[0], rough);
    T.piece(T.pics.boat, W * boatX, 622 + Math.sin(time * 1.4) * 6, 136, 150, { turn: Math.sin(time * 1.1) * 0.06 + (c > CUES.arms && c < CUES.rise ? 0.12 : 0) });
    T.drawSea(1, SEA[1], rough);

    const sinking = during(c, CUES.plunge, CUES.sunk, (t) => t * t);
    const lift = during(c, CUES.lift, CUES.plunge - 0.15, out);
    const pull = sinking * 760 - lift * 96;
    const afloat = c < CUES.sunk;
    const gripped = during(c, CUES.grab - 0.28, CUES.grab + 0.12, back);

    if (c >= CUES.arms && c < CUES.sunk + 0.1) {
      // The head comes up beside the ship, to enjoy it
      const up = during(c, CUES.arms + 0.5, CUES.grab - 0.3, back) - during(c, CUES.plunge, CUES.sunk);
      T.drawHead(cx + Math.min(430, W * 0.33), 920 - up * 500, 1.05, { mad: 1, gaze: [-0.9, -0.25] });
    }

    const grabbers = (behind) => {
      if (c < CUES.arms || !afloat) return;
      for (const a of GRABBERS.filter((arm) => !!arm.behind === behind)) {
        const up = during(c, CUES.arms + a.at, CUES.arms + a.at + 0.75, back);
        const pose = mixArm(a.loom, a.grip, gripped);
        T.drawArm(`grab${a.x}`, {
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
      T.piece(T.pics.ship, x, water.ship + bob + pull, w, h, { turn: turn * Math.sign(face || 1), flip: face, pivot: [0.44, 0.88] });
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
      T.drawHead(cx, mix(760, 366, headUp) + Math.sin(time * 1.2 + 1) * 5, 1, {
        mad: 0.45 + 0.55 * (Math.sin(time * 0.7) > 0.6 ? 1 : 0),
        blink: settled > 0 && nap < 0.24 && !calm ? Math.sin((nap / 0.24) * Math.PI) : 0,
      });
      // two smaller arms that wave beside the head
      for (const m of [1, -1]) {
        const wave = during(c, CUES.rise + 0.9 + (m > 0 ? 0 : 0.2), CUES.title + 0.4, back);
        T.drawArm('small', { ...mirrored(-m, { length: 330, width: 54, lean: -0.5, bend: 0.25, curl: 6.4, curlFrom: 0.4 }), x: cx + m * 196, y: 780 + (1 - wave) * 330, sway: Math.sin(time * 1.7 + m * 2) * 0.5 });
      }
      drawSail(cx, yard, turn);
      T.drawArm('holder', holder(1));
      T.drawArm('holder', holder(-1));
    }

    T.drawSea(2, SEA[2], rough);
    T.drawSplashes();
    T.drawSea(3, SEA[3], rough);
    if (rough > 0) { g.fillStyle = `rgba(20, 40, 54, ${0.2 * rough})`; g.fillRect(-40, -40, W + 80, H + 80); }
  }

  const T = createTheatre(canvas, { calm, draw, step, fitted: () => { sail = sailSheet(T.scale, ...sailSize()); } });

  return {
    /** The first click wakes the Kraken. A second one skips to the title. */
    begin() {
      if (cue == null) { from = shipAt(); cue = 0; onCue('begin'); }
    },
    skip() {
      if (cue != null && cue >= CUES.title) return;
      for (const name of Object.keys(CUES)) fired.add(name);
      cue = CUES.title + 0.5;
      T.dry();
      T.paint();
      onCue('title');
    },
    get started() { return cue != null; },
    get done() { return cue != null && cue >= CUES.title; },
    run: T.run,
    stop: T.stop,
  };
}
