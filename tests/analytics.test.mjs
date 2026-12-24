/** Play counters: right event, once, and nothing personal. No network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCounter, createPlayTracker, EVENTS } from '../src/analytics.js';
import { createInitialState, buildRoom, advanceDay } from '../src/engine.js';
import { loadDataInNode } from '../src/data-store.js';

const data = await loadDataInNode();
const track = (state, opts) => {
  const names = [];
  return { names, t: createPlayTracker((n) => names.push(n), state, opts) };
};

test('analytics 1: a new clinic, a room, a case and a new day are counted once each', () => {
  const s = createInitialState(1, data);
  s.cash = 1e6;
  const { names, t } = track(s);
  t.onSave(s);
  t.onSave(s);
  const floor = s.buildings[0].floors[0];
  const slot = floor.slots.find((x) => !x.roomType);
  const type = ['laser_room', 'incision_room', 'mask_room'].find((r) => buildRoom(s, data, floor.floor, slot.slotId, r).ok);
  t.onSave(s);
  s.stats.casesDone += 1;
  s.lastResult = { mode: 'inject' };
  t.onSave(s);
  s.stats.casesDone += 1; // a staff case was approved: not played by the player
  t.onSave(s);
  advanceDay(s, data);
  t.onSave(s);
  assert.deepEqual(names, ['start', `build-${type}`, 'case-inject', 'day-2']);
});

test('analytics 2: loading an old or cloud save counts nothing; a wiped save counts a new start', () => {
  const old = createInitialState(1, data);
  old.day = 9;
  old.stats.casesDone = 12;
  old.lastResult = { mode: 'laser' };
  const a = track(old, { hasSave: true });
  a.t.onSave(old);
  assert.deepEqual(a.names, []);
  const b = track(createInitialState(1, data));
  b.t.onSave(old, { replaced: true });
  b.t.onSave(old);
  assert.deepEqual(b.names, []);
  b.t.onSave(createInitialState(1, data));
  assert.deepEqual(b.names, ['start']);
  b.t.onSave({});
  b.t.onSave(null);
});

test('analytics 3: waits for the script, sends once, ignores unknown names, survives a blocked script', () => {
  const make = () => {
    const on = {};
    const script = { addEventListener: (k, f) => { on[k] = f; } };
    return { on, win: {}, doc: { querySelector: () => script } };
  };
  const p = make();
  const hits = [];
  const count = createCounter(p);
  count('start');
  count('start');
  count('someone@example.com');
  count('toString');
  p.win.goatcounter = { count: (v) => hits.push(v) };
  p.on.load();
  count('day-2');
  count('day-2');
  assert.deepEqual(hits.map((x) => x.path), ['doc-make-it-wild/start', 'doc-make-it-wild/day-2']);
  assert.ok(hits.every((x) => x.event === true && Object.keys(x).sort().join() === 'event,path,title'));

  const q = make();
  const blocked = createCounter(q);
  blocked('start');
  q.on.error();
  blocked('day-2');
  createCounter({ win: {}, doc: { querySelector: () => null } })('start');
  q.win.goatcounter = { count: () => { throw new Error('x'); } };
  blocked('day-3');
});

test('analytics 4: every room and treatment has an event name, and the file works offline', () => {
  for (const id of Object.keys(data.buildings.roomTypes)) if (id !== 'counter') assert.ok(EVENTS[`build-${id}`], id);
  for (const m of ['inject', 'incision', 'surgery', 'laser', 'mask', 'whiten', 'lift']) assert.ok(EVENTS[`case-${m}`], m);
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes("'./src/analytics.js'"));
});
