/**
 * Zero-dependency Web Audio for Doc, Make It Wild!: every effect and every tune is made in code.
 * - Effects are short synth voices, softened by one low-pass filter so nothing gets shrill.
 * - Tunes are rendered once into a small looping buffer, so playing music needs no timer and no frame loop.
 * - Nothing starts before the first tap; the sound stops while the page is hidden or muted.
 * - Node/headless safe (no-ops cleanly when AudioContext is unavailable).
 */

const AUDIO_MUTE_KEY = 'dmiw_audio_muted_v1';
const MUSIC_OFF_KEY = 'dmiw_music_off_v1';

const SFX_LEVEL = 0.62;
const MUSIC_LEVEL = 0.5;
const MUSIC_DUCKED = 0.15;
const MUSIC_RATE = 22050; // mellow tunes need no more, and it halves the memory
const FADE = 0.35;

/* ==================== VOICES ==================== */

const NOTE_STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'A4' -> 440, 'C#5' -> 554.37 */
export function noteToFreq(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) return 0;
  const midi = 12 * (Number(m[3]) + 1) + NOTE_STEPS[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

const noiseBuffers = new WeakMap();

function getNoise(ctx) {
  let buf = noiseBuffers.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, Math.round(ctx.sampleRate), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let x = 20260724;
    for (let i = 0; i < d.length; i += 1) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      d[i] = x / 2147483648 - 1;
    }
    noiseBuffers.set(ctx, buf);
  }
  return buf;
}

/** Two building blocks, both starting at `t0` plus an offset: a pitched tone and a puff of noise. */
function createVoices(ctx, out, t0, boost = 1) {
  const envelope = (at, dur, vol, attack) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol * boost, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, attack + 0.01));
    return g;
  };
  const filtered = (src, filter, at, dur) => {
    if (!filter) return src;
    const f = ctx.createBiquadFilter();
    f.type = filter.type || 'lowpass';
    f.frequency.setValueAtTime(filter.freq, at);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, at + dur);
    f.Q.value = filter.q || 0.7;
    src.connect(f);
    return f;
  };
  return {
    tone({ f, to = 0, at = 0, dur = 0.1, type = 'sine', vol = 0.5, attack = 0.006, filter = null }) {
      const start = t0 + at;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, start);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
      const g = envelope(start, dur, vol, attack);
      filtered(osc, filter, start, dur).connect(g);
      g.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    },
    noise({ at = 0, dur = 0.1, vol = 0.4, attack = 0.004, freq = 2000, to = 0, q = 0.8, type = 'bandpass' }) {
      const start = t0 + at;
      const src = ctx.createBufferSource();
      src.buffer = getNoise(ctx);
      src.loop = true;
      const g = envelope(start, dur, vol, attack);
      filtered(src, { type, freq, to, q }, start, dur).connect(g);
      g.connect(out);
      src.start(start, (at * 7.3) % 0.9);
      src.stop(start + dur + 0.03);
    },
  };
}

/* ==================== EFFECTS ==================== */

