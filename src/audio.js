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

// Water: noise through a filter that slides from one pitch to another.
// Each part is [when, first pitch, last pitch, how long, how loud].
function rush(parts) {
  if (muted) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (const [offset, first, last, dur, vol] of parts) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(first, now + offset);
      filter.frequency.exponentialRampToValueAtTime(last, now + offset + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(vol, now + offset + dur * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now + offset);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

export const sfx = {
  dread: () => play([0, 0.42, 0.84].flatMap((t, i) => [[t, 73.42, 0.3, 'triangle', 0.22], [t + 0.2, 77.78, 0.24, 'triangle', 0.16 + i * 0.03]])),
  grab: () => { rush([[0, 900, 120, 0.35, 0.3]]); play([[0, 98, 0.3, 'sawtooth', 0.16], [0.08, 233, 0.07, 'square', 0.05], [0.2, 196, 0.09, 'square', 0.05], [0.36, 174, 0.12, 'square', 0.05]]); },
  splash: () => { rush([[0, 3200, 180, 1.1, 0.34], [0.12, 1400, 120, 1.5, 0.2]]); play([[0, 58, 0.5, 'sine', 0.3]]); },
  wave: () => rush([[0, 500, 1500, 0.5, 0.1], [0.4, 1500, 250, 0.7, 0.1]]),
  cannon: () => { rush([[0, 1400, 70, 0.7, 0.36]]); play([[0, 52, 0.4, 'sine', 0.32]]); },
  creak: () => play([[0, 178, 0.16, 'sawtooth', 0.035], [0.13, 205, 0.12, 'sawtooth', 0.03], [0.24, 160, 0.22, 'sawtooth', 0.035]]),
  knock: () => play([[0, 310, 0.05, 'square', 0.08], [0.02, 170, 0.09, 'triangle', 0.2]]),
  lift: () => rush([[0, 700, 2200, 0.16, 0.06], [0.14, 1500, 260, 0.55, 0.1]]),
  plop: () => { rush([[0, 1300, 220, 0.35, 0.12]]); play([[0, 190, 0.09, 'sine', 0.14], [0.06, 290, 0.08, 'sine', 0.1]]); },
  crack: () => { rush([[0, 4200, 900, 0.12, 0.2]]); play([[0, 130, 0.06, 'square', 0.1]]); },
  fanfare: () => play([[0, 293.66, 0.16], [0.15, 349.23, 0.16], [0.3, 440, 0.16], [0.45, 587.33, 0.6], [0.45, 440, 0.6, 'triangle', 0.1], [0.45, 293.66, 0.6, 'triangle', 0.1]]),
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
  ghost: () => play([0, 0.28, 0.56, 0.84, 1.12, 1.4, 1.7].flatMap((t, i) => [
    [t, 420 - i * 26, 0.7, 'sine', 0.12],
    [t + 0.05, 427 - i * 26, 0.7, 'sine', 0.08],
  ])),
  kraken: () => play([[0, 62, 0.6, 'sawtooth', 0.2], [0.35, 55, 0.7, 'sawtooth', 0.2], [0.75, 46, 1.1, 'sawtooth', 0.22], [0.78, 69, 0.9, 'triangle', 0.16]]),
  pirates: () => play([[0, 293.66, 0.14], [0.13, 293.66, 0.07], [0.2, 349.23, 0.14], [0.33, 440, 0.14], [0.46, 392, 0.14], [0.59, 293.66, 0.34]]),
  surprise: () => play([[0, 130, 0.05, 'square', 0.12], [0.06, 90, 0.07, 'square', 0.1], [0.3, 523.25, 0.12], [0.4, 622.25, 0.12], [0.5, 739.99, 0.3]]),
  timeUp: () => play([[0, 660, 0.18], [0.22, 440, 0.24]]),
};
