import '@fontsource-variable/fraunces';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './paint.css';
import './style.css';
import { mountJeopardy } from './game.js';

mountJeopardy({
  topbar: document.getElementById('topbar'),
  stage: document.getElementById('stage'),
  scorebar: document.getElementById('scorebar'),
});
