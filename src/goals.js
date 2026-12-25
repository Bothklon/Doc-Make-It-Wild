/**
 * Goals and room requests. Pure logic: what to do next, who asks for which room, and when they come back.
 * All words live in data/goals.json. The people who ask are derived from the clinic seed, so the save keeps only an id.
 */

import { deriveSeed, pickClientAppearance } from './character-gen.js';

export const REMIND_AFTER_DAYS = 3;
export const PR_ASK_RISK = 45;
export const PERFECT_TARGET = 10;
export const BRAG_PATIENCE = 5;
const BRAND_FROM_DAY = 3;

const MODE_ROOMS = ['inject_room', 'incision_room', 'surgery_room', 'laser_room', 'mask_room', 'whiten_room', 'lift_room', 'hair_room', 'brow_room', 'lip_room'];
export const GOAL_IDS = Object.freeze(['first_case', 'second_room', 'first_hire', 'floor_2', 'floor_3', 'all_rooms', 'room_lv3', 'ten_perfect', 'booth_2', 'booth_3']);
export const BOOTH_GOALS = Object.freeze({ booth_2: 'unit_2_vip', booth_3: 'unit_3_agency' });
const REQUEST_IDS = ['mask_room', 'incision_room', 'laser_room', 'stairs_f2', 'surgery_room', 'whiten_room', 'lift_room', 'photo_studio', 'vip_lounge', 'stairs_f3', 'recovery_ward', 'hair_room', 'brow_room', 'lip_room', 'pr_office'];
const STAIRS_FLOOR = { stairs_f2: 1, stairs_f3: 2 };

const whole = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);

/** intro: opening seen · goals: ticked ids · five: 5-star cases · asked: finished requests · last: day of the last one · ask: the one waiting · brand: day the brand replied, 0 = not yet */
export function createStory() {
  return { intro: false, goals: [], five: 0, asked: [], last: 0, ask: null, brand: 0 };
}

const MAIN = 'main_clinic';

function rooms(state) {
  return (state?.buildings || []).filter((b) => b.id === MAIN || b.unlocked).flatMap((b) => (b.floors || [])
    .flatMap((f) => (f.slots || []).map((s) => ({ building: b.id, floor: f.floor, unlocked: f.unlocked, type: s.roomType, level: s.level }))));
}

const owns = (state, type) => rooms(state).some((r) => r.type === type);
// Requests and stairs are about the main clinic
const freeSlots = (state, floor) => rooms(state).filter((r) => r.building === MAIN && r.unlocked && !r.type && (!floor || r.floor === floor)).length;

/** [now, target] of a goal. */
function progress(state, id) {
  const built = rooms(state).filter((r) => MODE_ROOMS.includes(r.type));
  switch (id) {
    case 'first_case': return [whole(state?.stats?.casesDone), 1];
    case 'second_room': return [built.length, 2];
    case 'first_hire': return [(state?.staff || []).length, 1];
    case 'floor_2': return [owns(state, 'stairs_f2') ? 1 : 0, 1];
    case 'floor_3': return [owns(state, 'stairs_f3') ? 1 : 0, 1];
    case 'all_rooms': return [new Set(built.map((r) => r.type)).size, MODE_ROOMS.length];
    case 'room_lv3': return [Math.max(0, ...built.map((r) => whole(r.level))), 3];
    case 'ten_perfect': return [whole(state?.story?.five), PERFECT_TARGET];
    case 'booth_2':
    case 'booth_3': return [(state?.buildings || []).some((b) => b.id === BOOTH_GOALS[id] && b.unlocked) ? 1 : 0, 1];
    default: return [0, 1];
  }
}

const isMet = (state, id) => { const [now, target] = progress(state, id); return now >= target; };

/** Ticks every goal that is met by now and returns the ids that are new. A tick is never taken back. */
export function settleGoals(state) {
  state.story ||= createStory();
  const fresh = GOAL_IDS.filter((id) => !state.story.goals.includes(id) && isMet(state, id));
  state.story.goals.push(...fresh);
  return fresh;
}

