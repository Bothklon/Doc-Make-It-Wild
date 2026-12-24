/**
 * Cloud save (native fetch, no SDK). The game always works without it: the save on this device comes first.
 * Rule: a cloud save is never overwritten unless this device last read or wrote exactly that version.
 * Never logs passwords or tokens.
 */

import { CLOUD_CONFIG } from './cloud-config.js';
import { GAME_VERSION, getClinicName } from './engine.js';
import { exportSaveCode, importSaveCode } from './save.js';

export const AUTH_STORAGE_KEY = 'bothklon_auth_v1'; // shared with the other Bothklon games on this site
export const CLOUD_MARK_KEY = 'dmiw_cloud_v1';
export const CLOUD_TIMEOUT_MS = 9000;
export const KEEPALIVE_MAX_BYTES = 60000;
export const DAY_SYNC_GAP_MS = 90000;
export const HIDE_SYNC_GAP_MS = 30000;
export const MANUAL_SYNC_GAP_MS = 10000;
export const RECHECK_GAP_MS = 60000;

const MSG = {
  OFF: 'ยังไม่เปิดเซฟออนไลน์ เล่นและบันทึกในเครื่องได้ตามปกติ',
  SIGNED_OUT: 'ยังไม่ได้เข้าสู่ระบบ',
  SESSION_EXPIRED: 'หมดเวลาเข้าสู่ระบบ เข้าสู่ระบบใหม่อีกครั้ง เซฟในเครื่องยังอยู่ครบ',
  NETWORK: 'ต่อเน็ตไม่ได้ตอนนี้ เซฟในเครื่องยังอยู่ครบ',
  SERVER: 'เซิร์ฟเวอร์ขัดข้องชั่วคราว เซฟในเครื่องยังอยู่ครบ',
  REJECTED: 'เซิร์ฟเวอร์ยังไม่รับเซฟของเกมนี้ เซฟในเครื่องยังอยู่ครบ',
  RATE: 'กดถี่เกินไป รอสักครู่แล้วลองใหม่',
  LOGIN: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  TAKEN: 'อีเมลนี้มีบัญชีแล้ว กดเข้าสู่ระบบได้เลย',
  UNCONFIRMED: 'ยังไม่ได้ยืนยันอีเมล เปิดกล่องจดหมายแล้วกดลิงก์ก่อน',
  EMAIL: 'รูปแบบอีเมลไม่ถูกต้อง',
  PASSWORD: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
  TOO_LARGE: 'เซฟใหญ่เกินกว่าที่คลาวด์รับได้ ใช้รหัสย้ายเครื่องแทนก่อน',
  CONFLICT: 'เซฟบนคลาวด์ไม่ตรงกับเครื่องนี้ เลือกก่อนว่าจะเล่นอันไหนต่อ',
  UNKNOWN: 'เซฟออนไลน์ใช้ไม่ได้ตอนนี้ เซฟในเครื่องยังอยู่ครบ',
};

const fail = (code) => ({ ok: false, code, error: MSG[code] || MSG.UNKNOWN });

