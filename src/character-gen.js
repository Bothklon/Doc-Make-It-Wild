/**
 * Deterministic Constrained Character Generator — Doc, Make It Wild! v0.1.6
 * Pure ES module (zero DOM, zero non-deterministic PRNG).
 * Designed as a shared generator for clients now and staff in future rounds.
 */

import { SKIN_TONES } from './face-svg.js';

const SILVER_HAIR_COLORS = new Set([
  '#565452', '#75787E', '#989BA1', '#C8C9CC', '#EAE5DC',
]);

const FACIAL_HAIR_MARKS = new Set(['mustache', 'beard', 'beard_eyebags']);

const FESTIVE_ACCESSORIES = new Set(['santa_hat', 'reindeer_headband', 'santa_ribbon']);
const FESTIVE_OUTFITS = new Set(['festive_sweater', 'santa_coat']);
const VIP_OUTFITS = new Set(['suit_vip', 'blazer_vip']);
const VIP_ACCESSORIES = new Set(['vip_gold_earring']);

export const MAX_RECENT_SPAWN_KEYS = 8;

function fnv1a32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Pure deterministic integer seed derivation (fully reproducible).
 */
export function deriveSeed(baseSeed, salt = '') {
  const b = (Number(baseSeed) || 0) >>> 0;
  const mixed = fnv1a32(`${b}:${String(salt)}`);
  return ((mixed ^ Math.imul(b ^ 0x9e3779b9, 0x85ebca6b)) >>> 0) || 1;
}

