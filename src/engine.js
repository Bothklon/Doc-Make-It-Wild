/**
 * Core Game Engine — Doc, Make It Wild! (หมอ....ทำหน้าให้มันส์หน่อย) v0.1.0
 * Pure deterministic game logic (zero DOM dependencies, Node.js testable).
 */

import {
  deriveSeed,
  pickClientAppearance,
  pushRecentSpawnKeys,
  getFixedGuestKey,
  withoutRecentGuests,
  MAX_RECENT_SPAWN_KEYS,
  resolveClientLook,
  buildArchetypesById,
  buildClientsById,
} from './character-gen.js';
import {
  createDialogueContext,
  formatDialogue,
  inferModeFromCourseName,
} from './dialogue.js';
import { BRAG_PATIENCE, createStory, isBragDay, takeReturningRequest } from './goals.js';

export const GAME_TITLE = 'หมอ....ทำหน้าให้มันส์หน่อย';
export const GAME_TITLE_EN = 'Doc, Make It Wild!';
export const GAME_VERSION = '0.7.1';
export const SAVE_VERSION = 1;
export const DEFAULT_CLINIC_NAME = 'คลินิกความงาม';
export const MAX_CLINIC_NAME_LENGTH = 30;

export const GRADE_IDS = Object.freeze([
  'counterfeit',
  'grey_import',
  'economy_near_exp',
  'clinic_std',
  'premium_vip',
  'secret_lab',
]);

export const MODES = Object.freeze(['inject', 'incision', 'surgery', 'laser', 'mask', 'whiten', 'lift', 'hair', 'brow', 'lip']);

export const MATCH_TIP_RATIO = 0.1;
/** Share of the price a client claims back when the late complaint comes in. */
export const LATE_CLAIM_RATIO = 0.5;
export const IGNORED_NOTICE_FINE = 2500;
export const IGNORED_POST_RISK = 2;
export const IGNORED_POST_CAP = 6;
export const IGNORED_POST_DAYS = 3;

/** Share of guests who ask for the laser, the mask, white teeth or a lift instead of their usual treatment, once such a room exists. */
export const ALT_MODE_CHANCE = 0.4;

/** Same cap as the save file, so nobody who was paid for can disappear on reload. */
export const MAX_STAFF = 16;
export const MAX_ALBUM = 24;

export const CHRISTMAS_BONUS_CASH = 3500;
export const CHRISTMAS_BONUS_REP = 0.5;
export const CHRISTMAS_TARGET_COUNT = 3;

