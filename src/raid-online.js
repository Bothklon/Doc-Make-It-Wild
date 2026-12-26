/**
 * Async Online Imposter Raid client & offline Shareable Clinic Code helper.
 * - Uses native fetch against the existing Supabase project (no SDK, zero build step).
 * - Always fails gracefully when offline, signed out, or before SQL migration is run.
 * - Never logs tokens/passwords and clamps all untrusted remote data before use.
 */

import { CLOUD_CONFIG } from './cloud-config.js';
import { AUTH_STORAGE_KEY, CLOUD_TIMEOUT_MS } from './cloud-save.js';
import { getClinicName, MAX_CLINIC_NAME_LENGTH } from './engine.js';

export const RAID_CODE_PREFIX = 'DMIW-RAID1-';
export const MAX_RAID_CODE_CHARS = 1200;

const VALID_ROOMS = new Set([
  'reception', 'consult', 'inject_room', 'laser_room', 'surgery_room',
  'mask_room', 'whiten_room', 'lift_room', 'lounge', 'recovery_room',
  'hair_room', 'brow_room', 'lip_room',
]);
const VALID_DECOR = new Set([
  'neon_sign', 'promo_banner', 'golden_arch', 'red_carpet', 'lucky_tree', 'coffee_bar',
]);
const VALID_DEFENSES = new Set(['cctv_cam', 'guard_sunglass', 'watchdog_shiba']);
const VALID_DISGUISES = new Set(['consult_guest', 'delivery_rep', 'secret_reviewer']);
const VALID_PRANKS = new Set(['promo_sticker', 'flyer_pile', 'sign_switch', 'vip_whisper', 'troll_review']);

const BANNED_NAME_PATTERNS = [
  /ควย|หี|เย็ด|สัส|เหี้ย|มึง|กู|fuck|shit|porn|sex/i,
  /https?:\/\/|www\.|\.com|\.net|line\.me|@/i,
];

