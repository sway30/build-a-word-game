// Every sound is made here with the Web Audio API, no sound files: tile clicks that climb a
// pentatonic scale as a word grows, a chime for a cast word (brighter the longer the chain), a
// soft buzz for a miss, a paper whoosh for a reshuffle, a sparkle for a relic and a fanfare for a
// cleared stage. Muting is remembered between visits.
import { STORAGE } from './config.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
let context = null;
let master = null;
let muted = false;
try {
  muted = window.localStorage.getItem(STORAGE.mute) === '1';
} catch {
  muted = false;
}

function ready() {
  if (muted) return null;
  if (!context) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    context = new Context();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, { type = 'sine', volume = 0.3, attack = 0.005, slide = 0 } = {}) {
  const ctx = ready();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

function noise(start, length, { from = 800, to = 3000, volume = 0.25 } = {}) {
  const ctx = ready();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + length * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
}

const note = (step, base = 392) => base * 2 ** (SCALE[Math.min(step, SCALE.length - 1)] / 12);

export const sfx = {
  /** A wooden click, higher with each letter of the word being spelled. */
  tile(position) {
    tone(note(position), 0, 0.09, { type: 'triangle', volume: 0.28 });
    tone(note(position) * 2, 0, 0.04, { type: 'sine', volume: 0.08 });
  },
  untile() {
    tone(330, 0, 0.06, { type: 'triangle', volume: 0.15, slide: 0.8 });
  },
  /** A bell arpeggio; a longer chain starts it higher and adds notes. */
  cast(links, length) {
    const start = Math.min(links * 2, 6);
    const notes = 3 + Math.min(links, 3) + (length >= 6 ? 2 : 0);
    for (let i = 0; i < notes; i += 1) {
      tone(note(start + i, 523), i * 0.065, 0.5, { type: 'sine', volume: 0.22 });
      tone(note(start + i, 523) * 2.01, i * 0.065, 0.25, { type: 'triangle', volume: 0.05 });
    }
  },
  big() {
    [0, 4, 7, 12].forEach((step, i) => tone(523 * 2 ** (step / 12), 0.3 + i * 0.02, 1.1, { type: 'triangle', volume: 0.12, attack: 0.02 }));
    noise(0.3, 0.6, { from: 4000, to: 9000, volume: 0.06 });
  },
  miss() {
    tone(150, 0, 0.22, { type: 'square', volume: 0.08, slide: 0.7 });
    tone(110, 0.08, 0.2, { type: 'square', volume: 0.07, slide: 0.7 });
  },
  shuffle() {
    noise(0, 0.35, { from: 500, to: 4000, volume: 0.22 });
    for (let i = 0; i < 6; i += 1) tone(500 + i * 90, i * 0.04, 0.05, { type: 'triangle', volume: 0.1 });
  },
  relic() {
    for (let i = 0; i < 7; i += 1) tone(note(i + 4, 660), i * 0.05, 0.35, { type: 'sine', volume: 0.14 });
  },
  fanfare() {
    const line = [[0, 0.16], [4, 0.16], [7, 0.16], [12, 0.5], [7, 0.14], [12, 0.8]];
    let t = 0;
    for (const [step, length] of line) {
      tone(392 * 2 ** (step / 12), t, length + 0.1, { type: 'triangle', volume: 0.24 });
      tone(196 * 2 ** (step / 12), t, length + 0.1, { type: 'sine', volume: 0.12 });
      t += length;
    }
  },
  lose() {
    [7, 4, 0, -5].forEach((step, i) => tone(330 * 2 ** (step / 12), i * 0.22, 0.4, { type: 'triangle', volume: 0.18 }));
  },
};

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  try {
    window.localStorage.setItem(STORAGE.mute, muted ? '1' : '0');
  } catch {
    // Storage off: the choice lasts this visit.
  }
  if (!muted) ready();
  return muted;
}

/** Browsers start audio only after a gesture: call this from the first press. */
export const unlockAudio = () => ready();
