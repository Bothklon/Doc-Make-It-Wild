/**
 * Save / Load / Defensive Normalization / Transfer Code (DMIWV1.)
 * Storage keys: dmiw_save_v1, dmiw_save_bak_v1
 * Keeps serialized JSON strictly under 60,000 bytes keepalive budget.
 */

import {
  GAME_VERSION,
  SAVE_VERSION,
  GRADE_IDS,
  MODES,
  MAX_STAFF,
  MAX_ALBUM,
  createInitialState,
  createEmptyStock,
  normalizeClinicName,
  slotIdPrefix,
  safeNum,
  clamp,
} from './engine.js';
import { normalizeStory } from './goals.js';
import { ensureRaidState } from './raid-engine.js';

export const STORAGE_PREFIX = 'dmiw_';
export const SAVE_KEY = `${STORAGE_PREFIX}save_v1`;
export const SAVE_BAK_KEY = `${STORAGE_PREFIX}save_bak_v1`;
export const TRANSFER_PREFIX = 'DMIWV1.';
export const MAX_SAVE_BYTES = 60000;

function utf8ToBase64Url(str) {
  let b64;
  if (typeof Buffer !== 'undefined') {
    b64 = Buffer.from(str, 'utf8').toString('base64');
  } else {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    b64 = btoa(bin);
  }
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url) {
  const pad = b64url.length % 4 === 0 ? '' : '='.repeat(4 - (b64url.length % 4));
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + pad;
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function getSafeStorage(customStorage) {
  if (customStorage && typeof customStorage.getItem === 'function' && typeof customStorage.setItem === 'function') {
    return customStorage;
  }
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      return localStorage;
    }
  } catch {}
  return null;
}

function normalizeOptionalSeed(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? (n >>> 0) : null;
}

function normalizeIdentityRecord(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const copy = { ...rec };
  delete copy.look;
  delete copy.svg;
  copy.archetypeId = typeof rec.archetypeId === 'string' && rec.archetypeId ? rec.archetypeId : null;
  copy.lookSeed = normalizeOptionalSeed(rec.lookSeed);
  if (typeof rec.displayName === 'string' && rec.displayName) {
    copy.displayName = rec.displayName;
  } else if (typeof rec.clientName === 'string' && rec.clientName) {
    copy.displayName = rec.clientName;
  } else {
    copy.displayName = null;
  }
  if (!copy.clientName && copy.displayName) copy.clientName = copy.displayName;
  copy.roleLabel = typeof rec.roleLabel === 'string' ? rec.roleLabel : '';
  return copy;
}

const optionalText = (val) => (typeof val === 'string' && val ? val : null);

function normalizeGender(rec) {
  return rec?.gender === 'm' || rec?.gender === 'f' ? { gender: rec.gender } : {};
}

/** Cases saved before v0.2.4 have no course, supply or score. They stay null so the UI can say so. */
function normalizeAlbumRecord(rec) {
  const copy = normalizeIdentityRecord(rec);
  if (!copy) return null;
  const score = rec.score === null || rec.score === undefined || rec.score === '' ? NaN : Number(rec.score);
  copy.courseId = optionalText(rec.courseId);
  copy.gradeId = GRADE_IDS.includes(rec.gradeId) ? rec.gradeId : null;
  copy.trickIds = Array.isArray(rec.trickIds) ? rec.trickIds.filter(optionalText).slice(0, 8) : null;
  copy.score = Number.isFinite(score) ? clamp(Math.round(score), 0, 100) : null;
  copy.swapped = typeof rec.swapped === 'boolean' ? rec.swapped : null;
  return copy;
}

function normalizeReviewRecord(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const copy = { ...rec };
  delete copy.look;
  delete copy.svg;
  delete copy.gender;
  return {
    ...copy,
    resolved: Boolean(rec.resolved),
    pinned: Boolean(rec.pinned),
    clientId: optionalText(rec.clientId),
    archetypeId: optionalText(rec.archetypeId),
    lookSeed: normalizeOptionalSeed(rec.lookSeed),
    mode: MODES.includes(rec.mode) ? rec.mode : null,
    ...normalizeGender(rec),
  };
}

