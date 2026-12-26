import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDataInNode } from '../src/data-store.js';
import { createInitialState, startConsult, pitchCourse, selectCabinetLoadout, completeProcedure } from '../src/engine.js';
import { normalizeState, serializeState, MAX_SAVE_BYTES } from '../src/save.js';
import { AUTH_STORAGE_KEY } from '../src/cloud-save.js';
import {
  MAX_RAIDS_PER_DAY,
  buyRaidDefense,
  canRaidTarget,
  computeDefenseCatchBonus,
  computeDetectionChance,
  computeRaidRewardPreview,
  ensureRaidState,
  finalizeRaidOutcome,
  getMatchedNpcTargets,
  mergeOnlineInbox,
  resolveRaidExcuse,
  rollRaidDetection,
  tapCleanPendingPrank,
} from '../src/raid-engine.js';
import {
  buildClinicSnapshot,
  createRaidOnlineClient,
  decodeClinicCode,
  encodeClinicCode,
  normalizeRaidTarget,
  sanitizePublicClinicName,
} from '../src/raid-online.js';

const data = await loadDataInNode();

test('raids.json loads with complete valid schema', () => {
  assert.ok(data.raids, 'data.raids must load');
  assert.equal(data.raids.disguises.length, 3);
  assert.equal(data.raids.pranks.length, 5);
  assert.equal(data.raids.defenses.length, 3);
  assert.equal(data.raids.excuses.length, 6);
  assert.equal(data.raids.npcTargets.length, 6);
  assert.equal(data.raids.titles.length, 3);
  assert.ok(data.raids.safePublicAliases.length >= 6);
});

test('old save without raids field upgrades cleanly and stays under 60KB', () => {
  const legacy = createInitialState(20261226, data);
  delete legacy.raids;
  const normalized = normalizeState(legacy);
  assert.ok(normalized.raids, 'raids initialized on legacy save');
  assert.equal(normalized.raids.dailyCount, 0);
  assert.equal(normalized.raids.points, 0);
  assert.equal(normalized.raids.optIn, true);
  const raw = serializeState(normalized);
  assert.ok(Buffer.byteLength(raw, 'utf8') < MAX_SAVE_BYTES);
});

test('Shareable Clinic Code encodes, decodes, and clamps tampered data', () => {
  const state = createInitialState(20261226, data);
  state.clinicName = 'คลินิกทำหน้ามันส์';
  ensureRaidState(state).defenses.push('cctv_cam');
  const snap = buildClinicSnapshot(state, data);
  const code = encodeClinicCode(snap);
  assert.ok(code.startsWith('DMIW-RAID1-'));

  const decoded = decodeClinicCode(code);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.target.clinicName, 'คลินิกทำหน้ามันส์');
  assert.deepEqual(decoded.target.defenses, ['cctv_cam']);

  // Bad code rejected
  assert.equal(decodeClinicCode('BAD-CODE').ok, false);

  // Tampered remote values clamped; full Thai tagline (>40 chars) preserved
  const longTag = 'เน้นดึงตึงด้วยเทปใสราคาเบา ยังไม่มีระบบป้องกัน';
  const clamped = normalizeRaidTarget({
    clinicName: 'https://spam.com',
    tagline: longTag,
    floors: 99,
    booths: 50,
    staffCount: 999,
    defenses: ['cctv_cam', 'invalid_hack'],
  }, 'online');
  assert.equal(clamped.floors, 3);
  assert.equal(clamped.booths, 3);
  assert.equal(clamped.staffCount, 16);
  assert.deepEqual(clamped.defenses, ['cctv_cam']);
  assert.equal(clamped.clinicName, 'คลินิกคู่แข่งประจำซอย');
  assert.equal(clamped.tagline, longTag);
  assert.equal(sanitizePublicClinicName('คลินิกดี ๆ'), 'คลินิกดี ๆ');
});

