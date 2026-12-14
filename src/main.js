import '@fontsource/im-fell-double-pica/400.css';
import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/400-italic.css';
import '@fontsource/libre-caslon-text/700.css';
import './sheet.css';
import { mountJeopardy } from './game.js';

mountJeopardy({
  topbar: document.getElementById('topbar'),
  stage: document.getElementById('stage'),
  scorebar: document.getElementById('scorebar'),
});