export function normalizeState(raw, data = null) {
  const base = createInitialState(safeNum(raw?.seed, 20261225), data);
  if (!raw || typeof raw !== 'object') return base;

  const stock = createEmptyStock();
  for (const m of MODES) {
    for (const g of GRADE_IDS) {
      const val = raw.stock?.[m]?.[g];
      stock[m][g] = val !== undefined ? Math.max(0, Math.floor(safeNum(val, 0))) : base.stock[m][g];
    }
  }

  const buildings = Array.isArray(raw.buildings) && raw.buildings.length > 0
    ? raw.buildings.map((b, idx) => {
      const fallbackB = base.buildings.find((x) => x.id === b?.id) || base.buildings[idx] || base.buildings[0];
      const id = String(b?.id || fallbackB?.id || `b_${idx}`);
      return {
        id,
        name: String(b?.name || fallbackB?.name || 'ตึกคลินิก'),
        subtitle: String(fallbackB?.subtitle || b?.subtitle || ''),
        unlocked: Boolean(b?.unlocked),
        comingSoon: Boolean(fallbackB?.comingSoon), // saves from before the booths opened still say "soon"
        vision: String(b?.vision || fallbackB?.vision || ''),
        floors: Array.isArray(b?.floors)
          ? b.floors.map((f, fIdx) => ({
            floor: Math.max(1, Math.floor(safeNum(f?.floor, fIdx + 1))),
            label: String(f?.label || `ชั้น ${fIdx + 1}`),
            unlocked: Boolean(f?.unlocked),
            slots: Array.isArray(f?.slots)
              ? f.slots.map((s, sIdx) => ({
                slotId: String(s?.slotId || `${slotIdPrefix(id)}f${fIdx + 1}_s${sIdx}`),
                roomType: s?.roomType ? String(s.roomType) : null,
                level: Math.max(0, Math.min(3, Math.floor(safeNum(s?.level, 0)))),
              }))
              : [],
          }))
          : [],
      };
    })
    : base.buildings;

  // Floors added after the save was made join at the end. Existing slots stay as they are.
  for (const b of buildings) {
    const known = base.buildings.find((x) => x.id === b.id)?.floors || [];
    b.floors.push(...known.filter((f) => !b.floors.some((have) => have.floor === f.floor)));
    for (const f of b.floors) {
      if (b.floors.some((x) => x.slots.some((s) => s.roomType === `stairs_f${f.floor}`))) f.unlocked = true;
    }
  }
  const activeBuilding = buildings.find((b) => b.id === raw.activeBuildingId && b.unlocked) || buildings.find((b) => b.id === 'main_clinic') || buildings[0];
  const openFloors = activeBuilding.floors.filter((f) => f.unlocked).map((f) => f.floor);
  const wantedFloor = clamp(Math.floor(safeNum(raw.activeFloor, 1)), 1, 3);

  const out = {
    ...base,
    v: SAVE_VERSION,
    gameVersion: typeof raw.gameVersion === 'string' ? raw.gameVersion : GAME_VERSION,
    clinicName: normalizeClinicName(raw.clinicName),
    seed: (safeNum(raw.seed, base.seed) >>> 0) || base.seed,
    rngState: (safeNum(raw.rngState, base.rngState) >>> 0) || base.rngState,
    seq: Math.max(10, Math.floor(safeNum(raw.seq, base.seq))),
    day: Math.max(1, Math.floor(safeNum(raw.day, 1))),
    week: Math.max(1, Math.floor(safeNum(raw.week, 1))),
    dayOfWeek: clamp(Math.floor(safeNum(raw.dayOfWeek, 1)), 1, 7),
    cash: Math.max(0, Math.round(safeNum(raw.cash, base.cash))),
    reputation: Number(clamp(safeNum(raw.reputation, base.reputation), 1.0, 5.0).toFixed(2)),
    pageRisk: clamp(Math.round(safeNum(raw.pageRisk, base.pageRisk)), 0, 100),
    inspectRisk: clamp(Math.round(safeNum(raw.inspectRisk, base.inspectRisk)), 0, 100),
    activeBuildingId: activeBuilding.id,
    activeFloor: openFloors.includes(wantedFloor) ? wantedFloor : 1,
    buildings,
    stock,
    mysteryCrates: Array.isArray(raw.mysteryCrates) ? raw.mysteryCrates.slice(0, 12) : [],
    staff: Array.isArray(raw.staff)
      ? raw.staff.slice(0, MAX_STAFF).map((s, i) => ({
        id: String(s?.id || `stf_${i}`),
        name: String(s?.name || 'พนักงานคลินิก'),
        roleId: String(s?.roleId || 'junior_doc'),
        roleName: String(s?.roleName || 'หมอลูกมือ'),
        slotId: String(s?.slotId || 'f1_s1'),
        roomType: String(s?.roomType || 'inject_room'),
        traitId: String(s?.traitId || 'light_hand'),
        traitName: String(s?.traitName || 'มือเบา'),
        weeklyWage: Math.max(0, Math.round(safeNum(s?.weeklyWage, 1000))),
      }))
      : [],
    pendingReviews: Array.isArray(raw.pendingReviews)
      ? raw.pendingReviews.slice(0, 12).map((p) => normalizeIdentityRecord(p)).filter(Boolean)
      : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews.slice(0, 30).map((r) => normalizeReviewRecord(r)).filter(Boolean) : [],
    delayedReviews: Array.isArray(raw.delayedReviews)
      ? raw.delayedReviews.slice(0, 20).map((d, i) => ({
        id: String(d?.id || `dly_${i}`),
        dueDay: Math.max(1, Math.floor(safeNum(d?.dueDay, safeNum(raw.day, 1) + 3))),
        clientId: typeof d?.clientId === 'string' && d.clientId ? d.clientId : null,
        archetypeId: typeof d?.archetypeId === 'string' && d.archetypeId ? d.archetypeId : null,
        lookSeed: normalizeOptionalSeed(d?.lookSeed),
        displayName: typeof d?.displayName === 'string' && d.displayName ? d.displayName : String(d?.clientName || 'ลูกค้าเก่า'),
        roleLabel: typeof d?.roleLabel === 'string' ? d.roleLabel : '',
        clientName: String(d?.displayName || d?.clientName || 'ลูกค้าเก่า'),
        gradeName: String(d?.gradeName || 'ของหิ้ว'),
        courseName: String(d?.courseName || 'คอร์สคลินิก'),
        severity: d?.severity === 'high' ? 'high' : 'medium',
        claim: Math.max(0, Math.round(safeNum(d?.claim, 0))),
        mode: MODES.includes(d?.mode) ? d.mode : null,
        ...normalizeGender(d),
      }))
      : [],
    album: Array.isArray(raw.album)
      ? raw.album.slice(0, MAX_ALBUM).map((a) => normalizeAlbumRecord(a)).filter(Boolean)
      : [],
    recentSpawnKeys: Array.isArray(raw.recentSpawnKeys)
      ? raw.recentSpawnKeys.map(String).filter(Boolean).slice(-8)
      : [],
    christmasCompletedIds: Array.isArray(raw.christmasCompletedIds)
      ? [...new Set(raw.christmasCompletedIds.map(String))].slice(0, 5)
      : [],
    christmasRewardClaimed: Boolean(raw.christmasRewardClaimed),
    lightsUnlocked: Boolean(raw.lightsUnlocked),
    pinUsedWeek: Math.max(0, Math.floor(safeNum(raw.pinUsedWeek, 0))),
    activeConsult: raw.activeConsult && typeof raw.activeConsult === 'object' ? normalizeIdentityRecord(raw.activeConsult) : null,
    activeCase: raw.activeCase && typeof raw.activeCase === 'object' ? normalizeIdentityRecord(raw.activeCase) : null,
    lastResult: raw.lastResult && typeof raw.lastResult === 'object' ? normalizeIdentityRecord(raw.lastResult) : null,
    dailyRepDeal: raw.dailyRepDeal && typeof raw.dailyRepDeal === 'object' ? raw.dailyRepDeal : base.dailyRepDeal,
    seenRepDealDay: Math.max(0, Math.floor(safeNum(raw.seenRepDealDay, 0))),
    clientsToday: clamp(Math.floor(safeNum(raw.clientsToday, 0)), 0, 99),
    achievements: Array.isArray(raw.achievements)
      ? [...new Set(raw.achievements.map(String).filter(Boolean))].slice(0, 24)
      : [],
    clinicTitleId: typeof raw.clinicTitleId === 'string' && raw.clinicTitleId ? raw.clinicTitleId : null,
    dailyChallenge: raw.dailyChallenge && typeof raw.dailyChallenge === 'object'
      ? {
        dateKey: typeof raw.dailyChallenge.dateKey === 'string' ? raw.dailyChallenge.dateKey : '',
        id: typeof raw.dailyChallenge.id === 'string' ? raw.dailyChallenge.id : '',
        progress: Math.max(0, Math.floor(safeNum(raw.dailyChallenge.progress, 0))),
        streak: Math.max(0, Math.floor(safeNum(raw.dailyChallenge.streak, 0))),
        completed: Boolean(raw.dailyChallenge.completed),
        claimed: Boolean(raw.dailyChallenge.claimed),
        totalCompleted: Math.max(0, Math.floor(safeNum(raw.dailyChallenge.totalCompleted, 0))),
      }
      : { ...base.dailyChallenge },
    rival: raw.rival && typeof raw.rival === 'object'
      ? {
        lastDay: Math.max(0, Math.floor(safeNum(raw.rival.lastDay, 0))),
        wins: Math.max(0, Math.floor(safeNum(raw.rival.wins, 0))),
        activeEventId: typeof raw.rival.activeEventId === 'string' && raw.rival.activeEventId ? raw.rival.activeEventId : null,
        bonusClientsToday: clamp(Math.floor(safeNum(raw.rival.bonusClientsToday, 0)), 0, 5),
      }
      : { ...base.rival },
    decor: raw.decor && typeof raw.decor === 'object'
      ? {
        owned: Array.isArray(raw.decor.owned) ? [...new Set(raw.decor.owned.map(String).filter(Boolean))].slice(0, 12) : [],
        equipped: Array.isArray(raw.decor.equipped) ? [...new Set(raw.decor.equipped.map(String).filter(Boolean))].slice(0, 12) : [],
      }
      : { owned: [], equipped: [] },
    stats: {
      casesDone: Math.max(0, Math.floor(safeNum(raw.stats?.casesDone, 0))),
      perfectCases: Math.max(0, Math.floor(safeNum(raw.stats?.perfectCases, 0))),
      funnyFails: Math.max(0, Math.floor(safeNum(raw.stats?.funnyFails, 0))),
      rejectedCases: Math.max(0, Math.floor(safeNum(raw.stats?.rejectedCases, 0))),
      totalRevenue: Math.max(0, Math.round(safeNum(raw.stats?.totalRevenue, 0))),
      totalProfit: Math.round(safeNum(raw.stats?.totalProfit, 0)),
      staffFixedCases: Math.max(0, Math.floor(safeNum(raw.stats?.staffFixedCases, 0))),
      excuseWins: Math.max(0, Math.floor(safeNum(raw.stats?.excuseWins, 0))),
      fiveStarStreak: Math.max(0, Math.floor(safeNum(raw.stats?.fiveStarStreak, 0))),
      brokeRescues: Math.max(0, Math.floor(safeNum(raw.stats?.brokeRescues, 0))),
    },
  };
  out.story = normalizeStory(raw.story, out);
  out.raids = raw.raids && typeof raw.raids === 'object' ? { ...raw.raids } : undefined;
  ensureRaidState(out);

  return out;
}

