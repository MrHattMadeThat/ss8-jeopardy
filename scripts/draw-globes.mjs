// Draws src/img/globe-latitude.svg and globe-longitude.svg. Run: node scripts/draw-globes.mjs
import { writeFileSync } from 'node:fs';

const R = 280;
const C = 300;
const rad = (d) => (d * Math.PI) / 180;
const TILT = rad(24);

// Seen from far away, tipped so the north pole shows. Points on the far side come back null.
function project(lat, lon) {
  const p = rad(lat);
  const l = rad(lon);
  const depth = Math.sin(TILT) * Math.sin(p) + Math.cos(TILT) * Math.cos(p) * Math.cos(l);
  if (depth < 0) return null;
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(TILT) * Math.sin(p) - Math.sin(TILT) * Math.cos(p) * Math.cos(l);
  return `${(C + R * x).toFixed(1)} ${(C - R * y).toFixed(1)}`;
}

function line(points) {
  let d = '';
  let pen = false;
  for (const [lat, lon] of points) {
    const at = project(lat, lon);
    if (at) d += (pen ? 'L' : 'M') + at;
    pen = !!at;
  }
  return d;
}
const range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);

const parallels = range(-75, 75, 15).map((lat) => line(range(-180, 180, 2).map((lon) => [lat, lon]))).join('');
const meridians = range(-180, 165, 15).map((lon) => line(range(-90, 90, 2).map((lat) => [lat, lon]))).join('');

for (const [name, bold, faint] of [['latitude', parallels, meridians], ['longitude', meridians, parallels]]) {
  writeFileSync(new URL(`../src/img/globe-${name}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" fill="none">
<circle cx="${C}" cy="${C}" r="${R}" fill="#e7d9bc"/>
<path d="${faint}" stroke="#9c8662" stroke-width="1.5"/>
<path d="${bold}" stroke="#9e2f17" stroke-width="5" stroke-linecap="round"/>
<circle cx="${C}" cy="${C}" r="${R}" stroke="#261b12" stroke-width="5"/>
</svg>
`);
}