/** Saves from before 0.4.3 have no story: what the clinic already has is ticked quietly, and it needs no opening. */
export function normalizeStory(raw, state) {
  const story = createStory();
  if (!raw || typeof raw !== 'object') {
    story.intro = whole(state?.stats?.casesDone) > 0;
    settleGoals({ ...state, story });
    return story;
  }
  const known = (list, ids) => (Array.isArray(list) ? ids.filter((id) => list.includes(id)) : []);
  story.intro = Boolean(raw.intro);
  story.goals = known(raw.goals, GOAL_IDS);
  story.five = whole(raw.five);
  story.asked = known(raw.asked, REQUEST_IDS);
  story.last = whole(raw.last);
  story.brand = Math.min(whole(raw.brand), whole(state?.day));
  if (REQUEST_IDS.includes(raw.ask?.id) && !story.asked.includes(raw.ask.id)) {
    story.ask = { id: raw.ask.id, day: whole(raw.ask.day), nudge: whole(raw.ask.nudge) };
  }
  return story;
}

function goalCost(state, data, id) {
  const types = data?.buildings?.roomTypes || {};
  const min = (list) => (list.length ? Math.min(...list) : 0);
  if (id === 'second_room') return min(MODE_ROOMS.map((t) => types[t]?.buildCost).filter(Boolean));
  if (id === 'first_hire') return min((data?.staff?.roles || []).map((r) => r.hireCost).filter(Boolean));
  if (id === 'floor_2') return types.stairs_f2?.buildCost || 0;
  if (id === 'floor_3') return types.stairs_f3?.buildCost || 0;
  if (BOOTH_GOALS[id]) return (data?.buildings?.buildings || []).find((b) => b.id === BOOTH_GOALS[id])?.unlockCost || 0;
  return 0;
}

const missing = (state, cost) => Math.max(0, Math.ceil(cost - (Number(state?.cash) || 0)));

/** All goals of the chapter the player is in: the 5 main ones, then the 3 for later. */
export function getGoals(state, data) {
  const ticked = state?.story?.goals || [];
  const main = data?.goals?.main || [];
  const inMain = main.some((g) => !ticked.includes(g.id));
  return (inMain ? main : data?.goals?.after || []).map((g) => {
    const [now, target] = progress(state, g.id);
    return { ...g, done: ticked.includes(g.id), doneText: g.done, now: Math.min(now, target), target, short: missing(state, goalCost(state, data, g.id)) };
  });
}

/** The first goal that is still open, with its place in the list, or null when all are ticked. */
export function getCurrentGoal(state, data) {
  const list = getGoals(state, data);
  const at = list.findIndex((g) => !g.done);
  return at < 0 ? null : { ...list[at], step: at + 1, steps: list.length };
}

export const getGoalText = (data, id) => [...(data?.goals?.main || []), ...(data?.goals?.after || [])].find((g) => g.id === id)?.done || '';

export const getRequest = (data, id) => (data?.goals?.requests || []).find((r) => r.id === id) || null;

/** The same face and name on every visit, without a dice roll and without storing it. */
export function getRequester(state, data, request) {
  const client = (data?.clients?.clients || []).find((c) => c.id === request?.clientId);
  if (!client) return null;
  const who = pickClientAppearance(client, data?.archetypes, deriveSeed(state.seed, `ask:${request.id}`), []);
  return { client, appearance: who, record: { clientId: client.id, archetypeId: who.archetypeId, lookSeed: who.lookSeed, displayName: who.displayName, roleLabel: who.roleLabel } };
}

function canAskFor(state, id) {
  if (state.story.asked.includes(id) || owns(state, id)) return false;
  const floor = STAIRS_FLOOR[id];
  return freeSlots(state, floor) > 0;
}

/** Someone at the door who wants to ask for a room today, or null. One request at a time, one new face a day. */
export function getVisitor(state, data) {
  const story = state?.story;
  if (!story || story.ask || !story.goals.includes('first_case') || whole(state.day) <= story.last) return null;
  const open = (data?.goals?.requests || []).filter((r) => canAskFor(state, r.id));
  const pick = (id) => open.find((r) => r.id === id);
  return (Number(state.pageRisk) >= PR_ASK_RISK && pick('pr_office'))
    || (freeSlots(state, 1) === 1 && pick('stairs_f2'))
    || (freeSlots(state, 2) === 1 && pick('stairs_f3'))
    || open.find((r) => r.id !== 'pr_office')
    || null;
}