function createPrng(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom(list, next, fallback = null) {
  if (!Array.isArray(list) || list.length === 0) return fallback;
  const idx = Math.floor(next() * list.length);
  return list[Math.max(0, Math.min(list.length - 1, idx))];
}

function normalizeGender(g) {
  if (g === 'm' || g === 'male') return 'm';
  if (g === 'f' || g === 'female') return 'f';
  return null;
}

function resolveGenderPool(poolByGender, flatPool, gender, fallback) {
  if (poolByGender && Array.isArray(poolByGender[gender]) && poolByGender[gender].length > 0) {
    return poolByGender[gender];
  }
  if (Array.isArray(flatPool) && flatPool.length > 0) {
    return flatPool;
  }
  return fallback;
}

export function buildArchetypesById(archetypesData) {
  const map = {};
  const list = Array.isArray(archetypesData)
    ? archetypesData
    : (Array.isArray(archetypesData?.archetypes) ? archetypesData.archetypes : []);
  for (const a of list) {
    if (a && a.id) map[a.id] = a;
  }
  return map;
}

export function buildClientsById(clientsData) {
  const map = {};
  const list = Array.isArray(clientsData)
    ? clientsData
    : (Array.isArray(clientsData?.clients) ? clientsData.clients : []);
  for (const c of list) {
    if (c && c.id) map[c.id] = c;
  }
  return map;
}

/**
 * Generates a constrained, deterministic papercut `look` object from an archetype and seed.
 * Enforces sanity guardrails:
 * - No mustache/beard when gender !== 'm' or when archetype forbids facial hair
 * - No silver/grey hair on archetypes with allowSilverHair === false
 * - Never injects festive props, festive outfits, or VIP-only outfits/earrings
 */
export function generateLookFromArchetype(archetype, seed, options = {}) {
  if (!archetype || typeof archetype !== 'object') {
    return {
      gender: 'f',
      faceShape: 'oval',
      skinTone: 'warm_fair',
      skin: SKIN_TONES.warm_fair[0],
      hairStyle: 'bob',
      hairColor: '#3A2A24',
      hair: '#3A2A24',
      outfit: 'shirt',
      outfitColor: '#5A857C',
      eyes: 'default',
      brows: 'soft',
      mouth: 'default',
      blush: '#F09B9B',
      cheek: '#F09B9B',
      facialMark: 'none',
      accessory: null,
      festiveProp: null,
    };
  }

  const next = createPrng(deriveSeed(seed, `look:${archetype.id}`));
  const pools = archetype.lookPools || {};

  const allowedGenders = Array.isArray(archetype.allowedGenders) && archetype.allowedGenders.length
    ? archetype.allowedGenders.map(normalizeGender).filter(Boolean)
    : ['f', 'm'];

  const requestedGender = normalizeGender(options.gender || options.preferredGender);
  const gender = (requestedGender && allowedGenders.includes(requestedGender))
    ? requestedGender
    : (pickFrom(allowedGenders, next, 'f') || 'f');

  const faceShape = pickFrom(pools.faceShape, next, 'oval');
  const skinToneKey = pickFrom(pools.skinTone, next, 'warm_fair');
  const skinTone = SKIN_TONES[skinToneKey] ? skinToneKey : 'warm_fair';
  const skin = SKIN_TONES[skinTone][0];

  const hairStyles = resolveGenderPool(pools.hairStyleByGender, pools.hairStyle, gender, [gender === 'm' ? 'short_male' : 'bob']);
  const hairStyle = pickFrom(hairStyles, next, gender === 'm' ? 'short_male' : 'bob');

  let hairColors = Array.isArray(pools.hairColor) && pools.hairColor.length ? pools.hairColor : ['#3A2A24'];
  if (archetype.allowSilverHair === false) {
    const filtered = hairColors.filter((c) => !SILVER_HAIR_COLORS.has(String(c).toUpperCase()));
    if (filtered.length) hairColors = filtered;
  }
  const hairColor = pickFrom(hairColors, next, '#3A2A24');

  const rawOutfits = resolveGenderPool(pools.outfitByGender, pools.outfit, gender, ['shirt']);
  const safeOutfits = rawOutfits.filter((o) => !FESTIVE_OUTFITS.has(o) && !VIP_OUTFITS.has(o));
  const outfit = pickFrom(safeOutfits.length ? safeOutfits : ['shirt'], next, 'shirt');
  const outfitColor = pickFrom(pools.outfitColor, next, '#5A857C');

  const eyes = pickFrom(pools.eyes, next, 'default');
  const brows = pickFrom(resolveGenderPool(pools.browsByGender, pools.brows, gender, ['soft']), next, 'soft');
  const mouth = pickFrom(pools.mouth, next, 'default');
  const blush = pickFrom(pools.blush, next, '#F09B9B');

  const rawMarks = resolveGenderPool(pools.facialMarkByGender, pools.facialMark, gender, ['none']);
  const safeMarks = rawMarks.filter((m) => {
    if (FACIAL_HAIR_MARKS.has(m)) {
      if (gender !== 'm') return false;
      if (archetype.allowFacialHair === false) return false;
    }
    return true;
  });
  let facialMark = pickFrom(safeMarks.length ? safeMarks : ['none'], next, 'none');
  if (FACIAL_HAIR_MARKS.has(facialMark) && (gender !== 'm' || archetype.allowFacialHair === false)) {
    facialMark = 'none';
  }

  const rawAccessories = resolveGenderPool(pools.accessoryByGender, pools.accessory, gender, ['none']);
  const safeAccessories = rawAccessories.filter((a) => !FESTIVE_ACCESSORIES.has(a) && !VIP_ACCESSORIES.has(a));
  const pickedAcc = pickFrom(safeAccessories.length ? safeAccessories : ['none'], next, 'none');
  const accessory = (!pickedAcc || pickedAcc === 'none') ? null : pickedAcc;

  return {
    gender,
    faceShape,
    skinTone,
    skin,
    hairStyle,
    hairColor,
    hair: hairColor,
    outfit,
    outfitColor,
    eyes,
    brows,
    mouth,
    blush,
    cheek: blush,
    facialMark,
    accessory,
    festiveProp: null,
  };
}

function generateIdentityFromArchetype(archetype, seed, gender) {
  const next = createPrng(deriveSeed(seed, `id:${archetype.id}:${gender}`));
  const prefixes = archetype.prefixByGender?.[gender] || ['คุณ'];
  const prefix = pickFrom(prefixes, next, 'คุณ');
  const nicknames = resolveGenderPool(archetype.nicknamePoolByGender, archetype.nicknamePool, gender, ['ลูกค้า']);
  const nickname = pickFrom(nicknames, next, 'ลูกค้า');
  const roleLabel = pickFrom(archetype.rolePool, next, archetype.label || 'ลูกค้าคลินิก');
  return {
    prefix,
    nickname,
    displayName: `${prefix}${nickname}`,
    roleLabel,
  };
}

export function buildSpawnSignature(archetypeId, look, displayName) {
  const arch = String(archetypeId || 'fixed');
  const hair = String(look?.hairStyle || 'bob');
  const outfitCol = String(look?.outfitColor || '');
  const name = String(displayName || '');
  return {
    lookKey: `${arch}|${hair}|${outfitCol}`,
    nameKey: `name|${name}`,
  };
}

export function pushRecentSpawnKeys(recentSpawnKeys, entryKeys, maxLen = MAX_RECENT_SPAWN_KEYS) {
  const list = Array.isArray(recentSpawnKeys) ? recentSpawnKeys.map(String).filter(Boolean) : [];
  const additions = Array.isArray(entryKeys) ? entryKeys : [entryKeys];
  for (const k of additions) {
    if (!k) continue;
    const s = String(k);
    if (!list.includes(s)) list.push(s);
  }
  while (list.length > maxLen) list.shift();
  return list;
}

/** Marks a guest who always looks the same, so the same person does not walk in again right away. */
export const getFixedGuestKey = (clientId) => `id:${clientId}`;

/** The guests who were not here a moment ago. Falls back to everyone when that leaves nobody. */
export function withoutRecentGuests(clients, recentSpawnKeys) {
  const recent = new Set(Array.isArray(recentSpawnKeys) ? recentSpawnKeys : []);
  const fresh = clients.filter((c) => !recent.has(getFixedGuestKey(c.id)));
  return fresh.length ? fresh : clients;
}

/**
 * Picks deterministic client appearance & display identity for a spawned client.
 * - Fixed heroes (fixedLook === true, tier === 'vip', or festive === true) always return their exact original look & name.
 * - Normal clients generate from their archetype and reroll up to 8 times to avoid recentSpawnKeys collisions.
 */
export function pickClientAppearance(baseClient, archetypesById, seed, recentSpawnKeys = [], options = {}) {
  if (!baseClient) {
    return {
      isFixedHero: true,
      archetypeId: null,
      lookSeed: null,
      displayName: 'ลูกค้าคลินิก',
      roleLabel: 'ลูกค้าทั่วไป',
      look: generateLookFromArchetype(null, seed),
      spawnKey: null,
    };
  }

  const isFixed = Boolean(baseClient.fixedLook) || baseClient.tier === 'vip' || Boolean(baseClient.festive);
  const archMap = archetypesById && archetypesById.archetypes
    ? buildArchetypesById(archetypesById)
    : (archetypesById || {});
  const archetype = !isFixed && baseClient.archetypeId ? archMap[baseClient.archetypeId] : null;

  if (isFixed || !archetype) {
    const heroShortName = String(baseClient.name || 'ลูกค้าคลินิก').split('·')[0].trim();
    return {
      isFixedHero: true,
      archetypeId: null,
      lookSeed: null,
      displayName: baseClient.name || heroShortName,
      roleLabel: baseClient.role || 'ลูกค้าพิเศษ',
      look: { ...(baseClient.look || {}) },
      spawnKey: null,
    };
  }

  const recentSet = new Set(Array.isArray(recentSpawnKeys) ? recentSpawnKeys.map(String) : []);
  // options.gender is opt-in (new characters / QA); normal spawns keep the client's own base gender.
  const preferredGender = normalizeGender(options.gender) || normalizeGender(baseClient.look?.gender);
  const maxAttempts = 8;

  let chosen = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidateSeed = attempt === 0
      ? deriveSeed(seed, `client:${baseClient.id}`)
      : deriveSeed(seed, `client:${baseClient.id}:r${attempt}`);
    const look = generateLookFromArchetype(archetype, candidateSeed, { preferredGender });
    const identity = generateIdentityFromArchetype(archetype, candidateSeed, look.gender);
    const sig = buildSpawnSignature(archetype.id, look, identity.displayName);

    chosen = {
      isFixedHero: false,
      archetypeId: archetype.id,
      lookSeed: candidateSeed,
      displayName: identity.displayName,
      roleLabel: identity.roleLabel,
      look,
      spawnKey: sig.lookKey,
      nameKey: sig.nameKey,
    };

    if (!recentSet.has(sig.lookKey) && !recentSet.has(sig.nameKey)) {
      break;
    }
  }

  return chosen;
}