function getStore(custom) {
  if (custom) return custom;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function readJson(store, key) {
  try {
    const v = JSON.parse(store?.getItem(key) || 'null');
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

export function sanitizePublicClinicName(raw, fallback = 'คลินิกทำหน้ามันส์') {
  const cleaned = String(raw || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CLINIC_NAME_LENGTH);
  if (!cleaned) return fallback;
  if (BANNED_NAME_PATTERNS.some((re) => re.test(cleaned))) return fallback;
  return cleaned;
}

export function sanitizePublicTitle(raw, maxLen = 40) {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function clampInt(n, min, max, fallback = min) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

function countUnlockedFloors(main, fallback = 1) {
  if (!Array.isArray(main?.floors) || !main.floors.length) return fallback;
  const hasFlag = main.floors.some((f) => typeof f?.unlocked === 'boolean');
  const count = hasFlag ? main.floors.filter((f) => f?.unlocked).length : main.floors.length;
  return clampInt(count || 1, 1, 3, 1);
}

export function computeClinicTier(state) {
  const main = Array.isArray(state?.buildings)
    ? (state.buildings.find((b) => b.id === 'main_clinic') || state.buildings[0])
    : null;
  const floors = main ? countUnlockedFloors(main, 1) : clampInt(state?.building?.floors ?? 1, 1, 3, 1);
  if (floors >= 3) return 3;
  if (floors >= 2) return 2;
  return 1;
}

/**
 * Builds a compact, anti-tamper-clamped public snapshot of the player's clinic (~1 KB).
 */
export function buildClinicSnapshot(state, data = null) {
  const buildings = Array.isArray(state?.buildings) ? state.buildings : [];
  const main = buildings.find((b) => b.id === 'main_clinic') || buildings[0];
  const floors = main ? countUnlockedFloors(main, 1) : clampInt(state?.building?.floors ?? 1, 1, 3, 1);
  const unlockedBooths = buildings.filter((b) => b.unlocked || b.id === 'main_clinic').length;
  const booths = clampInt(unlockedBooths || state?.building?.booths || 1, 1, 3, 1);
  const tier = computeClinicTier(state);

  const rawRooms = [];
  for (const b of buildings) {
    if (!b.unlocked && b.id !== 'main_clinic') continue;
    for (const f of b.floors || []) {
      for (const s of f.slots || []) {
        if (s?.roomType) rawRooms.push(s.roomType);
      }
    }
  }
  const rooms = [...new Set(rawRooms.filter((r) => VALID_ROOMS.has(r)))].slice(0, 14);
  const rawDecor = Array.isArray(state?.decor?.equipped)
    ? state.decor.equipped
    : (Array.isArray(state?.decor?.active) ? state.decor.active : []);
  const decor = [...new Set(rawDecor.filter((d) => VALID_DECOR.has(d)))].slice(0, 6);
  const defenses = [...new Set((state?.raids?.defenses || []).filter((d) => VALID_DEFENSES.has(d)))].slice(0, 3);
  const staffCount = clampInt(Array.isArray(state?.staff) ? state.staff.length : 0, 0, 16, 0);
  const aliases = data?.raids?.safePublicAliases || ['คลินิกทำหน้ามันส์'];
  const fallbackName = aliases[0] || 'คลินิกทำหน้ามันส์';

  return {
    clinicName: sanitizePublicClinicName(getClinicName(state), fallbackName),
    clinicTitle: sanitizePublicTitle(state?.raids?.publicTitle || ''),
    tier,
    floors,
    booths,
    staffCount,
    rooms: rooms.length ? rooms : ['reception', 'inject_room'],
    decor,
    defenses,
    raidPoints: clampInt(state?.raids?.points ?? 0, 0, 999999, 0),
  };
}

/**
 * Clamps any untrusted remote or pasted target clinic object to safe game bounds.
 */
export function normalizeRaidTarget(raw, source = 'npc') {
  if (!raw || typeof raw !== 'object') return null;
  const floors = clampInt(raw.floors ?? 1, 1, 3, 1);
  const booths = clampInt(raw.booths ?? 1, 1, 3, 1);
  const tier = clampInt(raw.tier ?? floors, 1, 3, floors);
  const rooms = Array.isArray(raw.rooms)
    ? [...new Set(raw.rooms.filter((r) => VALID_ROOMS.has(r)))].slice(0, 14)
    : ['reception', 'inject_room'];
  const decor = Array.isArray(raw.decor)
    ? [...new Set(raw.decor.filter((d) => VALID_DECOR.has(d)))].slice(0, 6)
    : [];
  const defenses = Array.isArray(raw.defenses)
    ? [...new Set(raw.defenses.filter((d) => VALID_DEFENSES.has(d)))].slice(0, 3)
    : [];
  return {
    id: String(raw.user_id || raw.id || `target_${tier}_${floors}`).slice(0, 64),
    userId: raw.user_id ? String(raw.user_id).slice(0, 64) : null,
    source, // 'online' | 'code' | 'npc'
    clinicName: sanitizePublicClinicName(raw.clinic_name || raw.clinicName, 'คลินิกคู่แข่งประจำซอย'),
    clinicTitle: sanitizePublicTitle(raw.clinic_title || raw.clinicTitle || raw.title || '', 40),
    tagline: sanitizePublicTitle(raw.tagline || '', 120),
    tier,
    floors,
    booths,
    staffCount: clampInt(raw.staff_count ?? raw.staffCount ?? floors * 2, 0, 16, 2),
    rooms: rooms.length ? rooms : ['reception', 'inject_room'],
    decor,
    defenses,
    shieldUntil: raw.shield_until || null,
    raidPoints: clampInt(raw.raid_points ?? raw.raidPoints ?? 0, 0, 999999, 0),
  };
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const pad = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = pad + '='.repeat((4 - (pad.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a clinic snapshot into a compact offline Shareable Clinic Code.
 */
export function encodeClinicCode(snapshot) {
  const safe = normalizeRaidTarget(snapshot, 'code');
  if (!safe) return '';
  const compact = {
    v: 1,
    n: safe.clinicName,
    t: safe.clinicTitle,
    f: safe.floors,
    b: safe.booths,
    s: safe.staffCount,
    r: safe.rooms,
    d: safe.decor,
    df: safe.defenses,
    p: safe.raidPoints,
  };
  return `${RAID_CODE_PREFIX}${toBase64Url(JSON.stringify(compact))}`;
}

/**
 * Decodes a pasted Shareable Clinic Code into a normalized raid target.
 */
export function decodeClinicCode(rawCode) {
  const trimmed = String(rawCode || '').trim();
  if (!trimmed || trimmed.length > MAX_RAID_CODE_CHARS || !trimmed.startsWith(RAID_CODE_PREFIX)) {
    return { ok: false, error: 'รูปแบบรหัสคลินิกไม่ถูกต้อง (ต้องขึ้นต้นด้วย DMIW-RAID1-)' };
  }
  try {
    const parsed = JSON.parse(fromBase64Url(trimmed.slice(RAID_CODE_PREFIX.length)));
    if (!parsed || parsed.v !== 1) return { ok: false, error: 'รหัสคลินิกนี้ไม่รองรับเวอร์ชันปัจจุบัน' };
    const target = normalizeRaidTarget({
      id: `code_${toBase64Url(parsed.n || 'friend').slice(0, 12)}`,
      clinicName: parsed.n,
      clinicTitle: parsed.t,
      floors: parsed.f,
      booths: parsed.b,
      staffCount: parsed.s,
      rooms: parsed.r,
      decor: parsed.d,
      defenses: parsed.df,
      raidPoints: parsed.p,
    }, 'code');
    if (!target) return { ok: false, error: 'อ่านข้อมูลคลินิกจากรหัสไม่สำเร็จ' };
    return { ok: true, target };
  } catch {
    return { ok: false, error: 'รหัสคลินิกเสียหายหรือคัดลอกมาไม่ครบ' };
  }
}

function classifyHttpError(status, text) {
  const s = String(text || '');
  if (status === 404 || /PGRST205|42P01|does not exist|Could not find the/i.test(s)) return 'SETUP_NEEDED';
  if (status === 403 && /42501|permission denied/i.test(s)) return 'SETUP_NEEDED';
  if (status === 401) return 'SESSION_EXPIRED';
  if (status === 403) return 'PERMISSION_DENIED';
  if (status === 429) return 'RATE';
  return 'SERVER';
}

function writeJson(store, key, value) {
  try {
    if (value) store?.setItem(key, JSON.stringify(value));
    else store?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function parseSessionPayload(payload, nowMs) {
  const src = payload?.session || payload;
  const user = src?.user || payload?.user;
  if (typeof src?.access_token !== 'string' || typeof user?.id !== 'string') return null;
  const at = Number(src.expires_at);
  return {
    accessToken: src.access_token,
    refreshToken: String(src.refresh_token || ''),
    userId: user.id,
    email: String(user.email || ''),
    expiresAt: at > 0 ? at * 1000 : nowMs + (Number(src.expires_in) || 3600) * 1000,
  };
}

export function createRaidOnlineClient({ config = CLOUD_CONFIG, storage = null, fetchImpl = null, timeoutMs = CLOUD_TIMEOUT_MS, now = Date.now } = {}) {
  const store = getStore(storage);
  const base = String(config?.url || '').replace(/\/+$/, '');
  const enabled = Boolean(config?.enabled && base && config?.publishableKey);
  let refreshing = null;

  const getSession = () => {
    const s = readJson(store, AUTH_STORAGE_KEY);
    return s && s.accessToken && s.userId ? s : null;
  };
  const setSession = (s) => writeJson(store, AUTH_STORAGE_KEY, s);

  async function rawFetch(path, { method = 'GET', token = '', body = null, prefer = '' } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers = {
        apikey: config.publishableKey,
        Accept: 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (prefer) headers.Prefer = prefer;
      const init = { method, headers, signal: ctrl.signal };
      if (body !== null) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
      const res = await (fetchImpl || fetch)(`${base}${path}`, init);
      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch {}
      return { ok: res.ok, status: res.status, text, data: json };
    } catch {
      return { ok: false, status: 0, text: '', data: null };
    } finally {
      clearTimeout(timer);
    }
  }

  async function doRefresh(old) {
    if (!old?.refreshToken) return { ok: false, code: 'SESSION_EXPIRED', status: 401 };
    const res = await rawFetch('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: old.refreshToken },
    });
    if (res.ok) {
      const next = parseSessionPayload(res.data, now());
      if (next) {
        setSession(next);
        return { ok: true, session: next };
      }
      return { ok: false, code: 'SERVER', status: res.status };
    }
    if (res.status === 0 || res.status >= 500) return { ok: false, code: res.status === 0 ? 'NETWORK' : 'SERVER', status: res.status };
    const current = getSession();
    if (current && current.refreshToken !== old.refreshToken) return { ok: true, session: current };
    setSession(null);
    return { ok: false, code: 'SESSION_EXPIRED', status: res.status };
  }

  function refreshSession(old) {
    if (!refreshing) refreshing = doRefresh(old).finally(() => { refreshing = null; });
    return refreshing;
  }

  async function request(path, { method = 'GET', body = null, prefer = '' } = {}) {
    if (!enabled) return { ok: false, code: 'OFF', status: 0 };
    let session = getSession();
    if (!session) return { ok: false, code: 'SIGNED_OUT', status: 0 };

    if (session.refreshToken && Number(session.expiresAt) > 0 && session.expiresAt - now() < 60000) {
      const ref = await refreshSession(session);
      if (!ref.ok) return ref;
      session = ref.session;
    }

    let res = await rawFetch(path, { method, token: session.accessToken, body, prefer });
    if (!res.ok && res.status === 401 && session.refreshToken) {
      const ref = await refreshSession(session);
      if (!ref.ok) return ref;
      session = ref.session;
      res = await rawFetch(path, { method, token: session.accessToken, body, prefer });
    }

    if (res.ok) return { ok: true, data: res.data, userId: session.userId };
    if (res.status === 0) return { ok: false, code: 'NETWORK', status: 0 };
    return { ok: false, code: classifyHttpError(res.status, res.text), status: res.status };
  }

  return {
    isEnabled: () => enabled,
    getSession,

    /** Uploads/updates the player's public clinic snapshot (opt-in). */
    async publishSnapshot(snapshot, optIn = true) {
      const session = getSession();
      if (!session) return { ok: false, code: 'SIGNED_OUT' };
      const safe = normalizeRaidTarget(snapshot, 'online');
      if (!safe) return { ok: false, code: 'INVALID' };
      return request('/rest/v1/dmiw_clinic_snapshots?on_conflict=user_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          user_id: session.userId,
          game_id: config.gameId || 'doc-make-it-wild',
          clinic_name: safe.clinicName,
          clinic_title: safe.clinicTitle,
          tier: safe.tier,
          floors: safe.floors,
          booths: safe.booths,
          staff_count: safe.staffCount,
          rooms: safe.rooms,
          decor: safe.decor,
          defenses: safe.defenses,
          opt_in: Boolean(optIn),
          raid_points: safe.raidPoints,
          updated_at: new Date(now()).toISOString(),
        },
      });
    },

    /** Fetches online rival clinics matched to the player's tier (+/- 1 floor). */
    async fetchTargets(tier = 1, limit = 6) {
      const session = getSession();
      if (!session) return { ok: false, code: 'SIGNED_OUT', targets: [] };
      const minT = Math.max(1, clampInt(tier, 1, 3, 1) - 1);
      const maxT = Math.min(3, clampInt(tier, 1, 3, 1) + 1);
      const nowIso = encodeURIComponent(new Date(now()).toISOString());
      const q = `/rest/v1/dmiw_clinic_snapshots?opt_in=eq.true&user_id=neq.${encodeURIComponent(session.userId)}&tier=gte.${minT}&tier=lte.${maxT}&shield_until=lte.${nowIso}&order=updated_at.desc&limit=${clampInt(limit, 1, 12, 6)}`;
      const res = await request(q);
      if (!res.ok) return { ...res, targets: [] };
      const list = (Array.isArray(res.data) ? res.data : [])
        .map((row) => normalizeRaidTarget(row, 'online'))
        .filter(Boolean);
      return { ok: true, targets: list };
    },

    /** Submits a completed raid against an online player via server-enforced RPC. */
    async submitRaid({ targetUserId, attackerClinicName, attackerTitle = '', disguiseId, prankId, caught = false, revengeOf = null }) {
      if (!targetUserId || !VALID_DISGUISES.has(disguiseId) || !VALID_PRANKS.has(prankId)) {
        return { ok: false, code: 'INVALID' };
      }
      const res = await request('/rest/v1/rpc/submit_dmiw_raid', {
        method: 'POST',
        body: {
          p_target_user_id: targetUserId,
          p_attacker_clinic_name: sanitizePublicClinicName(attackerClinicName),
          p_attacker_title: sanitizePublicTitle(attackerTitle),
          p_disguise_id: disguiseId,
          p_prank_id: prankId,
          p_caught: Boolean(caught),
          p_revenge_of: revengeOf || null,
        },
      });
      if (!res.ok) return res;
      if (res.data && res.data.ok === false) {
        return { ok: false, code: res.data.code || 'REJECTED', shieldUntil: res.data.shieldUntil || null };
      }
      return { ok: true, raidId: res.data?.raidId || null };
    },

    /** Fetches recent raids against the player's own clinic (for CCTV alerts & cleaning). */
    async fetchInbox(limit = 10) {
      const session = getSession();
      if (!session) return { ok: false, code: 'SIGNED_OUT', items: [] };
      const q = `/rest/v1/dmiw_raid_inbox?target_user_id=eq.${encodeURIComponent(session.userId)}&order=created_at.desc&limit=${clampInt(limit, 1, 15, 10)}`;
      const res = await request(q);
      if (!res.ok) return { ...res, items: [] };
      const items = (Array.isArray(res.data) ? res.data : []).map((row) => ({
        id: String(row.id || ''),
        attackerUserId: String(row.attacker_user_id || ''),
        attackerClinicName: sanitizePublicClinicName(row.attacker_clinic_name, 'คลินิกลึกลับ'),
        attackerTitle: sanitizePublicTitle(row.attacker_title || ''),
        disguiseId: VALID_DISGUISES.has(row.disguise_id) ? row.disguise_id : 'consult_guest',
        prankId: VALID_PRANKS.has(row.prank_id) ? row.prank_id : 'promo_sticker',
        caught: Boolean(row.caught),
        revengeOf: row.revenge_of || null,
        seen: Boolean(row.seen),
        cleaned: Boolean(row.cleaned),
        createdAt: row.created_at || null,
      }));
      return { ok: true, items };
    },

    /** Marks an inbox prank as cleaned/seen on the server. */
    async markInboxCleaned(raidId) {
      if (!raidId) return { ok: false, code: 'INVALID' };
      return request(`/rest/v1/dmiw_raid_inbox?id=eq.${encodeURIComponent(raidId)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { seen: true, cleaned: true },
      });
    },
  };
}