/** The player answered: from now on this person waits for the room. */
export function acceptRequest(state, data, id) {
  if (getVisitor(state, data)?.id !== id) return false;
  state.story.ask = { id, day: whole(state.day), nudge: 0 };
  return true;
}

/** The room is there (and for the PR office, someone to answer the page). */
export function isRequestReady(state, id) {
  return owns(state, id) && (id !== 'pr_office' || (state.staff || []).some((s) => s.roleId === 'pr_admin'));
}

/** The waiting request with what the hub needs to show, or null. */
export function getPendingRequest(state, data) {
  const ask = state?.story?.ask;
  const request = ask && getRequest(data, ask.id);
  if (!request) return null;
  const built = owns(state, ask.id);
  return {
    request,
    built,
    short: built ? 0 : missing(state, data?.buildings?.roomTypes?.[ask.id]?.buildCost || 0),
    nudging: ask.nudge > 0 && ask.nudge === whole(state.day),
  };
}

/** Morning check: after 3 days of waiting the person reminds the doctor, once. */
export function remindRequest(state) {
  const ask = state?.story?.ask;
  if (!ask || ask.nudge || isRequestReady(state, ask.id) || whole(state.day) - ask.day < REMIND_AFTER_DAYS) return;
  ask.nudge = whole(state.day);
}

/** Morning check: the brand replies once per clinic, within 4 days of being possible. The day comes from the clinic seed, no dice. */
export function settleBrand(state) {
  const story = state?.story;
  const day = whole(state?.day);
  if (!story || story.brand || day < BRAND_FROM_DAY || !story.goals.includes('first_case')) return false;
  if ((day + deriveSeed(state.seed, 'brand')) % 4) return false;
  story.brand = day;
  return true;
}

/** The owner shows off for the one day the brand replied. */
export const isBragDay = (state) => whole(state?.story?.brand) > 0 && state.story.brand === whole(state.day);

/** Called when the next client walks in: the person who asked comes first once the room is ready. Closes the request. */
export function takeReturningRequest(state, data) {
  const ask = state?.story?.ask;
  const request = ask && getRequest(data, ask.id);
  if (!request || !isRequestReady(state, ask.id)) return null;
  const who = getRequester(state, data, request);
  if (!who) return null;
  state.story.ask = null;
  state.story.asked.push(request.id);
  state.story.last = whole(state.day);
  return { ...who, request };
}

/** What the person who asked says about the result: a line for good or bad work, nothing for an average one. */
export function getRequestReaction(data, result) {
  const request = result?.askId && getRequest(data, result.askId);
  if (!request) return null;
  if (result.stars >= 4) return request.good;
  return result.stars <= 2 ? request.bad : null;
}

/**
 * What it takes to open a locked floor. Asking for floor 3 before floor 2 gives the stairs to floor 2 first.
 * slotId is the topmost free slot, or null when the floor below is full.
 */
export function getStairsPlan(state, data, floor) {
  const id = Object.keys(STAIRS_FLOOR).find((s) => STAIRS_FLOOR[s] < floor && !owns(state, s));
  const spec = id && data?.buildings?.roomTypes?.[id];
  if (!spec) return null;
  const from = STAIRS_FLOOR[id];
  const below = ((state.buildings || []).find((b) => b.id === MAIN)?.floors || []).find((f) => f.floor === from);
  const slot = (below?.slots || []).filter((s) => !s.roomType).pop();
  return { id, spec, from, opens: from + 1, first: from + 1 < floor, slotId: slot?.slotId || null, cost: spec.buildCost, short: missing(state, spec.buildCost) };
}

/** Hint for the build sheet when this is the last free slot of a floor that still has no stairs up. */
export function getLastSlotHint(state, data, floor) {
  const stairs = Object.keys(STAIRS_FLOOR).find((id) => STAIRS_FLOOR[id] === floor);
  if (!stairs || owns(state, stairs) || freeSlots(state, floor) !== 1) return '';
  return data?.goals?.lastSlot?.[floor] || '';
}
