import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDataInNode } from '../src/data-store.js';
import { createInitialState, startConsult, pitchCourse, completeProcedure, buildRoom, hireStaff, peekNextClient, advanceDay, formatClientLine, rejectClient } from '../src/engine.js';
import { normalizeState, exportSaveCode, importSaveCode } from '../src/save.js';
import * as G from '../src/goals.js';

const data = await loadDataInNode();
const reload = (s) => normalizeState(JSON.parse(JSON.stringify(s)), data);
const ORDER = ['mask_room', 'incision_room', 'laser_room', 'stairs_f2', 'surgery_room', 'whiten_room', 'lift_room', 'photo_studio', 'vip_lounge', 'stairs_f3', 'recovery_ward', 'hair_room', 'brow_room', 'lip_room'];

function clinic(seed = 7) {
  const s = createInitialState(seed, data);
  s.cash = 500000;
  s.stats.casesDone = 1;
  G.settleGoals(s);
  return s;
}
const freeSlot = (s, floor) => s.buildings[0].floors[floor - 1].slots.find((x) => !x.roomType).slotId;
function build(s, id) {
  const floor = id === 'stairs_f2'
    ? 1
    : id === 'stairs_f3'
      ? 2
      : (s.buildings[0].floors.find((f) => f.unlocked && f.slots.some((x) => !x.roomType))?.floor || 1);
  assert.ok(buildRoom(s, data, floor, freeSlot(s, floor), id).ok, id);
}

test('goals 1. order, ticks, money line, and a tick is never taken back', () => {
  const s = createInitialState(1, data);
  assert.equal(G.getCurrentGoal(s, data).id, 'first_case');
  assert.deepEqual(G.settleGoals(s), []);
  s.stats.casesDone = 1;
  assert.deepEqual(G.settleGoals(s), ['first_case']);
  assert.equal(G.getCurrentGoal(s, data).id, 'second_room');
  // Hiring early is ticked and skipped later
  assert.ok(hireStaff(s, data, 'nurse_assist').ok);
  assert.deepEqual(G.settleGoals(s), ['first_hire']);
  assert.ok(buildRoom(s, data, 1, 'f1_s2', 'mask_room').ok);
  G.settleGoals(s);
  s.cash = 1000;
  assert.deepEqual([G.getCurrentGoal(s, data).id, G.getCurrentGoal(s, data).short], ['floor_2', 4500]);
  s.staff = [];
  assert.deepEqual(G.settleGoals(s), []);
  assert.ok(s.story.goals.includes('first_hire'));
  s.cash = 100000;
  build(s, 'stairs_f2');
  build(s, 'stairs_f3');
  assert.deepEqual(G.settleGoals(s), ['floor_2', 'floor_3']);
  assert.equal(G.getCurrentGoal(s, data).id, 'all_rooms');
  s.story.goals = [...G.GOAL_IDS];
  assert.equal(G.getCurrentGoal(s, data), null);
});

test('goals 2. old saves: what is built is ticked quietly, no opening, five-star count starts at zero', () => {
  const s = clinic();
  build(s, 'stairs_f2');
  build(s, 'stairs_f3');
  delete s.story;
  const old = reload(s);
  assert.equal(old.story.intro, true);
  assert.equal(old.story.five, 0);
  assert.deepEqual(old.story.goals, ['first_case', 'floor_2', 'floor_3']);
  assert.deepEqual(G.settleGoals(old), []);
  assert.equal(reload(createInitialState(1, data)).story.intro, false);
  const broken = normalizeState({ ...s, story: { goals: 'x', five: 'NaN', asked: ['zzz', 'mask_room'], ask: { id: 'nope' } } }, data).story;
  assert.deepEqual(broken, { intro: false, goals: [], five: 0, asked: ['mask_room'], last: 0, ask: null, brand: 0 });
});

