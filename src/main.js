import '@fontsource/im-fell-double-pica/400.css';
import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/400-italic.css';
import '@fontsource/libre-caslon-text/700.css';
import './sheet.css';
import { mountJeopardy } from './game.js';
import { createWorld } from './world.js';
import { sfx } from './audio.js';

const world = createWorld(document.getElementById('world'), document.getElementById('front'), {
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  sound: (name) => sfx[name]?.(),
});
if (import.meta.env.DEV) window.__world = world; // for looking at one moment by hand

mountJeopardy({
  topbar: document.getElementById('topbar'),
  stage: document.getElementById('stage'),
  scorebar: document.getElementById('scorebar'),
  world,
});