export function safeNum(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function clamp(value, min, max) {
  const n = safeNum(value, min);
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

/** Deterministic FNV-1a 32-bit hash for stable IDs/keys */
export function chatStableHash(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Deterministic Mulberry32 PRNG step mutating state.rngState */
export function nextRng(state) {
  let t = (safeNum(state.rngState, 123456789) + 0x6d2b79f5) >>> 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(state, min, max) {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(nextRng(state) * (hi - lo + 1));
}

function nextId(state, prefix) {
  state.seq = Math.max(10, Math.floor(safeNum(state.seq, 10))) + 1;
  return `${prefix}_${state.seq}`;
}

/** Slot ids are unique over the whole clinic, so every booth carries its own prefix. */
export function slotIdPrefix(buildingId) {
  return { unit_2_vip: 'u2_', unit_3_agency: 'u3_' }[buildingId] || '';
}

function createBooth(id, name) {
  return {
    id,
    name,
    subtitle: '',
    unlocked: false,
    comingSoon: false,
    floors: [1, 2].map((floor) => ({
      floor,
      label: `ชั้น ${floor}`,
      unlocked: true,
      slots: [0, 1, 2, 3, 4, 5].map((i) => ({ slotId: `${slotIdPrefix(id)}f${floor}_s${i}`, roomType: null, level: 0 })),
    })),
  };
}

function cloneBuildings(buildingsData) {
  if (!buildingsData?.buildings) {
    return [
      {
        id: 'main_clinic',
        name: 'ตึกหลัก',
        subtitle: 'คลินิกห้องแถวสายเนียน',
        unlocked: true,
        comingSoon: false,
        floors: [
          {
            floor: 1,
            label: 'ชั้น 1',
            unlocked: true,
            slots: [
              { slotId: 'f1_s0', roomType: 'counter', level: 1 },
              { slotId: 'f1_s1', roomType: 'inject_room', level: 1 },
              { slotId: 'f1_s2', roomType: null, level: 0 },
              { slotId: 'f1_s3', roomType: null, level: 0 },
              { slotId: 'f1_s4', roomType: null, level: 0 },
              { slotId: 'f1_s5', roomType: null, level: 0 },
            ],
          },
          {
            floor: 2,
            label: 'ชั้น 2',
            unlocked: false,
            slots: [
              { slotId: 'f2_s0', roomType: null, level: 0 },
              { slotId: 'f2_s1', roomType: null, level: 0 },
              { slotId: 'f2_s2', roomType: null, level: 0 },
              { slotId: 'f2_s3', roomType: null, level: 0 },
              { slotId: 'f2_s4', roomType: null, level: 0 },
              { slotId: 'f2_s5', roomType: null, level: 0 },
            ],
          },
          {
            floor: 3,
            label: 'ชั้น 3',
            unlocked: false,
            slots: [0, 1, 2, 3, 4, 5].map((i) => ({ slotId: `f3_s${i}`, roomType: null, level: 0 })),
          },
        ],
      },
      createBooth('unit_2_vip', 'คูหา 2: ศูนย์สกิน VIP'),
      createBooth('unit_3_agency', 'คูหา 3: สตูฯ & เอเจนซี่'),
    ];
  }
  return buildingsData.buildings.map((b) => ({
    id: String(b.id),
    name: String(b.name),
    subtitle: String(b.subtitle || ''),
    unlocked: Boolean(b.unlocked),
    comingSoon: Boolean(b.comingSoon),
    vision: String(b.vision || ''),
    floors: (b.floors || []).map((f) => ({
      floor: Math.max(1, Math.floor(safeNum(f.floor, 1))),
      label: String(f.label || `ชั้น ${f.floor}`),
      unlocked: Boolean(f.unlocked),
      slots: (f.slots || []).map((s) => ({
        slotId: String(s.slotId),
        roomType: s.roomType ? String(s.roomType) : null,
        level: Math.max(0, Math.floor(safeNum(s.level, 0))),
      })),
    })),
  }));
}

/** Player-typed name: one line, no emoji, control or template characters, no stacks of Thai marks. Empty means unnamed. */
export function normalizeClinicName(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw
    .slice(0, 400)
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .replace(/[\p{C}\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u20E3{}<>]/gu, '')
    .replace(/(\p{M}{3})\p{M}+/gu, '$1')
    .replace(/ +/g, ' ')
    .trim();
  const cut = [...clean].slice(0, MAX_CLINIC_NAME_LENGTH).join('').trim();
  return /[\p{L}\p{N}]/u.test(cut) ? cut : '';
}

export function getClinicName(state) {
  return normalizeClinicName(state?.clinicName) || DEFAULT_CLINIC_NAME;
}

export function createEmptyStock() {
  const stock = {};
  for (const mode of MODES) {
    stock[mode] = {};
    for (const g of GRADE_IDS) {
      stock[mode][g] = 0;
    }
  }
  return stock;
}

export function createInitialState(seed = 20261225, data = null) {
  const safeSeed = (safeNum(seed, 20261225) >>> 0) || 20261225;
  const stock = createEmptyStock();
  stock.inject.counterfeit = 1;
  stock.inject.grey_import = 1;
  stock.inject.economy_near_exp = 2;
  stock.inject.clinic_std = 4;
  stock.inject.premium_vip = 1;
  stock.incision.clinic_std = 2;
  stock.incision.economy_near_exp = 1;
  stock.surgery.clinic_std = 1;

  const state = {
    v: SAVE_VERSION,
    gameVersion: GAME_VERSION,
    clinicName: '',
    seed: safeSeed,
    rngState: safeSeed,
    seq: 100,
    day: 1,
    week: 1,
    dayOfWeek: 1,
    cash: 14500,
    reputation: 3.8,
    pageRisk: 4,
    inspectRisk: 2,
    activeBuildingId: 'main_clinic',
    activeFloor: 1,
    buildings: cloneBuildings(data?.buildings),
    stock,
    mysteryCrates: [],
    staff: [],
    pendingReviews: [],
    reviews: [],
    delayedReviews: [],
    album: [],
    recentSpawnKeys: [],
    christmasCompletedIds: [],
    christmasRewardClaimed: false,
    lightsUnlocked: false,
    pinUsedWeek: 0,
    activeConsult: null,
    activeCase: null,
    lastResult: null,
    dailyRepDeal: null,
    seenRepDealDay: 0,
    clientsToday: 0,
    story: createStory(),
    achievements: [],
    clinicTitleId: null,
    dailyChallenge: {
      dateKey: '',
      id: '',
      progress: 0,
      streak: 0,
      completed: false,
      claimed: false,
      totalCompleted: 0,
    },
    rival: {
      lastDay: 0,
      wins: 0,
      activeEventId: null,
      bonusClientsToday: 0,
    },
    decor: {
      owned: [],
      equipped: [],
    },
    stats: {
      casesDone: 0,
      perfectCases: 0,
      funnyFails: 0,
      rejectedCases: 0,
      totalRevenue: 0,
      totalProfit: 0,
      staffFixedCases: 0,
      excuseWins: 0,
      fiveStarStreak: 0,
      brokeRescues: 0,
    },
  };

  if (data?.supplies?.repDeals?.length) {
    const deal = data.supplies.repDeals[0];
    state.dailyRepDeal = { ...deal, bought: false };
  }

  return state;
}

/* ===========================
 * BUILDING & DISTRICT EXPANSION
 * =========================== */

export function getActiveBuilding(state) {
  const list = Array.isArray(state?.buildings) ? state.buildings : [];
  return list.find((b) => b.id === state.activeBuildingId) || list[0] || null;
}

/** Slots of one building, or of every building the player owns (main clinic first). */
export function getAllSlots(state, buildingId = null) {
  const out = [];
  for (const b of state?.buildings || []) {
    if (buildingId ? b.id !== buildingId : (!b.unlocked && b.id !== 'main_clinic')) continue;
    for (const f of b.floors || []) {
      for (const s of f.slots || []) {
        out.push({ buildingId: b.id, floor: f.floor, unlocked: f.unlocked, slot: s });
      }
    }
  }
  return out;
}

const BOOTH_TIP_BASE = 5; // percent of the price
const BOOTH_LEVELS_PER_CLIENT = 6;

/** What the two booths give right now. Every room level inside a booth makes it stronger. */
export function getBoothPerk(state, buildingId) {
  const booth = (state?.buildings || []).find((b) => b.id === buildingId);
  const slots = booth ? getAllSlots(state, buildingId) : [];
  const levels = slots.reduce((sum, x) => sum + (x.slot.roomType ? safeNum(x.slot.level, 0) : 0), 0);
  const open = Boolean(booth?.unlocked);
  return {
    open,
    levels: open ? levels : 0,
    maxLevels: slots.length * 3,
    tipPct: open && buildingId === 'unit_2_vip' ? BOOTH_TIP_BASE + levels : 0,
    extraClients: open && buildingId === 'unit_3_agency' ? 1 + Math.floor(levels / BOOTH_LEVELS_PER_CLIENT) : 0,
  };
}

/** Buys a booth. Both floors are ready at once, no stairs needed. */
export function unlockBuilding(state, data, buildingId) {
  const spec = (data?.buildings?.buildings || []).find((b) => b.id === buildingId);
  const building = (state?.buildings || []).find((b) => b.id === buildingId);
  if (!spec || !building || !(safeNum(spec.unlockCost, 0) > 0)) return { ok: false, error: 'UNKNOWN_BUILDING' };
  if (building.unlocked) return { ok: false, error: 'ALREADY_OPEN' };
  const cost = Math.round(spec.unlockCost);
  if (state.cash < cost) return { ok: false, error: 'INSUFFICIENT_CASH', needed: cost };
  state.cash = Math.round(state.cash - cost);
  building.unlocked = true;
  building.comingSoon = false;
  state.activeBuildingId = buildingId;
  state.activeFloor = 1;
  return { ok: true, cost };
}

/** May this room stand in this building? The main clinic takes everything. */
export function isRoomAllowedIn(data, buildingId, roomType) {
  const list = (data?.buildings?.buildings || []).find((b) => b.id === buildingId)?.rooms;
  return !Array.isArray(list) || list.includes(roomType);
}

export function getMaxRoomLevelForMode(state, mode) {
  const map = { inject: 'inject_room', incision: 'incision_room', surgery: 'surgery_room', laser: 'laser_room', mask: 'mask_room', whiten: 'whiten_room', lift: 'lift_room', hair: 'hair_room', brow: 'brow_room', lip: 'lip_room' };
  const targetType = map[mode];
  if (!targetType) return 0;
  let maxLv = 0;
  for (const item of getAllSlots(state)) {
    if (item.slot.roomType === targetType && item.slot.level > maxLv) {
      maxLv = item.slot.level;
    }
  }
  return maxLv;
}

export function getUnlockedModes(state) {
  return MODES.filter((m) => getMaxRoomLevelForMode(state, m) > 0);
}

export function countRoomsOfType(state, roomType) {
  return getAllSlots(state).filter((x) => x.slot.roomType === roomType).length;
}

export function getRoomLevel(state, roomType) {
  let maxLv = 0;
  for (const x of getAllSlots(state)) {
    if (x.slot.roomType === roomType && x.slot.level > maxLv) maxLv = x.slot.level;
  }
  return maxLv;
}

/** Extra patience every client brings along after waiting in the lounge. */
export const LOUNGE_PATIENCE = 10;
/** Share of the damage of a 1 or 2 star case that each level of the recovery room takes away. */
export const RECOVERY_CUT = 0.2;

export const getLoungePatience = (state) => getRoomLevel(state, 'vip_lounge') * LOUNGE_PATIENCE;
export const getRecoveryCut = (state) => Number((getRoomLevel(state, 'recovery_ward') * RECOVERY_CUT).toFixed(2));

/** Loss of reputation (negative) and rise of the page risk after a bad case, with the recovery room counted in. */
function softenBadCase(state, stars, rep, page) {
  const keep = stars <= 2 ? 1 - getRecoveryCut(state) : 1;
  return { rep: Number((rep * keep).toFixed(2)), page: Math.round(page * keep) };
}

/** How many rooms of a type stand in this building, its limit, and whether all of them are at Lv.3. */
export function getRoomLimit(state, data, roomType, buildingId = getActiveBuilding(state)?.id) {
  const max = safeNum(data?.buildings?.roomTypes?.[roomType]?.maxCount, 1);
  const built = getAllSlots(state, buildingId).filter((x) => x.slot.roomType === roomType);
  const full = built.length >= max;
  return { count: built.length, max, full, maxed: full && built.every((x) => safeNum(x.slot.level, 1) >= 3) };
}

export function buildRoom(state, data, floorNum, slotId, roomType) {
  const spec = data?.buildings?.roomTypes?.[roomType];
  if (!spec) return { ok: false, error: 'UNKNOWN_ROOM_TYPE' };
  const building = getActiveBuilding(state);
  if (!building || !building.unlocked) return { ok: false, error: 'BUILDING_LOCKED' };
  const floor = (building.floors || []).find((f) => f.floor === floorNum);
  if (!floor || !floor.unlocked) return { ok: false, error: 'FLOOR_LOCKED' };
  if (Array.isArray(spec.allowedFloors) && !spec.allowedFloors.includes(floorNum)) {
    return { ok: false, error: 'FLOOR_NOT_ALLOWED' };
  }
  if (!isRoomAllowedIn(data, building.id, roomType)) return { ok: false, error: 'BUILDING_NOT_ALLOWED' };
  const slot = (floor.slots || []).find((s) => s.slotId === slotId);
  if (!slot) return { ok: false, error: 'SLOT_NOT_FOUND' };
  if (slot.roomType) return { ok: false, error: 'SLOT_OCCUPIED' };
  if (getRoomLimit(state, data, roomType, building.id).full) {
    return { ok: false, error: 'MAX_ROOM_COUNT_REACHED' };
  }
  const cost = Math.max(0, Math.round(safeNum(spec.buildCost, 0)));
  if (state.cash < cost) return { ok: false, error: 'INSUFFICIENT_CASH', needed: cost };

  state.cash = Math.round(state.cash - cost);
  slot.roomType = roomType;
  slot.level = 1;

  if (spec.unlocksFloor) {
    const targetFloor = (building.floors || []).find((f) => f.floor === spec.unlocksFloor);
    if (targetFloor) targetFloor.unlocked = true;
  }

  const newlyUnlocked = evaluateAchievements(state, data);
  return { ok: true, slot: { ...slot }, cost, unlockedFloor: spec.unlocksFloor || null, newlyUnlocked };
}

export function upgradeRoom(state, data, floorNum, slotId) {
  const building = getActiveBuilding(state);
  if (!building || !building.unlocked) return { ok: false, error: 'BUILDING_LOCKED' };
  const floor = (building.floors || []).find((f) => f.floor === floorNum);
  if (!floor || !floor.unlocked) return { ok: false, error: 'FLOOR_LOCKED' };
  const slot = (floor.slots || []).find((s) => s.slotId === slotId);
  if (!slot || !slot.roomType) return { ok: false, error: 'EMPTY_SLOT' };
  const spec = data?.buildings?.roomTypes?.[slot.roomType];
  if (!spec) return { ok: false, error: 'UNKNOWN_ROOM_TYPE' };
  const maxLv = Math.max(1, safeNum(spec.maxLevel, 3));
  if (slot.level >= maxLv) return { ok: false, error: 'MAX_LEVEL_REACHED' };

  const cost = Math.max(0, Math.round(safeNum(spec.upgradeCosts?.[slot.level], 3000)));
  if (state.cash < cost) return { ok: false, error: 'INSUFFICIENT_CASH', needed: cost };

  state.cash = Math.round(state.cash - cost);
  slot.level += 1;
  return { ok: true, slot: { ...slot }, cost, unlockedSecretLab: slot.level >= 3 && Boolean(spec.mode) };
}

/** Share of the money put into a room that comes back when it is torn down. */
export const DEMOLISH_REFUND_RATIO = 0.5;

/** Refund for one room: half of the build price plus every upgrade already paid. */
export function getRoomDemolishRefund(slot, spec) {
  if (!slot?.roomType || !spec) return 0;
  let paid = Math.max(0, safeNum(spec.buildCost, 0));
  for (let lv = 1; lv < safeNum(slot.level, 1); lv += 1) paid += Math.max(0, safeNum(spec.upgradeCosts?.[lv], 0));
  return Math.round(paid * DEMOLISH_REFUND_RATIO);
}

/** Can this room be torn down? Read-only. `message` is ready to show, `staff` lists who still works there. */
export function canDemolishRoom(state, data, floorNum, slotId) {
  const no = (error, message = '', extra = {}) => ({ ok: false, error, message, refund: 0, staff: [], ...extra });
  const building = getActiveBuilding(state);
  const floor = (building?.floors || []).find((f) => f.floor === floorNum);
  const slot = (floor?.slots || []).find((s) => s.slotId === slotId);
  if (!slot?.roomType) return no('EMPTY_SLOT');
  const spec = data?.buildings?.roomTypes?.[slot.roomType];
  if (!spec) return no('UNKNOWN_ROOM_TYPE');
  if (slot.roomType === 'counter') return no('COUNTER', 'เคาน์เตอร์รื้อไม่ได้ ลูกค้าต้องมีที่ต่อคิว');
  if (spec.unlocksFloor) return no('STAIRS', 'บันไดรื้อไม่ได้ ชั้นบนต้องมีทางขึ้น');
  if (spec.mode) {
    const roomTypes = data.buildings.roomTypes;
    const treatmentRooms = getAllSlots(state).filter((x) => roomTypes[x.slot.roomType]?.mode).length;
    if (treatmentRooms <= 1) return no('LAST_TREATMENT_ROOM', 'ห้องรักษาห้องสุดท้ายรื้อไม่ได้ สร้างห้องอื่นก่อน');
    if (getRoomOccupancy(state)[slotId]?.item) return no('PENDING_CASE', 'ห้องนี้มีเคสรอตรวจ เคลียร์เคสก่อน');
    const lastOfMode = countRoomsOfType(state, slot.roomType) <= 1;
    const open = [state.activeCase, state.activeConsult].some((c) => c?.mode === spec.mode);
    if (lastOfMode && open) return no('CASE_IN_PROGRESS', 'มีลูกค้ารอใช้ห้องนี้อยู่ ทำเคสให้จบก่อน');
  }
  const refund = getRoomDemolishRefund(slot, spec);
  const staff = (state.staff || []).filter((s) => s.slotId === slotId);
  if (staff.length) return no('STAFF_IN_ROOM', 'ย้ายหรือเลิกจ้างพนักงานในห้องนี้ก่อน', { refund, staff });
  return { ok: true, message: '', refund, staff: [] };
}

/** Tears a room down and pays the refund. Changes nothing when it is refused. */
export function demolishRoom(state, data, floorNum, slotId) {
  const check = canDemolishRoom(state, data, floorNum, slotId);
  if (!check.ok) return check;
  const slot = getActiveBuilding(state).floors.find((f) => f.floor === floorNum).slots.find((s) => s.slotId === slotId);
  const { roomType } = slot;
  slot.roomType = null;
  slot.level = 0;
  state.cash = Math.round(state.cash + check.refund);
  return { ok: true, refund: check.refund, roomType };
}

/** Other rooms where this staff member can work. */
export function getStaffMoveTargets(state, data, staffId) {
  const member = (state.staff || []).find((s) => s.id === staffId);
  const role = (data?.staff?.roles || []).find((r) => r.id === member?.roleId);
  if (!role) return [];
  return getAllSlots(state)
    .filter((x) => x.slot.slotId !== member.slotId && role.assignedRoomTypes.includes(x.slot.roomType))
    .map((x) => ({
      buildingId: x.buildingId,
      floor: x.floor,
      slotId: x.slot.slotId,
      roomType: x.slot.roomType,
      level: x.slot.level,
      staffCount: state.staff.filter((s) => s.slotId === x.slot.slotId).length,
    }));
}

export function moveStaff(state, data, staffId, slotId) {
  const target = getStaffMoveTargets(state, data, staffId).find((t) => t.slotId === slotId);
  if (!target) return { ok: false, error: 'NO_ELIGIBLE_ROOM' };
  const member = state.staff.find((s) => s.id === staffId);
  member.slotId = target.slotId;
  member.roomType = target.roomType;
  return { ok: true, member, target };
}

/* ===========================
 * CONSULTATION & INTERVIEW
 * =========================== */

export function getClientById(data, clientId) {
  return (data?.clients?.clients || []).find((c) => c.id === clientId) || null;
}

/* ===========================
 * SPEECH (every spoken line goes through formatDialogue)
 * =========================== */

/** Optional explicit gender travels with a record only when it was set on purpose. */
function genderField(record) {
  return record?.gender === 'm' || record?.gender === 'f' ? { gender: record.gender } : {};
}

/** Builds the speaker of a saved record. Gender always comes from the face the player actually sees. */
export function resolveRecordSpeaker(data, record) {
  const client = getClientById(data, record?.clientId);
  const archetypes = buildArchetypesById(data?.archetypes);
  const archetypeId = record?.archetypeId || client?.archetypeId || null;
  const archetype = archetypeId ? archetypes[archetypeId] : null;
  const known = Boolean(client || (archetype && record?.lookSeed !== null && record?.lookSeed !== undefined));
  const look = known ? resolveClientLook(record, buildClientsById(data?.clients), archetypes) : null;
  return {
    gender: look?.gender || record?.gender || null,
    archetypeId,
    displayName: record?.displayName || record?.clientName || client?.name || '',
    role: record?.roleLabel || client?.role || '',
    voice: client?.voice || archetype?.voice || null,
  };
}

/** Formats one spoken line for a consult / case / result / pending / delayed record. */
export function formatClientLine(data, record, entry, seed = 0) {
  return formatDialogue(entry, createDialogueContext(resolveRecordSpeaker(data, record), {
    mode: record?.mode || inferModeFromCourseName(record?.courseName),
    courseName: record?.courseName || '',
  }), seed);
}

/** Formats a staff line. Names listed in staff.json nameGender get a gendered voice, others stay neutral. */
export function formatStaffLine(data, staffName, entry, mode = '') {
  return formatDialogue(entry, createDialogueContext({
    kind: 'staff',
    displayName: staffName,
    gender: data?.staff?.nameGender?.[staffName] || null,
    voice: data?.staff?.nameVoice?.[staffName] || null,
  }, { mode }));
}

/** Mode-aware button label for an excuse. */
export function resolveExcuseLabel(excuse, mode) {
  return formatDialogue(excuse?.label || excuse?.shortLabel, { mode });
}

function localizeClient(data, record, client) {
  return {
    ...client,
    openingLine: formatClientLine(data, record, client.openingLine),
    clues: (client.clues || []).map((clue) => localizeClue(data, record, clue)),
  };
}

function localizeClue(data, record, clue) {
  const out = { ...clue };
  if (clue.spotReply) out.spotReply = formatClientLine(data, record, clue.spotReply);
  if (clue.hint) out.hint = formatClientLine(data, record, clue.hint);
  return out;
}

/** Other treatments a guest may ask for, only those whose room is built. */
function getUnlockedAltModes(client, unlockedModes) {
  return (Array.isArray(client?.altModes) ? client.altModes : []).filter((m) => unlockedModes.includes(m));
}

/** How many walk-in clients come today: a good name and the agency booth bring more people, an angry page sends some away. */
export function getClientFlow(state) {
  const reputation = clamp(safeNum(state?.reputation, 3.8), 1, 5);
  const pageRisk = clamp(safeNum(state?.pageRisk, 0), 0, 100);
  const lostToPage = pageRisk >= 75 ? 2 : (pageRisk >= PAGE_WARN_RISK ? 1 : 0);
  const { extraClients } = getBoothPerk(state, 'unit_3_agency');
  const walkIns = Math.max(3, 2 + Math.floor(reputation) - lostToPage);
  const loungeClients = getRoomLevel(state, 'vip_lounge') >= 3 ? 1 : 0;
  const decorClients = getDecorBuffs(state).extraClients;
  const rivalClients = Math.max(0, Math.floor(safeNum(state?.rival?.bonusClientsToday, 0)));
  const limit = walkIns + extraClients + loungeClients + decorClients + rivalClients;
  const seen = Math.max(0, Math.floor(safeNum(state?.clientsToday, 0)));
  return { limit, seen, left: Math.max(0, limit - seen), lostToPage, extraClients, loungeClients, decorClients, rivalClients, walkIns };
}

/** Points added to the chance that a client says yes. Zero around the starting reputation with a quiet page. */
export function getTrustBonus(state) {
  const rep = clamp((safeNum(state?.reputation, 3.8) - 3.8) * 8, -20, 8);
  const page = Math.max(0, safeNum(state?.pageRisk, 0) - PAGE_WARN_RISK) * 0.3;
  return Math.round(rep - page);
}

/** The paid case that was left half way (page closed, reload), or null. A broken or outdated record is never offered. */
export function getResumableCase(state) {
  const c = state?.activeCase;
  if (!c || typeof c !== 'object' || !MODES.includes(c.mode) || typeof c.clientId !== 'string') return null;
  if (!Number.isFinite(c.agreedPrice) || c.agreedPrice <= 0) return null;
  if (c.fixingPendingId && !(state.pendingReviews || []).some((p) => p.id === c.fixingPendingId)) return null;
  return c;
}

export function startConsult(state, data, preferredClientId = null, { gender = null } = {}) {
  const clients = data?.clients?.clients || [];
  if (!clients.length) return { ok: false, error: 'NO_CLIENTS' };
  if (!preferredClientId) {
    if (getResumableCase(state)) return { ok: false, error: 'CASE_IN_PROGRESS' };
    if (getClientFlow(state).left <= 0) return { ok: false, error: 'DAILY_LIMIT' };
  }

  const unlockedModes = getUnlockedModes(state);
  // Someone who asked for a room comes first once it is ready. No dice, so other clinics play out as before.
  const returning = preferredClientId ? null : takeReturningRequest(state, data);
  let chosen = preferredClientId ? getClientById(data, preferredClientId) : (returning?.client || null);

  if (!chosen) {
    // Prioritize eligible clients whose mode is unlocked; fallback to all clients
    const eligible = clients.filter((c) => unlockedModes.includes(c.preferredMode) || getUnlockedAltModes(c, unlockedModes).length > 0);
    const pool = withoutRecentGuests(eligible.length ? eligible : clients, state.recentSpawnKeys);
    // Slight boost for uncompleted Christmas clients
    const pendingXmas = pool.filter((c) => c.festive && !state.christmasCompletedIds.includes(c.id));
    if (pendingXmas.length && nextRng(state) < 0.35) {
      chosen = pendingXmas[nextInt(state, 0, pendingXmas.length - 1)];
    } else {
      chosen = pool[nextInt(state, 0, pool.length - 1)];
    }
  }

  const altModes = getUnlockedAltModes(chosen, unlockedModes);
  const preferredOpen = unlockedModes.includes(chosen.preferredMode);
  // The dice only roll when both rooms exist, so clinics without a laser or mask room play out exactly as before
  const rolls = !preferredClientId && !returning;
  const takesAlt = altModes.length > 0 && (!preferredOpen || (rolls && nextRng(state) < ALT_MODE_CHANCE));
  // One more roll only when the guest can pick between several
  const altMode = takesAlt && altModes.length > 1 && rolls ? altModes[nextInt(state, 0, altModes.length - 1)] : altModes[0];
  const askedMode = MODES.find((m) => returning?.request.id === `${m}_room`);
  const effectiveMode = askedMode || (takesAlt
    ? altMode
    : (preferredOpen ? chosen.preferredMode : (unlockedModes[0] || 'inject')));

  const revealedSecrets = [];
  const salesStaff = (state.staff || []).filter((s) => s.roleId === 'clinic_sales');
  if (salesStaff.length > 0 && Array.isArray(chosen.secrets) && chosen.secrets.length > 0) {
    const revealCount = Math.min(chosen.secrets.length, salesStaff.length >= 2 ? 2 : 1);
    for (let i = 0; i < revealCount; i += 1) {
      revealedSecrets.push(chosen.secrets[i]);
    }
  }

  const appearance = returning?.appearance || pickClientAppearance(
    chosen,
    data?.archetypes,
    deriveSeed(nextInt(state, 1, 0x7fffffff), `consult:${chosen.id}`),
    state.recentSpawnKeys,
    { gender }
  );
  if (!appearance.isFixedHero || !preferredClientId) {
    state.recentSpawnKeys = pushRecentSpawnKeys(
      state.recentSpawnKeys,
      appearance.isFixedHero ? getFixedGuestKey(chosen.id) : [appearance.spawnKey, appearance.nameKey],
      MAX_RECENT_SPAWN_KEYS
    );
  }

  const lounge = getLoungePatience(state);
  const decorPatience = getDecorBuffs(state).patienceBonus;
  const patience = clamp(safeNum(chosen.patience, 90), 20, 100) + lounge + decorPatience;
  state.activeConsult = {
    consultId: nextId(state, 'con'),
    clientId: chosen.id,
    archetypeId: appearance.archetypeId,
    lookSeed: appearance.lookSeed,
    displayName: appearance.displayName,
    roleLabel: appearance.roleLabel,
    mode: effectiveMode,
    patience,
    maxPatience: patience,
    ...(lounge ? { lounge } : {}),
    inspectedClueIds: [],
    unlockedTopicIds: [],
    askedTopicIds: [],
    revealedSecrets,
    lastReply: '',
    lastDialogue: '',
    consultExpression: 'neutral',
    walkedOut: false,
    ...(appearance.isFixedHero ? {} : genderField({ gender })),
    ...(returning ? { askId: returning.request.id } : {}),
  };
  if (!preferredClientId && isBragDay(state)) {
    state.activeConsult.patience = Math.max(20, state.activeConsult.patience - BRAG_PATIENCE);
    state.activeConsult.brag = Math.max(0, Math.floor(safeNum(state.clientsToday, 0))) + 1; // which line this client says
  }
  const client = localizeClient(data, state.activeConsult, chosen);
  if (returning) client.openingLine = formatClientLine(data, state.activeConsult, returning.request.back);
  state.activeConsult.lastReply = client.openingLine;
  state.activeConsult.lastDialogue = client.openingLine;
  state.activeCase = null;
  state.clientsToday = Math.max(0, Math.floor(safeNum(state.clientsToday, 0))) + 1;

  return { ok: true, consult: state.activeConsult, client, appearance };
}

export function inspectClue(state, data, clueId) {
  const consult = state.activeConsult;
  if (!consult || consult.walkedOut) return { ok: false, error: 'NO_ACTIVE_CONSULT' };
  const client = getClientById(data, consult.clientId);
  if (!client) return { ok: false, error: 'CLIENT_NOT_FOUND' };
  const rawClue = (client.clues || []).find((c) => c.id === clueId);
  if (!rawClue) return { ok: false, error: 'CLUE_NOT_FOUND' };
  const clue = localizeClue(data, consult, rawClue);

  if (!consult.inspectedClueIds.includes(clueId)) {
    consult.inspectedClueIds.push(clueId);
  }
  if (clue.unlockTopicId && !consult.unlockedTopicIds.includes(clue.unlockTopicId)) {
    consult.unlockedTopicIds.push(clue.unlockTopicId);
  }
  if (clue.revealsSecret && !consult.revealedSecrets.includes(clue.revealsSecret)) {
    consult.revealedSecrets.push(clue.revealsSecret);
  }
  const reaction = clue.spotReply
    || formatClientLine(data, consult, 'เอ๊ะ หมอตาไวจังเลย{ka} เรื่องนั้นเอาไว้คุยกันดี ๆ {naKa}');
  consult.lastReply = reaction;
  consult.lastDialogue = reaction;
  consult.consultExpression = consult.patience < 55 ? 'suspicious' : 'awkward';

  return {
    ok: true,
    clue,
    unlockedTopicId: clue.unlockTopicId || null,
    revealedSecret: clue.revealsSecret || null,
    dialogue: reaction,
    expression: consult.consultExpression,
  };
}

export function getAvailableConsultTopics(state, data) {
  const consult = state.activeConsult;
  const topics = data?.consultTopics?.topics || [];
  if (!consult) return [];

  const unlockedSecrets = topics.filter(
    (t) => t.secretOnly && consult.unlockedTopicIds.includes(t.id) && !consult.askedTopicIds.includes(t.id)
  );
  const regulars = topics.filter(
    (t) => !t.secretOnly && !consult.askedTopicIds.includes(t.id)
  );

  // Show unlocked secret topics first + up to 5 regular topics (never capped to 3!)
  return [...unlockedSecrets, ...regulars.slice(0, 6)];
}

export function askConsultTopic(state, data, topicId) {
  const consult = state.activeConsult;
  if (!consult || consult.walkedOut) return { ok: false, error: 'NO_ACTIVE_CONSULT' };
  const client = getClientById(data, consult.clientId);
  if (!client) return { ok: false, error: 'CLIENT_NOT_FOUND' };
  const topic = (data?.consultTopics?.topics || []).find((t) => t.id === topicId);
  if (!topic) return { ok: false, error: 'TOPIC_NOT_FOUND' };
  if (topic.secretOnly && !consult.unlockedTopicIds.includes(topicId)) {
    return { ok: false, error: 'TOPIC_LOCKED' };
  }

  const impatientMult = (state.dailyChallenge?.id === 'impatient_day' && !state.dailyChallenge?.completed) ? 2 : 1;
  const cost = Math.max(4, Math.round(safeNum(topic.patienceCost, 12) * impatientMult));
  consult.patience = clamp(consult.patience - cost, 0, consult.maxPatience);
  if (!consult.askedTopicIds.includes(topicId)) {
    consult.askedTopicIds.push(topicId);
  }

  const matchedSecrets = (topic.targetSecrets || []).filter((s) => (client.secrets || []).includes(s));
  for (const s of matchedSecrets) {
    if (!consult.revealedSecrets.includes(s)) {
      consult.revealedSecrets.push(s);
    }
  }

  const hit = matchedSecrets.length > 0;
  consult.lastReply = formatClientLine(data, consult, hit ? topic.replyHit : topic.replyMiss);
  consult.lastDialogue = consult.lastReply;

  if (consult.patience <= 0) {
    consult.walkedOut = true;
    consult.consultExpression = 'annoyed';
    const extraRisk = (client.secrets || []).includes('influencer_leak') ? 8 : 4;
    state.pageRisk = clamp(state.pageRisk + extraRisk, 0, 100);
    consult.lastReply = formatClientLine(data, consult, 'ถามจู้จี้เกินไปแล้ว{exclaimKa} หมดอารมณ์ทำแล้ว ขอกลับก่อน{naKa}!');
    consult.lastDialogue = consult.lastReply;
    return {
      ok: true,
      hit,
      matchedSecrets,
      patience: 0,
      walkedOut: true,
      pageRiskAdded: extraRisk,
      reply: consult.lastReply,
      expression: consult.consultExpression,
    };
  }

  if (consult.patience <= 30) {
    consult.consultExpression = 'annoyed';
  } else if (hit && topic.secretOnly) {
    consult.consultExpression = 'awkward';
  } else if (hit) {
    consult.consultExpression = 'suspicious';
  } else if (consult.patience >= 65) {
    consult.consultExpression = 'happy';
  } else {
    consult.consultExpression = 'neutral';
  }

  return {
    ok: true,
    hit,
    matchedSecrets,
    patience: consult.patience,
    walkedOut: false,
    reply: consult.lastReply,
    expression: consult.consultExpression,
  };
}

export function rejectClient(state) {
  if (!state.activeConsult) return { ok: false, error: 'NO_ACTIVE_CONSULT' };
  const clientId = state.activeConsult.clientId;
  state.activeConsult = null;
  state.activeCase = null;
  state.stats.rejectedCases = Math.max(0, safeNum(state.stats?.rejectedCases, 0)) + 1;
  return { ok: true, rejectedClientId: clientId };
}

export function cancelActiveCase(state) {
  const activeCase = state?.activeCase;
  if (!activeCase) return { ok: false, error: 'NO_ACTIVE_CASE' };
  if (activeCase.loadout) return { ok: false, error: 'ALREADY_STARTED' };
  const mode = activeCase.mode || 'inject';
  const wasFixJob = Boolean(activeCase.fixingPendingId);
  state.activeCase = null;
  if (!wasFixJob) {
    if (!state.stats || typeof state.stats !== 'object') state.stats = {};
    state.stats.rejectedCases = Math.max(0, safeNum(state.stats.rejectedCases, 0)) + 1;
  }
  return { ok: true, mode, wasFixJob };
}

export function pitchCourse(state, data, courseId, pitchStyleId = 'direct') {
  const consult = state.activeConsult;
  if (!consult || consult.walkedOut) return { ok: false, error: 'NO_ACTIVE_CONSULT' };
  const client = getClientById(data, consult.clientId);
  if (!client) return { ok: false, error: 'CLIENT_NOT_FOUND' };
  const course = (data?.treatments?.courses || []).find((c) => c.id === courseId);
  if (!course) return { ok: false, error: 'COURSE_NOT_FOUND' };
  const style = (data?.treatments?.pitchStyles || []).find((p) => p.id === pitchStyleId)
    || data?.treatments?.pitchStyles?.[0];

  const agreedPrice = Math.round(course.price * safeNum(style?.priceMult, 1));
  const expectedStars = clamp(safeNum(course.expectedStars, 3.5) + safeNum(style?.expectDelta, 0), 2.5, 5.0);
  const budgetRatio = agreedPrice / Math.max(1000, safeNum(client.budget, 4000));

  let acceptChance = 82 + safeNum(style?.acceptBonus, 0);
  if ((client.secrets || []).includes('high_budget')) acceptChance += 18;
  if ((client.secrets || []).includes('tight_budget') && budgetRatio > 1.15) acceptChance -= 35;
  if (budgetRatio > 1.5) acceptChance -= 25;
  if (consult.patience < 30) acceptChance -= 15;
  acceptChance += getTrustBonus(state);
  const trusted = safeNum(state.reputation, 3.8) >= 3 && safeNum(state.pageRisk, 0) < PAGE_WARN_RISK;
  if ((style?.id === 'direct') && budgetRatio <= 1.0 && consult.patience >= 30 && trusted) {
    acceptChance = 100;
  }
  acceptChance = clamp(acceptChance, 15, 100);

  const roll = nextRng(state) * 100;
  if (roll > acceptChance) {
    consult.patience = clamp(consult.patience - 22, 0, consult.maxPatience);
    consult.lastReply = formatClientLine(data, consult, 'ราคาแรงไปหน่อย{ka}หมอ ขอคิดดูก่อน หรือเสนอแพ็กเกจอื่นให้{self}หน่อย');
    consult.lastDialogue = consult.lastReply;
    consult.consultExpression = consult.patience <= 0 ? 'annoyed' : 'suspicious';
    if (consult.patience <= 0) {
      consult.walkedOut = true;
      state.pageRisk = clamp(state.pageRisk + 3, 0, 100);
    }
    return { ok: false, error: 'PITCH_DECLINED', walkedOut: consult.walkedOut, patience: consult.patience };
  }

  state.pageRisk = clamp(state.pageRisk + safeNum(style?.pageRiskDelta, 0), 0, 100);
  state.activeCase = {
    caseId: nextId(state, 'case'),
    clientId: client.id,
    archetypeId: consult.archetypeId || null,
    lookSeed: consult.lookSeed ?? null,
    displayName: consult.displayName || client.name,
    roleLabel: consult.roleLabel || client.role || '',
    mode: course.mode,
    courseId: course.id,
    courseName: course.name,
    courseShortName: course.shortName,
    pitchStyleId: style?.id || 'direct',
    agreedPrice,
    expectedGrade: safeNum(course.expectedGrade, 4),
    expectedStars,
    revealedSecrets: [...consult.revealedSecrets],
    loadout: null,
    fixingPendingId: null,
    ...genderField(consult),
    ...(consult.askId ? { askId: consult.askId } : {}),
  };
  state.activeConsult = null;

  return { ok: true, activeCase: state.activeCase };
}

/* ===========================
 * SUPPLIES & CABINET SWAP
 * =========================== */

export function getGradeSpec(data, gradeId) {
  return (data?.supplies?.grades || []).find((g) => g.id === gradeId) || null;
}

/** Pure read-only helper: a grade can carry another name in one mode (a fake laser head is a torch with a sticker). */
export function getSupplyNames(gradeSpec, mode) {
  const own = gradeSpec?.nameByMode?.[mode];
  return {
    name: String(own?.name || gradeSpec?.name || 'ของแท้คลินิกมาตรฐาน'),
    shortName: String(own?.shortName || gradeSpec?.shortName || 'แท้มาตรฐาน'),
  };
}

/** Pure read-only helper: returns mode-appropriate short effect copy (prevents cross-mode text leaks). */
export function getSupplyModeEffect(gradeSpec, mode) {
  if (!gradeSpec) return '';
  if (gradeSpec.effectByMode && typeof gradeSpec.effectByMode[mode] === 'string') {
    return gradeSpec.effectByMode[mode];
  }
  return String(gradeSpec.shortEffect || gradeSpec.desc || '');
}

/** Pure read-only helper: computes expected agreed price and expectation tier for course pitch preview. */
export function computeCoursePitchQuote(course, pitchStyle) {
  const basePrice = Math.max(0, Math.round(safeNum(course?.price, 0)));
  const mult = safeNum(pitchStyle?.priceMult, 1);
  const agreedPrice = Math.round(basePrice * mult);
  const expectedStars = clamp(safeNum(course?.expectedStars, 3.5) + safeNum(pitchStyle?.expectDelta, 0), 2.5, 5.0);
  const expectLevel = expectedStars >= 4.2 ? 'high' : (expectedStars >= 3.6 ? 'medium' : 'low');
  const expectLabel = expectLevel === 'high' ? 'สูง' : (expectLevel === 'medium' ? 'กลาง' : 'ต่ำ');
  return {
    basePrice,
    priceMult: mult,
    agreedPrice,
    expectedGrade: safeNum(course?.expectedGrade, 4),
    expectedStars: Number(expectedStars.toFixed(2)),
    expectLevel,
    expectLabel,
  };
}

/** Pure read-only helper: previews exact cabinet cost, projected profit, and swap risk (matches selectCabinetLoadout formula). */
export function computeCabinetEstimate(data, activeCase, { gradeId = 'clinic_std', tricks = [], useMystery = false, recoveryCut = 0 } = {}) {
  const mode = activeCase?.mode || 'inject';
  const agreedPrice = Math.max(0, Math.round(safeNum(activeCase?.agreedPrice, 0)));
  const expectedGrade = safeNum(activeCase?.expectedGrade, 4);
  const gradeSpec = getGradeSpec(data, gradeId) || getGradeSpec(data, 'clinic_std');
  const validTricks = (Array.isArray(tricks) ? tricks : [])
    .map((tid) => (data?.supplies?.tricks || []).find((t) => t.id === tid))
    .filter((t) => t && Array.isArray(t.modes) && t.modes.includes(mode));

  let flatFees = 0;
  let saveRatio = 0;
  for (const t of validTricks) {
    flatFees += safeNum(t.flatFee, 0);
    saveRatio = Math.min(0.55, saveRatio + safeNum(t.costSaveRatio, 0));
  }

  const unitCost = useMystery ? 500 : getSupplyUnitCost(data, mode, gradeSpec?.id || 'clinic_std', false);
  const effectiveCost = Math.max(80, Math.round(unitCost * (1 - saveRatio)) + flatFees);
  const projectedProfit = agreedPrice - effectiveCost;

  const gradeNum = safeNum(gradeSpec?.grade, 4);
  const isGradeLower = !useMystery && gradeNum < expectedGrade;
  const isSwappedDown = useMystery || isGradeLower || gradeNum <= 2 || validTricks.length > 0;
  const lateRisk = useMystery ? 0 : Math.max(
    safeNum(gradeSpec?.delayedChance, 0),
    getGradeGapBacklash(gradeNum, expectedGrade),
    ...validTricks.map((t) => safeNum(t.delayedChance, 0))
  );
  const matchTip = useMystery ? 0 : getMatchTip(agreedPrice, gradeNum, expectedGrade);
  const revealed = Array.isArray(activeCase?.revealedSecrets) ? activeCase.revealedSecrets : [];
  const knowsBoxWatch = revealed.includes('box_checker') || revealed.includes('undercover_inspector');

  let riskLevel = 'safe';
  let riskLabel = 'ตรงปก';
  if (isSwappedDown && (knowsBoxWatch || gradeNum <= 1 || validTricks.length >= 2 || (gradeNum <= 2 && validTricks.length >= 1))) {
    riskLevel = 'high';
    riskLabel = 'เสี่ยงสูง!';
  } else if (isSwappedDown) {
    riskLevel = 'swap';
    riskLabel = 'แอบสับ';
  }

  return {
    agreedPrice,
    unitCost,
    effectiveCost,
    projectedProfit,
    saveRatio,
    flatFees,
    isGradeLower,
    isSwappedDown,
    knowsBoxWatch,
    lateRiskPct: Math.round(lateRisk * (1 - recoveryCut) * 100),
    matchTip,
    riskLevel,
    riskLabel,
  };
}

/** Selling a better grade than the one used invites late complaints, more so the wider the gap. */
export function getGradeGapBacklash(gradeNum, expectedGrade) {
  return Math.min(0.6, Math.max(0, safeNum(expectedGrade, 4) - safeNum(gradeNum, 4)) * 0.3);
}

/** A gold course done with real gold-grade supply earns a tip when the result is good. */
export function getMatchTip(agreedPrice, gradeNum, expectedGrade) {
  if (safeNum(expectedGrade, 4) < 5 || safeNum(gradeNum, 4) < safeNum(expectedGrade, 4)) return 0;
  return Math.round((Math.max(0, safeNum(agreedPrice, 0)) * MATCH_TIP_RATIO) / 50) * 50;
}

export function getSupplyUnitCost(data, mode, gradeId, emergency = false) {
  const base = safeNum(data?.supplies?.baseCostByMode?.[mode], 1000);
  const grade = getGradeSpec(data, gradeId);
  const mult = safeNum(grade?.costMult, 1);
  const emMult = emergency ? safeNum(data?.supplies?.emergencyBuyMult, 1.35) : 1;
  return Math.max(100, Math.round(base * mult * emMult));
}

export function isGradeUnlockedForMode(state, data, mode, gradeId) {
  const grade = getGradeSpec(data, gradeId);
  if (!grade) return false;
  const reqLv = safeNum(grade.requiresRoomLv, 1);
  if (reqLv <= 1) return true;
  return getMaxRoomLevelForMode(state, mode) >= reqLv;
}

export function buySupply(state, data, mode, gradeId, qty = 1, emergency = false) {
  if (!MODES.includes(mode)) return { ok: false, error: 'INVALID_MODE' };
  const grade = getGradeSpec(data, gradeId);
  if (!grade) return { ok: false, error: 'INVALID_GRADE' };
  if (!isGradeUnlockedForMode(state, data, mode, gradeId)) {
    return { ok: false, error: 'GRADE_LOCKED_ROOM_LEVEL' };
  }
  const count = Math.max(1, Math.floor(safeNum(qty, 1)));
  const unitCost = getSupplyUnitCost(data, mode, gradeId, emergency);
  const totalCost = unitCost * count;
  if (state.cash < totalCost) return { ok: false, error: 'INSUFFICIENT_CASH', needed: totalCost };

  state.cash = Math.round(state.cash - totalCost);
  if (!state.stock[mode]) state.stock[mode] = {};
  state.stock[mode][gradeId] = Math.max(0, safeNum(state.stock[mode][gradeId], 0)) + count;
  return { ok: true, mode, gradeId, qty: count, totalCost, stockNow: state.stock[mode][gradeId] };
}

export function claimEmergencyBackupSupply(state, data, mode) {
  if (!MODES.includes(mode)) return { ok: false, error: 'INVALID_MODE' };
  const grades = data?.supplies?.grades || [];
  const totalUnlockedStock = grades.reduce((sum, g) => {
    if (!isGradeUnlockedForMode(state, data, mode, g.id)) return sum;
    return sum + Math.max(0, Math.floor(safeNum(state?.stock?.[mode]?.[g.id], 0)));
  }, 0);
  const mysteryCount = (state?.mysteryCrates || []).filter((m) => m.mode === mode).length;
  if (totalUnlockedStock > 0 || mysteryCount > 0) {
    return { ok: false, error: 'STOCK_AVAILABLE' };
  }
  const cheapestCost = getSupplyUnitCost(data, mode, 'counterfeit', false);
  if (safeNum(state?.cash, 0) >= cheapestCost) {
    return { ok: false, error: 'CAN_AFFORD_CHEAPEST', cheapestCost };
  }
  if (!state.stock[mode]) state.stock[mode] = {};
  state.stock[mode].counterfeit = Math.max(0, safeNum(state.stock[mode].counterfeit, 0)) + 1;
  state.stats ||= {};
  state.stats.brokeRescues = Math.max(0, Math.floor(safeNum(state.stats.brokeRescues, 0))) + 1;
  if (state.activeCase) state.activeCase.usedFreeRescue = true;
  return { ok: true, mode, gradeId: 'counterfeit', qty: 1, totalCost: 0, stockNow: state.stock[mode].counterfeit };
}

/** Pure read-only helper: per-mode stock totals, room level, and standard-grade low flag for the stock tab. */
export function getStockOverview(state) {
  const byMode = {};
  let total = 0;
  for (const mode of MODES) {
    const qtyOf = (g) => Math.max(0, Math.floor(safeNum(state?.stock?.[mode]?.[g], 0)));
    const modeTotal = GRADE_IDS.reduce((sum, g) => sum + qtyOf(g), 0);
    const stdQty = qtyOf('clinic_std');
    byMode[mode] = { roomLevel: getMaxRoomLevelForMode(state, mode), total: modeTotal, stdQty, isLow: stdQty <= 1 };
    total += modeTotal;
  }
  return { total, byMode };
}

/** Pure read-only helper: display quote for today's rep deal. A mystery deal exposes a value range, never a grade. */
export function getRepDealOffer(state, data) {
  const deal = state?.dailyRepDeal;
  if (!deal) return null;
  const mode = MODES.includes(deal.mode) ? deal.mode : 'inject';
  const qty = Math.max(1, safeNum(deal.qty, 1));
  const price = Math.max(0, Math.round(safeNum(deal.price, 0)));
  const mystery = Boolean(deal.mystery);
  const gradeId = mystery ? null : (GRADE_IDS.includes(deal.gradeId) ? deal.gradeId : 'clinic_std');
  const pool = mystery
    ? (Array.isArray(deal.possibleGrades) && deal.possibleGrades.length ? deal.possibleGrades : ['counterfeit', 'grey_import', 'clinic_std', 'premium_vip'])
    : [gradeId];
  const values = pool.map((g) => getSupplyUnitCost(data, mode, g, false) * qty);
  const regularMin = Math.min(...values);
  const regularMax = Math.max(...values);
  const cash = safeNum(state.cash, 0);
  return {
    id: deal.id,
    title: formatDialogue(deal.title || 'ดีลเซลล์ยาวันนี้'),
    repName: formatDialogue(deal.repName || 'เซลล์ยา'),
    mode,
    gradeId,
    gradeLabel: mystery ? 'ไม่บอกเกรด' : (getGradeSpec(data, gradeId)?.shortName || 'แท้มาตรฐาน'),
    qty,
    price,
    mystery,
    regularMin,
    regularMax,
    discountPct: !mystery && regularMax > price ? Math.round((1 - price / regularMax) * 100) : 0,
    risky: mystery || gradeId === 'counterfeit' || gradeId === 'grey_import',
    riskLabel: mystery ? 'ลุ้นเกรด อาจได้ของปลอม'
      : gradeId === 'counterfeit' ? 'เสี่ยงเพจแฉ+'
        : gradeId === 'grey_import' ? 'หิ้วไร้ อย.' : 'ของแท้ราคาดี',
    roomLevel: getMaxRoomLevelForMode(state, mode),
    bought: Boolean(deal.bought),
    affordable: cash >= price,
    shortBy: Math.max(0, price - cash),
  };
}

export function hasUnreadRepDeal(state) {
  if (!state || !state.dailyRepDeal || state.dailyRepDeal.bought) return false;
  const curDay = Math.max(1, Math.floor(safeNum(state.day, 1)));
  const seenDay = Math.max(0, Math.floor(safeNum(state.seenRepDealDay, 0)));
  return seenDay < curDay;
}

export function markRepDealSeen(state) {
  if (!state || typeof state !== 'object') return 0;
  const curDay = Math.max(1, Math.floor(safeNum(state.day, 1)));
  state.seenRepDealDay = curDay;
  return curDay;
}

export function buyRepDeal(state, data, dealId = null) {
  const deal = state.dailyRepDeal;
  if (!deal || deal.bought) return { ok: false, error: 'NO_ACTIVE_DEAL' };
  if (dealId && deal.id !== dealId) return { ok: false, error: 'DEAL_MISMATCH' };
  const price = Math.max(0, Math.round(safeNum(deal.price, 0)));
  if (state.cash < price) return { ok: false, error: 'INSUFFICIENT_CASH', needed: price };

  state.cash = Math.round(state.cash - price);
  deal.bought = true;

  if (deal.mystery) {
    for (let i = 0; i < Math.max(1, safeNum(deal.qty, 1)); i += 1) {
      state.mysteryCrates.push({
        id: nextId(state, 'mys'),
        mode: deal.mode || 'inject',
        possibleGrades: Array.isArray(deal.possibleGrades) && deal.possibleGrades.length
          ? deal.possibleGrades
          : ['counterfeit', 'grey_import', 'clinic_std', 'premium_vip'],
      });
    }
    return { ok: true, mysteryAdded: deal.qty || 1, cost: price };
  }

  const mode = MODES.includes(deal.mode) ? deal.mode : 'inject';
  const gradeId = GRADE_IDS.includes(deal.gradeId) ? deal.gradeId : 'clinic_std';
  state.stock[mode][gradeId] = Math.max(0, safeNum(state.stock[mode][gradeId], 0)) + Math.max(1, safeNum(deal.qty, 1));
  return { ok: true, mode, gradeId, qty: deal.qty, cost: price };
}

export function selectCabinetLoadout(state, data, { gradeId = 'clinic_std', tricks = [], useMystery = false } = {}) {
  const activeCase = state.activeCase;
  if (!activeCase) return { ok: false, error: 'NO_ACTIVE_CASE' };
  const mode = activeCase.mode;
  const client = getClientById(data, activeCase.clientId);

  let resolvedGradeId = gradeId;
  let openedMystery = false;

  if (useMystery) {
    const idx = (state.mysteryCrates || []).findIndex((m) => m.mode === mode);
    if (idx < 0) return { ok: false, error: 'NO_MYSTERY_CRATE' };
    const crate = state.mysteryCrates.splice(idx, 1)[0];
    const pool = crate.possibleGrades || ['counterfeit', 'grey_import', 'clinic_std', 'premium_vip'];
    resolvedGradeId = pool[nextInt(state, 0, pool.length - 1)];
    openedMystery = true;
  } else {
    if (!GRADE_IDS.includes(resolvedGradeId)) return { ok: false, error: 'INVALID_GRADE' };
    const avail = safeNum(state.stock?.[mode]?.[resolvedGradeId], 0);
    if (avail <= 0) return { ok: false, error: 'OUT_OF_STOCK', mode, gradeId: resolvedGradeId };
    state.stock[mode][resolvedGradeId] = avail - 1;
  }

  const gradeSpec = getGradeSpec(data, resolvedGradeId) || getGradeSpec(data, 'clinic_std');
  const validTricks = (Array.isArray(tricks) ? tricks : [])
    .map((tid) => (data?.supplies?.tricks || []).find((t) => t.id === tid))
    .filter((t) => t && Array.isArray(t.modes) && t.modes.includes(mode));

  let flatFees = 0;
  let saveRatio = 0;
  let extraTargets = 0;
  let snagPenalty = 0;
  let trickScorePenalty = 0;
  let trickPageRisk = 0;
  let trickInspectRisk = 0;
  let trickDelayedChance = 0;
  let hasBoxSwap = false;
  let bypassChance = 0;
  let caughtMult = 1;

  for (const t of validTricks) {
    flatFees += safeNum(t.flatFee, 0);
    saveRatio = Math.min(0.55, saveRatio + safeNum(t.costSaveRatio, 0));
    extraTargets += safeNum(t.extraTargets, 0);
    snagPenalty += safeNum(t.snagPenalty, 0);
    trickScorePenalty += safeNum(t.scorePenalty, 0);
    trickPageRisk += safeNum(t.pageRisk, 0);
    trickInspectRisk += safeNum(t.inspectRisk, 0);
    trickDelayedChance = Math.max(trickDelayedChance, safeNum(t.delayedChance, 0));
    if (t.id === 'box_swap') {
      hasBoxSwap = true;
      bypassChance = Math.max(bypassChance, safeNum(t.bypassBoxCheckChance, 0.65));
    }
    caughtMult = Math.max(caughtMult, safeNum(t.caughtMultiplier, 1));
  }

  if (flatFees > 0 && state.cash >= flatFees) {
    state.cash = Math.round(state.cash - flatFees);
  }

  const unitCost = getSupplyUnitCost(data, mode, resolvedGradeId, false);
  const effectiveCost = Math.max(80, Math.round(unitCost * (1 - saveRatio)) + flatFees);

  // Box-checker / undercover inspector catch check
  const secrets = client?.secrets || [];
  const isBoxChecker = secrets.includes('box_checker');
  const isInspector = secrets.includes('undercover_inspector');
  const isSwappedDown = safeNum(gradeSpec.grade, 4) < safeNum(activeCase.expectedGrade, 4)
    || safeNum(gradeSpec.grade, 4) <= 2
    || validTricks.length > 0;

  let boxCaught = false;
  let boxCheckMessage = '';

  if (isSwappedDown && (isBoxChecker || isInspector)) {
    const roll = nextRng(state);
    const dodge = hasBoxSwap ? (isInspector ? bypassChance * 0.45 : bypassChance) : 0;
    if (roll >= dodge) {
      boxCaught = true;
      const mult = hasBoxSwap ? caughtMult : 1.3;
      const addPage = Math.round((isBoxChecker ? 14 : 10) * mult);
      const addInsp = Math.round((isInspector ? 22 : 8) * mult);
      state.pageRisk = clamp(state.pageRisk + addPage, 0, 100);
      state.inspectRisk = clamp(state.inspectRisk + addInsp, 0, 100);
      boxCheckMessage = isInspector
        ? 'โป๊ะแตก! ลูกค้าคือสายตรวจนอกเครื่องแบบ จับได้ว่าแอบสับของกลางห้อง!'
        : `โป๊ะแตก! ลูกค้าสแกน QR กล่อง${{ laser: 'หัวยิง', mask: 'มาสก์', whiten: 'เจล', lift: 'เทป', hair: 'กอผม', brow: 'หมึกสักคิ้ว' }[activeCase.mode] || 'ยา'}แล้วไม่ตรงกับคอร์สที่ขาย!`;
    } else {
      boxCheckMessage = 'รอดหวุดหวิด! สับกล่องแท้หลบสายตาได้ในรอบแรก แต่ระวังกรรมตามสนองทีหลัง';
    }
  }

  const hasNurse = (state.staff || []).some((s) => s.roleId === 'nurse_assist');
  const nurseAssistBonus = hasNurse ? 0.18 : 0;

  activeCase.loadout = {
    gradeId: resolvedGradeId,
    gradeNum: safeNum(gradeSpec.grade, 4),
    gradeName: getSupplyNames(gradeSpec, activeCase.mode).name,
    openedMystery,
    trickIds: validTricks.map((t) => t.id),
    unitCost,
    flatFees,
    effectiveCost,
    scoreBonus: safeNum(gradeSpec.scoreBonus, 0) + trickScorePenalty + (boxCaught ? -22 : 0),
    jitter: Math.max(0, safeNum(gradeSpec.jitter, 0) - nurseAssistBonus),
    extraTargets,
    snagPenalty: Math.max(0, snagPenalty - nurseAssistBonus * 0.5),
    corridorScale: clamp(1 - safeNum(gradeSpec.jitter, 0) * 0.45 + nurseAssistBonus, 0.58, 1.35),
    pageRisk: safeNum(gradeSpec.pageRisk, 0) + trickPageRisk,
    inspectRisk: safeNum(gradeSpec.inspectRisk, 0) + trickInspectRisk,
    delayedChance: Math.max(
      safeNum(gradeSpec.delayedChance, 0),
      trickDelayedChance,
      getGradeGapBacklash(gradeSpec.grade, activeCase.expectedGrade)
    ),
    boxCaught,
    boxCheckMessage,
  };

  return { ok: true, loadout: activeCase.loadout };
}

/* ===========================
 * PURE MINIGAME SCORERS
 * =========================== */

export function scoreToStars(score) {
  const s = clamp(safeNum(score, 0), 0, 100);
  if (s >= 88) return 5;
  if (s >= 72) return 4;
  if (s >= 54) return 3;
  if (s >= 34) return 2;
  return 1;
}

/**
 * Pure scorer for Inject minigame (tap shrinking target rings).
 * taps: [{ errorRatio: 0..1+ }] or [{ deltaMs, windowMs }]
 */
export function scoreInjectionTaps(taps, cfg = {}) {
  const list = Array.isArray(taps) ? taps : [];
  const totalExpected = Math.max(1, Math.floor(safeNum(cfg.expectedTargets, list.length || 3)));
  const scoreBonus = safeNum(cfg.scoreBonus, 0);

  if (list.length === 0) {
    const score = clamp(Math.round(15 + scoreBonus), 0, 100);
    return { score, stars: scoreToStars(score), hits: 0, total: totalExpected, avgAccuracy: 0 };
  }

  let accSum = 0;
  let hits = 0;
  for (let i = 0; i < Math.min(list.length, totalExpected); i += 1) {
    const t = list[i] || {};
    let err = 1;
    if (t.errorRatio !== undefined && Number.isFinite(Number(t.errorRatio))) {
      err = Math.abs(Number(t.errorRatio));
    } else if (t.deltaMs !== undefined && Number.isFinite(Number(t.deltaMs))) {
      const win = Math.max(50, safeNum(t.windowMs, 420));
      err = Math.abs(Number(t.deltaMs)) / win;
    } else if (t.accuracy !== undefined && Number.isFinite(Number(t.accuracy))) {
      err = 1 - clamp(Number(t.accuracy), 0, 1);
    }
    const accuracy = clamp(1 - err, 0, 1);
    accSum += accuracy;
    if (accuracy >= 0.45) hits += 1;
  }

  const avgAccuracy = accSum / totalExpected;
  const rawScore = avgAccuracy * 100 + scoreBonus;
  const score = clamp(Math.round(rawScore), 0, 100);
  return { score, stars: scoreToStars(score), hits, total: totalExpected, avgAccuracy: Number(avgAccuracy.toFixed(3)) };
}

function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Pure scorer for Incision minigame (single-finger trace along kraft dashed curve).
 */
export function scoreIncisionPath(samples, waypoints, corridorWidth = 28, cfg = {}) {
  const pts = Array.isArray(samples) ? samples.filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) : [];
  const path = Array.isArray(waypoints) ? waypoints.filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) : [];
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const snagPenalty = clamp(safeNum(cfg.snagPenalty, 0), 0, 0.5);
  const halfCorridor = Math.max(8, safeNum(corridorWidth, 28) * 0.5 * safeNum(cfg.corridorScale, 1));

  if (pts.length < 2 || path.length < 2) {
    const score = clamp(Math.round(12 + scoreBonus), 0, 100);
    return { score, stars: scoreToStars(score), coverage: 0, avgDeviation: 999 };
  }

  // Average deviation of player samples to closest waypoint segment
  let devSum = 0;
  for (const s of pts) {
    let best = Infinity;
    for (let i = 0; i < path.length - 1; i += 1) {
      const d = pointToSegmentDist(Number(s.x), Number(s.y), Number(path[i].x), Number(path[i].y), Number(path[i + 1].x), Number(path[i + 1].y));
      if (d < best) best = d;
    }
    devSum += best;
  }
  const avgDeviation = devSum / pts.length;

  // Coverage: how many waypoints were passed within 1.5x corridor
  let covered = 0;
  const coverRadius = halfCorridor * 1.55;
  for (const w of path) {
    const hit = pts.some((s) => Math.hypot(Number(s.x) - Number(w.x), Number(s.y) - Number(w.y)) <= coverRadius);
    if (hit) covered += 1;
  }
  const coverage = covered / path.length;

  const accuracyRatio = clamp(1 - Math.max(0, avgDeviation - halfCorridor * 0.35) / (halfCorridor * 2.1), 0, 1);
  const combined = (accuracyRatio * 0.62 + coverage * 0.38) * (1 - snagPenalty * 0.35);
  const score = clamp(Math.round(combined * 100 + scoreBonus), 0, 100);

  return {
    score,
    stars: scoreToStars(score),
    coverage: Number(coverage.toFixed(3)),
    avgDeviation: Number(avgDeviation.toFixed(2)),
  };
}

/**
 * Pure scorer for Surgery 3-step minigame:
 * 1) alignError (px from center, 0 = perfect, >= 45 = miss)
 * 2) tensionDelta (0..1 distance from green zone center, 0 = perfect, >= 0.5 = miss)
 * 3) stitchesHit / stitchesTotal (tape/star plasters placed)
 */
export function scoreSurgerySteps(input = {}, cfg = {}) {
  const alignError = Math.abs(safeNum(input?.alignError, 50));
  const tensionDelta = Math.abs(safeNum(input?.tensionDelta, 0.5));
  const stitchesTotal = Math.max(1, Math.floor(safeNum(input?.stitchesTotal, 3)));
  const stitchesHit = clamp(Math.floor(safeNum(input?.stitchesHit, 0)), 0, stitchesTotal);
  const scoreBonus = safeNum(cfg.scoreBonus, 0);

  const alignScore = clamp(1 - alignError / 48, 0, 1) * 35;
  const tensionScore = clamp(1 - tensionDelta / 0.52, 0, 1) * 35;
  const stitchScore = (stitchesHit / stitchesTotal) * 30;

  const score = clamp(Math.round(alignScore + tensionScore + stitchScore + scoreBonus), 0, 100);
  return {
    score,
    stars: scoreToStars(score),
    breakdown: {
      align: Math.round(alignScore),
      tension: Math.round(tensionScore),
      stitches: Math.round(stitchScore),
    },
  };
}

/**
 * Pure scorer for the Laser rub minigame:
 * - cleared: 0..1 average fade of all spots
 * - peakHeat: 0..1 hottest moment (up to 0.55 is the green zone and costs nothing)
 * - burned: the gauge reached the shrimp, always 1-2 stars whatever the head
 */
export function scoreLaserRub(input = {}, cfg = {}) {
  const cleared = clamp(safeNum(input?.cleared, 0), 0, 1);
  const burned = Boolean(input?.burned);
  const peakHeat = burned ? 1 : clamp(safeNum(input?.peakHeat, 1), 0, 1);
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const clearScore = cleared * (burned ? 30 : 62);
  const coolScore = burned ? 0 : cleared * clamp(1 - Math.max(0, peakHeat - 0.55) / 0.45, 0, 1) * 38;
  const raw = burned ? 14 + clearScore + scoreBonus * 0.3 : clearScore + coolScore + scoreBonus;
  const score = clamp(Math.round(raw), 0, burned ? 48 : 100);
  return {
    score,
    stars: scoreToStars(score),
    burned,
    breakdown: { clear: Math.round(clearScore), cool: Math.round(coolScore) },
  };
}

/**
 * Pure scorer for the Mask minigame:
 * - covered: 0..1 share of the face under the mask
 * - peelDelta: 0 = peeled inside the green zone, 1 = as far off as it gets
 * - browOff: left on until it set hard, a brow comes off with it, always 1-2 stars
 */
export function scoreMaskSpread(input = {}, cfg = {}) {
  const covered = clamp(safeNum(input?.covered, 0), 0, 1);
  const browOff = Boolean(input?.browOff);
  const peelDelta = browOff ? 1 : clamp(safeNum(input?.peelDelta, 1), 0, 1);
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const coverScore = covered * (browOff ? 30 : 60);
  const peelScore = browOff ? 0 : covered * (1 - peelDelta) * 40;
  const raw = browOff ? 14 + coverScore + scoreBonus * 0.3 : coverScore + peelScore + scoreBonus;
  const score = clamp(Math.round(raw), 0, browOff ? 48 : 100);
  return {
    score,
    stars: scoreToStars(score),
    browOff,
    breakdown: { cover: Math.round(coverScore), peel: Math.round(peelScore) },
  };
}

/**
 * Pure scorer for the Whitening minigame:
 * - brightened: 0..1 how close the teeth came to the green shade, averaged
 * - overshoot: 0 = no tooth went past the green shade, 1 = all of them one step from blinding
 * - flashed: a tooth was lit until it blinded the room, always 1-2 stars
 */
export function scoreWhitenGlow(input = {}, cfg = {}) {
  const brightened = clamp(safeNum(input?.brightened, 0), 0, 1);
  const flashed = Boolean(input?.flashed);
  const overshoot = flashed ? 1 : clamp(safeNum(input?.overshoot, 1), 0, 1);
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const brightScore = brightened * (flashed ? 30 : 60);
  const matchScore = flashed ? 0 : brightened * (1 - overshoot) * 40;
  const raw = flashed ? 14 + brightScore + scoreBonus * 0.3 : brightScore + matchScore + scoreBonus;
  const score = clamp(Math.round(raw), 0, flashed ? 48 : 100);
  return {
    score,
    stars: scoreToStars(score),
    flashed,
    breakdown: { bright: Math.round(brightScore), match: Math.round(matchScore) },
  };
}

/**
 * Pure scorer for the Lift minigame:
 * - lifted: 0..1 how well the six tapes hold, averaged (1 = all stopped in the green)
 * - uneven: 0 = left and right match, 1 = the face leans
 * - overPulled: a tape was pulled to the end of the gauge, always 1-2 stars
 */
export function scoreLiftPull(input = {}, cfg = {}) {
  const lifted = clamp(safeNum(input?.lifted, 0), 0, 1);
  const overPulled = Boolean(input?.overPulled);
  const uneven = overPulled ? 1 : clamp(safeNum(input?.uneven, 1), 0, 1);
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const liftScore = lifted * (overPulled ? 30 : 60);
  const evenScore = overPulled ? 0 : lifted * (1 - uneven) * 40;
  const raw = overPulled ? 14 + liftScore + scoreBonus * 0.3 : liftScore + evenScore + scoreBonus;
  const score = clamp(Math.round(raw), 0, overPulled ? 48 : 100);
  return {
    score,
    stars: scoreToStars(score),
    overPulled,
    breakdown: { lift: Math.round(liftScore), even: Math.round(evenScore) },
  };
}

/**
 * Pure scorer for the Hair Transplant minigame:
 * - levels: array of 7 spot levels (0 = empty, 1 = sparse, 2 = lush perfect, 3 = over-planted broccoli puff)
 * - Or explicit { lush, sparse, over, total }
 * - overGrown (>= 2 over-planted spots) caps score at 48 (always 1-2 stars)
 */
export function scoreHairPlant(input = {}, cfg = {}) {
  const levels = Array.isArray(input?.levels) && input.levels.length > 0 ? input.levels : null;
  const total = levels ? levels.length : Math.max(1, Math.round(safeNum(input?.total, 7)));
  let lush = 0;
  let sparse = 0;
  let over = 0;
  if (levels) {
    for (const lv of levels) {
      const n = safeNum(lv, 0);
      if (n >= 3) over += 1;
      else if (n === 2) lush += 1;
      else if (n === 1) sparse += 1;
    }
  } else {
    lush = clamp(Math.round(safeNum(input?.lush, 0)), 0, total);
    sparse = clamp(Math.round(safeNum(input?.sparse, 0)), 0, total);
    over = clamp(Math.round(safeNum(input?.over, 0)), 0, total);
  }
  const overGrown = Boolean(input?.overGrown) || over >= 2;
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const coverageScore = ((lush + sparse * 0.45) / total) * 100;
  const overPenalty = over * 22;
  const raw = coverageScore - overPenalty + (overGrown ? scoreBonus * 0.3 : scoreBonus);
  const score = clamp(Math.round(raw), 0, overGrown ? 48 : 100);
  return {
    score,
    stars: scoreToStars(score),
    overGrown,
    breakdown: { lush, sparse, over, total },
  };
}

/**
 * Pure scorer for the Eyebrow Tattoo minigame:
 * - left, right: fill level 0..1 (target green zone 0.50..0.75, >0.78 = leech brow)
 * - leech caps score at 46 (always 1-2 stars)
 */
export function scoreBrowDraw(input = {}, cfg = {}) {
  const left = clamp(safeNum(input?.left, 0), 0, 1);
  const right = clamp(safeNum(input?.right, 0), 0, 1);
  const targetLo = 0.5;
  const targetHi = 0.75;
  const leechAt = 0.78;
  const leech = Boolean(input?.leech) || left > leechAt || right > leechAt;
  const diff = Math.abs(left - right);
  const skewed = !leech && diff > 0.24;

  const sideScore = (v) => {
    if (v >= targetLo && v <= targetHi) return 100;
    if (v < targetLo) return clamp((v / targetLo) * 86, 10, 86);
    if (v <= leechAt) return 76;
    return clamp(44 - (v - leechAt) * 120, 12, 44);
  };

  const base = (sideScore(left) + sideScore(right)) / 2;
  const symPenalty = diff * 68;
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const raw = base - symPenalty + (leech ? scoreBonus * 0.25 : scoreBonus);
  const score = clamp(Math.round(raw), 0, leech ? 46 : 100);
  return {
    score,
    stars: scoreToStars(score),
    leech,
    skewed,
    breakdown: {
      left: Number(left.toFixed(3)),
      right: Number(right.toFixed(3)),
      diff: Number(diff.toFixed(3)),
    },
  };
}

/**
 * Pure Lip Filler Pump scoring:
 * - level: 0..1 plump level (target green zone 0.53..0.80, >0.80 = duck/sausage lips)
 * - duck caps score at 44 (always 1-2 stars)
 */
export function scoreLipPump(input = {}, cfg = {}) {
  const level = clamp(safeNum(input?.level, 0), 0, 1);
  const taps = Math.max(0, Math.floor(safeNum(input?.taps, 0)));
  const targetLo = 0.53;
  const targetHi = 0.8;
  const duck = Boolean(input?.duck) || level > targetHi;
  const underfilled = !duck && level < targetLo;
  let base;
  if (duck) {
    base = clamp(42 - (level - targetHi) * 110, 14, 42);
  } else if (level >= targetLo && level <= targetHi) {
    const center = (targetLo + targetHi) / 2;
    const dist = Math.abs(level - center) / ((targetHi - targetLo) / 2);
    base = Math.round(100 - dist * 8);
  } else {
    base = clamp((level / targetLo) * 82, 12, 82);
  }
  const scoreBonus = safeNum(cfg.scoreBonus, 0);
  const raw = base + (duck ? scoreBonus * 0.2 : scoreBonus);
  const score = clamp(Math.round(raw), 0, duck ? 44 : 100);
  return {
    score,
    stars: scoreToStars(score),
    duck,
    underfilled,
    breakdown: {
      level: Number(level.toFixed(3)),
      taps,
    },
  };
}

/* ===========================
 * COMPLETE PROCEDURE, EXCUSES & DELAYED BACKLASH
 * =========================== */

export const MODE_LABELS_TH = Object.freeze({
  inject: 'ฉีด',
  incision: 'ลงมีด',
  surgery: 'ผ่าตัด',
  laser: 'เลเซอร์',
  mask: 'มาสก์',
  whiten: 'ฟอกฟัน',
  lift: 'ยกกระชับ',
  hair: 'ปลูกผม',
  brow: 'สักคิ้ว',
  lip: 'ปั้นปาก',
});

export const RESULT_TITLES_BY_MODE = Object.freeze({
  inject: Object.freeze({
    perfect: Object.freeze([
      'หน้าใสออร่าตัวท็อป',
      'แก้มฟูละมุนไร้รอยเข็ม',
      'ผิวตึงเนียนเป๊ะทุกมุมกล้อง',
    ]),
    ok: Object.freeze([
      'หน้าใสพอไหวสไตล์ห้องแถว',
      'แก้มตึงเบา ๆ พอออกงานได้',
    ]),
    funnyFail: Object.freeze([
      'แก้มป่องข้างเดียว',
      'หน้าแข็งยิ้มค้าง',
      'หน้าผากตึงจนเลิกคิ้วไม่ได้',
    ]),
  }),
  incision: Object.freeze({
    perfect: Object.freeze([
      'ทรงตาละมุนคมกริบ',
      'ตาหวานไร้รอยปะ',
      'ชั้นตาสวยเป๊ะระดับซุปตาร์',
    ]),
    ok: Object.freeze([
      'ชั้นตาพอไหวสไตล์ห้องแถว',
      'ทรงตาหวานเบา ๆ รอยุบอีกนิด',
    ]),
    funnyFail: Object.freeze([
      'คิ้วลอยคนละฝั่ง',
      'คิ้วข้างสูงข้างต่ำ',
      'ชั้นตาคนละเบอร์แบบงง ๆ',
    ]),
  }),
  surgery: Object.freeze({
    perfect: Object.freeze([
      'ดั้งคมสู้แสงริงไลต์',
      'ทรงหน้าวีไลน์ระดับไอดอล',
      'สันจมูกเป๊ะทุกองศา',
    ]),
    ok: Object.freeze([
      'ทรงหน้าพอไหวสไตล์ห้องแถว',
      'ดั้งตั้งเบา ๆ พอถ่ายรูปได้',
    ]),
    funnyFail: Object.freeze([
      'ดั้งเอียงสู้ชีวิต',
      'สันจมูกเฉียงรับลมหนาว',
      'เฝือกดั้งเด่นกว่าหน้า',
    ]),
  }),
  laser: Object.freeze({
    perfect: Object.freeze([
      'ผิวกระจกสะท้อนแฟลช',
      'หน้าใสไร้จุดด่าง',
      'ใสจนฟิลเตอร์ตกงาน',
    ]),
    ok: Object.freeze([
      'หน้าใสขึ้นครึ่งทาง',
      'จุดด่างจางลงพอออกงานได้',
    ]),
    funnyFail: Object.freeze([
      'หน้าแดงเป็นกุ้ง',
      'รอยแว่นขาวกลางหน้าแดง',
      'กุ้งเผาใส่แว่น',
    ]),
  }),
  mask: Object.freeze({
    perfect: Object.freeze([
      'หน้านุ่มเด้งเหมือนพุดดิ้ง',
      'ผิวฉ่ำจนแมลงวันลื่น',
      'ลอกมาสก์เนียนกริบทั้งแผ่น',
    ]),
    ok: Object.freeze([
      'หน้านุ่มขึ้นนิดสไตล์ห้องแถว',
      'ฉ่ำพอไหวก่อนลมหนาวมา',
    ]),
    funnyFail: Object.freeze([
      'คิ้วหลุดไปข้างหนึ่ง',
      'คิ้วติดไปกับแผ่นมาสก์',
      'มาสองคิ้วกลับคิ้วเดียว',
    ]),
  }),
  whiten: Object.freeze({
    perfect: Object.freeze([
      'ยิ้มขาวจนช่างภาพขอบคุณ',
      'ฟันขาวกว่าใบเสร็จ',
      'ยิ้มทีไฟห้องไม่ต้องเปิด',
    ]),
    ok: Object.freeze([
      'ขาวขึ้นนิด กาแฟยังจำได้',
      'ฟันขาวพอไหวในที่แสงน้อย',
    ]),
    funnyFail: Object.freeze([
      'ฟันสว่างจนต้องหยีตา',
      'ยิ้มทีรถเบรกทั้งซอย',
      'ฟันขาวจนเห็นจากดาวเทียม',
    ]),
  }),
  lift: Object.freeze({
    perfect: Object.freeze([
      'แก้มขึ้นชั้นสองไม่ใช้บันได',
      'หน้ายกจนลิฟต์ยังอิจฉา',
      'ตึงพอดี แถมยังยิ้มได้',
    ]),
    ok: Object.freeze([
      'ยกขึ้นนิด แรงโน้มถ่วงยังตามทัน',
      'ตึงพอไหวถ้าไม่หัวเราะ',
    ]),
    funnyFail: Object.freeze([
      'ตึงจนยิ้มไม่ลง',
      'ยิ้มค้างตั้งแต่เช้า',
      'กะพริบตาแล้วหูขยับ',
    ]),
  }),
  hair: Object.freeze({
    perfect: Object.freeze([
      'ไรผมดกสู้พัดลมเบอร์สาม',
      'หน้าผากแคบลงแบบไม่พึ่งหมวก',
      'ผมดกเนียนจนหวีขอยอมแพ้',
    ]),
    ok: Object.freeze([
      'ดกขึ้นนิด ลมพัดแรงยังแอบเสียว',
      'ไรผมพอไหวถ้าไม่ยืนหน้าพัดลม',
    ]),
    funnyFail: Object.freeze([
      'หัวฟูเป็นพุ่มบรอกโคลี',
      'ไรผมแหว่งปนพุ่มหญ้า',
      'ฟูทะลักจนหมวกไม่ลง',
    ]),
  }),
  brow: Object.freeze({
    perfect: Object.freeze([
      'คิ้วคมเป๊ะ ไม่ต้องพึ่งดินสอ',
      'สองข้างเท่ากันจนไม้บรรทัดอาย',
      'ตื่นมาก็มีคิ้วพร้อมถ่ายรูป',
    ]),
    ok: Object.freeze([
      'คมขึ้นนิด แต่สองข้างยังไม่สนิทกัน',
      'คิ้วพอไหวถ้าปัดหน้าม้าช่วย',
    ]),
    funnyFail: Object.freeze([
      'คิ้วปลิงหนาเตอะ',
      'แปะสาหร่ายไว้บนหน้าผาก',
      'คิ้วซ้ายไปเหนือ คิ้วขวาไปใต้',
    ]),
  }),
  lip: Object.freeze({
    perfect: Object.freeze([
      'ปากกระจับฉ่ำสู้กล้องซูม',
      'ทรงเป๊ะจนลิปสติกขายดี',
      'อิ่มเนียนพอดี ไม่พึ่งฟิลเตอร์',
    ]),
    ok: Object.freeze([
      'อิ่มขึ้นนิด กระจับยังขี้อาย',
      'ทรงพอไหวถ้าทาลิปช่วย',
    ]),
    funnyFail: Object.freeze([
      'ปากเป็ดเจ่อเกินพิกัด',
      'ปากไส้กรอกพร้อมปิ้ง',
      'ดูดหลอดไม่ได้เพราะปากเด้ง',
    ]),
  }),
});

const FAIL_STYLE_TITLE_MAP = Object.freeze({
  inject: Object.freeze({
    one_cheek: 'แก้มป่องข้างเดียว',
    stiff_smile: 'หน้าแข็งยิ้มค้าง',
  }),
  incision: Object.freeze({
    uneven_brow: 'คิ้วลอยคนละฝั่ง',
  }),
  surgery: Object.freeze({
    crooked_nose: 'ดั้งเอียงสู้ชีวิต',
  }),
  laser: Object.freeze({
    shrimp_goggles: 'หน้าแดงเป็นกุ้ง',
  }),
  mask: Object.freeze({
    brow_off: 'คิ้วหลุดไปข้างหนึ่ง',
  }),
  whiten: Object.freeze({
    flash_teeth: 'ฟันสว่างจนต้องหยีตา',
  }),
  lift: Object.freeze({
    over_tight: 'ตึงจนยิ้มไม่ลง',
  }),
  hair: Object.freeze({
    hair_patchy: 'หัวฟูเป็นพุ่มบรอกโคลี',
  }),
  brow: Object.freeze({
    brow_leech: 'คิ้วปลิงหนาเตอะ',
  }),
  lip: Object.freeze({
    lip_duck: 'ปากเป็ดเจ่อเกินพิกัด',
  }),
});

/** Pure helper: guarantees Thai course label with Thai mode suffix (never leaks raw inject/incision/surgery). */
export function resolveCourseDisplayLabel(data, { courseId = null, courseName = '', mode = 'inject' } = {}) {
  const safeMode = MODES.includes(mode) ? mode : 'inject';
  const modeTh = MODE_LABELS_TH[safeMode] || 'ฉีด';
  const courses = data?.treatments?.courses || [];

  if (courseId) {
    const matched = courses.find((c) => c.id === courseId);
    if (matched?.shortName && !/\b(inject|incision|surgery|laser|mask|whiten|lift|hair|brow|lip)\b/i.test(matched.shortName)) {
      return matched.shortName;
    }
  }

  const raw = String(courseName || '').trim();
  const hasRawModeToken = /\b(inject|incision|surgery|laser|mask|whiten|lift|hair|brow|lip)\b/i.test(raw);
  if (raw && !hasRawModeToken) {
    return raw.includes(`(${modeTh})`) ? raw : `${raw} (${modeTh})`;
  }

  const fallbackCourse = courses.find((c) => c.mode === safeMode && c.tier === 'standard')
    || courses.find((c) => c.mode === safeMode);
  if (fallbackCourse?.shortName) return fallbackCourse.shortName;
  return `มาตรฐาน (${modeTh})`;
}

/** Pure helper: says what the cost on the receipt is made of. Any trick changes it, by a discount or by a flat fee. */
export function getCostSourceNote(trickIds) {
  return Array.isArray(trickIds) && trickIds.length > 0 ? 'หักสต็อก + ทริก' : 'หักซื้อสต็อกแล้ว';
}

/** Short link from a post to its speaker. Never holds a look object, SVG or text. */
function speakerRef(record, mode) {
  return {
    clientId: record?.clientId || null,
    archetypeId: record?.archetypeId || null,
    lookSeed: record?.lookSeed ?? null,
    mode: MODES.includes(mode) ? mode : null,
    ...genderField(record),
  };
}

function pushAlbumRecord(state, record) {
  state.album = Array.isArray(state.album) ? state.album : [];
  state.album.unshift(record);
  if (state.album.length > MAX_ALBUM) state.album.length = MAX_ALBUM;
}

/** Pure helper: returns mode-matched visual failStyle so inject never gets crooked_nose, etc. */
export function resolveModeFailStyle(mode, state = null) {
  const safeMode = MODES.includes(mode) ? mode : 'inject';
  if (safeMode === 'incision') return 'uneven_brow';
  if (safeMode === 'surgery') return 'crooked_nose';
  if (safeMode === 'laser') return 'shrimp_goggles';
  if (safeMode === 'mask') return 'brow_off';
  if (safeMode === 'whiten') return 'flash_teeth';
  if (safeMode === 'lift') return 'over_tight';
  if (safeMode === 'hair') return 'hair_patchy';
  if (safeMode === 'brow') return 'brow_leech';
  if (safeMode === 'lip') return 'lip_duck';
  const pool = ['one_cheek', 'stiff_smile'];
  const idx = state ? nextInt(state, 0, pool.length - 1) : 0;
  return pool[idx];
}

/** Pure helper: resolves a mode-matched Thai result title (no cross-mode leaks). */
export function resolveResultTitle(mode, stars, failStyle = null, pickIdx = 0) {
  const safeMode = MODES.includes(mode) ? mode : 'inject';
  const s = safeNum(stars, 3);
  const bucket = RESULT_TITLES_BY_MODE[safeMode] || RESULT_TITLES_BY_MODE.inject;
  if (s <= 2) {
    const mapped = failStyle && FAIL_STYLE_TITLE_MAP[safeMode]?.[failStyle];
    if (mapped) return mapped;
    const list = bucket.funnyFail;
    return list[Math.abs(Math.floor(safeNum(pickIdx, 0))) % list.length];
  }
  if (s >= 4) {
    const list = bucket.perfect;
    return list[Math.abs(Math.floor(safeNum(pickIdx, 0))) % list.length];
  }
  const list = bucket.ok;
  return list[Math.abs(Math.floor(safeNum(pickIdx, 0))) % list.length];
}

/** A client may bring their own review and title. They fit one kind of case only (caseMode), else null. */
export function getOwnCaseText(data, clientId, mode, group, key) {
  const client = getClientById(data, clientId);
  return (client?.caseMode && client.caseMode === mode && client[group]?.[key]) || null;
}

const outcomeKey = (stars) => (stars >= 4 ? 'great' : stars <= 2 ? 'bad' : 'ok');

/** Result title of one client: their own when they have it, else the shared one for this mode. */
export function resolveClientResultTitle(data, clientId, mode, stars, failStyle = null, pickIdx = 0) {
  return getOwnCaseText(data, clientId, mode, 'resultTitles', outcomeKey(safeNum(stars, 3)))
    || resolveResultTitle(mode, stars, failStyle, pickIdx);
}

/** Pure helper: first mirror reaction line for the client reaction card (3-5 stars). */
export function getClientFirstReaction(mode, stars, { isFestive = false, isVip = false, speaker = null } = {}) {
  const safeMode = MODES.includes(mode) ? mode : 'inject';
  return formatDialogue(
    pickFirstReactionTemplate(safeMode, safeNum(stars, 3), isFestive, isVip),
    createDialogueContext(speaker || {}, { mode: safeMode })
  );
}

function pickFirstReactionTemplate(safeMode, s, isFestive, isVip) {
  if (s >= 4) {
    if (isFestive) {
      return 'ทันงานคริสต์มาสคืนนี้พอดีเลย{ka}หมอ! ถ่ายรูปใต้ไฟคริสต์มาสต้องปังสุดในย่านแน่!';
    }
    if (isVip) {
      return 'งานเนียนมาก{ka}หมอ สมราคาจริง ๆ เดี๋ยวลงสตอรี่แท็กคลินิกพร้อมให้ทิปพิเศษเลย!';
    }
    if (safeMode === 'surgery') {
      return 'โอ้โห สันจมูกกับกรอบหน้าคมกริบมาก{ka}หมอ! หันมุมไหนก็สู้แสงริงไลต์ได้สบาย!';
    }
    if (safeMode === 'incision') {
      return 'ชั้นตาหวานละมุนสุด ๆ เลย{ka}หมอ แทบไม่เห็นรอยปะเลย มือเบาเกินคาดมาก!';
    }
    if (safeMode === 'laser') {
      return 'หน้าใสกริ๊บเลย{ka}หมอ จุดด่างหายเกลี้ยง ส่องกระจกแล้วต้องหยีตาตัวเอง!';
    }
    if (safeMode === 'mask') {
      return 'หน้านุ่มเด้งมาก{ka}หมอ จิ้มแล้วเด้งกลับ คิ้วก็ยังอยู่ครบสองข้าง!';
    }
    if (safeMode === 'whiten') {
      return 'ยิ้มแล้วขาวเท่ากันทุกซี่เลย{ka}หมอ เสียดายวันนี้ต้องใส่แมสก์กลับบ้าน!';
    }
    if (safeMode === 'lift') {
      return 'หน้ายกขึ้นเท่ากันสองข้างเลย{ka}หมอ อารมณ์ดีขึ้นตามมุมปากไปด้วย!';
    }
    if (safeMode === 'hair') {
      return 'ไรผมดกเนียนมาก{ka}หมอ ลมพัดแรงแค่ไหนก็ไม่เปิดหน้าผากแล้ว!';
    }
    if (safeMode === 'brow') {
      return 'คิ้วคมสวยเท่ากันสองข้างเลย{ka}หมอ พรุ่งนี้ตื่นสายได้อีกครึ่งชั่วโมงแล้ว!';
    }
    if (safeMode === 'lip') {
      return 'ปากกระจับสวยฉ่ำมาก{ka}หมอ ทาลิปนิดเดียวพร้อมขึ้นเวทีเลย!';
    }
    return 'หน้าตึงใสออร่าพุ่งทันทีเลย{ka}หมอ เพื่อนต้องทักแน่ว่าแอบไปนอนเต็มอิ่มมาจากไหน!';
  }
  if (safeMode === 'surgery') {
    return 'ทรงก็พอโอเคอยู่{naKa}หมอ ขอรอดูตอนยุบอีกนิด หวังว่าถ่ายรูปออกมาจะตรงปกนะ';
  }
  if (safeMode === 'incision') {
    return 'ชั้นตาดูพอไหวอยู่{ka}หมอ แต่มันแอบตึง ๆ นิดหน่อย ขอรอดูอีก 2-3 วัน{naKa}';
  }
  if (safeMode === 'laser') {
    return 'ก็ใสขึ้นอยู่{naKa}หมอ แต่ยังเห็นจุดจาง ๆ ตรงแก้ม เดี๋ยวให้รองพื้นช่วยอีกแรง';
  }
  if (safeMode === 'mask') {
    return 'ก็นุ่มขึ้นอยู่{naKa}หมอ แต่ยังมีเศษมาสก์ติดข้างแก้มนิดหน่อย เดี๋ยวกลับไปล้างเอง';
  }
  if (safeMode === 'whiten') {
    return 'ก็ขาวขึ้นอยู่{naKa}หมอ แต่มีบางซี่ยังสีเดิม เดี๋ยวยิ้มเฉพาะฝั่งที่ขาวไปก่อน';
  }
  if (safeMode === 'lift') {
    return 'ก็ยกขึ้นอยู่{naKa}หมอ แต่แก้มข้างหนึ่งดูตื่นเช้ากว่าอีกข้าง เดี๋ยวถ่ายรูปเอียง ๆ เอา';
  }
  if (safeMode === 'hair') {
    return 'ก็ดกขึ้นอยู่{naKa}หมอ แต่มีบางกอฟูนำเพื่อนไปนิด เดี๋ยวเอาหวีช่วยกดไว้ก่อน';
  }
  if (safeMode === 'brow') {
    return 'ก็เข้มขึ้นอยู่{naKa}หมอ แต่หางคิ้วสองข้างยังสูงต่ำไม่เท่ากันนิดนึง เดี๋ยวเอาคอนซีลเลอร์เก็บเอา';
  }
  if (safeMode === 'lip') {
    return 'ก็อิ่มขึ้นอยู่{naKa}หมอ แต่ยังแอบตึง ๆ นิดนึง เดี๋ยวรอดูตอนยุบอีกวันสองวัน';
  }
  return 'ก็ดูใสขึ้นนิดนึง{naKa}หมอ ยังไม่ว้าวมากแต่พอออกไปเจอเพื่อนได้อยู่{ka}';
}

export function completeProcedure(state, data, minigameResult = { score: 75 }) {
  const activeCase = state.activeCase;
  if (!activeCase) return { ok: false, error: 'NO_ACTIVE_CASE' };
  const client = getClientById(data, activeCase.clientId);
  const safeMode = MODES.includes(activeCase.mode) ? activeCase.mode : 'inject';
  const defaultUnitCost = getSupplyUnitCost(data, safeMode, 'clinic_std', false);
  const loadout = activeCase.loadout || {
    gradeId: 'clinic_std',
    gradeNum: 4,
    gradeName: 'ของแท้คลินิกมาตรฐาน',
    trickIds: [],
    unitCost: defaultUnitCost,
    flatFees: 0,
    effectiveCost: defaultUnitCost,
    pageRisk: 0,
    inspectRisk: 0,
    delayedChance: 0,
    boxCaught: false,
    boxCheckMessage: '',
  };

  let finalScore = clamp(Math.round(safeNum(minigameResult.score, 70)), 0, 100);
  const photoLv = getRoomLevel(state, 'photo_studio');
  if (photoLv > 0 && finalScore >= 72) {
    finalScore = clamp(finalScore + photoLv * 3, 0, 100);
  }

  let stars = scoreToStars(finalScore);
  if (loadout.boxCaught && stars > 2) {
    stars = 2;
  }

  const isFixJob = Boolean(activeCase.fixingPendingId);
  const fixBonus = isFixJob && stars >= 4 ? 800 : 0;
  const vipTip = client?.tier === 'vip' && stars >= 4 ? 1200 : (stars === 5 ? 450 : 0);
  const matchTip = !isFixJob && stars >= 4 ? getMatchTip(activeCase.agreedPrice, loadout.gradeNum, activeCase.expectedGrade) : 0;
  const decorBuffs = getDecorBuffs(state);
  const decorTip = !isFixJob && stars >= 4 && decorBuffs.tipBonus > 0
    ? Math.round(activeCase.agreedPrice * decorBuffs.tipBonus)
    : 0;
  const decorRevBonus = !isFixJob && stars >= 4 && decorBuffs.revenueBonus > 0
    ? Math.round(activeCase.agreedPrice * decorBuffs.revenueBonus)
    : 0;
  const boothTip = !isFixJob && stars >= 4 ? Math.round((activeCase.agreedPrice * getBoothPerk(state, 'unit_2_vip').tipPct) / 100) : 0;
  const raidBonusPct = !isFixJob && state.raids?.nextCaseBonusPct > 0
    ? Math.min(30, Math.round(safeNum(state.raids.nextCaseBonusPct, 0)))
    : 0;
  const raidRevBonus = raidBonusPct > 0 ? Math.round((activeCase.agreedPrice * raidBonusPct) / 100) : 0;
  if (raidRevBonus > 0 && state.raids) state.raids.nextCaseBonusPct = 0;
  const revenue = activeCase.agreedPrice + vipTip + fixBonus + matchTip + boothTip + decorTip + decorRevBonus + raidRevBonus;
  const effectiveCost = Math.max(80, Math.round(safeNum(loadout.effectiveCost, defaultUnitCost)));
  const flatFees = Math.max(0, Math.round(safeNum(loadout.flatFees, 0)));
  const profit = revenue - effectiveCost;

  state.cash = Math.round(state.cash + revenue);
  state.stats.casesDone += 1;
  state.stats.totalRevenue += revenue;
  state.stats.totalProfit += profit;
  if (stars >= 5) {
    state.story ||= createStory();
    state.story.five += 1;
    state.stats.fiveStarStreak = Math.max(0, Math.floor(safeNum(state.stats.fiveStarStreak, 0))) + 1;
  } else {
    state.stats.fiveStarStreak = 0;
  }
  if (stars >= 4) state.stats.perfectCases += 1;
  if (stars <= 2) state.stats.funnyFails += 1;
  if (isFixJob && stars >= 4) state.stats.staffFixedCases += 1;

  // Remove fixed pending item if any
  if (isFixJob) {
    state.pendingReviews = (state.pendingReviews || []).filter((p) => p.id !== activeCase.fixingPendingId);
  }

  // Reputation & Risks (including viral client bonus/drama)
  const repBefore = state.reputation;
  const pageBefore = state.pageRisk;
  const inspectBefore = state.inspectRisk;
  const viralTag = client?.viralTag || null;
  let viralOutcome = null;
  const repDeltaRaw = stars >= 5 ? 0.16 : stars === 4 ? 0.08 : stars === 3 ? 0 : stars === 2 ? -0.18 : -0.32;
  const recoveryCut = getRecoveryCut(state);
  const step = softenBadCase(state, stars, repDeltaRaw, stars <= 2 ? 8 : stars === 5 ? -3 : 0);
  let viralRep = 0;
  let viralPage = 0;
  if (viralTag) {
    if (stars >= 4) {
      viralOutcome = 'boom';
      viralRep = 0.1;
      viralPage = -3;
    } else if (stars <= 2) {
      viralOutcome = 'drama';
      viralRep = -0.1;
      viralPage = 6;
    }
  }
  const repStepBoost = step.rep > 0 && decorBuffs.repBonus > 0 ? Number((step.rep * (1 + decorBuffs.repBonus)).toFixed(3)) : step.rep;
  state.reputation = Number(clamp(state.reputation + repStepBoost + viralRep, 1.0, 5.0).toFixed(2));
  state.pageRisk = clamp(state.pageRisk + Math.max(-6, loadout.pageRisk) + step.page + viralPage, 0, 100);
  state.inspectRisk = clamp(state.inspectRisk + Math.max(-5, loadout.inspectRisk), 0, 100);

  const repDelta = Number((state.reputation - repBefore).toFixed(2));
  const pageRiskDelta = Math.round(state.pageRisk - pageBefore);
  const inspectRiskDelta = Math.round(state.inspectRisk - inspectBefore);

  const belowExpectation = stars <= 2 || stars < Math.floor(activeCase.expectedStars);
  const faceMood = stars >= 4 ? 'glow' : stars === 3 ? 'ok' : 'wild_fail';
  const failStyle = stars <= 2 ? resolveModeFailStyle(safeMode, state) : null;
  const titlePickIdx = nextInt(state, 0, 2);
  const legendTitle = resolveClientResultTitle(data, activeCase.clientId, safeMode, stars, failStyle, titlePickIdx);
  const resolvedCourseLabel = resolveCourseDisplayLabel(data, {
    courseId: activeCase.courseId,
    courseName: activeCase.courseShortName || activeCase.courseName,
    mode: safeMode,
  });

  const displayName = activeCase.displayName || client?.name || 'ลูกค้าคลินิก';
  const roleLabel = activeCase.roleLabel || client?.role || '';

  const expectedGrade = safeNum(activeCase.expectedGrade, 4);
  const trickIds = Array.isArray(loadout.trickIds) ? loadout.trickIds : [];
  const isSwappedDown = Boolean(
    loadout.openedMystery
    || safeNum(loadout.gradeNum, 4) < expectedGrade
    || safeNum(loadout.gradeNum, 4) <= 2
    || trickIds.length > 0
  );

  // Record in album (capped to keep save JSON compact — never store SVG or look object)
  pushAlbumRecord(state, {
    id: nextId(state, 'alb'),
    day: state.day,
    clientId: activeCase.clientId,
    archetypeId: activeCase.archetypeId || null,
    lookSeed: activeCase.lookSeed ?? null,
    displayName,
    roleLabel,
    clientName: displayName,
    mode: safeMode,
    stars,
    faceMood,
    failStyle,
    legendTitle,
    courseId: activeCase.courseId || null,
    gradeId: loadout.gradeId || 'clinic_std',
    trickIds: [...trickIds],
    score: finalScore,
    swapped: isSwappedDown,
    ...genderField(activeCase),
  });

  // Immediate review card
  const profile = client?.festive && stars >= 4
    ? 'christmas'
    : (stars >= 4 ? 'praise' : (stars <= 2 ? 'complaint' : 'praise'));
  const tplList = data?.reviews?.templates?.[profile] || ['ขอบคุณ{doc} ไว้จะแวะมาใหม่{naKa}'];
  // The shared line is always drawn, so an own review never shifts the dice of the next steps
  const sharedReview = tplList[nextInt(state, 0, tplList.length - 1)];
  const reviewText = formatClientLine(
    data,
    { ...activeCase, mode: safeMode, courseName: resolvedCourseLabel },
    getOwnCaseText(data, activeCase.clientId, safeMode, 'caseReviews', outcomeKey(stars)) || sharedReview
  );

  state.reviews.unshift({
    id: nextId(state, 'rev'),
    day: state.day,
    profile,
    clientName: displayName,
    stars,
    text: reviewText,
    resolved: false,
    pinned: false,
    ...speakerRef(activeCase, safeMode),
  });
  if (state.reviews.length > 30) state.reviews.length = 30;

  // Schedule delayed backlash (3-7 days later) when low-grade or grey tricks used
  let delayedScheduled = false;
  if (loadout.delayedChance > 0 && nextRng(state) < loadout.delayedChance * (1 - recoveryCut)) {
    const dueDay = state.day + nextInt(state, 3, 7);
    state.delayedReviews.push({
      id: nextId(state, 'dly'),
      dueDay,
      clientId: activeCase.clientId,
      archetypeId: activeCase.archetypeId || null,
      lookSeed: activeCase.lookSeed ?? null,
      displayName,
      roleLabel,
      clientName: displayName,
      gradeName: loadout.gradeName,
      courseName: resolvedCourseLabel,
      severity: loadout.gradeNum <= 2 ? 'high' : 'medium',
      claim: Math.round((activeCase.agreedPrice * LATE_CLAIM_RATIO) / 10) * 10,
      mode: safeMode,
      ...genderField(activeCase),
    });
    delayedScheduled = true;
  }

  // Christmas 3-case event check (one-time reward)
  let christmasJustUnlocked = false;
  if (client?.festive && stars >= 3) {
    if (!state.christmasCompletedIds.includes(client.id)) {
      state.christmasCompletedIds.push(client.id);
    }
    if (!state.christmasRewardClaimed && state.christmasCompletedIds.length >= CHRISTMAS_TARGET_COUNT) {
      state.christmasRewardClaimed = true;
      state.lightsUnlocked = true;
      state.cash = Math.round(state.cash + CHRISTMAS_BONUS_CASH);
      state.reputation = Number(clamp(state.reputation + CHRISTMAS_BONUS_REP, 1.0, 5.0).toFixed(2));
      christmasJustUnlocked = true;
      state.reviews.unshift({
        id: nextId(state, 'rev'),
        day: state.day,
        profile: 'christmas',
        clientName: 'เทศกาลคริสต์มาส 25 ธ.ค.',
        stars: 5,
        text: formatDialogue(data?.reviews?.templates?.christmas?.[1] || 'ปลดล็อกไฟคริสต์มาสเต็มตึกแล้ว!'),
        resolved: false,
        pinned: false,
      });
    }
  }

  const costSourceNote = getCostSourceNote(trickIds);

  const result = {
    caseId: activeCase.caseId,
    clientId: activeCase.clientId,
    archetypeId: activeCase.archetypeId || null,
    lookSeed: activeCase.lookSeed ?? null,
    displayName,
    roleLabel,
    clientName: displayName,
    clientTier: client?.tier || 'normal',
    isFestive: Boolean(client?.festive),
    clientSecrets: client?.secrets || [],
    mode: safeMode,
    courseId: activeCase.courseId || null,
    courseName: resolvedCourseLabel,
    gradeId: loadout.gradeId || 'clinic_std',
    gradeName: loadout.gradeName,
    gradeNum: loadout.gradeNum,
    expectedGrade,
    isSwappedDown,
    openedMystery: Boolean(loadout.openedMystery),
    trickIds,
    agreedPrice: activeCase.agreedPrice,
    effectiveCost,
    flatFees,
    costSourceNote,
    vipTip,
    fixBonus,
    matchTip,
    boothTip,
    revenue,
    cashDelta: revenue,
    profit,
    score: finalScore,
    stars,
    repDelta,
    pageRiskDelta,
    inspectRiskDelta,
    faceMood,
    failStyle,
    legendTitle,
    firstReaction: getClientFirstReaction(safeMode, stars, {
      isFestive: Boolean(client?.festive),
      isVip: client?.tier === 'vip',
      speaker: resolveRecordSpeaker(data, activeCase),
    }),
    needsExcuse: belowExpectation,
    excuseUsed: false,
    excuseOutcome: null,
    boxCaught: loadout.boxCaught,
    boxCheckMessage: loadout.boxCheckMessage,
    delayedScheduled,
    ...(stars <= 2 && recoveryCut ? { recoveryPct: Math.round(recoveryCut * 100) } : {}),
    christmasJustUnlocked,
    viralTag,
    viralOutcome,
    usedFreeRescue: Boolean(activeCase.usedFreeRescue),
    isFixJob,
    ...genderField(activeCase),
    ...(activeCase.askId ? { askId: activeCase.askId } : {}),
  };

  const dailyUpdate = recordDailyChallengeCase(state, data, result);
  result.dailyChallengeUpdate = dailyUpdate;
  result.newlyUnlocked = evaluateAchievements(state, data, { result });
  state.lastResult = result;
  state.activeCase = null;
  return { ok: true, result };
}

export function applyExcuse(state, data, excuseId) {
  const res = state.lastResult;
  if (!res || !res.needsExcuse || res.excuseUsed) {
    return { ok: false, error: 'NO_EXCUSE_AVAILABLE' };
  }
  const excuse = (data?.reviews?.excuses || []).find((e) => e.id === excuseId);
  if (!excuse) return { ok: false, error: 'EXCUSE_NOT_FOUND' };

  res.excuseUsed = true;
  const excuseLabel = formatDialogue(excuse.shortLabel || excuse.label, { mode: res.mode });
  const secrets = res.clientSecrets || [];
  const countered = (excuse.counteredBy || []).some((s) => secrets.includes(s));

  const pageBefore = state.pageRisk;
  const repBefore = state.reputation;
  let refundAmount = 0;

  if (excuse.refundRatio) {
    const refund = Math.round(res.agreedPrice * safeNum(excuse.refundRatio, 0.35));
    const prevCash = state.cash;
    state.cash = Math.max(0, Math.round(state.cash - refund));
    refundAmount = Math.max(0, prevCash - state.cash);
    res.profit -= refund;
  }

  if (countered) {
    state.pageRisk = clamp(state.pageRisk + safeNum(excuse.pageRiskFail, 16), 0, 100);
    state.reputation = Number(clamp(state.reputation + safeNum(excuse.reputationFail, -0.3), 1.0, 5.0).toFixed(2));
    res.excuseOutcome = {
      excuseId: excuse.id,
      excuseLabel,
      success: false,
      countered: true,
      reply: formatClientLine(data, res, excuse.replyCountered),
      pageRiskDelta: Math.round(state.pageRisk - pageBefore),
      reputationDelta: Number((state.reputation - repBefore).toFixed(2)),
      refundAmount,
    };
    return { ok: true, outcome: res.excuseOutcome };
  }

  const succeeded = nextRng(state) < safeNum(excuse.successRate, 0.6);
  if (succeeded) {
    state.pageRisk = clamp(state.pageRisk + safeNum(excuse.pageRiskSuccess, 0), 0, 100);
    state.stats ||= {};
    state.stats.excuseWins = Math.max(0, Math.floor(safeNum(state.stats.excuseWins, 0))) + 1;
    res.excuseOutcome = {
      excuseId: excuse.id,
      excuseLabel,
      success: true,
      countered: false,
      reply: formatClientLine(data, res, excuse.replySuccess),
      pageRiskDelta: Math.round(state.pageRisk - pageBefore),
      reputationDelta: Number((state.reputation - repBefore).toFixed(2)),
      refundAmount,
    };
  } else {
    state.pageRisk = clamp(state.pageRisk + safeNum(excuse.pageRiskFail, 12), 0, 100);
    state.reputation = Number(clamp(state.reputation + safeNum(excuse.reputationFail, -0.2), 1.0, 5.0).toFixed(2));
    res.excuseOutcome = {
      excuseId: excuse.id,
      excuseLabel,
      success: false,
      countered: false,
      reply: formatClientLine(data, res, excuse.replyFailed ?? excuse.replyCountered),
      pageRiskDelta: Math.round(state.pageRisk - pageBefore),
      reputationDelta: Number((state.reputation - repBefore).toFixed(2)),
      refundAmount,
    };
  }
  const excuseUnlocks = evaluateAchievements(state, data, { kindDoc: Boolean(excuse.refundRatio) });
  if (excuseUnlocks.length) {
    res.excuseOutcome.newlyUnlocked = excuseUnlocks;
  }
  return { ok: true, outcome: res.excuseOutcome };
}

/* ===========================
 * STAFF & OPTION B REVIEW QUEUE
 * =========================== */

/* ---------- Staff tab: pure read-only helpers ---------- */

/** Head count, weekly payroll and tray size. Pending count is the same number the dock badge shows. */
export function getStaffOverview(state) {
  const team = Array.isArray(state?.staff) ? state.staff : [];
  const pending = Array.isArray(state?.pendingReviews) ? state.pendingReviews : [];
  return {
    count: team.length,
    weeklyWages: team.reduce((sum, s) => sum + Math.max(0, safeNum(s?.weeklyWage, 0)), 0),
    pendingCount: pending.length,
    goodPendingCount: pending.filter((p) => safeNum(p?.stars, 0) >= 4).length,
  };
}

/** The team cap counts every role together. */
export function isStaffFull(state) {
  return (state?.staff || []).length >= MAX_STAFF;
}

/** Mirrors the checks of hireStaff (full team, then room, then cash) without touching state. */
export function getHireOffer(state, data, roleId) {
  const role = (data?.staff?.roles || []).find((r) => r.id === roleId);
  if (!role) return null;
  const hasRoom = getAllSlots(state).some((x) => role.assignedRoomTypes.includes(x.slot.roomType));
  const hireCost = Math.max(0, Math.round(safeNum(role.hireCost, 2000)));
  const shortBy = Math.max(0, hireCost - safeNum(state?.cash, 0));
  const wages = (data?.staff?.traits || []).map((t) => Math.round(safeNum(role.weeklyWage, 1000) * safeNum(t.wageMult, 1)));
  const facts = {
    junior_doc: 'รับเคสเอง 1 เคสต่อวัน · ผลงานขึ้นกับนิสัย',
    clinic_sales: '1 คนเปิด 1 ข้อ · 2 คนขึ้นไปเปิด 2 ข้อ',
    nurse_assist: 'คนเดียวช่วยได้ทุกโหมด · จ้างเพิ่มผลไม่ซ้อน',
    pr_admin: 'เพจแฉ -4% ทุกครั้งที่ขึ้นวันใหม่',
  };
  return {
    roleId,
    status: isStaffFull(state) ? 'full' : !hasRoom ? 'locked' : (shortBy > 0 ? 'no_cash' : 'ready'),
    requiredRooms: role.assignedRoomTypes.map((t) => String(data?.buildings?.roomTypes?.[t]?.shortName || '').replace(/^ห้อง/u, '')).filter(Boolean),
    hireCost,
    shortBy,
    wageMin: Math.min(...wages),
    wageMax: Math.max(...wages),
    hiredCount: (state?.staff || []).filter((s) => s.roleId === roleId).length,
    fact: facts[roleId] || '',
  };
}

/** Only junior doctors produce scored work, so only they get a score/swap line. */
export function getStaffTraitPerk(data, member) {
  if (member?.roleId !== 'junior_doc') return '';
  const trait = (data?.staff?.traits || []).find((t) => t.id === member.traitId);
  if (!trait) return '';
  const bonus = safeNum(trait.scoreBonus, 0);
  const parts = [bonus === 0 ? 'คะแนนงานมาตรฐาน' : `คะแนนงาน ${bonus > 0 ? '+' : ''}${bonus}`];
  if (safeNum(trait.swapChance, 0) > 0) parts.push(`แอบใช้ของหิ้ว ${Math.round(trait.swapChance * 100)}%`);
  return parts.join(' · ');
}

/** Re-voices the excuse from staff.json so older saves also match the staff member's gender. */
export function getStaffExcuseLine(data, item) {
  const trait = (data?.staff?.traits || []).find((t) => t.name === item?.staffTrait);
  return formatStaffLine(data, item?.staffName, trait?.excuse || item?.staffExcuse || 'ทำเต็มที่แล้ว{ka}หมอ', item?.mode);
}

/** What each tray decision will really change, using the same formulas and clamps as the actions below. */
export function getPendingReviewPreview(state, item) {
  const price = safeNum(item?.agreedPrice, 0);
  const cost = safeNum(item?.effectiveCost, 0);
  const rep = safeNum(state?.reputation, 1);
  const risk = safeNum(state?.pageRisk, 0);
  const repStep = item?.stars >= 4 ? 0.06 : item?.stars === 3 ? 0 : -0.15;
  const riskStep = item?.swappedByStaff ? 7 : (item?.stars <= 2 ? 5 : 0);
  const step = softenBadCase(state, item?.stars, repStep, riskStep);
  const riskDelta = (step) => clamp(risk + step, 0, 100) - risk;
  const refund = Math.round(price * 0.35);
  return {
    approve: {
      cash: Math.max(0, price - cost),
      repDelta: Number((Number(clamp(rep + step.rep, 1.0, 5.0).toFixed(2)) - rep).toFixed(2)),
      pageRiskDelta: riskDelta(step.page),
      delayedBacklash: Boolean(item?.swappedByStaff),
    },
    fix: { cash: price, bonus: 800 },
    excuse: { refund, cash: Math.max(0, price - cost - refund), pageRiskDelta: riskDelta(-2) },
  };
}

export function hireStaff(state, data, roleId, slotId = null, forcedTraitId = null) {
  const role = (data?.staff?.roles || []).find((r) => r.id === roleId);
  if (!role) return { ok: false, error: 'ROLE_NOT_FOUND' };
  if (isStaffFull(state)) {
    return { ok: false, error: 'STAFF_FULL', message: `ทีมเต็มแล้ว ${MAX_STAFF}/${MAX_STAFF} คน ต้องให้ใครออกก่อนถึงจะจ้างเพิ่มได้` };
  }

  const allSlots = getAllSlots(state);
  let targetSlot = slotId
    ? allSlots.find((x) => x.slot.slotId === slotId && role.assignedRoomTypes.includes(x.slot.roomType))
    : allSlots.find((x) => role.assignedRoomTypes.includes(x.slot.roomType) && !(state.staff || []).some((s) => s.slotId === x.slot.slotId));

  if (!targetSlot) {
    targetSlot = allSlots.find((x) => role.assignedRoomTypes.includes(x.slot.roomType));
  }
  if (!targetSlot) return { ok: false, error: 'NO_ELIGIBLE_ROOM' };

  const hireCost = Math.max(0, Math.round(safeNum(role.hireCost, 2000)));
  if (state.cash < hireCost) return { ok: false, error: 'INSUFFICIENT_CASH', needed: hireCost };

  const traits = data?.staff?.traits || [];
  const trait = forcedTraitId
    ? traits.find((t) => t.id === forcedTraitId) || traits[0]
    : traits[nextInt(state, 0, Math.max(0, traits.length - 1))];
  const names = data?.staff?.namePool || ['หมอเต้', 'น้องมายด์'];
  const name = names[nextInt(state, 0, names.length - 1)];

  state.cash = Math.round(state.cash - hireCost);
  const member = {
    id: nextId(state, 'stf'),
    name,
    roleId: role.id,
    roleName: role.name,
    slotId: targetSlot.slot.slotId,
    roomType: targetSlot.slot.roomType,
    traitId: trait.id,
    traitName: trait.name,
    weeklyWage: Math.round(safeNum(role.weeklyWage, 1000) * safeNum(trait.wageMult, 1)),
  };
  state.staff.push(member);
  return { ok: true, member, cost: hireCost };
}

export function fireStaff(state, staffId) {
  const before = state.staff.length;
  state.staff = state.staff.filter((s) => s.id !== staffId);
  return { ok: state.staff.length < before };
}

export function generateStaffPendingWork(state, data) {
  const created = [];
  const juniorDocs = (state.staff || []).filter((s) => s.roleId === 'junior_doc');
  if (!juniorDocs.length) return created;

  const normalClients = (data?.clients?.clients || []).filter((c) => c.tier === 'normal');
  const courses = data?.treatments?.courses || [];
  const traits = data?.staff?.traits || [];

  for (const doc of juniorDocs) {
    if (state.pendingReviews.length >= 8) break;
    const mode = MODES.find((m) => doc.roomType === `${m}_room`) || 'inject';
    const course = courses.find((c) => c.mode === mode && c.tier === 'standard') || courses[0];
    const guests = withoutRecentGuests(normalClients, state.recentSpawnKeys);
    const client = guests[nextInt(state, 0, Math.max(0, guests.length - 1))];
    const trait = traits.find((t) => t.id === doc.traitId) || traits[0];

    // Check cheap_swapper trait!
    let usedGradeId = 'clinic_std';
    let swappedByStaff = false;
    if (safeNum(trait?.swapChance, 0) > 0 && nextRng(state) < trait.swapChance) {
      usedGradeId = 'grey_import';
      swappedByStaff = true;
    }

    const gradeSpec = getGradeSpec(data, usedGradeId);
    const baseScore = 62 + nextInt(state, -14, 24) + safeNum(trait?.scoreBonus, 0) + (swappedByStaff ? -10 : 0);
    const score = clamp(baseScore, 18, 98);
    const stars = scoreToStars(score);
    const cost = getSupplyUnitCost(data, mode, usedGradeId, false);

    const staffSpawnSeed = deriveSeed(nextInt(state, 1, 0x7fffffff), `pending:${client?.id || 'cli_office_bride'}`);
    const appearance = pickClientAppearance(client, data?.archetypes, staffSpawnSeed, state.recentSpawnKeys);
    state.recentSpawnKeys = pushRecentSpawnKeys(
      state.recentSpawnKeys,
      appearance.isFixedHero ? getFixedGuestKey(client?.id) : [appearance.spawnKey, appearance.nameKey],
      MAX_RECENT_SPAWN_KEYS
    );

    const item = {
      id: nextId(state, 'pnd'),
      day: state.day,
      staffId: doc.id,
      staffName: doc.name,
      staffTrait: doc.traitName,
      staffExcuse: formatStaffLine(data, doc.name, trait?.excuse || 'ทำเต็มที่แล้ว{ka}หมอ', mode),
      clientId: client?.id || 'cli_office_bride',
      archetypeId: appearance.archetypeId,
      lookSeed: appearance.lookSeed,
      displayName: appearance.displayName,
      roleLabel: appearance.roleLabel,
      clientName: appearance.displayName,
      mode,
      courseId: course.id,
      courseName: course.shortName,
      agreedPrice: course.price,
      usedGradeId,
      usedGradeName: getSupplyNames(gradeSpec, mode).name,
      swappedByStaff,
      effectiveCost: cost,
      score,
      stars,
      faceMood: stars >= 4 ? 'glow' : stars === 3 ? 'ok' : 'wild_fail',
      failStyle: stars <= 2 ? ['stiff_smile', 'one_cheek', 'crooked_nose', 'uneven_brow'][nextInt(state, 0, 3)] : null,
    };
    if (mode === 'laser' && item.failStyle) item.failStyle = 'shrimp_goggles';
    if (mode === 'mask' && item.failStyle) item.failStyle = 'brow_off';
    if (mode === 'whiten' && item.failStyle) item.failStyle = 'flash_teeth';
    if (mode === 'lift' && item.failStyle) item.failStyle = 'over_tight';
    if (mode === 'hair' && item.failStyle) item.failStyle = 'hair_patchy';
    if (mode === 'brow' && item.failStyle) item.failStyle = 'brow_leech';
    if (mode === 'lip' && item.failStyle) item.failStyle = 'lip_duck';

    state.pendingReviews.push(item);
    created.push(item);
  }
  return created;
}

/**
 * Who is in each room, read from the save as it is (no new fields).
 * A case lies in the room of the doctor who did it. If that doctor has left, the first room of that type keeps it.
 * Oldest case first, the same one a tap on the room opens.
 */
export function getRoomOccupancy(state) {
  const slots = getAllSlots(state).map((x) => x.slot).filter((s) => s.roomType);
  const staff = state.staff || [];
  const out = {};
  for (const slot of slots) {
    out[slot.slotId] = { staff: staff.find((s) => s.slotId === slot.slotId && s.roleId === 'junior_doc') || null, item: null };
  }
  for (const item of state.pendingReviews || []) {
    const doctor = staff.find((s) => s.id === item.staffId);
    const slot = slots.find((s) => s.slotId === doctor?.slotId && s.roomType === `${item.mode}_room`)
      || slots.find((s) => s.roomType === `${item.mode}_room`);
    const room = slot && out[slot.slotId];
    if (!room || room.item) continue;
    room.item = item;
    if (!room.staff) room.staff = { id: item.staffId, name: item.staffName, roleId: 'junior_doc' };
  }
  return out;
}

/** The client the player will meet next, without touching the save or its dice */
export function peekNextClient(state, data) {
  const unfinished = getResumableCase(state);
  if (unfinished && !unfinished.fixingPendingId) return unfinished;
  if (state.activeConsult) return state.activeConsult;
  return startConsult({ ...JSON.parse(JSON.stringify(state)), activeCase: null }, data).consult || null;
}

/** Staff may save a fail look from another mode, so the album keeps only one that fits this mode. */
function recordStaffCaseInAlbum(state, data, item) {
  const mode = MODES.includes(item.mode) ? item.mode : 'inject';
  const stars = clamp(Math.round(safeNum(item.stars, 3)), 1, 5);
  let failStyle = null;
  if (stars <= 2) {
    failStyle = mode === 'inject' && item.failStyle === 'stiff_smile' ? 'stiff_smile' : resolveModeFailStyle(mode);
  }
  const displayName = item.displayName || item.clientName || 'ลูกค้าคลินิก';
  pushAlbumRecord(state, {
    id: `alb_p${recordSeq(item.id) || 0}`,
    day: state.day,
    clientId: item.clientId || null,
    archetypeId: item.archetypeId || null,
    lookSeed: item.lookSeed ?? null,
    displayName,
    roleLabel: item.roleLabel || '',
    clientName: displayName,
    mode,
    stars,
    faceMood: stars >= 4 ? 'glow' : stars === 3 ? 'ok' : 'wild_fail',
    failStyle,
    legendTitle: resolveClientResultTitle(data, item.clientId, mode, stars, failStyle),
    courseId: item.courseId || null,
    gradeId: GRADE_IDS.includes(item.usedGradeId) ? item.usedGradeId : null,
    trickIds: [],
    score: Number.isFinite(Number(item.score ?? NaN)) ? Math.round(Number(item.score)) : null,
    swapped: Boolean(item.swappedByStaff),
    ...genderField(item),
  });
}

export function approvePendingReview(state, data, pendingId) {
  const idx = (state.pendingReviews || []).findIndex((p) => p.id === pendingId);
  if (idx < 0) return { ok: false, error: 'PENDING_NOT_FOUND' };
  const item = state.pendingReviews.splice(idx, 1)[0];

  const profit = item.agreedPrice - item.effectiveCost;
  state.cash = Math.round(state.cash + Math.max(0, profit));
  state.stats.casesDone += 1;
  state.stats.totalRevenue += item.agreedPrice;
  state.stats.totalProfit += profit;

  const repDelta = item.stars >= 4 ? 0.06 : item.stars === 3 ? 0 : -0.15;
  const step = softenBadCase(state, item.stars, repDelta, item.swappedByStaff ? 7 : 5);
  state.reputation = Number(clamp(state.reputation + step.rep, 1.0, 5.0).toFixed(2));
  if (item.stars <= 2 || item.swappedByStaff) {
    state.pageRisk = clamp(state.pageRisk + step.page, 0, 100);
  }
  if (item.swappedByStaff) {
    state.delayedReviews.push({
      id: nextId(state, 'dly'),
      dueDay: state.day + nextInt(state, 3, 6),
      clientId: item.clientId || null,
      archetypeId: item.archetypeId || null,
      lookSeed: item.lookSeed ?? null,
      displayName: item.displayName || item.clientName,
      roleLabel: item.roleLabel || '',
      clientName: item.displayName || item.clientName,
      gradeName: item.usedGradeName,
      courseName: item.courseName,
      severity: 'medium',
      mode: MODES.includes(item.mode) ? item.mode : null,
      ...genderField(item),
    });
  }
  recordStaffCaseInAlbum(state, data, item);
  return { ok: true, item, profit };
}

export function approveAllGoodPending(state, data) {
  const goodIds = (state.pendingReviews || []).filter((p) => p.stars >= 4).map((p) => p.id);
  let totalProfit = 0;
  for (const id of goodIds) {
    const r = approvePendingReview(state, data, id);
    if (r.ok) totalProfit += r.profit;
  }
  return { ok: true, count: goodIds.length, totalProfit };
}

export function startFixPendingReview(state, data, pendingId) {
  const item = (state.pendingReviews || []).find((p) => p.id === pendingId);
  if (!item) return { ok: false, error: 'PENDING_NOT_FOUND' };
  const unfinished = getResumableCase(state);
  if (unfinished?.fixingPendingId === item.id) return { ok: true, activeCase: unfinished };
  if (unfinished) return { ok: false, error: 'CASE_IN_PROGRESS' };

  const gradeSpec = getGradeSpec(data, 'clinic_std');
  state.activeConsult = null;
  state.activeCase = {
    caseId: nextId(state, 'fix'),
    clientId: item.clientId,
    archetypeId: item.archetypeId || null,
    lookSeed: item.lookSeed ?? null,
    displayName: item.displayName || item.clientName,
    roleLabel: item.roleLabel || '',
    mode: item.mode,
    courseId: item.courseId,
    courseName: `งานแก้ด่วน · ${item.courseName}`,
    courseShortName: `แก้ด่วน (${item.courseName})`,
    pitchStyleId: 'direct',
    agreedPrice: item.agreedPrice,
    expectedGrade: 4,
    expectedStars: 4.0,
    revealedSecrets: [],
    fixingPendingId: item.id,
    loadout: {
      gradeId: 'clinic_std',
      gradeNum: 4,
      gradeName: getSupplyNames(gradeSpec, item.mode).name,
      openedMystery: false,
      trickIds: [],
      effectiveCost: Math.round(item.effectiveCost * 0.5),
      scoreBonus: 8,
      jitter: 0,
      extraTargets: 0,
      snagPenalty: 0,
      corridorScale: 1.15,
      pageRisk: -2,
      inspectRisk: 0,
      delayedChance: 0,
      boxCaught: false,
      boxCheckMessage: '',
    },
  };
  return { ok: true, activeCase: state.activeCase };
}

export function excusePendingReview(state, data, pendingId, excuseId = 'free_fix_refund') {
  const idx = (state.pendingReviews || []).findIndex((p) => p.id === pendingId);
  if (idx < 0) return { ok: false, error: 'PENDING_NOT_FOUND' };
  const item = state.pendingReviews.splice(idx, 1)[0];
  const refund = Math.round(item.agreedPrice * 0.35);
  const net = Math.max(0, item.agreedPrice - item.effectiveCost - refund);
  state.cash = Math.round(state.cash + net);
  state.pageRisk = clamp(state.pageRisk - 2, 0, 100);
  recordStaffCaseInAlbum(state, data, item);
  return { ok: true, item, excuseId, net };
}

/** What an unanswered post costs when the next day starts. Bad posts count for three days, a notice for one. */
export function getIgnoredReviewCost(state) {
  let angry = 0;
  let fineDue = 0;
  const notices = [];
  for (const r of state?.reviews || []) {
    if (!r || r.resolved) continue;
    const age = safeNum(state.day, 1) - safeNum(r.day, 0);
    const profile = getReviewActionProfile(r);
    if ((profile === 'complaint' || profile === 'delayed_backlash') && age >= 0 && age < IGNORED_POST_DAYS) angry += 1;
    if (profile === 'inspection' && age === 0) {
      notices.push(r);
      fineDue += IGNORED_NOTICE_FINE;
    }
  }
  return { pageRisk: Math.min(IGNORED_POST_CAP, angry * IGNORED_POST_RISK), fineDue, notices };
}

export function advanceDay(state, data) {
  const ignored = getIgnoredReviewCost(state);
  state.pageRisk = clamp(state.pageRisk + ignored.pageRisk, 0, 100);
  const finePaid = Math.min(Math.max(0, state.cash), ignored.fineDue);
  state.cash = Math.round(state.cash - finePaid);
  for (const notice of ignored.notices) {
    notice.resolved = true;
    state.inspectRisk = clamp(state.inspectRisk - 14, 0, 100);
  }

  state.day += 1;
  state.dayOfWeek += 1;
  state.clientsToday = 0;
  if (state.rival && typeof state.rival === 'object') {
    state.rival.bonusClientsToday = 0;
  }
  const triggeredRival = maybeTriggerRivalEvent(state, data);

  // PR Admin daily risk reduction
  const prAdmins = (state.staff || []).filter((s) => s.roleId === 'pr_admin').length;
  const prOfficeLv = getRoomLevel(state, 'pr_office');
  const prRelief = prAdmins * 4 + prOfficeLv * 2;
  if (prRelief > 0) {
    state.pageRisk = clamp(state.pageRisk - prRelief, 0, 100);
  }

  // Generate staff work for Option B queue
  const newPending = generateStaffPendingWork(state, data);

  // Trigger due delayed backlash reviews
  const due = [];
  const remaining = [];
  for (const d of state.delayedReviews || []) {
    if (d.dueDay <= state.day) due.push(d);
    else remaining.push(d);
  }
  state.delayedReviews = remaining;

  let claimPaid = 0;
  for (const d of due) {
    const claim = Math.min(Math.max(0, state.cash), Math.max(0, Math.round(safeNum(d.claim, 0))));
    state.cash = Math.round(state.cash - claim);
    claimPaid += claim;
    const tpls = data?.reviews?.templates?.delayed_backlash || ['ผลสลายไวมาก ขอแฉลงกลุ่ม!'];
    const sharedLine = tpls[nextInt(state, 0, tpls.length - 1)];
    const line = formatClientLine(data, d, getOwnCaseText(data, d.clientId, d.mode, 'caseReviews', 'delayed') || sharedLine);
    const claimNote = claim > 0 ? ` · เคลมเงินคืน ${claim.toLocaleString('th-TH')} บ.` : '';
    const txt = `${line} (${d.courseName}${claimNote})`;
    state.reviews.unshift({
      id: nextId(state, 'rev'),
      day: state.day,
      profile: 'delayed_backlash',
      clientName: d.clientName,
      stars: 1,
      text: txt,
      resolved: false,
      pinned: false,
      ...speakerRef(d, d.mode),
    });
    state.pageRisk = clamp(state.pageRisk + (d.severity === 'high' ? 12 : 7), 0, 100);
    state.reputation = Number(clamp(state.reputation - 0.15, 1.0, 5.0).toFixed(2));
  }

  // Random inspection notice if inspectRisk >= 35
  if (state.inspectRisk >= 35 && nextRng(state) < 0.45) {
    const tpls = data?.reviews?.templates?.inspection || ['สายตรวจขอตรวจสอบมาตรฐานคลินิก'];
    state.reviews.unshift({
      id: nextId(state, 'rev'),
      day: state.day,
      profile: 'inspection',
      clientName: 'ชุดตรวจคลินิกประจำย่าน',
      stars: 0,
      text: formatDialogue(tpls[nextInt(state, 0, tpls.length - 1)]),
      resolved: false,
      pinned: false,
    });
  }

  // Refresh daily drug rep deal
  const deals = data?.supplies?.repDeals || [];
  if (deals.length) {
    const pick = deals[(state.day - 1) % deals.length];
    state.dailyRepDeal = { ...pick, bought: false };
  }

  // Weekly payroll + auto-quit softlock guard
  let payrollPaid = 0;
  const autoQuitStaff = [];
  if (state.dayOfWeek > 7) {
    state.dayOfWeek = 1;
    state.week += 1;

    // Sort highest wage first to auto-quit if cash cannot cover payroll
    const sorted = [...(state.staff || [])].sort((a, b) => b.weeklyWage - a.weeklyWage);
    let totalWages = sorted.reduce((acc, s) => acc + safeNum(s.weeklyWage, 0), 0);

    while (totalWages > state.cash && sorted.length > 0) {
      const quit = sorted.shift();
      autoQuitStaff.push(quit);
      totalWages -= safeNum(quit.weeklyWage, 0);
    }

    state.staff = sorted;
    payrollPaid = totalWages;
    state.cash = Math.max(0, Math.round(state.cash - payrollPaid));
  }

  if (state.reviews.length > 30) state.reviews.length = 30;

  return {
    ok: true,
    day: state.day,
    week: state.week,
    newPendingCount: newPending.length,
    triggeredBacklashCount: due.length,
    ignoredPageRisk: ignored.pageRisk,
    finePaid,
    claimPaid,
    payrollPaid,
    autoQuitStaff,
    rivalEvent: triggeredRival,
  };
}

/* ===========================
 * REVIEWS & ACTIONS (Single Source of Truth)
 * =========================== */

export const REVIEW_PROFILES = Object.freeze([
  'praise',
  'complaint',
  'delayed_backlash',
  'inspection',
  'drug_rep',
  'christmas',
]);

export function getReviewActionProfile(item) {
  const p = String(item?.profile || '').trim();
  if (REVIEW_PROFILES.includes(p)) return p;
  if (safeNum(item?.stars, 3) >= 4) return 'praise';
  return 'complaint';
}

export function getReviewActionSpecs(state, item) {
  const profile = getReviewActionProfile(item);
  const pinAvailable = safeNum(state?.pinUsedWeek, 0) !== safeNum(state?.week, 1);

  switch (profile) {
    case 'praise':
      return [
        { id: 'thank_reply', label: 'ตอบขอบคุณ (+ชื่อเสียง)', cost: 0, disabled: Boolean(item?.resolved) },
        { id: 'pin_review', label: 'ปักหมุดหน้าร้าน (1/สัปดาห์)', cost: 0, disabled: !pinAvailable || Boolean(item?.pinned) },
      ];
    case 'complaint':
      return [
        { id: 'apologize_voucher', label: 'ส่งคูปองปลอบใจ (-600 บ.)', cost: 600, disabled: Boolean(item?.resolved) },
        { id: 'public_clarify', label: 'ชี้แจงสุภาพหน้าเพจ', cost: 0, disabled: Boolean(item?.resolved) },
      ];
    case 'delayed_backlash':
      return [
        { id: 'settle_refund', label: 'เคลียร์เงียบคืนเงิน (-1,400 บ.)', cost: 1400, disabled: Boolean(item?.resolved) },
        { id: 'pr_spin', label: 'แถลงแก้ต่างสายเนียน', cost: 300, disabled: Boolean(item?.resolved) },
      ];
    case 'inspection':
      return [
        { id: 'show_docs', label: 'ยื่นเอกสาร & ปรับมาตรฐาน (-900 บ.)', cost: 900, disabled: Boolean(item?.resolved) },
        { id: 'pay_fine', label: 'จ่ายค่าปรับปิดเรื่อง (-1,800 บ.)', cost: 1800, disabled: Boolean(item?.resolved) },
      ];
    case 'drug_rep':
      return [
        { id: 'open_cabinet_deal', label: 'เปิดดูดีลที่แท็บคลังยา', cost: 0, disabled: false },
      ];
    case 'christmas':
      return [
        { id: 'share_festive', label: 'แชร์โมเมนต์คริสต์มาส', cost: 0, disabled: Boolean(item?.resolved) },
      ];
    default:
      return [];
  }
}

export function applyReviewAction(state, data, itemId, actionId) {
  const item = (state.reviews || []).find((r) => r.id === itemId);
  if (!item) return { ok: false, error: 'REVIEW_NOT_FOUND' };

  const specs = getReviewActionSpecs(state, item);
  const spec = specs.find((s) => s.id === actionId);
  if (!spec) {
    return { ok: false, error: 'ACTION_NOT_ALLOWED_FOR_ITEM', profile: getReviewActionProfile(item) };
  }
  if (spec.disabled) {
    return { ok: false, error: actionId === 'pin_review' ? 'PIN_WEEKLY_LIMIT_REACHED' : 'ACTION_ALREADY_USED' };
  }
  if (spec.cost > 0 && state.cash < spec.cost) {
    return { ok: false, error: 'INSUFFICIENT_CASH', needed: spec.cost };
  }

  state.cash = Math.round(state.cash - spec.cost);

  if (actionId === 'thank_reply') {
    item.resolved = true;
    state.reputation = Number(clamp(state.reputation + 0.05, 1.0, 5.0).toFixed(2));
  } else if (actionId === 'pin_review') {
    item.pinned = true;
    state.pinUsedWeek = state.week;
    state.reputation = Number(clamp(state.reputation + 0.12, 1.0, 5.0).toFixed(2));
    state.pageRisk = clamp(state.pageRisk - 4, 0, 100);
  } else if (actionId === 'apologize_voucher') {
    item.resolved = true;
    state.pageRisk = clamp(state.pageRisk - 8, 0, 100);
  } else if (actionId === 'public_clarify') {
    item.resolved = true;
    state.pageRisk = clamp(state.pageRisk - 4, 0, 100);
  } else if (actionId === 'settle_refund') {
    item.resolved = true;
    state.pageRisk = clamp(state.pageRisk - 14, 0, 100);
  } else if (actionId === 'pr_spin') {
    item.resolved = true;
    state.pageRisk = clamp(state.pageRisk - 6, 0, 100);
  } else if (actionId === 'show_docs') {
    item.resolved = true;
    state.inspectRisk = clamp(state.inspectRisk - 14, 0, 100);
  } else if (actionId === 'pay_fine') {
    item.resolved = true;
    state.inspectRisk = clamp(state.inspectRisk - 28, 0, 100);
  } else if (actionId === 'share_festive') {
    item.resolved = true;
    state.reputation = Number(clamp(state.reputation + 0.08, 1.0, 5.0).toFixed(2));
  }

  return { ok: true, item, actionId };
}

/* ---------- Reviews tab: pure read-only helpers (nothing here writes to the save) ---------- */

/** advanceDay() rolls a 45% inspection once inspectRisk reaches 35. The header chip warns about the page at 45. */
export const INSPECT_TRIGGER_RISK = 35;
export const INSPECT_TRIGGER_PCT = 45;
export const PAGE_WARN_RISK = 45;

function riskLevel(value, highAt) {
  if (value >= highAt) return 'high';
  return value >= highAt / 2 ? 'mid' : 'low';
}

export function getRiskGauges(state) {
  const page = Math.round(clamp(safeNum(state?.pageRisk, 0), 0, 100));
  const inspect = Math.round(clamp(safeNum(state?.inspectRisk, 0), 0, 100));
  const pageLevel = riskLevel(page, PAGE_WARN_RISK);
  const inspectLevel = riskLevel(inspect, INSPECT_TRIGGER_RISK);
  const prAdmins = (state?.staff || []).filter((s) => s.roleId === 'pr_admin').length;
  const prOfficeLv = state?.buildings ? getRoomLevel(state, 'pr_office') : 0;
  return {
    page: {
      value: page,
      level: pageLevel,
      note: { low: 'เพจยังเงียบ สบายใจได้', mid: 'เริ่มมีคนพูดถึงร้านแล้ว', high: 'สูงแล้ว รีบเคลียร์ดราม่า' }[pageLevel],
    },
    inspect: {
      value: inspect,
      level: inspectLevel,
      note: {
        low: `ถึง ${INSPECT_TRIGGER_RISK}% เมื่อไรเริ่มโดนตรวจ`,
        mid: `ใกล้ ${INSPECT_TRIGGER_RISK}% ที่เริ่มโดนตรวจ`,
        high: `วันใหม่ลุ้นโดนตรวจ ${INSPECT_TRIGGER_PCT}%`,
      }[inspectLevel],
    },
    prReliefPerDay: prAdmins * 4 + prOfficeLv * 2,
  };
}

function isVipRecord(data, record) {
  return getClientById(data, record?.clientId)?.tier === 'vip';
}

function isFestiveRecord(data, record) {
  return Boolean(getClientById(data, record?.clientId)?.festive);
}

export const ALBUM_GROUPS = Object.freeze([
  Object.freeze({ id: 'all', label: 'ทั้งหมด' }),
  Object.freeze({ id: 'vip', label: 'VIP' }),
  Object.freeze({ id: 'christmas', label: 'คริสต์มาส' }),
  Object.freeze({ id: 'great', label: 'สวยปัง' }),
  Object.freeze({ id: 'funny', label: 'พลาดฮา' }),
]);

export function getAlbumGroup(state, data, groupId = 'all') {
  const album = (state?.album || []).filter(Boolean);
  switch (groupId) {
    case 'vip': return album.filter((a) => isVipRecord(data, a));
    case 'christmas': return album.filter((a) => isFestiveRecord(data, a));
    case 'normal': return album.filter((a) => !isVipRecord(data, a) && !isFestiveRecord(data, a));
    case 'great': return album.filter((a) => safeNum(a.stars, 0) >= 4);
    case 'funny': return album.filter((a) => safeNum(a.stars, 0) >= 1 && safeNum(a.stars, 0) <= 2);
    default: return album;
  }
}

/** Live totals. averageStars skips notices without stars and is null when nothing is rated yet. */
export function getReviewsOverview(state, data) {
  const rated = (state?.reviews || []).map((r) => safeNum(r?.stars, 0)).filter((n) => n > 0);
  return {
    reviewCount: (state?.reviews || []).length,
    averageStars: rated.length ? Number((rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1)) : null,
    delayedCount: (state?.delayedReviews || []).length,
    albumCount: getAlbumGroup(state, data).length,
    albumNormal: getAlbumGroup(state, data, 'normal').length,
    albumVip: getAlbumGroup(state, data, 'vip').length,
    albumChristmas: getAlbumGroup(state, data, 'christmas').length,
  };
}

/** Older saves kept no course or supply in the album. Only their newest case can be read back, from lastResult. */
function getStoredCaseDetail(state, record) {
  const res = state?.lastResult;
  if (!res || !record || state.album?.[0] !== record) return null;
  const same = ['clientId', 'lookSeed', 'mode', 'stars', 'legendTitle'].every((k) => (res[k] ?? null) === (record[k] ?? null));
  return same ? res : null;
}

export function getAlbumView(state, data, record) {
  const mode = MODES.includes(record?.mode) ? record.mode : null;
  const stars = clamp(Math.round(safeNum(record?.stars, 0)), 0, 5);
  const client = getClientById(data, record?.clientId);
  const stored = getStoredCaseDetail(state, record);
  const courseId = record?.courseId || stored?.courseId || null;
  const hasCourse = (data?.treatments?.courses || []).some((c) => c.id === courseId);
  const gradeId = record?.gradeId || stored?.gradeId || null;
  const score = record?.score ?? stored?.score ?? null;
  const swapped = record?.swapped ?? stored?.isSwappedDown ?? null;
  const knownTitles = mode ? [...Object.values(RESULT_TITLES_BY_MODE[mode]).flat(), ...(client?.caseMode === mode ? Object.values(client.resultTitles || {}) : [])] : [];
  const fullName = String(record?.displayName || record?.clientName || client?.name || 'ลูกค้าคลินิก');
  const grade = GRADE_IDS.includes(gradeId) ? getGradeSpec(data, gradeId) : null;
  return {
    mode,
    modeLabel: mode ? MODE_LABELS_TH[mode] : '',
    stars,
    title: knownTitles.includes(record?.legendTitle) || !mode
      ? String(record?.legendTitle || 'ผลงานของคลินิก')
      : resolveClientResultTitle(data, record?.clientId, mode, stars, record?.failStyle),
    faceMood: record?.faceMood || (stars >= 4 ? 'glow' : stars === 3 ? 'ok' : 'wild_fail'),
    failStyle: record?.failStyle || null,
    name: fullName.split('·')[0].trim(),
    subtitle: fullName.split('·')[1]?.trim() || String(record?.roleLabel || client?.role || ''),
    day: Math.max(1, Math.floor(safeNum(record?.day, 1))),
    isVip: isVipRecord(data, record),
    isFestive: isFestiveRecord(data, record),
    swapped: swapped === null ? null : Boolean(swapped),
    courseName: hasCourse || stored ? resolveCourseDisplayLabel(data, { courseId, courseName: stored?.courseName, mode }) : '',
    supply: grade ? { gradeId, name: getSupplyNames(grade, mode).name } : null,
    score: score !== null && Number.isFinite(Number(score)) ? Math.round(Number(score)) : null,
  };
}

const recordSeq = (id) => Number(/_(\d+)$/.exec(String(id || ''))?.[1] ?? NaN);

/**
 * Finds whose post this is. New posts carry a short speaker link, so it is used first.
 * Posts from older saves have none: completeProcedure() writes the album record and its review with back-to-back ids.
 * An old follow-up post only keeps a name, so it needs one single match by name, mode, and the 3-7 day delay.
 * Returns null when the save does not say, so the UI never shows a made-up face.
 */
export function findReviewClientRecord(state, data, item) {
  const name = String(item?.clientName || '');
  if (!name) return null;
  if (item.clientId) {
    const isDelayed = getReviewActionProfile(item) === 'delayed_backlash';
    const linked = (state?.album || []).find((a) => a
      && a.clientId === item.clientId
      && (a.archetypeId ?? null) === (item.archetypeId ?? null)
      && (a.lookSeed ?? null) === (item.lookSeed ?? null)
      && (!item.mode || a.mode === item.mode)
      && (isDelayed
        ? item.day - a.day >= 3 && item.day - a.day <= 7
        : recordSeq(a.id) + 1 === recordSeq(item.id)));
    return linked || {
      clientId: item.clientId,
      archetypeId: item.archetypeId ?? null,
      lookSeed: item.lookSeed ?? null,
      displayName: name,
      roleLabel: getClientById(data, item.clientId)?.role || '',
      mode: MODES.includes(item.mode) ? item.mode : null,
      ...genderField(item),
    };
  }
  const nameOf = (a) => a?.displayName || a?.clientName;
  const album = (state?.album || []).filter((a) => a && nameOf(a) === name);
  if (getReviewActionProfile(item) === 'delayed_backlash') {
    const mode = inferModeFromCourseName(thaiModeText(item?.text));
    const found = album.filter((a) => item.day - a.day >= 3 && item.day - a.day <= 7 && (!mode || a.mode === mode));
    if (new Set(found.map((a) => `${a.clientId}|${a.archetypeId}|${a.lookSeed}`)).size === 1) return found[0];
  } else {
    const found = album.find((a) => recordSeq(a.id) + 1 === recordSeq(item.id) && a.day === item.day && a.stars === item.stars);
    if (found) return found;
  }
  const client = (data?.clients?.clients || []).find((c) => c.name === name);
  return client ? { clientId: client.id, displayName: client.name, roleLabel: client.role || '' } : null;
}

function thaiModeText(text) {
  return String(text ?? '').replace(/\b(inject|incision|surgery|laser|mask|whiten|lift|hair|brow)\b/gi, (m) => MODE_LABELS_TH[m.toLowerCase()]);
}

const REVIEW_KIND_LABELS = Object.freeze({
  praise: 'รีวิวลูกค้า',
  complaint: 'ลูกค้าร้องเรียน',
  delayed_backlash: 'โพสต์เพจแฉ',
  inspection: 'สายตรวจ',
  drug_rep: 'เซลล์ยา',
  christmas: 'คริสต์มาส',
});

export function getReviewView(state, data, item) {
  const profile = getReviewActionProfile(item);
  const record = findReviewClientRecord(state, data, item);
  let text = thaiModeText(item?.text);
  let courseName = '';
  const tail = /\s*\(([^()]+ \((?:ฉีด|ลงมีด|ผ่าตัด|เลเซอร์|มาสก์|ฟอกฟัน|ยกกระชับ)\))\)$/u.exec(text);
  if (tail) {
    text = text.slice(0, tail.index);
    courseName = tail[1];
  }
  const detail = getStoredCaseDetail(state, record);
  if (!courseName && detail) courseName = resolveCourseDisplayLabel(data, detail);
  const mode = MODES.includes(record?.mode) ? record.mode : (inferModeFromCourseName(courseName) || null);
  if (/[{}]/.test(text)) text = formatClientLine(data, { ...(record || {}), mode, courseName }, text);
  const fullName = String(item?.clientName || 'ลูกค้าคลินิก');
  return {
    profile,
    kindLabel: REVIEW_KIND_LABELS[profile],
    record,
    mode,
    modeLabel: mode ? MODE_LABELS_TH[mode] : '',
    courseName,
    name: fullName.split('·')[0].trim(),
    text: text.trim() || 'โพสต์นี้ไม่มีข้อความ',
    stars: clamp(Math.round(safeNum(item?.stars, 0)), 0, 5),
    day: Math.max(1, Math.floor(safeNum(item?.day, 1))),
    isVip: isVipRecord(data, record),
    isFestive: isFestiveRecord(data, record),
    deltas: detail && profile !== 'delayed_backlash'
      ? { reputation: safeNum(detail.repDelta, 0), pageRisk: safeNum(detail.pageRiskDelta, 0), inspectRisk: safeNum(detail.inspectRiskDelta, 0) }
      : null,
  };
}

/** Runs the real action on a throwaway copy, so the numbers under a button always match what it does. */
export function getReviewActionPreview(state, data, item, spec) {
  const cost = safeNum(spec?.cost, 0);
  const trial = {
    cash: cost,
    week: state.week,
    pinUsedWeek: state.pinUsedWeek,
    reputation: state.reputation,
    pageRisk: state.pageRisk,
    inspectRisk: state.inspectRisk,
    reviews: [{ ...item }],
  };
  const res = applyReviewAction(trial, data, item.id, spec?.id);
  return {
    ok: res.ok,
    cost,
    shortBy: Math.max(0, cost - safeNum(state.cash, 0)),
    reputation: Number((trial.reputation - state.reputation).toFixed(2)),
    pageRisk: Math.round(trial.pageRisk - state.pageRisk),
    inspectRisk: Math.round(trial.inspectRisk - state.inspectRisk),
  };
}

/* ===========================
 * ACHIEVEMENTS & CLINIC TITLES
 * =========================== */

const FALLBACK_ACHIEVEMENTS = Object.freeze([
  { id: 'broccoli_doc', name: 'ปลูกผมเกินเบรก', title: 'หมอสายบรอกโคลี', desc: 'ปลูกผมพลาดจนหัวฟูเป็นพุ่มบรอกโคลีครั้งแรก' },
  { id: 'leech_brow_master', name: 'คิ้วหนาเกินต้าน', title: 'ปรมาจารย์คิ้วปลิง', desc: 'สักคิ้วพลาดจนได้คิ้วปลิงหนาเตอะครั้งแรก' },
  { id: 'hair_five_star', name: 'ไรผมสู้พัดลม', title: 'มือทองปลูกผม', desc: 'ปิดเคสปลูกผมระดับ 5 ดาวครั้งแรก' },
  { id: 'brow_five_star', name: 'สองข้างเป๊ะเท่ากัน', title: 'ช่างคิ้วหกมิติ', desc: 'ปิดเคสสักคิ้วระดับ 5 ดาวครั้งแรก' },
  { id: 'excuse_god', name: 'ลิ้นทองคำ', title: 'นักแถระดับเทพ', desc: 'แถเอาตัวรอดจากเคสพังได้สะสม 3 เคส' },
  { id: 'fake_gambler', name: 'ใจกล้าท้า อย.', title: 'ตัวตึงสายเทา', desc: 'ใช้ของปลอมหรือของหิ้วปิดเคสแล้วรอด 4–5 ดาว' },
  { id: 'broke_survivor', name: 'ถังแตกแต่ไม่ยอมแพ้', title: 'ผู้รอดชีวิตจากท้ายตู้', desc: 'งัดของเหลือท้ายตู้ฟรีแล้วปิดเคสรอด' },
  { id: 'viral_tamer', name: 'สยบดราม่ากลางไลฟ์', title: 'หมอปราบตัวตึง', desc: 'ปิดเคสลูกค้าตัวตึงสายไวรัลได้ 4–5 ดาว' },
  { id: 'five_star_streak', name: 'มือขึ้นไม่หยุด', title: 'แฮตทริกห้าดาว', desc: 'ปิดเคสระดับ 5 ดาวติดกัน 3 เคส' },
  { id: 'kind_doc', name: 'ยอมถอยเพื่อชื่อเสียง', title: 'หมอสายเปย์แก้ฟรี', desc: 'ยอมแก้ฟรีหรือคืนเงินให้ลูกค้า' },
  { id: 'three_floors', name: 'ตึกสูงประจำซอย', title: 'เจ้าตึกสามชั้น', desc: 'เปิดชั้น 3 ตึกคลินิกสำเร็จ' },
  { id: 'three_booths', name: 'อาณาจักรความงาม', title: 'เถ้าแก่สามคูหา', desc: 'ขยายคลินิกครบ 3 คูหา' },
  { id: 'duck_lip_doc', name: 'ปั๊มเพลินเกินห้ามใจ', title: 'เจ้าสำนักปากเป็ด', desc: 'ปั้นปากพลาดจนได้ปากเป็ดหรือปากไส้กรอกครั้งแรก' },
  { id: 'lip_five_star', name: 'กระจับฉ่ำทุกองศา', title: 'มือปั้นปากกระจับ', desc: 'ปิดเคสปั้นปากระดับ 5 ดาวครั้งแรก' },
  { id: 'daily_champ', name: 'โจทย์ไหนก็เอาอยู่', title: 'แชมป์โจทย์รายวัน', desc: 'ทำโจทย์ป่วนประจำวันสำเร็จ' },
  { id: 'rival_crusher', name: 'เจ้าถิ่นตัวจริง', title: 'ผู้สยบคลินิกข้างบ้าน', desc: 'รับมือศึกคลินิกข้างบ้านได้อยู่หมัด' },
  { id: 'decor_tycoon', name: 'แต่งตึกจัดเต็ม', title: 'เศรษฐีสายแต่งร้าน', desc: 'ซื้อของแต่งตึกคลินิกสะสมครบชุด' },
]);

function getAchievementDefs(data) {
  const list = data?.achievements?.achievements;
  return Array.isArray(list) && list.length > 0 ? list : FALLBACK_ACHIEVEMENTS;
}

export function evaluateAchievements(state, data = null, ctx = {}) {
  if (!state || typeof state !== 'object') return [];
  if (!Array.isArray(state.achievements)) state.achievements = [];
  const have = new Set(state.achievements);
  const defs = getAchievementDefs(data);
  const res = ctx?.result || null;

  const unlockedBuildings = (state.buildings || []).filter((b) => b?.unlocked).length;
  const hasFloor3 = (state.buildings || []).some((b) => b?.unlocked && (b.floors || []).some((f) => f.floor >= 3 && f.unlocked));

  const checks = {
    broccoli_doc: () => Boolean(res && res.mode === 'hair' && res.stars <= 2),
    leech_brow_master: () => Boolean(res && res.mode === 'brow' && res.stars <= 2),
    hair_five_star: () => Boolean(res && res.mode === 'hair' && res.stars >= 5),
    brow_five_star: () => Boolean(res && res.mode === 'brow' && res.stars >= 5),
    excuse_god: () => safeNum(state.stats?.excuseWins, 0) >= 3,
    fake_gambler: () => Boolean(res && res.stars >= 4 && (res.gradeId === 'counterfeit' || res.gradeId === 'grey_import')),
    broke_survivor: () => Boolean(res && res.usedFreeRescue && res.stars >= 3),
    viral_tamer: () => Boolean(res && res.viralTag && res.stars >= 4),
    five_star_streak: () => safeNum(state.stats?.fiveStarStreak, 0) >= 3,
    kind_doc: () => Boolean(ctx?.kindDoc),
    three_floors: () => hasFloor3,
    three_booths: () => unlockedBuildings >= 3,
    duck_lip_doc: () => Boolean(res && res.mode === 'lip' && res.stars <= 2),
    lip_five_star: () => Boolean(res && res.mode === 'lip' && res.stars >= 5),
    daily_champ: () => safeNum(state.dailyChallenge?.totalCompleted, 0) >= 1,
    rival_crusher: () => safeNum(state.rival?.wins, 0) >= 1,
    decor_tycoon: () => Array.isArray(state.decor?.owned) && state.decor.owned.length >= 6,
  };

  const newlyUnlocked = [];
  for (const def of defs) {
    if (have.has(def.id)) continue;
    const fn = checks[def.id];
    if (fn && fn()) {
      have.add(def.id);
      state.achievements.push(def.id);
      newlyUnlocked.push({ id: def.id, name: def.name, title: def.title, desc: def.desc });
      if (!state.clinicTitleId) {
        state.clinicTitleId = def.id;
      }
    }
  }
  return newlyUnlocked;
}

export function equipClinicTitle(state, data, achievementId) {
  if (!state || typeof state !== 'object') return { ok: false, error: 'INVALID_STATE' };
  if (!achievementId) {
    state.clinicTitleId = null;
    return { ok: true, clinicTitleId: null, title: '' };
  }
  const have = new Set(Array.isArray(state.achievements) ? state.achievements : []);
  if (!have.has(achievementId)) return { ok: false, error: 'ACHIEVEMENT_LOCKED' };
  const def = getAchievementDefs(data).find((d) => d.id === achievementId);
  if (!def) return { ok: false, error: 'UNKNOWN_ACHIEVEMENT' };
  state.clinicTitleId = def.id;
  return { ok: true, clinicTitleId: def.id, title: def.title };
}

export function getEquippedClinicTitle(state, data = null) {
  if (!state?.clinicTitleId) return null;
  const have = new Set(Array.isArray(state.achievements) ? state.achievements : []);
  if (!have.has(state.clinicTitleId)) return null;
  const def = getAchievementDefs(data).find((d) => d.id === state.clinicTitleId);
  return def ? { id: def.id, title: def.title, name: def.name } : null;
}

export function getAchievementList(state, data = null) {
  evaluateAchievements(state, data);
  const have = new Set(Array.isArray(state?.achievements) ? state.achievements : []);
  const equippedId = state?.clinicTitleId || null;
  return getAchievementDefs(data).map((def) => ({
    ...def,
    unlocked: have.has(def.id),
    equipped: have.has(def.id) && equippedId === def.id,
  }));
}

/* ===========================
 * DAILY CHALLENGES (DATE-SEEDED NATIONWIDE)
 * =========================== */

const FALLBACK_DAILY_CHALLENGES = Object.freeze([
  { id: 'no_premium', name: 'วันงดของหรู', desc: 'ปิดเคส 3 เคสโดยไม่ใช้ของเกรดพรีเมียมหรือสูตรลับ', target: 3, rewardCash: 4500, rewardRep: 0.2 },
  { id: 'impatient_day', name: 'วันลูกค้าใจร้อน', desc: 'ลูกค้าความอดทนลดไวเป็นสองเท่า ปิดเคส 4 ดาวขึ้นไปให้ได้ 2 เคส', target: 2, rewardCash: 5000, rewardRep: 0.25 },
  { id: 'no_tricks', name: 'วันคลินิกใสสะอาด', desc: 'ห้ามใช้ทริกสายเทาเลย ปิดเคสให้ครบ 3 เคส', target: 3, rewardCash: 4500, rewardRep: 0.25 },
  { id: 'five_star_hunter', name: 'ล่าห้าดาวประจำวัน', desc: 'ปั้นผลงานระดับ 5 ดาวให้ได้ 2 เคสวันนี้', target: 2, rewardCash: 5500, rewardRep: 0.3 },
  { id: 'budget_pro', name: 'สายประหยัดแต่ปัง', desc: 'ใช้ของเกรดประหยัดหรือมาตรฐานปิดเคส 4 ดาวขึ้นไป 2 เคส', target: 2, rewardCash: 4800, rewardRep: 0.2 },
  { id: 'viral_ready', name: 'รับมือวันดราม่า', desc: 'ปิดเคส 3 เคสติดกันโดยไม่โดน 1-2 ดาวเลย', target: 3, rewardCash: 5200, rewardRep: 0.25 },
]);

export function getTodayDateKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDailyChallengeDefs(data) {
  const list = data?.extras?.dailyChallenges;
  return Array.isArray(list) && list.length > 0 ? list : FALLBACK_DAILY_CHALLENGES;
}

export function syncDailyChallenge(state, data = null, dateKey = getTodayDateKey()) {
  if (!state || typeof state !== 'object') return null;
  const defs = getDailyChallengeDefs(data);
  const safeKey = String(dateKey || getTodayDateKey());
  const idx = parseInt(chatStableHash(`dmiw_daily_${safeKey}`), 16) % defs.length;
  const spec = defs[idx] || defs[0];

  if (!state.dailyChallenge || typeof state.dailyChallenge !== 'object') {
    state.dailyChallenge = { dateKey: '', id: '', progress: 0, streak: 0, completed: false, claimed: false, totalCompleted: 0 };
  }
  const dc = state.dailyChallenge;
  if (dc.dateKey !== safeKey || dc.id !== spec.id) {
    dc.dateKey = safeKey;
    dc.id = spec.id;
    dc.progress = 0;
    dc.streak = 0;
    dc.completed = false;
    dc.claimed = false;
  }
  return {
    ...spec,
    dateKey: dc.dateKey,
    progress: Math.max(0, Math.floor(safeNum(dc.progress, 0))),
    completed: Boolean(dc.completed),
    claimed: Boolean(dc.claimed),
    totalCompleted: Math.max(0, Math.floor(safeNum(dc.totalCompleted, 0))),
  };
}

export function recordDailyChallengeCase(state, data = null, res = null) {
  if (!state || !res) return null;
  const cur = syncDailyChallenge(state, data);
  if (!cur || cur.completed) return cur;
  const dc = state.dailyChallenge;
  const stars = safeNum(res.stars, 0);
  const gradeId = String(res.gradeId || 'clinic_std');
  const tricks = Array.isArray(res.trickIds) ? res.trickIds : [];
  let advanced = false;

  if (cur.id === 'no_premium') {
    if (gradeId !== 'premium_vip' && gradeId !== 'secret_lab') {
      dc.progress += 1;
      advanced = true;
    }
  } else if (cur.id === 'impatient_day') {
    if (stars >= 4) {
      dc.progress += 1;
      advanced = true;
    }
  } else if (cur.id === 'no_tricks') {
    if (tricks.length === 0) {
      dc.progress += 1;
      advanced = true;
    }
  } else if (cur.id === 'five_star_hunter') {
    if (stars >= 5) {
      dc.progress += 1;
      advanced = true;
    }
  } else if (cur.id === 'budget_pro') {
    if (stars >= 4 && (gradeId === 'economy_near_exp' || gradeId === 'clinic_std')) {
      dc.progress += 1;
      advanced = true;
    }
  } else if (cur.id === 'viral_ready') {
    if (stars >= 3) {
      dc.progress += 1;
      advanced = true;
    } else {
      dc.progress = 0;
    }
  }

  let justCompleted = false;
  if (dc.progress >= cur.target) {
    dc.progress = cur.target;
    dc.completed = true;
    dc.totalCompleted = Math.max(0, Math.floor(safeNum(dc.totalCompleted, 0))) + 1;
    justCompleted = true;
  }
  return {
    ...syncDailyChallenge(state, data),
    advanced,
    justCompleted,
  };
}

export function claimDailyChallenge(state, data = null, dateKey = null) {
  const cur = syncDailyChallenge(state, data, dateKey);
  if (!cur) return { ok: false, error: 'NO_CHALLENGE' };
  if (!cur.completed) return { ok: false, error: 'NOT_COMPLETED' };
  if (cur.claimed) return { ok: false, error: 'ALREADY_CLAIMED' };

  const cash = Math.max(0, Math.round(safeNum(cur.rewardCash, 4500)));
  const rep = safeNum(cur.rewardRep, 0.2);
  state.cash = Math.round(state.cash + cash);
  state.reputation = Number(clamp(state.reputation + rep, 1.0, 5.0).toFixed(2));
  state.dailyChallenge.claimed = true;
  const newlyUnlocked = evaluateAchievements(state, data);
  return { ok: true, rewardCash: cash, rewardRep: rep, newlyUnlocked };
}

/* ===========================
 * RIVAL CLINIC EVENTS
 * =========================== */

function getRivalEventDefs(data) {
  const list = data?.extras?.rivalEvents;
  return Array.isArray(list) ? list : [];
}

export function getActiveRivalEvent(state, data = null) {
  const id = state?.rival?.activeEventId;
  if (!id) return null;
  return getRivalEventDefs(data).find((ev) => ev.id === id) || null;
}

export function maybeTriggerRivalEvent(state, data = null) {
  if (!state || typeof state !== 'object') return null;
  const defs = getRivalEventDefs(data);
  if (!defs.length) return null;
  if (!state.rival || typeof state.rival !== 'object') {
    state.rival = { lastDay: 0, wins: 0, activeEventId: null, bonusClientsToday: 0 };
  }
  if (state.rival.activeEventId) return getActiveRivalEvent(state, data);
  const day = Math.max(1, Math.floor(safeNum(state.day, 1)));
  if (day < 3) return null;
  const lastDay = Math.max(0, Math.floor(safeNum(state.rival.lastDay, 0)));
  if (lastDay > 0 && day - lastDay < 3) return null;
  const hash = parseInt(chatStableHash(`rival_${state.seed}_${day}`), 16);
  if (lastDay === 0 && day === 3) {
    // Guaranteed first taste on day 3 if player hasn't seen one
  } else if (hash % 2 !== 0) {
    return null;
  }
  const picked = defs[hash % defs.length];
  state.rival.activeEventId = picked.id;
  state.rival.lastDay = day;
  return picked;
}

export function resolveRivalEvent(state, data = null, choiceId = 'honest') {
  const ev = getActiveRivalEvent(state, data);
  if (!ev) return { ok: false, error: 'NO_ACTIVE_RIVAL' };
  const choice = (ev.choices || []).find((c) => c.id === choiceId) || ev.choices?.[0];
  if (!choice) return { ok: false, error: 'INVALID_CHOICE' };

  const cashDelta = Math.round(safeNum(choice.cashDelta, 0));
  if (cashDelta < 0 && state.cash < Math.abs(cashDelta)) {
    return { ok: false, error: 'NOT_ENOUGH_CASH', need: Math.abs(cashDelta) };
  }
  const repDelta = safeNum(choice.repDelta, 0);
  const pageDelta = Math.round(safeNum(choice.pageRiskDelta, 0));
  const bonusClients = Math.max(0, Math.floor(safeNum(choice.bonusClients, 0)));

  state.cash = Math.max(0, Math.round(state.cash + cashDelta));
  state.reputation = Number(clamp(state.reputation + repDelta, 1.0, 5.0).toFixed(2));
  state.pageRisk = clamp(state.pageRisk + pageDelta, 0, 100);
  state.rival.bonusClientsToday = clamp(Math.floor(safeNum(state.rival.bonusClientsToday, 0)) + bonusClients, 0, 5);
  state.rival.wins = Math.max(0, Math.floor(safeNum(state.rival.wins, 0))) + 1;
  state.rival.activeEventId = null;

  const newlyUnlocked = evaluateAchievements(state, data);
  return {
    ok: true,
    event: ev,
    choice,
    cashDelta,
    repDelta,
    pageDelta,
    bonusClients,
    newlyUnlocked,
  };
}

/* ===========================
 * CLINIC DECOR & EXTERIOR PROPS
 * =========================== */

const DECOR_BUFF_MAP = Object.freeze({
  neon_sign: { tipBonus: 0.05 },
  red_carpet: { patienceBonus: 10 },
  lucky_tree: { revenueBonus: 0.04 },
  coffee_bar: { extraClients: 1 },
  promo_banner: { repBonus: 0.15 },
  golden_arch: { tipBonus: 0.08, goldCard: true },
});

export function getDecorCatalog(data = null) {
  const list = data?.extras?.decor;
  return Array.isArray(list) ? list : [];
}

export function getEquippedDecorIds(state) {
  const eq = state?.decor?.equipped;
  const owned = new Set(Array.isArray(state?.decor?.owned) ? state.decor.owned : []);
  if (!Array.isArray(eq)) return [];
  return eq.filter((id) => owned.has(id));
}

export function getDecorBuffs(state) {
  const equipped = getEquippedDecorIds(state);
  let tipBonus = 0;
  let patienceBonus = 0;
  let revenueBonus = 0;
  let extraClients = 0;
  let repBonus = 0;
  let goldCard = false;
  for (const id of equipped) {
    const b = DECOR_BUFF_MAP[id];
    if (!b) continue;
    tipBonus += safeNum(b.tipBonus, 0);
    patienceBonus += safeNum(b.patienceBonus, 0);
    revenueBonus += safeNum(b.revenueBonus, 0);
    extraClients += safeNum(b.extraClients, 0);
    repBonus += safeNum(b.repBonus, 0);
    if (b.goldCard) goldCard = true;
  }
  return { tipBonus, patienceBonus, revenueBonus, extraClients, repBonus, goldCard, count: equipped.length };
}

export function buyDecorItem(state, data = null, decorId = '') {
  const item = getDecorCatalog(data).find((d) => d.id === decorId);
  if (!item) return { ok: false, error: 'UNKNOWN_DECOR' };
  if (!state.decor || typeof state.decor !== 'object') {
    state.decor = { owned: [], equipped: [] };
  }
  if (state.decor.owned.includes(item.id)) return { ok: false, error: 'ALREADY_OWNED' };
  const price = Math.max(0, Math.round(safeNum(item.price, 0)));
  if (state.cash < price) return { ok: false, error: 'NOT_ENOUGH_CASH', need: price };

  state.cash = Math.round(state.cash - price);
  state.decor.owned.push(item.id);
  if (!state.decor.equipped.includes(item.id)) {
    state.decor.equipped.push(item.id);
  }
  const newlyUnlocked = evaluateAchievements(state, data);
  return { ok: true, item, price, newlyUnlocked };
}

export function toggleDecorItem(state, data = null, decorId = '') {
  if (!state?.decor || !Array.isArray(state.decor.owned) || !state.decor.owned.includes(decorId)) {
    return { ok: false, error: 'NOT_OWNED' };
  }
  if (!Array.isArray(state.decor.equipped)) state.decor.equipped = [];
  const idx = state.decor.equipped.indexOf(decorId);
  let equipped;
  if (idx >= 0) {
    state.decor.equipped.splice(idx, 1);
    equipped = false;
  } else {
    state.decor.equipped.push(decorId);
    equipped = true;
  }
  return { ok: true, decorId, equipped };
}