/** name -> { gap: shortest time between two plays (ms), boost: loudness trim, duck: seconds the music steps back, make } */
export const SFX = {
  // Buttons and money
  click: { gap: 45, boost: 2, make: (v) => {
    v.noise({ dur: 0.03, vol: 0.3, freq: 2600, q: 1.2 });
    v.tone({ f: 540, to: 380, dur: 0.06, type: 'triangle', vol: 0.42 });
  } },
  deny: { gap: 200, make: (v) => {
    v.tone({ f: 233, dur: 0.1, type: 'triangle', vol: 0.55 });
    v.tone({ f: 185, at: 0.11, dur: 0.16, type: 'triangle', vol: 0.55 });
  } },
  coin: { gap: 110, make: (v) => {
    v.noise({ dur: 0.05, vol: 0.22, freq: 5200, q: 2 });
    v.tone({ f: 987.8, dur: 0.09, vol: 0.4 });
    v.tone({ f: 1318.5, at: 0.07, dur: 0.32, vol: 0.45 });
    v.tone({ f: 2637, at: 0.07, dur: 0.14, vol: 0.1 });
  } },
  // Clinic life
  doorbell: { gap: 400, make: (v) => {
    for (const [f, at] of [[1174.7, 0], [932.3, 0.2]]) {
      v.tone({ f, at, dur: 0.5, vol: 0.36 });
      v.tone({ f: f * 2.76, at, dur: 0.12, vol: 0.08 });
    }
  } },
  newDay: { gap: 500, duck: 0.8, make: (v) => {
    ['G4', 'C5', 'E5', 'G5'].forEach((n, i) => {
      v.tone({ f: noteToFreq(n), at: i * 0.11, dur: 0.34, type: 'triangle', vol: 0.4 });
    });
    v.tone({ f: 2100, to: 2900, at: 0.5, dur: 0.07, vol: 0.12 }); // two chirps
    v.tone({ f: 2200, to: 3000, at: 0.61, dur: 0.07, vol: 0.12 });
  } },
  build: { gap: 300, duck: 0.6, make: (v) => {
    for (const at of [0, 0.14, 0.28]) {
      v.noise({ at, dur: 0.05, vol: 0.5, freq: 1100, q: 1.6 });
      v.tone({ f: 210, to: 130, at, dur: 0.09, type: 'triangle', vol: 0.6 });
    }
    v.tone({ f: 784, at: 0.44, dur: 0.12, vol: 0.34 });
    v.tone({ f: 1174.7, at: 0.53, dur: 0.34, vol: 0.34 });
  } },
  demolish: { gap: 300, boost: 1.5, duck: 0.6, make: (v) => {
    v.tone({ f: 150, to: 62, dur: 0.24, type: 'triangle', vol: 0.75 });
    [0, 0.07, 0.12, 0.2, 0.27, 0.36].forEach((at, i) => {
      v.noise({ at, dur: 0.09, vol: 0.5 - i * 0.06, freq: 1500 - i * 150, q: 0.9 });
    });
  } },
  // Consultation
  clue: { gap: 120, make: (v) => {
    v.tone({ f: 587.3, dur: 0.09, type: 'triangle', vol: 0.42 });
    v.tone({ f: 830.6, at: 0.08, dur: 0.09, type: 'triangle', vol: 0.42 });
    v.tone({ f: 1244.5, at: 0.16, dur: 0.3, vol: 0.36 });
  } },
  /** The client answers in mumbles. `seed` keeps one voice per client. */
  talk: { gap: 180, boost: 3.2, make: (v, { seed = 0 } = {}) => {
    const s = Math.abs(Math.trunc(Number(seed) || 0));
    const base = 170 + (s % 9) * 19;
    const count = 4 + (s % 3);
    for (let i = 0; i < count; i += 1) {
      const f = base * (1 + (((s >> (i % 8)) + i * 5) % 7) * 0.05);
      v.tone({
        f, to: f * (i === count - 1 ? 1.32 : 0.92), at: i * 0.085, dur: 0.085, type: 'sawtooth', vol: 0.5, attack: 0.012,
        filter: { type: 'bandpass', freq: 620 + ((s + i * 3) % 5) * 190, q: 2.2 },
      });
    }
  } },
  glove: { gap: 250, make: (v) => {
    v.tone({ f: 190, to: 430, dur: 0.16, type: 'triangle', vol: 0.3, attack: 0.03 });
    v.noise({ at: 0.17, dur: 0.05, vol: 0.75, freq: 1700, q: 0.9 });
    v.tone({ f: 320, to: 150, at: 0.17, dur: 0.08, type: 'triangle', vol: 0.5 });
  } },
  boxCheck: { gap: 180, duck: 0.9, make: (v) => {
    for (const at of [0, 0.3]) {
      v.tone({ f: 622, at, dur: 0.15, type: 'triangle', vol: 0.5 });
      v.tone({ f: 466, at: at + 0.15, dur: 0.15, type: 'triangle', vol: 0.5 });
    }
  } },
  // Mini games
  tap: { gap: 50, boost: 2, make: (v) => {
    v.tone({ f: 420, to: 820, dur: 0.07, vol: 0.5 });
    v.tone({ f: 1046.5, at: 0.05, dur: 0.11, vol: 0.2 });
  } },
  perfect: { gap: 60, boost: 1.5, make: (v) => {
    v.tone({ f: 420, to: 820, dur: 0.07, vol: 0.5 });
    ['E6', 'G6', 'C7'].forEach((n, i) => v.tone({ f: noteToFreq(n), at: 0.05 + i * 0.05, dur: 0.16, vol: 0.2 }));
  } },
  oops: { gap: 220, make: (v) => {
    v.tone({ f: 360, to: 210, dur: 0.16, type: 'triangle', vol: 0.55 });
    v.tone({ f: 250, to: 140, at: 0.13, dur: 0.2, type: 'triangle', vol: 0.55 });
  } },
  paperCut: { gap: 90, boost: 2.4, make: (v) => {
    v.noise({ dur: 0.07, vol: 0.55, freq: 2400, to: 4200, q: 1.1 });
    v.noise({ at: 0.09, dur: 0.06, vol: 0.45, freq: 3000, to: 4800, q: 1.1 });
  } },
  trace: { gap: 105, boost: 2.2, make: (v) => {
    v.noise({ dur: 0.075, vol: 0.2, attack: 0.02, freq: 3100, q: 1.3 });
  } },
  tape: { gap: 90, make: (v) => {
    v.noise({ dur: 0.13, vol: 0.45, attack: 0.02, freq: 1300, to: 3600, q: 1.4 });
    v.tone({ f: 260, to: 170, at: 0.12, dur: 0.07, type: 'triangle', vol: 0.55 });
  } },
  laser: { gap: 120, boost: 1.6, make: (v) => {
    v.tone({ f: 330, to: 350, dur: 0.14, type: 'triangle', vol: 0.16, attack: 0.03 });
    v.tone({ f: 990, to: 1050, dur: 0.12, vol: 0.05, attack: 0.03 });
  } },
  hot: { gap: 500, make: (v) => {
    v.tone({ f: 880, dur: 0.09, type: 'triangle', vol: 0.42 });
    v.tone({ f: 880, at: 0.14, dur: 0.09, type: 'triangle', vol: 0.42 });
  } },
  sizzle: { gap: 400, boost: 1.4, make: (v) => {
    v.noise({ dur: 0.6, vol: 0.4, attack: 0.03, freq: 4600, to: 2200, q: 0.7 });
    v.tone({ f: 420, to: 150, dur: 0.42, type: 'triangle', vol: 0.4 });
  } },
  smear: { gap: 150, boost: 2.2, make: (v) => {
    v.noise({ dur: 0.15, vol: 0.3, attack: 0.05, freq: 480, to: 900, q: 1.3 });
  } },
  ready: { gap: 300, make: (v) => {
    v.tone({ f: 1046.5, dur: 0.16, vol: 0.38 });
    v.tone({ f: 1568, at: 0.1, dur: 0.36, vol: 0.38 });
  } },
  peel: { gap: 300, make: (v) => {
    v.noise({ dur: 0.3, vol: 0.5, attack: 0.05, freq: 900, to: 4200, q: 1.5 });
    v.tone({ f: 300, to: 760, at: 0.24, dur: 0.1, vol: 0.4 });
  } },
  browOff: { gap: 400, make: (v) => {
    v.noise({ dur: 0.22, vol: 0.6, attack: 0.02, freq: 1200, to: 4600, q: 1.2 });
    v.tone({ f: 900, to: 180, at: 0.22, dur: 0.12, vol: 0.6 });
    v.tone({ f: 240, to: 480, at: 0.4, dur: 0.24, type: 'triangle', vol: 0.4 });
  } },
  // Results: five stars, four, three, and the sad trombone
  fanfare: { gap: 300, duck: 1.3, make: (v) => {
    ['C5', 'E5', 'G5'].forEach((n, i) => v.tone({ f: noteToFreq(n), at: i * 0.09, dur: 0.14, type: 'triangle', vol: 0.42 }));
    ['C5', 'E5', 'G5', 'C6'].forEach((n) => v.tone({ f: noteToFreq(n), at: 0.29, dur: 0.7, type: 'triangle', vol: 0.22 }));
    ['G6', 'C7', 'E7'].forEach((n, i) => v.tone({ f: noteToFreq(n), at: 0.42 + i * 0.07, dur: 0.22, vol: 0.09 }));
  } },
  good: { gap: 300, duck: 0.7, make: (v) => {
    ['G4', 'C5', 'E5'].forEach((n, i) => v.tone({ f: noteToFreq(n), at: i * 0.1, dur: i === 2 ? 0.42 : 0.14, type: 'triangle', vol: 0.44 }));
  } },
  meh: { gap: 300, duck: 0.7, make: (v) => {
    v.tone({ f: noteToFreq('E5'), dur: 0.18, type: 'triangle', vol: 0.44 });
    v.tone({ f: noteToFreq('D#5'), to: noteToFreq('D5'), at: 0.18, dur: 0.36, type: 'triangle', vol: 0.44 });
  } },
  fail: { gap: 300, duck: 1.5, make: (v) => {
    const horn = { type: 'sawtooth', attack: 0.03, vol: 0.4, filter: { freq: 1100, q: 1.2 } };
    ['A#3', 'A3', 'G#3'].forEach((n, i) => v.tone({ ...horn, f: noteToFreq(n), at: i * 0.24, dur: 0.24 }));
    v.tone({ ...horn, f: noteToFreq('G3'), to: noteToFreq('E3'), at: 0.72, dur: 0.7 });
  } },
};

