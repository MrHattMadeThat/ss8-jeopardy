// Draws the surprise pictures in src/img: kraken, tentacle, jolly-roger, bottle, plank, dice, seal, seal-blank.
// Ink lines with hatching and a flat wash, to sit beside the ship and whale from Champlain's 1613 map.
// Every ink line is a thin filled shape, so it can swell and thin out like a cut in a copper plate.
// The opening uses kraken-head and kraken-brow. Its moving arms are drawn live in src/opening.js.
// Run: node scripts/draw-monsters.mjs
import { writeFileSync } from 'node:fs';

const INK = '#261b12';
const PAPER = '#f4ebd6';
const SEA = '#a9c6c9';
const SEA_DEEP = '#6d9aa3';
const WAX = '#a21f24';
const WAX_DARK = '#711317';
const WAX_LIGHT = '#c9484a';
const WAX_SHINE = '#d9696a';
const WOOD = '#b98f5a';
const WOOD_LIGHT = '#d9b884';
const CORK = '#c49a62';
const BONE = '#e7d9bc';
const BONE_DARK = '#cdbb95';

// ================================================================ Tools

// The same picture every time the script runs. Each picture starts its own count, so one can change alone.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + rand() * (b - a);
const range = (count, f) => Array.from({ length: count }, (_, i) => f(i));
const mix = (a, b, t) => a + (b - a) * t;

const round1 = (v) => Math.round(v * 10) / 10;
const n = (v) => String(round1(v)).replace(/^(-?)0\./, '$1.');
// Drops points that a straight line would pass within a hair of (Douglas-Peucker), to keep the files small.
let slack = 0.22;
function thin(pts) {
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let worst = slack;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const off = len < 0.01 ? Math.hypot(x - a[0], y - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / len;
    if (off > worst) [far, worst] = [i, off];
  }
  return far ? [...thin(pts.slice(0, far + 1)).slice(0, -1), ...thin(pts.slice(far))] : [a, b];
}
// A joined line as an SVG path, in short steps from point to point to keep the files small.
function path(points, close = true) {
  const pts = thin(points);
  let [px, py] = pts[0].map(round1);
  const steps = pts.slice(1).map(([x, y]) => {
    const dx = round1(x - px);
    const dy = round1(y - py);
    px += dx;
    py += dy;
    return `${n(dx)} ${n(dy)}`;
  });
  return `M${n(pts[0][0])} ${n(pts[0][1])}l${steps.join(' ').replace(/ -/g, '-')}${close ? 'z' : ''}`;
}
const fill = (d, color = INK, opacity = 1) => `<path d="${d}" fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const shape = (pts, color, opacity) => fill(path(pts), color, opacity);
const group = (attrs, ...body) => `<g ${attrs}>${body.flat(9).join('')}</g>`;
const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;

function save(name, w, h, startSeed, draw, hair = 0.22, attrs = '') {
  seed = startSeed;
  slack = hair;
  const body = draw().flat(9).join('\n');
  writeFileSync(new URL(`../src/img/${name}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs} fill="none" stroke-linecap="round" stroke-linejoin="round">\n${body}\n</svg>\n`);
}

// A smooth line through a few points (Catmull-Rom).
function smooth(ctrl, { step = 7, closed = false } = {}) {
  const at = (i) => (closed ? ctrl[(i + ctrl.length) % ctrl.length] : ctrl[Math.max(0, Math.min(ctrl.length - 1, i))]);
  const out = [];
  const spans = closed ? ctrl.length : ctrl.length - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < m; k++) {
      const t = k / m;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  }
  if (!closed) out.push(ctrl[ctrl.length - 1]);
  return out;
}

// An ink line that swells and thins along its length. `from` and `to` are how fat its two ends are.
function brush(pts, w, { from = 0.25, to = 0.25, swell = 0.28, taper = 0.16 } = {}) {
  const phase = rand() * 50;
  const left = [];
  const right = [];
  let s = 0;
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (pts.length - 1);
    s += len / 2;
    const ends = Math.min(1, from + ((1 - from) * t) / taper, to + ((1 - to) * (1 - t)) / taper);
    const half = (w / 2) * ends * (1 + swell * (0.6 * Math.sin(s * 0.045 + phase) + 0.4 * Math.sin(s * 0.13 + phase * 2)));
    const nx = (-(b[1] - a[1]) / len) * half;
    const ny = ((b[0] - a[0]) / len) * half;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  return path([...left, ...right.reverse()]);
}
const inkLine = (ctrl, w, opts, step) => brush(smooth(ctrl, { step }), w, opts);
// The outline of a closed shape.
const outline = (pts, w) => brush([...pts, pts[0], pts[1]], w, { from: 1, to: 1 });

// One hatching stroke: fat where it starts, a hair where it ends, bowed to follow the form.
function flick([x0, y0], [x1, y1], bow = 0, w = 2) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const h = w / 2;
  const [mx, my] = [(x0 + x1) / 2 + nx * bow, (y0 + y1) / 2 + ny * bow];
  const [ax, ay] = [x0 + nx * h, y0 + ny * h];
  const [bx, by] = [x0 - nx * h, y0 - ny * h];
  // always drawn the same way round, so crossing strokes do not cancel out
  return (bow < 0
    ? `M${n(ax)} ${n(ay)}L${n(x1)} ${n(y1)}q${n(mx - x1)} ${n(my - y1)} ${n(bx - x1)} ${n(by - y1)}z`
    : `M${n(ax)} ${n(ay)}q${n(mx - ax)} ${n(my - ay)} ${n(x1 - ax)} ${n(y1 - ay)}L${n(bx)} ${n(by)}z`).replace(/ -/g, '-');
}
const dot = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0-${n(r * 2)} 0`;

// Many ink dots at once, as round-ended strokes of no length, sorted by size.
const dots = (list) => [...Map.groupBy(list, ([, , r]) => Math.round(r * 4) / 2)].map(([w, same]) => `<path d="${same.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join('')}" stroke="${INK}" stroke-width="${w}"/>`).join('');

// Where a shape's left and right edges are at height y.
function edges(pts, y) {
  const xs = [];
  pts.forEach(([x0, y0], i) => {
    const [x1, y1] = pts[(i + 1) % pts.length];
    if ((y0 <= y) !== (y1 <= y)) xs.push(mix(x0, x1, (y - y0) / (y1 - y0)));
  });
  return [Math.min(...xs), Math.max(...xs)];
}

