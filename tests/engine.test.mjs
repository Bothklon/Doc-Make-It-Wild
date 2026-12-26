import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as engine from '../src/engine.js';
import { serializeState } from '../src/save.js';
import { GOAL_IDS } from '../src/goals.js';
import { createTapRule } from '../src/tap-guard.js';
import { loadDataInNode } from '../src/data-store.js';
import {
  GAME_TITLE,
  GAME_TITLE_EN,
  GAME_VERSION,
  MAX_STAFF,
  CHRISTMAS_BONUS_CASH,
  createInitialState,
  normalizeClinicName,
  getClinicName,
  DEFAULT_CLINIC_NAME,
  MAX_CLINIC_NAME_LENGTH,
  buildRoom,
  upgradeRoom,
  canDemolishRoom,
  demolishRoom,
  getRoomDemolishRefund,
  getStaffMoveTargets,
  moveStaff,
  getMaxRoomLevelForMode,
  startConsult,
  inspectClue,
  getAvailableConsultTopics,
  askConsultTopic,
  rejectClient,
  cancelActiveCase,
  pitchCourse,
  buySupply,
  claimEmergencyBackupSupply,
  buyRepDeal,
  getStockOverview,
  getRepDealOffer,
  hasUnreadRepDeal,
  markRepDealSeen,
  getSupplyModeEffect,
  getSupplyNames,
  getSupplyUnitCost,
  computeCoursePitchQuote,
  computeCabinetEstimate,
  selectCabinetLoadout,
  resolveCourseDisplayLabel,
  resolveResultTitle,
  resolveModeFailStyle,
  getClientFirstReaction,
  scoreInjectionTaps,
  scoreIncisionPath,
  scoreSurgerySteps,
  scoreLaserRub,
  scoreMaskSpread,
  scoreWhitenGlow,
  scoreLiftPull,
  completeProcedure,
  applyExcuse,
  generateStaffPendingWork,
  getRoomOccupancy,
  peekNextClient,
  hireStaff,
  fireStaff,
  approvePendingReview,
  excusePendingReview,
  getStaffOverview,
  getHireOffer,
  getStaffTraitPerk,
  getStaffExcuseLine,
  getPendingReviewPreview,
  advanceDay,
  approveAllGoodPending,
  startFixPendingReview,
  getReviewActionProfile,
  applyReviewAction,
  getReviewActionSpecs,
  getReviewActionPreview,
  getReviewsOverview,
  getReviewView,
  getRiskGauges,
  getAlbumGroup,
  getAlbumView,
  findReviewClientRecord,
  REVIEW_PROFILES,
  RESULT_TITLES_BY_MODE,
  resolveRecordSpeaker,
  formatClientLine,
  formatStaffLine,
  resolveExcuseLabel,
} from '../src/engine.js';
import {
  DIALOGUE_TOKENS,
  resolveSpeakerVoice,
  pickDialogueVariant,
  formatDialogue,
  createDialogueContext,
} from '../src/dialogue.js';
import {
  normalizeState,
  exportSaveCode,
  importSaveCode,
  getSaveByteLength,
  MAX_SAVE_BYTES,
  TRANSFER_PREFIX,
} from '../src/save.js';
import {
  deriveSeed,
  generateLookFromArchetype,
  pickClientAppearance,
  resolveClientLook,
  resolveStaffLook,
  buildArchetypesById,
  buildClientsById,
  MAX_RECENT_SPAWN_KEYS,
} from '../src/character-gen.js';
import { SKIN_TONES } from '../src/face-svg.js';
import { CLOUD_CONFIG } from '../src/cloud-config.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = await loadDataInNode();

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const full = resolve(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

test('1. createInitialState(seed) is deterministic, playable, and NaN-free', () => {
  const a = createInitialState(20261225, data);
  const b = createInitialState(20261225, data);
  assert.deepEqual(a, b);
  assert.equal(a.gameVersion, '0.7.1');
  assert.equal(GAME_TITLE, 'หมอ....ทำหน้าให้มันส์หน่อย');
  assert.equal(GAME_TITLE_EN, 'Doc, Make It Wild!');
  assert.ok(Number.isFinite(a.cash) && a.cash > 0);
  assert.ok(Number.isFinite(a.reputation) && a.reputation >= 1 && a.reputation <= 5);
  assert.ok(Number.isFinite(a.pageRisk) && Number.isFinite(a.inspectRisk));
  assert.equal(a.buildings.length, 3);
  assert.equal(a.buildings[0].unlocked, true);
  assert.equal(a.buildings[1].unlocked, false);
  assert.equal(a.buildings[2].unlocked, false);
});

test('2. Building expansion, room upgrades Lv.1-3, floor 2 unlock, and locked expansion units', () => {
  const s = createInitialState(101, data);
  s.cash = 100000;

  const r1 = buildRoom(s, data, 1, 'f1_s2', 'incision_room');
  assert.equal(r1.ok, true);
  assert.equal(getMaxRoomLevelForMode(s, 'incision'), 1);

  const u2 = upgradeRoom(s, data, 1, 'f1_s2');
  const u3 = upgradeRoom(s, data, 1, 'f1_s2');
  assert.equal(u2.ok, true);
  assert.equal(u3.ok, true);
  assert.equal(u3.unlockedSecretLab, true);
  assert.equal(getMaxRoomLevelForMode(s, 'incision'), 3);

  const u4 = upgradeRoom(s, data, 1, 'f1_s2');
  assert.equal(u4.ok, false);
  assert.equal(u4.error, 'MAX_LEVEL_REACHED');

  // Build stairs to unlock floor 2
  const stRes = buildRoom(s, data, 1, 'f1_s3', 'stairs_f2');
  assert.equal(stRes.ok, true);
  assert.equal(stRes.unlockedFloor, 2);
  assert.equal(s.buildings[0].floors[1].unlocked, true);

  // Build surgery room on floor 2
  const f2Res = buildRoom(s, data, 2, 'f2_s0', 'surgery_room');
  assert.equal(f2Res.ok, true);
  assert.equal(getMaxRoomLevelForMode(s, 'surgery'), 1);
});

test('3. Consultation interview: unlimited topics, clue hotspot unlock, patience walkout, rejectClient', () => {
  const s = createInitialState(202, data);
  const started = startConsult(s, data, 'cli_qr_hunter');
  assert.equal(started.ok, true);

  const beforeTopics = getAvailableConsultTopics(s, data);
  assert.ok(beforeTopics.length >= 4, 'Should show 4-6+ topics without 3-card cap');

  // Inspect dashed clue to unlock secret topic
  const clueRes = inspectClue(s, data, 'cl_qr_2');
  assert.equal(clueRes.ok, true);
  assert.equal(clueRes.unlockedTopicId, 'secret_qr_scan');
  assert.ok(s.activeConsult.revealedSecrets.includes('box_checker'));

  const afterTopics = getAvailableConsultTopics(s, data);
  assert.ok(afterTopics.some((t) => t.id === 'secret_qr_scan'));

  // Ask multiple topics until patience drains -> walkout + pageRisk increase
  const riskBefore = s.pageRisk;
  let walkedOut = false;
  for (const t of data.consultTopics.topics) {
    if (!s.activeConsult || s.activeConsult.walkedOut) break;
    if (t.secretOnly && !s.activeConsult.unlockedTopicIds.includes(t.id)) continue;
    const ans = askConsultTopic(s, data, t.id);
    if (ans.walkedOut) walkedOut = true;
  }
  assert.equal(walkedOut, true);
  assert.ok(s.pageRisk > riskBefore);

  // Start another and test rejectClient safely
  startConsult(s, data, 'cli_office_bride');
  const rej = rejectClient(s);
  assert.equal(rej.ok, true);
  assert.equal(s.activeConsult, null);
});

test('4. Separate course vs cabinet supplies (6 grades + 3 tricks), emergency buy, box check & delayed backlash', () => {
  const s = createInitialState(303, data);
  assert.equal(data.supplies.grades.length, 6);
  assert.equal(data.supplies.tricks.length, 3);

  // Emergency buy prevents out-of-stock softlock
  s.stock.inject.clinic_std = 0;
  const em = buySupply(s, data, 'inject', 'clinic_std', 1, true);
  assert.equal(em.ok, true);
  assert.equal(s.stock.inject.clinic_std, 1);

  // Drug rep deal (mystery crate)
  s.dailyRepDeal = { ...data.supplies.repDeals.find((d) => d.mystery), bought: false };
  const dealRes = buyRepDeal(s, data, s.dailyRepDeal.id);
  assert.equal(dealRes.ok, true);
  assert.ok(s.mysteryCrates.length >= 1);

  // Box checker catches counterfeit without box_swap
  startConsult(s, data, 'cli_qr_hunter');
  s.activeConsult.mode = 'inject';
  const pitched = pitchCourse(s, data, 'inj_gold', 'direct');
  assert.equal(pitched.ok, true);

  s.stock.inject.counterfeit = 2;
  const riskBefore = s.pageRisk;
  const load = selectCabinetLoadout(s, data, { gradeId: 'counterfeit', tricks: ['dilute_saline'] });
  assert.equal(load.ok, true);
  assert.equal(s.stock.inject.counterfeit, 1);
  assert.equal(load.loadout.boxCaught, true);
  assert.ok(s.pageRisk > riskBefore);

  // Complete procedure -> delayed review should schedule (force high chance with counterfeit)
  const done = completeProcedure(s, data, { score: 85 });
  assert.equal(done.ok, true);
  // Ensure delayed review triggers within 3-7 days
  s.delayedReviews.push({
    id: 'dly_test',
    dueDay: s.day + 3,
    clientName: 'คุณเบลล์',
    gradeName: 'ของปลอมตลาดมืด',
    courseName: 'กล่องทอง (ฉีด)',
    severity: 'high',
  });
  let triggered = 0;
  for (let i = 0; i < 4; i += 1) {
    const adv = advanceDay(s, data);
    triggered += adv.triggeredBacklashCount;
  }
  assert.ok(triggered >= 1);
  assert.ok(s.reviews.some((r) => r.profile === 'delayed_backlash'));
});

test('5. Pure minigame scorers (inject, incision, surgery) cover 5*, 3*, 1-2*, empty/NaN/out-of-bounds & multipliers', () => {
  // Inject
  const inj5 = scoreInjectionTaps([{ errorRatio: 0.02 }, { errorRatio: 0.05 }, { errorRatio: 0.04 }], { expectedTargets: 3, scoreBonus: 0 });
  assert.equal(inj5.stars, 5);
  const inj3 = scoreInjectionTaps([{ errorRatio: 0.35 }, { errorRatio: 0.4 }, { errorRatio: 0.35 }], { expectedTargets: 3, scoreBonus: 0 });
  assert.equal(inj3.stars, 3);
  const inj1 = scoreInjectionTaps([{ errorRatio: NaN }], { expectedTargets: 3, scoreBonus: -18 });
  assert.ok(inj1.stars <= 2 && Number.isFinite(inj1.score));
  const injEmpty = scoreInjectionTaps([], { expectedTargets: 3 });
  assert.ok(injEmpty.stars <= 2);

  // Incision
  const wp = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }];
  const inc5 = scoreIncisionPath([{ x: 0, y: 1 }, { x: 50, y: -1 }, { x: 100, y: 0 }], wp, 28, { scoreBonus: 0 });
  assert.equal(inc5.stars, 5);
  const incBad = scoreIncisionPath([{ x: 0, y: 999 }, { x: 10, y: -500 }], wp, 28, { scoreBonus: -10, snagPenalty: 0.24 });
  assert.ok(incBad.stars <= 2);
  const incEmpty = scoreIncisionPath([], wp, 28);
  assert.ok(incEmpty.stars <= 2);

  // Surgery
  const sur5 = scoreSurgerySteps({ alignError: 2, tensionDelta: 0.02, stitchesHit: 3, stitchesTotal: 3 }, { scoreBonus: 10 });
  assert.equal(sur5.stars, 5);
  const sur3 = scoreSurgerySteps({ alignError: 18, tensionDelta: 0.2, stitchesHit: 2, stitchesTotal: 3 }, { scoreBonus: 0 });
  assert.equal(sur3.stars, 3);
  const surFail = scoreSurgerySteps({ alignError: NaN, tensionDelta: 99, stitchesHit: -5, stitchesTotal: 0 }, { scoreBonus: -18 });
  assert.ok(surFail.stars <= 2 && Number.isFinite(surFail.score));
});

test('6. 3 post-fail excuses (urgent_tonight counters wait_7_days) & Christmas 3-case one-time reward', () => {
  const s = createInitialState(606, data);
  startConsult(s, data, 'cli_rush_date');
  pitchCourse(s, data, 'inj_std', 'direct');
  selectCabinetLoadout(s, data, { gradeId: 'clinic_std' });
  const res = completeProcedure(s, data, { score: 25 });
  assert.equal(res.result.needsExcuse, true);

  const ex = applyExcuse(s, data, 'wait_7_days');
  assert.equal(ex.ok, true);
  assert.equal(ex.outcome.countered, true);
  assert.equal(ex.outcome.success, false);

  // Complete all 3 Christmas cases -> lightsUnlocked + one-time bonus
  const xmasIds = ['xmas_date_couple', 'xmas_red_uncle', 'xmas_tree_streamer'];
  const cashBefore = s.cash;
  let unlockedCount = 0;
  for (const cid of xmasIds) {
    startConsult(s, data, cid);
    s.activeConsult.mode = 'inject';
    pitchCourse(s, data, 'inj_promo', 'direct');
    s.stock.inject.clinic_std += 1;
    selectCabinetLoadout(s, data, { gradeId: 'clinic_std' });
    const done = completeProcedure(s, data, { score: 92 });
    if (done.result.christmasJustUnlocked) unlockedCount += 1;
  }
  assert.equal(unlockedCount, 1);
  assert.equal(s.lightsUnlocked, true);
  assert.equal(s.christmasRewardClaimed, true);
  assert.ok(s.cash >= cashBefore + CHRISTMAS_BONUS_CASH);

  // Repeating a Christmas case does NOT grant bonus again
  startConsult(s, data, 'xmas_date_couple');
  s.activeConsult.mode = 'inject';
  pitchCourse(s, data, 'inj_promo', 'direct');
  s.stock.inject.clinic_std += 1;
  selectCabinetLoadout(s, data, { gradeId: 'clinic_std' });
  const repeat = completeProcedure(s, data, { score: 95 });
  assert.equal(repeat.result.christmasJustUnlocked, false);
});

test('7. Staff 4 roles, cheap_swapper trait, payroll auto-quit softlock guard, Option B pending queue & fix', () => {
  const s = createInitialState(707, data);
  s.cash = 40000;
  buildRoom(s, data, 1, 'f1_s2', 'pr_office');

  const hDoc = hireStaff(s, data, 'junior_doc', 'f1_s1', 'cheap_swapper');
  const hSales = hireStaff(s, data, 'clinic_sales', 'f1_s0', 'sweet_talk');
  const hPr = hireStaff(s, data, 'pr_admin', 'f1_s2', 'light_hand');
  assert.equal(hDoc.ok, true);
  assert.equal(hSales.ok, true);
  assert.equal(hPr.ok, true);

  // Advance days to generate pending review items
  advanceDay(s, data);
  advanceDay(s, data);
  assert.ok(s.pendingReviews.length >= 2);

  // Force one good & one bad item to test bulk approve and manual fix
  s.pendingReviews[0].stars = 5;
  s.pendingReviews[1].stars = 2;
  const badId = s.pendingReviews[1].id;

  const bulk = approveAllGoodPending(s, data);
  assert.ok(bulk.count >= 1);

  const fixStart = startFixPendingReview(s, data, badId);
  assert.equal(fixStart.ok, true);
  const fixDone = completeProcedure(s, data, { score: 94 });
  assert.equal(fixDone.ok, true);
  assert.equal(fixDone.result.stars, 5);
  assert.equal(fixDone.result.fixBonus, 800);

  // Payroll auto-quit when cash = 0 on week boundary
  s.cash = 0;
  s.dayOfWeek = 7;
  const payRes = advanceDay(s, data);
  assert.ok(payRes.autoQuitStaff.length > 0);
  assert.equal(s.cash, 0);
});

test('8. getReviewActionProfile covers 6 profiles, rejects cross-category actions, and limits pin_review to 1/week', () => {
  assert.equal(REVIEW_PROFILES.length, 6);
  const s = createInitialState(808, data);
  s.reviews = [
    { id: 'r1', day: 1, profile: 'praise', clientName: 'A', stars: 5, text: 'ดีมาก', resolved: false, pinned: false },
    { id: 'r2', day: 1, profile: 'praise', clientName: 'B', stars: 5, text: 'ปังมาก', resolved: false, pinned: false },
    { id: 'r3', day: 1, profile: 'complaint', clientName: 'C', stars: 2, text: 'ไม่ตรงปก', resolved: false, pinned: false },
    { id: 'r4', day: 1, profile: 'delayed_backlash', clientName: 'D', stars: 1, text: 'แฉ!', resolved: false, pinned: false },
    { id: 'r5', day: 1, profile: 'inspection', clientName: 'E', stars: 0, text: 'ตรวจ', resolved: false, pinned: false },
    { id: 'r6', day: 1, profile: 'drug_rep', clientName: 'F', stars: 0, text: 'ดีล', resolved: false, pinned: false },
    { id: 'r7', day: 1, profile: 'christmas', clientName: 'G', stars: 5, text: 'คริสต์มาส', resolved: false, pinned: false },
  ];

  for (const r of s.reviews) {
    assert.equal(getReviewActionProfile(r), r.profile);
  }

  // Reject cross-category action
  const bad = applyReviewAction(s, data, 'r3', 'pin_review');
  assert.equal(bad.ok, false);
  assert.equal(bad.error, 'ACTION_NOT_ALLOWED_FOR_ITEM');

  // pin_review allowed once per week even across save/reload
  const pin1 = applyReviewAction(s, data, 'r1', 'pin_review');
  assert.equal(pin1.ok, true);
  const reloaded = normalizeState(JSON.parse(JSON.stringify(s)), data);
  const pin2 = applyReviewAction(reloaded, data, 'r2', 'pin_review');
  assert.equal(pin2.ok, false);
  assert.equal(pin2.error, 'PIN_WEEKLY_LIMIT_REACHED');
});

test('9. save.js normalizeState guards NaN/corrupt saves, DMIWV1. round-trip, and heavy state < 60,000 bytes', async () => {
  const broken = normalizeState({
    cash: NaN,
    reputation: 'oops',
    pageRisk: 999,
    inspectRisk: -50,
    stock: { inject: { clinic_std: NaN } },
  }, data);
  assert.ok(Number.isFinite(broken.cash) && broken.cash >= 0);
  assert.ok(Number.isFinite(broken.reputation) && broken.reputation <= 5);
  assert.equal(broken.pageRisk, 100);
  assert.equal(broken.inspectRisk, 0);
  assert.equal(broken.stock.inject.clinic_std, 0);

  // Heavy stress state
  const heavy = createInitialState(909, data);
  for (let i = 0; i < 40; i += 1) {
    heavy.reviews.push({ id: `rev_${i}`, day: i + 1, profile: 'praise', clientName: `ลูกค้าคนที่ ${i}`, stars: 5, text: 'รีวิวทดสอบความยาวข้อความภาษาไทยเพื่อให้แน่ใจว่าขนาดเซฟไม่เกินงบ', resolved: false, pinned: false });
    heavy.album.push({ id: `alb_${i}`, day: i + 1, clientId: 'cli_office_bride', clientName: 'คุณแป้ง', mode: 'inject', stars: 5, faceMood: 'glow', failStyle: null, legendTitle: 'หน้าใสออร่าตัวท็อป' });
    heavy.delayedReviews.push({ id: `dly_${i}`, dueDay: i + 5, clientName: 'ลูกค้าเก่า', gradeName: 'ของหิ้วไร้ อย.', courseName: 'กล่องทอง (ฉีด)', severity: 'high' });
  }
  const bytes = getSaveByteLength(heavy);
  assert.ok(bytes < MAX_SAVE_BYTES, `Heavy save bytes (${bytes}) must be < ${MAX_SAVE_BYTES}`);

  const code = exportSaveCode(heavy);
  assert.ok(code.startsWith(TRANSFER_PREFIX));
  const imported = importSaveCode(code, data);
  assert.equal(imported.ok, true);
  assert.equal(imported.state.seed, heavy.seed);

  // The longest save still fits in one cloud row
  assert.equal(CLOUD_CONFIG.gameId, 'doc-make-it-wild');
  assert.ok(code.length <= CLOUD_CONFIG.maxSaveChars);
  assert.ok(MAX_SAVE_BYTES * 4 / 3 + 20 < CLOUD_CONFIG.maxSaveChars);
  assert.equal(/sb_secret|service_role["']|eyJ/.test(JSON.stringify(CLOUD_CONFIG)), false);
});

test('10. Static guardrails: version sync, sw.js bypass, GoatCounter *.github.io, zero innerHTML/filter/blur/emoji/legacy keys', () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  const ver = JSON.parse(readFileSync(resolve(ROOT, 'version.json'), 'utf8'));
  const wn = JSON.parse(readFileSync(resolve(ROOT, 'data/whatsNew.json'), 'utf8'));
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
  const sw = readFileSync(resolve(ROOT, 'sw.js'), 'utf8');

  assert.equal(pkg.version, '0.7.1');
  assert.equal(ver.version, '0.7.1');
  assert.equal(wn.version, '0.7.1');
  assert.equal(GAME_VERSION, '0.7.1');
  assert.ok(html.includes('content="0.7.1"'));
  assert.ok(sw.includes("CACHE_NAME = 'dmiw-v0.7.1'"));
  assert.equal(ver.cache, 'dmiw-v0.7.1');
  assert.equal(wn.cache, 'dmiw-v0.7.1');
  assert.ok(html.includes('?v=0.7.1'));
  assert.ok(sw.includes('./src/raid-online.js'));
  assert.ok(sw.includes('./src/raid-engine.js'));
  assert.ok(sw.includes('./src/raid-svg.js'));
  assert.ok(sw.includes('./src/raid-ui.js'));
  assert.ok(sw.includes('./data/raids.json'));
  assert.ok(sw.includes('./src/hair-svg.js'));
  assert.ok(sw.includes('./src/clinic-svg.js'));
  assert.ok(sw.includes('./src/dialogue.js'));
  assert.ok(sw.includes('./src/character-gen.js'));
  assert.ok(sw.includes('./src/consult-svg.js'));
  assert.ok(sw.includes('./src/supply-svg.js'));
  assert.ok(sw.includes('./src/treatment-svg.js'));
  assert.ok(sw.includes('./src/laser-svg.js'));
  assert.ok(sw.includes('./data/archetypes.json'));
  assert.ok(sw.includes('version.json') && sw.includes('/auth/') && sw.includes('/rest/') && sw.includes("cache: 'reload'"));
  assert.ok(html.includes(".endsWith('.github.io')") && html.includes('bothklon.goatcounter.com'));

  // Scan all source, data, html, css files
  const bannedTokens = ['ซอย 9', 'หอนี้มีเรื่อง', 'ต้าวอ้วน', 'คุณบอย', 'หมอภัทร', 'cs9_', 'CS9V1.', 'mtn_', 'MTNV1.'];
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const files = walkFiles(ROOT).filter((f) => ['.js', '.mjs', '.html', '.css', '.json'].includes(extname(f)) && !f.endsWith('engine.test.mjs'));

  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    assert.equal(content.includes('.innerHTML'), false, `Found .innerHTML in ${file}`);
    assert.equal(content.includes('<filter'), false, `Found <filter in ${file}`);
    assert.equal(content.includes('blur('), false, `Found blur( in ${file}`);
    assert.equal(emojiRegex.test(content), false, `Found emoji in ${file}`);
    for (const token of bannedTokens) {
      assert.equal(content.includes(token), false, `Found banned legacy token "${token}" in ${file}`);
    }
  }
});

test('11. seenRepDealDay: legacy save fallback without NaN, clears cabinet badge on view, returns on next day', () => {
  // Legacy save missing seenRepDealDay or corrupted NaN
  const legacy = normalizeState({ day: 1, cash: 10000, seenRepDealDay: undefined }, data);
  assert.equal(legacy.seenRepDealDay, 0);
  assert.equal(Number.isFinite(legacy.seenRepDealDay), true);
  assert.equal(hasUnreadRepDeal(legacy), true);

  const corrupt = normalizeState({ day: 2, seenRepDealDay: NaN }, data);
  assert.equal(corrupt.seenRepDealDay, 0);

  // Viewing cabinet tab marks today's deal seen -> clears badge immediately
  markRepDealSeen(legacy);
  assert.equal(legacy.seenRepDealDay, 1);
  assert.equal(hasUnreadRepDeal(legacy), false);

  // Advancing to next day with a fresh rep deal brings badge back
  advanceDay(legacy, data);
  assert.equal(legacy.day, 2);
  assert.equal(hasUnreadRepDeal(legacy), true);
});

test('12. v0.1.4 borderless layered clinic-svg guardrails, exact 3 Christmas dots, and zero repeated tap hints', async () => {
  const clinicSvgSrc = readFileSync(resolve(ROOT, 'src/clinic-svg.js'), 'utf8');
  assert.equal(clinicSvgSrc.includes('.innerHTML'), false);
  assert.equal(clinicSvgSrc.includes('<filter'), false);
  assert.equal(clinicSvgSrc.includes('blur('), false);
  assert.equal(clinicSvgSrc.includes('requestAnimationFrame'), false);
  assert.equal(clinicSvgSrc.includes('ซอย 9'), false);
  assert.equal(clinicSvgSrc.includes('cs9_'), false);
  assert.equal(clinicSvgSrc.includes('99/1'), false);
  assert.ok(clinicSvgSrc.includes('linearGradient'));
  assert.ok(clinicSvgSrc.includes("stroke: 'none'"));

  const clinicMod = await import('../src/clinic-svg.js');
  assert.equal(typeof clinicMod.createClinicRoofSvg, 'function');
  assert.equal(typeof clinicMod.createClinicStreetSvg, 'function');
  assert.equal(typeof clinicMod.createRoomInteriorSvg, 'function');
  assert.equal(typeof clinicMod.createConstructionSlotSvg, 'function');

  // Verify CHRISTMAS_TARGET_COUNT is 3, ui.js loops CHRISTMAS_TARGET_COUNT, and no repeated 'แตะอัปเกรด/ดูห้อง'
  const uiSrc = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  assert.ok(uiSrc.includes('for (let i = 0; i < CHRISTMAS_TARGET_COUNT; i += 1)'));
  assert.ok(uiSrc.includes('xmas-dot'));
  assert.equal(uiSrc.includes("['red', 'gold', 'green', 'red', 'gold']"), false);
  assert.equal(uiSrc.includes('แตะอัปเกรด/ดูห้อง'), false);
});