test('goals 3. requests come one at a time, in order, and the same person returns to the finished room', () => {
  const s = clinic(20261225);
  for (const id of ORDER) {
    const visitor = G.getVisitor(s, data);
    assert.equal(visitor?.id, id);
    const who = G.getRequester(s, data, visitor).record;
    assert.ok(G.acceptRequest(s, data, id));
    assert.equal(G.getVisitor(s, data), null);
    // Before the room exists nobody returns
    const other = startConsult(s, data);
    assert.ok(other.ok && !other.consult.askId);
    rejectClient(s);
    build(s, id);
    const loaded = importSaveCode(exportSaveCode(s), data).state;
    assert.deepEqual(loaded.story, s.story);
    assert.equal(peekNextClient(s, data).displayName, who.displayName);
    assert.ok(s.story.ask, 'peeking does not use the request up');
    const { consult } = startConsult(s, data);
    assert.equal(consult.askId, id);
    for (const k of ['clientId', 'archetypeId', 'lookSeed', 'displayName']) assert.equal(consult[k], who[k], `${id}.${k}`);
    if (['mask_room', 'incision_room', 'laser_room', 'surgery_room', 'whiten_room', 'lift_room', 'hair_room', 'brow_room', 'lip_room'].includes(id)) assert.equal(`${consult.mode}_room`, id);
    assert.equal(consult.lastReply, formatClientLine(data, consult, visitor.back));
    rejectClient(s);
    assert.equal(G.getVisitor(s, data), null, 'one a day');
    s.day += 1;
    s.clientsToday = 0;
  }
  assert.equal(G.getVisitor(s, data), null);
});

test('goals 4. the request follows the case to the result: good, average and bad work', () => {
  for (const [score, key] of [[98, 'good'], [66, null], [10, 'bad']]) {
    const s = clinic(5);
    G.acceptRequest(s, data, 'mask_room');
    build(s, 'mask_room');
    startConsult(s, data);
    s.reputation = 5;
    let tries = 0;
    while (!s.activeCase && tries < 40) { s.activeConsult.patience = 90; s.activeConsult.walkedOut = false; pitchCourse(s, data, 'msk_std', 'direct'); tries += 1; }
    const { result } = completeProcedure(s, data, { score });
    assert.equal(result.askId, 'mask_room');
    const line = G.getRequestReaction(data, result);
    assert.equal(line, key ? data.goals.requests[0][key] : null, `${score} -> ${result.stars}`);
    assert.equal(s.story.five, result.stars === 5 ? 1 : 0);
  }
  assert.equal(G.getRequestReaction(data, { stars: 5 }), null);
});

test('goals 5. skip rules: owned rooms, last slot, angry page, PR needs an admin, one reminder after 3 days', () => {
  const s = clinic();
  build(s, 'mask_room');
  assert.equal(G.getVisitor(s, data).id, 'incision_room');
  build(s, 'inject_room');
  build(s, 'photo_studio');
  assert.equal(G.getLastSlotHint(s, data, 1), 'เก็บช่องนี้ไว้ทำบันไดชั้น 2');
  assert.equal(G.getVisitor(s, data).id, 'stairs_f2');
  s.pageRisk = 45;
  assert.equal(G.getVisitor(s, data).id, 'pr_office');
  G.acceptRequest(s, data, 'pr_office');
  const nudges = [];
  for (let i = 0; i < 6; i += 1) {
    s.reviews = [];
    advanceDay(s, data);
    G.remindRequest(s);
    if (G.getPendingRequest(s, data).nudging) nudges.push(s.day);
  }
  assert.deepEqual(nudges, [4]);
  buildRoom(s, data, 1, freeSlot(s, 1), 'pr_office');
  assert.equal(G.getLastSlotHint(s, data, 1), '');
  assert.ok(!startConsult(s, data).consult.askId, 'no admin yet');
  rejectClient(s);
  assert.ok(hireStaff(s, data, 'pr_admin').ok);
  assert.equal(startConsult(s, data).consult.askId, 'pr_office');
  s.day += 1;
  assert.equal(G.getVisitor(s, data), null, 'no free slot, nobody asks');
});

test('goals 6. no request, no change: the dice and the clients stay as they were', () => {
  const a = clinic(99);
  const b = clinic(99);
  G.acceptRequest(b, data, 'mask_room');
  for (let i = 0; i < 3; i += 1) {
    startConsult(a, data);
    startConsult(b, data);
    assert.deepEqual(a.activeConsult, b.activeConsult);
    assert.equal(a.rngState, b.rngState);
    rejectClient(a);
    rejectClient(b);
  }
});