function getStore(custom) {
  if (custom) return custom;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function readJson(store, key) {
  try {
    const value = JSON.parse(store?.getItem(key) || 'null');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

function writeJson(store, key, value) {
  try {
    if (value) store.setItem(key, JSON.stringify(value));
    else store.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function isCloudEnabled(config = CLOUD_CONFIG) {
  return Boolean(config.enabled && /^https:\/\//i.test(config.url || '') && config.publishableKey);
}

export function errorCodeOf(status, raw) {
  const s = String(raw || '').toLowerCase();
  if (status === 0) return 'NETWORK';
  if (status === 429 || s.includes('rate limit')) return 'RATE';
  if (s.includes('invalid login') || s.includes('invalid_credentials')) return 'LOGIN';
  if (s.includes('not confirmed') || s.includes('email_not_confirmed')) return 'UNCONFIRMED';
  if (s.includes('already registered') || s.includes('already been registered') || s.includes('user_already_exists')) return 'TAKEN';
  if (s.includes('weak_password') || s.includes('password should be')) return 'PASSWORD';
  if (s.includes('validate email') || s.includes('email_address_invalid')) return 'EMAIL';
  if (status === 401) return 'SESSION_EXPIRED';
  if (status === 409) return 'CONFLICT';
  if (status >= 500) return 'SERVER';
  if (status === 403 || s.includes('23514') || s.includes('42501') || s.includes('22001')) return 'REJECTED';
  return 'UNKNOWN';
}

/** Short fingerprint, to recognise a save this device sent earlier. */
export function hashCode(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${text.length.toString(36)}`;
}

export function buildCloudMeta(state) {
  return {
    name: getClinicName(state),
    day: Math.max(1, Math.floor(Number(state?.day) || 1)),
    week: Math.max(1, Math.floor(Number(state?.week) || 1)),
    cash: Math.round(Number(state?.cash) || 0),
  };
}

function isNewerVersion(a, b) {
  const pa = String(a || '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}

/** Opens a cloud row. state is null when the row cannot be read or was made by a newer game. */
export function readCloudRecord(record, data = null) {
  const newer = isNewerVersion(record.app_version, GAME_VERSION);
  const opened = newer ? null : importSaveCode(record.save_code, data);
  const state = opened?.ok ? opened.state : null;
  return {
    state,
    newer,
    updatedAt: String(record.updated_at || ''),
    meta: state ? buildCloudMeta(state) : {
      name: String(record.dorm_name || ''),
      day: null,
      week: Math.max(1, Math.floor(Number(record.save_week) || 1)),
      cash: Math.round(Number(record.cash) || 0),
    },
  };
}

function parseSession(payload, nowMs) {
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

/** Talks to the server. Every call resolves, none throws. */
export function createCloudApi({ config = CLOUD_CONFIG, storage = null, fetchImpl = null, now = Date.now, timeoutMs = CLOUD_TIMEOUT_MS } = {}) {
  const base = String(config.url || '').replace(/\/+$/, '');
  const store = getStore(storage);
  let refreshing = null;

  const getSession = () => {
    const s = readJson(store, AUTH_STORAGE_KEY);
    return s && s.accessToken && s.userId ? s : null;
  };
  const setSession = (s) => writeJson(store, AUTH_STORAGE_KEY, s);

  async function request(path, { method = 'GET', token = '', body = null, prefer = '', keepalive = false } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers = { apikey: config.publishableKey, Accept: 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (prefer) headers.Prefer = prefer;
      const init = { method, headers, signal: ctrl.signal };
      if (body) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
        init.keepalive = keepalive && new TextEncoder().encode(init.body).length < KEEPALIVE_MAX_BYTES;
      }
      const res = await (fetchImpl || fetch)(`${base}${path}`, init);
      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch {}
      if (res.ok) return { ok: true, data: json };
      return { ...fail(errorCodeOf(res.status, text)), status: res.status };
    } catch {
      return { ...fail('NETWORK'), status: 0 };
    } finally {
      clearTimeout(timer);
    }
  }

  async function authWithPassword(path, email, password) {
    const mail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail('EMAIL');
    if (String(password || '').length < 6) return fail('PASSWORD');
    const res = await request(path, { method: 'POST', body: { email: mail, password } });
    if (!res.ok) return res;
    const session = parseSession(res.data, now());
    if (!session) return fail('UNCONFIRMED');
    setSession(session);
    return { ok: true, session };
  }

  async function doRefresh(old) {
    const res = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: old.refreshToken } });
    if (res.ok) {
      const session = parseSession(res.data, now());
      if (session) {
        setSession(session);
        return { ok: true, session };
      }
      return fail('SERVER');
    }
    if (res.status !== 400 && res.status !== 401 && res.status !== 403) return res; // no net: stay signed in
    const current = getSession();
    // Another tab or game may have refreshed first.
    if (current && current.refreshToken !== old.refreshToken) return { ok: true, session: current };
    setSession(null);
    return fail('SESSION_EXPIRED');
  }

  function refresh(old) {
    if (!refreshing) refreshing = doRefresh(old).finally(() => { refreshing = null; });
    return refreshing;
  }

  async function authed(build) {
    let session = getSession();
    if (!session) return fail('SIGNED_OUT');
    const userId = session.userId;
    if (session.expiresAt - now() < 60000) {
      const r = await refresh(session);
      if (!r.ok) return r;
      session = r.session;
    }
    if (session.userId !== userId) return fail('CONFLICT');
    let res = await request(...build(session));
    if (!res.ok && res.status === 401) {
      const r = await refresh(session);
      if (!r.ok) return r;
      if (r.session.userId !== userId) return fail('CONFLICT');
      res = await request(...build(r.session));
    }
    return res;
  }

  const rowOf = (userId) => `/rest/v1/game_saves?user_id=eq.${encodeURIComponent(userId)}&game_id=eq.${encodeURIComponent(config.gameId)}`;
  const bodyOf = (code, meta) => ({
    save_code: code,
    app_version: GAME_VERSION,
    save_year: 1,
    save_week: meta.week,
    dorm_name: meta.name,
    cash: meta.cash,
  });

  return {
    getSession,
    signIn: (email, password) => authWithPassword('/auth/v1/token?grant_type=password', email, password),
    signUp: (email, password) => authWithPassword('/auth/v1/signup', email, password),
    /** Signs out this browser only. Other devices stay signed in. */
    async signOut() {
      const s = getSession();
      setSession(null);
      if (s) await request('/auth/v1/logout?scope=local', { method: 'POST', token: s.accessToken });
    },
    async fetchSave() {
      const res = await authed((s) => [`${rowOf(s.userId)}&select=save_code,app_version,save_week,dorm_name,cash,updated_at&limit=1`, { token: s.accessToken }]);
      if (!res.ok) return res;
      const row = Array.isArray(res.data) ? res.data[0] : null;
      return { ok: true, record: row?.save_code ? row : null };
    },
    /** First upload. Fails with CONFLICT when a row is already there. */
    async insertSave(code, meta) {
      const res = await authed((s) => ['/rest/v1/game_saves?select=updated_at', {
        method: 'POST',
        token: s.accessToken,
        prefer: 'return=representation',
        body: { user_id: s.userId, game_id: config.gameId, ...bodyOf(code, meta) },
      }]);
      if (!res.ok) return res;
      return res.data?.[0] ? { ok: true, updatedAt: res.data[0].updated_at } : fail('SERVER');
    },
    /** Replaces the row only when it is still the version we know. */
    async updateSave(code, meta, knownUpdatedAt, keepalive = false) {
      const res = await authed((s) => [`${rowOf(s.userId)}&updated_at=eq.${encodeURIComponent(knownUpdatedAt)}&select=updated_at`, {
        method: 'PATCH',
        token: s.accessToken,
        prefer: 'return=representation',
        keepalive,
        body: bodyOf(code, meta),
      }]);
      if (!res.ok) return res;
      return res.data?.[0] ? { ok: true, updatedAt: res.data[0].updated_at } : fail('CONFLICT');
    },
    deleteSave: () => authed((s) => [rowOf(s.userId), { method: 'DELETE', token: s.accessToken }]),
  };
}

/**
 * Keeps one game in step with the cloud.
 * phase: off | signed_out | checking | empty | synced | conflict | error
 * getLocal() returns { state, hasSave }.
 */
export function createCloudSync({ getLocal, data = null, api = null, storage = null, config = CLOUD_CONFIG, now = Date.now, trustLocal = true, onChange = () => {} }) {
  const enabled = isCloudEnabled(config);
  const client = api || createCloudApi({ config, storage, now });
  const store = getStore(storage);
  let trusted = trustLocal;
  let phase = !enabled ? 'off' : client.getSession() ? 'checking' : 'signed_out';
  let cloud = null; // opened row while the player must choose
  let error = '';
  let busy = false;
  let dirty = false;
  let lastTry = -Infinity;
  let lastCheck = -Infinity;
  let mark = readJson(store, CLOUD_MARK_KEY); // { userId, updatedAt, hash, sent, auto }

  const set = (next, err = '') => { phase = next; error = err; onChange(); };
  const setMark = (m) => { mark = m; writeJson(store, CLOUD_MARK_KEY, m); };
  const userId = () => client.getSession()?.userId || '';

  function adopt(updatedAt, hash) {
    setMark({ userId: userId(), updatedAt, hash, auto: true });
    cloud = null;
    trusted = true;
  }

  /** One job at a time. */
  async function run(job) {
    if (!enabled) return fail('OFF');
    if (busy) return { ok: false, code: 'BUSY', error: '' };
    busy = true;
    onChange();
    try { return await job(); } finally { busy = false; onChange(); }
  }

  function failed(res) {
    if (res.code === 'SESSION_EXPIRED' || res.code === 'SIGNED_OUT') set('signed_out', res.code === 'SIGNED_OUT' ? '' : res.error);
    else set(phase === 'checking' ? 'error' : phase, res.error);
    return res;
  }

  async function check() {
    lastCheck = now();
    if (!client.getSession()) { set('signed_out'); return fail('SIGNED_OUT'); }
    const res = await client.fetchSave();
    if (!res.ok) return failed(res);
    const uid = userId();
    const mine = mark && mark.userId === uid ? mark : null;
    if (!res.record) {
      setMark(mine?.auto && !mine.updatedAt ? mine : null);
      cloud = null;
      set('empty');
      return { ok: true };
    }
    const local = getLocal();
    const code = exportSaveCode(local.state);
    const hash = hashCode(res.record.save_code);
    const opened = readCloudRecord(res.record, data);
    const known = mine && ((mine.updatedAt === opened.updatedAt && mine.hash === hash) || (Array.isArray(mine.sent) && mine.sent.includes(hash)));
    // A device that went back in time (lost or restored save) must ask, even when it knows the row.
    const behind = !local.hasSave || (opened.meta.day ?? 0) > buildCloudMeta(local.state).day;
    if (res.record.save_code === code || (known && trusted && !behind && !opened.newer)) {
      adopt(opened.updatedAt, hash);
      dirty = res.record.save_code !== code;
      set('synced');
      return { ok: true };
    }
    // Nothing played here since the last sync, so the other device is simply ahead.
    const untouched = Boolean(mine?.hash && mine.hash === hashCode(code));
    cloud = { ...opened, hash, recommended: !local.hasSave || untouched ? 'cloud' : '' };
    set('conflict');
    return { ok: true, conflict: true };
  }

  async function push({ keepalive = false, over = null } = {}) {
    lastTry = now();
    const { state } = getLocal();
    const code = exportSaveCode(state);
    if (code.length > config.maxSaveChars) return failed(fail('TOO_LARGE'));
    const hash = hashCode(code);
    const known = over || mark?.updatedAt || '';
    if (!over && mark && mark.userId !== userId()) return check();
    dirty = false; // anything saved while this is on the way sets it again
    // Remember what is on its way: the answer can get lost when the page closes.
    if (!over) setMark({ ...(mark || {}), userId: userId(), auto: true, sent: [...(Array.isArray(mark?.sent) ? mark.sent : []), hash].slice(-3) });
    const res = known
      ? await client.updateSave(code, buildCloudMeta(state), known, keepalive)
      : await client.insertSave(code, buildCloudMeta(state));
    if (res.ok) {
      adopt(res.updatedAt, hash);
      set('synced');
      return { ok: true };
    }
    dirty = true;
    if (res.code === 'CONFLICT') return check();
    return failed(res);
  }

  const canPush = () => phase === 'synced' || (phase === 'empty' && mark?.auto);

  async function auto(gap, options) {
    if (!enabled || busy || now() - lastTry < gap) return;
    if (phase === 'error') {
      lastTry = now();
      await run(check);
      return;
    }
    if (canPush() && dirty && getLocal().hasSave) await run(() => push(options));
  }

  async function enter(method, email, password) {
    return run(async () => {
      const res = await client[method](email, password);
      if (!res.ok) { set('signed_out', res.error); return res; }
      const otherPlayer = Boolean(mark && mark.userId !== res.session.userId); // do not hand this game to another account
      phase = 'checking';
      const checked = await check();
      if (checked.ok && phase === 'empty' && !otherPlayer) {
        setMark({ userId: res.session.userId, auto: true });
        if (getLocal().hasSave) return push();
      }
      return checked;
    });
  }

  return {
    get: () => ({ phase, busy, dirty, error, cloud, savedAt: mark?.updatedAt || '', email: client.getSession()?.email || '' }),
    start: () => (phase === 'checking' ? run(check) : Promise.resolve()),
    signIn: (email, password) => enter('signIn', email, password),
    signUp: (email, password) => enter('signUp', email, password),
    signOut: () => run(async () => {
      await client.signOut();
      cloud = null;
      set('signed_out');
      return { ok: true };
    }),
    /** The local save changed. */
    touch() { dirty = true; },
    onNewDay: () => auto(DAY_SYNC_GAP_MS),
    onHide: () => auto(HIDE_SYNC_GAP_MS, { keepalive: true }),
    async onShow() {
      if (!enabled) return;
      if (!client.getSession()) {
        if (phase !== 'signed_out' && !busy) { cloud = null; set('signed_out'); }
      } else if (phase === 'signed_out' || now() - lastCheck > RECHECK_GAP_MS) {
        if (phase === 'signed_out') phase = 'checking';
        await run(check);
      }
    },
    /** Button: sends what is new here, or looks for news from another device. */
    syncNow() {
      if (now() - lastTry < MANUAL_SYNC_GAP_MS) return Promise.resolve(fail('RATE'));
      return run(() => {
        if (phase === 'empty' || (phase === 'synced' && dirty)) return push();
        lastTry = now();
        return check();
      });
    },
    /** The player keeps the save on this device and replaces the cloud version shown to them. */
    keepLocal: () => (phase === 'conflict' && cloud && !cloud.newer
      ? run(() => push({ over: cloud.updatedAt }))
      : Promise.resolve(fail('CONFLICT'))),
    /** The player takes the cloud save. apply(state) puts it in the game and saves it here. */
    takeCloud(apply) {
      if (busy || phase !== 'conflict' || !cloud?.state) return false;
      const { state, updatedAt, hash } = cloud;
      apply(state);
      adopt(updatedAt, hash);
      dirty = false;
      set('synced');
      return true;
    },
    deleteCloud: () => run(async () => {
      const res = await client.deleteSave();
      if (!res.ok) return failed(res);
      setMark(null);
      cloud = null;
      set('empty');
      return { ok: true };
    }),
    /** After a reset or an imported code: this is another game now, so the cloud must not follow by itself. */
    async forget() {
      setMark(null);
      trusted = false;
      if (phase === 'synced' || phase === 'conflict' || phase === 'empty') {
        phase = 'checking';
        while (busy) await new Promise((r) => { setTimeout(r, 50); });
        setMark(null);
        await run(check);
      }
    },
  };
}