// An arm that tapers along a bending line and rolls up at the tip. Suckers down one side, shading down the other.
// `bold` draws fewer, fatter marks, for a picture that is shown very small.
function tentacle({ x, y, angle, length, width, bend, curl, side = 1, curlFrom = 0.45, line = 3.4, bold = false }) {
  const stride = 4; // length of one step along the arm
  const steps = Math.round(length / stride);
  const pts = [];
  let a = angle;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x, y, w: (width * (1 - t) ** 0.8 + 4.5) / 2, nx: -Math.sin(a) * side, ny: Math.cos(a) * side });
    const roll = Math.max(0, (t - curlFrom) / (1 - curlFrom)) ** 1.2 * (2.2 / (1 - curlFrom));
    a += (bend + curl * roll) / steps;
    x += (Math.cos(a) * length) / steps;
    y += (Math.sin(a) * length) / steps;
  }
  // a point on the arm: i steps along, k from -1 (shaded edge) to 1 (sucker edge)
  const at = (i, k) => {
    const p = pts[Math.max(0, Math.min(steps, i))];
    return [p.x + p.nx * p.w * k, p.y + p.ny * p.w * k];
  };
  const edge = (k) => pts.map((_, i) => at(i, k));
  const end = [pts[steps].x * 2.1 - pts[steps - 1].x * 1.1, pts[steps].y * 2.1 - pts[steps - 1].y * 1.1];

  let marks = '';
  const spots = [];
  for (let cut = 1; cut * (bold ? 3 : 1.45) < steps - 2; cut++) {
    const i = Math.round(cut * (bold ? 3 : 1.45));
    const deep = pts[i].w;
    if (deep < 3.4) break;
    marks += flick(at(i, -0.97), at(i + Math.round(deep / (stride * 2.2)), between(-0.5, -0.05)), side * deep * -0.12, bold ? 3 : 1.7);
    if (!bold && deep > 12 && cut % 3 === 0) marks += flick(at(i + 2, -0.95), at(i - 2, -0.55), 0, 1.3);
    if (!bold && deep > 12 && cut % 3 === 1) spots.push([...at(i, between(-0.02, 0.12)), 1.2]);
  }
  const cups = [];
  for (let along = 2; along < steps - 3; ) {
    const i = Math.round(along);
    const r = Math.max(1.5, pts[i].w * (bold ? 0.36 : 0.31));
    if (bold && r < 3.2) break;
    cups.push([...at(i, 0.62), r]);
    along += Math.max(0.9, (r * 2.35 + 0.8) / stride);
  }
  return [
    shape([...edge(1), end, ...edge(-1).reverse()], SEA),
    shape([...edge(-1), ...edge(-0.42).reverse()], SEA_DEEP, 0.6),
    fill(marks), dots(spots),
    fill(brush([...edge(-1), end], line * 1.25, { from: 1, to: 0.5 }) + brush([...edge(1), end], line, { from: 1, to: 0.5 })),
    group(`fill="${PAPER}" stroke="${INK}" stroke-width="${bold ? 2.8 : 1.8}"`, cups.map(([cx, cy, r]) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`)),
    dots(cups.filter(([, , r]) => r > (bold ? 4 : 2.8)).map(([cx, cy, r]) => [cx, cy + r * 0.1, r * 0.38])),
  ];
}

// Choppy water that breaks up into loose strokes at the sides and the bottom, like the edge of an engraving.
// Returns the drawing, and y(x), the height of the surface.
function sea({ x0, x1, top, bottom, dip = 12, gap = 13 }) {
  const peaks = [x0];
  while (peaks[peaks.length - 1] < x1) peaks.push(peaks[peaks.length - 1] + between(42, 66));
  const fade = (x) => Math.max(0, Math.min(1, (x - x0) / 70, (x1 - x) / 70));
  const y = (x) => {
    const i = Math.max(0, Math.min(peaks.length - 2, peaks.findIndex((p) => p > x) - 1));
    const u = Math.max(0, Math.min(1, (x - peaks[i]) / (peaks[i + 1] - peaks[i])));
    return top + dip * (0.35 + 0.65 * fade(x)) * Math.sin(Math.PI * u) ** 0.8;
  };
  const surface = range(Math.round((x1 - x0) / 6) + 1, (i) => [x0 + i * 6, y(x0 + i * 6)]);

  // the wash: solid in the middle, with pointed tongues of water down each side and along the bottom
  const rows = Math.max(2, Math.round((bottom - top - dip) / gap));
  const inset = (r) => 10 + 75 * (r / rows) ** 1.6;
  const tongues = (edge, dir) => range(rows, (r) => {
    const yr = top + dip + r * gap;
    return [[edge + dir * (inset(r) + between(26, 44)), yr + 1], [edge + dir * (inset(r) - between(0, 16)), yr + gap * 0.5]];
  }).flat();
  const floor = [];
  for (let x = x1 - 120; x > x0 + 120; x -= between(50, 80)) floor.push([x, bottom - between(0, 3)], [x - 22, bottom - between(6, 10)]);
  const wash = [...surface.slice(2, -2), ...smooth([...tongues(x1, -1), ...floor, ...tongues(x0, 1).reverse()], { step: 10 })];

  let ink = brush(surface, 3.6, { from: 0.1, to: 0.1, swell: 0.5, taper: 0.08 });
  // lines tucked under each crest
  for (const p of peaks.filter((x) => fade(x) > 0.5)) {
    for (let k = 0; k < 3; k++) {
      const yk = top + 5 + k * 4.5;
      const reach = between(13, 20) - k * 2;
      ink += flick([p - 1, yk], [p - reach, yk + dip * 0.62], 2.5, 1.9);
      if (k < 2) ink += flick([p + 1, yk + 1], [p + reach * 0.7, yk + dip * 0.5], -2, 1.5);
    }
  }
  // rows of small waves, thinning out to the sides
  for (let r = 0; r < rows; r++) {
    const yr = top + dip + gap * (r + 0.55);
    for (let x = x0 + inset(r) * 0.8 + between(-14, 20); x < x1 - inset(r) * 0.8 - 10; ) {
      const len = between(26, 60);
      const lift = between(3, 5.5);
      const yw = yr + between(-2, 2);
      const weight = 2.3 * (0.45 + 0.55 * fade(x + len / 2));
      if (x + len > x1 - 4) break;
      ink += brush(range(10, (i) => [x + (len * i) / 9, yw - lift * 0.8 * Math.sin((i / 9) * Math.PI * 1.9 + 0.2)]), weight, { from: 0, to: 0, taper: 0.4 });
      x += len + between(8, 30);
    }
  }
  return { y, front: [shape(wash, SEA_DEEP), fill(ink)] };
}

// Foam where something breaks the surface, with rings spreading out below and a few drops thrown up.
function foam(x, y, half, drops = 0) {
  const lumps = Math.max(3, Math.round(half / 8));
  const widths = range(lumps, () => between(0.6, 1.5));
  const total = widths.reduce((a, b) => a + b);
  let left = x - half;
  const rim = widths.flatMap((part, k) => {
    const w = (half * 2 * part) / total;
    const high = w * between(0.45, 0.65) * (k === 0 || k === lumps - 1 ? 0.7 : 1);
    const lump = range(7, (i) => [left + (w / 2) * (1 - Math.cos((Math.PI * i) / 6)), y - Math.sin((Math.PI * i) / 6) * high]);
    left += w;
    return lump.slice(k ? 1 : 0);
  });
  const under = smooth([[x + half, y], [x + half * 0.5, y + 5], [x, y + 6.5], [x - half * 0.5, y + 5], [x - half, y]]);
  let ink = brush(rim, 2.5) + brush(under, 1.8, { from: 0, to: 0 });
  for (const [k, weight] of [[1.2, 2], [1.5, 1.4]]) {
    ink += inkLine([[x - half * k, y + 4], [x - half * 0.5 * k, y + 5 + 5.6 * k], [x + half * 0.15, y + 6 + 6.4 * k]], weight, { from: 0, to: 0, taper: 0.4 });
    ink += inkLine([[x + half * 0.5, y + 5 + 5.6 * k], [x + half * k, y + 4]], weight, { from: 0, to: 0, taper: 0.4 });
  }
  const spray = range(drops, (i) => {
    const dx = x + (i % 2 ? 1 : -1) * (half + between(1, 12));
    return `<path d="M${n(dx)} ${n(y - between(14, 29))}q4 6 0 8q-4-2 0-8" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/>`;
  });
  return [shape([...rim, ...under.slice(1, -1)], PAPER), fill(ink), spray];
}

// ================================================================ Pictures

const up = -Math.PI / 2;

// ---------------------------------------------------------------- the Kraken
// The head, in layers, so the opening can move its eyes and brow (src/opening.js).
function krakenHead(id) {
  const head = smooth([
    [330, 440], [330, 372], [313, 326], [307, 284], [318, 246], [315, 200], [334, 146], [380, 101], [446, 82],
    [514, 97], [562, 142], [584, 198], [581, 246], [594, 284], [588, 326], [571, 372], [572, 440],
  ]);

  // shading that wraps round the dome: long on the dark right side, short on the left
  let hatch = '';
  for (let y = 98; y < 400; y += 7) {
    const [l, r] = edges(head, y);
    const mid = (l + r) / 2;
    const half = (r - l) / 2;
    const across = (from, to) => range(4, (i) => {
      const x = mix(from, to, i / 3);
      return [x, y + 16 * ((x - mid) / half) ** 2 - 6];
    });
    hatch += brush(across(r + 14, r - half * between(0.42, 0.72)), 2.5, { from: 1, to: 0, taper: 0.8 });
    hatch += brush(across(l - 14, l + half * between(0.1, 0.26)), 1.9, { from: 1, to: 0, taper: 0.8 });
    if (y > 140) hatch += flick([r + 2, y + 14], [r - between(22, 40), y - 14], -3, 1.6);
  }
  const shadowSide = [...smooth([[600, 440], [520, 400], [546, 300], [552, 220], [536, 150], [500, 104], [456, 84]]), [456, 60], [640, 60], [640, 440]];

  // blotches and warts on the crown: x, y, size
  const crown = [[392, 138, 17], [448, 112, 11], [430, 170, 22], [372, 190, 13], [496, 150, 15], [352, 226, 10], [466, 206, 13], [404, 218, 9], [515, 200, 10], [340, 172, 7], [478, 128, 6], [452, 144, 6], [398, 172, 5], [540, 168, 7], [418, 118, 5], [494, 186, 5]];
  const blotches = crown.map(([x, y, r]) => path(smooth(range(7, (i) => {
    const a = (i / 7) * Math.PI * 2;
    const k = r * between(0.82, 1.15);
    return [x + Math.cos(a) * k * 1.12, y + Math.sin(a) * k * 0.86];
  }), { closed: true, step: 5 }))).join('');
  const warts = crown.map(([x, y, r]) => {
    const rim = range(8, (i) => { const a = -0.5 + (i / 7) * 2.7; return [x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.88]; });
    const cuts = r > 9 ? range(3, (i) => flick([x + r * (0.85 - i * 0.35), y + r * (0.35 + i * 0.16)], [x + r * (0.45 - i * 0.35), y + r * (-0.05 + i * 0.14)], 0, 1.4)) : [];
    return brush(rim, 2.6, { from: 0, to: 0, taper: 0.4 }) + cuts.join('');
  }).join('');

  const face = [1, -1].map((s) => {
    const at = (pts) => pts.map(([x, y]) => [450 + s * x, y]);
    const ex = 450 + s * 64;
    const px = ex - s * 4;
    const ridge = at([[124, 246], [104, 226], [70, 222], [36, 244], [12, 276], [8, 294], [18, 304], [40, 289], [72, 274], [104, 266], [122, 262]]);
    const lid = smooth(ridge.slice(5));
    const iris = range(16, (i) => {
      const a = (i / 16) * Math.PI * 2;
      return flick([px + Math.cos(a) * 20, 297 + Math.sin(a) * 23], [px + Math.cos(a) * 11, 297 + Math.sin(a) * 14], 0, 1.8);
    }).join('');
    const bag = (i) => Math.sin((i / 6) * Math.PI);
    const eye = [
      `<ellipse cx="${ex}" cy="294" rx="44" ry="38" fill="${SEA_DEEP}"/>`,
      `<ellipse cx="${ex}" cy="294" rx="37" ry="31" fill="${PAPER}" stroke="${INK}" stroke-width="3.4"/>`,
    ];
    const pupil = [
      `<ellipse cx="${px}" cy="297" rx="20" ry="23" fill="${CORK}" stroke="${INK}" stroke-width="2"/>`,
      fill(iris),
      `<ellipse cx="${px}" cy="297" rx="6.5" ry="20" fill="${INK}"/><circle cx="${px - 7}" cy="291" r="4" fill="${PAPER}"/>`,
    ];
    const brow = [
      // bags under the eye
      fill(inkLine(at([[26, 318], [48, 333], [76, 334], [102, 318]]), 3, { from: 0, to: 0 }) + inkLine(at([[36, 336], [58, 345], [84, 342]]), 2.2, { from: 0, to: 0 })
        + range(7, (i) => flick([450 + s * (38 + i * 9), 330 + bag(i) * 3], [450 + s * (40 + i * 8.5), 338 + bag(i) * 4], 0, 1.4)).join('')),
      // the brow comes down over it
      shape(smooth(ridge, { closed: true }), SEA),
      fill(brush(lid, 8.5, { from: 0.5, to: 0.2, taper: 0.5 }) + inkLine(ridge.slice(0, 6), 3, { from: 0.1, to: 0.8 })
        + range(13, (i) => { const [x, y] = lid[Math.round(2 + (i * (lid.length - 4)) / 12)]; return flick([x, y - 1], [x - s * 3, y - between(9, 17)], s * 2, 2); }).join('')
        + inkLine(at([[98, 238], [72, 235], [46, 250]]), 2, { from: 0, to: 0 })),
    ];
    return { eye, pupil, brow };
  });
  const frown = fill([
    [[[444, 300], [441, 272], [446, 246]], 3.6], [[[457, 300], [460, 270], [454, 250]], 3.6],
    [[[424, 232], [450, 240], [476, 231]], 2.4], [[[432, 218], [452, 225], [470, 217]], 1.8], [[[436, 322], [450, 329], [465, 322]], 2.2],
  ].map(([pts, w]) => inkLine(pts, w, { from: 0, to: 0 })).join(''));
  const skin = () => [
    shape(head, SEA),
    group(`clip-path="url(#${id})"`, fill(blotches, SEA_DEEP, 0.55), shape(shadowSide, SEA_DEEP, 0.6), fill(hatch)),
    fill(warts), fill(outline(head, 4.4)),
  ];
  return { clip: clip(id, path(head)), skin, face, frown };
}

save('kraken', 900, 430, 11, () => {
  const water = sea({ x0: 8, x1: 892, top: 384, bottom: 426, dip: 13, gap: 12 });
  const { clip: headClip, skin, face, frown } = krakenHead('kraken-head');

  // three arms on the left; the other three are the same ones in a mirror
  const base = { y: 434 };
  const tall = tentacle({ ...base, x: 246, angle: up - 0.46, length: 550, width: 64, bend: 0.5, curl: 6.4, side: 1, curlFrom: 0.5 });
  const outer = tentacle({ ...base, x: 112, angle: up + 0.08, length: 400, width: 52, bend: -0.2, curl: -7.8, side: -1, curlFrom: 0.42 });
  const front = tentacle({ ...base, x: 366, angle: up - 0.62, length: 270, width: 46, bend: 0.05, curl: -7.8, side: -1, curlFrom: 0.36 });
  const both = (id, arm) => `${group(`id="${id}"`, arm)}<use href="#${id}" transform="matrix(-1 0 0 1 900 0)"/>`;
  const waterline = [[115, 36, 2], [785, 36, 2], [234, 40], [666, 40], [346, 34], [554, 34], [450, 56]];

  return [
    clip('kraken-above', 'M0 0H900V404H0z') + headClip,
    group('clip-path="url(#kraken-above)"', both('kraken-tall', tall),
      skin(), face.map((f) => [f.eye, f.pupil, f.brow]), frown, both('kraken-outer', outer), both('kraken-front', front)),
    water.front,
    waterline.map(([x, half, drops]) => foam(x, water.y(x) + 2, half, drops)),
  ];
}, 0.3);

// For the opening: the head with empty eyes, and the brow that goes over them.
const headPart = (pick) => () => {
  const parts = krakenHead('kraken-part');
  return [group('transform="translate(-290 -72)"', pick(parts))];
};
save('kraken-head', 320, 368, 11, headPart(({ clip: c, skin, face, frown }) => [c, skin(), face.map((f) => f.eye), frown]), 0.3);
save('kraken-brow', 320, 368, 11, headPart(({ face }) => face.map((f) => f.brow)), 0.3);

// One arm, for the square it is sitting on. Shown very small, so it is bolder and plainer.
save('tentacle', 200, 200, 5, () => [
  tentacle({ x: 76, y: 222, angle: up - 0.3, length: 345, width: 72, bend: 0.5, curl: 6.6, side: 1, curlFrom: 0.28, line: 6, bold: true }),
]);

// ---------------------------------------------------------------- Pirates
save('jolly-roger', 520, 420, 23, () => {
  const topEdge = smooth([[46, 44], [110, 28], [180, 46], [250, 62], [320, 48], [400, 32], [462, 44], [492, 56]]);
  const bottomEdge = smooth([[46, 306], [120, 328], [190, 318], [262, 296], [336, 290], [410, 306], [470, 304]]);
  // the tattered end: torn points, deep and shallow
  const torn = [[492, 56], [484, 74], [498, 88], [482, 98], [487, 122], [466, 134], [489, 146], [484, 168], [496, 182], [478, 194], [450, 200], [480, 208], [487, 232], [472, 244], [492, 258], [478, 274], [485, 290], [470, 304]];
  const cloth = [...topEdge, ...torn.slice(1, -1), ...bottomEdge.slice().reverse()];
  const threads = torn.filter((_, i) => i % 2 === 0).map(([x, y]) => inkLine([[x - 2, y], [x + between(5, 9), y + between(-3, 5)], [x + between(12, 20), y + between(-2, 9)]], 1.8, { from: 1, to: 0 })).join('');

  // folds run down the cloth, cut as light lines out of the black
  const yAt = (edge, x) => edge.reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best))[1];
  let folds = '';
  for (const [x, lean, reach] of [[66, 10, 0.9], [118, 16, 0.75], [176, 8, 0.4], [330, -10, 0.36], [396, 10, 0.85], [444, 8, 0.7]]) {
    for (let k = 0; k < 8; k++) {
      const fx = x + k * 4.4;
      const y0 = yAt(topEdge, fx) + 5 + k * 1.5;
      const y1 = mix(y0, yAt(bottomEdge, fx) - 8, reach * (1 - k * 0.1) * between(0.85, 1));
      folds += inkLine([[fx, y0], [fx + lean * 0.7, mix(y0, y1, 0.45)], [fx + lean, y1]], 1.9 - k * 0.12, { from: 0.6, to: 0, taper: 0.6 }, 30);
    }
    for (let k = 0; k < 6; k++) {
      const fx = x + lean * 1.4 + 10 + k * 5;
      const y1 = yAt(bottomEdge, fx) - 5;
      folds += flick([fx, y1], [fx - lean * 0.4, y1 - between(24, 60) * (1 - k * 0.09)], 3, 1.7);
    }
  }

  // a bone: a shaft with two knuckles at each end
  const bone = (turn) => {
    const end = (s) => [[96, -9], [108, -15], [115, -27], [129, -29], [139, -18], [134, -4], [130, 0], [134, 4], [139, 18], [129, 29], [115, 27], [108, 15], [96, 9]].map(([x, y]) => [s * x, y]);
    const pts = smooth([...end(1), [0, 7.5], ...end(-1).reverse(), [0, -7.5]], { closed: true });
    const hatch = [1, -1].map((s) => range(5, (i) => flick([s * (84 + i * 8), 8 + i * 1.5], [s * (82 + i * 8), between(-1, 3)], 0, 1.6)).join('') + flick([s * 133, 0], [s * 122, 0], 0, 2.6) + flick([s * 128, 28], [s * 119, 15], 3, 1.8)).join('');
    return group(`transform="translate(250 226) rotate(${turn})"`, shape(pts, PAPER), fill(outline(pts, 3) + hatch));
  };
  const skull = smooth([[250, 92], [206, 101], [176, 134], [169, 172], [179, 204], [198, 220], [201, 244], [206, 262], [228, 268], [250, 269], [273, 268], [294, 261], [299, 244], [302, 220], [321, 204], [331, 172], [324, 134], [294, 101]], { closed: true });
  let shade = '';
  for (let y = 112; y < 216; y += 6) {
    const r = edges(skull, y)[1];
    shade += flick([r - 1, y], [r - between(12, 26), y + 7], -3, 1.9);
  }
  const socket = (s) => smooth([[-20, -13], [2, -15], [19, -3], [17, 14], [2, 23], [-14, 18], [-22, 3]].map(([x, y]) => [250 + s * (x - 33), 180 + y]), { closed: true, step: 5 });
  const nose = smooth([[250, 206], [241, 221], [243, 227], [250, 222], [257, 227], [259, 221]], { closed: true, step: 4 });
  const hair = { from: 0, to: 0 };
  const patch = [[74, 252], [104, 246], [109, 277], [79, 283]];
  const stitches = patch.map((a, side) => range(4, (i) => {
    const b = patch[(side + 1) % 4];
    const [x, y] = [0, 1].map((j) => mix(a[j], b[j], (i + 0.5) / 4));
    const [dx, dy] = [(b[1] - a[1]) / 7, (a[0] - b[0]) / 7];
    return flick([x - dx, y - dy], [x + dx, y + dy], 0, 2.2);
  }).join('')).join('');
  return [
    // the staff
    shape([[34, 16], [46, 16], [47, 418], [33, 418]], WOOD),
    fill(brush(range(40, (i) => [34 - i / 39, 16 + i * 10.3]), 3.2, { from: 1, to: 0.4 }) + brush(range(40, (i) => [46 + i / 39, 16 + i * 10.3]), 4, { from: 1, to: 0.4 })
      + range(34, (i) => flick([46, 24 + i * 11.6], [between(38, 42), 27 + i * 11.6], 0, 1.6)).join('')),
    `<circle cx="40" cy="12" r="9.5" fill="${CORK}" stroke="${INK}" stroke-width="3"/>`,
    fill(flick([47, 14], [38, 19], -3, 2.4) + flick([46, 9], [42, 15], -1, 1.6)),
    shape(cloth, INK),
    fill(threads),
    clip('flag-cloth', path(cloth)) + group('clip-path="url(#flag-cloth)"', fill(folds, BONE_DARK, 0.6)),
    // a hole and a patch: this flag has seen trouble
    shape(smooth([[426, 252], [437, 248], [443, 258], [435, 268], [425, 263]], { closed: true, step: 4 }), PAPER),
    shape(patch, '#5a4636'), fill(stitches, BONE),
    // rope holding it on
    [56, 176, 296].map((y) => [[INK, 7], [BONE, 3.6]].map(([color, w]) => `<path d="M31 ${y - 4}l20 5M31 ${y + 3}l20 5" stroke="${color}" stroke-width="${w}"/>`)),
    group('transform="translate(42 18) scale(.87)"',
      bone(30), bone(-30),
      // a black gap round the skull keeps it clear of the bones
      shape(skull, PAPER),
      shape([...skull.filter(([x, y]) => x > 252 && y < 214), ...smooth([[256, 95], [290, 122], [306, 166], [298, 210]])], BONE),
      fill(shade),
      `<path d="${path(skull)}" stroke="${INK}" stroke-width="9"/>`,
      fill(path(socket(1)) + path(socket(-1)) + path(nose)),
      fill(inkLine([[203, 240], [226, 244], [250, 245], [275, 244], [297, 240]], 3.4)
        + [212, 224, 237, 250, 263, 276, 288].map((x) => inkLine([[x, 231], [x + (x - 250) * 0.02, 244], [x - (x - 250) * 0.04, 262]], 2.8)).join('')
        + path([[263, 246], [275, 245], [274, 264], [264, 265]]) // one tooth short
        + inkLine([[222, 104], [229, 119], [221, 128], [230, 142]], 2.6, { from: 1, to: 0 }, 20) + flick([221, 128], [212, 133], 0, 2)
        + inkLine([[190, 212], [204, 209], [216, 214]], 2.4, hair) + inkLine([[310, 212], [296, 209], [284, 214]], 2.4, hair)
        + inkLine([[194, 156], [212, 154], [230, 163]], 2.6, hair) + inkLine([[306, 156], [288, 154], [270, 163]], 2.6, hair)),
      // a glint deep in each eye
      fill(dot(222, 186, 3.4) + dot(280, 186, 3.4), PAPER)),
  ];
});

// ---------------------------------------------------------------- Message in a bottle
const bottleArt = (loose) => () => {
  const water = sea({ x0: 6, x1: 514, top: 254, bottom: 334, dip: 14, gap: 16 });
  const glass = smooth([[72, 110], [170, 108], [276, 110], [312, 116], [340, 130], [374, 137], [408, 138], [408, 196], [374, 197], [340, 204], [312, 218], [276, 225], [170, 227], [72, 225], [50, 212], [42, 168], [50, 123]], { closed: true });
  const under = [...smooth([[44, 190], [150, 208], [280, 206], [340, 190], [408, 184]]), [408, 197], ...smooth([[374, 197], [340, 204], [312, 218], [276, 225], [72, 225], [50, 212]])];
  const letter = smooth([[96, 140], [180, 137], [262, 139], [274, 150], [277, 168], [273, 188], [262, 197], [180, 198], [97, 196], [88, 168]], { closed: true, step: 3 });
  // lines of handwriting across the roll, broken by the ribbon
  const words = (from, to, y) => {
    let d = '';
    for (let x = from; x < to - 8; ) {
      const len = Math.min(to - x, between(12, 27));
      d += brush(range(Math.round(len / 2.4) + 1, (i) => [x + i * 2.4, y + (i % 2 ? -1 : 1) * between(0.8, 3)]), 1.5, { from: 1, to: 0.5 });
      x += len + 6;
    }
    return d;
  };
  const writing = [152, 163, 174, 185].map((y, row) => words(108, 162, y) + words(194, 244 - row * 5, y)).join('');
  let shade = '';
  for (let x = 62; x < 336; x += 6) {
    const y = x < 290 ? 225 : 225 - (x - 290) * 0.42;
    shade += flick([x, y], [x + 5, y - between(9, 20)], 2, 1.8);
  }
  for (let y = 130; y < 212; y += 7) shade += flick([45, y], [45 + between(9, 17), y + 3], -2, 1.7);
  for (let x = 346; x < 404; x += 6) shade += flick([x, 198], [x + 2, 198 - between(8, 17)], 1, 1.6);
  const shine = [
    [[70, 122], [160, 118], [270, 120], [306, 127], [268, 127], [160, 126], [72, 131]],
    [[54, 140], [58, 126], [64, 124], [60, 140], [58, 160], [54, 160]],
    [[326, 136], [350, 145], [398, 147], [398, 151], [350, 151], [324, 141]],
  ].map((pts) => path(smooth(pts, { closed: true, step: 5 }))).join('');
  return [
    loose ? '' : clip('bottle-above', 'M0 0H520V276H0z'),
    group(loose ? '' : 'clip-path="url(#bottle-above)"', group(loose ? '' : 'transform="rotate(-18 260 170)"',
      // cork
      shape([[418, 146], [462, 141], [464, 193], [418, 189]], CORK),
      fill(brush([[420, 145], [440, 143], [462, 141], [464, 166], [464, 193], [442, 191], [420, 189]], 3.6, { from: 1, to: 1 })
        + range(9, (i) => flick([424 + i * 4.6, 190], [425 + i * 4.6, 190 - between(8, 22)], 0, 1.7)).join('')
        + [[432, 154], [444, 162], [454, 151], [438, 171], [452, 174]].map(([x, y]) => flick([x, y], [x + 5, y + 1], 1, 3)).join('')),
      shape(glass, SEA), shape(under, SEA_DEEP, 0.6),
      // the letter, rolled up and tied
      shape(letter, PAPER), shape([[92, 184], [180, 187], [270, 186], [262, 197], [180, 198], [97, 196]], BONE_DARK, 0.75),
      fill(writing + outline(letter, 3)
        + inkLine([[262, 139], [251, 150], [248, 168], [251, 187], [262, 197]], 2.8, {}, 3) + inkLine([[268, 154], [260, 158], [257, 168], [260, 179], [267, 183]], 2.2, {}, 3)),
      `<path d="M172 138q7 30 0 60h10q7-30 0-60z" fill="${WAX}" stroke="${INK}" stroke-width="1.8"/><circle cx="180" cy="168" r="10.5" fill="${WAX}" stroke="${INK}" stroke-width="2"/><path d="M174 165q3-5 8-4" stroke="${WAX_SHINE}" stroke-width="2.2"/>`,
      // glass over the top
      fill(shade), fill(shine, PAPER, 0.9),
      fill(outline(glass, 4.2) + inkLine([[286, 124], [298, 150], [299, 184], [289, 212]], 1.8, { from: 0, to: 0 })),
      // lip, and string round the neck
      `<path d="M403 131q8-3 17 0q4 36 0 72q-9 3-17 0q-4-36 0-72z" fill="${SEA_DEEP}" stroke="${INK}" stroke-width="3.6"/><path d="M409 139q-2 22-1 38" stroke="${PAPER}" stroke-width="3"/>`,
      [362, 369, 376].map((x) => `<path d="M${x} 136q6 31 0 62" stroke="${INK}" stroke-width="6"/><path d="M${x} 137q6 31 0 60" stroke="${WOOD_LIGHT}" stroke-width="3"/>`),
    )),
    loose ? '' : [water.front, foam(116, water.y(116) + 2, 62, 4)],
  ];
};
save('bottle', 520, 340, 31, bottleArt(false));
save('piece-bottle', 520, 340, 31, bottleArt(true)); // for the moving scene: no sea, and lying level

// ---------------------------------------------------------------- The Captain's Dare: walk the plank
const plankArt = (part) => () => {
  const water = sea({ x0: 4, x1: 616, top: 278, bottom: 354, dip: 13, gap: 15 });

  // the ship's side: strakes that run out to nothing on the left
  const right = (y) => 146 - (y - 30) * 0.06 + Math.sin(((y - 30) / 250) * Math.PI) * 5;
  const strakes = [46, 84, 122, 160, 198, 236, 290];
  const hull = range(26, (i) => [right(46 + i * 10), 46 + i * 10]);
  const ragged = smooth(strakes.slice(0, -1).flatMap((y) => [[between(6, 22), y + 7], [between(12, 30), y + 25], [between(44, 60), y + 36]]).reverse(), { step: 8 });
  const fadeOut = { from: 1, to: 0, taper: 0.5 };
  let wood = '';
  let light = '';
  strakes.slice(1, -1).forEach((y) => {
    wood += inkLine([[right(y) - 2, y], [100, y + 1], [56, y - 1], [between(4, 14), y]], 3.2, fadeOut);
    light += inkLine([[right(y) - 3, y + 3.5], [100, y + 4.5], [between(50, 66), y + 3]], 2, fadeOut);
  });
  strakes.slice(0, -1).forEach((y, i) => {
    for (let k = 0; k < 4; k++) {
      const x = between(34, 78);
      const yk = y + 9 + k * 7.5;
      wood += inkLine([[x, yk], [x + 18, yk + between(-2, 2)], [x + between(34, 60), yk + between(-1, 1)]], 1.5, { from: 0, to: 0, taper: 0.4 });
    }
    for (let k = 0; k < 7; k++) wood += flick([right(y) - 2, y + 4 + k * 5.2], [right(y) - between(9, 22), y + 6 + k * 5.2], 0, 1.8); // the side turns away
    for (const x of i % 2 ? [66, 122] : [84, 128]) wood += dot(x, y + 19, 2.6);
  });
  const rail = [[154, 30], [155, 47], [40, 48], [22, 45], [34, 40], [14, 36], [36, 31]];

  // the plank, sagging at the far end
  const sag = (x) => 112 + (x - 52) * 0.07 + ((x - 52) / 366) ** 2 * 14;
  const along = (dy, dx = 0) => range(38, (i) => 52 + i * 9.9).map((x) => [x + dx, sag(x) + dy]);
  let grain = '';
  for (let x = 66; x < 400; x += between(30, 56)) {
    const x2 = Math.min(408, x + between(22, 48));
    const k = between(4, 9);
    grain += brush([[x + 4, sag(x) + k], [(x + x2) / 2, sag((x + x2) / 2) + k + 0.8], [x2, sag(x2) + k]], 1.6, { from: 0, to: 0, taper: 0.5 });
  }
  for (let x = 58; x < 414; x += 5.5) grain += flick([x, sag(x) + 27.5], [x + 4, sag(x) + between(17, 22)], 0, 1.6);
  const full = { from: 1, to: 1 };
  const plankInk = brush(along(0, 9), 2.8, full) + brush(along(13), 2.4, full) + brush(along(28), 4, full)
    + [52, 418].map((x) => brush([[x + 9, sag(x)], [x, sag(x) + 13], [x, sag(x) + 28]], 3.4, full)).join('')
    + [[66, 20], [74, 21], [404, 20]].map(([x, dy]) => dot(x, sag(x) + dy, 2)).join('');

  // boots, right at the end, shaking
  const boot = (x, tilt) => {
    const leather = smooth([[3, -2], [1, 24], [4, 44], [0, 55], [3, 63], [30, 63], [58, 63], [64, 55], [57, 46], [42, 41], [33, 32], [31, 18], [33, -2]], { closed: true, step: 5 });
    const cuff = [[-7, -17], [12, -20], [40, -17], [37, 2], [29, 9], [21, 4], [13, 10], [5, 4], [-4, 6]];
    const shine = range(5, (i) => flick([9 + i * 1.6, 14 + i * 2], [7 + i * 2.6, 46 - i * 4], 2, 1.6)).join('') + flick([40, 46], [57, 52], -4, 2.6) + flick([38, 50], [52, 54], -3, 1.6) + inkLine([[4, 48], [14, 52], [24, 47]], 1.8, { from: 0, to: 0 });
    return group(`transform="translate(${x} ${n(sag(x + 24) - 62)}) rotate(${tilt} 20 70)"`,
      shape(leather, INK),
      `<path d="M2 62h15v8h-15zM24 62q18 2 40-3q-1 7-8 8H25z" fill="${WOOD}" stroke="${INK}" stroke-width="2.2"/>`,
      fill(shine, BONE_DARK),
      `<path d="M3 37q14 6 31-4" stroke="${CORK}" stroke-width="5"/><path d="M15 34h9v9h-9z" stroke="${CORK}" stroke-width="2.6" fill="${INK}"/>`,
      shape(cuff, PAPER),
      fill(outline(cuff, 3.2) + range(7, (i) => flick([38 - i * 2.4, -14 + (i % 2) * 2], [34 - i * 2.4, 1], 0, 1.5)).join('') + inkLine([[-5, -16], [14, -14], [39, -16]], 2)));
  };
  const shiver = [[280, 92, -1], [411, 96, 1]].map(([x, y, s]) => [0, 1].map((k) => inkLine(range(5, (i) => [x + s * (k * 8 + (i % 2) * 4), y + i * 6 + k * 3]), 2.4, { from: 0, to: 0 }, 4)).join('')).join('');

  // fins, waiting
  const fin = (x, size, s) => {
    const base = water.y(x) + 8;
    const at = (pts) => pts.map(([a, b]) => [x + s * a * size, base + b * size]);
    const lead = smooth(at([[-52, 0], [-34, -26], [-12, -54], [12, -78], [30, -88]]));
    const trail = smooth(at([[30, -88], [26, -70], [27, -54], [23, -50], [28, -44], [31, -26], [42, 0]]));
    const pts = [...lead, ...trail];
    let hatch = '';
    for (let y = base - 80 * size; y < base - 2; y += 4.6) {
      const [l, r] = edges(pts, y);
      const back = s > 0 ? r : l;
      hatch += flick([back, y], [back - s * (r - l) * between(0.35, 0.65), y + 5 * size], -s * 3, 1.9);
    }
    const gills = range(3, (i) => inkLine(at([[-24 + i * 7, -10], [-18 + i * 7, -19], [-15 + i * 7, -29]]), 1.9, { from: 0, to: 0 })).join('');
    return [
      shape(pts, SEA),
      shape([...trail, ...smooth(at([[14, 0], [12, -30], [16, -60], [30, -88]]))], SEA_DEEP, 0.7),
      fill(hatch + gills + brush(lead, 4, { from: 1, to: 0.8 }) + brush(trail, 3, { from: 0.8, to: 1 })),
    ];
  };
  const fins = [[446, 0.92, 1], [552, 0.6, -1], [330, 0.4, 1]];

  const rope = (pts, w = 8) => {
    const mid = smooth(pts, { step: 5 });
    const twist = mid.filter((_, i) => i % 2 === 0).map(([x, y]) => flick([x - w * 0.3, y + w * 0.32], [x + w * 0.34, y - w * 0.3], 0, 1.8)).join('');
    return [[INK, w + 3.4], [BONE, w]].map(([color, width]) => `<path d="${path(mid, false)}" stroke="${color}" stroke-width="${width}"/>`).join('') + fill(twist);
  };
  // for the moving scene, the ship, a boot and a fin are cut out one by one
  if (part === 'fin') return [group('transform="translate(80 12)"', group(`transform="translate(${n(-fins[0][0])} ${n(-(water.y(fins[0][0]) + 8) + 84)})"`, fin(...fins[0])))];
  if (part === 'boot') return [group('transform="translate(-281 -60)"', boot(296, 0))];
  return [
    clip('plank-above', 'M0 0H620V300H0z'),
    group(part ? '' : 'clip-path="url(#plank-above)"',
      shape([...hull, ...ragged], WOOD),
      shape([...hull, ...hull.map(([x, y]) => [x - 20, y]).reverse()], INK, 0.2),
      fill(light, WOOD_LIGHT), fill(wood), fill(brush(hull, 4.2, full)),
      shape(rail, WOOD_LIGHT),
      fill(brush([[26, 31], [70, 30], [154, 30], [155, 47], [90, 48], [24, 48]], 3.6, { from: 0, to: 0, taper: 0.3 }) + range(17, (i) => flick([150 - i * 6, 47], [152 - i * 6, between(38, 42)], 0, 1.6)).join('')),
      shape([...along(13), ...along(28).reverse()], WOOD), shape([...along(0, 9), ...along(13).reverse()], WOOD_LIGHT), fill(grain + plankInk),
      // lashed to the rail
      rope([[92, 29], [89, 60], [91, 100], [92, 143]]), rope([[103, 29], [105, 60], [102, 100], [103, 144]]),
      rope([[88, 88], [98, 93], [108, 87]], 6), rope([[106, 90], [115, 101], [113, 112], [119, 124]], 5),
      part ? '' : [boot(296, -2), boot(361, 3), fill(shiver), fins.map(([x, size, s]) => fin(x, size, s))]),
    part ? '' : [
      water.front,
      fins.map(([x, size]) => foam(x, water.y(x) + 3, 50 * size, 2)),
      foam(118, water.y(118) + 2, 34, 0),
    ],
  ];
};
save('plank', 620, 360, 41, plankArt());
save('piece-plank', 430, 290, 41, plankArt('ship'));
save('piece-boot', 90, 100, 41, plankArt('boot'));
save('piece-fin', 140, 106, 41, plankArt('fin'));

// ---------------------------------------------------------------- The Sailor's Gamble
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };

// The outside edge of a cloud of points.
function hullOf(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => list.reduce((h, p) => {
    while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop();
    return [...h, p];
  }, []).slice(0, -1);
  return [...half(sorted), ...half([...sorted].reverse())];
}

// A real cube, turned and then looked at square on, so all its sides agree.
function die(cx, cy, size, [yaw, pitch, roll], [front, top, side]) {
  const turn = (x0, y0, z0) => {
    const x = x0 * Math.cos(yaw) + z0 * Math.sin(yaw);
    const z = z0 * Math.cos(yaw) - x0 * Math.sin(yaw);
    const y = y0 * Math.cos(pitch) + z * Math.sin(pitch);
    return [cx + size * (x * Math.cos(roll) - y * Math.sin(roll)), cy + size * (x * Math.sin(roll) + y * Math.cos(roll))];
  };
  const seen = yaw < 0 ? 1 : -1; // whether we see its right side or its left
  const faces = [
    { at: (u, v) => turn(u, v, 1), pips: front, color: PAPER },
    { at: (u, v) => turn(u, -1, v), pips: top, color: '#fbf5e6' },
    { at: (u, v) => turn(seen, v, -u * seen), pips: side, color: BONE_DARK, dark: true },
  ];
  // each face is a square with its corners rubbed round
  const worn = (at, k, r) => range(4, (c) => range(5, (i) => {
    const a = (c + i / 4) * (Math.PI / 2);
    const [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c];
    return at(sx * (k - r) + Math.cos(a) * r, sy * (k - r) + Math.sin(a) * r);
  })).flat();
  const body = hullOf(faces.flatMap(({ at }) => worn(at, 1, 0.2)));
  const pip = (at, a, b) => {
    const ring = (r, off = 0) => range(16, (i) => at(a * 0.52 + off + Math.cos((i / 8) * Math.PI) * r, b * 0.52 + off + Math.sin((i / 8) * Math.PI) * r));
    const cup = ring(0.2);
    // sunk into the bone: shadow on the upper left, light on the lower right
    return shape(cup, WAX) + shape([...cup.slice(7, 14), ...ring(0.15, 0.04).slice(7, 14).reverse()], WAX_DARK) + fill(outline(cup, 1.7)) + fill(brush(ring(0.12).slice(0, 6), 2, { from: 0, to: 0 }), WAX_SHINE);
  };
  const [{ at }] = faces;
  return [
    shape(body, BONE),
    faces.map((f) => {
      const square = worn(f.at, 0.95, 0.2);
      const hatch = f.dark
        ? range(18, (i) => flick(f.at(seen * 0.92, -0.86 + i * 0.1), f.at(seen * between(-0.75, 0.1), -0.81 + i * 0.1), 1, 1.9))
        : range(9, (i) => flick(f.at(0.92, 0.85 - i * 0.1), f.at(0.92 - between(0.12, 0.34) * (1 - i / 11), 0.9 - i * 0.1), 0, 1.6));
      return [shape(square, f.color), fill(hatch.join('')), fill(outline(square, 1.8)), PIPS[f.pips].map(([a, b]) => pip(f.at, a, b))];
    }),
    fill(outline(body, 4)),
    // a crack and some nicks
    fill(inkLine([at(-0.94, 0.1), at(-0.8, 0.14), at(-0.76, 0.04), at(-0.62, 0.02)], 2, { from: 1, to: 0 }, 20)
      + flick(at(0.1, -0.93), at(0.2, -0.8), 1, 3) + flick(at(0.2, -0.94), at(0.2, -0.82), 1, 2) + flick(at(-0.1, 0.94), at(-0.04, 0.8), 1, 3)),
  ];
}
save('dice', 400, 230, 53, () => {
  const shadow = (x, y, w) => fill(range(7, (i) => {
    const half = w * Math.sin(((i + 1.2) / 8.4) * Math.PI);
    const [x0, x1] = [x - half * between(0.85, 1), x + half * between(0.95, 1.2)];
    return inkLine([[x0, y + i * 4.6], [(x0 + x1) / 2, y + i * 4.6 + 1.5], [x1, y + i * 4.6]], 2.5, { from: 0, to: 0, taper: 0.3 }, 20);
  }).join(''));
  return [
    shadow(128, 184, 88), shadow(300, 190, 84),
    die(106, 112, 61, [-0.5, 0.42, -0.2], [5, 4, 6]),
    die(286, 120, 58, [0.52, 0.45, 0.2], [3, 2, 1]),
  ];
});
save('piece-die-1', 220, 220, 53, () => die(110, 110, 70, [-0.5, 0.42, 0], [5, 4, 6]));
save('piece-die-2', 220, 220, 54, () => die(110, 110, 70, [0.52, 0.45, 0], [3, 2, 1]));

// ---------------------------------------------------------------- The wax seal
const ringOf = (r, count = 72, from = 0, to = Math.PI * 2) => range(count + 1, (i) => {
  const a = mix(from, to, i / count);
  const k = typeof r === 'function' ? r((a + Math.PI * 2) % (Math.PI * 2)) : r;
  return [150 + Math.cos(a) * k, 150 + Math.sin(a) * k];
});
// Wax that spread under the stamp, with a few runs where it dripped: angle, how far, how wide.
const DRIPS = [[1.2, 15, 0.13], [1.62, 9, 0.11], [2.75, 10, 0.14], [5.75, 9, 0.15], [4.2, 7, 0.16]];
const waxEdge = (a) => 124 + Math.sin(a * 3 + 1) * 4 + Math.sin(a * 5) * 3 + Math.sin(a * 8 + 2) * 1.8
  + DRIPS.reduce((sum, [at, far, wide]) => sum + far * Math.exp(-(((a - at) / wide) ** 2)), 0);

function wax(name, mark) {
  save(name, 300, 300, 61, () => {
    const lip = (k) => (a) => mix(103, waxEdge(a), k);
    const lit = Math.PI * 1.25; // the light comes from the top left
    const arc = (r, mid, spread, w, opts) => brush(ringOf(r, 40, mid - spread, mid + spread), w, { from: 0, to: 0, taper: 0.5, ...opts });
    const beads = (dy, r) => ringOf(89, 44).slice(1).map(([x, y]) => dot(x + dy / 3, y + dy, r)).join('');
    return [
      `<defs><radialGradient id="${name}-pool" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#b93036"/><stop offset=".55" stop-color="${WAX}"/><stop offset="1" stop-color="#861a1f"/></radialGradient>`
      + `<linearGradient id="${name}-dish" x1=".15" y1=".1" x2=".85" y2=".9"><stop offset="0" stop-color="#8a191e"/><stop offset=".5" stop-color="#9c1e23"/><stop offset="1" stop-color="#aa262b"/></linearGradient></defs>`,
      `<path d="${path(ringOf(waxEdge, 200).slice(1))}" fill="url(#${name}-pool)" stroke="${WAX_DARK}" stroke-width="4"/>`,
      // the rolled lip: dark underneath, light on top
      fill(arc(lip(0.84), lit - Math.PI, 1.25, 9), WAX_DARK, 0.55),
      fill(arc(lip(0.72), lit, 1.15, 7), WAX_SHINE, 0.75),
      fill(arc(lip(0.74), lit + 0.1, 0.4, 3.6), '#f0b0a8', 0.8),
      fill(arc(lip(0.66), 1.22, 0.16, 5) + arc(lip(0.66), 2.75, 0.15, 5) + arc(lip(0.7), 5.72, 0.2, 5), WAX_LIGHT),
      // the dish the stamp pressed
      `<circle cx="150" cy="150" r="101" fill="url(#${name}-dish)"/>`,
      fill(arc(100, lit, 1.9, 8), WAX_DARK), fill(arc(101, lit - Math.PI, 1.5, 6), WAX_LIGHT),
      // a ring of beads inside the rim
      fill(beads(1, 2.8), WAX_DARK), fill(beads(-0.8, 1.9), WAX_LIGHT),
      fill(arc(80, lit, 2.9, 3, { taper: 0.2 }), WAX_DARK), fill(arc(81.5, lit - Math.PI, 2, 2), WAX_LIGHT),
      mark(),
    ];
  }, 0.08);
}
// The mark: one arm of the Kraken rolled up tight, standing proud of the wax.
wax('seal', () => {
  const spine = range(100, (i) => {
    const t = i / 99;
    const a = 2.2 + t * Math.PI * 4.1;
    const r = 64 - t * 56;
    return { x: 150 + Math.cos(a) * r, y: 151 + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a), w: mix(11, 2.5, t ** 0.9) * Math.sqrt(Math.min(1, t / 0.03 + 0.05)) };
  });
  const side = (k, off) => spine.map((p) => [p.x + p.nx * p.w * k + off, p.y + p.ny * p.w * k + off]);
  const arm = (off) => path([...side(1, off), ...side(-1, off).reverse()]);
  const cups = [];
  for (let i = 6; i < 90; i += Math.max(3, Math.round(spine[i].w * 0.48))) {
    const p = spine[i];
    cups.push([p.x - p.nx * p.w * 0.32, p.y - p.ny * p.w * 0.32, p.w * 0.42]);
  }
  return [
    fill(arm(3.5), WAX_DARK), fill(arm(-1.6), WAX_SHINE), fill(arm(0), '#b8353a'),
    fill(cups.map(([x, y, r]) => dot(x, y, r)).join(''), WAX_DARK), fill(cups.map(([x, y, r]) => dot(x + 0.9, y + 0.9, r * 0.6)).join(''), WAX_LIGHT),
  ];
});
wax('seal-blank', () => []); // the Start button: the word goes on top

