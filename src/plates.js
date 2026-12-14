// Pictures a clue can show (clue.image.src), and vignettes cut from Champlain's 1613 map.
// Where each one comes from: docs/PICTURES.md
import belt from './img/hiawatha-belt.svg';
import aboiteau from './img/aboiteau.svg';
import globeLatitude from './img/globe-latitude.svg';
import globeLongitude from './img/globe-longitude.svg';
import island from './img/champlain-island.webp';
import habitation from './img/champlain-habitation.webp';
import jefferys from './img/jefferys-order.webp';
import louisbourg from './img/louisbourg-1758.webp';
import winslow from './img/winslow-journal.webp';
import whale from './img/whale.webp';
import ship from './img/ship.webp';

import cutShip from './img/cut-ship.webp';
import cutBoat from './img/cut-boat.webp';
import cutSerpent from './img/cut-serpent.webp';

import kraken from './img/kraken.svg';
import tentacle from './img/tentacle.svg';
import jollyRoger from './img/jolly-roger.svg';
import bottle from './img/bottle.svg';
import plank from './img/plank.svg';
import dice from './img/dice.svg';
import seal from './img/seal.svg';

export const PLATES = {
  'hiawatha-belt': belt,
  aboiteau,
  'globe-latitude': globeLatitude,
  'globe-longitude': globeLongitude,
  'champlain-island': island,
  'champlain-habitation': habitation,
  'jefferys-order': jefferys,
  'louisbourg-1758': louisbourg,
  'winslow-journal': winslow,
};
export const VIGNETTES = { whale, ship, kraken, tentacle, pirates: jollyRoger, bottle, dare: plank, dice, seal };
// Hand-tinted paper cut-outs from the same map, for the title screen.
export const CUTOUTS = { ship: cutShip, boat: cutBoat, serpent: cutSerpent };