/**
 * Reconstructs a client's exact `look` from compact saved fields `{ clientId, archetypeId, lookSeed }`.
 * Safely falls back to `baseClient.look` for fixed heroes or legacy saves missing `lookSeed` (zero NaN).
 */
export function resolveClientLook(record, clientsById, archetypesById) {
  const clientMap = clientsById && clientsById.clients
    ? buildClientsById(clientsById)
    : (clientsById || {});
  const archMap = archetypesById && archetypesById.archetypes
    ? buildArchetypesById(archetypesById)
    : (archetypesById || {});

  const clientId = record?.clientId || record?.id || null;
  const baseClient = clientId ? clientMap[clientId] : null;

  if (baseClient && (baseClient.fixedLook || baseClient.tier === 'vip' || baseClient.festive)) {
    return { ...(baseClient.look || {}) };
  }

  const archId = record?.archetypeId || baseClient?.archetypeId || null;
  const rawSeed = record?.lookSeed;
  const hasValidSeed = rawSeed !== null && rawSeed !== undefined && rawSeed !== '' && Number.isFinite(Number(rawSeed));

  if (archId && archMap[archId] && hasValidSeed) {
    const preferredGender = normalizeGender(record?.gender) || normalizeGender(baseClient?.look?.gender);
    return generateLookFromArchetype(archMap[archId], Number(rawSeed) >>> 0, { preferredGender });
  }

  if (baseClient?.look) {
    return { ...baseClient.look };
  }
  return generateLookFromArchetype(null, 1);
}