/* ==================== TUNES ==================== */

/** One string per bar, eight eighth notes; '.' is a rest. */
export const TRACKS = {
  // Lounge bossa for the building and the result page: a clinic that wants to look expensive
  clinic: {
    bpm: 108,
    swing: 0.07,
    level: 1,
    groove: 'bossa',
    chords: ['C E G A', 'A C# E G', 'D F A C', 'G B D F', 'E G B D', 'A C# E G', 'D F A C', 'G B D F',
      'F A C E', 'F G# C D', 'E G B D', 'A C# E G', 'D F A C', 'G B D F', 'C E G A', 'G B D F'],
    lead: ['E5 . G5 . A5 G5 . E5', 'C#5 . E5 . G5 . E5 .', 'F5 . A5 . C6 A5 . F5', 'D5 . F5 . B4 . . .',
      'G5 . B5 . A5 G5 . E5', 'C#5 . E5 G5 . . A5 .', 'F5 E5 D5 . A4 . D5 .', 'F5 . D5 . B4 . G4 .',
      'A5 . . A5 G5 . F5 .', 'G#5 . . G#5 G5 . F5 .', 'G5 . E5 . B4 . D5 E5', 'C#5 . . . E5 . . .',
      'D5 . F5 . A5 . G5 F5', 'E5 . D5 . B4 . D5 .', 'C5 . E5 . G5 . A5 .', 'G5 . . . F5 . D5 .'],
  },
  // Tiptoe tune for questioning a client and rummaging in the cabinet
  snoop: {
    bpm: 100,
    swing: 0.1,
    level: 0.95,
    groove: 'tiptoe',
    chords: ['A C E', 'A C E', 'D F A', 'E G# B', 'A C E', 'F A C', 'B D# A', 'E G# D',
      'A C E', 'A C E', 'D F A', 'E G# B', 'A C E', 'F A C', 'B D# A', 'E G# D'],
    lead: ['A4 . . C5 . . E5 .', 'D#5 . E5 . C5 . . .', 'D5 . . F5 . . A5 .', 'G#5 . E5 . B4 . . .',
      'A4 . C5 . B4 . A#4 .', 'A4 . . C5 F5 . . .', 'D#5 . F#5 . A5 . F#5 .', 'E5 . . . G#4 . B4 .',
      'C5 . . E5 . . A5 .', 'G#5 . A5 . E5 . . .', 'F5 . . D5 . . A4 .', 'B4 . D5 . G#4 . . .',
      'A4 B4 C5 . E5 . C5 .', 'A5 . . F5 C5 . . .', 'B4 . D#5 . F#5 . A5 .', 'G#5 . E5 . . . . .'],
  },
  // Ticking clock for the mini games: busy hands, no panic
  treat: {
    bpm: 132,
    swing: 0,
    level: 0.85,
    groove: 'tick',
    chords: ['E G B', 'E G B', 'C E G', 'D F# A', 'E G B', 'G B D', 'A C E', 'B D# F#'],
    lead: ['E5 . B4 E5 . G5 . E5', 'F#5 . B4 F#5 . G5 . .', 'E5 . C5 E5 . G5 . E5', 'D5 . A4 D5 . F#5 . .',
      'E5 . B4 E5 . G5 . B5', 'A5 . G5 . D5 . G5 .', 'C5 . E5 . A5 . G5 E5', 'F#5 . D#5 . B4 . D#5 .'],
  },
};

