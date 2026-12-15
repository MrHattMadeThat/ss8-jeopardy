# Solo: The Voyage

Built 2026-12-14 in `src/solo.js` (the voyage scene is `sail` in `src/world.js`, the look is under SOLO in `src/sheet.css`).

## What makes it different

Each mode is a different kind of game, not the same board with fewer players.

| | Whole class | Duel | Solo |
|---|---|---|---|
| Who | A room of teams | Two students, one computer | One student, on their own |
| The fun | Big swings, the room watching | Speed: buzz first | A journey, with something chasing you |
| Against | The other teams | Each other | The Kraken, and your own last voyage |
| Shape | A board of 30 squares | A board of 30 squares | A route across the map, one stop at a time |
| After a question | The teacher talks about it | Straight on | The answer, why, and a link to learn more |
| Mistakes | Gone | Gone | They come back later, until you get them |
| Lasts | One class | 15 minutes | 5 to 10 minutes, and your chart grows from one voyage to the next |

Solo is the only mode where nobody is watching. So it can slow down and teach. Whole class and Duel are about who
wins; Solo is about what you know by the end.

## The game

**You sail a voyage across Champlain's map, and the Kraken follows you.** Each stop on the route is a question.

- **Right:** your ship sails on. Three right in a row fills the sails, and the next one takes you twice as far.
- **Wrong:** the Kraken gains on you. You see the right answer, the note, and a "learn more" link. Then the question
  goes into the Kraken's hold, and it comes back later in the voyage.
- **Reach port before the Kraken reaches you.** A voyage is 12 stops, or 6 for a quick one.

The board's values come back as a choice of route. At each stop the sea forks:

- **Shallow water** (a 100 or 200 question): safe, but the ship goes only a little way.
- **Deep water** (a 400 or 500 question): harder, but it carries you much further.

So the student picks how brave to be, and the old Jeopardy rule (harder is worth more) becomes something you can see on
the map.

Questions are multiple choice and the game marks them, like the Duel (keys `1` to `4`, or click). No buzzer: one
player. The clock is the wind: it can be turned off, so it never punishes slow readers.

## The surprises, in Solo

They are made for one player:

- **Message in a Bottle:** a bonus: extra distance, or a spyglass.
- **The Ghost Ship:** fog: the next question has no choices shown until you ask for them. If you answer without
  them, you sail twice as far.
- **Pirates:** a hard question. Get it right and take the pirates' spyglass; get it wrong and they take yours.
- **The Kraken:** the end of the voyage. If it has caught up, one last question (a Last Voyage question) decides it:
  right and you escape into port, wrong and down you go, with the same arms and splash as the opening.
- **The Captain's Dare** needs an audience, so it stays a whole-class thing.

**The spyglass** (one at the start, more from bottles and pirates): takes two wrong choices away.

## Your chart: here be monsters

Old maps drew monsters where nobody had been yet. Solo uses that.

- Every category is a corner of a chart. When you start, every corner has a sea monster in it.
- Get every question in a category right, over one or more voyages, and its monster swims off and the coast is drawn
  in. A category you keep missing keeps its monster.
- The chart is saved on that computer, under the name the student types. No account, nothing sent anywhere.
- At the end of a voyage: what you got right, what the Kraken still has in its hold, and **Save to a file**, so a
  teacher can collect them if they want to.

This is the part that brings a student back: a chart with three corners still full of monsters.

## Starting a voyage

Two steps, much shorter than the class setup:

1. **Your name** (the chart is saved under it; there is a list of names already on this computer).
2. **Where to sail:** This term, Canada and geography, Culture and fun, or pick categories. Quick voyage or full voyage.

## What it reuses

- The theatre and scenes: the ship, the Kraken, the waves, the splashes (`theatre.js`, `world.js`).
- The Duel's choice buttons and keys.
- The clue picker that avoids questions this computer saw lately.
- The "learn more" links being collected now (`src/links.js`, `docs/LEARN_MORE.md`). Solo is the first place they show.

## New pieces

- A route scene: the ship at the left, the Kraken's wake behind it, port at the right, buoys for the fork.
- The question card (the Duel's, with a wider answer page and the link).
- The chart page: six corners, each a monster or a drawn coast.
- Saving per name (`ss8-jeopardy-solo-<name>`), and the end-of-voyage file.

## Decided

- Each chart is saved on the computer, under the student's name (students sit at the same PCs).
- **Save your chart to a file** downloads it; **Open a saved chart** on the name page brings it back, on any computer.
  Opening a file adds to what that computer already has under the name; it never takes anything away.
- A miss lets the Kraken gain 10 leagues and it creeps 1.5 more each stop. It starts 24 behind, so one miss is a
  scare and two in a row is a fight. A stop is 5 to 12.5 leagues; a full voyage is about 103 leagues.
- The learn-more links show on the answer page as soon as `src/links.js` exists (see `docs/LEARN_MORE.md`).