test('raid loop enforces daily cap, target cooldown, defense purchase, and prank cleaning', () => {
  const state = createInitialState(20261226, data);
  state.cash = 25000;
  const targets = getMatchedNpcTargets(state, data);
  assert.ok(targets.length >= 2);

  // Buy defense
  const buy = buyRaidDefense(state, data, 'cctv_cam');
  assert.equal(buy.ok, true);
  assert.ok(state.raids.defenses.includes('cctv_cam'));

  // Detection chance rises with target defenses
  const disguise = data.raids.disguises[0];
  const baseDetect = computeDetectionChance(disguise, { defenses: [] }, data);
  const guardedDetect = computeDetectionChance(disguise, { defenses: ['cctv_cam', 'guard_sunglass'] }, data);
  assert.ok(guardedDetect > baseDetect);

  // Deterministic roll + excuse + finalize
  const roll = rollRaidDetection(state, data, disguise.id, targets[0]);
  assert.equal(typeof roll.detected, 'boolean');
  const excRes = resolveRaidExcuse(state, data.raids.excuses[0], 'a');
  assert.equal(typeof excRes.escaped, 'boolean');

  // 3 raids/day cap & same-target block
  for (let i = 0; i < MAX_RAIDS_PER_DAY; i += 1) {
    const t = { id: `npc_${i}`, clinicName: `ร้าน ${i}` };
    assert.equal(canRaidTarget(state, t.id).ok, true);
    finalizeRaidOutcome(state, data, { target: t, disguiseId: 'consult_guest', prankId: 'promo_sticker', caught: false });
    assert.equal(canRaidTarget(state, t.id).ok, false);
  }
  assert.equal(canRaidTarget(state, 'npc_new').ok, false);

  // Merge online inbox & tap to clean in 2-3 taps
  const added = mergeOnlineInbox(state, data, [{
    id: 'raid-uuid-1',
    attackerUserId: 'user-other',
    attackerClinicName: 'คลินิกคู่แข่งสุดป่วน',
    disguiseId: 'delivery_rep',
    prankId: 'promo_sticker',
    caught: false,
    cleaned: false,
  }]);
  assert.equal(added.length, 1);
  assert.equal(state.raids.pendingPranks.length, 1);
  const pId = state.raids.pendingPranks[0].id;
  const t1 = tapCleanPendingPrank(state, data, pId);
  assert.equal(t1.ok, true);
  let cleaned = t1.done;
  let guard = 0;
  while (!cleaned && guard < 5) {
    cleaned = tapCleanPendingPrank(state, data, pId).done;
    guard += 1;
  }
  assert.equal(cleaned, true);
  assert.equal(state.raids.pendingPranks.length, 0);
});

test('Async Online client handles Supabase REST/RPC and graceful SETUP_NEEDED fallback', async () => {
  const mem = new Map();
  mem.set(AUTH_STORAGE_KEY, JSON.stringify({ userId: 'u-me', accessToken: 'tok-123' }));
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
  };

  // 1. Setup needed (404 / PGRST205 before SQL migration)
  const clientNotSetup = createRaidOnlineClient({
    storage,
    fetchImpl: async () => ({
      ok: false,
      status: 404,
      text: async () => JSON.stringify({ code: 'PGRST205', message: 'Could not find the table' }),
    }),
  });
  const resSetup = await clientNotSetup.fetchTargets(1, 6);
  assert.equal(resSetup.ok, false);
  assert.equal(resSetup.code, 'SETUP_NEEDED');

  // 2. Live online flow
  const calls = [];
  const clientLive = createRaidOnlineClient({
    storage,
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method });
      if (url.includes('/rest/v1/dmiw_clinic_snapshots') && init.method === 'GET') {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify([{
            user_id: 'u-rival-1',
            clinic_name: 'คลินิกเพื่อนบ้าน',
            tier: 1,
            floors: 1,
            booths: 1,
            rooms: ['reception', 'inject_room'],
            decor: ['neon_sign'],
            defenses: ['cctv_cam'],
          }]),
        };
      }
      if (url.includes('/rest/v1/rpc/submit_dmiw_raid')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ ok: true, raidId: 'r-999' }),
        };
      }
      return { ok: true, status: 200, text: async () => '[]' };
    },
  });

  const targets = await clientLive.fetchTargets(1, 6);
  assert.equal(targets.ok, true);
  assert.equal(targets.targets.length, 1);
  assert.equal(targets.targets[0].source, 'online');

  const sub = await clientLive.submitRaid({
    targetUserId: 'u-rival-1',
    attackerClinicName: 'คลินิกทำหน้ามันส์',
    disguiseId: 'consult_guest',
    prankId: 'promo_sticker',
    caught: false,
  });
  assert.equal(sub.ok, true);
  assert.equal(sub.raidId, 'r-999');
  assert.ok(calls.some((c) => c.url.includes('/rest/v1/rpc/submit_dmiw_raid')));
});