const BEATS_PER_BAR = 4;
const TAIL_SECONDS = 1.2;

export function getTrackSeconds(track) {
  return (track.lead.length * BEATS_PER_BAR * 60) / track.bpm;
}

function writeTrack(ctx, out, track) {
  const v = createVoices(ctx, out, 0.0);
  const beat = 60 / track.bpm;
  const half = beat / 2;
  // Swing pushes every second eighth note a little late
  const slot = (bar, i) => bar * BEATS_PER_BAR * beat + i * half + (i % 2 ? track.swing * beat : 0);
  const mallet = (f, at, vol, dur = 0.42) => {
    v.tone({ f, at, dur, type: 'triangle', vol });
    v.tone({ f: f * 4, at, dur: 0.06, vol: vol * 0.16 });
  };
  const bass = (n, at, dur) => v.tone({ f: noteToFreq(`${n}3`) / (/^[EFGAB]/.test(n) ? 2 : 1), at, dur, type: 'triangle', vol: 0.4, attack: 0.012 });
  const shaker = (at, vol) => v.noise({ at, dur: 0.045, vol, freq: 6000, q: 0.8, attack: 0.008 });
  const snap = (at, vol) => v.noise({ at, dur: 0.06, vol, freq: 1900, q: 2.6 });

  track.lead.forEach((bar, b) => {
    const chord = track.chords[b].split(' ');
    const fifth = chord[2];
    bar.split(' ').forEach((n, i) => {
      if (n !== '.') mallet(noteToFreq(n), slot(b, i), track.groove === 'tiptoe' ? 0.3 : 0.27, track.groove === 'tiptoe' ? 0.24 : 0.42);
    });
    const strum = (i, dur, vol) => chord.slice(1).forEach((n, k) => {
      v.tone({ f: noteToFreq(`${n}4`), at: slot(b, i) + k * 0.009, dur, vol, type: 'triangle', attack: 0.01 });
    });
    if (track.groove === 'bossa') {
      bass(chord[0], slot(b, 0), beat * 1.3);
      bass(fifth, slot(b, 3), half);
      bass(fifth, slot(b, 4), beat * 1.3);
      bass(chord[0], slot(b, 7), half);
      for (const i of b % 2 ? [1, 4, 7] : [0, 3, 6]) strum(i, 0.3, 0.075);
      for (let i = 0; i < 8; i += 1) shaker(slot(b, i), i % 4 === 2 ? 0.1 : 0.05);
      for (const i of b % 2 ? [2, 4] : [0, 3, 6]) snap(slot(b, i), 0.12);
    } else if (track.groove === 'tiptoe') {
      [chord[0], fifth, chord[0], chord[1]].forEach((n, i) => bass(n, slot(b, i * 2), 0.24));
      strum(3, 0.12, 0.07);
      strum(7, 0.12, 0.07);
      snap(slot(b, 2), 0.26);
      snap(slot(b, 6), 0.26);
    } else {
      for (let i = 0; i < 8; i += 1) bass(i === 3 || i === 7 ? fifth : chord[0], slot(b, i), 0.15);
      strum(2, 0.12, 0.07);
      strum(6, 0.12, 0.07);
      for (let i = 0; i < 4; i += 1) v.tone({ f: i % 2 ? 1500 : 2000, at: slot(b, i * 2), dur: 0.03, vol: 0.12 });
      for (let i = 1; i < 8; i += 2) shaker(slot(b, i), 0.07);
    }
  });
}

