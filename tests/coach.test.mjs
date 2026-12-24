import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadDataInNode } from '../src/data-store.js';
import { createInitialState, startConsult, inspectClue, askConsultTopic, getAvailableConsultTopics } from '../src/engine.js';
import { pickTip, placeBubble, COACH_STEPS } from '../src/coach.js';
import { GUIDE_SECTIONS } from '../src/guide.js';
import { EVENTS } from '../src/analytics.js';

const data = await loadDataInNode();
const fresh = () => createInitialState(20261225, data);
const id = (view) => pickTip(view)?.id ?? null;

test('coach 1: the first case walks through every step in order', () => {
  const state = fresh();
  const seen = [pickTip({ scene: 'hub', state })];
  startConsult(state, data);
  seen.push(pickTip({ scene: 'consult', state }));
  const client = data.clients.clients.find((c) => c.id === state.activeConsult.clientId);
  inspectClue(state, data, client.clues[0].id);
  seen.push(pickTip({ scene: 'consult', state }));
  askConsultTopic(state, data, getAvailableConsultTopics(state, data)[0].id);
  seen.push(pickTip({ scene: 'consult', state }));
  seen.push(pickTip({ scene: 'consult', pitchOpen: true, state }));
  seen.push(pickTip({ scene: 'cabinet_prep', state }));
  seen.push(pickTip({ scene: 'minigame', state }));
  assert.equal(pickTip({ scene: 'minigame', state, ready: true }), null);
  state.stats.casesDone = 1;
  seen.push(pickTip({ scene: 'result', state }));
  seen.push(pickTip({ scene: 'hub', state }));
  assert.deepEqual(seen.map((t) => t.step), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(seen.length, COACH_STEPS);
  assert.equal(seen.at(-1).last, true);
});

test('coach 2: silent for clinics that already play, on other tabs and in the second case', () => {
  const state = fresh();
  assert.equal(id({ scene: 'hub', tab: 'staff', state }), null);
  state.stats.casesDone = 1;
  for (const scene of ['consult', 'cabinet_prep', 'minigame']) assert.equal(id({ scene, state }), null, scene);
  state.stats.casesDone = 30;
  for (const scene of ['hub', 'consult', 'cabinet_prep', 'minigame', 'result']) assert.equal(id({ scene, state }), null, scene);
  assert.equal(id({ scene: 'hub', state, base: 30 }), 'hub', 'replay starts from the next case');
  assert.equal(id({ scene: 'hub', state: { stats: {} } }), 'hub', 'a missing count reads as a new clinic');
});

test('coach 3: detours have their own words, and every tip is short', () => {
  const state = fresh();
  const texts = ['start-consult', 'resume-case', 'next-day'].map((cta) => pickTip({ scene: 'hub', cta, state }).text);
  assert.equal(new Set(texts).size, 3);
  assert.equal(id({ scene: 'consult', state: { ...state, activeConsult: { walkedOut: true } } }), 'walkout');
  const play = ['inject', 'incision', 'surgery', 'laser', 'mask', 'whiten', 'lift'].map((mode) => pickTip({ scene: 'minigame', state: { ...state, activeCase: { mode } } }).text);
  assert.equal(new Set(play).size, 7);
  state.stats.casesDone = 1;
  const bad = pickTip({ scene: 'result', state: { ...state, lastResult: { needsExcuse: true } } }).text;
  assert.match(bad, /มุกแถ/);
  for (const t of [...texts, ...play, bad]) assert.ok(t.length <= 90, t);
  for (const c of data.clients.clients) assert.ok(c.clues?.length, `${c.id} needs a clue for step 2`);
});

test('coach 4: the bubble stays on screen and off the button', () => {
  for (const [top, bottom] of [[92, 568], [96, 640], [96, 844]]) {
    for (let y = top; y + 48 <= bottom; y += 12) {
      for (const place of ['above', 'below']) {
        const target = { top: y, bottom: y + 48 };
        const b = placeBubble({ target, height: 96, top, bottom, place });
        assert.ok(b.y >= top && b.y + 96 <= bottom, `${y} ${place}`);
        assert.ok(b.y + 96 <= target.top || b.y >= target.bottom, `covers ${y} ${place} ${bottom}`);
      }
    }
  }
});

test('coach 5: buttons it points at exist, it works offline, the guide opens with the short version', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const ui = read('src/ui.js');
  for (const act of ['confirm-pitch', 'open-pitch', 'start-minigame', 'back-to-hub']) assert.ok(ui.includes(`'data-act': '${act}'`), act);
  for (const cls of ['clinic-main-cta', 'consult-prop-hotspot', 'topic-btn', 'data-slot-empty', 'consult-action-bar']) assert.ok(ui.includes(cls), cls);
  assert.ok(read('sw.js').includes("'./src/coach.js'"));
  assert.ok(EVENTS['coach-done'] && EVENTS['coach-skip']);
  assert.equal(GUIDE_SECTIONS[0].steps.length, 5);
});
