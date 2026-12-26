/**
 * Deterministic Imposter Raid game engine ("สายลับย่านคลินิก").
 * - Pure Vanilla JS ES module, zero Math.random() (uses engine.nextRng).
 * - Full backward-compatibility for v0.5.5 / v0.6.0 saves via ensureRaidState().
 * - Keeps state.raids compact (max 8 recent inbox items) to stay well under 60 KB save cap.
 */

import { nextRng } from './engine.js';
import { computeClinicTier, normalizeRaidTarget } from './raid-online.js';

export const MAX_RAIDS_PER_DAY = 3;
export const MAX_INBOX_KEEP = 8;
export const SHIELD_HOURS = 6;
export const TIER_REWARD_MULT = Object.freeze({ 1: 1.0, 2: 1.8, 3: 2.8 });
export const TIER_CASH_CAP = Object.freeze({ 1: 1200, 2: 2200, 3: 3500 });
export const TIER_CLEAN_TIP = Object.freeze({ 1: 200, 2: 350, 3: 500 });
export const ONLINE_REWARD_MULT = 1.35;
export const ONLINE_POINTS_BONUS = 5;
export const NEXT_CASE_BUFF_OFFLINE = 15;
export const NEXT_CASE_BUFF_ONLINE = 20;

function safeNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function todayKey(now = Date.now) {
  const d = new Date(now());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultRaidState() {
  return {
    optIn: true,
    defenses: [],
    points: 0,
    wins: 0,
    caughtCount: 0,
    defendedCount: 0,
    cleanedCount: 0,
    dailyDate: '',
    dailyCount: 0,
    raidedTargetsToday: [],
    shieldUntil: 0,
    pendingPranks: [], // [{ id, prankId, attackerName, disguiseId, tapsLeft, remoteId }]
    inbox: [],         // recent CCTV logs (capped at MAX_INBOX_KEEP)
    unlockedTitles: [],
    publicTitle: '',
    nextCaseBonusPct: 0,
  };
}

/**
 * Safely initializes or upgrades state.raids on any older save without NaN/crash.
 */
export function ensureRaidState(state, now = Date.now) {
  if (!state || typeof state !== 'object') return createDefaultRaidState();
  const base = createDefaultRaidState();
  const r = state.raids && typeof state.raids === 'object' ? state.raids : {};
  const today = todayKey(now);
  const sameDay = r.dailyDate === today;

  state.raids = {
    optIn: r.optIn !== false,
    defenses: Array.isArray(r.defenses) ? [...new Set(r.defenses.filter((x) => typeof x === 'string'))].slice(0, 3) : [],
    points: Math.max(0, Math.floor(safeNum(r.points, 0))),
    wins: Math.max(0, Math.floor(safeNum(r.wins, 0))),
    caughtCount: Math.max(0, Math.floor(safeNum(r.caughtCount, 0))),
    defendedCount: Math.max(0, Math.floor(safeNum(r.defendedCount, 0))),
    cleanedCount: Math.max(0, Math.floor(safeNum(r.cleanedCount, 0))),
    dailyDate: today,
    dailyCount: sameDay ? Math.max(0, Math.min(MAX_RAIDS_PER_DAY, Math.floor(safeNum(r.dailyCount, 0)))) : 0,
    raidedTargetsToday: sameDay && Array.isArray(r.raidedTargetsToday)
      ? r.raidedTargetsToday.filter((x) => typeof x === 'string').slice(0, MAX_RAIDS_PER_DAY)
      : [],
    shieldUntil: Math.max(0, Math.floor(safeNum(r.shieldUntil, 0))),
    pendingPranks: Array.isArray(r.pendingPranks) ? r.pendingPranks.slice(0, 4) : [],
    inbox: Array.isArray(r.inbox) ? r.inbox.slice(0, MAX_INBOX_KEEP) : [],
    unlockedTitles: Array.isArray(r.unlockedTitles) ? [...new Set(r.unlockedTitles)].slice(0, 6) : [],
    publicTitle: typeof r.publicTitle === 'string' ? r.publicTitle.slice(0, 40) : '',
    nextCaseBonusPct: Math.max(0, Math.min(30, Math.floor(safeNum(r.nextCaseBonusPct, 0)))),
  };
  return state.raids;
}

export function getRaidsRemainingToday(state, now = Date.now) {
  const r = ensureRaidState(state, now);
  return Math.max(0, MAX_RAIDS_PER_DAY - r.dailyCount);
}

export function canRaidTarget(state, targetId, now = Date.now) {
  const r = ensureRaidState(state, now);
  if (r.dailyCount >= MAX_RAIDS_PER_DAY) return { ok: false, reason: 'วันนี้ครบโควตาบุก 3 ครั้งแล้ว พรุ่งนี้ค่อยย่องใหม่' };
  if (targetId && r.raidedTargetsToday.includes(targetId)) {
    return { ok: false, reason: 'เพิ่งบุกคลินิกนี้ไปแล้ววันนี้ เปลี่ยนเป้าหมายก่อนนะ' };
  }
  return { ok: true };
}

/**
 * Returns NPC targets matched to the player's current clinic tier (+/- 1 floor).
 */
export function getMatchedNpcTargets(state, data) {
  const list = Array.isArray(data?.raids?.npcTargets) ? data.raids.npcTargets : [];
  const tier = computeClinicTier(state);
  const matched = list
    .filter((t) => Math.abs((t.tier || 1) - tier) <= 1)
    .map((t) => normalizeRaidTarget(t, 'npc'))
    .filter(Boolean);
  return matched.length ? matched : list.slice(0, 3).map((t) => normalizeRaidTarget(t, 'npc')).filter(Boolean);
}

/**
 * Computes detection probability based on disguise risk + target clinic defenses.
 */
export function computeDetectionChance(disguise, target, data) {
  const base = safeNum(disguise?.detectChance, 0.3);
  const defDefs = Array.isArray(data?.raids?.defenses) ? data.raids.defenses : [];
  const targetDefs = Array.isArray(target?.defenses) ? target.defenses : [];
  let defBonus = 0;
  for (const id of targetDefs) {
    const def = defDefs.find((d) => d.id === id);
    if (def) defBonus += safeNum(def.detectBonus, 0);
  }
  return Math.max(0.12, Math.min(0.88, base + defBonus));
}

/**
 * Evaluates a sneak + prank attempt.
 * Returns { detected: boolean, excuse: object|null, detectChance: number }
 */
export function rollRaidDetection(state, data, disguiseId, target) {
  const disguises = data?.raids?.disguises || [];
  const disguise = disguises.find((d) => d.id === disguiseId) || disguises[0];
  const detectChance = computeDetectionChance(disguise, target, data);
  const roll = nextRng(state);
  const detected = roll < detectChance;
  let excuse = null;
  if (detected) {
    const excuses = data?.raids?.excuses || [];
    if (excuses.length) {
      const idx = Math.floor(nextRng(state) * excuses.length) % excuses.length;
      excuse = excuses[idx];
    }
  }
  return { detected, excuse, detectChance };
}

/**
 * Resolves a player's "แถสด" (improvise excuse) choice when spotted.
 */
export function resolveRaidExcuse(state, excuse, choiceId) {
  const choices = Array.isArray(excuse?.choices) ? excuse.choices : [];
  const choice = choices.find((c) => c.id === choiceId) || choices[0];
  if (!choice) return { escaped: false, text: 'โดนจับพิรุธเต็ม ๆ!' };
  const chance = Math.max(0.1, Math.min(0.95, safeNum(choice.successChance, 0.5)));
  const escaped = nextRng(state) < chance;
  return {
    escaped,
    choice,
    text: escaped ? (choice.passText || 'แถเนียนจนพนักงานยอมปล่อยผ่าน!') : (choice.failText || 'โป๊ะแตก! โดนถ่ายรูปติดบอร์ดย่าน'),
  };
}

/**
 * Computes scaled raid rewards based on our clinic tier (floors), disguise multiplier, and online bonus.
 */
export function computeRaidRewardPreview(state, data, disguiseId, prankId, isOnline = false) {
  const disguise = (data?.raids?.disguises || []).find((d) => d.id === disguiseId);
  const prank = (data?.raids?.pranks || []).find((p) => p.id === prankId);
  const tier = computeClinicTier(state);
  const tierMult = TIER_REWARD_MULT[tier] || 1.0;
  const disguiseMult = safeNum(disguise?.rewardBonus, 1);
  const onlineMult = isOnline ? ONLINE_REWARD_MULT : 1.0;
  const baseCap = TIER_CASH_CAP[tier] || 1200;
  const cap = isOnline ? Math.round((baseCap * 1.3) / 50) * 50 : baseCap;

  const rawCash = Math.round((safeNum(prank?.cashBonus, 400) * disguiseMult * tierMult * onlineMult) / 10) * 10;
  const cashBonus = Math.min(cap, Math.max(100, rawCash));
  const repBonus = Number((safeNum(prank?.repBonus, 0.08) * disguiseMult).toFixed(2));
  const pointsBonus = Math.round(safeNum(prank?.scorePoints, 15) * disguiseMult) + (isOnline ? ONLINE_POINTS_BONUS : 0);
  const nextCaseBonusPct = isOnline ? NEXT_CASE_BUFF_ONLINE : NEXT_CASE_BUFF_OFFLINE;

  return { cashBonus, repBonus, pointsBonus, nextCaseBonusPct, tier, isOnline };
}

/**
 * Sums the real catchBonus of all installed defense upgrades (minimum 350 if none).
 */
export function computeDefenseCatchBonus(state, data) {
  const r = ensureRaidState(state);
  const defs = Array.isArray(data?.raids?.defenses) ? data.raids.defenses : [];
  let sum = 0;
  for (const id of r.defenses) {
    const d = defs.find((x) => x.id === id);
    if (d) sum += Math.max(0, Math.floor(safeNum(d.catchBonus, 0)));
  }
  return sum > 0 ? sum : 350;
}

/**
 * Finalizes a raid attempt, updating local stats, daily quota, scaled rewards, buff, and titles.
 */
export function finalizeRaidOutcome(state, data, { target, disguiseId, prankId, caught = false }, now = Date.now) {
  const r = ensureRaidState(state, now);
  const isOnline = target?.source === 'online';

  r.dailyCount = Math.min(MAX_RAIDS_PER_DAY, r.dailyCount + 1);
  if (target?.id && !r.raidedTargetsToday.includes(target.id)) {
    r.raidedTargetsToday.push(target.id);
  }

  let cashDelta = 0;
  let repDelta = 0;
  let pointsDelta = 0;
  let nextCaseBonusPct = 0;

  if (!caught) {
    const preview = computeRaidRewardPreview(state, data, disguiseId, prankId, isOnline);
    cashDelta = preview.cashBonus;
    repDelta = preview.repBonus;
    pointsDelta = preview.pointsBonus;
    nextCaseBonusPct = preview.nextCaseBonusPct;
    r.wins += 1;
    r.points += pointsDelta;
    r.nextCaseBonusPct = Math.max(r.nextCaseBonusPct, nextCaseBonusPct);
    state.cash = Math.max(0, Math.round(safeNum(state.cash, 0) + cashDelta));
    state.reputation = Math.max(1, Math.min(5, Number((safeNum(state.reputation, 3) + repDelta).toFixed(2))));
  } else {
    // Caught: small comedic fine, never drops cash below 0
    const fine = Math.min(Math.max(0, Math.floor(safeNum(state.cash, 0) * 0.05)), 500);
    cashDelta = -fine;
    repDelta = -0.05;
    r.caughtCount += 1;
    state.cash = Math.max(0, Math.round(safeNum(state.cash, 0) - fine));
    state.reputation = Math.max(1, Number((safeNum(state.reputation, 3) + repDelta).toFixed(2)));
  }

  const newTitles = checkRaidTitles(state, data);
  return { caught, isOnline, cashDelta, repDelta, pointsDelta, nextCaseBonusPct, newTitles };
}

/**
 * Buys a clinic defense upgrade (cctv_cam, guard_sunglass, watchdog_shiba).
 */
export function buyRaidDefense(state, data, defenseId, now = Date.now) {
  const r = ensureRaidState(state, now);
  const def = (data?.raids?.defenses || []).find((d) => d.id === defenseId);
  if (!def) return { ok: false, error: 'ไม่พบอุปกรณ์ป้องกันนี้' };
  if (r.defenses.includes(defenseId)) return { ok: false, error: 'ติดตั้งอุปกรณ์นี้แล้ว' };
  const cost = Math.max(0, Math.floor(safeNum(def.cost, 0)));
  if (safeNum(state.cash, 0) < cost) return { ok: false, error: 'เงินสดไม่พอสำหรับติดตั้ง' };

  state.cash = Math.round(safeNum(state.cash, 0) - cost);
  r.defenses.push(defenseId);
  const newTitles = checkRaidTitles(state, data);
  return { ok: true, defense: def, newTitles };
}

/**
 * Merges incoming online CCTV inbox items into local state.raids (deduplicated & capped).
 */
export function mergeOnlineInbox(state, data, remoteItems = [], now = Date.now) {
  const r = ensureRaidState(state, now);
  const pranks = data?.raids?.pranks || [];
  const existingIds = new Set(r.inbox.map((i) => i.id));
  const newlyAdded = [];

  for (const item of remoteItems) {
    if (!item?.id || existingIds.has(item.id)) continue;
    existingIds.add(item.id);
    const entry = {
      id: item.id,
      attackerUserId: item.attackerUserId || '',
      attackerClinicName: item.attackerClinicName || 'คลินิกลึกลับ',
      attackerTitle: item.attackerTitle || '',
      disguiseId: item.disguiseId || 'consult_guest',
      prankId: item.prankId || 'promo_sticker',
      caught: Boolean(item.caught),
      cleaned: Boolean(item.cleaned),
      createdAt: item.createdAt || new Date(now()).toISOString(),
    };
    r.inbox.unshift(entry);
    newlyAdded.push(entry);

    if (entry.caught) {
      // Our defenses caught them! Grant real summed catchBonus from installed defenses.
      const catchBonus = computeDefenseCatchBonus(state, data);
      entry.catchBonus = catchBonus;
      r.defendedCount += 1;
      r.points += 15;
      state.cash = Math.round(safeNum(state.cash, 0) + catchBonus);
    } else if (!entry.cleaned) {
      // Add a prank overlay on our clinic that cleans in 2-3 taps
      const pDef = pranks.find((p) => p.id === entry.prankId);
      const taps = Math.max(2, Math.min(3, Math.floor(safeNum(pDef?.cleanTaps, 2))));
      if (r.pendingPranks.length < 4 && !r.pendingPranks.some((p) => p.remoteId === entry.id)) {
        r.pendingPranks.push({
          id: `prk_${entry.id.slice(0, 12)}`,
          remoteId: entry.id,
          prankId: entry.prankId,
          attackerName: entry.attackerClinicName,
          disguiseId: entry.disguiseId,
          tapsLeft: taps,
          maxTaps: taps,
        });
      }
      // Activate local 6-hour patrol shield
      r.shieldUntil = Math.max(r.shieldUntil, now() + SHIELD_HOURS * 3600 * 1000);
    }
  }

  r.inbox = r.inbox.slice(0, MAX_INBOX_KEEP);
  checkRaidTitles(state, data);
  return newlyAdded;
}

/**
 * Taps a pending prank on the player's clinic to clean it (takes 2-3 taps).
 */
export function tapCleanPendingPrank(state, data, pendingId, now = Date.now) {
  const r = ensureRaidState(state, now);
  const idx = r.pendingPranks.findIndex((p) => p.id === pendingId);
  if (idx < 0) return { ok: false, done: false };
  const item = r.pendingPranks[idx];
  item.tapsLeft = Math.max(0, safeNum(item.tapsLeft, 1) - 1);
  if (item.tapsLeft <= 0) {
    r.pendingPranks.splice(idx, 1);
    r.cleanedCount += 1;
    const tier = computeClinicTier(state);
    const tipBonus = TIER_CLEAN_TIP[tier] || 200;
    state.cash = Math.round(safeNum(state.cash, 0) + tipBonus);
    // Mark matching inbox entry cleaned
    const inboxItem = r.inbox.find((e) => e.id === item.remoteId);
    if (inboxItem) inboxItem.cleaned = true;
    const pDef = (data?.raids?.pranks || []).find((p) => p.id === item.prankId);
    const baseTxt = pDef?.cleanDoneText || 'เก็บกวาดหน้าร้านเรียบร้อย!';
    return {
      ok: true,
      done: true,
      tipBonus,
      remoteId: item.remoteId || null,
      text: `${baseTxt} ลูกค้าเห็นความตั้งใจเลยฝากทิปปลอบใจ +${tipBonus.toLocaleString('th-TH')} บ.`,
    };
  }
  return { ok: true, done: false, tapsLeft: item.tapsLeft };
}

export function checkRaidTitles(state, data) {
  const r = ensureRaidState(state);
  const defs = Array.isArray(data?.raids?.titles) ? data.raids.titles : [];
  const unlocked = [];
  const grant = (id) => {
    if (!r.unlockedTitles.includes(id) && defs.some((t) => t.id === id)) {
      r.unlockedTitles.push(id);
      const found = defs.find((t) => t.id === id);
      if (found) unlocked.push(found);
    }
  };
  if (r.wins >= 3) grant('raid_ninja');
  if (r.caughtCount >= 2) grant('raid_busted');
  if (r.defenses.length >= 3) grant('raid_fortress');
  return unlocked;
}