test('goals 7. every request line reads clean for both genders', () => {
  for (const r of data.goals.requests) {
    const client = data.clients.clients.find((c) => c.id === r.clientId);
    assert.ok(client, r.id);
    for (let seed = 1; seed < 12; seed += 1) {
      const { record } = G.getRequester({ seed }, data, r);
      for (const line of [r.ask, r.back, r.good, r.bad, r.nudge, ...r.choices.map((c) => c.reply)]) {
        const said = formatClientLine(data, record, line);
        assert.ok(said && !/[{}]|undefined|NaN| {2}/.test(said), `${r.id}: ${said}`);
      }
    }
  }
});

test('goals 8. stairs plan: floor 2 comes first, topmost free slot, money line, full floor', () => {
  const s = createInitialState(3, data);
  s.cash = 1500;
  let plan = G.getStairsPlan(s, data, 2);
  assert.deepEqual([plan.id, plan.from, plan.opens, plan.first, plan.slotId, plan.short], ['stairs_f2', 1, 2, false, 'f1_s5', 4000]);
  plan = G.getStairsPlan(s, data, 3);
  assert.deepEqual([plan.id, plan.first], ['stairs_f2', true]);
  s.cash = 500000;
  assert.ok(buildRoom(s, data, 1, 'f1_s5', 'stairs_f2').ok);
  assert.equal(G.getStairsPlan(s, data, 2), null);
  plan = G.getStairsPlan(s, data, 3);
  assert.deepEqual([plan.id, plan.from, plan.first, plan.short], ['stairs_f3', 2, false, 0]);
  for (const slot of s.buildings[0].floors[1].slots) { slot.roomType = 'inject_room'; slot.level = 1; }
  assert.equal(G.getStairsPlan(s, data, 3).slotId, null);
});

test('goals 9. the brand writes once, within 4 days, on a day fixed by the clinic seed', () => {
  const days = new Set();
  for (let seed = 1; seed <= 40; seed += 1) {
    const s = clinic(seed);
    const hits = [];
    const rng = s.rngState;
    for (s.day = 1; s.day <= 30; s.day += 1) if (G.settleBrand(s)) hits.push(s.day);
    assert.equal(hits.length, 1);
    assert.ok(hits[0] >= 3 && hits[0] <= 6, String(hits[0]));
    assert.equal(s.rngState, rng);
    days.add(hits[0]);
  }
  assert.equal(days.size, 4);
  const fresh = createInitialState(1, data);
  for (fresh.day = 1; fresh.day < 20; fresh.day += 1) assert.equal(G.settleBrand(fresh), false, 'not before the first case');
});

test('goals 10. brag day: a little less patience and a quip for one day, no money, old saves load', () => {
  const plain = clinic(99);
  plain.day = 5;
  const brag = reload(plain);
  brag.story.brand = 5;
  const a = startConsult(plain, data).consult;
  const b = startConsult(brag, data).consult;
  assert.equal(b.clientId, a.clientId);
  assert.deepEqual([b.patience, b.maxPatience, b.brag, a.brag], [a.patience - G.BRAG_PATIENCE, a.maxPatience, 1, undefined]);
  assert.deepEqual([brag.cash, brag.reputation, brag.pageRisk], [plain.cash, plain.reputation, plain.pageRisk]);
  assert.equal(reload(brag).story.brand, 5);
  assert.equal(reload(brag).activeConsult.brag, 1);
  rejectClient(brag);
  brag.day += 1;
  assert.equal(G.isBragDay(brag), false);
  assert.equal(startConsult(brag, data).consult.brag, undefined);
  const old = JSON.parse(JSON.stringify(plain));
  delete old.story.brand;
  assert.equal(normalizeState(old, data).story.brand, 0);
  assert.equal(normalizeState({ ...old, story: { ...old.story, brand: 'x' } }, data).story.brand, 0);
  assert.equal(normalizeState({ ...old, story: { ...old.story, brand: 900 } }, data).story.brand, 5);
});