test('scaled raid rewards, online +35% bonus, next-case buff, real defense catchBonus, and cleanup tip', () => {
  const state = createInitialState(20261226, data);
  state.cash = 50000;

  // Tier 1 vs Tier 3 scaling + Online bonus
  const t1Off = computeRaidRewardPreview(state, data, 'secret_reviewer', 'troll_review', false);
  const t1On = computeRaidRewardPreview(state, data, 'secret_reviewer', 'troll_review', true);
  assert.equal(t1Off.cashBonus, 1050); // no longer clipped at 900!
  assert.ok(t1On.cashBonus > t1Off.cashBonus);
  assert.equal(t1On.nextCaseBonusPct, 20);
  assert.equal(t1Off.nextCaseBonusPct, 15);

  // Simulate Tier 3 (3 unlocked floors)
  for (const f of state.buildings[0].floors) f.unlocked = true;
  const t3Off = computeRaidRewardPreview(state, data, 'secret_reviewer', 'troll_review', false);
  const t3On = computeRaidRewardPreview(state, data, 'secret_reviewer', 'troll_review', true);
  assert.ok(t3Off.cashBonus >= 2500 && t3Off.cashBonus <= 3500);
  assert.ok(t3On.cashBonus > t3Off.cashBonus && t3On.cashBonus <= 4550);

  // Online raid win grants nextCaseBonusPct=20 and is consumed on next procedure
  const win = finalizeRaidOutcome(state, data, {
    target: { id: 'u-online-1', source: 'online', clinicName: 'ร้านออนไลน์' },
    disguiseId: 'secret_reviewer',
    prankId: 'troll_review',
    caught: false,
  });
  assert.equal(win.nextCaseBonusPct, 20);
  assert.equal(state.raids.nextCaseBonusPct, 20);

  assert.equal(startConsult(state, data).ok, true);
  const cId = state.activeConsult.availableCourses?.[0]?.id || 'inj_promo';
  assert.equal(pitchCourse(state, data, cId, 'direct').ok, true);
  assert.equal(selectCabinetLoadout(state, data, { gradeId: 'clinic_std' }).ok, true);
  const cashBefore = state.cash;
  const proc = completeProcedure(state, data, { score: 80 });
  assert.equal(proc.ok, true);
  assert.equal(state.raids.nextCaseBonusPct, 0, 'nextCaseBonusPct consumed after case');
  assert.ok(state.cash > cashBefore);

  // All 3 defenses sum catchBonus = 350 + 500 + 650 = 1500
  assert.equal(buyRaidDefense(state, data, 'cctv_cam').ok, true);
  assert.equal(buyRaidDefense(state, data, 'guard_sunglass').ok, true);
  assert.equal(buyRaidDefense(state, data, 'watchdog_shiba').ok, true);
  assert.equal(computeDefenseCatchBonus(state, data), 1500);

  const cashPreCatch = state.cash;
  mergeOnlineInbox(state, data, [{
    id: 'raid-caught-1',
    attackerUserId: 'u-2',
    attackerClinicName: 'ร้านสายป่วน',
    disguiseId: 'delivery_rep',
    prankId: 'promo_sticker',
    caught: true,
    cleaned: false,
  }]);
  assert.equal(state.cash, cashPreCatch + 1500);

  // Cleaning a prank grants tier cleanup tip (Tier 3 = 500)
  mergeOnlineInbox(state, data, [{
    id: 'raid-prank-2',
    attackerUserId: 'u-3',
    attackerClinicName: 'ร้านข้างบ้าน',
    disguiseId: 'consult_guest',
    prankId: 'promo_sticker',
    caught: false,
    cleaned: false,
  }]);
  const pId = state.raids.pendingPranks[0].id;
  const cashPreClean = state.cash;
  let cleanRes = tapCleanPendingPrank(state, data, pId);
  while (!cleanRes.done) cleanRes = tapCleanPendingPrank(state, data, pId);
  assert.equal(cleanRes.tipBonus, 500);
  assert.equal(state.cash, cashPreClean + 500);
});

