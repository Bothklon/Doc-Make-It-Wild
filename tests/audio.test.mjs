import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SFX, TRACKS, createAudio, getTrackSeconds, noteToFreq } from '../src/audio.js';

test('audio: works silently where there is no sound engine, and mute is remembered in the call', () => {
  const audio = createAudio();
  audio.setScene('hub');
  assert.equal(audio.play('click'), true);
  assert.equal(audio.play('no-such-sound'), false);
  assert.equal(audio.setMuted(true), true);
  assert.equal(audio.play('coin'), false);
  assert.equal(audio.toggleMute(), false);
  assert.equal(audio.toggleMusic(), true);
  assert.equal(audio.isMusicOff(), true);
});

test('audio: every sound the game asks for exists', () => {
  for (const file of ['ui.js', 'minigames.js']) {
    const src = fs.readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
    for (const [, args] of src.matchAll(/(?:audio\.play|onSound)\(([^;\n]*)\)/g)) {
      for (const [, name] of args.matchAll(/(?:^|[?:|(] ?)'([a-zA-Z]+)'/g)) assert.ok(SFX[name], `${file}: ${name}`);
    }
  }
});

test('audio: every tune has full bars and real notes', () => {
  assert.ok(Math.abs(noteToFreq('A4') - 440) < 1e-9);
  for (const [id, track] of Object.entries(TRACKS)) {
    assert.equal(track.chords.length, track.lead.length, id);
    assert.ok(getTrackSeconds(track) < 45, id);
    for (const bar of track.lead) {
      const slots = bar.split(' ');
      assert.equal(slots.length, 8, `${id}: ${bar}`);
      for (const n of slots) if (n !== '.') assert.ok(noteToFreq(n) > 0, `${id}: ${n}`);
    }
    for (const chord of track.chords) {
      assert.ok(chord.split(' ').length >= 3, `${id}: ${chord}`);
      for (const n of chord.split(' ')) assert.ok(noteToFreq(`${n}4`) > 0, `${id}: ${n}`);
    }
  }
});

test('audio: each effect only uses envelopes a sound engine accepts', () => {
  for (const [name, spec] of Object.entries(SFX)) {
    let count = 0;
    const check = (o) => {
      count += 1;
      for (const k of ['f', 'to', 'at', 'dur', 'vol', 'freq']) if (o[k] !== undefined) assert.ok(Number.isFinite(o[k]) && o[k] >= 0, `${name}.${k}`);
      assert.ok((o.at || 0) + (o.dur || 0) <= 1.5, `${name} is short`);
    };
    spec.make({ tone: check, noise: check }, { seed: 987654321 });
    assert.ok(count > 0, name);
  }
});