/** Renders one tune. The ring-out after the last bar is folded onto the start, so the loop has no gap. */
export async function renderTrack(id) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const track = TRACKS[id];
  if (!OAC || !track) return null;
  const length = Math.round(getTrackSeconds(track) * MUSIC_RATE);
  const off = new OAC(1, length + Math.round(TAIL_SECONDS * MUSIC_RATE), MUSIC_RATE);
  const out = off.createGain();
  out.gain.value = track.level;
  out.connect(off.destination);
  writeTrack(off, out, track);
  const full = await off.startRendering();
  const src = full.getChannelData(0);
  const loop = off.createBuffer(1, length, MUSIC_RATE);
  const dst = loop.getChannelData(0);
  dst.set(src.subarray(0, length));
  for (let i = length; i < src.length; i += 1) dst[i - length] += src[i];
  return loop;
}

const MUSIC_FOR_SCENE = {
  hub: 'clinic',
  result: 'clinic',
  consult: 'snoop',
  cabinet_prep: 'snoop',
  minigame: 'treat',
  // 'start' stays silent: that screen has no sound button yet
};

/* ==================== PLAYER ==================== */

function readFlag(key) {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key, on) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, on ? '1' : '0');
  } catch {}
}

export function createAudio() {
  let muted = readFlag(AUDIO_MUTE_KEY);
  let musicOff = readFlag(MUSIC_OFF_KEY);

  let ctx = null;
  let sfxBus = null;
  let musicBus = null;
  let touched = false; // browsers allow sound only after a tap
  let wantedTrack = null;
  let playing = null; // { id, src, gain }
  const buffers = new Map(); // id -> promise of a rendered tune
  const lastPlayed = new Map();

  const isHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return null;
    try {
      // iPhone: follow the silent switch and leave the player's own music running
      if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch {}
    try {
      const c = new AC();
      const limiter = c.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.18;
      limiter.connect(c.destination);
      const soften = c.createBiquadFilter();
      soften.type = 'lowpass';
      soften.frequency.value = 6500;
      soften.connect(limiter);
      sfxBus = c.createGain();
      sfxBus.gain.value = SFX_LEVEL;
      sfxBus.connect(soften);
      musicBus = c.createGain();
      musicBus.gain.value = MUSIC_LEVEL;
      musicBus.connect(limiter);
      ctx = c;
      return ctx;
    } catch {
      return null;
    }
  }

  /** Runs the sound engine only while someone can hear it. */
  function syncPower() {
    if (!ctx) return;
    try {
      if (muted || isHidden()) {
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (touched && ctx.state !== 'running') {
        ctx.resume().catch(() => {});
      }
    } catch {}
  }

  function unlock() {
    touched = true;
    if (muted || !ensureCtx()) return false;
    syncPower();
    syncMusic();
    return true;
  }

  function stopMusic() {
    if (!playing) return;
    const { src, gain } = playing;
    playing = null;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, FADE / 3);
      src.stop(now + FADE * 2);
    } catch {}
  }

  function syncMusic() {
    if (!ctx || !touched) return;
    const id = muted || musicOff ? null : wantedTrack;
    if (playing?.id === id) return;
    stopMusic();
    if (!id) return;
    if (!buffers.has(id)) buffers.set(id, renderTrack(id).catch(() => null));
    buffers.get(id).then((buffer) => {
      // The player may have moved on while the tune was being rendered
      if (!buffer || playing || muted || musicOff || wantedTrack !== id) return;
      try {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        src.buffer = buffer;
        src.loop = true;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(1, now + FADE);
        src.connect(gain);
        gain.connect(musicBus);
        src.start(now);
        playing = { id, src, gain };
      } catch {}
    });
  }

  function duck(seconds) {
    try {
      const now = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(now);
      musicBus.gain.setTargetAtTime(MUSIC_DUCKED, now, 0.04);
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL, now + seconds, 0.25);
    } catch {}
  }

  function play(name, opts) {
    const spec = SFX[name];
    if (!spec || muted || isHidden()) return false;
    const now = Date.now();
    if (now - (lastPlayed.get(name) || 0) < spec.gap) return false;
    lastPlayed.set(name, now);
    if (!unlock()) return true;
    try {
      spec.make(createVoices(ctx, sfxBus, ctx.currentTime + 0.005, spec.boost), opts);
      if (spec.duck) duck(spec.duck);
    } catch {}
    return true;
  }

  /** Tells the player which scene is on screen; the tune changes only when the mood does. */
  function setScene(scene) {
    wantedTrack = MUSIC_FOR_SCENE[scene] || null;
    syncMusic();
  }

  function setMuted(next) {
    muted = Boolean(next);
    writeFlag(AUDIO_MUTE_KEY, muted);
    if (muted) {
      syncMusic();
      syncPower();
    } else {
      unlock();
    }
    return muted;
  }

  function setMusicOff(next) {
    musicOff = Boolean(next);
    writeFlag(MUSIC_OFF_KEY, musicOff);
    syncMusic();
    return musicOff;
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    // Stays on: an iPhone call or alarm can pause the sound again at any time
    const onGesture = () => {
      if (!touched || (ctx && ctx.state !== 'running')) unlock();
    };
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
      window.addEventListener(type, onGesture, { capture: true, passive: true });
    }
    window.addEventListener('pageshow', syncPower);
    document.addEventListener('visibilitychange', syncPower);
  }

  return {
    play,
    unlock,
    setScene,
    isMuted: () => muted,
    setMuted,
    toggleMute: () => setMuted(!muted),
    isMusicOff: () => musicOff,
    toggleMusic: () => setMusicOff(!musicOff),
    /** For automated QA only. */
    inspect: () => ({ state: ctx?.state || 'none', track: playing?.id || null, wanted: wantedTrack }),
  };
}