export function serializeState(state) {
  const clean = normalizeState(state);
  // Write only what says something in the long lists. normalizeState puts every dropped field back on load.
  for (const rec of [...clean.album, ...clean.delayedReviews, ...clean.pendingReviews, ...clean.reviews]) {
    if (rec.displayName && rec.clientName === rec.displayName) delete rec.clientName;
    for (const key of ['archetypeId', 'lookSeed']) if (rec[key] === null) delete rec[key];
  }
  for (const rec of clean.delayedReviews) if (!rec.claim) delete rec.claim;
  // The excuse on screen is always worded again from the trait (getStaffExcuseLine)
  for (const rec of clean.pendingReviews) if (rec.staffTrait) delete rec.staffExcuse;
  // Names of the buildings come from data/buildings.json, and an empty slot says nothing beyond its place
  for (const b of clean.buildings) {
    for (const key of ['name', 'subtitle', 'vision']) delete b[key];
    for (const key of ['unlocked', 'comingSoon']) if (!b[key]) delete b[key];
    if (!b.unlocked && b.id !== 'main_clinic') { // a booth that is not bought yet is empty
      delete b.floors;
      continue;
    }
    b.floors.forEach((f, fIdx) => {
      if (f.label === `ชั้น ${fIdx + 1}`) delete f.label;
      f.slots.forEach((s, sIdx) => {
        if (s.slotId === `${slotIdPrefix(b.id)}f${fIdx + 1}_s${sIdx}`) delete s.slotId;
        if (s.roomType === null) delete s.roomType;
        if (s.level === 0) delete s.level;
      });
    });
  }
  for (const rec of clean.album) {
    for (const key of ['courseId', 'gradeId', 'trickIds', 'score', 'swapped']) if (rec[key] === null) delete rec[key];
  }
  for (const rec of clean.reviews) {
    for (const key of ['clientId', 'mode']) if (rec[key] === null) delete rec[key];
    for (const key of ['resolved', 'pinned']) if (rec[key] === false) delete rec[key];
  }
  return JSON.stringify(clean);
}