test('openRaidHubModal renders cleanly with mock DOM and zero ReferenceErrors', async () => {
  const { openRaidHubModal } = await import('../src/raid-ui.js');
  const makeEl = (tag) => {
    const el = {
      tagName: tag,
      className: '',
      textContent: '',
      children: [],
      attrs: {},
      listeners: {},
      setAttribute(k, v) { this.attrs[k] = String(v); },
      appendChild(c) { this.children.push(c); return c; },
      addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
    };
    return el;
  };
  globalThis.document = {
    createElement: makeEl,
    createElementNS: (_ns, tag) => makeEl(tag),
    createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
  };

  const state = createInitialState(20261226, data);
  let openedTitle = '';
  let openedNodes = [];
  openRaidHubModal({
    state,
    data,
    audio: { play() {} },
    raidOnline: { getSession: () => null },
    openModal: (title, nodes) => { openedTitle = title; openedNodes = nodes; },
    closeModal: () => {},
    persist: () => {},
    render: () => {},
    showToast: () => {},
    openCloudModal: () => {},
  });
  assert.ok(openedTitle.includes('แอบป่วน'));
  assert.equal(openedNodes.length, 2);
});

test('raid-online auto-refreshes expired token on 401 and classifies 403/42501 as SETUP_NEEDED', async () => {
  const mem = new Map();
  mem.set(AUTH_STORAGE_KEY, JSON.stringify({
    userId: 'u-me',
    accessToken: 'stale-tok',
    refreshToken: 'ref-1',
    expiresAt: Date.now() + 3600_000,
  }));
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  // 1. 403 + 42501 permission denied -> SETUP_NEEDED (not SESSION_EXPIRED)
  const clientPerm = createRaidOnlineClient({
    storage,
    fetchImpl: async () => ({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ code: '42501', message: 'permission denied for table dmiw_clinic_snapshots' }),
    }),
  });
  const permRes = await clientPerm.fetchTargets(1, 6);
  assert.equal(permRes.ok, false);
  assert.equal(permRes.code, 'SETUP_NEEDED');
  assert.equal(permRes.status, 403);

  // 2. 401 -> auto refresh -> retry succeeds
  let attempts = 0;
  const clientRefresh = createRaidOnlineClient({
    storage,
    fetchImpl: async (url, init) => {
      if (url.includes('/auth/v1/token?grant_type=refresh_token')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            access_token: 'fresh-tok',
            refresh_token: 'ref-2',
            expires_in: 3600,
            user: { id: 'u-me', email: 'test@example.com' },
          }),
        };
      }
      attempts += 1;
      if (init.headers.Authorization === 'Bearer stale-tok') {
        return { ok: false, status: 401, text: async () => '{"message":"JWT expired"}' };
      }
      return { ok: true, status: 200, text: async () => '[]' };
    },
  });
  const refRes = await clientRefresh.fetchTargets(1, 6);
  assert.equal(refRes.ok, true);
  assert.equal(attempts, 2);
  assert.equal(JSON.parse(mem.get(AUTH_STORAGE_KEY)).accessToken, 'fresh-tok');
});
