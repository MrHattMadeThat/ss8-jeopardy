// The surprises hidden behind squares in a whole-class game. The rules for each live in game.js;
// the words, the dares and what can be in the bottle live here, so they are easy to change.

export const WEATHER = [
  { id: 'calm', name: 'Calm', surprises: [] },
  { id: 'choppy', name: 'Choppy', surprises: ['ghost', 'kraken', 'dare', 'pirates', 'bottle'] },
  { id: 'storm', name: 'Storm', surprises: ['ghost', 'ghost', 'kraken', 'dare', 'dare', 'pirates', 'pirates', 'bottle', 'bottle'] },
];

export const PLUNDER = 500; // what pirates take

export const SURPRISES = {
  ghost: { name: 'The Ghost Ship' },
  kraken: { name: 'The Kraken' },
  dare: { name: "The Captain's Dare" },
  pirates: { name: 'Pirates!' },
  bottle: { name: 'Message in a Bottle' },
};

// `secs` is how long they get. Nothing here needs touching, running or leaving the room.
export const DARES = [
  { text: 'Say this five times fast: "Toy boat."', secs: 15 },
  { text: 'Say this three times fast: "Red lorry, yellow lorry."', secs: 15 },
  { text: 'Say this three times fast: "Irish wristwatch."', secs: 15 },
  { text: 'Say this three times fast: "A proper copper coffee pot."', secs: 15 },
  { text: 'Say this three times fast: "Six slippery sailors slid sideways."', secs: 20 },
  { text: 'Say this twice, no mistakes: "She sells seashells by the seashore."', secs: 15 },
  { text: 'Name five provinces.', secs: 10 },
  { text: 'Name all seven continents.', secs: 20 },
  { text: 'Name eight animals that live in the sea.', secs: 15 },
  { text: 'Name six foods that start with the letter P.', secs: 15 },
  { text: 'Say the months of the year backward.', secs: 25 },
  { text: 'Spell "Saskatchewan" out loud.', secs: 20 },
  { text: 'Draw a moose on the board with your eyes closed. The class votes: is it a moose?', secs: 20 },
  { text: 'Draw New Brunswick from memory. The class votes: good enough to sail by?', secs: 30 },
  { text: 'Draw a lighthouse without lifting your marker.', secs: 20 },
  { text: 'Draw anything. Your team has to guess what it is in time.', secs: 30 },
  { text: 'Act out a lobster ordering at a drive-through. No words. Your team has to guess.', secs: 30 },
  { text: 'Talk like a pirate without stopping.', secs: 20 },
  { text: 'Give the weather report from the deck of a sinking ship.', secs: 20 },
  { text: 'Sell the class a wet sock. The class votes: would they buy it?', secs: 25 },
  { text: 'Do not smile. Everyone else may try to make you laugh from their seats.', secs: 20 },
  { text: 'Balance a pencil on one finger.', secs: 10 },
  { text: 'Hum a song. Your team has to name it.', secs: 25 },
  { text: 'Beat your teacher at rock, paper, scissors. Best of three.', secs: 30 },
];

// The team that finds the bottle keeps it or throws it to another team, before anyone knows what it says.
// change(score) is what happens to the team holding it, others is what every other team gains or loses,
// and swap lets the holder trade scores with any team.
export const BOTTLES = [
  { id: 'treasure', text: 'X marks the spot. You dug up 500 points!', change: () => 500 },
  { id: 'wind', text: 'The wind is at your back. Double your points, or gain 300 if that is more.', change: (s) => Math.max(s, 300) },
  { id: 'toll', text: 'You own this harbour. Every other team pays you 100.', change: (s, n) => 100 * (n - 1), others: -100 },
  { id: 'swap', text: 'All hands, change ships! Swap scores with any team you like.', swap: true },
  { id: 'leak', text: 'Your ship has sprung a leak. Lose 300.', change: () => -300 },
  { id: 'overboard', text: 'Half your cargo falls overboard. Lose half your points, or 200 if that is more.', change: (s) => -Math.max(Math.round(s / 2 / 5) * 5, 200) },
  { id: 'feast', text: 'You throw a feast for the whole fleet. Every other team gets 200.', change: () => 0, others: 200 },
];