// ---------------------------------------------------------------- Waves for the cards
// A strip of engraved sea that repeats sideways. It lies along the bottom of the
// category cards, the team cards and the scene pages (sheet.css).
const strip = (name, wash, line, crest = '#fbf4e4') => save(name, 192, 64, 71, () => {
  const top = (x, dy) => 9 + dy + 9 * Math.sin(Math.PI * ((x / 64) % 1)) ** 0.8;
  const edge = (dy) => range(97, (i) => [i * 2, top(i * 2, dy)]);
  const under = (dy) => path([...edge(dy), [192, 64], [0, 64]]);
  const ripple = (x, y, len) => `<path d="M${x} ${y}c${n(len * 0.3)}-4 ${n(len * 0.5)} 3 ${len}-1" stroke="${line}" stroke-width="1.3"/>`;
  return [
    `<path d="${under(-3)}" fill="${crest}"/>`,
    `<path d="${under(0)}" fill="${wash}"/>`,
    `<path d="${path(edge(0.4), false)}" stroke="${line}" stroke-width="1.6"/>`,
    range(3, (k) => {
      const x = k * 64;
      return range(2, (i) => `<path d="M${x + 2} ${16 + i * 4}q7 7 ${17 - i * 4} 8M${x + 62} ${16 + i * 4}q-7 6-${15 - i * 4} 8" stroke="${line}" stroke-width="${1.3 - i * 0.3}"/>`);
    }),
    ripple(14, 40, 26), ripple(82, 37, 22), ripple(140, 43, 28), ripple(46, 53, 30), ripple(112, 55, 24), ripple(160, 58, 18), ripple(6, 59, 16),
  ];
}, 0.22, ' preserveAspectRatio="none"');
strip('wave-1', '#bdd4d3', '#4a5d5c');
strip('wave-deep', '#123846', '#7fa9b3');