const STAFF_ROLE_STYLE = Object.freeze({
  junior_doc: { posterHair: 'messy', outfits: ['blazer'], colors: ['#E3E7DF', '#DCE6E2', '#E9E2D4'], accessories: ['glasses', 'badge_clip', null] },
  clinic_sales: { posterHair: 'curly', outfits: ['blazer', 'shirt'], colors: ['#D9786E', '#C27D70', '#B9716A'], accessories: ['badge_clip', 'watch', null] },
  nurse_assist: { posterHair: 'bob', outfits: ['shirt', 'turtleneck'], colors: ['#6D9485', '#7FA79B', '#5A857C'], accessories: ['badge_clip', null] },
  pr_admin: { posterHair: 'messy', outfits: ['knit', 'turtleneck'], colors: ['#D9A15A', '#537188', '#8E6B8A'], accessories: ['glasses', 'camera', null] },
});
const STAFF_BASE_ARCHETYPES = Object.freeze(['office_young', 'grad_late_night', 'sporty_casual', 'sales_pro']);

/**
 * Pure staff portrait: same id/role/name always gives the same face, and nothing is written to the save.
 * Gender comes only from the nameGender map. An unlisted name stays 'neutral': no lashes, earrings or facial hair.
 * Reads the client generator without changing it, so client spawns are unaffected.
 */
export function resolveStaffLook(staff, archetypesById, nameGender = {}) {
  const archMap = archetypesById && archetypesById.archetypes
    ? buildArchetypesById(archetypesById)
    : (archetypesById || {});
  const roleId = STAFF_ROLE_STYLE[staff?.roleId] ? staff.roleId : 'junior_doc';
  const name = String(staff?.name || '');
  const gender = normalizeGender(nameGender?.[name]);
  const seed = deriveSeed(0, `staff:${staff?.id || 'role'}:${roleId}:${name}`);
  const next = createPrng(seed);
  const archetype = archMap[pickFrom(STAFF_BASE_ARCHETYPES, next)] || null;
  const base = generateLookFromArchetype(archetype, seed, { gender: gender || 'm' });
  const style = STAFF_ROLE_STYLE[roleId];
  const look = {
    ...base,
    gender: gender || 'neutral',
    outfit: pickFrom(style.outfits, next, 'shirt'),
    outfitColor: pickFrom(style.colors, next, '#5A857C'),
    accessory: pickFrom(style.accessories, next, null),
    facialMark: 'none',
    festiveProp: null,
  };
  if (!gender) {
    // Hiring cards have no name yet, so each role keeps its own hair and the four posters differ
    look.hairStyle = pickFrom(['bob', 'curly', 'messy'], next, 'bob');
    if (!name) look.hairStyle = style.posterHair || look.hairStyle;
    look.brows = 'soft';
  }
  return look;
}
