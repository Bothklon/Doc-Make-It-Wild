/**
 * Zero-Dependency Web Audio SFX Synthesizer for Doc, Make It Wild!
 * Sounds: click, coin, tap, paperCut, tape, fanfare, oops, boxCheck + mute toggle.
 * Node/headless safe (no-ops cleanly when AudioContext is unavailable).
 */

const AUDIO_MUTE_KEY = 'dmiw_audio_muted_v1';

const MIN_INTERVAL_MS = {
  click: 45,
  coin: 110,
  tap: 50,
  paperCut: 90,
  tape: 90,
  fanfare: 300,
  oops: 220,
  boxCheck: 180,
};

export function createAudio() {
  let muted = false;
  try {
    if (typeof localStorage !== 'undefined') {
      muted = localStorage.getItem(AUDIO_MUTE_KEY) === '1';
    }
  } catch {}

  let ctx = null;
  let gain = null;
  const lastPlayed = new Map();

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return null;
    try {
      ctx = new AC();
      gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 0.16;
      gain.connect(ctx.destination);
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    const c = ensureCtx();
    if (!c) return false;
    if ((c.state === 'suspended' || c.state === 'interrupted') && typeof c.resume === 'function') {
      try { c.resume().catch(() => {}); } catch {}
    }
    return true;
  }

  function tone(freq, dur, type = 'sine', offset = 0, freqEnd = null, vol = 1) {
    const c = ensureCtx();
    if (!c || !gain || muted) return;
    try {
      const now = c.currentTime + offset;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.42 * vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(gain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  function play(name) {
    if (muted) return false;
    const now = Date.now();
    const minGap = MIN_INTERVAL_MS[name] || 50;
    if (now - (lastPlayed.get(name) || 0) < minGap) return false;
    lastPlayed.set(name, now);
    unlock();

    switch (name) {
      case 'click':
        tone(540, 0.055, 'triangle', 0, 380, 0.7);
        break;
      case 'coin':
        tone(880, 0.08, 'sine', 0, 1120, 0.8);
        tone(1320, 0.14, 'sine', 0.065, 1480, 0.75);
        break;
      case 'tap':
        tone(680, 0.07, 'sine', 0, 920, 0.85);
        break;
      case 'paperCut':
        tone(340, 0.08, 'sawtooth', 0, 210, 0.45);
        tone(520, 0.06, 'triangle', 0.04, 410, 0.4);
        break;
      case 'tape':
        tone(420, 0.06, 'triangle', 0, 620, 0.7);
        tone(760, 0.06, 'sine', 0.04, 840, 0.55);
        break;
      case 'fanfare':
        tone(523.25, 0.1, 'triangle', 0, null, 0.8);
        tone(659.25, 0.1, 'triangle', 0.09, null, 0.8);
        tone(783.99, 0.12, 'triangle', 0.18, null, 0.85);
        tone(1046.5, 0.24, 'sine', 0.28, null, 0.9);
        break;
      case 'oops':
        tone(330, 0.14, 'sawtooth', 0, 220, 0.65);
        tone(210, 0.22, 'triangle', 0.12, 145, 0.7);
        break;
      case 'boxCheck':
        tone(580, 0.08, 'square', 0, 440, 0.45);
        tone(440, 0.16, 'square', 0.1, 310, 0.5);
        break;
      default:
        tone(500, 0.05, 'sine');
    }
    return true;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (gain && ctx) {
      try { gain.gain.setValueAtTime(muted ? 0 : 0.16, ctx.currentTime); } catch {}
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(AUDIO_MUTE_KEY, muted ? '1' : '0');
      }
    } catch {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  return { play, unlock, isMuted, setMuted, toggleMute };
}