test('13. v0.1.4-r3 bottom-up F1 row labels above each row, OPEN door clearance, no heavy outlines, and zero-ellipsis build modal', () => {
  const clinicSvgSrc = readFileSync(resolve(ROOT, 'src/clinic-svg.js'), 'utf8');
  const uiSrc = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  const cssSrc = readFileSync(resolve(ROOT, 'src/paper.css'), 'utf8');

  // No dark hex outlines on props: stroke="#000" / "#1.." / "#2.." (attr or object form)
  assert.equal(/stroke="#(000|1|2)/.test(clinicSvgSrc), false);
  assert.equal(/stroke:\s*'#(000|1|2)/.test(clinicSvgSrc), false);
  // Every stroke-width >= 1.5 must be the dashed asphalt centerline only (road marking, not an outline)
  const heavy = [...clinicSvgSrc.matchAll(/'stroke-width':\s*([0-9.]+)/g)].filter((m) => Number(m[1]) >= 1.5);
  assert.equal(heavy.length, 1, `unexpected heavy strokes: ${heavy.map((m) => m[0]).join(', ')}`);
  const heavyCtx = clinicSvgSrc.slice(Math.max(0, heavy[0].index - 160), heavy[0].index + 60);
  assert.ok(heavyCtx.includes('stroke-dasharray') && heavyCtx.includes('PAL.gold'));
  assert.equal(clinicSvgSrc.includes('<filter'), false);
  assert.equal(clinicSvgSrc.includes('blur('), false);
  assert.equal(clinicSvgSrc.includes('.innerHTML'), false);

  // F1 entrance: lower-proportioned glass door (y=44) + centered OPEN sign + sidewalk mat
  assert.ok(clinicSvgSrc.includes('function drawGlassEntrance('));
  assert.ok(clinicSvgSrc.includes("'data-door-frame': 'true'"));
  assert.ok(clinicSvgSrc.includes("'OPEN'"));
  assert.ok(clinicSvgSrc.includes('createClinicStreetSvg({ lightsUnlocked = false, entrance = false }'));
  assert.ok(uiSrc.includes('entrance: isCounter'));

  // Bottom-up render order: row header sits ABOVE each row, plain 5px foundation beam below F1 (no label below floor)
  assert.ok(uiSrc.includes("'data-render-order': 'bottom-up'"));
  assert.ok(uiSrc.includes('for (let rowIdx = rowTargets.length - 1; rowIdx >= 0; rowIdx -= 1)'));
  assert.ok(uiSrc.includes("'data-f1-row': isStreetRow && activeFloorNum === 1 ? 'true' : 'false'"));
  assert.ok(uiSrc.includes('room-row-head'));
  assert.ok(uiSrc.includes('room-foundation-beam'));
  assert.ok(uiSrc.includes('if (floorNum === 1 && !booth) return `ต่อเติม ${rowIdx}`;'));
  assert.equal(uiSrc.includes('room-slab-street'), false);
  assert.equal(uiSrc.includes("h('div', { class: 'clinic-lintel-bar' }"), false);

  // Save structure stays untouched: counter is still slot f1_s0 and starter inject room is f1_s1
  const buildings = JSON.parse(readFileSync(resolve(ROOT, 'data/buildings.json'), 'utf8'));
  const f1 = buildings.buildings[0].floors[0];
  assert.equal(f1.slots[0].slotId, 'f1_s0');
  assert.equal(f1.slots[0].roomType, 'counter');
  assert.equal(f1.slots[1].roomType, 'inject_room');

  // All 16 build modal descriptions have zero '...' and zero '…'
  const buildRoomTypes = Object.values(buildings.roomTypes).filter((r) => r.buildCost > 0);
  assert.equal(buildRoomTypes.length, 16);
  for (const r of buildRoomTypes) {
    assert.equal(r.effect.includes('...'), false, `ellipsis in buildings.json ${r.id}`);
    assert.equal(r.effect.includes('…'), false, `unicode ellipsis in buildings.json ${r.id}`);
  }
  const descBlock = uiSrc.slice(uiSrc.indexOf('const BUILD_ROW_SHORT_DESC'), uiSrc.indexOf('function openBuildModal'));
  assert.equal(descBlock.includes('...'), false);
  assert.equal(descBlock.includes('…'), false);

  // Build modal CSS explicitly prevents ellipsis truncation
  const descRule = cssSrc.slice(cssSrc.indexOf('.build-row-desc {'), cssSrc.indexOf('}', cssSrc.indexOf('.build-row-desc {')));
  assert.ok(descRule.includes('display: block'));
  assert.ok(descRule.includes('white-space: normal'));
  assert.ok(descRule.includes('overflow: visible'));
  assert.ok(descRule.includes('text-overflow: clip'));
  assert.equal(descRule.includes('text-overflow: ellipsis'), false);

  // Construction slot copy sits at the top, clear of the timber barrier
  const bpRule = cssSrc.slice(cssSrc.indexOf('.blueprint-overlay {'), cssSrc.indexOf('}', cssSrc.indexOf('.blueprint-overlay {')));
  assert.ok(bpRule.includes('justify-content: flex-start'));
});

test('14. v0.1.5 papercut character busts: 32 unique client looks, mode-matched 1-2* defects, and face-svg guardrails', async () => {
  const faceSvgSrc = readFileSync(resolve(ROOT, 'src/face-svg.js'), 'utf8');
  assert.equal(faceSvgSrc.includes('.innerHTML'), false);
  assert.equal(faceSvgSrc.includes('<filter'), false);
  assert.equal(faceSvgSrc.includes('feGaussianBlur'), false);
  assert.equal(faceSvgSrc.includes('blur('), false);
  assert.equal(faceSvgSrc.includes('requestAnimationFrame'), false);
  assert.equal(/stroke:\s*'#000/.test(faceSvgSrc), false);
  assert.equal(/stroke="#000/.test(faceSvgSrc), false);
  assert.equal(faceSvgSrc.includes('ซอย 9'), false);
  assert.equal(faceSvgSrc.includes('cs9_'), false);

  const faceMod = await import('../src/face-svg.js');
  assert.equal(typeof faceMod.createFaceSvg, 'function');
  assert.equal(typeof faceMod.resolveDefectType, 'function');
  assert.ok(Array.isArray(faceMod.EXPRESSIONS) && faceMod.EXPRESSIONS.length >= 5);

  // Mode-matched 1-2 star defects (inject never gets crooked_nose, surgery gets crooked_nose, incision gets uneven_brow)
  assert.equal(faceMod.resolveDefectType('inject', 'crooked_nose'), 'one_cheek');
  assert.equal(faceMod.resolveDefectType('inject', 'stiff_smile'), 'stiff_smile');
  assert.equal(faceMod.resolveDefectType('incision', 'one_cheek'), 'uneven_brow');
  assert.equal(faceMod.resolveDefectType('surgery', 'one_cheek'), 'crooked_nose');

  // All 36 clients have complete look fields and 36 unique (faceShape+hairStyle+hairColor+outfit) fingerprints
  const clientsData = JSON.parse(readFileSync(resolve(ROOT, 'data/clients.json'), 'utf8'));
  const clients = clientsData.clients || [];
  assert.equal(clients.length, 36);
  const fps = new Set();
  for (const c of clients) {
    assert.ok(c.look && c.look.faceShape && c.look.hairStyle && c.look.hairColor && c.look.outfit, `incomplete look on ${c.id}`);
    const fp = `${c.look.faceShape}|${c.look.hairStyle}|${c.look.hairColor}|${c.look.outfit}`;
    assert.equal(fps.has(fp), false, `duplicate look fingerprint "${fp}" on ${c.id}`);
    fps.add(fp);
  }
  assert.equal(fps.size, 36);
});

test('15. v0.1.6 archetypes, deterministic character-gen, 70-sample diversity & constraints, recentSpawnKeys <= 8, legacy save fallback & <60KB', () => {
  const genSrc = readFileSync(resolve(ROOT, 'src/character-gen.js'), 'utf8');
  assert.equal(genSrc.includes('Math.random'), false, 'character-gen.js must never call Math.random()');
  assert.equal(genSrc.includes('.innerHTML'), false);
  assert.equal(genSrc.includes('<filter'), false);
  assert.equal(genSrc.includes('blur('), false);
  assert.equal(genSrc.includes('requestAnimationFrame'), false);

  const archList = data.archetypes?.archetypes || [];
  assert.equal(archList.length, 7);
  const archById = buildArchetypesById(data.archetypes);
  const clientsById = buildClientsById(data.clients);

  const expectedArchIds = [
    'office_young',
    'grad_late_night',
    'corp_suit',
    'uncle_boss',
    'sales_pro',
    'glam_shopper',
    'sporty_casual',
  ];
  for (const id of expectedArchIds) {
    assert.ok(archById[id], `missing archetype ${id}`);
  }

  // Valid enums supported by src/face-svg.js
  const validSkins = new Set(Object.keys(SKIN_TONES));
  const validFaces = new Set(['oval', 'soft_round', 'soft_square', 'slim_v']);
  const validHairs = new Set(['bob', 'long', 'wave', 'glam_wave', 'ponytail', 'bun', 'fluffy_elder', 'curly', 'short_male', 'sidepart', 'slick_vip', 'messy']);
  const validOutfits = new Set(['shirt', 'blazer', 'suit', 'turtleneck', 'knit', 'crew']);
  const validBrows = new Set(['soft', 'thick', 'flat', 'arch', 'sharp']);
  const validMarks = new Set(['none', 'mole', 'eyebags', 'mustache', 'beard', 'beard_eyebags']);
  const validAccessories = new Set(['none', 'glasses', 'sunglasses', 'pearl', 'gold_hoop', 'earring', 'hairclip', 'star_clip', 'scarf', 'tie', 'camera', 'badge_clip', 'watch']);
  const heroNicknames = ['ภาคิน', 'ดาหลา', 'พลอยใส', 'แซม', 'พาย'];
  const bannedNicknames = ['ต้าวอ้วน', 'คุณบอย', 'หมอภัทร', 'บอย', 'ภัทร'];

  for (const a of archList) {
    assert.equal(a.group, 'client');
    assert.ok(Array.isArray(a.rolePool) && a.rolePool.length >= 3, `rolePool too small on ${a.id}`);
    assert.ok(Array.isArray(a.nicknamePool) && a.nicknamePool.length >= 10, `nicknamePool < 10 on ${a.id}`);
    for (const nick of a.nicknamePool) {
      for (const h of heroNicknames) assert.equal(nick.includes(h), false, `hero name collision "${nick}" in ${a.id}`);
      for (const b of bannedNicknames) assert.equal(nick.includes(b), false, `banned name collision "${nick}" in ${a.id}`);
    }
    const lp = a.lookPools;
    for (const v of lp.skinTone) assert.ok(validSkins.has(v), `invalid skinTone ${v} in ${a.id}`);
    for (const v of lp.faceShape) assert.ok(validFaces.has(v), `invalid faceShape ${v} in ${a.id}`);
    for (const g of Object.keys(lp.hairStyleByGender || {})) {
      for (const v of lp.hairStyleByGender[g]) assert.ok(validHairs.has(v), `invalid hairStyle ${v} in ${a.id}`);
    }
    for (const g of Object.keys(lp.outfitByGender || {})) {
      for (const v of lp.outfitByGender[g]) assert.ok(validOutfits.has(v), `invalid outfit ${v} in ${a.id}`);
    }
    for (const g of Object.keys(lp.browsByGender || {})) {
      for (const v of lp.browsByGender[g]) assert.ok(validBrows.has(v), `invalid brows ${v} in ${a.id}`);
    }
    for (const g of Object.keys(lp.facialMarkByGender || {})) {
      for (const v of lp.facialMarkByGender[g]) assert.ok(validMarks.has(v), `invalid facialMark ${v} in ${a.id}`);
    }
    for (const g of Object.keys(lp.accessoryByGender || {})) {
      for (const v of lp.accessoryByGender[g]) assert.ok(validAccessories.has(v), `invalid accessory ${v} in ${a.id}`);
    }
  }

  // 30 normal clients bound to archetypeId (20 of them always look the same), 5 VIP/festive clients have fixedLook: true
  const clients = data.clients.clients;
  const normalClients = clients.filter((c) => c.tier === 'normal' && !c.festive);
  const heroClients = clients.filter((c) => c.tier === 'vip' || c.festive);
  assert.equal(normalClients.length, 31);
  assert.equal(heroClients.length, 5);
  for (const nc of normalClients) {
    assert.ok(nc.archetypeId && archById[nc.archetypeId], `normal client ${nc.id} missing valid archetypeId`);
  }
  for (const hc of heroClients) {
    assert.equal(hc.fixedLook, true, `hero client ${hc.id} must have fixedLook: true`);
    const app1 = pickClientAppearance(hc, archById, 11111, []);
    const app2 = pickClientAppearance(hc, archById, 99999, []);
    assert.equal(app1.isFixedHero, true);
    assert.deepEqual(app1.look, hc.look);
    assert.deepEqual(app2.look, hc.look);
    assert.equal(app1.displayName, hc.name);
  }

  // Determinism check
  const sampleClient = normalClients[0];
  const detA = pickClientAppearance(sampleClient, archById, 424242, []);
  const detB = pickClientAppearance(sampleClient, archById, 424242, []);
  assert.deepEqual(detA, detB);
  const resolvedDet = resolveClientLook(
    { clientId: sampleClient.id, archetypeId: detA.archetypeId, lookSeed: detA.lookSeed },
    clientsById,
    archById
  );
  assert.deepEqual(resolvedDet, detA.look);

  // 70-sample diversity & guardrail verification (10 samples per archetype)
  const silverSet = new Set(['#565452', '#75787E', '#989BA1', '#C8C9CC', '#EAE5DC']);
  const facialHairSet = new Set(['mustache', 'beard', 'beard_eyebags']);
  const festiveProps = new Set(['santa_hat', 'reindeer_headband', 'santa_ribbon', 'festive_scarf', 'festive_sweater', 'santa_coat']);
  const sampleFps = new Set();

  for (const arch of archList) {
    for (let i = 0; i < 10; i += 1) {
      const seed = deriveSeed(20261225 + i * 7919, `${arch.id}:${i}`);
      const look = generateLookFromArchetype(arch, seed);
      if (look.gender !== 'm') {
        assert.equal(facialHairSet.has(look.facialMark), false, `female got facial hair in ${arch.id}`);
      }
      if (arch.allowSilverHair === false) {
        assert.equal(silverSet.has(String(look.hairColor).toUpperCase()), false, `young archetype ${arch.id} got silver hair`);
      }
      assert.equal(look.festiveProp, null);
      assert.equal(festiveProps.has(look.accessory), false);
      assert.equal(festiveProps.has(look.outfit), false);
      sampleFps.add(`${arch.id}|${look.gender}|${look.faceShape}|${look.skinTone}|${look.hairStyle}|${look.hairColor}|${look.outfit}|${look.outfitColor}|${look.accessory || 'none'}`);
    }
  }
  assert.ok(sampleFps.size >= 55, `Expected high diversity across 70 samples, got ${sampleFps.size}`);

  // recentSpawnKeys stays <= 8 and avoids immediate duplicates across consecutive spawns
  const s = createInitialState(161616, data);
  const seenNames = [];
  for (let i = 0; i < 12; i += 1) {
    const r = startConsult(s, data, 'cli_office_bride');
    assert.equal(r.ok, true);
    assert.ok(s.recentSpawnKeys.length <= MAX_RECENT_SPAWN_KEYS);
    assert.ok(s.activeConsult.lookSeed !== null && Number.isFinite(s.activeConsult.lookSeed));
    seenNames.push(s.activeConsult.displayName);
    if (i > 0) {
      assert.notEqual(seenNames[i], seenNames[i - 1], 'consecutive spawns should avoid repeating same displayName');
    }
    s.activeConsult = null;
  }

  // Legacy save compatibility (missing lookSeed / NaN lookSeed -> null, no NaN, fallback to baseClient.look)
  const legacySave = normalizeState({
    day: 5,
    activeConsult: { consultId: 'con_old', clientId: 'cli_office_bride', mode: 'inject', patience: 90, maxPatience: 100 },
    album: [{ id: 'alb_old', day: 2, clientId: 'cli_sugar_uncle', clientName: 'เฮียต๋อง', lookSeed: NaN }],
    recentSpawnKeys: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
  }, data);
  assert.equal(legacySave.activeConsult.lookSeed, null);
  assert.equal(legacySave.album[0].lookSeed, null);
  assert.equal(legacySave.recentSpawnKeys.length, 8);
  const fallbackLook = resolveClientLook(legacySave.activeConsult, clientsById, archById);
  assert.deepEqual(fallbackLook, clientsById.cli_office_bride.look);

  // Compact heavy save check (< 60,000 bytes, zero embedded look/svg in history)
  const heavy = createInitialState(999016, data);
  for (let i = 0; i < 24; i += 1) {
    const c = normalClients[i % normalClients.length];
    const app = pickClientAppearance(c, archById, deriveSeed(999016, `h${i}`), []);
    heavy.album.push({
      id: `alb_${i}`,
      day: i + 1,
      clientId: c.id,
      archetypeId: app.archetypeId,
      lookSeed: app.lookSeed,
      displayName: app.displayName,
      roleLabel: app.roleLabel,
      clientName: app.displayName,
      mode: c.preferredMode,
      stars: 5,
      faceMood: 'glow',
      failStyle: null,
      legendTitle: 'หน้าใสออร่าตัวท็อป',
    });
  }
  for (let i = 0; i < 12; i += 1) {
    const c = normalClients[i % normalClients.length];
    const app = pickClientAppearance(c, archById, deriveSeed(888016, `p${i}`), []);
    heavy.pendingReviews.push({
      id: `pnd_${i}`,
      day: i + 1,
      staffId: 'stf_1',
      staffName: 'หมอเต้',
      staffTrait: 'มือเบา',
      staffExcuse: 'ทำเต็มที่แล้วครับหมอ',
      clientId: c.id,
      archetypeId: app.archetypeId,
      lookSeed: app.lookSeed,
      displayName: app.displayName,
      roleLabel: app.roleLabel,
      clientName: app.displayName,
      mode: 'inject',
      courseId: 'inj_std',
      courseName: 'โบท็อกซ์',
      agreedPrice: 3000,
      usedGradeId: 'clinic_std',
      usedGradeName: 'ของแท้คลินิกมาตรฐาน',
      swappedByStaff: false,
      effectiveCost: 850,
      score: 88,
      stars: 5,
      faceMood: 'glow',
      failStyle: null,
    });
  }
  for (let i = 0; i < 30; i += 1) {
    heavy.reviews.push({ id: `rev_${i}`, day: i + 1, profile: 'praise', clientName: `คุณลูกค้า ${i}`, stars: 5, text: 'รีวิวทดสอบความยาวข้อความภาษาไทยเพื่อให้แน่ใจว่าขนาดเซฟไม่เกินงบ', resolved: false, pinned: false });
  }
  for (let i = 0; i < 20; i += 1) {
    heavy.delayedReviews.push({ id: `dly_${i}`, dueDay: i + 5, clientId: 'cli_office_bride', archetypeId: 'office_young', lookSeed: 12345 + i, displayName: 'คุณแป้ง', roleLabel: 'สาวออฟฟิศ', clientName: 'คุณแป้ง', gradeName: 'ของหิ้วไร้ อย.', courseName: 'กล่องทอง (ฉีด)', severity: 'high' });
  }
  heavy.recentSpawnKeys = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8'];
  const heavyBytes = getSaveByteLength(heavy);
  assert.ok(heavyBytes < MAX_SAVE_BYTES, `Heavy v0.1.6 save (${heavyBytes} bytes) must be < ${MAX_SAVE_BYTES}`);
  const serialized = JSON.stringify(normalizeState(heavy, data));
  assert.equal(serialized.includes('<svg'), false);
  assert.equal(serialized.includes('"look":'), false);
});

test('16. v0.1.7 consult room SVG guardrails, 32 clients tabletop props, spoiler hiding, live dialogue & expression', async () => {
  const consultSvgSrc = readFileSync(resolve(ROOT, 'src/consult-svg.js'), 'utf8');
  assert.equal(consultSvgSrc.includes('.innerHTML'), false);
  assert.equal(consultSvgSrc.includes('<filter'), false);
  assert.equal(consultSvgSrc.includes('feGaussianBlur'), false);
  assert.equal(consultSvgSrc.includes('blur('), false);
  assert.equal(consultSvgSrc.includes('requestAnimationFrame'), false);
  assert.equal(/stroke="#(000|1|2)/.test(consultSvgSrc), false);
  assert.equal(/stroke:\s*'#(000|1|2)/.test(consultSvgSrc), false);
  const heavyStrokes = [...consultSvgSrc.matchAll(/'stroke-width':\s*([0-9.]+)/g)].filter((m) => Number(m[1]) >= 1.5);
  assert.equal(heavyStrokes.length, 0, `unexpected heavy strokes in consult-svg.js: ${heavyStrokes.map((m) => m[0]).join(', ')}`);

  const consultMod = await import('../src/consult-svg.js');
  assert.equal(typeof consultMod.createConsultBackdropSvg, 'function');
  assert.equal(typeof consultMod.createConsultForegroundSvg, 'function');
  assert.equal(typeof consultMod.resolveConsultPropPositions, 'function');

  // Every client (all 36) has propType & spotReply on all clues, and tabletop positions stay inside 390x256
  const clients = data.clients.clients || [];
  assert.equal(clients.length, 36);
  for (const c of clients) {
    assert.ok(Array.isArray(c.clues) && c.clues.length >= 2, `client ${c.id} missing clues`);
    const placed = consultMod.resolveConsultPropPositions(c.clues);
    assert.equal(placed.length, c.clues.length);
    for (let i = 0; i < placed.length; i += 1) {
      const p = placed[i];
      assert.ok(p.clue.propType && typeof p.clue.propType === 'string', `missing propType on ${p.clueId}`);
      assert.ok(p.clue.spotReply && !p.clue.spotReply.includes('สังเกตเห็น:'), `missing or spoiler spotReply on ${p.clueId}`);
      assert.ok(p.x >= 60 && p.x <= 340, `prop x out of bounds on ${p.clueId}: ${p.x}`);
      assert.ok(p.y >= 220 && p.y <= 275, `prop y out of desk bounds on ${p.clueId}: ${p.y}`);
      if (i > 0) {
        assert.ok(Math.abs(p.x - placed[i - 1].x) >= 70, `props too close on ${c.id}`);
      }
    }
  }

  // Initial consult without sales staff hides all spoilers; inspecting clue updates live dialogue (no 'สังเกตเห็น:') & expression
  const st = createInitialState(2026017, data);
  const start = startConsult(st, data, 'cli_office_bride');
  assert.equal(start.ok, true);
  assert.equal(st.activeConsult.revealedSecrets.length, 0);
  assert.equal(st.activeConsult.lastDialogue, start.client.openingLine);
  assert.equal(st.activeConsult.consultExpression, 'neutral');

  const clueRes = inspectClue(st, data, start.client.clues[0].id);
  assert.equal(clueRes.ok, true);
  assert.equal(st.activeConsult.lastDialogue.includes('สังเกตเห็น:'), false);
  assert.equal(st.activeConsult.lastDialogue, start.client.clues[0].spotReply);
  assert.equal(st.activeConsult.consultExpression, 'awkward');
  assert.ok(st.activeConsult.revealedSecrets.includes(start.client.clues[0].revealsSecret));

  // Asking unlocked secret topic updates dialogue & expression and preserves v0.1.6 appearance fields
  const askRes = askConsultTopic(st, data, start.client.clues[0].unlockTopicId);
  assert.equal(askRes.ok, true);
  assert.notEqual(st.activeConsult.lastDialogue, start.client.clues[0].spotReply);
  assert.ok(['awkward', 'suspicious', 'annoyed', 'happy', 'neutral'].includes(st.activeConsult.consultExpression));
  assert.ok(st.activeConsult.archetypeId && Number.isInteger(st.activeConsult.lookSeed));

  // With clinic_sales staff hired, pre-screening still reveals 1 secret on start
  const stSales = createInitialState(2026018, data);
  stSales.staff.push({ id: 'stf_sales_1', roleId: 'clinic_sales', name: 'น้องมิลค์', dailyWage: 400, slotId: null });
  startConsult(stSales, data, 'cli_office_bride');
  assert.ok(stSales.activeConsult.revealedSecrets.length >= 1);

  // v0.1.7-r2: 2-column grid, full-row secret topic, contained vertical scroll, bottom fade cue, and toast cleanup
  const cssSrc = readFileSync(resolve(ROOT, 'src/paper.css'), 'utf8');
  const uiSrc = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  assert.ok(cssSrc.includes('.consult-topics-grid'));
  assert.ok(cssSrc.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'));
  assert.ok(cssSrc.includes('grid-column: 1 / -1'));
  assert.ok(cssSrc.includes('overscroll-behavior-y: contain'));
  assert.ok(cssSrc.includes('touch-action: pan-y'));
  assert.ok(cssSrc.includes('.consult-topics-fade'));
  assert.ok(uiSrc.includes('function clearToast()'));
  assert.ok(uiSrc.includes('clearToast();'));
  for (const topic of data.consultTopics.topics || []) {
    assert.equal(topic.label.includes('...'), false, `ellipsis in topic ${topic.id}`);
    assert.equal(topic.label.includes('…'), false, `unicode ellipsis in topic ${topic.id}`);
  }
});

test('17. v0.1.8 supply-svg guardrails, mode-matched supply effects, accurate deal/profit estimate & zero spoiler', async () => {
  const supplySvgSrc = readFileSync(resolve(ROOT, 'src/supply-svg.js'), 'utf8');
  assert.equal(supplySvgSrc.includes('.innerHTML'), false);
  assert.equal(supplySvgSrc.includes('<filter'), false);
  assert.equal(supplySvgSrc.includes('feGaussianBlur'), false);
  assert.equal(supplySvgSrc.includes('blur('), false);
  assert.equal(supplySvgSrc.includes('requestAnimationFrame'), false);
  assert.equal(supplySvgSrc.includes('<canvas'), false);
  assert.equal(/stroke="#(000|1|2)/.test(supplySvgSrc), false);
  assert.equal(/stroke:\s*'#(000|1|2)/.test(supplySvgSrc), false);
  const heavyStrokes = [...supplySvgSrc.matchAll(/'stroke-width':\s*([0-9.]+)/g)].filter((m) => Number(m[1]) >= 1.5);
  assert.equal(heavyStrokes.length, 0, `unexpected heavy strokes in supply-svg.js: ${heavyStrokes.map((m) => m[0]).join(', ')}`);

  // Banned legacy words/keys & emoji check in supply-svg.js
  for (const banned of ['ซอย 9', 'หอนี้มีเรื่อง', '99/1', 'ต้าวอ้วน', 'คุณบอย', 'หมอภัทร', 'cs9_', 'mtn_']) {
    assert.equal(supplySvgSrc.includes(banned), false, `banned token ${banned} in supply-svg.js`);
  }
  assert.equal(/\p{Extended_Pictographic}/u.test(supplySvgSrc), false, 'emoji found in supply-svg.js');

  const supplyMod = await import('../src/supply-svg.js');
  assert.equal(typeof supplyMod.createSupplyBoxSvg, 'function');
  assert.equal(typeof supplyMod.createTrickIconSvg, 'function');

  // Mode-matched effect copy across all 6 grades (inject must never mention เส้นสั่น / เส้นจาง)
  const grades = data.supplies.grades || [];
  assert.equal(grades.length, 6);
  for (const g of grades) {
    for (const m of ['inject', 'incision', 'surgery']) {
      const eff = getSupplyModeEffect(g, m);
      assert.ok(eff.length >= 6, `missing effectByMode.${m} on ${g.id}`);
    }
    const injEff = getSupplyModeEffect(g, 'inject');
    assert.equal(injEff.includes('เส้นสั่น'), false, `cross-mode copy in inject for ${g.id}: ${injEff}`);
    assert.equal(injEff.includes('เส้นจาง'), false, `cross-mode copy in inject for ${g.id}: ${injEff}`);
  }

  // Course pitch quote accuracy
  const goldInj = data.treatments.courses.find((c) => c.id === 'inj_gold');
  const hardSell = data.treatments.pitchStyles.find((p) => p.id === 'hard_sell');
  const quote = computeCoursePitchQuote(goldInj, hardSell);
  assert.equal(quote.agreedPrice, Math.round(goldInj.price * hardSell.priceMult));
  assert.equal(quote.expectLevel, 'high');

  // Cabinet estimate must match selectCabinetLoadout effectiveCost & profit exactly, and never spoil unrevealed secrets
  const s = createInitialState(2026018, data);
  startConsult(s, data, 'cli_qr_hunter');
  // Without spotting clues, revealedSecrets is empty (cli_qr_hunter secretly has box_checker)
  assert.equal(s.activeConsult.revealedSecrets.length, 0);
  const pitched = pitchCourse(s, data, 'inj_gold', 'direct');
  assert.equal(pitched.ok, true);
  assert.equal(s.activeCase.revealedSecrets.length, 0);

  const estHidden = computeCabinetEstimate(data, s.activeCase, {
    gradeId: 'counterfeit',
    tricks: ['dilute_saline', 'box_swap'],
  });
  assert.equal(estHidden.knowsBoxWatch, false, 'must not spoil box_checker before discovery');
  assert.equal(estHidden.isGradeLower, true);

  // Now simulate discovered box_checker secret -> knowsBoxWatch becomes true
  s.activeCase.revealedSecrets = ['box_checker'];
  const estKnown = computeCabinetEstimate(data, s.activeCase, {
    gradeId: 'counterfeit',
    tricks: ['dilute_saline', 'box_swap'],
  });
  assert.equal(estKnown.knowsBoxWatch, true);
  assert.equal(estKnown.riskLevel, 'high');

  // Execute real selectCabinetLoadout and verify effectiveCost matches estimate 100%
  const loaded = selectCabinetLoadout(s, data, {
    gradeId: 'counterfeit',
    tricks: ['dilute_saline', 'box_swap'],
  });
  assert.equal(loaded.ok, true);
  assert.equal(loaded.loadout.effectiveCost, estKnown.effectiveCost);
  assert.equal(s.activeCase.agreedPrice - loaded.loadout.effectiveCost, estKnown.projectedProfit);
});

test('18. v0.1.9 treatment-svg & minigames guardrails, computeSyringePokePose determinism, 6-grade liquid colors, iOS pointer/rAF safety & zero duplicate bust toast', async () => {
  const treatSvgSrc = readFileSync(resolve(ROOT, 'src/treatment-svg.js'), 'utf8');
  const mgSrc = readFileSync(resolve(ROOT, 'src/minigames.js'), 'utf8');
  const uiSrc = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');

  for (const [name, src] of [['treatment-svg.js', treatSvgSrc], ['minigames.js', mgSrc]]) {
    assert.equal(src.includes('.innerHTML'), false, `.innerHTML in ${name}`);
    assert.equal(src.includes('<filter'), false, `<filter in ${name}`);
    assert.equal(src.includes('feGaussianBlur'), false, `feGaussianBlur in ${name}`);
    assert.equal(src.includes('blur('), false, `blur( in ${name}`);
    assert.equal(src.includes('<canvas'), false, `<canvas in ${name}`);
    assert.equal(/stroke="#000/.test(src), false, `#000 stroke in ${name}`);
    assert.equal(/stroke:\s*'#000/.test(src), false, `#000 stroke in ${name}`);
    assert.equal(/\p{Extended_Pictographic}/u.test(src), false, `emoji in ${name}`);
    for (const banned of ['ซอย 9', 'หอนี้มีเรื่อง', '99/1', 'ต้าวอ้วน', 'คุณบอย', 'หมอภัทร', 'cs9_', 'mtn_']) {
      assert.equal(src.includes(banned), false, `banned token ${banned} in ${name}`);
    }
  }

  // iOS Safari pointer/rAF/timer hardening checks in src/minigames.js
  assert.ok(mgSrc.includes("addWindowListener('pointerup'"));
  assert.ok(mgSrc.includes("addWindowListener('pointercancel'"));
  assert.ok(mgSrc.includes('activePointers'));
  assert.ok(mgSrc.includes("addWindowListener('blur'"));
  assert.ok(mgSrc.includes("addWindowListener('pagehide'"));
  assert.ok(mgSrc.includes("'visibilitychange'"));
  assert.ok(mgSrc.includes('cancelAnimationFrame'));
  assert.ok(mgSrc.includes('clearTimeout(transitionTimer)'));

  // Duplicate bust toast must NOT be emitted when entering minigame
  assert.equal(uiSrc.includes('showToast(r.loadout.boxCheckMessage)'), false, 'must not duplicate bust warning in bottom toast');

  const treatMod = await import('../src/treatment-svg.js');
  assert.equal(typeof treatMod.createTreatmentBackdropSvg, 'function');
  assert.equal(typeof treatMod.createTreatmentBibSvg, 'function');

  const mgMod = await import('../src/minigames.js');
  assert.equal(typeof mgMod.computeSyringePokePose, 'function');
  assert.equal(typeof mgMod.getSupplyLiquidPalette, 'function');
  assert.equal(mgMod.getActiveRafCount(), 0);

  // Deterministic computeSyringePokePose verification across all 3 tiers
  const pPerf1 = mgMod.computeSyringePokePose('perfect', { x: 116, y: 141 }, { x: 4, y: -3 }, 'left');
  const pPerf2 = mgMod.computeSyringePokePose('perfect', { x: 116, y: 141 }, { x: 4, y: -3 }, 'left');
  assert.deepEqual(pPerf1, pPerf2);
  assert.equal(pPerf1.offsetX, 0);
  assert.equal(pPerf1.offsetY, 0);
  assert.equal(pPerf1.plunger, 1);
  assert.equal(pPerf1.expression, 'happy');
  assert.equal(pPerf1.droplets.length, 0);

  const pGood = mgMod.computeSyringePokePose('good', { x: 172, y: 141 }, { x: 24, y: -19 }, 'right');
  assert.ok(Math.abs(pGood.offsetX) <= 8 && Math.abs(pGood.offsetY) <= 8, 'good offset must be clamped <= 8');
  assert.equal(pGood.plunger, 0.65);

  const pMiss = mgMod.computeSyringePokePose('miss', { x: 116, y: 141 }, { x: -9, y: 5 }, 'left');
  assert.ok(pMiss.tiltDeltaDeg >= 12 && pMiss.tiltDeltaDeg <= 18, `miss tiltDeltaDeg=${pMiss.tiltDeltaDeg}`);
  assert.equal(pMiss.droplets.length, 2);
  assert.equal(pMiss.expression, 'awkward');

  // All 6 supply grades from data/supplies.json mapped to distinct non-blood liquid colors
  const bloodRedPattern = /^#(8|9|a|b|c|d|e|f)[0-9a-f]0[0-9a-f]0[0-9a-f]$/i;
  for (const g of data.supplies.grades || []) {
    const pal = mgMod.getSupplyLiquidPalette(g.id);
    assert.equal(pal.id, g.id, `missing liquid palette for ${g.id}`);
    assert.equal(bloodRedPattern.test(pal.fill), false, `blood-like fill on ${g.id}: ${pal.fill}`);
    assert.equal(bloodRedPattern.test(pal.droplet), false, `blood-like droplet on ${g.id}: ${pal.droplet}`);
  }
});

test('19. v0.2.0 Before/After Thai course labels (no raw mode IDs), mode-matched result titles, secret_lab stock accounting & bluff deltas', () => {
  // 1) Thai course display label never leaks raw inject / incision / surgery
  for (const mode of ['inject', 'incision', 'surgery']) {
    const rawLabel = resolveCourseDisplayLabel(data, { courseName: mode, mode });
    assert.equal(/\b(inject|incision|surgery)\b/i.test(rawLabel), false, `raw mode leaked: ${rawLabel}`);
    const qaLabel = resolveCourseDisplayLabel(data, { courseName: `เคสทดสอบโหมด${mode}`, mode });
    assert.equal(/\b(inject|incision|surgery)\b/i.test(qaLabel), false, `raw mode leaked in QA label: ${qaLabel}`);
  }
  for (const c of data.treatments.courses || []) {
    const label = resolveCourseDisplayLabel(data, { courseId: c.id, courseName: c.shortName, mode: c.mode });
    assert.equal(/\b(inject|incision|surgery)\b/i.test(label), false, `raw mode leaked for ${c.id}: ${label}`);
  }

  // 2) Mode-matched result titles & failStyles across all 3 modes (inject never gets ดั้งคม/ดั้งเอียง)
  for (const stars of [1, 2, 3, 4, 5]) {
    for (let idx = 0; idx < 4; idx += 1) {
      const injTitle = resolveResultTitle('inject', stars, stars <= 2 ? 'one_cheek' : null, idx);
      assert.equal(injTitle.includes('ดั้งคม'), false, `inject leaked surgery title: ${injTitle}`);
      assert.equal(injTitle.includes('ดั้งเอียง'), false, `inject leaked surgery fail title: ${injTitle}`);
      assert.equal(injTitle.includes('สันจมูก'), false, `inject leaked surgery nose title: ${injTitle}`);
      assert.equal(injTitle.includes('รอยปะ'), false, `inject leaked incision title: ${injTitle}`);

      const incTitle = resolveResultTitle('incision', stars, stars <= 2 ? 'uneven_brow' : null, idx);
      assert.equal(incTitle.includes('ดั้งเอียง'), false, `incision leaked surgery title: ${incTitle}`);
      assert.equal(incTitle.includes('แก้มป่อง'), false, `incision leaked inject title: ${incTitle}`);

      const surTitle = resolveResultTitle('surgery', stars, stars <= 2 ? 'crooked_nose' : null, idx);
      assert.equal(surTitle.includes('แก้มป่อง'), false, `surgery leaked inject title: ${surTitle}`);
      assert.equal(surTitle.includes('คิ้วลอย'), false, `surgery leaked incision title: ${surTitle}`);
    }
  }
  assert.ok(['one_cheek', 'stiff_smile'].includes(resolveModeFailStyle('inject')));
  assert.equal(resolveModeFailStyle('incision'), 'uneven_brow');
  assert.equal(resolveModeFailStyle('surgery'), 'crooked_nose');

  // 3) secret_lab stock accounting: cash paid upfront on buySupply, cashDelta = +revenue on completeProcedure, profit = revenue - effectiveCost
  const s = createInitialState(2026020, data);
  const injSlot = s.buildings[0].floors[0].slots.find((sl) => sl.roomType === 'inject_room');
  injSlot.level = 3; // unlock secret_lab
  const secretUnitCost = getSupplyUnitCost(data, 'inject', 'secret_lab', false);
  assert.equal(secretUnitCost, 1913, 'secret_lab inject unit cost should be 850 * 2.25 = 1913');

  const cashBeforeBuy = s.cash;
  const bought = buySupply(s, data, 'inject', 'secret_lab', 1, false);
  assert.equal(bought.ok, true);
  assert.equal(s.cash, cashBeforeBuy - secretUnitCost);

  startConsult(s, data, 'cli_office_bride');
  const pitched = pitchCourse(s, data, 'inj_std', 'direct');
  assert.equal(pitched.ok, true);
  const loaded = selectCabinetLoadout(s, data, { gradeId: 'secret_lab', tricks: [] });
  assert.equal(loaded.ok, true);
  assert.equal(loaded.loadout.effectiveCost, secretUnitCost);

  const cashBeforeComplete = s.cash;
  const done = completeProcedure(s, data, { score: 92 });
  assert.equal(done.ok, true);
  assert.equal(done.result.effectiveCost, secretUnitCost);
  assert.equal(done.result.cashDelta, done.result.revenue);
  assert.equal(s.cash, cashBeforeComplete + done.result.revenue);
  assert.equal(done.result.profit, done.result.revenue - secretUnitCost);
  assert.equal(done.result.costSourceNote, 'หักซื้อสต็อกแล้ว');
  assert.equal(/\b(inject|incision|surgery)\b/i.test(done.result.courseName), false);
  assert.equal(done.result.legendTitle.includes('ดั้ง'), false);
  assert.ok(getClientFirstReaction('inject', 5, {}).length >= 10);

  // 4) Low-star bluff outcome records exact deltas (pageRiskDelta, reputationDelta, refundAmount)
  const sFail = createInitialState(2026021, data);
  startConsult(sFail, data, 'cli_rush_date');
  pitchCourse(sFail, data, 'inj_gold', 'direct');
  selectCabinetLoadout(sFail, data, { gradeId: 'counterfeit', tricks: ['dilute_saline'] });
  const failRes = completeProcedure(sFail, data, { score: 28 });
  assert.equal(failRes.ok, true);
  assert.equal(failRes.result.needsExcuse, true);
  assert.equal(failRes.result.isSwappedDown, true);

  const pageBefore = sFail.pageRisk;
  const repBefore = sFail.reputation;
  const exc = applyExcuse(sFail, data, 'wait_7_days');
  assert.equal(exc.ok, true);
  assert.equal(exc.outcome.countered, true);
  assert.equal(exc.outcome.pageRiskDelta, Math.round(sFail.pageRisk - pageBefore));
  assert.equal(exc.outcome.reputationDelta, Number((sFail.reputation - repBefore).toFixed(2)));
  assert.ok(exc.outcome.pageRiskDelta > 0);
  assert.ok(exc.outcome.reputationDelta < 0);
});


/* ===========================
 * v0.2.0-r2 DIALOGUE ENGINE
 * =========================== */

const HERO_IDS = ['vip_drama_actor', 'vip_2am_queen', 'xmas_date_couple', 'xmas_red_uncle', 'xmas_tree_streamer'];
const DIALOGUE_MODES = ['inject', 'incision', 'surgery', 'laser', 'mask', 'whiten', 'lift', 'hair'];
const THAI_TYPO_RE = /นะค่ะ|หมอค่ะ|ไหมค่ะ|หรอค่ะ|เหรอค่ะ|สิค่ะ|ครับ\s*ครับ|ค่ะ\s*ค่ะ|ค่ะ\s*คะ(?!แนน|เน)|คะ\s*ค่ะ|คะ\s*คะ(?!แนน|เน)/u;
const BROKEN_TEXT_RE = /[{}<>]|\bundefined\b|\bnull\b|\bNaN\b|\[object| {2,}|\s[!?,]/u;
const RAW_MODE_RE = /\b(inject|incision|surgery|laser|mask|whiten|lift|hair)\b/i;
const HAIR_WORDS_RE = /ทรงผม|สีผม|เส้นผม|ผมบ๊อบ|ผมยาว|ผมสั้น|ผมหงอก|ผมร่วง|ผมดัด|ผมหยักศก|รวบผม|มัดผม|ปัดผม|ทำผม|ปลูกผม|ไรผม|กอผม|ผมดก|ผมฟู|ผมแหว่ง/gu;
const MALE_FORBIDDEN_RE = /ค่ะ|หนู|เจ๊|ว่าที่เจ้าสาว|เจ้าแม่|คะ(?!แนน|เน)/u;
const FEMALE_FORBIDDEN_RE = /ครับ|เฮีย|ลุง|ว่าที่เจ้าบ่าว|พระเอก|ผม/u;

function assertGenderClean(text, gender, label) {
  if (gender === 'm') assert.ok(!MALE_FORBIDDEN_RE.test(text), `${label}: male line has female wording: ${text}`);
  else assert.ok(!FEMALE_FORBIDDEN_RE.test(text.replace(HAIR_WORDS_RE, '')), `${label}: female line has male wording: ${text}`);
}

function assertModeClean(text, mode, label) {
  assert.ok(!RAW_MODE_RE.test(text), `${label}: raw mode id: ${text}`);
  if (mode !== 'surgery') assert.ok(!/ดั้ง|จมูก/u.test(text), `${label}: nose wording in ${mode}: ${text}`);
  if (mode !== 'incision') assert.ok(!/เส้นสั่น|กรีด/u.test(text), `${label}: incision wording in ${mode}: ${text}`);
  if (mode === 'surgery') assert.ok(!text.includes('อีกข้าง'), `${label}: "อีกข้าง" in surgery: ${text}`);
}

function assertSafeText(text, label) {
  assert.equal(typeof text, 'string', `${label}: must be text`);
  assert.ok(text.trim().length > 0, `${label}: must not be blank`);
  assert.ok(!BROKEN_TEXT_RE.test(text), `${label}: broken text: ${text}`);
  assert.ok(!THAI_TYPO_RE.test(text), `${label}: Thai particle typo: ${text}`);
}

/** Collects every spoken/label entry (string or variant object) in the data files. */
function collectDialogueEntries() {
  const out = [];
  for (const c of data.clients.clients) {
    out.push([`${c.id}.openingLine`, c.openingLine]);
    for (const clue of c.clues || []) {
      out.push([`${c.id}.${clue.id}.spotReply`, clue.spotReply]);
      if (clue.hint) out.push([`${c.id}.${clue.id}.hint`, clue.hint]);
    }
  }
  for (const t of data.consultTopics.topics) {
    out.push([`${t.id}.hit`, t.replyHit], [`${t.id}.miss`, t.replyMiss]);
  }
  for (const e of data.reviews.excuses) {
    for (const k of ['label', 'shortLabel', 'replySuccess', 'replyCountered', 'replyFailed']) {
      if (e[k]) out.push([`${e.id}.${k}`, e[k]]);
    }
  }
  for (const [profile, list] of Object.entries(data.reviews.templates)) {
    list.forEach((entry, i) => out.push([`${profile}[${i}]`, entry]));
  }
  for (const t of data.staff.traits) out.push([`${t.id}.excuse`, t.excuse]);
  return out;
}

function walkStrings(value, visit, path = '') {
  if (typeof value === 'string') visit(value, path);
  else if (Array.isArray(value)) value.forEach((v, i) => walkStrings(v, visit, `${path}[${i}]`));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walkStrings(v, visit, `${path}.${k}`);
  }
}

/** Every treatment room open so every mode can be played. */
function createAllModesState(seed) {
  const s = createInitialState(seed, data);
  const slots = s.buildings.find((b) => b.id === 'main_clinic').floors.flatMap((f) => f.slots);
  ['inject_room', 'incision_room', 'surgery_room', 'laser_room', 'mask_room', 'whiten_room', 'lift_room', 'hair_room', 'brow_room'].forEach((roomType, i) => {
    slots[i].roomType = roomType;
    slots[i].level = Math.max(1, Number(slots[i].level) || 0);
  });
  return s;
}

/** Plays one full client journey through the real engine and returns every line that was shown. */
function playDialogueJourney({ seed, clientId, archetypeId = null, gender = null, mode, topicPick = 0, excusePick = 0 }) {
  // Private clone so a case can combine any archetype with any mode without touching shared data
  const local = {
    ...data,
    clients: {
      ...data.clients,
      clients: data.clients.clients.map((c) => (
        c.id === clientId ? { ...c, preferredMode: mode, ...(archetypeId ? { archetypeId } : {}) } : c
      )),
    },
  };
  const s = createAllModesState(seed);
  const lines = [];
  const start = startConsult(s, local, clientId, { gender });
  assert.equal(start.ok, true);
  assert.equal(start.consult.mode, mode);
  const seen = resolveClientLook(start.consult, local.clients, local.archetypes).gender;
  if (gender) assert.equal(seen, gender);
  lines.push(['displayName', start.consult.displayName], ['roleLabel', start.consult.roleLabel]);
  lines.push(['openingLine', start.consult.lastDialogue]);

  for (const clue of start.client.clues) lines.push([`spotReply:${clue.id}`, inspectClue(s, local, clue.id).dialogue]);
  const topics = getAvailableConsultTopics(s, local);
  lines.push(['topic', askConsultTopic(s, local, topics[topicPick % topics.length].id).reply]);

  const speaker = resolveRecordSpeaker(local, s.activeConsult);
  const course = local.treatments.courses.find((c) => c.mode === mode);
  if (s.activeConsult.walkedOut) {
    s.activeConsult.walkedOut = false;
    s.activeConsult.patience = 50;
  }
  s.activeConsult.patience = Math.max(50, s.activeConsult.patience);
  let pitched = pitchCourse(s, local, course.id, 'direct');
  for (let i = 0; i < 40 && !pitched.ok; i += 1) {
    lines.push(['pitchDeclined', s.activeConsult.lastDialogue]);
    s.activeConsult.walkedOut = false;
    s.activeConsult.patience = 90;
    pitched = pitchCourse(s, local, course.id, 'direct');
  }
  assert.equal(pitched.ok, true);

  for (const stars of [3, 5]) {
    for (const flags of [{}, { isFestive: true }, { isVip: true }]) {
      lines.push([`firstReaction:${stars}`, getClientFirstReaction(mode, stars, { ...flags, speaker })]);
    }
  }
  const { result } = completeProcedure(s, local, { score: 5 });
  assert.equal(result.needsExcuse, true);
  lines.push(['firstReaction', result.firstReaction], ['legendTitle', result.legendTitle], ['review', s.reviews[0].text]);

  const excuse = local.reviews.excuses[excusePick % local.reviews.excuses.length];
  lines.push(['excuseLabel', resolveExcuseLabel(excuse, mode)]);
  const { outcome } = applyExcuse(s, local, excuse.id);
  lines.push(['excuseUsed', outcome.excuseLabel], ['excuseReply', outcome.reply]);

  s.staff = [];
  s.inspectRisk = 0;
  s.delayedReviews = [{
    id: 'dly_case', dueDay: s.day + 1, clientId, archetypeId: result.archetypeId, lookSeed: result.lookSeed,
    displayName: result.displayName, roleLabel: result.roleLabel, clientName: result.clientName,
    gradeName: result.gradeName, courseName: result.courseName, severity: 'medium', ...(gender ? { gender } : {}),
  }];
  advanceDay(s, local);
  const late = s.reviews.find((r) => r.profile === 'delayed_backlash');
  assert.ok(late, 'delayed review must fire');
  lines.push(['delayedReview', late.text]);
  return { lines, gender: seen, bytes: getSaveByteLength(s) };
}

test('20. dialogue: token & fallback safety, legacy records without gender, exact voices, and purity', () => {
  assert.deepEqual([...DIALOGUE_TOKENS].sort(), ['courseName', 'doc', 'exclaimKa', 'ka', 'kha', 'modeLabel', 'naKa', 'name', 'role', 'self'].sort());
  const everyToken = DIALOGUE_TOKENS.map((t) => `ก{${t}}`).join(' ');
  for (const speaker of [undefined, null, {}, { gender: null }, { gender: 'x' }, { gender: 'f' }, { gender: 'm', voice: {} }]) {
    for (const entry of [everyToken, '{unknown}ข้อความ{ka}', ['ก{ka}', 'ข{self}'], { default: 'ค{kha}' }, { byMode: { inject: 'ง' } }]) {
      assertSafeText(formatDialogue(entry, { speaker }), JSON.stringify([speaker, entry]));
    }
  }
  for (const entry of [undefined, null, NaN, {}, []]) assert.equal(formatDialogue(entry, {}), '');
  assert.ok(!BROKEN_TEXT_RE.test(formatDialogue('ก {name} {role} {courseName} ข', { name: undefined, role: null, courseName: NaN })));

  const selfOf = (sp) => resolveSpeakerVoice(sp).self;
  assert.equal(selfOf({ gender: 'f', displayName: 'น้องแพร' }), 'หนู');
  assert.equal(selfOf({ gender: 'f', archetypeId: 'grad_late_night', displayName: 'คุณแพร' }), 'หนู');
  assert.equal(selfOf({ gender: 'f', displayName: 'เจ๊หงส์' }), 'เจ๊');
  assert.equal(selfOf({ gender: 'f', displayName: 'คุณแพร' }), 'เรา');
  for (const p of ['คุณ', 'พี่', 'น้อง']) assert.equal(selfOf({ gender: 'm', prefix: p }), 'ผม');
  assert.equal(selfOf({ gender: 'm', displayName: 'เฮียชัย' }), 'เฮีย');
  assert.equal(selfOf({ gender: 'm', displayName: 'คุณลุงแซม' }), 'ลุง');
  assert.deepEqual(
    (({ self, ka, kha, naKa, doc }) => ({ self, ka, kha, naKa, doc }))(resolveSpeakerVoice({})),
    { self: 'เรา', ka: '', kha: '', naKa: 'นะ', doc: 'คุณหมอ' }
  );

  // A particle in front of "คะแนน / คะเน" must not swallow the word
  assert.equal(formatDialogue('ให้{ka} คะแนนเต็ม', { speaker: { gender: 'f' } }), 'ให้ค่ะ คะแนนเต็ม');
  assert.equal(formatDialogue('ลอง{naKa} คะเนดู', { speaker: { gender: 'f' } }), 'ลองนะคะ คะเนดู');

  // Same seed -> same variant
  const list = ['หนึ่ง', 'สอง', 'สาม'];
  assert.equal(pickDialogueVariant(list, {}, 'a'), pickDialogueVariant(list, {}, 'a'));
  assert.equal(new Set(Array.from({ length: 30 }, (_, i) => pickDialogueVariant(list, {}, i))).size, 3);

  // Old records: face decides the voice, unknown people stay neutral
  assert.equal(formatClientLine(data, { clientId: 'xmas_red_uncle' }, '{self}{ka}'), 'ลุงครับ');
  assert.equal(formatClientLine(data, { clientId: 'cli_office_bride' }, 'จริง{ka}'), 'จริงค่ะ');
  assert.equal(formatClientLine(data, { clientName: 'ลูกค้าเก่า' }, '{self}ว่าดี{naKa}'), 'เราว่าดีนะ');
  assert.equal(formatClientLine(data, null, 'ดี{ka}'), 'ดี');
  const old = createInitialState(5, data);
  old.delayedReviews = [{ id: 'dly_old', dueDay: old.day + 1, clientName: 'ลูกค้าเก่า', gradeName: 'x', courseName: 'กล่องทอง (ฉีด)', severity: 'high' }];
  advanceDay(old, data);
  const oldText = old.reviews.find((r) => r.profile === 'delayed_backlash').text;
  assertSafeText(oldText, 'legacy delayed');
  assert.ok(!/ครับ|ค่ะ|คะ(?!แนน|เน)|หนู|ผม/u.test(oldText), oldText);
});

test('21. dialogue: Thai particle spelling lint over all copy, raw and formatted', () => {
  for (const f of ['data', 'src'].flatMap((d) => walkFiles(resolve(ROOT, d)))) {
    if (!['.js', '.json'].includes(extname(f)) || f.endsWith('dialogue.js')) continue;
    const hit = readFileSync(f, 'utf8').match(THAI_TYPO_RE);
    assert.equal(hit, null, `Thai typo "${hit?.[0]}" in ${f}`);
  }
  const speakers = [{}, { gender: 'm' }, { gender: 'm', prefix: 'ลุง' }, { gender: 'm', prefix: 'เฮีย' }, { gender: 'f' }, { gender: 'f', prefix: 'เจ๊' }, { gender: 'f', prefix: 'น้อง' }];
  for (const [label, entry] of collectDialogueEntries()) {
    for (const speaker of speakers) {
      for (const mode of ['', ...DIALOGUE_MODES]) assertSafeText(formatDialogue(entry, createDialogueContext(speaker, { mode })), label);
    }
  }
});

test('22. dialogue: gender consistency for 5 heroes and every archetype in each supported gender', () => {
  let checked = 0;
  const check = (opts, label) => {
    const run = playDialogueJourney(opts);
    for (const [kind, text] of run.lines) assertGenderClean(text, run.gender, `${label}/${kind}`);
    checked += 1;
  };
  HERO_IDS.forEach((clientId, i) => DIALOGUE_MODES.forEach((mode, m) => check({ seed: 2200 + i * 10 + m, clientId, mode, topicPick: i + m, excusePick: m }, `${clientId}/${mode}`)));
  data.archetypes.archetypes.forEach((a, i) => {
    for (const gender of a.allowedGenders) {
      DIALOGUE_MODES.forEach((mode, m) => check({ seed: 2300 + i * 10 + m, clientId: 'cli_rush_date', archetypeId: a.id, gender, mode, topicPick: i + m, excusePick: i + m }, `${a.id}/${gender}/${mode}`));
      for (const role of a.rolePool) assertGenderClean(role, gender, `${a.id}.rolePool`);
    }
  });
  assert.ok(checked >= 45);

  // Every normal client and every entry, both ways (covers lines the journeys did not land on)
  for (const [label, entry] of collectDialogueEntries()) {
    if (HERO_IDS.some((id) => label.startsWith(id))) continue;
    for (const mode of DIALOGUE_MODES) {
      assertGenderClean(formatDialogue(entry, createDialogueContext({ gender: 'm' }, { mode })), 'm', label);
      assertGenderClean(formatDialogue(entry, createDialogueContext({ gender: 'f' }, { mode })), 'f', label);
    }
  }
  assert.equal(
    getClientFirstReaction('incision', 5, { isFestive: true, speaker: resolveRecordSpeaker(data, { clientId: 'xmas_red_uncle' }) }),
    'ทันงานคริสต์มาสคืนนี้พอดีเลยครับหมอ! ถ่ายรูปใต้ไฟคริสต์มาสต้องปังสุดในย่านแน่!'
  );
  for (const [name, g] of Object.entries(data.staff.nameGender)) {
    assert.ok(data.staff.namePool.includes(name), `nameGender has unknown staff ${name}`);
    for (const t of data.staff.traits) assertGenderClean(formatStaffLine(data, name, t.excuse), g, name);
  }
});

test('23. dialogue: speech, labels & titles match the treatment mode and never show raw mode ids', () => {
  const spoken = collectDialogueEntries();
  for (const mode of DIALOGUE_MODES) {
    for (const [label, entry] of spoken) assertModeClean(formatDialogue(entry, createDialogueContext({ gender: 'f' }, { mode })), mode, label);
    for (const list of Object.values(RESULT_TITLES_BY_MODE[mode])) for (const title of list) assertModeClean(title, mode, 'title');
    for (const g of data.supplies.grades) {
      assertModeClean(g.desc, mode, `${g.id}.desc`);
      const fx = g.effectByMode?.[mode];
      if (typeof fx === 'string') assertModeClean(fx, mode, `${g.id}.effectByMode`);
    }
    for (const stars of [3, 4, 5]) assertModeClean(getClientFirstReaction(mode, stars, {}), mode, 'reaction');
  }
  const refund = data.reviews.excuses.find((e) => e.id === 'free_fix_refund');
  assert.equal(resolveExcuseLabel(refund, 'surgery'), 'เสนอแก้ให้ฟรี / คืนเงินบางส่วน');

  // Any data string written in Thai is player copy: it may not contain a raw mode id
  for (const [name, value] of Object.entries(data)) {
    walkStrings(value, (s, path) => {
      if (/[\u0E00-\u0E7F]/u.test(s)) assert.ok(!RAW_MODE_RE.test(s), `${name}${path}: ${s}`);
    });
  }
  const ui = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  const mg = readFileSync(resolve(ROOT, 'src/minigames.js'), 'utf8');
  assert.ok(!/label \|\| (consult\.)?mode;/.test(ui), 'ui.js must fall back to a Thai mode label');
  assert.ok(!mg.includes('`มินิเกม ${mode}`'));
});

test('24. dialogue: 140-case deterministic fuzz, opening line to delayed review', (t) => {
  const combos = [];
  for (const mode of DIALOGUE_MODES) {
    for (const clientId of HERO_IDS) combos.push({ clientId, mode });
    for (const a of data.archetypes.archetypes) for (const gender of a.allowedGenders) combos.push({ clientId: null, archetypeId: a.id, gender, mode });
  }
  const normals = data.clients.clients.filter((c) => !HERO_IDS.includes(c.id) && !c.fixedLook).map((c) => c.id);
  const covered = new Set();
  let passed = 0;
  let lineCount = 0;
  let maxBytes = 0;
  for (let i = 0; i < 140; i += 1) {
    const combo = combos[i % combos.length];
    const opts = { ...combo, clientId: combo.clientId || normals[i % normals.length], seed: 77000 + i * 131, topicPick: i, excusePick: Math.floor(i / 3) };
    const run = playDialogueJourney(opts);
    assert.deepEqual(playDialogueJourney(opts).lines, run.lines, `case ${i} must be deterministic`);
    for (const [kind, text] of run.lines) {
      const label = `case ${i} ${JSON.stringify(combo)} ${kind}`;
      assertSafeText(text, label);
      assertGenderClean(text, run.gender, label);
      assertModeClean(text, combo.mode, label);
      lineCount += 1;
    }
    covered.add(JSON.stringify(combo));
    maxBytes = Math.max(maxBytes, run.bytes);
    passed += 1;
  }
  assert.equal(passed, 140);
  assert.equal(covered.size, combos.length);
  assert.ok(maxBytes < MAX_SAVE_BYTES);
  t.diagnostic(`dialogue fuzz ${passed}/140, ${lineCount} lines, ${combos.length} combinations`);
});

test('25. dialogue: future characters work from data alone (male, female, neutral, custom voice)', () => {
  const customVoice = { self: 'อั๊ว', ka: 'ครับ', kha: 'ครับ', naKa: 'นะครับ', doc: 'หมอครับ' };
  const mocks = [
    { id: 'mock_male', name: 'คุณใหม่', gender: 'm', expect: 'หมอครับ ผมมาแล้วครับ ดีไหมครับ รอนะครับ' },
    { id: 'mock_female', name: 'คุณใหม่', gender: 'f', expect: 'หมอคะ เรามาแล้วค่ะ ดีไหมคะ รอนะคะ' },
    { id: 'mock_neutral', name: 'แขกปริศนา', gender: 'neutral', expect: 'คุณหมอ เรามาแล้ว ดีไหม รอนะ' },
    { id: 'mock_custom', name: 'อาแปะใหม่', gender: 'm', voice: customVoice, expect: 'หมอครับ อั๊วมาแล้วครับ ดีไหมครับ รอนะครับ' },
  ];
  const line = '{doc} {self}มาแล้ว{ka} ดีไหม{kha} รอ{naKa}';
  const base = data.clients.clients.find((c) => c.id === 'cli_rush_date');
  const future = {
    ...data,
    clients: {
      ...data.clients,
      clients: mocks.map((m) => ({
        ...base, id: m.id, name: m.name, role: 'ลูกค้าใหม่', fixedLook: true, look: { ...base.look, gender: m.gender }, voice: m.voice, openingLine: line,
      })),
    },
  };
  for (const m of mocks) {
    const s = createInitialState(31, data);
    const start = startConsult(s, future, m.id);
    assert.equal(start.consult.lastDialogue, m.expect);
    const clue = inspectClue(s, future, base.clues[0].id);
    assertSafeText(clue.dialogue, m.id);
    const reply = askConsultTopic(s, future, 'ask_budget').reply;
    assertSafeText(reply, m.id);
    if (m.voice) assert.ok(reply.includes('ครับ') && !/ผม|เรา/u.test(reply), reply);
    if (m.gender === 'neutral') assert.ok(!/ครับ|ค่ะ|คะ(?!แนน|เน)|ผม|หนู/u.test(clue.dialogue + reply));
  }
  const byGender = { byGender: { male: 'ช{ka}', female: 'ญ{ka}' }, byVoice: { อั๊ว: 'อ{ka}' }, default: 'ก' };
  assert.equal(formatDialogue(byGender, { speaker: { gender: 'm' } }), 'ชครับ');
  assert.equal(formatDialogue(byGender, { speaker: { gender: 'f' } }), 'ญค่ะ');
  assert.equal(formatDialogue(byGender, { speaker: {} }), 'ก');
  assert.equal(formatDialogue(byGender, { speaker: { gender: 'm', voice: customVoice } }), 'อครับ');
});

test('26. dialogue: legacy words, markup & unsafe API guardrails, and capped save stays < 60,000 bytes', (t) => {
  const textFiles = ['src/dialogue.js', 'docs/DIALOGUE_GUIDE.md', ...readdirSync(resolve(ROOT, 'data')).map((f) => `data/${f}`)];
  const banned = ['.innerHTML', '<filter', 'blur(', 'Math.random(', 'requestAnimationFrame', 'ซอย 9', 'หอนี้มีเรื่อง', '99/1', 'ต้าวอ้วน', 'คุณบอย', 'หมอภัทร', 'cs9_', 'mtn_'];
  for (const f of textFiles) {
    const content = readFileSync(resolve(ROOT, f), 'utf8');
    for (const word of banned) assert.equal(content.includes(word), false, `${word} in ${f}`);
    assert.equal(/\p{Extended_Pictographic}/u.test(content), false, `emoji in ${f}`);
  }
  for (const token of ['document.', 'window.', 'Date.now']) {
    assert.equal(readFileSync(resolve(ROOT, 'src/dialogue.js'), 'utf8').includes(token), false, `dialogue.js must stay pure (${token})`);
  }

  // Every list at (or above) its cap, filled with the longest real lines
  const longest = (label) => collectDialogueEntries()
    .filter(([l]) => l.includes(label))
    .flatMap(([, e]) => DIALOGUE_MODES.map((mode) => formatDialogue(e, createDialogueContext({ gender: 'm' }, { mode }))))
    .sort((a, b) => b.length - a.length)[0];
  const s = createAllModesState(4242);
  startConsult(s, data, 'vip_drama_actor');
  pitchCourse(s, data, 'inj_gold', 'direct');
  if (s.activeCase) completeProcedure(s, data, { score: 5 });
  startConsult(s, data, 'cli_office_bride');
  const app = s.activeConsult;
  const who = { clientId: app.clientId, archetypeId: app.archetypeId, lookSeed: app.lookSeed, displayName: app.displayName, roleLabel: app.roleLabel, clientName: app.displayName };
  s.album = Array.from({ length: 24 }, (_, i) => ({ id: `alb_${i}`, day: i, ...who, mode: 'inject', stars: 1, faceMood: 'wild_fail', failStyle: 'one_cheek', legendTitle: 'หน้าผากตึงจนเลิกคิ้วไม่ได้' }));
  s.reviews = Array.from({ length: 30 }, (_, i) => ({ id: `rev_${i}`, day: i, profile: 'delayed_backlash', clientName: app.displayName, stars: 1, text: `${longest('delayed_backlash')} (มาตรฐาน (ผ่าตัด))`, resolved: false, pinned: false }));
  s.pendingReviews = Array.from({ length: 8 }, (_, i) => ({ id: `pnd_${i}`, day: i, staffId: 'stf_1', staffName: 'หมอแชมป์', staffTrait: 'มือเบา', staffExcuse: longest('.excuse'), ...who, mode: 'inject', courseId: 'inj_std', courseName: 'มาตรฐาน (ฉีด)', agreedPrice: 3000, usedGradeId: 'clinic_std', usedGradeName: 'ของแท้คลินิกมาตรฐาน', swappedByStaff: false, effectiveCost: 850, score: 30, stars: 1, faceMood: 'wild_fail', failStyle: 'one_cheek' }));
  s.delayedReviews = Array.from({ length: 20 }, (_, i) => ({ id: `dly_${i}`, dueDay: 99, ...who, gradeName: 'ของแท้คลินิกมาตรฐาน', courseName: 'มาตรฐาน (ผ่าตัด)', severity: 'high' }));
  const bytes = getSaveByteLength(s);
  assert.ok(bytes < 60000 && bytes < MAX_SAVE_BYTES, `capped save is ${bytes} bytes`);
  t.diagnostic(`capped save ${bytes} bytes`);
});

/* ===========================
 * v0.2.1 STOCK TAB
 * =========================== */

function readStockTabSource() {
  const ui = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  return ui.slice(ui.indexOf('function renderCabinetTab()'), ui.indexOf('function renderStaffTab()'));
}

test('27. stock tab: reuses supply-svg & mode effects, Thai mode names only, no cross-mode copy, scoped CSS guardrails', () => {
  const src = readStockTabSource();
  assert.ok(src.length > 1000);
  for (const need of ['createSupplyIcon(g.id', 'getSupplyModeEffect(g, mode)', 'buySupply(state', 'buyRepDeal(state', 'buyBtn(1), buyBtn(3)', 'ซื้อหักเงินสดทันที · ตอนทำเคสตัดสต็อก', 'ยังไม่มีห้องโหมดนี้']) {
    assert.ok(src.includes(need), `stock tab must include ${need}`);
  }
  assert.ok(!/\$\{(mode|m|offer\.mode)\}/.test(src), 'raw mode id must not be interpolated into copy');
  assert.ok(!src.includes('g.desc'), 'generic desc is not mode-matched');
  for (const word of ['requestAnimationFrame', '.innerHTML', 'blur(', '<canvas', '99/1']) assert.ok(!src.includes(word), word);

  for (const mode of DIALOGUE_MODES) {
    for (const g of data.supplies.grades) {
      const fx = getSupplyModeEffect(g, mode);
      assertSafeText(fx, `${g.id} ${mode}`);
      assertModeClean(fx, mode, `${g.id} ${mode}`);
      assert.ok(!/\.\.\.|…/u.test(fx));
    }
  }
  const css = readFileSync(resolve(ROOT, 'src/paper.css'), 'utf8');
  const stockCss = css.slice(css.indexOf('/* Tab: Stock & Ordering (v0.2.1)'));
  assert.ok(stockCss.includes('.stock-grid'));
  assert.ok(!/filter|blur|--border-ink|will-change|ellipsis/.test(stockCss));
});

test('28. stock tab: rep deal offer matches buyRepDeal for all 4 deals, hides the mystery grade, and never mutates state', () => {
  assert.equal(data.supplies.repDeals.length, 4);
  for (const deal of data.supplies.repDeals) {
    const s = createInitialState(21, data);
    s.dailyRepDeal = { ...deal, bought: false };
    const before = structuredClone(s);
    const offer = getRepDealOffer(s, data);
    assert.deepEqual(s, before, 'getRepDealOffer must be read-only');
    for (const text of [offer.title, offer.repName, offer.gradeLabel, offer.riskLabel]) {
      assertSafeText(text, deal.id);
      assertModeClean(text, deal.mode, deal.id);
    }
    if (deal.mystery) {
      assert.equal(offer.gradeId, null);
      assert.equal(offer.discountPct, 0);
      assert.ok(offer.regularMin < offer.regularMax);
    } else {
      assert.equal(offer.regularMax, getSupplyUnitCost(data, deal.mode, deal.gradeId) * deal.qty);
      assert.ok(offer.discountPct > 0 && offer.discountPct < 100);
    }
    const stockBefore = getStockOverview(s).total;
    const r = buyRepDeal(s, data, deal.id);
    assert.equal(r.ok, true, 'a deal for a mode without a room stays purchasable');
    assert.equal(s.cash, before.cash - offer.price);
    assert.equal(getStockOverview(s).total - stockBefore, deal.mystery ? 0 : offer.qty);
    assert.equal(s.mysteryCrates.length, deal.mystery ? offer.qty : 0);
    assert.equal(getRepDealOffer(s, data).bought, true);
    assert.equal(buyRepDeal(s, data, deal.id).ok, false);

    const poor = createInitialState(21, data);
    poor.dailyRepDeal = { ...deal, bought: false };
    poor.cash = 10;
    const poorOffer = getRepDealOffer(poor, data);
    assert.equal(poorOffer.affordable, false);
    assert.equal(poorOffer.shortBy, deal.price - 10);
    assert.equal(buyRepDeal(poor, data, deal.id).error, 'INSUFFICIENT_CASH');
    assert.equal(poor.cash, 10);
  }
  assert.equal(getRepDealOffer({ dailyRepDeal: null }, data), null);
});

test('29. stock tab: buySupply cash/stock math, low-stock flag, Lv.3 lock, no negative cash or NaN, and badge follows the unseen deal', () => {
  const s = createInitialState(22, data);
  const start = getStockOverview(s);
  assert.deepEqual(DIALOGUE_MODES.map((m) => start.byMode[m].roomLevel), [1, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(DIALOGUE_MODES.map((m) => start.byMode[m].isLow), [false, false, true, true, true, true, true, true]);

  // Modes without a room can still be stocked (existing rule)
  for (const mode of DIALOGUE_MODES) {
    for (const qty of [1, 3]) {
      s.cash = 50000;
      const had = s.stock[mode].clinic_std;
      assert.equal(buySupply(s, data, mode, 'clinic_std', qty).ok, true);
      assert.equal(s.cash, 50000 - getSupplyUnitCost(data, mode, 'clinic_std') * qty);
      assert.equal(s.stock[mode].clinic_std, had + qty);
    }
  }
  assert.equal(getStockOverview(s).byMode.surgery.isLow, false);
  assert.equal(getStockOverview(s).total, start.total + 4 * DIALOGUE_MODES.length);

  const room = getMaxRoomLevelForMode(s, 'inject');
  assert.ok(room < 3);
  const locked = structuredClone(s);
  assert.equal(buySupply(s, data, 'inject', 'secret_lab', 1).error, 'GRADE_LOCKED_ROOM_LEVEL');
  assert.deepEqual(s, locked);
  s.buildings[0].floors[0].slots[1].level = 3;
  assert.equal(buySupply(s, data, 'inject', 'secret_lab', 1).ok, true);
  assert.equal(buySupply(s, data, 'incision', 'secret_lab', 1).error, 'GRADE_LOCKED_ROOM_LEVEL');

  s.cash = 849;
  assert.equal(buySupply(s, data, 'inject', 'clinic_std', 1).error, 'INSUFFICIENT_CASH');
  assert.equal(s.cash, 849);
  const odd = getStockOverview({ stock: { inject: { clinic_std: NaN } } });
  assert.equal(odd.total, 0);

  // Dock badge = unseen daily deal. Stock level does not drive it.
  const b = createInitialState(23, data);
  assert.equal(hasUnreadRepDeal(b), true);
  markRepDealSeen(b);
  assert.equal(hasUnreadRepDeal(b), false);
  advanceDay(b, data);
  assert.equal(hasUnreadRepDeal(b), true);
  assert.equal(buyRepDeal(b, data).ok, true);
  assert.equal(hasUnreadRepDeal(b), false);
});

/* ===========================
 * v0.2.2 STAFF TAB & TRIAGE
 * =========================== */

const NAME_GENDER = data.staff.nameGender;

function makePending(overrides = {}) {
  return {
    id: 'pnd_t', day: 1, staffId: 'stf_t', staffName: 'หมอพลอย', staffTrait: 'มือเบา', staffExcuse: 'x',
    clientId: 'cli_office_bride', displayName: 'คุณแป้ง', clientName: 'คุณแป้ง', mode: 'inject', courseId: 'inj_std', courseName: 'มาตรฐาน (ฉีด)',
    agreedPrice: 3000, usedGradeId: 'clinic_std', usedGradeName: 'ของแท้คลินิกมาตรฐาน', swappedByStaff: false, effectiveCost: 850,
    score: 80, stars: 4, faceMood: 'glow', failStyle: null, ...overrides,
  };
}

test('30. resolveStaffLook: deterministic, follows nameGender, neutral names stay neutral, no festive/VIP props, client generator untouched', () => {
  const banned = /santa|reindeer|festive|vip/i;
  const seen = new Set();
  for (const name of data.staff.namePool) {
    for (const role of data.staff.roles) {
      for (let i = 0; i < 12; i += 1) {
        const member = { id: `stf_${i}`, name, roleId: role.id };
        const frozen = structuredClone(member);
        const look = resolveStaffLook(member, data.archetypes, NAME_GENDER);
        assert.deepEqual(look, resolveStaffLook(member, buildArchetypesById(data.archetypes), NAME_GENDER));
        assert.deepEqual(member, frozen, 'staff record must not be changed');
        assert.equal(look.gender, NAME_GENDER[name] || 'neutral');
        assert.ok(!banned.test(JSON.stringify(Object.values(look))), JSON.stringify(look));
        assert.equal(look.festiveProp, null);
        assert.equal(look.facialMark, 'none');
        assert.ok(SKIN_TONES[look.skinTone]);
        if (look.gender === 'neutral') assert.ok(['bob', 'curly', 'messy'].includes(look.hairStyle));
        seen.add(`${look.hairStyle}|${look.hairColor}|${look.skinTone}`);
      }
    }
  }
  assert.ok(seen.size > 20, 'portraits must vary');
  for (const name of ['พี่เบนซ์', 'น้องบีม']) assert.equal(NAME_GENDER[name], undefined);
  assert.equal(resolveStaffLook(null, null).gender, 'neutral');
  // Hash of the v0.2.1 client generator output, so an accidental change to it is caught
  const looks = [];
  for (const c of data.clients.clients.filter((x) => x.archetypeId && !x.fixedLook)) for (let i = 0; i < 20; i += 1) looks.push(pickClientAppearance(c, data.archetypes, i * 977 + 5));
  assert.equal(createHash('sha256').update(JSON.stringify(looks)).digest('hex').slice(0, 16), '247b7efcec0a31ae');
});

test('31. staff tab copy: gender-correct excuses (old saves too), no tokens, no raw mode ids, no native dialogs, scoped CSS guardrails', () => {
  for (const name of data.staff.namePool) {
    for (const t of data.staff.traits) {
      for (const mode of DIALOGUE_MODES) {
        const line = getStaffExcuseLine(data, makePending({ staffName: name, staffTrait: t.name, staffExcuse: 'หนูทำเต็มที่แล้วครับ {ka}', mode }));
        assertSafeText(line, `${name} ${t.id}`);
        assertModeClean(line, mode, name);
        const g = NAME_GENDER[name];
        if (g) assertGenderClean(line, g, name);
        else assert.ok(!/ครับ|ค่ะ|คะ|ผม|หนู/u.test(line), `neutral voice: ${line}`);
      }
      const perk = getStaffTraitPerk(data, { roleId: 'junior_doc', traitId: t.id });
      assertSafeText(perk, t.id);
      assert.equal(getStaffTraitPerk(data, { roleId: 'pr_admin', traitId: t.id }), '');
    }
  }
  const s = createInitialState(30, data);
  for (const r of data.staff.roles) {
    const o = getHireOffer(s, data, r.id);
    assertSafeText(o.fact, r.id);
    for (const room of o.requiredRooms) assertSafeText(room, r.id);
  }
  const ui = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  const src = ui.slice(ui.indexOf('function renderStaffTab()'), ui.indexOf('function renderReviewsTab()'))
    + ui.slice(ui.indexOf('function createStaffFace('), ui.indexOf('function openAccountModal()'));
  assert.ok(src.length > 5000);
  for (const need of ['resolveStaffLook(', 'resolveClientLook(', 'createSupplyIcon(', 'getStaffExcuseLine(data', 'openFireStaffModal(', 'ถาดรอตรวจว่าง · เคสที่ลูกน้องทำจะเข้าที่นี่', 'ก่อนทำ', 'หลังทำ']) assert.ok(src.includes(need), need);
  for (const word of ['confirm(', 'alert(', '.innerHTML', 'requestAnimationFrame', '...\'', '…', 'item.staffExcuse']) assert.ok(!src.includes(word), word);
  assert.ok(!/text: [^\n]*\$\{(mode|p\.mode|item\.mode)\}/.test(src));
  const css = readFileSync(resolve(ROOT, 'src/paper.css'), 'utf8');
  const staffCss = css.slice(css.indexOf('/* Tab: Staff & Pending Triage (v0.2.2)'));
  assert.ok(staffCss.includes('.triage-sheet'));
  assert.ok(!/filter|blur|--border-ink|will-change|ellipsis/.test(staffCss));
  for (const m of staffCss.matchAll(/line-height: ([\d.]+);/g)) assert.ok(Number(m[1]) >= 1.45);
});

test('32. staff tab: hire/fire/triage previews match the real cash, staff, badge, and risk changes with no negative cash or NaN', () => {
  const s = createInitialState(31, data);
  const frozen = structuredClone(s);
  assert.deepEqual(getStaffOverview(s), { count: 0, weeklyWages: 0, pendingCount: 0, goodPendingCount: 0 });
  for (const r of data.staff.roles) {
    const o = getHireOffer(s, data, r.id);
    const trial = structuredClone(s);
    const res = hireStaff(trial, data, r.id);
    assert.equal(res.ok, o.status === 'ready', r.id);
    if (res.ok) {
      assert.equal(trial.cash, s.cash - o.hireCost);
      assert.ok(res.member.weeklyWage >= o.wageMin && res.member.weeklyWage <= o.wageMax);
      assert.equal(getStaffOverview(trial).weeklyWages, res.member.weeklyWage);
      assert.equal(getHireOffer(trial, data, r.id).hiredCount, 1);
      const cash = trial.cash;
      assert.equal(fireStaff(trial, res.member.id).ok, true);
      assert.equal(trial.cash, cash, 'firing is free and gives no refund');
      assert.equal(getStaffOverview(trial).count, 0);
    }
  }
  assert.deepEqual(s, frozen, 'helpers must be read-only');
  assert.equal(getHireOffer(s, data, 'pr_admin').status, 'locked');
  assert.equal(hireStaff(structuredClone(s), data, 'pr_admin').error, 'NO_ELIGIBLE_ROOM');
  const poor = createInitialState(31, data);
  poor.cash = 100;
  const po = getHireOffer(poor, data, 'junior_doc');
  assert.equal(po.status, 'no_cash');
  assert.equal(po.shortBy, po.hireCost - 100);
  assert.equal(hireStaff(poor, data, 'junior_doc').error, 'INSUFFICIENT_CASH');
  assert.equal(poor.cash, 100);

  for (const [rep, risk] of [[3.2, 40], [1, 0], [5, 99]]) {
    for (const item of [makePending(), makePending({ stars: 3 }), makePending({ stars: 1 }), makePending({ stars: 2, swappedByStaff: true }), makePending({ effectiveCost: 9000 })]) {
      const base = createInitialState(32, data);
      base.reputation = rep;
      base.pageRisk = risk;
      base.pendingReviews = [item];
      const view = getPendingReviewPreview(base, item);

      const a = structuredClone(base);
      assert.equal(approvePendingReview(a, data, item.id).ok, true);
      assert.equal(a.cash - base.cash, view.approve.cash);
      assert.equal(Number((a.reputation - rep).toFixed(2)), view.approve.repDelta);
      assert.equal(a.pageRisk - risk, view.approve.pageRiskDelta);
      assert.equal(a.delayedReviews.length > base.delayedReviews.length, view.approve.delayedBacklash);
      assert.equal(getStaffOverview(a).pendingCount, 0);
      assert.equal(approvePendingReview(a, data, item.id).ok, false);

      const e = structuredClone(base);
      assert.equal(excusePendingReview(e, data, item.id).net, view.excuse.cash);
      assert.equal(e.cash - base.cash, view.excuse.cash);
      assert.equal(e.pageRisk - risk, view.excuse.pageRiskDelta);
      assert.equal(e.reputation, rep);

      const x = structuredClone(base);
      assert.equal(startFixPendingReview(x, data, item.id).ok, true);
      assert.equal(getStaffOverview(x).pendingCount, 1, 'the case stays in the tray until the fix is finished');
      const done = completeProcedure(x, data, { score: 88 }).result;
      assert.equal(done.fixBonus, view.fix.bonus);
      assert.equal(done.agreedPrice, view.fix.cash);
      assert.equal(getStaffOverview(x).pendingCount, 0);
      for (const st of [a, e, x]) assert.ok(Number.isFinite(st.cash) && st.cash >= 0 && Number.isFinite(st.pageRisk));
    }
  }
});

/* ===========================
 * v0.2.3 REVIEWS FEED & ALBUM
 * =========================== */

function playCase(s, clientId, mode, score, gradeId = 'clinic_std', trickIds = []) {
  s.cash = Math.max(s.cash, 50000);
  s.stock[mode][gradeId] = 5;
  startConsult(s, data, clientId);
  const course = data.treatments.courses.find((c) => c.mode === mode && c.tier === 'standard');
  // Skip the haggling: this test is about what gets recorded afterwards
  for (let i = 0; i < 40 && !s.activeCase; i += 1) {
    if (!s.activeConsult) startConsult(s, data, clientId);
    pitchCourse(s, data, course.id, 'direct');
  }
  assert.ok(s.activeCase, clientId);
  assert.equal(selectCabinetLoadout(s, data, { gradeId, tricks: trickIds }).ok, true);
  return completeProcedure(s, data, { score }).result;
}

function createPlayedReviews(seed = 33) {
  const s = createAllModesState(seed);
  playCase(s, 'cli_office_bride', 'inject', 97);
  playCase(s, 'vip_drama_actor', 'surgery', 96);
  playCase(s, 'xmas_date_couple', 'incision', 95);
  playCase(s, 'cli_nose_dream', 'surgery', 12);
  return s;
}

test('33. reviews tab: overview, album groups & risk gauges match real data with no NaN and never write to the save', () => {
  const s = createPlayedReviews();
  s.delayedReviews = [{ id: 'dly_900', dueDay: s.day + 3, clientName: 'คุณลับ', courseName: 'มาตรฐาน (ฉีด)', severity: 'high' }];
  s.reviews.unshift({ id: 'rev_901', day: 1, profile: 'inspection', clientName: 'ชุดตรวจคลินิกประจำย่าน', stars: 0, text: 'x', resolved: false, pinned: false });
  const frozen = structuredClone(s);
  const o = getReviewsOverview(s, data);
  const rated = s.reviews.filter((r) => r.stars > 0);
  assert.equal(o.averageStars, Number((rated.reduce((a, r) => a + r.stars, 0) / rated.length).toFixed(1)));
  assert.deepEqual([o.reviewCount, o.delayedCount, o.albumCount, o.albumNormal, o.albumVip, o.albumChristmas], [5, 1, 4, 2, 1, 1]);
  assert.equal(getAlbumGroup(s, data, 'great').length, s.album.filter((a) => a.stars >= 4).length);
  assert.equal(getAlbumGroup(s, data, 'funny').length, s.album.filter((a) => a.stars <= 2).length);
  for (const r of s.reviews) { getReviewView(s, data, r); for (const sp of getReviewActionSpecs(s, r)) getReviewActionPreview(s, data, r, sp); }
  for (const a of s.album) getAlbumView(s, data, a);
  getRiskGauges(s);
  assert.deepEqual(s, frozen, 'helpers must be read-only');

  for (const empty of [createInitialState(1, data), {}, null, { reviews: [{ stars: 'x' }], pageRisk: NaN }]) {
    const e = getReviewsOverview(empty, data);
    assert.equal(e.averageStars, null);
    assert.ok(!/NaN|undefined/.test(JSON.stringify([Object.values(e), getRiskGauges(empty)].flat())));
    assert.ok(Object.entries(e).every(([k, v]) => k === 'averageStars' || Number.isFinite(v)));
  }
  assert.deepEqual([0, 30, 60].map((n) => getRiskGauges({ pageRisk: n, inspectRisk: n }).page.level), ['low', 'mid', 'high']);

  // The gauge copy follows the real daily rules
  const inspections = (risk) => {
    let hits = 0;
    for (let i = 0; i < 400; i += 1) {
      const t = createInitialState(i * 31 + 1, data);
      t.inspectRisk = risk;
      advanceDay(t, data);
      hits += t.reviews.filter((r) => r.profile === 'inspection').length;
    }
    return hits / 400;
  };
  assert.equal(getRiskGauges({ inspectRisk: 34 }).inspect.level, 'mid');
  assert.equal(inspections(34), 0);
  assert.equal(getRiskGauges({ inspectRisk: 35 }).inspect.level, 'high');
  assert.ok(Math.abs(inspections(35) - 0.45) < 0.08);
  const pr = createInitialState(5, data);
  pr.pageRisk = 60;
  pr.staff = [{ id: 'a', roleId: 'pr_admin', weeklyWage: 0, name: 'x' }];
  pr.buildings[0].floors[0].slots[1].roomType = 'pr_office';
  pr.buildings[0].floors[0].slots[1].level = 2;
  const relief = getRiskGauges(pr).prReliefPerDay;
  assert.ok(relief > 0);
  advanceDay(pr, data);
  assert.equal(pr.pageRisk, 60 - relief);
});

test('34. reviews tab: posts and album entries resolve to the real client, old saves stay safe, copy is mode-clean', () => {
  const s = createPlayedReviews(34);
  for (let i = 0; i < 4; i += 1) {
    const rec = findReviewClientRecord(s, data, s.reviews[i]);
    assert.equal(rec, s.album[i], 'each review links to its own case');
    const v = getReviewView(s, data, s.reviews[i]);
    assertSafeText(v.text, 'review');
    assertModeClean(v.text, rec.mode, 'review');
    const a = getAlbumView(s, data, rec);
    assertSafeText(a.title, 'album');
    assert.ok(Object.values(RESULT_TITLES_BY_MODE[rec.mode]).flat().includes(a.title));
    assert.equal(a.stars, rec.stars);
    // Since v0.2.4 every case keeps its own course and supply, not only the newest one
    assert.notEqual(a.supply, null);
    assert.notEqual(a.courseName, '');
  }
  assert.equal(getAlbumView(s, data, s.album[0]).supply.gradeId, s.lastResult.gradeId);
  assert.equal(getAlbumView(s, data, s.album[1]).isFestive, true);
  assert.equal(getAlbumView(s, data, s.album[2]).isVip, true);

  // Old save: no lookSeed, no ids that line up, cross-mode title, raw mode id and token in the text
  const client = data.clients.clients[0];
  const old = normalizeState({
    day: 6,
    album: [{ id: 'x', day: 2, clientId: client.id, clientName: client.name, mode: 'inject', stars: 1, legendTitle: 'ดั้งเอียงสู้ชีวิต' }],
    reviews: [
      { id: 'y', day: 6, profile: 'delayed_backlash', clientName: client.name, stars: 1, text: 'ผลหายเกลี้ยง{ka} (มาตรฐาน (inject))' },
      { id: 'z', day: 6, clientName: 'ใครไม่รู้', stars: 5, text: 'ดีมาก' },
      { id: 'w' },
    ],
  }, data);
  const [bad, stranger, bare] = old.reviews.map((r) => getReviewView(old, data, r));
  assert.equal(old.album[0].lookSeed, null);
  assert.deepEqual(resolveClientLook(bad.record, data.clients, data.archetypes), client.look);
  assert.equal(bad.courseName, 'มาตรฐาน (ฉีด)');
  assert.equal(bad.kindLabel, 'โพสต์เพจแฉ');
  for (const v of [bad, stranger, bare]) { assertSafeText(v.text, 'old'); assert.ok(!RAW_MODE_RE.test(JSON.stringify([v.text, v.courseName, v.name, v.modeLabel]))); }
  assert.equal(stranger.record, null, 'an unknown poster never gets a made-up face');
  assertModeClean(getAlbumView(old, data, old.album[0]).title, 'inject', 'old title');
  assert.equal(getAlbumView(old, data, old.album[0]).supply, null);
  assert.ok(getSaveByteLength(s) < 60000);
});

test('35. reviews tab: button previews equal the real action, queue gives no spoiler, UI/CSS guardrails', () => {
  const profiles = REVIEW_PROFILES.map((profile, i) => ({ id: `rev_${50 + i}`, day: 1, profile, clientName: 'คุณแป้ง', stars: 3, text: 'x', resolved: false, pinned: false }));
  for (const [rep, risk] of [[3, 40], [5, 1], [1, 100]]) {
    for (const item of profiles) {
      const base = createInitialState(35, data);
      Object.assign(base, { cash: 9000, reputation: rep, pageRisk: risk, inspectRisk: risk, reviews: [structuredClone(item)] });
      for (const sp of getReviewActionSpecs(base, item)) {
        const p = getReviewActionPreview(base, data, item, sp);
        const t = structuredClone(base);
        assert.equal(applyReviewAction(t, data, item.id, sp.id).ok, true);
        assert.equal(base.cash - t.cash, p.cost);
        assert.equal(Number((t.reputation - rep).toFixed(2)), p.reputation);
        assert.equal(t.pageRisk - risk, p.pageRisk);
        assert.equal(t.inspectRisk - risk, p.inspectRisk);
        assert.equal(getReviewActionPreview({ ...base, cash: 0 }, data, item, sp).shortBy, p.cost);
      }
    }
  }

  const ui = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  const src = ui.slice(ui.indexOf('function renderReviewsTab()'), ui.indexOf('SCENE 2: CONSULT'));
  assert.ok(src.length > 5000);
  for (const need of ['createFaceSvg(', 'resolveClientLook(', 'createSupplyIcon(', 'getReviewView(', 'getAlbumView(', 'มีรีวิวติดตามผลรอขึ้นฟีดอีก']) assert.ok(src.includes(need), need);
  assert.ok(!/state\.delayedReviews|severity|dueDay/.test(src), 'the tab may only see how many posts are waiting');
  for (const word of ['confirm(', 'alert(', '.innerHTML', 'requestAnimationFrame', '...\'', '…', '(?<']) assert.ok(!src.includes(word), word);
  assert.ok(!/text: [^\n]*\$\{(mode|view\.mode|item\.mode|record\.mode)\}/.test(src));
  const css = readFileSync(resolve(ROOT, 'src/paper.css'), 'utf8');
  const tabCss = css.slice(css.indexOf('/* Tab: Reviews & Album (v0.2.4)'));
  assert.ok(tabCss.includes('.album-sheet'));
  assert.ok(!/filter|blur|--border-ink|will-change|ellipsis/.test(tabCss));
  for (const m of tabCss.matchAll(/line-height: ([\d.]+);/g)) assert.ok(Number(m[1]) >= 1.45);
});

/* ===========================
 * v0.2.4 FINAL POLISH
 * =========================== */

test('36. album keeps course, supply, tricks, score & swap for played and staff cases; old records stay null with no NaN', () => {
  const s = createAllModesState(36);
  const done = playCase(s, 'cli_office_bride', 'inject', 91, 'counterfeit', ['dilute_saline']);
  playCase(s, 'cli_nose_dream', 'surgery', 60);
  const loaded = normalizeState(JSON.parse(JSON.stringify(s)), data);
  const kept = loaded.album[1];
  assert.deepEqual([kept.courseId, kept.gradeId, kept.trickIds, kept.score, kept.swapped], ['inj_std', 'counterfeit', ['dilute_saline'], done.score, true]);
  assert.equal(kept.look, undefined);
  const view = getAlbumView(loaded, data, kept);
  assert.equal(view.courseName, 'มาตรฐาน (ฉีด)');
  assert.equal(view.supply.gradeId, 'counterfeit');
  assert.equal(view.score, done.score);

  // Both staff decisions are recorded, without changing the dice or the id counter
  const wild = { clientId: 'cli_nose_dream', archetypeId: null, lookSeed: 7, displayName: 'คุณฟ้า', mode: 'surgery', courseId: 'sur_std', courseName: 'มาตรฐาน (ผ่าตัด)', score: 22, stars: 1, faceMood: 'wild_fail', failStyle: 'one_cheek' };
  for (const act of [approvePendingReview, excusePendingReview]) {
    const t = createAllModesState(5);
    t.pendingReviews = [makePending({ ...wild, id: 'pnd_77' })];
    const before = [t.rngState, t.seq];
    assert.equal(act(t, data, 'pnd_77').ok, true);
    assert.deepEqual([t.rngState, t.seq], before);
    assert.equal(t.album.length, 1);
    const [a] = t.album;
    assert.deepEqual([a.courseId, a.gradeId, a.trickIds, a.score, a.swapped, a.day], ['sur_std', 'clinic_std', [], 22, false, t.day]);
    assert.equal(a.failStyle, 'crooked_nose', 'fail look must fit the mode');
    assert.ok(Object.values(RESULT_TITLES_BY_MODE.surgery).flat().includes(a.legendTitle));
  }

  // Broken or missing fields become null, and a known case is never mixed up with lastResult
  const old = normalizeState({ day: 9, album: [
    { id: 'alb_1', day: 2, clientId: 'cli_office_bride', clientName: 'คุณแป้ง', mode: 'inject', stars: 4 },
    { id: 'alb_2', day: 2, clientId: 'cli_office_bride', clientName: 'คุณแป้ง', mode: 'inject', stars: 4, score: 'abc', gradeId: 'nope', courseId: 5, trickIds: 'x', swapped: 'yes' },
    null,
  ] }, data);
  assert.equal(old.album.length, 2);
  for (const a of old.album) {
    assert.deepEqual([a.courseId, a.gradeId, a.trickIds, a.score, a.swapped], [null, null, null, null, null]);
    const v = getAlbumView(old, data, a);
    assert.deepEqual([v.courseName, v.supply, v.score, v.swapped], ['', null, null, null]);
  }
  assert.ok(!/NaN|undefined/.test(JSON.stringify(old)));
  assert.ok(readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8').includes("const missing = 'เคสเก่าไม่ได้จดไว้';"));
});

test('37. posts carry a speaker link through save, delay and album overflow; posts from old saves still match by name', () => {
  const s = createAllModesState(37);
  playCase(s, 'cli_office_bride', 'inject', 90, 'counterfeit');
  const who = s.album[0];
  const post = s.reviews.find((r) => r.clientName === who.displayName);
  assert.deepEqual([post.clientId, post.archetypeId, post.lookSeed, post.mode], [who.clientId, who.archetypeId, who.lookSeed, 'inject']);

  s.reviews = [];
  s.delayedReviews = [{ id: 'dly_1', dueDay: s.day + 1, clientId: who.clientId, archetypeId: who.archetypeId, lookSeed: who.lookSeed, displayName: who.displayName, clientName: who.displayName, gradeName: 'x', courseName: 'มาตรฐาน (ฉีด)', severity: 'medium', mode: 'inject', gender: 'm' }];
  s.album = [];
  const t = normalizeState(JSON.parse(JSON.stringify(s)), data);
  assert.equal(t.delayedReviews[0].gender, 'm');
  advanceDay(t, data);
  const late = normalizeState(JSON.parse(JSON.stringify(t)), data).reviews.find((r) => r.profile === 'delayed_backlash');
  assert.deepEqual([late.clientId, late.archetypeId, late.lookSeed, late.mode, late.gender], [who.clientId, who.archetypeId, who.lookSeed, 'inject', 'm']);
  // The case is gone from the album, yet the face is still the same client
  const rec = findReviewClientRecord(t, data, late);
  assert.deepEqual(resolveClientLook({ ...rec, gender: undefined }, data.clients, data.archetypes), resolveClientLook(who, data.clients, data.archetypes));
  assert.equal(rec.look, undefined);

  const old = createPlayedReviews(38);
  for (const r of old.reviews) for (const k of ['clientId', 'archetypeId', 'lookSeed', 'mode']) delete r[k];
  const back = normalizeState(JSON.parse(JSON.stringify(old)), data);
  assert.ok(back.reviews.every((r) => r.clientId === null && r.lookSeed === null && r.mode === null));
  back.reviews.forEach((r, i) => assert.equal(findReviewClientRecord(back, data, r), back.album[i]));
});

test('38. staff cap: 16 people at most, no money or dice spent on a refused hire, and nobody is lost on reload', () => {
  const s = createAllModesState(38);
  s.cash = 999999;
  assert.equal(MAX_STAFF, 16);
  for (let i = 0; i < MAX_STAFF; i += 1) assert.equal(hireStaff(s, data, 'junior_doc').ok, true);
  const frozen = structuredClone(s);
  const refused = hireStaff(s, data, 'junior_doc');
  assert.equal(refused.ok, false);
  assert.equal(refused.error, 'STAFF_FULL');
  assertSafeText(refused.message, 'staff full');
  assert.deepEqual(s, frozen);
  for (const role of data.staff.roles) assert.equal(getHireOffer(s, data, role.id).status, 'full');
  assert.equal(normalizeState(JSON.parse(JSON.stringify(s)), data).staff.length, 16);
  assert.equal(fireStaff(s, s.staff[0].id).ok, true);
  assert.equal(getHireOffer(s, data, 'junior_doc').status, 'ready');
  assert.equal(hireStaff(s, data, 'junior_doc').ok, true);
});

test('39. receipt cost & profit equal computeCabinetEstimate for every grade and trick set', () => {
  for (const mode of DIALOGUE_MODES) {
    const usable = data.supplies.tricks.filter((t) => t.modes.includes(mode)).map((t) => t.id);
    const sets = [[], ...usable.map((id) => [id]), usable];
    for (const gradeId of ['counterfeit', 'grey_import', 'clinic_std']) {
      for (const tricks of sets) {
        const s = createAllModesState(39);
        const res = playCase(s, 'cli_office_bride', mode, 80, gradeId, tricks);
        const est = computeCabinetEstimate(data, { mode, agreedPrice: res.agreedPrice }, { gradeId, tricks });
        assert.equal(res.effectiveCost, est.effectiveCost, `${mode} ${gradeId} ${tricks}`);
        assert.equal(res.flatFees, est.flatFees);
        assert.equal(res.profit, res.revenue - est.effectiveCost);
        assert.equal(res.costSourceNote, tricks.length ? 'หักสต็อก + ทริก' : 'หักซื้อสต็อกแล้ว');
        if (mode === 'inject' && gradeId === 'counterfeit' && tricks.join() === 'dilute_saline') assert.equal(res.effectiveCost, 99);
      }
    }
  }
});

test('40. refund: profit is reduced by the refund and the receipt says so', () => {
  const s = createAllModesState(40);
  s.cash = 50000;
  const res = playCase(s, 'cli_office_bride', 'inject', 10);
  const before = res.profit;
  const out = applyExcuse(s, data, 'free_fix_refund');
  assert.equal(out.ok, true);
  assert.ok(out.outcome.refundAmount > 0);
  assert.equal(s.lastResult.profit, before - out.outcome.refundAmount);
  const ui = readFileSync(resolve(ROOT, 'src/ui.js'), 'utf8');
  assert.ok(ui.includes("refundPaid ? 'หลังหักทุนและคืนเงิน' : 'รายรับ − ต้นทุน'"));
});

test('41. rep deals: no title claims a percent other than the real discount; glam_shopper is not forced into sunglasses', () => {
  for (const deal of data.supplies.repDeals) {
    const s = createInitialState(41, data);
    s.dailyRepDeal = { ...deal, bought: false };
    const offer = getRepDealOffer(s, data);
    for (const m of offer.title.matchAll(/(\d+)\s*%/g)) assert.equal(Number(m[1]), offer.discountPct, deal.id);
  }
  const byId = buildArchetypesById(data.archetypes);
  let worn = 0;
  for (let i = 0; i < 2000; i += 1) if (generateLookFromArchetype(byId.glam_shopper, i * 7919 + 1).accessory === 'sunglasses') worn += 1;
  assert.ok(worn / 2000 > 0.12 && worn / 2000 < 0.32, `glam_shopper sunglasses ${worn / 20}%`);
  for (const a of Object.values(byId)) assert.equal(new Set(a.nicknamePool).size, a.nicknamePool.length, a.id);
});

test('42. a save with every list full, new fields included, stays under 60,000 bytes', (t) => {
  const s = createAllModesState(42);
  playCase(s, 'cli_office_bride', 'inject', 5, 'counterfeit', ['dilute_saline', 'box_swap']);
  startConsult(s, data, 'cli_office_bride');
  // Longest line each list can really hold (only delayed posts add the course name at the end)
  const longestOf = (list) => list.filter((x) => typeof x === 'string').sort((a, b) => b.length - a.length)[0];
  const { delayed_backlash: backlash, ...others } = data.reviews.templates;
  const longestText = longestOf([longestOf(Object.values(others).flat()), `${longestOf(backlash)} (มาตรฐาน (ผ่าตัด))`]);
  const longestExcuse = longestOf(data.staff.traits.map((x) => x.excuse));
  const who = { clientId: 'cli_office_bride', archetypeId: 'influencer_date', lookSeed: 4294967295, displayName: s.album[0].displayName, roleLabel: s.album[0].roleLabel, clientName: s.album[0].displayName, gender: 'f' };
  s.album = Array.from({ length: 30 }, (_, i) => ({ id: `alb_${1000 + i}`, day: 100, ...who, mode: 'incision', stars: 1, faceMood: 'wild_fail', failStyle: 'uneven_brow', legendTitle: 'หน้าผากตึงจนเลิกคิ้วไม่ได้', courseId: 'inj_gold', gradeId: 'economy_near_exp', trickIds: ['dilute_saline', 'box_swap'], score: 100, swapped: false }));
  s.reviews = Array.from({ length: 40 }, (_, i) => ({ id: `rev_${1000 + i}`, day: 100, profile: 'delayed_backlash', clientName: who.displayName, stars: 1, text: longestText, resolved: false, pinned: false, clientId: who.clientId, archetypeId: who.archetypeId, lookSeed: who.lookSeed, mode: 'incision', gender: 'f' }));
  s.delayedReviews = Array.from({ length: 30 }, (_, i) => ({ id: `dly_${1000 + i}`, dueDay: 100, ...who, gradeName: 'ของแท้คลินิกมาตรฐาน', courseName: 'มาตรฐาน (ผ่าตัด)', severity: 'medium', mode: 'incision' }));
  s.pendingReviews = Array.from({ length: 12 }, (_, i) => ({ ...makePending({ id: `pnd_${1000 + i}`, staffExcuse: longestExcuse }), ...who }));
  s.clinicName = 'ก'.repeat(MAX_CLINIC_NAME_LENGTH);
  // Every slot of all three buildings taken, and a deep stock
  s.buildings.forEach((b) => { b.unlocked = true; });
  s.buildings.flatMap((b) => b.floors).forEach((f) => { f.unlocked = true; f.slots.forEach((x) => { if (!x.roomType) Object.assign(x, { roomType: 'incision_room', level: 3 }); }); });
  Object.values(s.stock).forEach((box) => Object.keys(box).forEach((g) => { box[g] = 999; }));
  s.cash = 999999999;
  s.story = { intro: true, goals: [...GOAL_IDS], five: 99999, asked: data.goals.requests.map((r) => r.id).filter((id) => id !== 'incision_room'), last: 9999, ask: { id: 'incision_room', day: 9999, nudge: 9999 } };
  s.activeConsult.askId = 'incision_room';
  s.lastResult.askId = 'incision_room';
  s.staff = Array.from({ length: 20 }, (_, i) => ({ id: `stf_${1000 + i}`, name: 'หมอแชมป์', roleId: 'clinic_sales', roleName: data.staff.roles.map((r) => r.name).sort((a, b) => b.length - a.length)[0], slotId: 'u3_f1_s1', roomType: 'incision_room', traitId: 'cheap_swapper', traitName: 'แอบสับของถูก', weeklyWage: 9999 }));
  const out = normalizeState(JSON.parse(JSON.stringify(s)), data);
  assert.deepEqual([out.album.length, out.reviews.length, out.delayedReviews.length, out.pendingReviews.length, out.staff.length], [24, 30, 20, 12, 16]);
  // Names are written once and come back on load
  const loaded = importSaveCode(exportSaveCode(s), data).state;
  for (const rec of out.pendingReviews) delete rec.staffExcuse; // worded again from the trait on screen
  for (const list of ['album', 'delayedReviews', 'pendingReviews', 'reviews']) assert.deepEqual(loaded[list], out[list], list);
  const bytes = getSaveByteLength(s);
  t.diagnostic(`full-cap save ${bytes} bytes`);
  assert.ok(bytes < 60000, `full-cap save is ${bytes} bytes`);

  // Same lists filled only with the fixed-look guest who has the longest name and role
  const hero = [...data.clients.clients].sort((a, b) => (b.name + b.role).length - (a.name + a.role).length)[0];
  for (const list of [s.album, s.delayedReviews, s.reviews]) {
    for (const rec of list) {
      Object.assign(rec, { clientId: hero.id, archetypeId: null, lookSeed: null, clientName: hero.name });
      delete rec.gender;
      if (list !== s.reviews) Object.assign(rec, { displayName: hero.name, roleLabel: hero.role });
    }
  }
  const heroBytes = getSaveByteLength(s);
  t.diagnostic(`full-cap save with the longest names ${heroBytes} bytes`);
  assert.ok(heroBytes < 60000, `${heroBytes} bytes`);
  assert.deepEqual(importSaveCode(exportSaveCode(s), data).state.album, normalizeState(s, data).album);
});

test('43. copy lint: no real district name in data, src, index.html or README', () => {
  const banned = /อั[พปบ]กูจอง|apgujeong/i;
  for (const word of ['อัพกูจอง', 'อัปกูจอง', 'อับกูจอง', 'Apgujeong', 'apgujeong']) assert.match(word, banned);
  const files = [...['data', 'src'].flatMap((d) => walkFiles(resolve(ROOT, d))), ...['index.html', 'README.md'].map((f) => resolve(ROOT, f)).filter((f) => existsSync(f))];
  assert.ok(files.length > 20);
  for (const f of files) assert.equal(readFileSync(f, 'utf8').match(banned), null, `banned district name in ${f}`);

  // Albums saved with a retired title still open and show a current one
  const s = createInitialState(43, data);
  for (const [mode, title] of [['inject', 'หน้าใสออร่าอัพกูจอง'], ['incision', 'ชั้นตาสวยเป๊ะระดับอัพกูจอง']]) {
    s.album = [{ id: 'alb_1', day: 1, clientId: 'cli_office_bride', clientName: 'คุณแป้ง', mode, stars: 5, faceMood: 'glow', failStyle: null, legendTitle: title }];
    const loaded = normalizeState(JSON.parse(JSON.stringify(s)), data);
    assert.equal(loaded.album.length, 1);
    assert.ok(RESULT_TITLES_BY_MODE[mode].perfect.includes(getAlbumView(loaded, data, loaded.album[0]).title));
  }
});

test('44. clinic name: cleaned, capped, saved, and old saves stay unnamed', async () => {
  assert.equal(normalizeClinicName('  หน้าเด้ง \n  คลินิก  '), 'หน้าเด้ง คลินิก');
  assert.equal(normalizeClinicName('ปัง\u{1F389}{name}<b>\u200B'), 'ปังnameb');
  for (const bad of [null, undefined, 12, {}, '', '   ', '...', '\u{1F389}']) assert.equal(normalizeClinicName(bad), '');
  assert.equal([...normalizeClinicName('ก'.repeat(90))].length, MAX_CLINIC_NAME_LENGTH);
  assert.equal(normalizeClinicName(`ก${'\u0E49'.repeat(20)}`), `ก${'\u0E49'.repeat(3)}`);

  const s = createInitialState(44, data);
  assert.equal(getClinicName(s), DEFAULT_CLINIC_NAME);
  s.clinicName = 'คลินิกเป๊ะเวอร์';
  assert.equal(importSaveCode(exportSaveCode(s), data).state.clinicName, 'คลินิกเป๊ะเวอร์');
  const old = JSON.parse(JSON.stringify(s));
  delete old.clinicName;
  assert.equal(normalizeState(old, data).clinicName, '');
  assert.equal(normalizeState(old, data).cash, s.cash);

  const ideas = data.buildings.clinicNameIdeas;
  assert.ok(ideas.length >= 5 && new Set(ideas).size === ideas.length);
  for (const idea of ideas) assert.equal(normalizeClinicName(idea), idea);

  const { fitSignText } = await import('../src/clinic-svg.js');
  assert.deepEqual(fitSignText(DEFAULT_CLINIC_NAME, 1), { text: 'คลินิกความงาม · ชั้น 1', size: 13.5 });
  assert.equal(fitSignText('ก'.repeat(MAX_CLINIC_NAME_LENGTH), 2).text, 'ก'.repeat(MAX_CLINIC_NAME_LENGTH));
});

/* ===========================
 * v0.3.0 LASER ROOM
 * =========================== */

test('45. laser room: built and upgraded, Lv.3 opens the secret head, courses and prices are complete', () => {
  const s = createInitialState(45, data);
  s.cash = 100000;
  assert.equal(getMaxRoomLevelForMode(s, 'laser'), 0);
  assert.equal(Object.values(s.stock.laser).reduce((a, b) => a + b, 0), 0, 'a new clinic owns no laser heads');
  const slot = s.buildings[0].floors[0].slots.find((x) => !x.roomType);
  const built = buildRoom(s, data, 1, slot.slotId, 'laser_room');
  assert.equal(built.ok, true);
  assert.equal(s.cash, 94000);
  assert.equal(buySupply(s, data, 'laser', 'secret_lab', 1).error, 'GRADE_LOCKED_ROOM_LEVEL');
  assert.equal(upgradeRoom(s, data, 1, slot.slotId).cost, 4200);
  assert.equal(upgradeRoom(s, data, 1, slot.slotId).cost, 8800);
  assert.equal(upgradeRoom(s, data, 1, slot.slotId).error, 'MAX_LEVEL_REACHED');
  assert.equal(getMaxRoomLevelForMode(s, 'laser'), 3);
  assert.equal(buySupply(s, data, 'laser', 'secret_lab', 1).ok, true);
  assert.deepEqual(data.treatments.courses.filter((c) => c.mode === 'laser').map((c) => c.tier), ['flash_promo', 'standard', 'gold_vip']);
  for (const g of data.supplies.grades) {
    const own = getSupplyNames(g, 'laser');
    assert.ok(own.name && own.shortName && own.shortName !== g.shortName, g.id);
    assert.equal(getSupplyNames(g, 'inject').shortName, g.shortName);
  }
  // Every course still earns money with an honest standard head
  for (const c of data.treatments.courses.filter((x) => x.mode === 'laser')) assert.ok(c.price > getSupplyUnitCost(data, 'laser', 'clinic_std'), c.id);
});

test('46. laser scoring: green zone is free, heat costs stars, a burn is always 1-2 stars, no NaN', () => {
  assert.equal(scoreLaserRub({ cleared: 1, peakHeat: 0.55 }).stars, 5);
  assert.equal(scoreLaserRub({ cleared: 1, peakHeat: 0.75 }).stars, 4);
  assert.equal(scoreLaserRub({ cleared: 1, peakHeat: 0.97 }).stars, 3);
  const scores = [0.5, 0.6, 0.7, 0.8, 0.9, 0.99].map((peakHeat) => scoreLaserRub({ cleared: 1, peakHeat }).score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  for (const scoreBonus of [-60, -18, 0, 10, 18, 80]) {
    for (const cleared of [0, 0.5, 1]) {
      const r = scoreLaserRub({ cleared, burned: true }, { scoreBonus });
      assert.ok(r.stars <= 2 && r.score >= 0, `burn ${scoreBonus}/${cleared}: ${r.score}`);
    }
  }
  for (const bad of [undefined, null, {}, { cleared: NaN, peakHeat: 'x' }]) assert.ok(Number.isFinite(scoreLaserRub(bad ?? undefined).score));
});

test('47. laser demand: guests ask for it only once the room exists, and clinics without it roll the same dice as before', () => {
  const modes = (withLaser) => {
    const seen = {};
    for (let seed = 1; seed <= 400; seed += 1) {
      const s = createInitialState(seed, data);
      s.buildings[0].floors[0].slots[2].roomType = 'incision_room';
      s.buildings[0].floors[0].slots[2].level = 1;
      if (withLaser) Object.assign(s.buildings[0].floors[0].slots[3], { roomType: 'laser_room', level: 1 });
      const r = startConsult(s, data);
      seen[r.consult.mode] = (seen[r.consult.mode] || 0) + 1;
      if (!withLaser) {
        // Same guest, mode and dice with the laser wish removed from the data
        const plain = structuredClone(data);
        plain.clients.clients.forEach((c) => { delete c.altModes; });
        const p = createInitialState(seed, plain);
        p.buildings = structuredClone(s.buildings);
        startConsult(p, plain);
        assert.deepEqual([p.rngState, p.activeConsult.clientId, p.activeConsult.mode], [s.rngState, s.activeConsult.clientId, s.activeConsult.mode]);
      }
    }
    return seen;
  };
  assert.equal(modes(false).laser, undefined);
  const mixed = modes(true);
  assert.ok(mixed.laser > 100 && mixed.laser < 260, JSON.stringify(mixed));
  assert.ok(mixed.inject > 60 && mixed.incision > 30, JSON.stringify(mixed));
});

test('48. laser case end to end: shrimp face in result, album and staff tray, head names follow the room', () => {
  const s = createAllModesState(48);
  s.cash = 100000;
  const client = data.clients.clients.find((c) => c.id === 'cli_night_owl');
  const local = { ...data, clients: { ...data.clients, clients: data.clients.clients.map((c) => (c === client ? { ...c, preferredMode: 'laser' } : c)) } };
  const play = (gradeId, tricks, result) => {
    buySupply(s, local, 'laser', gradeId, 1);
    assert.equal(startConsult(s, local, client.id).consult.mode, 'laser');
    assert.equal(pitchCourse(s, local, 'las_promo', 'direct').ok, true);
    const lo = selectCabinetLoadout(s, local, { gradeId, tricks });
    assert.equal(lo.ok, true, JSON.stringify(lo));
    return completeProcedure(s, local, result).result;
  };
  const bad = play('counterfeit', [], scoreLaserRub({ cleared: 0.4, burned: true }, { scoreBonus: -18 }));
  assert.ok(bad.stars <= 2);
  assert.equal(bad.failStyle, 'shrimp_goggles');
  assert.equal(bad.legendTitle, 'หน้าแดงเป็นกุ้ง');
  assert.equal(bad.gradeName, 'ไฟฉายติดสติกเกอร์เลเซอร์');
  const view = getAlbumView(s, local, s.album[0]);
  assert.deepEqual([view.modeLabel, view.failStyle, view.supply.name], ['เลเซอร์', 'shrimp_goggles', 'ไฟฉายติดสติกเกอร์เลเซอร์']);
  assert.equal(play('clinic_std', [], { score: 92, stars: 5 }).failStyle, null);
  // Water and reused blades make no sense on a laser head
  assert.deepEqual(data.supplies.tricks.filter((x) => x.modes.includes('laser')).map((x) => x.id), ['box_swap']);

  const laserSlot = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots).find((x) => x.roomType === 'laser_room');
  assert.equal(hireStaff(s, data, 'junior_doc', laserSlot.slotId).ok, true);
  for (let i = 0; i < 40; i += 1) {
    s.pendingReviews = [];
    for (const item of generateStaffPendingWork(s, data)) {
      assert.equal(item.mode, 'laser');
      assert.equal(item.failStyle, item.stars <= 2 ? 'shrimp_goggles' : null);
      assert.ok(item.usedGradeName.startsWith('หัวยิง'), item.usedGradeName);
    }
  }
});

test('49. saves from before the laser room load with zero laser heads and keep everything else', () => {
  const s = createInitialState(49, data);
  s.cash = 12345;
  const old = JSON.parse(JSON.stringify(s));
  delete old.stock.laser;
  old.gameVersion = '0.2.5';
  const out = normalizeState(old, data);
  assert.deepEqual(Object.values(out.stock.laser), [0, 0, 0, 0, 0, 0]);
  for (const mode of ['inject', 'incision', 'surgery']) assert.deepEqual(out.stock[mode], s.stock[mode]);
  assert.equal(out.cash, 12345);
  assert.deepEqual(out.buildings, s.buildings);
  // And a laser clinic survives a round trip
  Object.assign(s.buildings[0].floors[0].slots[2], { roomType: 'laser_room', level: 2 });
  s.stock.laser.clinic_std = 3;
  const back = importSaveCode(exportSaveCode(s), data).state;
  assert.equal(getMaxRoomLevelForMode(back, 'laser'), 2);
  assert.equal(back.stock.laser.clinic_std, 3);
});

/* v0.3.1 WALKING CLIENTS */
test('50. each room shows its own doctor and own case, and orphan cases keep a room', () => {
  const s = createInitialState(50, data);
  s.cash = 99999;
  const slots = s.buildings[0].floors[0].slots;
  Object.assign(slots[1], { roomType: 'inject_room', level: 1 });
  Object.assign(slots[2], { roomType: 'inject_room', level: 1 });
  assert.ok(Object.values(getRoomOccupancy(s)).every((r) => !r.staff && !r.item));
  assert.equal(hireStaff(s, data, 'junior_doc', slots[2].slotId).ok, true);
  const doctor = s.staff[0];
  generateStaffPendingWork(s, data);
  generateStaffPendingWork(s, data);
  const before = JSON.stringify(s);
  let rooms = getRoomOccupancy(s);
  assert.equal(JSON.stringify(s), before);
  assert.equal(rooms[slots[1].slotId].item, null);
  assert.equal(rooms[slots[2].slotId].item.id, s.pendingReviews[0].id);
  assert.equal(rooms[slots[2].slotId].staff.id, doctor.id);
  s.staff = [];
  rooms = getRoomOccupancy(s);
  assert.equal(rooms[slots[1].slotId].item.id, s.pendingReviews[0].id);
  assert.equal(rooms[slots[1].slotId].staff.name, doctor.name);
  assert.equal(rooms[slots[2].slotId].item, null);
});

test('51. the client drawn at the counter is the one who comes in, and looking changes nothing', () => {
  for (let seed = 1; seed <= 25; seed += 1) {
    const s = createInitialState(seed, data);
    const before = JSON.stringify(s);
    const seen = peekNextClient(s, data);
    assert.equal(JSON.stringify(s), before);
    const { consult } = startConsult(s, data);
    assert.deepEqual([seen.clientId, seen.archetypeId, seen.lookSeed], [consult.clientId, consult.archetypeId, consult.lookSeed]);
    assert.equal(peekNextClient(s, data), s.activeConsult);
  }
});

test('52. walking clients use finite animations only and are available offline', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['src/visitors.js', 'src/person-svg.js']) {
    assert.doesNotMatch(read(f), /innerHTML|<filter|feGaussianBlur|blur\(|requestAnimationFrame|Math\.random|Infinity|setInterval|\p{Extended_Pictographic}/u);
    assert.ok(read('sw.js').includes(`./${f}`), f);
  }
  assert.match(read('src/visitors.js'), /prefers-reduced-motion/);
});

/* v0.3.2 FIXES FROM THE QA ROUND */
const playOne = (s, gradeId = 'clinic_std', courseId = 'inj_gold', score = 95) => {
  startConsult(s, data, 'cli_office_bride');
  const c = s.activeConsult;
  s.activeConsult = null;
  s.activeCase = { caseId: `t_${s.stats.casesDone}`, clientId: c.clientId, displayName: c.displayName, mode: 'inject', courseId, courseName: 'x', agreedPrice: 5000, expectedGrade: courseId === 'inj_gold' ? 5 : 4, expectedStars: 4, revealedSecrets: [], loadout: null };
  s.stock.inject[gradeId] = 9;
  assert.equal(selectCabinetLoadout(s, data, { gradeId, tricks: [] }).ok, true);
  return completeProcedure(s, data, { score });
};

test('53. clients per day are limited by reputation and page, and a new day opens the door again', () => {
  const s = createInitialState(7, data);
  const { limit } = engine.getClientFlow(s);
  assert.equal(limit, 5);
  for (let i = 0; i < limit; i += 1) {
    assert.ok(startConsult(s, data).consult);
    s.activeConsult = null;
  }
  const before = JSON.stringify(s);
  assert.deepEqual(startConsult(s, data), { ok: false, error: 'DAILY_LIMIT' });
  assert.equal(JSON.stringify(s), before, 'a refused start changes nothing');
  assert.equal(peekNextClient(s, data), null);
  advanceDay(s, data);
  assert.equal(engine.getClientFlow(s).seen, 0);
  const flow = (reputation, pageRisk) => engine.getClientFlow({ reputation, pageRisk, clientsToday: 0 }).limit;
  assert.deepEqual([flow(5, 0), flow(5, 45), flow(5, 75), flow(1, 100), flow(NaN, NaN)], [7, 6, 5, 3, 5]);
  assert.ok(engine.getTrustBonus({ reputation: 1, pageRisk: 100 }) < -20);
  assert.equal(engine.getTrustBonus({ reputation: 3.8, pageRisk: 0 }), 0);
});

test('54. a case left half way survives saving, is paid once, and blocks a second one', () => {
  let s = createInitialState(9, data);
  startConsult(s, data, 'cli_office_bride');
  while (!s.activeCase) { if (!s.activeConsult) startConsult(s, data, 'cli_office_bride'); s.activeConsult.patience = 100; pitchCourse(s, data, 'inj_std', 'direct'); }
  assert.equal(selectCabinetLoadout(s, data, { gradeId: 'clinic_std', tricks: [] }).ok, true);
  const stock = s.stock.inject.clinic_std;
  s = normalizeState(JSON.parse(serializeState(s)), data);
  const left = engine.getResumableCase(s);
  assert.ok(left?.loadout);
  assert.equal(s.stock.inject.clinic_std, stock);
  assert.deepEqual(startConsult(s, data), { ok: false, error: 'CASE_IN_PROGRESS' });
  const cash = s.cash;
  const done = completeProcedure(s, data, { score: 80 });
  assert.equal(s.cash, cash + done.result.revenue);
  assert.equal(engine.getResumableCase(s), null);
  assert.equal(completeProcedure(s, data, { score: 80 }).ok, false);
  for (const bad of [null, {}, { mode: 'x' }, { mode: 'inject', clientId: 'a', agreedPrice: NaN }, { mode: 'inject', clientId: 'a', agreedPrice: 10, fixingPendingId: 'gone' }]) {
    assert.equal(engine.getResumableCase({ activeCase: bad, pendingReviews: [] }), null);
  }
});

test('55. ignoring bad posts and notices costs, answering them does not', () => {
  const s = createInitialState(11, data);
  s.reviews = [
    { id: 'a', day: s.day, stars: 1, type: 'fail', text: 'x', resolved: false },
    { id: 'b', day: s.day, stars: 1, profile: 'inspection', text: 'x', resolved: false },
  ];
  const cost = engine.getIgnoredReviewCost(s);
  assert.deepEqual([cost.pageRisk, cost.fineDue], [2, 2500]);
  const answered = structuredClone(s);
  answered.reviews.forEach((r) => { r.resolved = true; });
  assert.deepEqual(engine.getIgnoredReviewCost(answered), { pageRisk: 0, fineDue: 0, notices: [] });
  const a = advanceDay(s, data);
  const b = advanceDay(answered, data);
  assert.equal(a.finePaid, cost.fineDue);
  assert.equal(b.finePaid, 0);
  s.reviews = [{ id: 'old', day: s.day - 3, stars: 1, type: 'fail', text: 'x', resolved: false }];
  assert.equal(engine.getIgnoredReviewCost(s).pageRisk, 0);
});

test('56. gold box: real gold supply earns a tip, a cheaper one risks a claim that is really paid', () => {
  const premium = playOne(createInitialState(3, data), 'premium_vip').result;
  assert.equal(premium.matchTip, 500);
  assert.equal(playOne(createInitialState(3, data), 'premium_vip', 'inj_gold', 20).result.matchTip, 0);
  assert.equal(playOne(createInitialState(3, data), 'clinic_std', 'inj_std').result.matchTip, 0);
  let claims = 0;
  for (let seed = 1; seed <= 200; seed += 1) {
    const s = createInitialState(seed, data);
    assert.equal(playOne(s).result.matchTip, 0);
    if (!s.delayedReviews.length) continue;
    claims += 1;
    assert.equal(s.delayedReviews[0].claim, 2500);
    const back = normalizeState(JSON.parse(serializeState(s)), data);
    assert.equal(back.delayedReviews[0].claim, 2500);
    back.day = back.delayedReviews[0].dueDay - 1;
    assert.equal(advanceDay(back, data).claimPaid, 2500);
  }
  assert.ok(claims > 35 && claims < 90, String(claims));
});

test('57. saves from before the daily limit load with an open door and no broken numbers', () => {
  const old = JSON.parse(serializeState(createInitialState(5, data)));
  delete old.clientsToday;
  old.delayedReviews = [{ id: 'd', dueDay: 3, clientId: 'cli_office_bride', courseName: 'x', severity: 'high' }];
  const s = normalizeState(old, data);
  assert.equal(s.clientsToday, 0);
  s.day = 2;
  assert.equal(advanceDay(s, data).claimPaid, 0);
  assert.ok(Number.isFinite(s.cash));
});

test('58. the second half of a double tap is swallowed, other taps are not', () => {
  const r = createTapRule();
  assert.equal(r.press(100, 100, 0), false);
  assert.equal(r.press(100, 100, 100), false, 'no screen change, fast taps count');
  r.arm(100);
  assert.equal(r.press(300, 100, 150), false, 'another place');
  assert.equal(r.press(300, 100, 160), false);
  r.arm(200);
  assert.equal(r.press(310, 105, 450), true);
  assert.equal(r.press(310, 105, 800), true);
  assert.equal(r.press(310, 105, 1190), true);
  assert.equal(r.press(310, 105, 1450), false, 'never blocks for long');
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes('./src/tap-guard.js'));
});

/* v0.4.0 DEMOLISH, FLOOR 3, MASK ROOM */
const slotOf = (s, id) => s.buildings[0].floors.flatMap((f) => f.slots).find((x) => x.slotId === id);

test('59. demolish: half of everything paid comes back once, stock stays, guards leave the save untouched', () => {
  const s = createInitialState(59, data);
  s.cash = 100000;
  const types = data.buildings.roomTypes;
  const injectSlot = s.buildings[0].floors[0].slots.find((x) => x.roomType === 'inject_room');
  const counter = s.buildings[0].floors[0].slots.find((x) => x.roomType === 'counter');
  const refuse = (slotId, error, floor = 1) => {
    const before = JSON.stringify(s);
    assert.equal(demolishRoom(s, data, floor, slotId).error, error);
    assert.equal(JSON.stringify(s), before, error);
    if (error !== 'EMPTY_SLOT' ) assert.ok(canDemolishRoom(s, data, floor, slotId).message, error);
  };
  refuse(counter.slotId, 'COUNTER');
  refuse(injectSlot.slotId, 'LAST_TREATMENT_ROOM');
  refuse('f1_s3', 'EMPTY_SLOT');
  assert.equal(demolishRoom(s, data, 9, 'nope').ok, false);

  const start = s.cash;
  assert.equal(buildRoom(s, data, 1, 'f1_s3', 'laser_room').ok, true);
  upgradeRoom(s, data, 1, 'f1_s3');
  upgradeRoom(s, data, 1, 'f1_s3');
  const spent = start - s.cash;
  assert.equal(spent, types.laser_room.buildCost + types.laser_room.upgradeCosts[1] + types.laser_room.upgradeCosts[2]);
  assert.equal(getRoomDemolishRefund(slotOf(s, 'f1_s3'), types.laser_room), Math.round(spent / 2));
  s.stock.laser.clinic_std = 4;

  // Staff inside block it until they are moved or let go
  const doc = hireStaff(s, data, 'junior_doc', 'f1_s3');
  assert.equal(doc.ok, true);
  refuse('f1_s3', 'STAFF_IN_ROOM');
  const member = s.staff.find((x) => x.slotId === 'f1_s3');
  assert.deepEqual(getStaffMoveTargets(s, data, member.id).map((x) => x.slotId), [injectSlot.slotId]);
  assert.equal(moveStaff(s, data, member.id, counter.slotId).ok, false);
  assert.equal(moveStaff(s, data, member.id, injectSlot.slotId).ok, true);
  assert.deepEqual([member.slotId, member.roomType], [injectSlot.slotId, 'inject_room']);

  // A client waiting for this room, or a case waiting for a check, blocks it too
  s.activeConsult = { mode: 'laser' };
  refuse('f1_s3', 'CASE_IN_PROGRESS');
  s.activeConsult = null;
  s.pendingReviews = [makePending({ mode: 'laser' })];
  refuse('f1_s3', 'PENDING_CASE');
  s.pendingReviews = [];

  const cash = s.cash;
  const r = demolishRoom(s, data, 1, 'f1_s3');
  assert.deepEqual([r.ok, r.refund, s.cash - cash], [true, Math.round(spent / 2), Math.round(spent / 2)]);
  assert.deepEqual(slotOf(s, 'f1_s3'), { slotId: 'f1_s3', roomType: null, level: 0 });
  assert.equal(s.stock.laser.clinic_std, 4);
  refuse('f1_s3', 'EMPTY_SLOT');
  assert.equal(s.staff.length, 1);
  assert.equal(buildRoom(s, data, 1, 'f1_s3', 'mask_room').ok, true);
  assert.equal(slotOf(s, 'f1_s3').level, 1);
});

test('60. floor 3: opens from floor 2 only, takes every room, and stairs cannot be sold back', () => {
  const s = createInitialState(60, data);
  s.cash = 100000;
  const floor = (n) => s.buildings[0].floors.find((f) => f.floor === n);
  assert.equal(floor(3).unlocked, false);
  assert.equal(floor(3).slots.length, 6);
  assert.equal(buildRoom(s, data, 3, 'f3_s0', 'mask_room').ok, false);
  assert.equal(buildRoom(s, data, 1, 'f1_s3', 'stairs_f3').ok, false);
  assert.equal(buildRoom(s, data, 1, 'f1_s2', 'stairs_f2').ok, true);
  const cash = s.cash;
  assert.equal(buildRoom(s, data, 2, 'f2_s0', 'stairs_f3').unlockedFloor, 3);
  assert.equal(cash - s.cash, 12000);
  assert.equal(floor(3).unlocked, true);
  assert.equal(demolishRoom(s, data, 2, 'f2_s0').error, 'STAIRS');
  assert.equal(demolishRoom(s, data, 1, 'f1_s2').error, 'STAIRS');
  ['incision_room', 'surgery_room', 'laser_room', 'mask_room', 'pr_office', 'photo_studio'].forEach((type, i) => assert.equal(buildRoom(s, data, 3, `f3_s${i}`, type).ok, true, type));
  s.activeFloor = 3;
  const back = importSaveCode(exportSaveCode(s), data).state;
  assert.equal(back.activeFloor, 3);
  assert.deepEqual(back.buildings, s.buildings);
});

test('61. saves from before floor 3 get it locked, keep every room, and never land on a closed floor', () => {
  const s = createInitialState(61, data);
  s.cash = 50000;
  buildRoom(s, data, 1, 'f1_s2', 'stairs_f2');
  buildRoom(s, data, 2, 'f2_s4', 'surgery_room');
  const old = JSON.parse(JSON.stringify(s));
  old.buildings[0].floors = old.buildings[0].floors.filter((f) => f.floor < 3);
  delete old.stock.mask;
  old.gameVersion = '0.3.2';
  old.activeFloor = 2;
  const out = normalizeState(old, data);
  assert.deepEqual(out.buildings, s.buildings);
  assert.equal(out.activeFloor, 2);
  assert.deepEqual(Object.values(out.stock.mask), [0, 0, 0, 0, 0, 0]);
  assert.equal(out.cash, s.cash);
  assert.equal(normalizeState({ ...old, activeFloor: 3 }, data).activeFloor, 1);
  assert.equal(normalizeState({ ...old, activeFloor: 'x' }, data).activeFloor, 1);
  // Stairs without an open floor heal themselves
  old.buildings[0].floors[1].slots[0] = { slotId: 'f2_s0', roomType: 'stairs_f3', level: 1 };
  assert.equal(normalizeState(old, data).buildings[0].floors[2].unlocked, true);
  assert.equal(createInitialState(1, null).buildings[0].floors.length, 3);
});

test('62. mask scoring: green peel is best, wet or dry costs stars, a lost brow is always 1-2 stars, no NaN', () => {
  assert.equal(scoreMaskSpread({ covered: 1, peelDelta: 0 }).stars, 5);
  const scores = [0, 0.25, 0.5, 0.75, 1].map((peelDelta) => scoreMaskSpread({ covered: 1, peelDelta }).score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  assert.equal(scoreMaskSpread({ covered: 1, peelDelta: 1 }).stars, 3);
  assert.ok(scoreMaskSpread({ covered: 0.5, peelDelta: 0 }).stars <= 2);
  for (const scoreBonus of [-60, -18, 0, 18, 80]) {
    for (const covered of [0, 0.5, 1]) {
      const r = scoreMaskSpread({ covered, browOff: true }, { scoreBonus });
      assert.ok(r.stars <= 2 && r.score >= 0, `${scoreBonus}/${covered}: ${r.score}`);
    }
  }
  for (const bad of [undefined, null, {}, { covered: NaN, peelDelta: 'x' }]) assert.ok(Number.isFinite(scoreMaskSpread(bad ?? undefined).score));
});

test('63. mask demand: asked for only once the room exists, shared fairly with the laser', () => {
  const modes = (rooms) => {
    const seen = {};
    for (let seed = 1; seed <= 400; seed += 1) {
      const s = createInitialState(seed, data);
      rooms.forEach((roomType, i) => Object.assign(s.buildings[0].floors[0].slots[2 + i], { roomType, level: 1 }));
      const { mode } = startConsult(s, data).consult;
      seen[mode] = (seen[mode] || 0) + 1;
    }
    return seen;
  };
  assert.equal(modes(['incision_room', 'laser_room']).mask, undefined);
  const only = modes(['incision_room', 'mask_room']);
  assert.ok(only.mask > 100 && only.mask < 260, JSON.stringify(only));
  const both = modes(['incision_room', 'laser_room', 'mask_room']);
  assert.ok(both.mask > 50 && both.laser > 50 && both.inject > 60, JSON.stringify(both));
});

test('64. mask case end to end: lost brow in result, album and staff tray, own supplies and prices', () => {
  const s = createAllModesState(64);
  s.cash = 100000;
  const local = { ...data, clients: { ...data.clients, clients: data.clients.clients.map((c) => (c.id === 'cli_night_owl' ? { ...c, preferredMode: 'mask' } : c)) } };
  const play = (gradeId, result) => {
    buySupply(s, local, 'mask', gradeId, 1);
    assert.equal(startConsult(s, local, 'cli_night_owl').consult.mode, 'mask');
    assert.equal(pitchCourse(s, local, 'msk_promo', 'direct').ok, true);
    assert.equal(selectCabinetLoadout(s, local, { gradeId, tricks: [] }).ok, true);
    return completeProcedure(s, local, result).result;
  };
  const bad = play('counterfeit', scoreMaskSpread({ covered: 1, browOff: true }));
  assert.deepEqual([bad.failStyle, bad.legendTitle, bad.gradeName], ['brow_off', 'คิ้วหลุดไปข้างหนึ่ง', 'แป้งเปียกผสมสีเขียว']);
  const view = getAlbumView(s, local, s.album[0]);
  assert.deepEqual([view.modeLabel, view.failStyle], ['มาสก์', 'brow_off']);
  assert.equal(play('clinic_std', scoreMaskSpread({ covered: 1, peelDelta: 0 })).failStyle, null);
  assert.deepEqual(data.supplies.tricks.filter((x) => x.modes.includes('mask')).map((x) => x.id), ['box_swap']);
  assert.deepEqual(data.treatments.courses.filter((c) => c.mode === 'mask').map((c) => c.price), [2000, 4200, 7400]);

  const slot = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots).find((x) => x.roomType === 'mask_room');
  assert.equal(hireStaff(s, data, 'junior_doc', slot.slotId).ok, true);
  for (let i = 0; i < 40; i += 1) {
    s.pendingReviews = [];
    for (const item of generateStaffPendingWork(s, data)) {
      assert.equal(item.mode, 'mask');
      assert.equal(item.failStyle, item.stars <= 2 ? 'brow_off' : null);
      assert.ok(item.usedGradeName.startsWith('มาสก์'), item.usedGradeName);
    }
  }
});

test('65. whiten scoring: every tooth in the green is best, yellow or glaring costs stars, a flash is always 1-2 stars, no NaN', () => {
  assert.equal(scoreWhitenGlow({ brightened: 1, overshoot: 0 }).stars, 5);
  const over = [0, 0.25, 0.5, 0.75, 1].map((overshoot) => scoreWhitenGlow({ brightened: 1, overshoot }).score);
  assert.deepEqual(over, [...over].sort((a, b) => b - a));
  const pale = [1, 0.75, 0.5, 0].map((brightened) => scoreWhitenGlow({ brightened, overshoot: 0 }).score);
  assert.deepEqual(pale, [...pale].sort((a, b) => b - a));
  assert.ok(scoreWhitenGlow({ brightened: 0.4, overshoot: 0 }).stars <= 2);
  for (const scoreBonus of [-60, -18, 0, 18, 80]) {
    for (const brightened of [0, 0.5, 1]) {
      const r = scoreWhitenGlow({ brightened, flashed: true }, { scoreBonus });
      assert.ok(r.stars <= 2 && r.score >= 0, `${scoreBonus}/${brightened}: ${r.score}`);
    }
  }
  for (const bad of [undefined, null, {}, { brightened: NaN, overshoot: 'x' }]) assert.ok(Number.isFinite(scoreWhitenGlow(bad ?? undefined).score));
});

test('66. whiten demand: asked for only once the room exists, and leaves guests for the other rooms', () => {
  const modes = (rooms) => {
    const seen = {};
    for (let seed = 1; seed <= 400; seed += 1) {
      const s = createInitialState(seed, data);
      rooms.forEach((roomType, i) => Object.assign(s.buildings[0].floors[0].slots[2 + i], { roomType, level: 1 }));
      const { mode } = startConsult(s, data).consult;
      seen[mode] = (seen[mode] || 0) + 1;
    }
    return seen;
  };
  assert.equal(modes(['incision_room', 'laser_room', 'mask_room']).whiten, undefined);
  const only = modes(['incision_room', 'whiten_room']);
  assert.ok(only.whiten > 80 && only.whiten < 260, JSON.stringify(only));
  const all = modes(['laser_room', 'mask_room', 'whiten_room']);
  assert.ok(all.whiten > 40 && all.laser > 40 && all.mask > 40 && all.inject > 60, JSON.stringify(all));
});

test('67. whiten case end to end: blinding smile in result, album and staff tray, own supplies and prices', () => {
  const s = createAllModesState(67);
  s.cash = 100000;
  const local = { ...data, clients: { ...data.clients, clients: data.clients.clients.map((c) => (c.id === 'cli_rush_date' ? { ...c, preferredMode: 'whiten' } : c)) } };
  const play = (gradeId, result) => {
    buySupply(s, local, 'whiten', gradeId, 1);
    assert.equal(startConsult(s, local, 'cli_rush_date').consult.mode, 'whiten');
    assert.equal(pitchCourse(s, local, 'wht_promo', 'direct').ok, true);
    assert.equal(selectCabinetLoadout(s, local, { gradeId, tricks: [] }).ok, true);
    return completeProcedure(s, local, result).result;
  };
  const bad = play('counterfeit', scoreWhitenGlow({ brightened: 1, flashed: true }));
  assert.deepEqual([bad.failStyle, bad.legendTitle, bad.gradeName], ['flash_teeth', 'ฟันสว่างจนต้องหยีตา', 'ยาสีฟันแบ่งขายใส่ถุง']);
  const view = getAlbumView(s, local, s.album[0]);
  assert.deepEqual([view.modeLabel, view.failStyle], ['ฟอกฟัน', 'flash_teeth']);
  assert.equal(play('clinic_std', scoreWhitenGlow({ brightened: 1, overshoot: 0 })).failStyle, null);
  assert.deepEqual(data.treatments.courses.filter((c) => c.mode === 'whiten').map((c) => c.price), [2400, 4800, 8200]);

  const slot = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots).find((x) => x.roomType === 'whiten_room');
  assert.equal(hireStaff(s, data, 'junior_doc', slot.slotId).ok, true);
  for (let i = 0; i < 40; i += 1) {
    s.pendingReviews = [];
    for (const item of generateStaffPendingWork(s, data)) {
      assert.equal(item.mode, 'whiten');
      assert.equal(item.failStyle, item.stars <= 2 ? 'flash_teeth' : null);
    }
  }
});

test('68. slim save: empty slots and building names are left out, load back the same, and full old saves still open', () => {
  const s = createAllModesState(68);
  const full = JSON.stringify(s);
  const code = exportSaveCode(s);
  const out = importSaveCode(code, data).state;
  assert.deepEqual(out.buildings, s.buildings);
  assert.ok(getSaveByteLength(s) < Buffer.byteLength(full) - 1000, `${getSaveByteLength(s)} / ${Buffer.byteLength(full)}`);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(full), 'saving leaves the running game alone');
  // Saves from 0.4.4 and earlier carry every field, and have no whitening stock
  const old = JSON.parse(full);
  old.gameVersion = '0.4.4';
  delete old.stock.whiten;
  const loaded = normalizeState(old, data);
  assert.deepEqual(loaded.buildings, s.buildings);
  assert.deepEqual(Object.values(loaded.stock.whiten), [0, 0, 0, 0, 0, 0]);
  assert.equal(loaded.cash, s.cash);
  // Also without data, as the tests and tools do
  assert.deepEqual(importSaveCode(code).state.buildings.map((b) => b.floors), s.buildings.map((b) => b.floors));
});

test('69. room limit: count, full and maxed match what buildRoom allows', () => {
  const s = createAllModesState(69);
  for (const id of Object.keys(data.buildings.roomTypes)) {
    const limit = engine.getRoomLimit(s, data, id);
    assert.equal(limit.count, engine.countRoomsOfType(s, id));
    assert.equal(limit.full, limit.count >= limit.max);
  }
  const slots = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots);
  for (const x of slots) if (x.roomType === 'photo_studio') { x.roomType = null; x.level = 0; }
  assert.deepEqual(engine.getRoomLimit(s, data, 'photo_studio'), { count: 0, max: 1, full: false, maxed: false });
  const free = slots.find((x) => !x.roomType);
  Object.assign(free, { roomType: 'photo_studio', level: 1 });
  assert.deepEqual(engine.getRoomLimit(s, data, 'photo_studio'), { count: 1, max: 1, full: true, maxed: false });
  free.level = 3;
  assert.equal(engine.getRoomLimit(s, data, 'photo_studio').maxed, true);
});

test('70. booths: bought once with real money, 12 slots each, own room limits, no stairs or counter', () => {
  const s = createInitialState(70, data);
  s.cash = 149999;
  assert.equal(engine.unlockBuilding(s, data, 'unit_2_vip').error, 'INSUFFICIENT_CASH');
  assert.equal(engine.unlockBuilding(s, data, 'main_clinic').ok, false);
  assert.equal(s.activeBuildingId, 'main_clinic');
  s.cash = 2000000;
  assert.equal(engine.unlockBuilding(s, data, 'unit_2_vip').cost, 150000);
  assert.equal(engine.unlockBuilding(s, data, 'unit_3_agency').cost, 300000);
  assert.equal(engine.unlockBuilding(s, data, 'unit_3_agency').error, 'ALREADY_OPEN');
  assert.equal(s.cash, 1550000);
  const ids = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots).map((x) => x.slotId);
  assert.equal(new Set(ids).size, 18 + 12 + 12);
  s.activeBuildingId = 'unit_2_vip';
  for (const id of ['stairs_f2', 'pr_office', 'photo_studio', 'counter']) assert.equal(buildRoom(s, data, 1, 'u2_f1_s0', id).ok, false, id);
  // The main clinic already has one injection room; the booth has its own limit of two
  assert.equal(buildRoom(s, data, 1, 'u2_f1_s0', 'inject_room').ok, true);
  assert.equal(buildRoom(s, data, 2, 'u2_f2_s0', 'inject_room').ok, true);
  assert.equal(buildRoom(s, data, 2, 'u2_f2_s1', 'inject_room').error, 'MAX_ROOM_COUNT_REACHED');
  s.activeBuildingId = 'main_clinic';
  assert.equal(engine.getRoomLimit(s, data, 'inject_room').count, 1);
  s.activeBuildingId = 'unit_3_agency';
  assert.equal(buildRoom(s, data, 1, 'u3_f1_s0', 'pr_office').ok, true);
  // A treatment room, its doctor and the goal text work from a booth as well
  assert.equal(hireStaff(s, data, 'junior_doc', 'u2_f1_s0').member.slotId, 'u2_f1_s0');
  assert.equal(engine.getRoomOccupancy(s).u2_f1_s0.staff.roleId, 'junior_doc');
  assert.ok(engine.getStaffMoveTargets(s, data, s.staff[0].id).some((t) => t.buildingId === 'main_clinic'));
});

test('71. booth perks: tip and extra clients follow the room levels and are nothing before the booth is bought', () => {
  const s = createInitialState(71, data);
  const before = engine.getClientFlow(s).limit;
  assert.deepEqual([engine.getBoothPerk(s, 'unit_2_vip').tipPct, engine.getBoothPerk(s, 'unit_3_agency').extraClients], [0, 0]);
  s.cash = 1000000;
  engine.unlockBuilding(s, data, 'unit_2_vip');
  engine.unlockBuilding(s, data, 'unit_3_agency');
  assert.equal(engine.getBoothPerk(s, 'unit_2_vip').tipPct, 5);
  assert.equal(engine.getClientFlow(s).limit, before + 1);
  for (const b of s.buildings.slice(1)) for (const x of b.floors.flatMap((f) => f.slots)) Object.assign(x, { roomType: 'laser_room', level: 3 });
  assert.equal(engine.getBoothPerk(s, 'unit_2_vip').tipPct, 41);
  assert.equal(engine.getClientFlow(s).limit, before + 7);
  // The tip is paid on a good case, never on a bad one
  const good = playCase(s, 'cli_office_bride', 'inject', 5, 'clinic_std', []);
  const last = s.lastResult;
  assert.equal(last.boothTip, last.stars >= 4 ? Math.round(last.agreedPrice * 0.41) : 0);
  assert.equal(last.revenue, last.agreedPrice + last.vipTip + last.fixBonus + last.matchTip + last.boothTip);
  playCase(s, 'cli_office_bride', 'inject', 1, 'clinic_std', []);
  assert.equal(s.lastResult.boothTip, 0);
  assert.ok(good !== null);
});

test('72. saves from before the booths: they arrive closed with 12 slots, bought ones come back complete', () => {
  const s = createAllModesState(72);
  const old = JSON.parse(JSON.stringify(s));
  for (const b of old.buildings.slice(1)) Object.assign(b, { unlocked: false, comingSoon: true, subtitle: 'เร็ว ๆ นี้', floors: [] });
  old.activeBuildingId = 'unit_2_vip';
  const loaded = normalizeState(old, data);
  assert.equal(loaded.activeBuildingId, 'main_clinic');
  assert.deepEqual(loaded.buildings, s.buildings);
  assert.deepEqual(loaded.buildings[0], old.buildings[0]);
  loaded.cash = 900000;
  engine.unlockBuilding(loaded, data, 'unit_3_agency');
  loaded.activeFloor = 2;
  buildRoom(loaded, data, 2, 'u3_f2_s3', 'whiten_room');
  for (const again of [importSaveCode(exportSaveCode(loaded), data).state, importSaveCode(exportSaveCode(loaded)).state]) {
    assert.deepEqual(again.buildings.map((b) => [b.id, b.unlocked, b.floors]), loaded.buildings.map((b) => [b.id, b.unlocked, b.floors]));
    assert.deepEqual([again.activeBuildingId, again.activeFloor], ['unit_3_agency', 2]);
  }
});

test('73. lift scoring: even and green is best, loose or leaning costs stars, over-pulling is always 1-2 stars, no NaN', () => {
  assert.equal(scoreLiftPull({ lifted: 1, uneven: 0 }).stars, 5);
  const lean = [0, 0.25, 0.5, 0.75, 1].map((uneven) => scoreLiftPull({ lifted: 1, uneven }).score);
  assert.deepEqual(lean, [...lean].sort((a, b) => b - a));
  const loose = [1, 0.75, 0.5, 0].map((lifted) => scoreLiftPull({ lifted, uneven: 0 }).score);
  assert.deepEqual(loose, [...loose].sort((a, b) => b - a));
  for (const scoreBonus of [-60, -18, 0, 18, 80]) {
    for (const lifted of [0, 0.5, 1]) {
      const r = scoreLiftPull({ lifted, overPulled: true }, { scoreBonus });
      assert.ok(r.stars <= 2 && r.score >= 0, `${scoreBonus}/${lifted}: ${r.score}`);
    }
  }
  for (const bad of [undefined, null, {}, { lifted: NaN, uneven: 'x' }]) assert.ok(Number.isFinite(scoreLiftPull(bad ?? undefined).score));
});

test('74. lift demand: asked for only once the room exists, and leaves guests for the other rooms', () => {
  const modes = (rooms) => {
    const seen = {};
    for (let seed = 1; seed <= 400; seed += 1) {
      const s = createInitialState(seed, data);
      rooms.forEach((roomType, i) => Object.assign(s.buildings[0].floors[0].slots[2 + i], { roomType, level: 1 }));
      const { mode } = startConsult(s, data).consult;
      seen[mode] = (seen[mode] || 0) + 1;
    }
    return seen;
  };
  assert.equal(modes(['incision_room', 'laser_room', 'mask_room', 'whiten_room']).lift, undefined);
  const only = modes(['incision_room', 'lift_room']);
  assert.ok(only.lift > 80 && only.lift < 260, JSON.stringify(only));
  const all = modes(['laser_room', 'mask_room', 'whiten_room', 'lift_room']);
  assert.ok(all.lift > 30 && all.laser > 30 && all.mask > 30 && all.whiten > 30 && all.inject > 60, JSON.stringify(all));
});

test('75. lift case end to end: frozen smile in result, album and staff tray, own supplies and prices, old saves open', () => {
  const s = createAllModesState(75);
  s.cash = 100000;
  const local = { ...data, clients: { ...data.clients, clients: data.clients.clients.map((c) => (c.id === 'cli_rush_date' ? { ...c, preferredMode: 'lift' } : c)) } };
  const play = (gradeId, result) => {
    buySupply(s, local, 'lift', gradeId, 1);
    assert.equal(startConsult(s, local, 'cli_rush_date').consult.mode, 'lift');
    assert.equal(pitchCourse(s, local, 'lft_promo', 'direct').ok, true);
    assert.equal(selectCabinetLoadout(s, local, { gradeId, tricks: [] }).ok, true);
    return completeProcedure(s, local, result).result;
  };
  const bad = play('counterfeit', scoreLiftPull({ lifted: 1, overPulled: true }));
  assert.deepEqual([bad.failStyle, bad.legendTitle, bad.gradeName], ['over_tight', 'ตึงจนยิ้มไม่ลง', 'เทปกาวห่อพัสดุ']);
  const view = getAlbumView(s, local, s.album[0]);
  assert.deepEqual([view.modeLabel, view.failStyle], ['ยกกระชับ', 'over_tight']);
  assert.equal(play('clinic_std', scoreLiftPull({ lifted: 1, uneven: 0 })).failStyle, null);
  assert.deepEqual(data.treatments.courses.filter((c) => c.mode === 'lift').map((c) => c.price), [3800, 7000, 12000]);

  const slot = s.buildings.flatMap((b) => b.floors).flatMap((f) => f.slots).find((x) => x.roomType === 'lift_room');
  assert.equal(hireStaff(s, data, 'junior_doc', slot.slotId).ok, true);
  for (let i = 0; i < 40; i += 1) {
    s.pendingReviews = [];
    for (const item of generateStaffPendingWork(s, data)) {
      assert.equal(item.mode, 'lift');
      assert.equal(item.failStyle, item.stars <= 2 ? 'over_tight' : null);
    }
  }

  const old = JSON.parse(JSON.stringify(s));
  old.gameVersion = '0.4.6';
  delete old.stock.lift;
  const loaded = normalizeState(old, data);
  assert.deepEqual(Object.values(loaded.stock.lift), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([loaded.cash, loaded.buildings], [s.cash, s.buildings]);
});

test('50. the 20 fixed-look guests: every line is safe in all rooms, and nobody walks in twice in a row', (t) => {
  const guests = data.clients.clients.filter((c) => c.fixedLook && c.tier === 'normal' && !c.festive);
  assert.equal(guests.length, 21);
  assert.equal(new Set(data.clients.clients.map((c) => c.id)).size, 36);
  assert.equal(new Set(data.clients.clients.flatMap((c) => c.clues.map((x) => x.id))).size, data.clients.clients.flatMap((c) => c.clues).length);
  let lines = 0;
  guests.forEach((g, i) => DIALOGUE_MODES.forEach((mode, m) => {
    for (let pick = 0; pick < 3; pick += 1) {
      const run = playDialogueJourney({ seed: 5100 + i * 70 + m * 10 + pick, clientId: g.id, mode, topicPick: pick, excusePick: m + pick });
      for (const [kind, text] of run.lines) {
        const label = `${g.id}/${mode} ${kind}`;
        assertSafeText(text, label);
        assertGenderClean(text, run.gender, label);
        assertModeClean(text, mode, label);
        lines += 1;
      }
    }
  }));
  t.diagnostic(`${lines} lines checked`);

  const fixed = new Set(data.clients.clients.filter((c) => c.fixedLook).map((c) => c.id));
  for (const allRooms of [false, true]) {
    const s = allRooms ? createAllModesState(51) : createInitialState(51, data);
    const met = new Set();
    let before = [];
    for (let i = 0; i < 600; i += 1) {
      s.clientsToday = 0;
      s.activeConsult = null;
      s.day = i + 1;
      const r = startConsult(s, data);
      assert.equal(r.ok, true, r.error);
      const id = r.client.id;
      if (fixed.has(id)) assert.ok(!before.includes(id), `${id} came back too soon`);
      before = [...before, id].slice(-4);
      met.add(id);
      assert.ok(s.recentSpawnKeys.length <= MAX_RECENT_SPAWN_KEYS);
    }
    if (allRooms) assert.equal(met.size, 36, 'everyone shows up sooner or later');
  }

  // Same rule for the guests the junior doctors take
  const s = createAllModesState(52);
  s.cash = 999999;
  assert.equal(hireStaff(s, data, 'junior_doc', s.buildings[0].floors[0].slots[0].slotId).ok, true);
  let last = null;
  for (let i = 0; i < 200; i += 1) {
    s.pendingReviews = [];
    const [item] = generateStaffPendingWork(s, data);
    if (fixed.has(item.clientId)) assert.notEqual(item.clientId, last);
    assert.ok(item.displayName && item.roleLabel);
    last = item.clientId;
  }
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(s)), data).recentSpawnKeys, s.recentSpawnKeys);
});

test('51. waiting lounge: more patience per level, one more client a day at Lv.3, once per clinic', () => {
  const s = createInitialState(51, data);
  s.cash = 999999;
  const base = engine.getClientFlow(s).limit;
  const patience = () => { s.activeConsult = null; return startConsult(s, data, 'cli_smile_sales').consult; };
  const plain = patience();
  assert.deepEqual([plain.patience, plain.maxPatience, 'lounge' in plain], [90, 90, false]);
  assert.equal(buildRoom(s, data, 1, 'f1_s2', 'vip_lounge').ok, true);
  assert.equal(buildRoom(s, data, 1, 'f1_s3', 'vip_lounge').error, 'MAX_ROOM_COUNT_REACHED');
  for (const lv of [1, 2, 3]) {
    if (lv > 1) assert.equal(upgradeRoom(s, data, 1, 'f1_s2').unlockedSecretLab, false);
    const c = patience();
    assert.deepEqual([c.patience, c.maxPatience, c.lounge], [90 + lv * 10, 90 + lv * 10, lv * 10]);
    assert.equal(engine.getClientFlow(s).limit, base + (lv === 3 ? 1 : 0));
  }
  assert.equal(importSaveCode(exportSaveCode(s), data).state.activeConsult.maxPatience, 120);
  // A second one in a booth adds nothing on top
  s.buildings.forEach((b) => { b.unlocked = true; });
  s.activeBuildingId = 'unit_2_vip';
  assert.equal(buildRoom(s, data, 1, 'u2_f1_s0', 'vip_lounge').ok, true);
  assert.equal(patience().lounge, 30);
  assert.equal(engine.getClientFlow(s).loungeClients, 1);
});

test('52. recovery room: bad cases cost less, good cases and the dice stay the same', () => {
  const run = (level, score, gradeId = 'clinic_std') => {
    const s = createAllModesState(52);
    if (level) Object.assign(s.buildings[0].floors[0].slots.find((x) => !x.roomType) || s.buildings[0].floors[1].slots.find((x) => !x.roomType), { roomType: 'recovery_ward', level });
    s.reputation = 4;
    s.pageRisk = 20;
    s.stock.inject[gradeId] = 5;
    startConsult(s, data, 'cli_office_bride');
    for (let i = 0; i < 40 && !s.activeCase; i += 1) { s.activeConsult.patience = 90; s.activeConsult.walkedOut = false; pitchCourse(s, data, 'inj_std', 'direct'); }
    assert.ok(s.activeCase);
    s.pageRisk = 20;
    selectCabinetLoadout(s, data, { gradeId, tricks: [] });
    const { result } = completeProcedure(s, data, { score });
    return { s, result };
  };
  const bad = [0, 1, 2, 3].map((lv) => run(lv, 5).result);
  assert.ok(bad.every((r) => r.stars === bad[0].stars && r.stars <= 2));
  for (const lv of [1, 2, 3]) {
    assert.ok(bad[lv].repDelta > bad[lv - 1].repDelta && bad[lv].repDelta < 0);
    assert.ok(bad[lv].pageRiskDelta < bad[lv - 1].pageRiskDelta);
    assert.equal(bad[lv].recoveryPct, lv * 20);
  }
  const good = [run(0, 98), run(3, 98)];
  assert.equal(good[0].result.repDelta, good[1].result.repDelta);
  assert.equal(good[0].result.pageRiskDelta, good[1].result.pageRiskDelta);
  assert.equal('recoveryPct' in good[1].result, false);

  // The cabinet shows the lowered chance, and the tray preview matches what approving really does
  const est = (cut) => computeCabinetEstimate(data, { mode: 'inject', agreedPrice: 5000, expectedGrade: 4 }, { gradeId: 'counterfeit', recoveryCut: cut }).lateRiskPct;
  assert.equal(est(0.6), Math.round(est(0) * 0.4));
  for (const lv of [0, 1, 2, 3]) for (const item of [{ stars: 1 }, { stars: 2, swappedByStaff: true }, { stars: 4 }, { stars: 4, swappedByStaff: true }]) {
    const { s } = run(lv, 98);
    s.reputation = 4; s.pageRisk = 30;
    s.pendingReviews = [makePending({ id: 'p1', swappedByStaff: false, ...item })];
    const p = getPendingReviewPreview(s, s.pendingReviews[0]).approve;
    approvePendingReview(s, data, 'p1');
    assert.deepEqual([Number((s.reputation - 4).toFixed(2)), s.pageRisk - 30], [p.repDelta, p.pageRiskDelta]);
  }
});

test('53. both support rooms: booths, staff, art and words are all there', () => {
  for (const id of ['vip_lounge', 'recovery_ward']) {
    const spec = data.buildings.roomTypes[id];
    for (const b of data.buildings.buildings) assert.equal(engine.isRoomAllowedIn(data, b.id, id), true, b.id);
    assert.ok(data.staff.roles.find((r) => r.id === spec.staffRole).assignedRoomTypes.includes(id));
    assert.ok(data.goals.requests.some((r) => r.id === id));
  }
});

const DUEAD = 'cli_flex_nose_streamer';

/** One case through completeProcedure(), then the follow-up post on its due day. */
function playOwnCase({ clientId = DUEAD, mode = 'surgery', score = 98, seed = 54, clients = data.clients } = {}) {
  const local = { ...data, clients };
  const s = createAllModesState(seed);
  const client = clients.clients.find((c) => c.id === clientId);
  s.activeCase = {
    caseId: 'own', clientId, displayName: client.name, roleLabel: client.role, mode,
    courseId: data.treatments.courses.find((c) => c.mode === mode).id,
    agreedPrice: 5000, expectedGrade: 4, expectedStars: 1, revealedSecrets: [],
    loadout: { gradeId: 'counterfeit', gradeNum: 4, gradeName: 'x', trickIds: [], effectiveCost: 100, scoreBonus: 0, pageRisk: 0, inspectRisk: 0, delayedChance: 1 },
  };
  const { result } = completeProcedure(s, local, { score });
  const review = s.reviews[0];
  assert.equal(s.delayedReviews.length, 1);
  s.delayedReviews[0].dueDay = s.day + 1;
  advanceDay(s, local);
  return { s, result, review, late: s.reviews.find((r) => r.profile === 'delayed_backlash') };
}
const OWN_SCORES = { great: 98, ok: 60, bad: 5 };

test('54. a client with own reviews: right words for all 4 outcomes, title, album and no leaked tokens', () => {
  const c = data.clients.clients.find((x) => x.id === DUEAD);
  const spoken = (t) => t.replaceAll('{ka}', 'ครับ');
  assert.equal(c.note, 'มุกในเกม ไม่ใช่โฆษณา ไม่ได้รับเงินสนับสนุน');
  for (const [key, score] of Object.entries(OWN_SCORES)) {
    const { s, result, review, late } = playOwnCase({ score });
    assert.equal(result.stars >= 4 ? 'great' : result.stars <= 2 ? 'bad' : 'ok', key);
    assert.equal(review.text, spoken(c.caseReviews[key]));
    assert.ok(late.text.startsWith(`${spoken(c.caseReviews.delayed)} (`), late.text);
    if (c.resultTitles[key]) assert.equal(result.legendTitle, c.resultTitles[key]);
    else assert.equal(Object.values(c.resultTitles).includes(result.legendTitle), false);
    assert.equal(engine.getAlbumView(s, data, s.album[0]).title, result.legendTitle);
    for (const t of [review.text, late.text, result.legendTitle, result.firstReaction]) {
      assertSafeText(t, key);
      assertGenderClean(t, 'm', key);
    }
    const loaded = normalizeState(JSON.parse(JSON.stringify(s)), data);
    assert.deepEqual(loaded.reviews.map((r) => r.text), s.reviews.map((r) => r.text));
    assert.equal(loaded.album[0].legendTitle, result.legendTitle);
  }

  // A case the junior doctor did gets the same title
  const s = createAllModesState(55);
  s.pendingReviews = [makePending({ id: 'p1', clientId: DUEAD, mode: 'surgery', stars: 5, swappedByStaff: false })];
  approvePendingReview(s, data, 'p1');
  assert.equal(s.album[0].legendTitle, c.resultTitles.great);
});

test('55. own reviews stay out of other rooms and other clients, and never move the dice', () => {
  const c = data.clients.clients.find((x) => x.id === DUEAD);
  const own = [...Object.values(c.caseReviews).map((t) => t.replaceAll('{ka}', 'ครับ')), ...Object.values(c.resultTitles)];
  const bare = { ...data.clients, clients: data.clients.clients.map(({ caseMode, caseReviews, resultTitles, ...x }) => x) };
  const clean = (run, label) => {
    for (const t of [run.review.text, run.late.text, run.result.legendTitle]) assert.ok(!own.some((o) => t.includes(o)), label);
  };
  for (const score of Object.values(OWN_SCORES)) {
    for (const mode of DIALOGUE_MODES) {
      const a = playOwnCase({ mode, score });
      const b = playOwnCase({ mode, score, clients: bare });
      assert.equal(a.s.rngState ?? a.s.rng, b.s.rngState ?? b.s.rng);
      assert.equal(a.s.cash, b.s.cash);
      if (mode === 'surgery') continue;
      clean(a, mode);
      assert.deepEqual(a.s, b.s);
    }
    for (const other of data.clients.clients.filter((x) => x.id !== DUEAD)) {
      const run = playOwnCase({ clientId: other.id, score });
      clean(run, other.id);
      assert.deepEqual(run.s, playOwnCase({ clientId: other.id, score, clients: bare }).s);
    }
  }
});

test('56. cancelActiveCase: exits cabinet before loadout, blocks after start, keeps fix tray intact', () => {
  const s = createInitialState(5601, data);
  assert.equal(cancelActiveCase(s).ok, false);

  startConsult(s, data);
  const course = data.treatments.courses.find((c) => c.mode === s.activeConsult.mode);
  assert.equal(pitchCourse(s, data, course.id, 'direct').ok, true);
  assert.ok(s.activeCase);

  const beforeRej = s.stats.rejectedCases || 0;
  const cancelled = cancelActiveCase(s);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.wasFixJob, false);
  assert.equal(s.activeCase, null);
  assert.equal(s.stats.rejectedCases, beforeRej + 1);

  // Cannot cancel after loadout has already consumed stock
  startConsult(s, data);
  const c2 = data.treatments.courses.find((c) => c.mode === s.activeConsult.mode);
  assert.equal(pitchCourse(s, data, c2.id, 'direct').ok, true);
  s.stock[c2.mode].clinic_std = Math.max(1, s.stock[c2.mode].clinic_std || 0);
  assert.equal(selectCabinetLoadout(s, data, { gradeId: 'clinic_std' }).ok, true);
  assert.deepEqual(cancelActiveCase(s), { ok: false, error: 'ALREADY_STARTED' });

  // Cancelling a fix job does not increment rejectedCases
  s.activeCase = { caseId: 'fix_1', clientId: 'cli_01', mode: 'inject', fixingPendingId: 'pend_1', loadout: null };
  const rejBeforeFix = s.stats.rejectedCases;
  const fixCancel = cancelActiveCase(s);
  assert.equal(fixCancel.ok, true);
  assert.equal(fixCancel.wasFixJob, true);
  assert.equal(s.activeCase, null);
  assert.equal(s.stats.rejectedCases, rejBeforeFix);
});

test('57. claimEmergencyBackupSupply: prevents broke + out-of-stock softlock without exploit', () => {
  const s = createInitialState(5701, data);
  const mode = 'inject';
  const cheapest = getSupplyUnitCost(data, mode, 'counterfeit', false);

  // Blocked while any unlocked stock exists
  s.cash = 0;
  assert.equal(claimEmergencyBackupSupply(s, data, mode).error, 'STOCK_AVAILABLE');

  // Drain all stock for mode
  for (const g of Object.keys(s.stock[mode])) s.stock[mode][g] = 0;

  // Blocked while mystery crate for this mode exists
  s.mysteryCrates = [{ id: 'mc1', mode, possibleGrades: ['counterfeit'] }];
  assert.equal(claimEmergencyBackupSupply(s, data, mode).error, 'STOCK_AVAILABLE');
  s.mysteryCrates = [];

  // Blocked when player can afford the cheapest grade
  s.cash = cheapest;
  assert.equal(claimEmergencyBackupSupply(s, data, mode).error, 'CAN_AFFORD_CHEAPEST');

  // Succeeds when truly broke + zero stock
  s.cash = Math.max(0, cheapest - 1);
  const res = claimEmergencyBackupSupply(s, data, mode);
  assert.equal(res.ok, true);
  assert.equal(res.gradeId, 'counterfeit');
  assert.equal(res.totalCost, 0);
  assert.equal(s.stock[mode].counterfeit, 1);

  // Second call immediately blocked because stock is now 1
  assert.equal(claimEmergencyBackupSupply(s, data, mode).error, 'STOCK_AVAILABLE');
});

test('58. hair scoring: 7 lush is 5*, sparse is 2*, 2+ over-planted caps <= 48, no NaN', () => {
  const perf = engine.scoreHairPlant({ levels: [2, 2, 2, 2, 2, 2, 2] });
  assert.equal(perf.score, 100);
  assert.equal(perf.stars, 5);
  assert.equal(perf.overGrown, false);

  const sparse = engine.scoreHairPlant({ levels: [1, 1, 1, 1, 1, 1, 1] });
  assert.equal(sparse.stars, 2);

  const oneOver = engine.scoreHairPlant({ levels: [2, 2, 2, 2, 2, 2, 3] });
  assert.equal(oneOver.overGrown, false);
  assert.equal(oneOver.stars, 3);

  const twoOver = engine.scoreHairPlant({ levels: [2, 2, 2, 2, 2, 3, 3] }, { scoreBonus: 18 });
  assert.equal(twoOver.overGrown, true);
  assert.ok(twoOver.score <= 48);
  assert.ok(twoOver.stars <= 2);

  const nanSafe = engine.scoreHairPlant({ levels: [NaN, undefined, 'x'] });
  assert.ok(Number.isFinite(nanSafe.score));
  assert.equal(nanSafe.score, 0);
  assert.equal(nanSafe.stars, 1);
});

test('59. hair room end to end: build, demand, courses, supplies, fail style, and old save load', () => {
  // Without hair_room, nobody asks for hair
  const s0 = createInitialState(5901, data);
  for (let i = 0; i < 15; i += 1) {
    s0.clientsToday = 0;
    const r = startConsult(s0, data);
    assert.ok(r.ok && r.consult);
    assert.notEqual(r.consult.mode, 'hair');
    rejectClient(s0);
  }

  // Build hair_room and check demand + end-to-end case
  s0.cash = 50000;
  assert.equal(buildRoom(s0, data, 1, 'f1_s2', 'hair_room').ok, true);
  let sawHair = false;
  for (let i = 0; i < 40; i += 1) {
    s0.clientsToday = 0;
    const r = startConsult(s0, data);
    if (r.consult?.mode === 'hair') {
      sawHair = true;
      const course = data.treatments.courses.find((c) => c.id === 'hair_std');
      assert.equal(course.price, 8200);
      assert.equal(pitchCourse(s0, data, course.id, 'direct').ok, true);
      s0.stock.hair.clinic_std = 2;
      assert.equal(selectCabinetLoadout(s0, data, { gradeId: 'clinic_std' }).ok, true);
      const done = completeProcedure(s0, data, engine.scoreHairPlant({ levels: [2, 2, 2, 2, 2, 3, 3] }));
      assert.equal(done.ok, true);
      assert.equal(done.result.failStyle, 'hair_patchy');
      assert.equal(done.result.legendTitle, 'หัวฟูเป็นพุ่มบรอกโคลี');
      break;
    }
    rejectClient(s0);
  }
  assert.equal(sawHair, true, 'expected at least one hair case after building hair_room');

  // Legacy 0.5.5 save without stock.hair loads cleanly
  const legacy = JSON.parse(JSON.stringify(s0));
  legacy.gameVersion = '0.5.5';
  delete legacy.stock.hair;
  const loaded = normalizeState(legacy, data);
  assert.ok(loaded.stock.hair && typeof loaded.stock.hair.clinic_std === 'number');
});

test('60. scoreBrowDraw scorer: 5-star balanced, 3-star thin, leech fail cap <= 46, and NaN safety', () => {
  const perf = engine.scoreBrowDraw({ left: 0.62, right: 0.63 });
  assert.equal(perf.stars, 5);
  assert.equal(perf.leech, false);

  const thin = engine.scoreBrowDraw({ left: 0.34, right: 0.36 });
  assert.equal(thin.stars, 3);
  assert.equal(thin.leech, false);

  const leech = engine.scoreBrowDraw({ left: 0.62, right: 0.86 }, { scoreBonus: 18 });
  assert.equal(leech.leech, true);
  assert.ok(leech.score <= 46);
  assert.ok(leech.stars <= 2);

  const nanSafe = engine.scoreBrowDraw({ left: NaN, right: undefined });
  assert.ok(Number.isFinite(nanSafe.score));
});

test('61. brow room end to end: build, demand, courses, supplies, leech fail, and legacy save load', () => {
  const s0 = createInitialState(6101, data);
  for (let i = 0; i < 15; i += 1) {
    s0.clientsToday = 0;
    const r = startConsult(s0, data);
    assert.ok(r.ok && r.consult);
    assert.notEqual(r.consult.mode, 'brow');
    rejectClient(s0);
  }

  s0.cash = 50000;
  assert.equal(buildRoom(s0, data, 1, 'f1_s2', 'brow_room').ok, true);
  let sawBrow = false;
  for (let i = 0; i < 40; i += 1) {
    s0.clientsToday = 0;
    const r = startConsult(s0, data);
    if (r.consult?.mode === 'brow') {
      sawBrow = true;
      const course = data.treatments.courses.find((c) => c.id === 'brow_std');
      assert.equal(course.price, 7600);
      assert.equal(pitchCourse(s0, data, course.id, 'direct').ok, true);
      s0.stock.brow.clinic_std = 2;
      assert.equal(selectCabinetLoadout(s0, data, { gradeId: 'clinic_std' }).ok, true);
      const done = completeProcedure(s0, data, engine.scoreBrowDraw({ left: 0.6, right: 0.9 }));
      assert.equal(done.ok, true);
      assert.equal(done.result.failStyle, 'brow_leech');
      assert.equal(done.result.legendTitle, 'คิ้วปลิงหนาเตอะ');
      assert.ok(s0.achievements.includes('leech_brow_master'));
      break;
    }
    rejectClient(s0);
  }
  assert.equal(sawBrow, true, 'expected at least one brow case after building brow_room');

  const legacy = JSON.parse(JSON.stringify(s0));
  legacy.gameVersion = '0.5.5';
  delete legacy.stock.brow;
  delete legacy.achievements;
  delete legacy.clinicTitleId;
  const loaded = normalizeState(legacy, data);
  assert.ok(loaded.stock.brow && typeof loaded.stock.brow.clinic_std === 'number');
  assert.deepEqual(loaded.achievements, []);
  assert.equal(loaded.clinicTitleId, null);
});

test('62. viral clients (3) and achievements + clinic titles equip/unlock cleanly', () => {
  const s = createInitialState(6201, data);
  s.cash = 50000;
  assert.equal(buildRoom(s, data, 1, 'f1_s2', 'brow_room').ok, true);

  // Viral live client boom + viral_tamer + brow_five_star
  const c = startConsult(s, data, 'cli_viral_live');
  assert.equal(c.ok, true);
  assert.equal(pitchCourse(s, data, 'brow_std', 'direct').ok, true);
  s.stock.brow.clinic_std = 2;
  assert.equal(selectCabinetLoadout(s, data, { gradeId: 'clinic_std' }).ok, true);
  const done = completeProcedure(s, data, engine.scoreBrowDraw({ left: 0.62, right: 0.62 }));
  assert.equal(done.ok, true);
  assert.equal(done.result.viralTag, 'ไลฟ์สด 5 พันคนดู');
  assert.equal(done.result.viralOutcome, 'boom');
  assert.ok(s.achievements.includes('viral_tamer'));
  assert.ok(s.achievements.includes('brow_five_star'));

  // Equip & verify clinic title
  const eq = engine.equipClinicTitle(s, data, 'viral_tamer');
  assert.equal(eq.ok, true);
  assert.equal(engine.getEquippedClinicTitle(s, data)?.title, 'หมอปราบตัวตึง');
  assert.equal(engine.equipClinicTitle(s, data, 'three_booths').ok, false);
  assert.equal(engine.getAchievementList(s, data).length, 17);
});

test('63. v0.6.0 Wave 2: lip_room + scoreLipPump, Daily Challenges, Rival Clinic Events & Clinic Decor + save round-trip', () => {
  const s = createInitialState(20261225, data);
  s.cash = 250000;
  assert.equal(buildRoom(s, data, 1, 'f1_s2', 'lip_room').ok, true);

  // scoreLipPump green zone vs duck lip fail
  const goodLip = engine.scoreLipPump({ level: 0.66, taps: 5 });
  assert.equal(goodLip.stars, 5);
  assert.equal(goodLip.duck, false);
  const duckLip = engine.scoreLipPump({ level: 0.88, taps: 7 });
  assert.equal(duckLip.duck, true);
  assert.ok(duckLip.stars <= 2);

  // Lip case end-to-end (duck fail unlocks duck_lip_doc, then 5* unlocks lip_five_star)
  assert.equal(startConsult(s, data, 'cli_lip_mc').ok, true);
  assert.equal(pitchCourse(s, data, 'lip_cupid_bow', 'direct').ok, true);
  s.stock.lip.clinic_std = 3;
  assert.equal(selectCabinetLoadout(s, data, { gradeId: 'clinic_std' }).ok, true);
  const resFail = completeProcedure(s, data, duckLip);
  assert.equal(resFail.ok, true);
  assert.equal(resFail.result.failStyle, 'lip_duck');
  assert.ok(s.achievements.includes('duck_lip_doc'));

  assert.equal(startConsult(s, data, 'cli_lip_mc').ok, true);
  assert.equal(pitchCourse(s, data, 'lip_cupid_bow', 'direct').ok, true);
  assert.equal(selectCabinetLoadout(s, data, { gradeId: 'clinic_std' }).ok, true);
  const resGood = completeProcedure(s, data, goodLip);
  assert.equal(resGood.ok, true);
  assert.equal(resGood.result.stars, 5);
  assert.ok(s.achievements.includes('lip_five_star'));

  // Daily Challenge deterministic sync + complete + claim
  const dc1 = engine.syncDailyChallenge(s, data, '2026-12-25');
  assert.ok(dc1 && dc1.id && dc1.target > 0);
  s.dailyChallenge.progress = dc1.target;
  s.dailyChallenge.completed = true;
  s.dailyChallenge.totalCompleted = 1;
  const claimed = engine.claimDailyChallenge(s, data, '2026-12-25');
  assert.equal(claimed.ok, true);
  assert.ok(s.achievements.includes('daily_champ'));

  // Rival Clinic Event trigger + resolve
  s.day = 3;
  const ev = engine.maybeTriggerRivalEvent(s, data);
  assert.ok(ev && ev.id);
  const rRes = engine.resolveRivalEvent(s, data, 'honest');
  assert.equal(rRes.ok, true);
  assert.equal(engine.getActiveRivalEvent(s, data), null);
  assert.ok(s.achievements.includes('rival_crusher'));

  // Clinic Decor buy + toggle + buffs + decor_tycoon
  for (const d of engine.getDecorCatalog(data)) {
    assert.equal(engine.buyDecorItem(s, data, d.id).ok, true);
  }
  assert.ok(s.achievements.includes('decor_tycoon'));
  const buffs = engine.getDecorBuffs(s);
  assert.equal(buffs.goldCard, true);
  assert.equal(buffs.extraClients, 1);
  assert.equal(buffs.patienceBonus, 10);
  assert.equal(engine.toggleDecorItem(s, data, 'neon_sign').equipped, false);

  // Save round-trip & legacy compatibility
  const code = exportSaveCode(s);
  assert.ok(code.length < 60000);
  const restored = importSaveCode(code, data).state;
  assert.equal(restored.decor.owned.length, 6);
  assert.equal(restored.rival.wins, 1);
  assert.equal(restored.dailyChallenge.claimed, true);
});
