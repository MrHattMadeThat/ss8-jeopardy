// Warm, non-harsh Web Audio cues (muted easily from the top bar).

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(val) {
  muted = !!val;
}

function play(notes) {
  if (muted) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (const [offset, freq, dur, type = 'triangle', vol = 0.16] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(vol, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

export const sfx = {
  select: () => play([[0, 440, 0.08], [0.06, 554.37, 0.11]]),
  buzz: () => play([[0, 587.33, 0.09, 'sine', 0.2], [0.05, 880, 0.14, 'sine', 0.18]]),
  correct: () => play([[0, 523.25, 0.1], [0.08, 659.25, 0.1], [0.16, 783.99, 0.22]]),
  wrong: () => play([[0, 210, 0.15, 'sawtooth', 0.11], [0.14, 155, 0.24, 'sawtooth', 0.11]]),
  dailyDouble: () => play([
    [0, 392, 0.09],
    [0.08, 493.88, 0.09],
    [0.16, 587.33, 0.11],
    [0.25, 783.99, 0.34],
  ]),
  timeUp: () => play([[0, 660, 0.18], [0.22, 440, 0.24]]),
};