export function getSaveByteLength(state) {
  const json = serializeState(state);
  if (typeof Buffer !== 'undefined') return Buffer.byteLength(json, 'utf8');
  return new TextEncoder().encode(json).length;
}

export function saveGame(state, storage = null) {
  const store = getSafeStorage(storage);
  if (!store) return { ok: false, error: 'STORAGE_UNAVAILABLE' };
  try {
    const prev = store.getItem(SAVE_KEY);
    if (prev) {
      try { store.setItem(SAVE_BAK_KEY, prev); } catch {}
    }
    const payload = serializeState(state);
    store.setItem(SAVE_KEY, payload);
    return { ok: true, bytes: payload.length };
  } catch (err) {
    return { ok: false, error: String(err?.message || 'SAVE_FAILED') };
  }
}

export function loadGame(data = null, storage = null) {
  const store = getSafeStorage(storage);
  if (!store) return { ok: false, restoredFromBackup: false, state: createInitialState(20261225, data) };
  try {
    const raw = store.getItem(SAVE_KEY);
    if (raw) {
      return { ok: true, restoredFromBackup: false, state: normalizeState(JSON.parse(raw), data) };
    }
  } catch {
    // Fall through to backup slot
  }
  try {
    const bak = store.getItem(SAVE_BAK_KEY);
    if (bak) {
      return { ok: true, restoredFromBackup: true, state: normalizeState(JSON.parse(bak), data) };
    }
  } catch {}
  return { ok: false, restoredFromBackup: false, state: createInitialState(20261225, data) };
}

export function clearSave(storage = null) {
  const store = getSafeStorage(storage);
  if (!store) return false;
  try {
    store.removeItem(SAVE_KEY);
    store.removeItem(SAVE_BAK_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportSaveCode(state) {
  const json = serializeState(state);
  return `${TRANSFER_PREFIX}${utf8ToBase64Url(json)}`;
}

export function importSaveCode(code, data = null) {
  const str = String(code || '').trim();
  if (!str.startsWith(TRANSFER_PREFIX)) {
    return { ok: false, error: 'INVALID_PREFIX' };
  }
  try {
    const rawJson = base64UrlToUtf8(str.slice(TRANSFER_PREFIX.length));
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'INVALID_PAYLOAD' };
    return { ok: true, state: normalizeState(parsed, data) };
  } catch {
    return { ok: false, error: 'DECODE_FAILED' };
  }
}
