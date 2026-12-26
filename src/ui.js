/**
 * Locked-Scene UI Controller — Doc, Make It Wild! (หมอ....ทำหน้าให้มันส์หน่อย) v0.1.0
 * Zero innerHTML, zero emojis, >=44px tap targets, >=16px inputs.
 */

import { mountTapGuard } from './tap-guard.js';
import { createCoach } from './coach.js';
import {
  GAME_TITLE,
  GAME_TITLE_EN,
  GAME_VERSION,
  DEFAULT_CLINIC_NAME,
  MAX_CLINIC_NAME_LENGTH,
  normalizeClinicName,
  getClinicName,
  MODES,
  CHRISTMAS_TARGET_COUNT,
  MAX_STAFF,
  createInitialState,
  getActiveBuilding,
  getAllSlots,
  getClientById,
  getGradeSpec,
  getSupplyUnitCost,
  getSupplyModeEffect,
  getSupplyNames,
  computeCoursePitchQuote,
  computeCabinetEstimate,
  isGradeUnlockedForMode,
  buildRoom,
  upgradeRoom,
  canDemolishRoom,
  demolishRoom,
  getStaffMoveTargets,
  moveStaff,
  startConsult,
  getClientFlow,
  getResumableCase,
  getIgnoredReviewCost,
  IGNORED_NOTICE_FINE,
  IGNORED_POST_RISK,
  IGNORED_POST_DAYS,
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
  selectCabinetLoadout,
  resolveCourseDisplayLabel,
  getCostSourceNote,
  resolveResultTitle,
  resolveClientResultTitle,
  getClientFirstReaction,
  resolveRecordSpeaker,
  formatClientLine,
  resolveExcuseLabel,
  MODE_LABELS_TH,
  evaluateAchievements,
  equipClinicTitle,
  getEquippedClinicTitle,
  getAchievementList,
  syncDailyChallenge,
  claimDailyChallenge,
  getActiveRivalEvent,
  resolveRivalEvent,
  getDecorCatalog,
  getEquippedDecorIds,
  getDecorBuffs,
  buyDecorItem,
  toggleDecorItem,
  completeProcedure,
  applyExcuse,
  hireStaff,
  fireStaff,
  getStaffOverview,
  getHireOffer,
  getStaffTraitPerk,
  getStaffExcuseLine,
  getPendingReviewPreview,
  approvePendingReview,
  approveAllGoodPending,
  startFixPendingReview,
  excusePendingReview,
  advanceDay,
  getRoomOccupancy,
  peekNextClient,
  getReviewActionProfile,
  getReviewActionSpecs,
  applyReviewAction,
  ALBUM_GROUPS,
  getAlbumGroup,
  getAlbumView,
  getReviewActionPreview,
  getReviewsOverview,
  getReviewView,
  getRiskGauges,
  getRoomLimit,
  getRoomLevel,
  getRecoveryCut,
  getBoothPerk,
  isRoomAllowedIn,
  unlockBuilding,
} from './engine.js';
import { exportSaveCode, importSaveCode, clearSave } from './save.js';
import { createCloudPanel, cloudStatusText } from './cloud-ui.js';
import { createRaidOnlineClient } from './raid-online.js';
import { ensureRaidState, getRaidsRemainingToday } from './raid-engine.js';
import { createPendingPranksStrip, openRaidHubModal } from './raid-ui.js';
import { createIcon } from './ui-icons.js';
import { createSupplyBoxSvg, createTrickIconSvg } from './supply-svg.js';
import { createFaceSvg, resolveDefectType } from './face-svg.js';
import {
  createConsultBackdropSvg,
  createConsultForegroundSvg,
  resolveConsultPropPositions,
  CONSULT_STAGE_W,
  CONSULT_STAGE_H,
} from './consult-svg.js';
import { resolveClientLook, resolveStaffLook } from './character-gen.js';
import { createClinicRoofSvg, createClinicStreetSvg, createRoomInteriorSvg, createConstructionSlotSvg } from './clinic-svg.js';
import { mountVisitors } from './visitors.js';
import { createTreatmentBackdropSvg, createTreatmentBibSvg } from './treatment-svg.js';
import { LASER_SPOTS, createLaserSpot, createLaserResultFaceSvg, createLaserHeadIconSvg } from './laser-svg.js';
import { createMaskResultFaceSvg, createMaskIconSvg } from './mask-svg.js';
import { createWhitenResultFaceSvg, createWhitenIconSvg } from './whiten-svg.js';
import { createLiftResultFaceSvg, createLiftIconSvg } from './lift-svg.js';
import { createHairResultFaceSvg, createHairIconSvg } from './hair-svg.js';
import { createBrowResultFaceSvg, createBrowIconSvg } from './brow-svg.js';
import { createLipResultFaceSvg, createLipIconSvg } from './lip-svg.js';
import { mountMinigame, getActiveRafCount } from './minigames.js';
import { GUIDE_SECTIONS } from './guide.js';
import {
  acceptRequest,
  getCurrentGoal,
  getGoals,
  getGoalText,
  BOOTH_GOALS, getLastSlotHint, getStairsPlan,
  getPendingRequest,
  getRequestReaction,
  getRequester,
  getVisitor,
  isBragDay,
  remindRequest,
  settleBrand,
  settleGoals,
} from './goals.js';

/** Stock icon of one grade. Laser heads, mask jars, tooth gel and tape have their own packs instead of boxes. */
function createSupplyIcon(gradeId, opts, mode) {
  if (mode === 'mask') return createMaskIconSvg(gradeId, opts);
  if (mode === 'whiten') return createWhitenIconSvg(gradeId, opts);
  if (mode === 'lift') return createLiftIconSvg(gradeId, opts);
  if (mode === 'hair') return createHairIconSvg(gradeId, opts);
  if (mode === 'brow') return createBrowIconSvg(gradeId, opts);
  if (mode === 'lip') return createLipIconSvg(gradeId, opts);
  return mode === 'laser' ? createLaserHeadIconSvg(gradeId, opts) : createSupplyBoxSvg(gradeId, opts);
}

const hasFullBeard = (look) => /beard/.test(String(look?.facialMark || ''));

/** Before/after portrait of a case. Laser, mask and teeth cases have their own result art. */
function createCaseFace(look, opts) {
  const result = opts.mood === 'wild_fail' ? 'fail' : (opts.mood === 'ok' ? 'ok' : 'glow');
  if (opts.procedureMode === 'mask' && opts.mode !== 'before') {
    return createMaskResultFaceSvg(look, { result, compact: Boolean(opts.compact) });
  }
  if (opts.procedureMode === 'whiten' && opts.mode !== 'before') {
    return createWhitenResultFaceSvg(look, { result, compact: Boolean(opts.compact) });
  }
  if (opts.procedureMode === 'lift' && opts.mode !== 'before') {
    return createLiftResultFaceSvg(look, { result, compact: Boolean(opts.compact) });
  }
  if (opts.procedureMode === 'hair' && opts.mode !== 'before') {
    return createHairResultFaceSvg(look, { result, grade: opts.gradeId || 'clinic_std', compact: Boolean(opts.compact) });
  }
  if (opts.procedureMode === 'brow' && opts.mode !== 'before') {
    return createBrowResultFaceSvg(look, result, opts.gradeId || 'clinic_std');
  }
  if (opts.procedureMode === 'lip' && opts.mode !== 'before') {
    return createLipResultFaceSvg(look, result, opts.gradeId || 'clinic_std');
  }
  if (opts.procedureMode !== 'laser') return createFaceSvg(look, opts);
  if (opts.mode === 'before') {
    const svg = createFaceSvg(look, opts);
    LASER_SPOTS.forEach((s, i) => {
      if (!(hasFullBeard(look) && s.id === 'chin')) svg.appendChild(createLaserSpot(s, i));
    });
    return svg;
  }
  return createLaserResultFaceSvg(look, { result, compact: Boolean(opts.compact) });
}

function createLockIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 12 14', width: 11, height: 13, class: 'floor-lock', 'aria-hidden': 'true' })) svg.setAttribute(k, String(v));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M2 6V4.500A4 4 0 0 1 10 4.500V6H10.500Q12 6 12 7.500V12.500Q12 14 10.500 14H1.500Q0 14 0 12.500V7.500Q0 6 1.500 6ZM4 6H8V4.500A2 2 0 0 0 4 4.500Z');
  path.setAttribute('fill', '#A08A6C');
  svg.appendChild(path);
  return svg;
}

function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'text') el.textContent = String(v);
    else if (k === 'disabled') el.disabled = Boolean(v);
    else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      el.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c === null || c === undefined) continue;
    if (typeof c === 'string' || typeof c === 'number') {
      el.appendChild(document.createTextNode(String(c)));
    } else {
      el.appendChild(c);
    }
  }
  return el;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function fmtMoney(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('th-TH')} บ.`;
}

export function createAppUI({ state: initialState, data, audio, onPersist, onCoachEnd, hasSave: initialHasSave = false }) {
  let state = initialState;
  let activeTab = 'clinic'; // 'clinic' | 'cabinet' | 'staff' | 'reviews'
  let hasSave = initialHasSave;
  let scene = 'start'; // 'start' | 'hub' | 'consult' | 'cabinet_prep' | 'minigame' | 'result'
  let consultPitchOpen = false;
  const tapGuard = mountTapGuard(window);
  let shownView = '';
  let selectedCourseId = null;
  let selectedPitchId = 'direct';
  let selectedGradeId = 'clinic_std';
  let selectedTricks = new Set();
  let useMysteryCrate = false;
  let selectedStockMode = 'inject';
  let activeMinigameHandle = null;
  let stopVisitors = null; // running walk-in animation, if any
  let shownCases = null; // slotId -> case drawn last time, to see who came and who left
  let nextClientWalksIn = false;
  let toastTimer = null;
  let headerMenuOpen = false;
  let reviewsView = 'feed'; // 'feed' | 'album'
  let albumGroup = 'all';
  let cloud = null; // set by attachCloud
  let cloudPanel = null;
  let askedCloud = ''; // version of the cloud save the player was already asked about

  const hudEl = document.getElementById('hud');
  const sceneRoot = document.getElementById('scene-root');
  const dockEl = document.getElementById('dock');
  const toastEl = document.getElementById('toast');
  const modalEl = document.getElementById('modal-sheet');
  const coach = createCoach({
    shell: document.getElementById('app'),
    hud: hudEl,
    onTap: () => audio.play('click'),
    onEnd: (how) => {
      if (how === 'skip') showToast('ดูบทสอนอีกครั้งได้ที่ เมนู > คู่มือการเล่น');
      onCoachEnd?.(how);
      if (scene === 'hub') render(); // people may come and ask for rooms now
    },
  });
  modalEl?.addEventListener('close', () => {
    if (!modalEl.open) modalEl.classList.remove('staff-modal'); // a new sheet may already be open
    tapGuard.arm();
    askAboutCloud();
  });

  function persist(info) {
    if (typeof onPersist === 'function') onPersist(state, info);
    cloud?.touch();
  }

  /** The cloud module changed: refresh what shows it, and ask once when two saves differ. */
  function onCloudChange() {
    cloudPanel?.update();
    const line = document.getElementById('start-cloud');
    if (line && cloud) line.textContent = cloudStatusText(cloud.get());
    askAboutCloud();
  }

  function askAboutCloud() {
    const info = cloud?.get();
    if (info?.phase !== 'conflict' || info.busy || askedCloud === info.cloud.updatedAt) return;
    if (modalEl?.open && cloudPanel?.el.isConnected) askedCloud = info.cloud.updatedAt; // already on screen
    if (modalEl?.open || (scene !== 'start' && scene !== 'hub')) return;
    askedCloud = info.cloud.updatedAt;
    openAccountModal();
  }

  /** Puts another save in the game: a cloud save or an imported code. */
  function replaceState(next) {
    cleanupMinigame();
    state = next;
    shownCases = null;
    consultPitchOpen = false;
    headerMenuOpen = false;
    hasSave = true;
    scene = 'hub';
    activeTab = 'clinic';
    persist({ replaced: true });
    modalEl.close();
    render();
    sceneRoot.scrollTop = 0;
  }

  function clearToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (toastEl) {
      toastEl.textContent = '';
      toastEl.hidden = true;
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = String(msg || '');
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
      toastTimer = null;
    }, 2600);
  }

  function cleanupMinigame() {
    if (activeMinigameHandle) {
      try { activeMinigameHandle.destroy(); } catch {}
      activeMinigameHandle = null;
    }
  }

  function cleanupVisitors() {
    const stop = stopVisitors;
    stopVisitors = null;
    if (stop) stop();
  }

  function openModal(title, bodyNodes) {
    if (!modalEl) return;
    clearNode(modalEl);
    const closeBtn = h('button', {
      type: 'button',
      class: 'btn btn-secondary',
      text: 'ปิด',
      onClick: () => modalEl.close(),
    });
    const head = h('div', { class: 'modal-head' }, [
      h('h2', { id: 'modal-title', text: title }),
      closeBtn,
    ]);
    modalEl.append(head, ...bodyNodes);
    if (!modalEl.open) {
      tapGuard.arm();
      modalEl.showModal();
    }
  }

  /* ==================== HUD & DOCK ==================== */

  function renderHud() {
    clearNode(hudEl);
    hudEl.hidden = scene === 'start';
    if (hudEl.hidden) return;
    const topRow = h('div', { class: 'hud-top-row' }, [
      h('div', { class: 'hud-title', text: `วันที่ ${state.day} · สัปดาห์ที่ ${state.week}` }),
      h('div', { class: 'hud-actions' }, [
        h('button', {
          type: 'button',
          class: 'icon-btn paper-press',
          'aria-label': audio.isMuted() ? 'เปิดเสียง' : 'ปิดเสียง',
          onClick: () => { audio.toggleMute(); audio.play('click'); renderHud(); },
        }, [createIcon(audio.isMuted() ? 'soundOff' : 'soundOn', 18)]),
        h('button', {
          type: 'button',
          class: `icon-btn paper-press ${headerMenuOpen ? 'active' : ''}`,
          'data-act': 'toggle-header-menu',
          'aria-label': 'เมนูคลินิก',
          'aria-expanded': headerMenuOpen ? 'true' : 'false',
          onClick: () => {
            audio.play('click');
            headerMenuOpen = !headerMenuOpen;
            renderHud();
          },
        }, [createIcon('menu', 18)]),
      ]),
    ]);

    const statsRow = h('div', { class: 'hud-stats-row' }, [
      h('div', { class: 'stat-chip' }, [
        h('span', { class: 'stat-label', text: 'เงิน' }),
        h('span', { class: 'stat-val', text: Math.round(Number(state.cash) || 0).toLocaleString('th-TH') }),
      ]),
      h('div', { class: 'stat-chip' }, [
        h('span', { class: 'stat-label', text: 'ชื่อเสียง' }),
        h('span', { class: 'stat-val', text: `${Number(state.reputation).toFixed(1)} ดาว` }),
      ]),
      h('div', { class: `stat-chip ${state.pageRisk >= 45 ? 'warn' : ''}` }, [
        h('span', { class: 'stat-label', text: 'เพจแฉ' }),
        h('span', { class: 'stat-val', text: `${state.pageRisk}%` }),
      ]),
      h('div', { class: `stat-chip ${state.inspectRisk >= 35 ? 'warn' : ''}` }, [
        h('span', { class: 'stat-label', text: 'สายตรวจ' }),
        h('span', { class: 'stat-val', text: `${state.inspectRisk}%` }),
      ]),
    ]);

    hudEl.append(topRow, statsRow);

    if (headerMenuOpen) {
      const backdrop = h('div', {
        class: 'header-menu-backdrop',
        onClick: () => {
          headerMenuOpen = false;
          renderHud();
        },
      });
      const popover = h('div', {
        class: 'header-menu-popover',
        role: 'menu',
        'aria-label': 'เมนูเพิ่มเติม',
      }, [
        h('button', {
          type: 'button',
          class: 'header-menu-item paper-press',
          role: 'menuitem',
          'data-menu-item': 'account',
          onClick: () => {
            audio.play('click');
            headerMenuOpen = false;
            renderHud();
            openAccountModal();
          },
        }, [createIcon('account', 18), h('span', { text: 'บัญชีร้าน' })]),
        h('button', {
          type: 'button',
          class: 'header-menu-item paper-press',
          role: 'menuitem',
          'data-menu-item': 'guide',
          onClick: () => {
            audio.play('click');
            headerMenuOpen = false;
            renderHud();
            openGuideModal();
          },
        }, [createIcon('book', 18), h('span', { text: 'คู่มือการเล่น' })]),
        h('button', {
          type: 'button',
          class: 'header-menu-item paper-press',
          role: 'menuitem',
          'data-menu-item': 'settings',
          onClick: () => {
            audio.play('click');
            headerMenuOpen = false;
            renderHud();
            openSettingsModal();
          },
        }, [createIcon('settings', 18), h('span', { text: 'ตั้งค่า/เซฟ' })]),
        h('button', {
          type: 'button',
          class: 'header-menu-item paper-press',
          role: 'menuitem',
          'data-menu-item': 'support',
          onClick: () => {
            audio.play('click');
            headerMenuOpen = false;
            renderHud();
            openSupportModal();
          },
        }, [createIcon('coffee', 18), h('span', { text: 'เลี้ยงกาแฟผู้พัฒนา' })]),
      ]);
      hudEl.append(backdrop, popover);
    }
  }

  function renderDock() {
    clearNode(dockEl);
    const isHub = scene === 'hub';
    dockEl.hidden = !isHub;
    if (sceneRoot) sceneRoot.classList.toggle('no-dock', !isHub);
    if (toastEl) toastEl.classList.toggle('no-dock', !isHub);
    if (!isHub) return;

    const pendingCount = (state.pendingReviews || []).length;
    const unresolvedRev = (state.reviews || []).filter((r) => !r.resolved).length;
    const showCabinetBadge = hasUnreadRepDeal(state) ? 1 : 0;

    const tabs = [
      { id: 'clinic', label: 'ตึกคลินิก', icon: 'clinic', badge: pendingCount > 0 ? pendingCount : 0 },
      { id: 'cabinet', label: 'คลังยา', icon: 'cabinet', badge: showCabinetBadge },
      { id: 'staff', label: 'พนักงาน', icon: 'staff', badge: pendingCount > 0 ? pendingCount : 0 },
      { id: 'reviews', label: 'รีวิว & ผลงาน', icon: 'review', badge: unresolvedRev > 0 ? unresolvedRev : 0 },
    ];

    for (const t of tabs) {
      const btn = h('button', {
        type: 'button',
        class: `dock-btn paper-press ${activeTab === t.id ? 'active' : ''}`,
        'data-tab': t.id,
        onClick: () => {
          audio.play('click');
          cleanupMinigame();
          headerMenuOpen = false;
          scene = 'hub';
          activeTab = t.id;
          if (t.id === 'cabinet' && hasUnreadRepDeal(state)) {
            markRepDealSeen(state);
            persist();
          }
          render();
        },
      }, [
        createIcon(t.icon, 18),
        h('span', { text: t.label }),
        t.badge > 0 ? h('span', { class: 'dock-badge', text: String(t.badge) }) : null,
      ]);
      dockEl.appendChild(btn);
    }
  }

  /* ==================== START SCREEN ==================== */

  function applyClinicName(raw) {
    state.clinicName = normalizeClinicName(raw);
    persist();
  }

  function createClinicNameInput(id) {
    const input = h('input', {
      id,
      class: 'clinic-name-input',
      type: 'text',
      maxlength: String(MAX_CLINIC_NAME_LENGTH),
      placeholder: DEFAULT_CLINIC_NAME,
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      enterkeyhint: 'done',
    });
    input.value = state.clinicName || '';
    return input;
  }

  function renderStartScene() {
    const ideas = data?.buildings?.clinicNameIdeas || [];
    const lightsUnlocked = Boolean(state.lightsUnlocked);
    const input = createClinicNameInput('clinic-name');
    const roofWrap = h('div', { class: 'clinic-roof-wrap' });
    const drawSign = () => {
      clearNode(roofWrap);
      roofWrap.appendChild(createClinicRoofSvg({
        lightsUnlocked,
        clinicName: normalizeClinicName(input.value) || DEFAULT_CLINIC_NAME,
        decor: getEquippedDecorIds(state),
      }));
    };
    input.addEventListener('input', drawSign);
    drawSign();

    const form = h('form', {
      class: 'start-form',
      onSubmit: (ev) => {
        ev.preventDefault();
        audio.play('click');
        hasSave = true;
        applyClinicName(input.value);
        scene = 'hub';
        activeTab = 'clinic';
        render();
        sceneRoot.scrollTop = 0;
        openOpeningSheet();
        askAboutCloud();
      },
    }, [
      h('label', { class: 'start-label', for: 'clinic-name', text: hasSave ? 'ชื่อคลินิกของหมอ' : 'ตั้งชื่อคลินิกของหมอ' }),
      h('div', { class: 'start-name-row' }, [
        input,
        ideas.length ? h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press',
          'data-act': 'suggest-clinic-name',
          text: 'คิดชื่อให้',
          onClick: () => {
            audio.play('click');
            input.value = ideas[(ideas.indexOf(input.value) + 1) % ideas.length];
            drawSign();
          },
        }) : null,
      ]),
      h('div', { class: 'start-hint', text: 'ชื่อนี้จะขึ้นป้ายหน้าตึก เปลี่ยนทีหลังได้ในตั้งค่า' }),
      h('button', {
        type: 'submit',
        class: 'btn btn-primary paper-press start-submit',
        'data-act': 'start-game',
        text: hasSave ? `เล่นต่อ · วันที่ ${state.day}` : 'เปิดคลินิก',
      }),
      cloud && cloud.get().phase !== 'off' ? h('button', {
        id: 'start-cloud',
        type: 'button',
        class: 'btn btn-secondary paper-press start-cloud',
        'data-act': 'open-cloud',
        text: cloudStatusText(cloud.get()),
        onClick: () => {
          audio.play('click');
          openAccountModal();
        },
      }) : null,
    ]);

    sceneRoot.appendChild(h('div', { class: 'start-stage' }, [
      h('div', { class: `start-title-block ${lightsUnlocked ? 'lit' : ''}` }, [
        h('h1', { class: 'start-title', text: GAME_TITLE }),
        h('div', { class: 'start-title-en', text: GAME_TITLE_EN }),
      ]),
      h('div', { class: 'start-building' }, [
        roofWrap,
        h('div', { class: 'start-rooms', 'aria-hidden': 'true' }, ['counter', 'inject_room'].map((room) => h('div', { class: 'start-room' }, [
          createRoomInteriorSvg(room, 1, { entrance: room === 'counter' }),
        ]))),
        h('div', { class: 'clinic-street-wrap' }, [createClinicStreetSvg({ lightsUnlocked, entrance: true, decor: getEquippedDecorIds(state) })]),
      ]),
      form,
    ]));
  }

  /* ==================== SCENE 1: HUB TABS ==================== */

  function renderClinicTab() {
    const building = getActiveBuilding(state);
    const xmasCount = (state.christmasCompletedIds || []).length;
    const xmasLit = Boolean(state.lightsUnlocked) || xmasCount >= CHRISTMAS_TARGET_COUNT;
    const pendingCount = (state.pendingReviews || []).length;

    const shortDistrictLabel = (b) => {
      if (b.id === 'main_clinic') return 'ตึกหลัก';
      return boothLabel(b.id) || b.name;
    };
    const booth = building?.id === 'main_clinic' ? null : boothSpec(building?.id);

    // 1. District switcher bar (3 equal columns fitting 390px cleanly, no horizontal scroll)
    const districtBar = h('div', { class: 'district-bar', role: 'tablist', 'aria-label': 'ย่านคลินิกความงาม' }, (state.buildings || []).map((b) => h('button', {
      type: 'button',
      class: `district-pill paper-press ${b.id === state.activeBuildingId ? 'active' : ''} ${b.unlocked ? '' : 'locked'}`,
      'data-district-id': b.id,
      onClick: () => {
        audio.play('click');
        if (!b.unlocked) {
          openBoothSheet(b.id);
          return;
        }
        if (state.activeBuildingId !== b.id) state.activeFloor = 1;
        state.activeBuildingId = b.id;
        render();
      },
    }, [
      b.unlocked ? createIcon('clinic', 14) : null,
      h('span', { class: 'district-pill-label', text: shortDistrictLabel(b) }),
      b.unlocked ? null : h('span', { class: 'district-soon', text: fmtMoney(boothSpec(b.id)?.unlockCost || 0) }),
    ])));

    // 2. Christmas mission banner (exact 3 dots matching christmasDone / 3, 1-2 lines, no orphan wrap)
    const xmasDots = [];
    for (let i = 0; i < CHRISTMAS_TARGET_COUNT; i += 1) {
      xmasDots.push(h('span', {
        class: `xmas-dot ${i < xmasCount ? 'done' : ''}`,
        'data-xmas-dot': String(i),
      }));
    }

    const xmasBanner = h('div', { class: `xmas-banner ${xmasLit ? 'lit' : ''}` }, [
      h('div', { class: 'xmas-banner-copy' }, [
        createIcon('tree', 16),
        h('span', {
          class: 'xmas-banner-text',
          text: xmasLit
            ? 'คริสต์มาส: ไฟเต็มตึกแล้ว!'
            : 'คริสต์มาส: ครบ 3 เคส เปิดไฟตึก',
        }),
      ]),
      h('div', { class: 'xmas-banner-right' }, [
        h('div', { class: 'xmas-dots', 'aria-label': `ความคืบหน้าคริสต์มาส ${xmasCount} จาก ${CHRISTMAS_TARGET_COUNT}` }, xmasDots),
        h('span', { class: 'xmas-date-tag', text: `25 ธ.ค. · ${xmasCount}/${CHRISTMAS_TARGET_COUNT}` }),
      ]),
    ]);

    // 3. Floor switcher + next day button
    const floors = building?.floors || [];
    const nextFloor = floors.find((f) => !f.unlocked)?.floor;
    const floorBar = h('div', { class: 'floor-bar' }, [
      h('div', { class: 'floor-tabs' }, floors.map((f) => h('button', {
        type: 'button',
        class: `floor-btn paper-press ${state.activeFloor === f.floor ? 'active' : ''} ${f.unlocked ? '' : 'is-locked'} ${f.floor === nextFloor ? 'is-next' : ''}`,
        'aria-label': f.unlocked ? f.label : `${f.label} (ยังไม่เปิด แตะเพื่อสร้างบันได)`,
        onClick: () => {
          audio.play('click');
          if (!f.unlocked) {
            openStairsSheet(f.floor);
            return;
          }
          state.activeFloor = f.floor;
          render();
        },
      }, [h('span', { text: f.floor === nextFloor ? `+ ${f.label}` : f.label }), f.unlocked || f.floor === nextFloor ? null : createLockIcon()]))),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press',
        text: 'ขึ้นวันใหม่',
        onClick: () => {
          audio.play('click');
          startNextDay();
        },
      }),
    ]);

    // 4. Flat 2D Papercut Building Shell wrapping the 2x3 Locked Room Grid
    const activeFloorObj = floors.find((f) => f.floor === state.activeFloor) || floors[0];
    const activeFloorNum = activeFloorObj?.floor || 1;
    const floorBuildCosts = Object.values(data?.buildings?.roomTypes || {})
      .filter((r) => r.buildCost > 0 && (!r.allowedFloors || r.allowedFloors.includes(activeFloorNum)) && isRoomAllowedIn(data, building?.id, r.id))
      .map((r) => r.buildCost);
    const minBuildCost = floorBuildCosts.length > 0 ? Math.min(...floorBuildCosts) : 3000;

    // Bottom-up visual order: slot indices in the save stay untouched (f1_s0, f1_s1 = street row).
    // Slots are chunked into rows of 2, then rows are rendered reversed so the first row
    // (counter + entrance + starter inject room) sits at the bottom right above the sidewalk.
    const grid = h('div', { class: 'room-grid', 'data-render-order': 'bottom-up' });
    const floorSlots = activeFloorObj?.slots || [];
    const occupancy = getRoomOccupancy(state);
    const lookOfClient = (record) => (record ? resolveClientLook(record, data?.clients, data?.archetypes) : null);
    const lookOfStaff = (member) => (member ? resolveStaffLook(member, data?.archetypes, data?.staff?.nameGender) : null);
    const nextLook = lookOfClient(peekNextClient(state, data));
    const flow = getClientFlow(state);
    const unfinished = getResumableCase(state);
    // Someone sits in the lounge while more clients are due today; the last client treated today rests in the recovery room
    const lastCase = (state.album || [])[0];
    const restingGuest = (type) => (type === 'vip_lounge' ? flow.left > 1 : (type === 'recovery_ward' && lastCase?.day === state.day ? lookOfClient(lastCase) : null));
    const slotRows = [];
    for (let i = 0; i < floorSlots.length; i += 2) slotRows.push(floorSlots.slice(i, i + 2));
    const rowTargets = slotRows.map((_, rowIdx) => {
      const isStreetRow = rowIdx === 0;
      return h('div', {
        class: `room-row ${isStreetRow ? 'room-row-street' : 'room-row-ext'}`,
        'data-row-index': String(rowIdx),
        'data-f1-row': isStreetRow && activeFloorNum === 1 ? 'true' : 'false',
      });
    });
    let currentRowEl = null;
    const gridTarget = { appendChild: (node) => currentRowEl.appendChild(node) };

    for (const [slotIdx, slot] of floorSlots.entries()) {
      currentRowEl = rowTargets[Math.floor(slotIdx / 2)];
      const spec = slot.roomType ? data?.buildings?.roomTypes?.[slot.roomType] : null;
      const assignedStaff = (state.staff || []).find((s) => s.slotId === slot.slotId);
      const roomPending = (state.pendingReviews || []).filter((p) => slot.roomType === `${p.mode}_room`);

      if (!spec) {
        gridTarget.appendChild(h('button', {
          type: 'button',
          class: 'room-tile empty blueprint-slot',
          'data-slot-id': slot.slotId,
          'data-slot-empty': 'true',
          onClick: () => {
            audio.play('click');
            openBuildModal(activeFloorNum, slot);
          },
        }, [
          createConstructionSlotSvg(),
          h('div', { class: 'blueprint-overlay' }, [
            h('span', { class: 'blueprint-title', text: '+ สร้างห้อง' }),
            h('span', { class: 'blueprint-price', text: `เริ่ม ${fmtMoney(minBuildCost)}` }),
          ]),
        ]));
      } else {
        const isCounter = slot.roomType === 'counter';
        const room = occupancy[slot.slotId];
        // Treatment rooms show their doctor on duty and the case waiting for a check; other rooms show who works there
        const people = isCounter
          ? { staff: lookOfStaff(assignedStaff) || true, patient: nextLook }
          : (slot.roomType.endsWith('_room')
            ? { staff: lookOfStaff(room?.staff), patient: lookOfClient(room?.item) }
            : { staff: lookOfStaff(assignedStaff), patient: restingGuest(slot.roomType) });
        const interiorSvg = createRoomInteriorSvg(slot.roomType, slot.level, {
          hasQueue: isCounter,
          entrance: isCounter,
          people,
        });
        gridTarget.appendChild(h('button', {
          type: 'button',
          class: `room-tile built ${isCounter ? 'counter' : ''} lv-${slot.level} ${slot.level >= 3 ? 'lv-max' : ''}`,
          'data-slot-id': slot.slotId,
          'data-room-type': slot.roomType,
          'data-room-level': String(slot.level),
          onClick: () => {
            audio.play('click');
            if (isCounter) {
              enterConsultScene();
            } else if (roomPending.length > 0) {
              openPendingReviewModal(room?.item || roomPending[0]);
            } else {
              openRoomDetailModal(activeFloorNum, slot, spec);
            }
          },
        }, [
          interiorSvg,
          h('div', { class: 'room-overlay-top' }, [
            h('span', { class: 'room-tag-name', text: spec.shortName }),
            h('span', { class: `room-tag-lv lv-${slot.level}`, text: `Lv.${slot.level}` }),
          ]),
          (isCounter || roomPending.length > 0 || assignedStaff)
            ? h('div', { class: 'room-overlay-bot' }, [
              isCounter
                ? h('span', {
                  class: 'room-status-chip',
                  text: unfinished ? 'ทำเคสค้าง' : (state.activeConsult ? 'กำลังคุย' : (flow.left > 0 ? `รับได้อีก ${flow.left}` : 'วันนี้ครบแล้ว')),
                })
                : (roomPending.length > 0
                  ? h('span', { class: 'room-bubble room-bubble-cutaway', text: `รอตรวจ ${roomPending.length}` })
                  : null),
              assignedStaff
                ? h('span', { class: 'room-staff-chip', text: assignedStaff.name })
                : null,
            ])
            : null,
        ]));
      }
    }

    // Render rows top (highest extension) to bottom (street row),
    // with each row's compact floor flag tab sitting ABOVE its own row (0px overlap).
    const getRowLabel = (floorNum, rowIdx) => {
      if (rowIdx === 0) return `F${floorNum}`;
      if (floorNum === 1 && !booth) return `ต่อเติม ${rowIdx}`;
      return rowIdx === 1 ? `F${floorNum} · กลาง` : `F${floorNum} · บน`;
    };
    for (let rowIdx = rowTargets.length - 1; rowIdx >= 0; rowIdx -= 1) {
      const isStreetRow = rowIdx === 0;
      const rowLabel = getRowLabel(activeFloorNum, rowIdx);
      grid.appendChild(h('div', {
        class: `room-row-head ${isStreetRow ? 'room-row-head-street' : ''}`,
        'data-row-head': String(rowIdx),
      }, [
        h('span', {
          class: `floor-flag-tab ${isStreetRow ? 'floor-flag-main' : 'floor-flag-ext'}`,
          'data-floor-label': rowLabel,
          ...(isStreetRow ? { 'data-floor-badge': rowLabel } : {}),
          text: rowLabel,
        }),
      ]));
      grid.appendChild(rowTargets[rowIdx]);
    }
    // Plain 5px foundation beam at the sidewalk seam (zero label below F1!)
    grid.appendChild(h('div', {
      class: 'room-foundation-beam',
      'aria-hidden': 'true',
    }));

    const equippedDecor = !booth ? getEquippedDecorIds(state) : [];
    const buildingShell = h('section', {
      class: `clinic-building-shell ${xmasLit ? 'lights-unlocked' : ''}`,
      'aria-label': `${booth ? shortDistrictLabel(building) : 'ตึกคลินิก'} ชั้น ${activeFloorNum}`,
    }, [
      h('div', { class: 'clinic-roof-wrap' }, [
        createClinicRoofSvg({ floorNum: activeFloorNum, lightsUnlocked: xmasLit, xmasCount, clinicName: booth?.signName || getClinicName(state), theme: booth?.theme, decor: equippedDecor }),
      ]),
      h('div', { class: 'clinic-facade-body' }, [
        grid,
      ]),
      h('div', { class: 'clinic-street-wrap' }, [
        createClinicStreetSvg({ lightsUnlocked: xmasLit, entrance: activeFloorNum === 1 && !booth, decor: equippedDecor }),
      ]),
    ]);

    // 5. Single clear primary CTA below the building
    const dayIsFull = !unfinished && !state.activeConsult && flow.left <= 0;
    const ctaRow = h('div', { class: 'row-btns clinic-cta-row' }, [
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press clinic-main-cta',
        'data-act': dayIsFull ? 'next-day' : (unfinished ? 'resume-case' : 'start-consult'),
        onClick: () => {
          if (!dayIsFull) audio.play('click');
          if (dayIsFull) startNextDay();
          else enterConsultScene();
        },
      }, [
        h('span', { text: unfinished
          ? `ทำเคสต่อ · ${shortNameOf(unfinished)}`
          : (state.activeConsult ? `คุยต่อ · ${shortNameOf(state.activeConsult)}` : (dayIsFull ? 'รับครบแล้ว · ขึ้นวันใหม่' : 'รับลูกค้าเข้าคุย')) }),
        unfinished || state.activeConsult ? null : createClientFlowLine(flow, pendingCount > 0),
      ]),
      pendingCount > 0 ? h('button', {
        type: 'button',
        class: 'btn btn-coral paper-press',
        text: `ตรวจงานลูกน้อง (${pendingCount})`,
        onClick: () => {
          audio.play('click');
          openPendingReviewModal(state.pendingReviews[0]);
        },
      }) : null,
    ]);

    const daily = syncDailyChallenge(state, data);
    const activeRival = getActiveRivalEvent(state, data);
    const ownedDecorCount = (state.decor?.owned || []).length;
    const totalDecorCount = getDecorCatalog(data).length || 6;
    const raidState = ensureRaidState(state);
    const raidsLeft = getRaidsRemainingToday(state);
    const raidOnline = createRaidOnlineClient();
    const pendingPranksEl = createPendingPranksStrip({
      state,
      data,
      audio,
      raidOnline,
      persist,
      render,
      showToast,
    });

    const extrasStrip = h('div', { class: 'clinic-extras-strip' }, [
      pendingPranksEl,
      daily ? h('div', { class: `daily-challenge-card ${daily.completed ? 'is-done' : ''}`, 'data-daily-challenge': daily.id }, [
        h('div', { class: 'daily-challenge-info' }, [
          h('div', { class: 'daily-challenge-top' }, [
            h('span', { class: 'daily-pill', text: 'โจทย์รายวัน' }),
            h('strong', { class: 'daily-name', text: daily.name }),
            h('span', { class: 'daily-prog', text: `${daily.progress}/${daily.target}` }),
          ]),
          h('div', { class: 'daily-desc', text: daily.desc }),
        ]),
        daily.completed && !daily.claimed
          ? h('button', {
            type: 'button',
            class: 'btn btn-primary paper-press daily-claim-btn',
            'data-act': 'claim-daily-challenge',
            text: `รับ +${fmtMoney(daily.rewardCash)}`,
            onClick: () => {
              audio.play('coin');
              const r = claimDailyChallenge(state, data);
              if (r.ok) {
                persist();
                render();
                const unlockTxt = r.newlyUnlocked?.length ? ` · ปลดล็อกฉายา "${r.newlyUnlocked[0].title}"!` : '';
                showToast(`รับรางวัลโจทย์รายวัน +${fmtMoney(r.rewardCash)}${unlockTxt}`);
              }
            },
          })
          : h('span', { class: `daily-state-badge ${daily.claimed ? 'is-claimed' : ''}`, text: daily.claimed ? 'รับแล้ว' : `+${fmtMoney(daily.rewardCash)}` }),
      ]) : null,
      h('div', { class: 'clinic-extras-actions' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press decor-open-btn',
          'data-act': 'open-decor-modal',
          text: `แต่งตึก (${ownedDecorCount}/${totalDecorCount})`,
          onClick: () => {
            audio.play('click');
            openDecorModal();
          },
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press raid-open-btn',
          'data-act': 'open-raid-modal',
          text: raidState.pendingPranks.length > 0
            ? `สายลับย่าน (${raidState.pendingPranks.length})`
            : `สายลับย่าน (${raidsLeft}/3)`,
          onClick: () => {
            audio.play('click');
            openRaidHubModal({
              state,
              data,
              audio,
              raidOnline,
              openModal,
              closeModal: () => { if (modalEl?.open) modalEl.close(); },
              persist,
              render,
              showToast,
              openCloudModal: openAccountModal,
            });
          },
        }),
        activeRival ? h('button', {
          type: 'button',
          class: 'btn btn-coral paper-press rival-open-btn',
          'data-act': 'open-rival-modal',
          text: `ศึกข้างบ้าน: ${activeRival.title}`,
          onClick: () => {
            audio.play('click');
            openRivalEventModal(activeRival);
          },
        }) : null,
      ]),
    ]);

    const hubStack = h('div', { class: 'clinic-hub-stack' }, [
      districtBar,
      booth ? createBoothBanner(booth) : xmasBanner,
      createGoalCard(),
      floorBar,
      buildingShell,
      ctaRow,
      extrasStrip,
    ]);
    sceneRoot.append(hubStack);
    playVisitors(buildingShell, occupancy, lookOfClient, nextLook);
  }

  /* ==================== GOALS & ROOM REQUESTS ==================== */

  const boothSpec = (id) => (data?.buildings?.buildings || []).find((b) => b.id === id && b.unlockCost > 0) || null;
  const boothLabel = (id) => ({ unit_2_vip: 'คูหา 2', unit_3_agency: 'คูหา 3' }[id] || '');
  const floorLabel = (buildingId, floor) => [boothLabel(buildingId), `ชั้น ${floor}`].filter(Boolean).join(' ');

  /** What this booth earns right now, on the line where the main clinic shows the Christmas mission. */
  function createBoothBanner(booth) {
    const perk = getBoothPerk(state, booth.id);
    return h('div', { class: `booth-banner is-${booth.theme}`, 'data-booth-perk': booth.id }, [
      createIcon('star', 16),
      h('span', { class: 'booth-banner-text', text: perk.tipPct ? `เคส 4 ดาวขึ้นไป ทิปเพิ่ม ${perk.tipPct}%` : `ลูกค้ามาเพิ่มวันละ ${perk.extraClients} คน` }),
      h('span', { class: 'booth-banner-level', text: `ระดับห้อง ${perk.levels}/${perk.maxLevels}` }),
    ]);
  }

  /** Tapping a booth that is not bought yet: what it is, what it gives, and one button that opens it. */
  function openBoothSheet(id) {
    const spec = boothSpec(id);
    if (!spec) return;
    const short = Math.max(0, spec.unlockCost - state.cash);
    openStaffSheet(`เปิด${boothLabel(id)}`, [h('div', { class: 'story-sheet', 'data-booth-sheet': id }, [
      h('div', { class: 'booth-pic' }, [createClinicRoofSvg({ clinicName: spec.signName, theme: spec.theme })]),
      h('div', { class: 'story-goal' }, [createIcon('clinic', 18), h('span', { text: 'ได้ 2 ชั้น 12 ช่องห้อง ใช้ได้เลย ไม่ต้องสร้างบันได' })]),
      h('div', { class: 'staff-desc', text: spec.perk }),
      short ? h('div', { class: 'stairs-short', text: shortOf(short) }) : null,
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press story-go',
        'data-act': 'open-booth',
        disabled: short > 0,
        text: `เปิดเลย ${fmtMoney(spec.unlockCost)}`,
        onClick: () => {
          const res = unlockBuilding(state, data, id);
          modalEl.close();
          if (!res.ok) { audio.play('deny'); showToast('เปิดคูหานี้ไม่ได้'); return; }
          audio.play('fanfare');
          persist();
          showToast(`${boothLabel(id)}เปิดแล้ว แตะช่องว่างสร้างห้องแรกได้เลย`);
          render();
        },
      }),
    ])]);
  }

  // Goals and requests that are about stairs, and the floor they open
  const STAIRS_TO = Object.freeze({ floor_2: 2, floor_3: 3, stairs_f2: 2, stairs_f3: 3 });

  const shortOf = (amount) => String(data?.goals?.short || '').replace('{amount}', amount.toLocaleString('th-TH'));

  /** What to do next, and under it the person who asks or waits for a room. */
  function createGoalCard() {
    const goal = getCurrentGoal(state, data);
    const pending = getPendingRequest(state, data);
    const visitor = coach.isDone() ? getVisitor(state, data) : null;
    const brag = isBragDay(state) ? data?.goals?.brand : null;
    if (!goal && !pending && !visitor && !brag) return null;

    const goalRow = goal ? h('button', {
      type: 'button',
      class: 'goal-row paper-press',
      'data-goal': goal.id,
      onClick: () => { audio.play('click'); openGoalsSheet(); },
    }, [
      createIcon('star', 16),
      h('span', { class: 'goal-copy' }, [
        h('span', { class: 'goal-label', text: goal.label }),
        goal.short || goal.why ? h('span', { class: `goal-why ${goal.short ? 'is-short' : ''}`, text: goal.short ? shortOf(goal.short) : goal.why }) : null,
      ]),
      h('span', { class: 'goal-step', text: goal.why ? `เป้าหมาย ${goal.step}/${goal.steps}` : `${goal.now}/${goal.target}` }),
    ]) : null;

    let askRow = null;
    const request = visitor || pending?.request;
    if (request) {
      const { record } = getRequester(state, data, request);
      let line = 'มีลูกค้าแวะมาขอห้อง';
      let sub = shortNameOf(record);
      if (pending) {
        line = pending.built ? request.built : request.label;
        sub = pending.short ? shortOf(pending.short) : '';
        if (pending.nudging && !pending.built) sub = `“${formatClientLine(data, record, request.nudge)}”`;
      }
      const body = [
        h('span', { class: 'goal-face' }, [createFaceSvg(resolveClientLook(record, data?.clients, data?.archetypes), { mode: 'consult', expression: 'neutral', compact: true })]),
        h('span', { class: 'goal-copy' }, [
          h('span', { class: 'goal-label', text: line }),
          sub ? h('span', { class: `goal-why ${pending?.short && !pending.nudging ? 'is-short' : ''}`, text: sub }) : null,
        ]),
      ];
      askRow = visitor
        ? h('button', {
          type: 'button',
          class: 'goal-row goal-ask is-new paper-press',
          'data-act': 'open-request',
          'data-request': request.id,
          onClick: () => { audio.play('talk', { seed: record.lookSeed }); openRequestSheet(request, record); },
        }, [...body, h('span', { class: 'goal-talk', text: 'คุย' })])
        : STAIRS_TO[request.id] && !pending.built
          ? h('button', {
            type: 'button',
            class: 'goal-row goal-ask paper-press',
            'data-request': request.id,
            onClick: () => { audio.play('click'); openStairsSheet(STAIRS_TO[request.id]); },
          }, [...body, h('span', { class: 'goal-talk is-build', text: 'สร้าง' })])
          : h('div', { class: `goal-row goal-ask ${pending.built ? 'is-built' : ''}`, 'data-request': request.id }, body);
    }
    const bragRow = brag ? h('button', {
      type: 'button',
      class: 'goal-row brand-row paper-press',
      'data-act': 'open-brand',
      onClick: () => { audio.play('click'); openBrandReveal(); },
    }, [
      createIcon('glasses', 20),
      h('span', { class: 'goal-copy' }, [
        h('span', { class: 'goal-label', text: brag.badge }),
        h('span', { class: 'goal-why', text: brag.badgeSub }),
      ]),
      h('span', { class: 'goal-step', text: brag.badgeStep }),
    ]) : null;
    return h('section', { class: 'goal-card', 'aria-label': 'เป้าหมายของร้าน' }, [bragRow, goalRow, askRow]);
  }

  /** Ticks what the player just reached. The third floor gets its own sheet, the rest a short line. */
  function announceGoals() {
    const fresh = settleGoals(state);
    if (!fresh.length) return;
    persist();
    showToast(getGoalText(data, fresh[fresh.length - 1]));
    if (!fresh.includes('floor_3')) return;
    const { title, text, button } = data.goals.finale;
    audio.play('fanfare');
    openStaffSheet(title, [storySheet([h('p', { class: 'story-text', text })], button)]);
  }

  function storySheet(nodes, button) {
    return h('div', { class: 'story-sheet' }, [
      ...nodes,
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press story-go',
        'data-act': 'story-go',
        text: button,
        onClick: () => { audio.play('click'); modalEl.close(); },
      }),
    ]);
  }

  const brandBanner = (text) => h('div', { class: 'brand-banner' }, [
    h('span', { class: 'brand-badge' }, [createIcon('glasses', 58)]),
    h('strong', { text }),
  ]);

  /** Breaking news: the brand answered our message. The amount is on the next sheet. */
  function openBrandNews() {
    const { news } = data.goals.brand;
    audio.play('fanfare');
    openStaffSheet(news.title, [h('div', { class: 'story-sheet brand-sheet' }, [
      brandBanner(news.head),
      h('p', { class: 'story-text brand-center', text: news.text }),
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press story-go',
        'data-act': 'brand-open',
        text: news.button,
        onClick: () => { audio.play('meh'); tapGuard.arm(); openBrandReveal(); },
      }),
    ])]);
  }

  function openBrandReveal() {
    const { reveal } = data.goals.brand;
    openStaffSheet(reveal.title, [h('div', { class: 'story-sheet brand-sheet' }, [
      brandBanner(reveal.quote),
      h('p', { class: 'story-text brand-center', text: reveal.text }),
      h('div', { class: 'brand-rewards' }, reveal.rewards.map(([label, value]) => h('div', { class: 'brand-reward' }, [
        h('span', { text: label }),
        h('strong', { text: value }),
      ]))),
      h('p', { class: 'brand-effect', text: reveal.effect }),
      ...reveal.choices.map((c, i) => h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press request-choice',
        'data-brand-choice': String(i),
        text: c.say,
        onClick: () => {
          audio.play('click');
          tapGuard.arm();
          openStaffSheet(reveal.title, [storySheet([
            h('div', { class: 'request-said', text: c.say }),
            h('div', { class: 'result-speech-bubble', 'data-brand-reply': '', text: c.reply }),
          ], reveal.close)]);
        },
      })),
      h('p', { class: 'brand-note', text: reveal.note }),
    ])]);
  }

  function openOpeningSheet() {
    if (!data?.goals || state.story.intro || state.stats.casesDone > 0) return;
    state.story.intro = true;
    persist();
    const { title, text, goal, button } = data.goals.opening;
    openStaffSheet(title, [storySheet([
      h('p', { class: 'story-text', text }),
      h('div', { class: 'story-goal' }, [createIcon('star', 18), h('span', { text: goal })]),
    ], button)]);
  }

  function openGoalsSheet() {
    openStaffSheet('เป้าหมายของร้าน', [h('div', { class: 'story-sheet' }, getGoals(state, data).map((g) => h('div', { class: `goal-item ${g.done ? 'is-done' : ''}` }, [
      h('span', { class: 'goal-tick' }, [g.done ? createIcon('check', 14) : null]),
      h('span', { class: 'goal-copy' }, [
        h('span', { class: 'goal-label', text: g.label }),
        g.done || g.why ? h('span', { class: 'goal-why', text: g.done ? g.doneText : g.why }) : null,
      ]),
      g.done || g.target < 2 ? null : h('span', { class: 'goal-step', text: `${g.now}/${g.target}` }),
      !g.done && STAIRS_TO[g.id] ? h('button', {
        type: 'button',
        class: 'btn btn-secondary goal-build paper-press',
        'data-goal-build': g.id,
        text: 'ไปสร้าง',
        onClick: () => { audio.play('click'); openStairsSheet(STAIRS_TO[g.id]); },
      }) : null,
      !g.done && BOOTH_GOALS[g.id] ? h('button', {
        type: 'button',
        class: 'btn btn-secondary goal-build paper-press',
        'data-goal-build': g.id,
        text: 'ดูคูหา',
        onClick: () => { audio.play('click'); openBoothSheet(BOOTH_GOALS[g.id]); },
      }) : null,
    ])))]);
  }

  /** Someone asks for a room. Both answers lead to the same request, they only change the reply. */
  function openRequestSheet(request, record) {
    const room = data?.buildings?.roomTypes?.[request.id];
    const face = h('div', { class: 'request-top' }, [
      h('div', { class: 'request-face' }, [createFaceSvg(resolveClientLook(record, data?.clients, data?.archetypes), { mode: 'consult', expression: 'neutral' })]),
      h('div', { class: 'request-who' }, [
        h('div', { class: 'staff-name', text: shortNameOf(record) }),
        h('div', { class: 'staff-desc', text: record.roleLabel }),
      ]),
    ]);
    const says = (line) => h('div', { class: 'result-speech-bubble', 'data-request-line': '', text: `“${formatClientLine(data, record, line)}”` });
    openStaffSheet('ลูกค้าแวะมาขอห้อง', [h('div', { class: 'story-sheet' }, [
      face,
      says(request.ask),
      ...request.choices.map((c, i) => h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press request-choice',
        'data-request-choice': String(i),
        text: c.say,
        onClick: () => {
          if (!acceptRequest(state, data, request.id)) { modalEl.close(); return; }
          audio.play('talk', { seed: record.lookSeed });
          tapGuard.arm();
          persist();
          render();
          openStaffSheet('ลูกค้าแวะมาขอห้อง', [storySheet([
            face,
            h('div', { class: 'request-said', text: c.say }),
            says(c.reply),
            h('div', { class: 'story-goal' }, [createIcon('clinic', 18), h('span', { text: `${request.label} · ${fmtMoney(room?.buildCost)}` })]),
          ], 'รับทราบ')]);
        },
      })),
    ])]);
  }

  function startNextDay() {
    const res = advanceDay(state, data);
    remindRequest(state);
    const brandWrote = Boolean(data?.goals?.brand) && coach.isDone() && settleBrand(state);
    audio.play('newDay');
    nextClientWalksIn = true;
    tapGuard.arm();
    persist();
    let msg = `เช้าวันที่ ${res.day}`;
    if (res.newPendingCount > 0) msg += ` · ลูกน้องส่งงานรอตรวจ ${res.newPendingCount} เคส`;
    if (res.triggeredBacklashCount > 0) msg += ` · มีรีวิวแฉย้อนหลัง ${res.triggeredBacklashCount} เคส!`;
    if (res.claimPaid > 0) msg += ` · ลูกค้าเคลมเงินคืน ${fmtMoney(res.claimPaid)}`;
    if (res.finePaid > 0) msg += ` · ไม่ตอบใบเตือน โดนปรับ ${fmtMoney(res.finePaid)}`;
    if (res.ignoredPageRisk > 0) msg += ` · โพสต์ที่ไม่ตอบดันเพจแฉ +${res.ignoredPageRisk}%`;
    if (res.autoQuitStaff.length > 0) msg += ` · เงินไม่พอจ่ายค่าแรง พนักงานออก ${res.autoQuitStaff.length} คน`;
    if (state.story.brand && state.story.brand === state.day - 1) msg += ` · ${data?.goals?.brand?.after || ''}`;
    showToast(msg);
    render();
    if (brandWrote) {
      modalEl?.addEventListener('close', () => showToast(msg), { once: true }); // the sheet covers the morning news
      openBrandNews();
    } else if (res.rivalEvent) {
      openRivalEventModal(res.rivalEvent);
    }
    cloud?.onNewDay();
    askAboutCloud();
  }

  const shortNameOf = (record) => String(record?.displayName || getClientById(data, record?.clientId)?.name || 'ลูกค้า').split('·')[0].trim();

  /** Back into a paid case that was left half way. The mini game starts over, the price and supply stay. */
  function resumeCase() {
    cleanupMinigame();
    clearToast();
    scene = state.activeCase.loadout ? 'minigame' : 'cabinet_prep';
    render();
  }

  /** Second line of the main button: how many clients are left today and what decides the number. */
  function createClientFlowLine(flow, short) {
    let why = '';
    if (flow.lostToPage > 0) why = `เพจแฉไล่ไป ${flow.lostToPage}`;
    else if (flow.loungeClients > 0 && flow.extraClients > 0) why = `เอเจนซี่ ${flow.extraClients} เลานจ์ ${flow.loungeClients}`;
    else if (flow.loungeClients > 0) why = `เลานจ์รับเพิ่ม ${flow.loungeClients}`;
    else if (flow.extraClients > 0) why = `เอเจนซี่พามา ${flow.extraClients}`;
    else if (flow.walkIns < 7) why = 'ชื่อเสียงขึ้น คนมาเพิ่ม';
    const count = flow.left > 0 ? `เหลือ ${flow.left} จาก ${flow.limit} คน` : `วันนี้ครบ ${flow.limit} คน`;
    return h('span', { class: 'client-flow-line', 'data-client-flow': `${flow.left}/${flow.limit}`, text: short || !why ? count : `${count} · ${why}` });
  }

  /** Compares the rooms with the last time they were drawn: finished cases walk out, new cases walk in. */
  function playVisitors(shell, occupancy, lookOfClient, nextLook) {
    const before = shownCases;
    shownCases = {};
    for (const [slotId, room] of Object.entries(occupancy)) if (room.item) shownCases[slotId] = room.item;
    const newDay = nextClientWalksIn;
    const waiting = newDay && !state.activeConsult;
    nextClientWalksIn = false;
    const still = new Set((state.pendingReviews || []).map((p) => p.id));
    const wasShown = new Set(Object.values(before || {}).map((p) => p.id));
    const colors = { inject: '#69C7AE', incision: '#8FB1F0', surgery: '#5CC3E0', laser: '#B9A6E6', mask: '#C2D67E', whiten: '#E3C3A8', lift: '#EE9C93', hair: '#78B986' };
    const visit = (kind, slotId, item) => ({ kind, slotId, look: lookOfClient(item), color: colors[item.mode], label: MODE_LABELS_TH[item.mode] });
    const visits = [];
    if (before) {
      for (const [slotId, item] of Object.entries(before)) if (!still.has(item.id)) visits.push(visit('leave', slotId, item));
      for (const [slotId, item] of Object.entries(shownCases)) if (!wasShown.has(item.id) && item.day === state.day && newDay) visits.push(visit('arrive', slotId, item));
    }
    const room = waiting ? 3 : 4;
    const list = visits.slice(0, room);
    if (waiting && nextLook) list.push({ kind: 'wait', look: nextLook, color: '#DF745C', label: 'รอคุณหมอ' });
    stopVisitors = mountVisitors(shell, list, { onDone: () => { stopVisitors = null; } });
  }

  function renderCabinetTab() {
    const modeName = (m) => data?.treatments?.modes?.[m]?.label || MODE_LABELS_TH[m] || 'หัตถการ';
    const overview = getStockOverview(state);
    const offer = getRepDealOffer(state, data);
    const mode = selectedStockMode;
    const roomLevel = overview.byMode[mode].roomLevel;

    // Re-rendering empties the scroller, so keep the thumb position after every purchase
    const rerenderInPlace = () => {
      const top = sceneRoot.scrollTop;
      render();
      sceneRoot.scrollTop = top;
    };

    const head = h('div', { class: 'stock-head' }, [
      h('div', { class: 'stock-head-row' }, [
        h('h2', { class: 'stock-title', text: 'คลังยา & สั่งซื้อของ' }),
        h('span', { class: 'stock-total-pill', 'data-stock-total': String(overview.total), text: `สต็อกรวม ${overview.total} ชิ้น` }),
      ]),
      h('div', { class: 'stock-head-note', text: 'ซื้อหักเงินสดทันที · ตอนทำเคสตัดสต็อก' }),
    ]);

    let dealCard;
    if (!offer) {
      dealCard = h('div', { class: 'stock-deal-done', 'data-rep-deal': 'none', text: 'วันนี้ไม่มีดีลเซลล์ยา · รอดีลใหม่ตอนขึ้นวันใหม่' });
    } else if (offer.bought) {
      const gained = offer.mystery
        ? `ได้กล่องลังปริศนา +${offer.qty} กล่อง (โหมด${modeName(offer.mode)})`
        : `เติม${offer.gradeLabel} +${offer.qty} ชุด (โหมด${modeName(offer.mode)})`;
      dealCard = h('div', { class: 'stock-deal-done', 'data-rep-deal': 'done' }, [
        h('div', { class: 'stock-deal-done-title', text: 'รับดีลวันนี้แล้ว · รอดีลใหม่ตอนขึ้นวันใหม่' }),
        h('div', { class: 'stock-deal-done-sub', text: gained }),
      ]);
    } else {
      dealCard = h('div', { class: `stock-deal-card ${offer.risky ? 'is-risky' : ''}`, 'data-rep-deal': 'open' }, [
        h('div', { class: 'stock-deal-top' }, [
          h('div', { class: 'stock-deal-icon' }, [
            createSupplyIcon(offer.gradeId || 'grey_import', { size: 48 }, offer.mode),
            offer.mystery ? h('span', { class: 'stock-deal-mystery', 'aria-hidden': 'true', text: '?' }) : null,
          ]),
          h('div', { class: 'stock-deal-info' }, [
            h('div', { class: 'stock-deal-title', text: offer.title }),
            h('div', { class: 'stock-deal-rep', text: offer.repName }),
          ]),
        ]),
        h('div', { class: 'stock-deal-chips' }, [
          h('span', { class: 'stock-chip', text: `${offer.gradeLabel} +${offer.qty} ชุด` }),
          h('span', { class: 'stock-chip', text: `โหมด${modeName(offer.mode)}${offer.roomLevel > 0 ? '' : ' · ยังไม่มีห้อง'}` }),
          h('span', { class: `stock-chip ${offer.risky ? 'is-risk' : 'is-safe'}`, text: offer.riskLabel }),
        ]),
        h('div', { class: 'stock-deal-buy' }, [
          h('div', { class: 'stock-deal-price-col' }, [
            h('div', { class: 'stock-deal-price', text: `เหมา ${fmtMoney(offer.price)}` }),
            h('div', {
              class: 'stock-deal-compare',
              text: offer.mystery
                ? `มูลค่าของข้างใน ${offer.regularMin.toLocaleString('th-TH')}–${fmtMoney(offer.regularMax)}`
                : `ปกติ ${fmtMoney(offer.regularMax)}${offer.discountPct > 0 ? ` · ลด ${offer.discountPct}%` : ''}`,
            }),
          ]),
          h('button', {
            type: 'button',
            class: 'stock-deal-btn paper-press',
            'data-act': 'buy-rep-deal',
            disabled: !offer.affordable,
            text: offer.affordable ? 'รับดีลนี้' : `เงินขาด ${fmtMoney(offer.shortBy)}`,
            onClick: () => {
              const r = buyRepDeal(state, data, offer.id);
              if (!r.ok) { showToast('รับดีลนี้ไม่ได้แล้ว'); return; }
              audio.play('coin');
              selectedStockMode = offer.mode;
              persist();
              rerenderInPlace();
            },
          }),
        ]),
      ]);
    }

    const modeTabs = h('div', { class: 'stock-mode-tabs', role: 'group', 'aria-label': 'เลือกโหมดสต็อก' }, MODES.map((m) => {
      const info = overview.byMode[m];
      return h('button', {
        type: 'button',
        class: `stock-mode-btn paper-press ${m === mode ? 'active' : ''}`,
        'data-stock-mode': m,
        'aria-pressed': m === mode ? 'true' : 'false',
        onClick: () => {
          if (m === selectedStockMode) return;
          audio.play('click');
          selectedStockMode = m;
          rerenderInPlace();
        },
      }, [
        h('span', { class: 'stock-mode-name', text: modeName(m) }),
        h('span', { class: 'stock-mode-room', text: info.roomLevel > 0 ? `ห้อง Lv.${info.roomLevel}` : 'ยังไม่สร้าง' }),
        info.isLow && (info.roomLevel > 0 || info.total > 0) ? h('span', {
          class: 'stock-low-chip',
          'data-stock-low': m,
          'aria-label': `ของแท้มาตรฐานใกล้หมด เหลือ ${info.stdQty}`,
          text: info.stdQty > 0 ? 'ใกล้หมด' : 'หมด',
        }) : null,
      ]);
    }));

    const roomNotice = roomLevel > 0 ? null : h('div', { class: 'stock-room-notice', 'data-room-notice': mode }, [
      h('div', { text: 'ยังไม่มีห้องโหมดนี้ — สร้างเพิ่มได้ที่หน้าตึกคลินิก' }),
      h('div', { class: 'stock-room-notice-sub', text: 'สั่งของมาเก็บไว้ก่อนได้' }),
    ]);

    const grid = h('div', { class: 'stock-grid', 'data-stock-grid': mode }, (data?.supplies?.grades || []).map((g) => {
      const qty = state.stock?.[mode]?.[g.id] || 0;
      const unlocked = isGradeUnlockedForMode(state, data, mode, g.id);
      const price = getSupplyUnitCost(data, mode, g.id, false);
      const isLow = g.id === 'clinic_std' && overview.byMode[mode].isLow;

      const buyBtn = (count) => {
        const cost = price * count;
        const affordable = state.cash >= cost;
        return h('button', {
          type: 'button',
          class: `stock-buy-btn paper-press ${count > 1 ? 'is-bulk' : ''}`,
          'data-buy-qty': String(count),
          'aria-label': `ซื้อ${getSupplyNames(g, mode).shortName} ${count} ชุด ${fmtMoney(cost)}${affordable ? '' : ' เงินไม่พอ'}`,
          disabled: !affordable,
          onClick: () => {
            const r = buySupply(state, data, mode, g.id, count, false);
            if (!r.ok) { showToast('สั่งซื้อของชิ้นนี้ไม่ได้'); return; }
            audio.play('coin');
            persist();
            rerenderInPlace();
          },
        }, [
          h('span', { class: 'stock-buy-qty', text: `ซื้อ +${count}` }),
          h('span', { class: 'stock-buy-cost', text: affordable ? fmtMoney(cost) : 'เงินไม่พอ' }),
        ]);
      };

      return h('div', { class: `stock-card ${unlocked ? '' : 'is-locked'}`, 'data-stock-grade': g.id }, [
        h('div', { class: 'stock-card-head' }, [
          h('div', { class: 'stock-card-icon' }, [createSupplyIcon(g.id, { size: 42, locked: !unlocked }, mode)]),
          h('div', { class: 'stock-card-info' }, [
            h('div', { class: 'stock-card-name', text: getSupplyNames(g, mode).shortName }),
            h('div', { class: 'stock-card-meta' }, [
              h('span', { class: `stock-qty-chip ${isLow ? 'is-low' : (qty <= 0 ? 'is-empty' : '')}`, 'data-stock-qty': String(qty), text: `มี ${qty}` }),
              h('span', { class: 'stock-unit-price', text: `${fmtMoney(price)}/ชุด` }),
            ]),
          ]),
        ]),
        h('div', { class: 'stock-card-effect' }, effectLines(getSupplyModeEffect(g, mode))),
        unlocked
          ? h('div', { class: 'stock-buy-row' }, [buyBtn(1), buyBtn(3)])
          : h('button', { type: 'button', class: 'stock-buy-btn is-lock', disabled: true, text: `ล็อก · ต้องมีห้อง Lv.${g.requiresRoomLv}` }),
      ]);
    }));

    const crates = (state.mysteryCrates || []).filter((c) => c.mode === mode).length;
    const crateNote = crates > 0 ? h('div', { class: 'stock-crate-note', 'data-mystery-count': String(crates) }, [
      h('span', { text: `กล่องลังปริศนา ${crates} กล่อง` }),
      h('span', { class: 'stock-crate-sub', text: 'เปิดได้ตอนหยิบของก่อนลงมือ' }),
    ]) : null;

    const stack = h('div', { class: 'stock-stack' }, [head, dealCard, modeTabs, roomNotice, grid, crateNote]);
    sceneRoot.append(stack);
  }

  function renderStaffTab() {
    const overview = getStaffOverview(state);
    const pending = state.pendingReviews || [];
    const team = state.staff || [];

    // Re-rendering empties the scroller, so keep the thumb position after every action
    const rerenderInPlace = (anchorSelector = null) => {
      const topOf = () => (anchorSelector ? sceneRoot.querySelector(anchorSelector)?.getBoundingClientRect().top : undefined);
      const scrollTop = sceneRoot.scrollTop;
      const before = topOf();
      render();
      sceneRoot.scrollTop = scrollTop;
      const after = topOf();
      if (before !== undefined && after !== undefined) sceneRoot.scrollTop = scrollTop + after - before;
    };

    const head = h('div', { class: 'staff-head' }, [
      h('h2', { class: 'staff-title', text: 'ทีมงาน & ถาดรอตรวจ' }),
      h('div', { class: 'staff-head-chips' }, [
        h('span', { class: 'staff-chip', 'data-staff-count': String(overview.count), text: `พนักงาน ${overview.count}/${MAX_STAFF} คน` }),
        h('span', { class: 'staff-chip', 'data-staff-wages': String(overview.weeklyWages), text: `ค่าจ้าง ${fmtMoney(overview.weeklyWages)}/สัปดาห์` }),
        h('span', {
          class: `staff-chip ${overview.pendingCount > 0 ? 'is-alert' : ''}`,
          'data-staff-pending': String(overview.pendingCount),
          text: `รอตรวจ ${overview.pendingCount} เคส`,
        }),
      ]),
    ]);

    const renderPendingCard = (p) => {
      const mode = MODES.includes(p.mode) ? p.mode : 'inject';
      const stars = Number(p.stars) || 0;
      const tone = stars >= 4 ? 'high' : (stars === 3 ? 'mid' : 'low');
      return h('article', { class: 'triage-card', 'data-pending-id': p.id }, [
        h('div', { class: 'triage-card-top' }, [
          h('div', { class: 'triage-client-face', 'data-client-face': p.clientId || '' }, [createPendingFace(p, 'after')]),
          h('div', { class: 'triage-card-info' }, [
            h('div', { class: 'triage-name-row' }, [
              h('span', { class: 'triage-name', text: p.displayName || p.clientName || 'ลูกค้าคลินิก' }),
              h('span', { class: `triage-stamp is-${tone}`, text: tone === 'high' ? 'งานเนียน' : (tone === 'mid' ? 'พอไหว' : 'งานพลาด') }),
            ]),
            h('div', { class: 'triage-stars-row' }, [
              createPaperStarsSvg(stars),
              h('span', { class: 'triage-score', text: `${stars} ดาว · ${p.score} คะแนน` }),
            ]),
            h('div', { class: 'triage-line', text: resolveCourseDisplayLabel(data, { courseId: p.courseId, courseName: p.courseName, mode }) }),
            h('div', { class: 'triage-line triage-supply', 'data-supply-grade': p.usedGradeId || 'clinic_std' }, [
              createSupplyIcon(p.usedGradeId || 'clinic_std', { size: 22 }, mode),
              h('span', { text: `ใช้${getSupplyNames(getGradeSpec(data, p.usedGradeId), mode).shortName}` }),
            ]),
          ]),
        ]),
        h('div', { class: 'triage-excuse' }, [
          h('span', { class: 'triage-excuse-by', text: `${p.staffName}: ` }),
          h('span', { text: getStaffExcuseLine(data, p) }),
        ]),
        h('button', {
          type: 'button',
          class: 'staff-btn is-go triage-open-btn paper-press',
          'data-act': 'open-triage',
          text: 'ตรวจเคสนี้',
          onClick: () => { audio.play('click'); openPendingReviewModal(p); },
        }),
      ]);
    };

    const tray = pending.length === 0
      ? h('div', { class: 'triage-empty', 'data-triage-tray': 'empty', text: 'ถาดรอตรวจว่าง · เคสที่ลูกน้องทำจะเข้าที่นี่' })
      : h('section', { class: 'triage-tray', 'data-triage-tray': 'open' }, [
        h('div', { class: 'triage-tray-head' }, [
          h('h3', { class: 'staff-section-title', text: `ถาดรอตรวจ ${pending.length} เคส` }),
          overview.goodPendingCount > 0 ? h('button', {
            type: 'button',
            class: 'staff-btn is-soft paper-press',
            'data-act': 'approve-good',
            text: `ปล่อยผ่านงานเนียน (${overview.goodPendingCount})`,
            onClick: () => {
              const r = approveAllGoodPending(state, data);
              audio.play('coin');
              persist();
              showToast(`ปล่อยผ่านงานเนียน ${r.count} เคส รับกำไรรวม ${fmtMoney(r.totalProfit)}`);
              rerenderInPlace();
            },
          }) : null,
        ]),
        ...pending.map(renderPendingCard),
      ]);

    const roomLabel = (roomType) => data?.buildings?.roomTypes?.[roomType]?.shortName || 'คลินิก';
    const roleOf = (roleId) => (data?.staff?.roles || []).find((r) => r.id === roleId);

    const teamSection = h('section', { class: 'staff-section', 'data-staff-section': 'team' }, [
      h('h3', { class: 'staff-section-title', text: 'ทีมงานปัจจุบัน' }),
      team.length === 0
        ? h('div', { class: 'staff-empty', text: 'ยังไม่มีพนักงาน ตอนนี้หมอทำเองทุกอย่างคนเดียว' })
        : null,
      ...team.map((s) => {
        const role = roleOf(s.roleId);
        const perk = getStaffTraitPerk(data, s);
        return h('article', { class: 'staff-card', 'data-staff-id': s.id }, [
          h('div', { class: 'staff-card-top' }, [
            h('div', { class: 'staff-face', 'data-staff-face': s.id }, [createStaffFace(s)]),
            h('div', { class: 'staff-card-info' }, [
              h('div', { class: 'staff-name-row' }, [
                h('span', { class: 'staff-name', text: s.name }),
                h('span', { class: 'staff-chip is-trait', text: `นิสัย ${s.traitName}` }),
              ]),
              h('div', { class: 'staff-role', text: `${s.roleName} · ประจำ${roomLabel(s.roomType)}` }),
              h('div', { class: 'staff-desc' }, staffTextNodes(role?.effect || 'ช่วยงานในคลินิก')),
              perk ? h('div', { class: 'staff-perk', text: perk }) : null,
            ]),
          ]),
          h('div', { class: 'staff-card-foot' }, [
            h('span', { class: 'staff-wage', text: `ค่าจ้าง ${fmtMoney(s.weeklyWage)}/สัปดาห์` }),
            h('div', { class: 'staff-foot-btns' }, [
              getStaffMoveTargets(state, data, s.id).length ? h('button', {
                type: 'button',
                class: 'staff-btn is-soft paper-press',
                'data-act': 'move-staff',
                'aria-label': `ย้ายห้อง ${s.name}`,
                text: 'ย้ายห้อง',
                onClick: () => { audio.play('click'); openMoveStaffModal(s, () => rerenderInPlace()); },
              }) : null,
              h('button', {
                type: 'button',
                class: 'staff-btn is-quiet paper-press',
                'data-act': 'fire-staff',
                'aria-label': `เลิกจ้าง ${s.name}`,
                text: 'เลิกจ้าง',
                onClick: () => { audio.play('click'); openFireStaffModal(s, () => rerenderInPlace()); },
              }),
            ]),
          ]),
        ]);
      }),
    ]);

    const hireSection = h('section', { class: 'staff-section', 'data-staff-section': 'hire' }, [
      h('h3', { class: 'staff-section-title', text: 'ประกาศรับสมัคร' }),
      h('div', { class: 'staff-note', text: 'ชื่อและนิสัยสุ่มตอนรับเข้าทีม · จ้างซ้ำตำแหน่งเดิมได้' }),
      ...(data?.staff?.roles || []).map((r) => {
        const offer = getHireOffer(state, data, r.id);
        // Each entry is one line of the button, so the label never breaks inside a word
        const labelLines = {
          full: [`เต็มทีม ${MAX_STAFF}/${MAX_STAFF}`],
          locked: ['ล็อกอยู่', `ต้องสร้าง${offer.requiredRooms.some((name) => /^ออฟฟิศ/u.test(name)) ? '' : 'ห้อง'}${offer.requiredRooms.join('/')}`],
          no_cash: [`เงินไม่พอ (ขาด ${fmtMoney(offer.shortBy)})`],
          ready: ['จ้างเข้าทีม'],
        }[offer.status];
        const label = labelLines.join(' ');
        return h('article', { class: `staff-card is-hire ${offer.status === 'locked' ? 'is-locked' : ''}`, 'data-hire-role': r.id, 'data-hire-status': offer.status }, [
          h('div', { class: 'staff-card-top' }, [
            h('div', { class: 'staff-face', 'data-staff-face': r.id }, [createStaffFace({ roleId: r.id })]),
            h('div', { class: 'staff-card-info' }, [
              h('div', { class: 'staff-name-row' }, [
                h('span', { class: 'staff-name', text: r.name }),
                offer.hiredCount > 0 ? h('span', { class: 'staff-chip', text: `จ้างแล้ว ${offer.hiredCount} คน` }) : null,
              ]),
              h('div', { class: 'staff-desc' }, staffTextNodes(r.effect)),
              h('div', { class: 'staff-perk', text: offer.fact }),
            ]),
          ]),
          h('div', { class: 'staff-card-foot' }, [
            h('div', { class: 'staff-cost' }, [
              h('div', { class: 'staff-wage', text: `ค่าแรกเข้า ${fmtMoney(offer.hireCost)}` }),
              h('div', { class: 'staff-wage-sub', text: `ค่าจ้าง ${offer.wageMin.toLocaleString('th-TH')}–${fmtMoney(offer.wageMax)}/สัปดาห์` }),
            ]),
            h('button', {
              type: 'button',
              class: 'staff-btn is-go paper-press',
              'data-act': 'hire-staff',
              'aria-label': `${label} ${r.name}`,
              disabled: offer.status !== 'ready',
              onClick: () => {
                const res = hireStaff(state, data, r.id);
                if (!res.ok) { showToast(res.message || 'จ้างตำแหน่งนี้ไม่ได้'); return; }
                audio.play('coin');
                persist();
                showToast(`รับ ${res.member.name} (${res.member.traitName}) เข้าทีมแล้ว!`);
                rerenderInPlace(`[data-hire-role="${r.id}"]`);
              },
            }, labelLines.map((line) => h('span', { class: 'staff-btn-line', text: line }))),
          ]),
        ]);
      }),
    ]);

    sceneRoot.append(h('div', { class: 'staff-stack' }, [head, tray, teamSection, hireSection]));
  }

  function renderReviewsTab() {
    const info = getReviewsOverview(state, data);
    const risk = getRiskGauges(state);

    const chip = (key, text, cls = '') => h('span', { class: `reviews-chip ${cls}`, [`data-reviews-${key}`]: '', text });
    const head = h('header', { class: 'reviews-head' }, [
      h('h2', { class: 'reviews-title', text: 'รีวิว & ผลงาน' }),
      h('div', { class: 'reviews-chip-row' }, [
        chip('count', `รีวิว ${info.reviewCount} โพสต์`),
        chip('album', `ผลงาน ${info.albumCount} เคส`),
        chip('queue', `รอขึ้นฟีด ${info.delayedCount}`, info.delayedCount > 0 ? 'is-gold' : ''),
        info.averageStars !== null ? chip('average', `เฉลี่ย ${info.averageStars} ดาว`, 'is-gold') : null,
      ]),
    ]);

    const gauge = (key, label, g) => h('div', { class: `reviews-gauge is-${g.level}`, 'data-risk-gauge': key, 'data-risk-level': g.level }, [
      h('div', { class: 'reviews-gauge-label', text: label }),
      h('div', { class: 'reviews-gauge-value', text: `${g.value}%` }),
      h('div', { class: 'reviews-gauge-track', 'aria-hidden': 'true' }, [
        h('div', { class: 'reviews-gauge-fill', style: `width:${g.value}%` }),
      ]),
      h('div', { class: 'reviews-gauge-note', text: g.note }),
    ]);
    const gauges = h('section', { class: 'reviews-gauges', 'aria-label': 'มาตรวัดความเสี่ยง' }, [
      gauge('page', 'ความเสี่ยงเพจแฉ', risk.page),
      gauge('inspect', 'ความเสี่ยงสายตรวจ', risk.inspect),
      risk.prReliefPerDay > 0
        ? h('div', { class: 'reviews-pr-note', 'data-pr-relief': '', text: `ทีม PR ช่วยลดเพจแฉวันละ ${risk.prReliefPerDay}%` })
        : null,
    ]);

    const tabBtn = (id, label) => h('button', {
      type: 'button',
      class: `reviews-tab paper-press ${reviewsView === id ? 'is-active' : ''}`,
      'data-reviews-view': id,
      'aria-pressed': String(reviewsView === id),
      text: label,
      onClick: () => {
        if (reviewsView === id) return;
        audio.play('click');
        reviewsView = id;
        rerenderReviews();
      },
    });
    const tabs = h('div', { class: 'reviews-tabs' }, [
      tabBtn('feed', 'ฟีดรีวิว'),
      tabBtn('album', 'อัลบั้มผลงาน'),
      tabBtn('achieve', 'วีรกรรม'),
    ]);

    sceneRoot.append(h('div', { class: 'reviews-stack' }, [
      head,
      gauges,
      tabs,
      reviewsView === 'album'
        ? createAlbumSection()
        : (reviewsView === 'achieve' ? createAchieveSection() : createReviewFeed(info.delayedCount)),
    ]));
  }

  /** Redraws the tab without jumping back to the top. */
  function rerenderReviews() {
    const top = sceneRoot.scrollTop;
    render();
    sceneRoot.scrollTop = top;
  }

  function createReviewFeed(delayedCount) {
    const reviews = state.reviews || [];
    return h('section', { class: 'reviews-feed', 'data-reviews-feed': '' }, [
      delayedCount > 0
        ? h('div', { class: 'reviews-queue', 'data-delayed-strip': '', text: `มีรีวิวติดตามผลรอขึ้นฟีดอีก ${delayedCount} เคส` })
        : null,
      ...(reviews.length
        ? reviews.map((item) => createReviewCard(item))
        : [h('div', { class: 'reviews-empty', 'data-reviews-empty': 'feed' }, [
          h('div', { class: 'reviews-empty-title', text: 'ยังไม่มีรีวิวเข้าฟีด' }),
          h('div', { text: 'ปิดเคสแล้วรีวิวขึ้นทันที บางเคสมีโพสต์ตามมาอีกใน 3–7 วัน' }),
        ])]),
    ]);
  }

  function createReviewCard(item) {
    const view = getReviewView(state, data, item);
    const tone = { delayed_backlash: 'is-bad', complaint: 'is-bad', inspection: 'is-gold', christmas: 'is-festive' }[view.profile] || '';
    const course = view.courseName || (view.modeLabel ? `งาน${view.modeLabel}` : '');
    const deltas = view.deltas ? [
      ['ชื่อเสียง', view.deltas.reputation, ' ดาว', 2, 1],
      ['เพจแฉ', view.deltas.pageRisk, '%', 0, -1],
      ['สายตรวจ', view.deltas.inspectRisk, '%', 0, -1],
    ].filter((d) => d[1] !== 0) : [];

    return h('article', { class: `reviews-card ${tone}`, 'data-review-id': item.id, 'data-review-kind': view.profile }, [
      h('div', { class: 'reviews-card-top' }, [
        h('div', { class: 'reviews-face', 'data-review-face': view.record ? 'client' : 'none' }, [createReviewFace(view)]),
        h('div', { class: 'reviews-card-info' }, [
          h('div', { class: 'reviews-name-row' }, [
            h('span', { class: 'reviews-name', text: view.name }),
            h('span', { class: 'reviews-day', text: `วันที่ ${view.day}` }),
          ]),
          h('div', { class: 'reviews-tag-row' }, [
            h('span', { class: `reviews-tag ${tone}`, text: view.kindLabel }),
            view.isVip ? h('span', { class: 'reviews-tag is-gold', text: 'VIP' }) : null,
            view.isFestive && view.profile !== 'christmas' ? h('span', { class: 'reviews-tag is-festive', text: 'คริสต์มาส' }) : null,
            course ? h('span', { class: 'reviews-tag is-plain', text: course }) : null,
          ]),
          view.stars > 0
            ? h('div', { class: 'reviews-stars', role: 'img', 'aria-label': `${view.stars} จาก 5 ดาว` }, [createPaperStarsSvg(view.stars)])
            : null,
        ]),
      ]),
      h('p', { class: 'reviews-text', text: view.text }),
      deltas.length
        ? h('div', { class: 'reviews-tag-row' }, deltas.map(([label, val, unit, dec, good]) => h('span', {
          class: `reviews-delta ${val * good > 0 ? 'is-good' : 'is-bad'}`,
          text: `${label} ${fmtSignedNum(val, unit, dec)}`,
        })))
        : null,
      createReviewActions(item),
    ]);
  }

  /** Real client face when the save says who posted, a plain paper sticker when it does not. */
  function createReviewFace(view) {
    if (!view.record) {
      const icon = { inspection: 'alert', drug_rep: 'cabinet', christmas: 'tree' }[view.profile] || 'review';
      return h('div', { class: 'reviews-face-sticker' }, [createIcon(icon, 30)]);
    }
    const look = resolveClientLook(view.record, data?.clients, data?.archetypes);
    if (view.profile === 'delayed_backlash') return createFaceSvg(look, { mode: 'consult', expression: 'annoyed', compact: true });
    return createCaseFace(look, {
      mode: 'after',
      mood: view.stars >= 4 ? 'glow' : view.stars === 3 ? 'ok' : 'wild_fail',
      procedureMode: view.mode,
      failStyle: view.record.failStyle || null,
      compact: true,
    });
  }

  function createReviewActions(item) {
    const specs = getReviewActionSpecs(state, item);
    const doneText = item.pinned ? 'ปักหมุดหน้าร้านแล้ว' : 'จัดการโพสต์นี้แล้ว';
    const open = specs.filter((sp) => !sp.disabled);
    // The weekly pin limit is worth explaining only while the post is still unanswered
    const shown = item.resolved ? open : specs.filter((sp) => !(sp.id === 'pin_review' && item.pinned));
    const cost = getIgnoredReviewCost({ day: state.day, reviews: [item] });
    const ignoreText = cost.fineDue > 0 ? `ไม่ตอบวันนี้ โดนปรับ ${fmtMoney(IGNORED_NOTICE_FINE)}`
      : (cost.pageRisk > 0 ? `ไม่ตอบ เพจแฉ +${IGNORED_POST_RISK}% ต่อวัน นาน ${IGNORED_POST_DAYS} วัน` : '');
    return h('div', { class: 'reviews-actions-wrap' }, [
      ignoreText ? h('div', { class: 'reviews-ignore-note', text: ignoreText }) : null,
      item.resolved || item.pinned ? h('div', { class: 'reviews-done', text: doneText }) : null,
      shown.length ? h('div', { class: `reviews-actions ${shown.length === 1 ? 'is-single' : ''}` }, shown.map((sp) => {
        const p = getReviewActionPreview(state, data, item, sp);
        const effects = [
          sp.id === 'open_cabinet_deal' ? 'ดูราคาก่อนซื้อ' : '',
          p.cost > 0 ? `จ่าย ${fmtMoney(p.cost)}` : '',
          p.reputation !== 0 ? `ชื่อเสียง ${fmtSignedNum(p.reputation, '', 2)}` : '',
          p.pageRisk !== 0 ? `เพจแฉ ${fmtSignedNum(p.pageRisk, '%')}` : '',
          p.inspectRisk !== 0 ? `สายตรวจ ${fmtSignedNum(p.inspectRisk, '%')}` : '',
        ].filter(Boolean);
        const weeklyUsed = sp.id === 'pin_review' && sp.disabled;
        const note = weeklyUsed ? 'สัปดาห์นี้ใช้สิทธิ์แล้ว'
          : p.shortBy > 0 ? `เงินไม่พอ ขาด ${fmtMoney(p.shortBy)}`
            : effects.join(' · ') || 'ค่าเต็มแล้ว ไม่มีผลเพิ่ม';
        return h('button', {
          type: 'button',
          class: `reviews-act paper-press ${sp.id === specs[0].id ? 'is-main' : ''}`,
          'data-review-act': sp.id,
          disabled: sp.disabled || p.shortBy > 0,
          onClick: () => runReviewAction(item, sp.id),
        }, [
          h('span', { class: 'reviews-act-label', text: sp.label.replace(/\s*\([^)]*\)$/, '') }),
          h('span', { class: 'reviews-act-note' }, note.split(' · ').map((text) => h('span', { text }))),
        ]);
      })) : null,
    ]);
  }

  function runReviewAction(item, actionId) {
    if (actionId === 'open_cabinet_deal') {
      activeTab = 'cabinet';
      if (hasUnreadRepDeal(state)) {
        markRepDealSeen(state);
        persist();
      }
      render();
      return;
    }
    const r = applyReviewAction(state, data, item.id, actionId);
    if (!r.ok) {
      showToast(r.error === 'INSUFFICIENT_CASH' ? 'เงินร้านไม่พอสำหรับตัวเลือกนี้' : 'ดำเนินการไม่ได้แล้ว');
      return;
    }
    audio.play('click');
    persist();
    showToast('จัดการรีวิวเรียบร้อย!');
    rerenderReviews();
  }

  function createAlbumFace(record, view, side) {
    return createCaseFace(resolveClientLook(record, data?.clients, data?.archetypes), {
      mode: side,
      mood: side === 'before' ? 'neutral' : view.faceMood,
      procedureMode: view.mode,
      failStyle: side === 'before' ? null : view.failStyle,
      compact: true,
    });
  }

  function createAlbumPair(record, view, labels) {
    const tone = view.stars >= 4 ? 'high' : view.stars === 3 ? 'mid' : 'low';
    return h('div', { class: 'album-pair', 'data-album-pair': view.mode || 'none' }, [
      h('div', { class: 'album-photo' }, [
        h('span', { class: 'album-photo-tag', text: labels[0] }),
        createAlbumFace(record, view, 'before'),
      ]),
      h('div', { class: `album-photo is-${tone}` }, [
        h('span', { class: `album-photo-tag is-${tone}`, text: labels[1] }),
        createAlbumFace(record, view, 'after'),
      ]),
    ]);
  }

  function createAlbumTags(view) {
    const tags = [
      view.isVip ? ['VIP', 'is-gold'] : null,
      view.isFestive ? ['คริสต์มาส', 'is-festive'] : null,
      view.swapped === true ? ['แอบสับ', 'is-bad'] : null,
      view.swapped === false ? ['ตรงปก', ''] : null,
      view.modeLabel ? [view.modeLabel, 'is-plain'] : null,
    ].filter(Boolean);
    return h('div', { class: 'reviews-tag-row' }, tags.map(([text, cls]) => h('span', { class: `reviews-tag ${cls}`, text })));
  }

  function createAlbumSection() {
    if (!(state.album || []).length) {
      return h('section', { class: 'album-section' }, [
        h('div', { class: 'reviews-empty', 'data-reviews-empty': 'album' }, [
          h('div', { class: 'reviews-empty-title', text: 'ยังไม่มีผลงานในอัลบั้ม' }),
          h('div', { text: 'ทำเคสแรกเพื่อเริ่มสะสม' }),
        ]),
      ]);
    }
    if (!getAlbumGroup(state, data, albumGroup).length) albumGroup = 'all';
    const xmasCount = Math.min((state.christmasCompletedIds || []).length, CHRISTMAS_TARGET_COUNT);
    return h('section', { class: 'album-section' }, [
      h('div', { class: 'album-groups' }, ALBUM_GROUPS.map((g) => {
        const count = getAlbumGroup(state, data, g.id).length;
        return h('button', {
          type: 'button',
          class: `album-group paper-press ${albumGroup === g.id ? 'is-active' : ''}`,
          'data-album-group': g.id,
          'aria-pressed': String(albumGroup === g.id),
          disabled: count === 0,
          onClick: () => {
            audio.play('click');
            albumGroup = g.id;
            rerenderReviews();
          },
        }, [h('span', { text: g.label }), h('span', { class: 'album-group-count', text: String(count) })]);
      })),
      h('div', { class: 'album-summary' }, [
        `ทำแล้ว ${state.stats.casesDone} เคส`,
        `งานปัง ${state.stats.perfectCases}`,
        `เบี้ยวฮา ${state.stats.funnyFails}`,
        `คริสต์มาส ${xmasCount}/${CHRISTMAS_TARGET_COUNT}`,
        `กำไรสะสม ${fmtMoney(state.stats.totalProfit)}`,
      ].map((text) => h('span', { text }))),
      h('div', { class: 'album-grid' }, getAlbumGroup(state, data, albumGroup).map((record) => {
        const view = getAlbumView(state, data, record);
        return h('button', {
          type: 'button',
          class: 'album-card paper-press',
          'data-album-id': record.id,
          'aria-label': `ดูภาพใหญ่ ${view.title} ของ ${view.name}`,
          onClick: () => { audio.play('click'); openAlbumModal(record); },
        }, [
          createAlbumPair(record, view, ['ก่อน', 'หลัง']),
          h('div', { class: 'album-card-title', text: view.title }),
          h('div', { class: 'reviews-stars' }, [createPaperStarsSvg(view.stars)]),
          h('div', { class: 'album-card-name', text: view.name }),
          createAlbumTags(view),
        ]);
      })),
    ]);
  }

  function openAlbumModal(record) {
    if (!modalEl) return;
    const view = getAlbumView(state, data, record);
    const fact = (key, label, value) => h('div', { class: 'album-fact', 'data-album-fact': key }, [
      h('span', { class: 'album-fact-k', text: label }),
      h('span', { class: 'album-fact-v' }, [value]),
    ]);
    const missing = 'เคสเก่าไม่ได้จดไว้';
    modalEl.classList.add('album-modal');
    modalEl.addEventListener('close', () => modalEl.classList.remove('album-modal'), { once: true });
    openModal('ผลงานก่อนทำ & หลังทำ', [
      h('div', { class: 'album-sheet', 'data-album-sheet': record.id }, [
        createAlbumPair(record, view, ['ก่อนทำ', 'หลังทำ']),
        h('div', { class: 'album-sheet-title', text: view.title }),
        h('div', { class: 'album-sheet-stars' }, [createPaperStarsSvg(view.stars), h('span', { text: `${view.stars} จาก 5 ดาว` })]),
        h('div', { class: 'album-sheet-client' }, [
          h('span', { class: 'reviews-name', text: view.name }),
          view.subtitle ? h('span', { class: 'album-sheet-role', text: view.subtitle }) : null,
        ]),
        createAlbumTags(view),
        h('div', { class: 'album-facts' }, [
          fact('course', 'คอร์ส', view.courseName || (view.modeLabel ? `งาน${view.modeLabel} (ไม่ได้จดชื่อคอร์ส)` : missing)),
          fact('supply', 'ของที่ใช้จริง', view.supply
            ? h('span', { class: 'album-supply' }, [createSupplyIcon(view.supply.gradeId, { size: 34 }, view.mode), h('span', { text: view.supply.name })])
            : missing),
          fact('score', 'คะแนนฝีมือ', view.score !== null ? `${view.score}/100` : missing),
          fact('day', 'วันที่ทำ', `วันที่ ${view.day} ของคลินิก`),
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press brag-open-btn',
          'data-act': 'open-brag-album',
          text: 'สร้างการ์ดอวดผลงาน',
          onClick: () => {
            audio.play('click');
            openBragCardModal({
              type: 'case',
              look: resolveClientLook(record, data?.clients, data?.archetypes),
              mode: view.mode,
              stars: view.stars,
              score: view.score,
              faceMood: view.faceMood,
              failStyle: view.failStyle,
              gradeId: view.supply?.gradeId || 'clinic_std',
              title: view.title,
              clientName: view.name,
              day: view.day,
              quote: '',
              viralTag: getClientById(data, record.clientId)?.viralTag || null,
            });
          },
        }),
      ]),
    ]);
    modalEl.scrollTop = 0;
  }

  function createAchieveSection() {
    const list = getAchievementList(state, data);
    const unlockedCount = list.filter((a) => a.unlocked).length;
    const equipped = getEquippedClinicTitle(state, data);
    return h('section', { class: 'achieve-section', 'data-achieve-section': '' }, [
      h('div', { class: 'achieve-hero' }, [
        h('div', { class: 'achieve-hero-top' }, [
          h('div', { class: 'achieve-hero-info' }, [
            h('div', { class: 'achieve-hero-k', text: 'ฉายาคลินิกที่ติดอยู่' }),
            h('div', { class: 'achieve-hero-title', 'data-clinic-title': '', text: equipped ? equipped.title : 'ยังไม่ได้ติดฉายา (ปลดล็อกเพื่อเลือก)' }),
          ]),
          h('span', { class: 'achieve-count-pill', text: `${unlockedCount}/${list.length}` }),
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press brag-open-btn',
          'data-act': 'open-clinic-brag',
          text: 'เปิดบัตรคลินิก (อวดร้าน)',
          onClick: () => {
            audio.play('click');
            openBragCardModal({ type: 'clinic' });
          },
        }),
      ]),
      h('div', { class: 'achieve-grid' }, list.map((item) => h('article', {
        class: `achieve-card ${item.unlocked ? 'is-unlocked' : 'is-locked'} ${item.equipped ? 'is-equipped' : ''}`,
        'data-achieve-id': item.id,
      }, [
        h('div', { class: 'achieve-card-top' }, [
          h('div', { class: 'achieve-card-titles' }, [
            h('div', { class: 'achieve-card-badge', text: item.title }),
            h('div', { class: 'achieve-card-name', text: item.name }),
          ]),
          item.unlocked
            ? h('button', {
                type: 'button',
                class: `achieve-equip-btn paper-press ${item.equipped ? 'is-active' : ''}`,
                'data-equip-title': item.id,
                text: item.equipped ? 'ติดอยู่' : 'ใช้ฉายานี้',
                onClick: () => {
                  audio.play('click');
                  equipClinicTitle(state, data, item.equipped ? null : item.id);
                  persist();
                  showToast(item.equipped ? 'ถอดฉายาคลินิกแล้ว' : `ติดฉายา "${item.title}" แล้ว!`);
                  rerenderReviews();
                },
              })
            : h('span', { class: 'achieve-lock-pill', text: 'ยังไม่ปลดล็อก' }),
        ]),
        h('div', { class: 'achieve-card-desc', text: item.desc }),
      ]))),
    ]);
  }

  function copyBragCaption(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        () => showToast('ก๊อปแคปชันแล้ว! พร้อมวางอวดใต้โพสต์ได้เลย'),
        () => showToast('แคปหน้าจอการ์ดนี้ไปโพสต์ได้เลยครับ')
      );
      return;
    }
    showToast('แคปหน้าจอการ์ดนี้ไปโพสต์ได้เลยครับ');
  }

  function openBragCardModal(payload = { type: 'clinic' }) {
    if (!modalEl) return;
    const clinicName = getClinicName(state);
    const equipped = getEquippedClinicTitle(state, data);
    const list = getAchievementList(state, data);
    const unlockedCount = list.filter((a) => a.unlocked).length;
    const gameUrl = 'https://bothklon.github.io/Doc-Make-It-Wild/';

    const isCase = payload.type === 'case' && payload.look;
    const tone = isCase ? (payload.stars >= 4 ? 'high' : payload.stars === 3 ? 'mid' : 'low') : 'high';
    const captionText = isCase
      ? `${clinicName}${equipped ? ` (${equipped.title})` : ''} · ผลงาน "${payload.title}" ${payload.stars}/5 ดาว! เล่นฟรีที่ ${gameUrl}`
      : `${clinicName}${equipped ? ` · ฉายา "${equipped.title}"` : ''} วันที่ ${state.day} ชื่อเสียง ${Number(state.reputation).toFixed(1)} ดาว ปิดแล้ว ${state.stats.casesDone} เคส ปลดล็อกวีรกรรม ${unlockedCount}/${list.length} เล่นฟรีที่ ${gameUrl}`;

    const bodyNodes = [];
    if (isCase) {
      bodyNodes.push(
        h('div', { class: 'brag-pair' }, [
          h('div', { class: 'brag-photo' }, [
            h('span', { class: 'brag-photo-tag', text: 'ก่อนทำ' }),
            createCaseFace(payload.look, { mode: 'before', mood: 'neutral', procedureMode: payload.mode, compact: true }),
          ]),
          h('div', { class: `brag-photo is-${tone}` }, [
            h('span', { class: `brag-photo-tag is-${tone}`, text: 'หลังทำ' }),
            createCaseFace(payload.look, {
              mode: 'after',
              mood: payload.faceMood || (payload.stars >= 4 ? 'glow' : payload.stars === 3 ? 'ok' : 'wild_fail'),
              procedureMode: payload.mode,
              defectType: payload.failStyle || null,
              failStyle: payload.failStyle || null,
              gradeId: payload.gradeId || 'clinic_std',
              compact: true,
            }),
          ]),
        ]),
        h('div', { class: `brag-headline is-${tone}`, text: payload.title || 'ผลงานประจำคลินิก' }),
        h('div', { class: 'brag-stars-row' }, [
          createPaperStarsSvg(payload.stars || 0),
          h('span', { text: `${payload.stars || 0}/5 ดาว${payload.score !== null && payload.score !== undefined ? ` · ${payload.score} คะแนน` : ''}` }),
        ]),
        payload.viralTag ? h('div', { class: 'brag-viral-pill', text: `เคสไวรัล · ${payload.viralTag}` }) : null,
        payload.quote ? h('div', { class: 'brag-quote', text: `“${payload.quote}”` }) : null,
      );
    } else {
      bodyNodes.push(
        h('div', { class: 'brag-clinic-stats' }, [
          h('div', { class: 'brag-stat-box' }, [
            h('span', { class: 'brag-stat-k', text: 'วันทำการ' }),
            h('strong', { class: 'brag-stat-v', text: `วันที่ ${state.day}` }),
          ]),
          h('div', { class: 'brag-stat-box' }, [
            h('span', { class: 'brag-stat-k', text: 'ชื่อเสียง' }),
            h('strong', { class: 'brag-stat-v', text: `${Number(state.reputation).toFixed(1)} / 5` }),
          ]),
          h('div', { class: 'brag-stat-box' }, [
            h('span', { class: 'brag-stat-k', text: 'ปิดเคสแล้ว' }),
            h('strong', { class: 'brag-stat-v', text: `${state.stats.casesDone} เคส` }),
          ]),
          h('div', { class: 'brag-stat-box' }, [
            h('span', { class: 'brag-stat-k', text: 'วีรกรรม' }),
            h('strong', { class: 'brag-stat-v', text: `${unlockedCount}/${list.length}` }),
          ]),
        ]),
        h('div', { class: 'brag-clinic-sub', text: `งานปัง ${state.stats.perfectCases} เคส · เบี้ยวฮา ${state.stats.funnyFails} เคส · โจทย์รายวัน ${state.dailyChallenge?.totalCompleted || 0} วัน · แต่งตึก ${(state.decor?.owned || []).length}/6` }),
      );
    }

    const goldCard = !isCase && getDecorBuffs(state).goldCard;
    modalEl.classList.add('brag-modal');
    modalEl.addEventListener('close', () => modalEl.classList.remove('brag-modal'), { once: true });
    openModal(isCase ? 'การ์ดอวดผลงาน (แคปแชร์ได้เลย)' : 'บัตรประจำตัวคลินิก (แคปอวดได้เลย)', [
      h('div', { class: `brag-card ${goldCard ? 'is-gold-frame' : ''}`, 'data-brag-card': isCase ? 'case' : 'clinic' }, [
        h('div', { class: 'brag-card-head' }, [
          h('div', { class: 'brag-clinic-name', text: clinicName }),
          equipped ? h('span', { class: 'brag-title-badge', text: equipped.title }) : null,
        ]),
        ...bodyNodes,
        h('div', { class: 'brag-watermark' }, [
          h('span', { text: GAME_TITLE }),
          h('span', { text: 'bothklon.github.io/Doc-Make-It-Wild' }),
        ]),
      ]),
      h('div', { class: 'brag-card-actions' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press',
          'data-act': 'copy-brag-caption',
          text: 'ก๊อปแคปชันอวด',
          onClick: () => { audio.play('click'); copyBragCaption(captionText); },
        }),
      ]),
    ]);
    modalEl.scrollTop = 0;
  }

  /* ==================== SCENE 2: CONSULT & INTERVIEW ==================== */

  function enterConsultScene(clientId = null, consultOpts = {}) {
    cleanupMinigame();
    clearToast();
    if (!clientId && getResumableCase(state)) {
      resumeCase();
      return;
    }
    if (!state.activeConsult || clientId) {
      const started = startConsult(state, data, clientId, consultOpts);
      if (started.ok === false) {
        activeTab = 'clinic';
        scene = 'hub';
        persist();
        render();
        showToast('วันนี้รับลูกค้าครบแล้ว กดขึ้นวันใหม่เพื่อรับเพิ่ม');
        return;
      }
      audio.play('doorbell');
    }
    consultPitchOpen = false;
    const mode = state.activeConsult?.mode || 'inject';
    const matching = (data?.treatments?.courses || []).filter((c) => c.mode === mode);
    selectedCourseId = matching[1]?.id || matching[0]?.id || 'inj_std';
    selectedPitchId = 'direct';
    scene = 'consult';
    persist();
    render();
  }

  function renderConsultScene() {
    const consult = state.activeConsult;
    if (!consult) {
      scene = 'hub';
      render();
      return;
    }
    const client = getClientById(data, consult.clientId);
    const look = resolveClientLook(consult, data?.clients, data?.archetypes);
    const rawDisplayName = consult.displayName || client?.name || 'ลูกค้าใหม่';
    const shortDisplayName = rawDisplayName.includes('·') ? rawDisplayName.split('·')[0].trim() : rawDisplayName;
    const rawRoleSubtitle = consult.roleLabel || client?.role || '';
    const roleSubtitle = rawRoleSubtitle
      .replace(/^เคสคริสต์มาส\s*·\s*/u, '')
      .replace(/^แขก\s*VIP\s*·\s*/u, '')
      .trim();
    const secretLabels = data?.consultTopics?.secretLabels || {};
    const patiencePct = Math.round((consult.patience / Math.max(1, consult.maxPatience)) * 100);
    const liveExpression = consult.walkedOut
      ? 'annoyed'
      : (consult.consultExpression || (consult.patience < 45 ? 'suspicious' : 'neutral'));
    const speechText = consult.lastDialogue || consult.lastReply || formatClientLine(data, consult, client?.openingLine);
    const modeLabel = data?.treatments?.modes?.[consult.mode]?.label || MODE_LABELS_TH[consult.mode] || 'หัตถการ';

    // 1. Compact Topbar (~46px, flex-shrink: 0)
    const topbar = h('div', { class: 'consult-topbar' }, [
      h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press consult-back-btn',
        onClick: () => { audio.play('click'); scene = 'hub'; render(); },
      }, [createIcon('back', 15), h('span', { text: 'กลับตึก' })]),
      h('div', { class: 'consult-client-meta' }, [
        h('div', { class: 'consult-client-name', text: shortDisplayName }),
        roleSubtitle ? h('div', { class: 'consult-client-role', text: roleSubtitle }) : null,
      ]),
      h('div', { class: 'consult-badges' }, [
        client?.viralTag ? h('span', { class: 'tag-pill viral', 'data-viral-tag': '', text: client.viralTag }) : null,
        client?.festive ? h('span', { class: 'tag-pill festive', text: 'คริสต์มาส' }) : null,
        client?.tier === 'vip' ? h('span', { class: 'tag-pill vip', text: 'VIP' }) : null,
        h('span', { class: 'lv-tag', text: `โหมด: ${modeLabel}` }),
      ]),
    ]);

    // 2. Full-bleed 390px Consultation Room Stage (~256px, flex-shrink: 0)
    const backdropSvg = createConsultBackdropSvg({ festive: Boolean(client?.festive) });
    const portraitSvg = createFaceSvg(look, {
      mode: 'consult',
      mood: consult.walkedOut ? 'wild_fail' : 'neutral',
      expression: liveExpression,
      procedureMode: consult.mode,
      clues: [],
    });
    const foregroundSvg = createConsultForegroundSvg({
      clues: client?.clues || [],
      inspectedClueIds: consult.inspectedClueIds || [],
      festive: Boolean(client?.festive),
    });

    const propPlacements = resolveConsultPropPositions(client?.clues || []);
    const hotspots = propPlacements.map((p) => {
      const inspected = (consult.inspectedClueIds || []).includes(p.clueId);
      const leftPct = ((p.x / CONSULT_STAGE_W) * 100).toFixed(2);
      const topPct = ((p.y / CONSULT_STAGE_H) * 100).toFixed(2);
      return h('button', {
        type: 'button',
        class: `consult-prop-hotspot ${inspected ? 'inspected' : 'pending'}`,
        style: `left:${leftPct}%;top:${topPct}%;`,
        'data-clue-id': p.clueId,
        'data-prop-type': p.propType,
        'data-prop-x': String(p.x),
        'data-prop-y': String(p.y),
        'data-inspected': inspected ? 'true' : 'false',
        'aria-label': inspected ? `ส่องแล้ว: ${p.clue.label}` : 'แตะส่องพิรุธบนโต๊ะ',
        onClick: () => {
          const res = inspectClue(state, data, p.clueId);
          if (res.ok) {
            audio.play('clue');
            persist();
            showToast(`จับพิรุธได้: ${res.clue.label}`);
            render();
          }
        },
      }, [
        h('span', { class: 'hotspot-ring', 'aria-hidden': 'true' }, [
          inspected
            ? createIcon('check', 14)
            : h('span', { class: 'hotspot-dot' }),
        ]),
      ]);
    });

    const speechBubble = h('div', {
      class: 'consult-speech-bubble',
      'data-consult-dialogue': 'true',
      role: 'status',
    }, [
      h('div', { class: 'consult-speech-text', text: speechText }),
      h('span', { class: 'consult-speech-tail', 'aria-hidden': 'true' }),
    ]);

    const roomStage = h('div', {
      class: `consult-room-stage ${client?.festive ? 'festive' : ''}`,
      'data-consult-stage': 'true',
      'data-expression': liveExpression,
    }, [
      backdropSvg,
      h('div', { class: 'consult-client-layer' }, [portraitSvg]),
      foregroundSvg,
      speechBubble,
      ...hotspots,
      client?.note ? h('div', { class: 'client-note is-desk', 'data-client-note': '', text: client.note }) : null,
    ]);

    // 3. Patience Bar & Revealed Clue Chips Strip (~64px, flex-shrink: 0)
    const revealedList = consult.revealedSecrets || [];
    const statusStrip = h('div', { class: 'consult-status-strip' }, [
      h('div', { class: 'patience-wrap' }, [
        h('div', { class: 'patience-head' }, [
          h('span', { text: consult.lounge ? `ความอดทนลูกค้า · เลานจ์ +${consult.lounge}` : 'ความอดทนลูกค้า' }),
          h('span', { class: 'patience-val', text: `${consult.patience}/${consult.maxPatience}` }),
        ]),
        h('div', { class: 'patience-bar' }, [
          h('div', { class: `patience-fill ${patiencePct <= 35 ? 'low' : ''}`, style: `width:${patiencePct}%` }),
        ]),
      ]),
      h('div', { class: 'consult-clue-chips', 'data-revealed-count': String(revealedList.length) }, revealedList.length > 0
        ? revealedList.map((s) => h('span', { class: 'tag-pill', 'data-secret-tag': s, text: secretLabels[s] || s }))
        : [h('span', { class: 'clue-empty-chip', 'data-empty-clues': 'true', text: 'ยังไม่ได้จับพิรุธ' })]),
    ]);

    // 4. Scrollable Interview Topics / Pitch Wrapper with Bottom Fade Cue (flex: 1; min-height: 0)
    const topicsWrap = h('div', { class: 'consult-topics-wrap' });
    const scrollBody = h('div', {
      class: 'consult-topics-scroll',
      'data-consult-scroll': 'true',
    });
    const scrollFade = h('div', {
      class: 'consult-topics-fade',
      'data-scroll-fade': 'true',
      'aria-hidden': 'true',
    });
    scrollFade.hidden = true;
    const bragLines = data?.goals?.brand?.lines || [];
    if (consult.brag && bragLines.length && !consult.walkedOut && !consultPitchOpen && !(consult.askedTopicIds || []).length) {
      scrollBody.append(h('div', { class: 'brand-quip', 'data-brag-line': '' }, [
        createIcon('glasses', 20),
        h('span', { text: `“${bragLines[(consult.brag - 1) % bragLines.length]}”` }),
      ]));
    }
    // 5. Fixed Bottom Action Bar (flex-shrink: 0, always visible <= 844px)
    const actionBar = h('div', { class: 'consult-action-bar' });

    if (consult.walkedOut) {
      scrollBody.append(
        h('div', { class: 'consult-walkout-note', text: 'ลูกค้าหมดความอดทนและลุกออกจากร้านไปแล้ว' })
      );
      topicsWrap.append(scrollBody);
      actionBar.append(
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press',
          style: 'width:100%;',
          text: 'รับลูกค้าคนถัดไป',
          onClick: () => {
            clearToast();
            state.activeConsult = null;
            enterConsultScene();
          },
        })
      );
    } else if (!consultPitchOpen) {
      const topics = getAvailableConsultTopics(state, data);
      const subHintEl = h('span', {
        class: 'consult-section-sub',
        'data-consult-topic-hint': 'true',
        text: `${topics.length} ข้อ · แตะพร็อพปลดล็อก [ลับ]`,
      });
      const sectionHead = h('div', { class: 'consult-section-head consult-topics-head' }, [
        h('span', { text: 'สัมภาษณ์จับไต๋' }),
        subHintEl,
      ]);

      scrollBody.append(
        h('div', { class: 'consult-topics-grid', 'data-topics-grid': 'true' }, topics.map((t) => h('button', {
          type: 'button',
          class: `topic-btn paper-press ${t.secretOnly ? 'secret' : ''}`,
          'data-topic-id': t.id,
          'data-topic-secret': t.secretOnly ? 'true' : 'false',
          onClick: () => {
            const res = askConsultTopic(state, data, t.id);
            audio.play(res.walkedOut ? 'oops' : 'talk', { seed: state.activeConsult?.lookSeed });
            persist();
            render();
          },
        }, [
          h('span', { class: 'topic-btn-label', text: t.label }),
          h('span', { class: 'lv-tag topic-cost-chip', text: `-${t.patienceCost}` }),
        ])))
      );

      const syncScrollCue = () => {
        const hasOverflow = scrollBody.scrollHeight > scrollBody.clientHeight + 2;
        const canScrollMore = hasOverflow && (scrollBody.scrollTop + scrollBody.clientHeight < scrollBody.scrollHeight - 4);
        scrollFade.hidden = !canScrollMore;
        scrollFade.setAttribute('data-visible', canScrollMore ? 'true' : 'false');
        subHintEl.textContent = hasOverflow
          ? `ทั้งหมด ${topics.length} ข้อ · เลื่อนดูได้`
          : `${topics.length} ข้อ · แตะพร็อพปลดล็อก [ลับ]`;
      };
      scrollBody.addEventListener('scroll', syncScrollCue, { passive: true });
      topicsWrap.append(sectionHead, scrollBody, scrollFade);
      setTimeout(syncScrollCue, 0);

      actionBar.append(
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press consult-btn-pitch',
          'data-act': 'open-pitch',
          text: 'เสนอคอร์ส & ปิดดีล',
          onClick: () => {
            audio.play('click');
            clearToast();
            consultPitchOpen = true;
            render();
          },
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press consult-btn-reject',
          'data-act': 'reject-client',
          text: 'ปฏิเสธเคส',
          onClick: () => {
            clearToast();
            rejectClient(state);
            audio.play('click');
            persist();
            showToast('เชิญลูกค้าออกจากคิวแล้ว');
            scene = 'hub';
            render();
          },
        })
      );
    } else {
      const courses = (data?.treatments?.courses || []).filter((c) => c.mode === consult.mode);
      const pitches = data?.treatments?.pitchStyles || [];
      scrollBody.append(
        h('div', { class: 'consult-section-head' }, [
          h('span', { text: 'เลือกคอร์สที่โฆษณาขาย (ยังไม่หักของจริง!)' }),
        ]),
        h('div', { class: 'course-list' }, courses.map((c) => h('button', {
          type: 'button',
          class: `select-card paper-press ${selectedCourseId === c.id ? 'selected' : ''}`,
          onClick: () => { selectedCourseId = c.id; audio.play('click'); render(); },
        }, [
          h('div', { class: 'card-top' }, [
            h('span', { text: c.name }),
            h('span', { class: 'lv-tag', text: fmtMoney(c.price) }),
          ]),
          h('div', { class: 'card-sub', text: c.desc }),
        ]))),
        h('div', { class: 'consult-section-head', style: 'margin-top:8px;' }, [
          h('span', { text: 'เลือกแนวการขาย' }),
        ]),
        h('div', { class: 'row-btns' }, pitches.map((p) => h('button', {
          type: 'button',
          class: `btn paper-press ${selectedPitchId === p.id ? (p.tone === 'red' ? 'btn-coral' : p.tone === 'yellow' ? 'btn-gold' : 'btn-primary') : 'btn-secondary'}`,
          text: `${p.label} (x${p.priceMult})`,
          onClick: () => { selectedPitchId = p.id; audio.play('click'); render(); },
        })))
      );
      topicsWrap.append(scrollBody);
      actionBar.append(
        h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press consult-btn-pitch',
          'data-act': 'confirm-pitch',
          text: 'ปิดดีล & เข้าตู้ยาหลังร้าน',
          onClick: () => {
            const r = pitchCourse(state, data, selectedCourseId, selectedPitchId);
            if (!r.ok) {
              audio.play('oops');
              persist();
              showToast('ลูกค้าต่อรองราคาไม่ผ่าน ลองลดคอร์สหรือเปลี่ยนแนวขาย');
              render();
              return;
            }
            audio.play('coin');
            clearToast();
            selectedGradeId = 'clinic_std';
            selectedTricks = new Set();
            useMysteryCrate = false;
            scene = 'cabinet_prep';
            persist();
            render();
          },
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press consult-btn-reject',
          text: 'กลับไปถามต่อ',
          onClick: () => { consultPitchOpen = false; render(); },
        })
      );
    }

    sceneRoot.append(h('div', { class: 'consult-stage' }, [topbar, roomStage, statusStrip, topicsWrap, actionBar]));
  }

  function renderCoursePitchScene() {
    const consult = state.activeConsult;
    if (!consult) {
      scene = 'hub';
      render();
      return;
    }
    const client = getClientById(data, consult.clientId);
    const look = resolveClientLook(consult, data?.clients, data?.archetypes);
    const rawDisplayName = consult.displayName || client?.name || 'ลูกค้าใหม่';
    const shortDisplayName = rawDisplayName.includes('·') ? rawDisplayName.split('·')[0].trim() : rawDisplayName;
    const modeLabel = data?.treatments?.modes?.[consult.mode]?.label || MODE_LABELS_TH[consult.mode] || 'หัตถการ';
    const secretLabels = data?.consultTopics?.secretLabels || {};
    const revealedList = Array.isArray(consult.revealedSecrets) ? consult.revealedSecrets : [];
    const liveExpression = consult.walkedOut
      ? 'annoyed'
      : (consult.consultExpression || (consult.patience < 45 ? 'suspicious' : 'neutral'));

    const courses = (data?.treatments?.courses || []).filter((c) => c.mode === consult.mode);
    const pitches = data?.treatments?.pitchStyles || [];
    const selectedCourse = courses.find((c) => c.id === selectedCourseId) || courses[1] || courses[0];
    if (selectedCourse && selectedCourse.id !== selectedCourseId) {
      selectedCourseId = selectedCourse.id;
    }
    const selectedPitch = pitches.find((p) => p.id === selectedPitchId) || pitches[0];
    const activeQuote = computeCoursePitchQuote(selectedCourse, selectedPitch);

    const pitchRiskShort = {
      direct: 'เสี่ยงต่ำ',
      upsell: 'หวังสูงขึ้น',
      hard_sell: 'ดราม่า+',
    };

    // 1. Compact Topbar (flex-shrink: 0)
    const topbar = h('div', { class: 'pitch-topbar', 'data-pitch-topbar': 'true' }, [
      h('div', { class: 'pitch-topbar-row' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press pitch-back-btn',
          'data-act': 'back-to-consult',
          onClick: () => {
            audio.play('click');
            clearToast();
            consultPitchOpen = false;
            render();
          },
        }, [createIcon('back', 14), h('span', { text: 'กลับไปถามต่อ' })]),
        h('div', { class: 'pitch-client-pill' }, [
          h('div', { class: 'mini-avatar-wrap' }, [
            createFaceSvg(look, {
              mode: 'consult',
              mood: 'neutral',
              expression: liveExpression,
              procedureMode: consult.mode,
              compact: true,
            }),
          ]),
          h('div', { class: 'pitch-client-info' }, [
            h('div', { class: 'pitch-client-name', text: shortDisplayName }),
            h('span', { class: 'lv-tag pitch-mode-tag', text: `โหมด: ${modeLabel}` }),
          ]),
        ]),
      ]),
      h('div', { class: 'pitch-clue-row', 'data-revealed-count': String(revealedList.length) }, revealedList.length > 0
        ? revealedList.map((s) => h('span', { class: 'tag-pill', 'data-secret-tag': s, text: secretLabels[s] || s }))
        : [h('span', { class: 'clue-empty-chip', 'data-empty-clues': 'true', text: 'ยังไม่รู้ใจลูกค้า' })]),
    ]);

    // 2. Scrollable Middle Body (flex: 1; min-height: 0; overscroll-behavior-y: contain)
    const body = h('div', { class: 'pitch-body', 'data-pitch-scroll': 'true' }, [
      h('div', { class: 'pitch-section-head' }, [
        h('span', { text: 'เลือกคอร์สที่โฆษณาขาย' }),
        h('span', { class: 'pitch-section-sub', text: 'ยังไม่หักของจริง' }),
      ]),
      h('div', { class: 'pitch-course-list', 'data-course-list': 'true' }, courses.map((c) => {
        const q = computeCoursePitchQuote(c, pitches[0]);
        const tierLabel = c.tier === 'gold_vip' ? 'พรีเมียม' : (c.tier === 'standard' ? 'มาตรฐาน' : 'โปรไฟไหม้');
        const expectPct = q.expectLevel === 'high' ? 100 : (q.expectLevel === 'medium' ? 66 : 34);
        return h('button', {
          type: 'button',
          class: `pitch-course-card paper-press ${selectedCourseId === c.id ? 'selected' : ''} tier-${c.tier}`,
          'data-course-id': c.id,
          onClick: () => {
            selectedCourseId = c.id;
            audio.play('click');
            render();
          },
        }, [
          h('div', { class: 'pitch-course-top' }, [
            h('span', { class: 'pitch-course-title', text: c.name }),
            h('span', { class: 'pitch-course-price', text: fmtMoney(c.price) }),
          ]),
          h('div', { class: 'pitch-expect-row' }, [
            h('span', { class: `pitch-expect-label level-${q.expectLevel}`, text: `ความคาดหวัง: ${q.expectLabel} (เกรด ${c.expectedGrade}+)` }),
            h('div', { class: 'pitch-expect-bar', 'aria-hidden': 'true' }, [
              h('div', { class: `pitch-expect-fill level-${q.expectLevel}`, style: `width:${expectPct}%` }),
            ]),
          ]),
          h('div', { class: 'pitch-course-desc', text: `${tierLabel} · ${c.desc}` }),
        ]);
      })),
      h('div', { class: 'pitch-section-head pitch-style-head' }, [
        h('span', { text: 'เลือกแนวการขาย' }),
        h('span', { class: 'pitch-section-sub', text: 'คูณราคาขายจริง' }),
      ]),
      h('div', { class: 'pitch-styles-grid', 'data-pitch-styles-grid': 'true' }, pitches.map((p) => {
        const q = computeCoursePitchQuote(selectedCourse, p);
        const isSel = selectedPitchId === p.id;
        return h('button', {
          type: 'button',
          class: `pitch-style-card paper-press tone-${p.tone} ${isSel ? 'selected' : ''}`,
          'data-pitch-id': p.id,
          onClick: () => {
            selectedPitchId = p.id;
            audio.play('click');
            render();
          },
        }, [
          h('span', { class: 'pitch-style-label', text: p.label }),
          h('span', { class: 'pitch-style-mult', text: `x${p.priceMult}` }),
          h('span', { class: 'pitch-style-price', text: fmtMoney(q.agreedPrice) }),
          h('span', { class: `pitch-style-risk tone-${p.tone}`, text: pitchRiskShort[p.id] || 'เสี่ยงต่ำ' }),
        ]);
      })),
    ]);

    // 3. Fixed Bottom CTA Bar (flex-shrink: 0)
    const footer = h('div', { class: 'pitch-footer', 'data-pitch-footer': 'true' }, [
      h('div', { class: 'pitch-footer-summary' }, [
        h('span', { class: 'pitch-footer-course', text: selectedCourse?.shortName || '' }),
        h('span', { class: 'pitch-footer-price', text: `ปิดดีล ${fmtMoney(activeQuote.agreedPrice)}` }),
      ]),
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press pitch-confirm-btn',
        'data-act': 'confirm-pitch',
        text: 'ปิดดีล & เปิดตู้ยาหลังร้าน',
        onClick: () => {
          const r = pitchCourse(state, data, selectedCourseId, selectedPitchId);
          if (!r.ok) {
            audio.play('oops');
            persist();
            showToast('ลูกค้าต่อรองราคาไม่ผ่าน ลองลดคอร์สหรือเปลี่ยนแนวขาย');
            render();
            return;
          }
          audio.play('coin');
          clearToast();
          selectedGradeId = 'clinic_std';
          selectedTricks = new Set();
          useMysteryCrate = false;
          scene = 'cabinet_prep';
          persist();
          render();
        },
      }),
    ]);

    sceneRoot.append(h('div', { class: 'pitch-stage', 'data-pitch-stage': 'true' }, [topbar, body, footer]));
  }

  /* ==================== SCENE 3: CABINET SWAP & MINIGAME ==================== */

  function renderCabinetPrepScene() {
    const activeCase = state.activeCase;
    if (!activeCase) {
      scene = 'hub';
      render();
      return;
    }
    const mode = activeCase.mode;
    const modeLabel = data?.treatments?.modes?.[mode]?.label || MODE_LABELS_TH[mode] || 'หัตถการ';
    const client = getClientById(data, activeCase.clientId);
    const look = resolveClientLook(activeCase, data?.clients, data?.archetypes);
    const rawDisplayName = activeCase.displayName || client?.name || 'ลูกค้าใหม่';
    const shortDisplayName = rawDisplayName.includes('·') ? rawDisplayName.split('·')[0].trim() : rawDisplayName;
    const secretLabels = data?.consultTopics?.secretLabels || {};
    const revealedList = Array.isArray(activeCase.revealedSecrets) ? activeCase.revealedSecrets : [];
    const knowsBoxWatch = revealedList.includes('box_checker') || revealedList.includes('undercover_inspector');

    const grades = data?.supplies?.grades || [];
    const allTricks = data?.supplies?.tricks || [];
    const mysteryCount = (state.mysteryCrates || []).filter((m) => m.mode === mode).length;
    const emergencyPrice = getSupplyUnitCost(data, mode, 'clinic_std', true);
    const totalUnlockedStock = grades.reduce((sum, g) => (
      isGradeUnlockedForMode(state, data, mode, g.id) ? sum + Math.max(0, state.stock?.[mode]?.[g.id] || 0) : sum
    ), 0);
    const isOutOfAllStock = totalUnlockedStock <= 0 && mysteryCount <= 0;
    const cheapestCost = getSupplyUnitCost(data, mode, 'counterfeit', false);
    const canAffordEmergency = (state.cash || 0) >= emergencyPrice;
    const canAffordCheapest = (state.cash || 0) >= cheapestCost;

    // Ensure selectedGradeId points to an available stock grade if current has 0 stock (unless using mystery)
    if (!useMysteryCrate && (state.stock?.[mode]?.[selectedGradeId] || 0) <= 0) {
      const firstAvail = grades.find((g) => isGradeUnlockedForMode(state, data, mode, g.id) && (state.stock?.[mode]?.[g.id] || 0) > 0);
      if (firstAvail) selectedGradeId = firstAvail.id;
    }

    const activeTricksArr = [...selectedTricks].filter((tid) => {
      const tr = allTricks.find((t) => t.id === tid);
      return tr && Array.isArray(tr.modes) && tr.modes.includes(mode);
    });
    const est = computeCabinetEstimate(data, activeCase, {
      gradeId: selectedGradeId,
      tricks: activeTricksArr,
      useMystery: useMysteryCrate,
      recoveryCut: getRecoveryCut(state),
    });

    // 1. Fixed Top Contract Bar (flex-shrink: 0)
    const clueBadgeNodes = [];
    if (knowsBoxWatch) {
      clueBadgeNodes.push(h('span', {
        class: 'cabinet-warn-pill danger',
        'data-box-watch-warning': 'true',
        text: 'ลูกค้าจ้องกล่อง!',
      }));
    } else if (revealedList.length > 0) {
      for (const s of revealedList.slice(0, 2)) {
        clueBadgeNodes.push(h('span', {
          class: 'cabinet-warn-pill info',
          'data-secret-tag': s,
          text: secretLabels[s] || s,
        }));
      }
    } else {
      clueBadgeNodes.push(h('span', {
        class: 'cabinet-warn-pill neutral',
        'data-unknown-client': 'true',
        text: 'ยังไม่รู้ใจลูกค้า',
      }));
    }

    const dealBar = h('div', { class: 'cabinet-deal-bar', 'data-cabinet-deal-bar': 'true' }, [
      h('div', { class: 'cabinet-deal-top' }, [
        h('div', { class: 'mini-avatar-wrap' }, [
          createFaceSvg(look, {
            mode: 'consult',
            mood: 'neutral',
            procedureMode: mode,
            compact: true,
          }),
        ]),
        h('div', { class: 'cabinet-deal-meta' }, [
          h('div', { class: 'cabinet-deal-client', text: `${shortDisplayName} · โหมด${modeLabel}` }),
          h('div', { class: 'cabinet-deal-course', text: `${activeCase.courseShortName || activeCase.courseName} · ${fmtMoney(activeCase.agreedPrice)}` }),
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-gold paper-press cabinet-emergency-btn',
          'data-act': 'emergency-buy',
          onClick: () => {
            const r = buySupply(state, data, mode, 'clinic_std', 1, true);
            if (!r.ok) {
              audio.play('deny');
              showToast(isOutOfAllStock
                ? 'เงินไม่พอสั่งด่วน ใช้ปุ่มช่วยด้านล่างหรือกลับไปซื้อของถูกที่แท็บคลังได้'
                : 'เงินสดไม่พอสั่งของด่วน เลือกของที่มีในตู้หรือกลับไปแท็บคลังได้');
              return;
            }
            audio.play('coin');
            selectedGradeId = 'clinic_std';
            useMysteryCrate = false;
            persist();
            showToast('สั่งของแท้คลินิกมาตรฐานด่วนเข้าตู้ยาแล้ว!');
            render();
          },
        }, [
          h('span', { class: 'emg-btn-top', text: 'สั่งแท้ด่วน +1' }),
          h('span', { class: 'emg-btn-price', text: fmtMoney(emergencyPrice) }),
        ]),
      ]),
      h('div', { class: 'cabinet-deal-flags' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press cabinet-back-btn',
          'data-act': 'cabinet-back-hub',
          onClick: () => {
            audio.play('click');
            clearToast();
            scene = 'hub';
            activeTab = 'clinic';
            render();
          },
        }, [createIcon('back', 14), h('span', { text: 'กลับหน้าร้าน' })]),
        h('span', { class: 'cabinet-expect-pill', text: `คาดหวังเกรด ${activeCase.expectedGrade}+` }),
        ...clueBadgeNodes,
      ]),
    ]);

    // 2. Scrollable Middle Body: 2x3 Supply Grid + 3-Col Grey Tricks (flex: 1; min-height: 0)
    const gradeGrid = h('div', { class: 'cabinet-grade-grid', 'data-supply-grid': 'true' }, grades.map((g) => {
      const qty = state.stock?.[mode]?.[g.id] || 0;
      const unlocked = isGradeUnlockedForMode(state, data, mode, g.id);
      const isSelected = !useMysteryCrate && selectedGradeId === g.id;
      const isSwap = g.grade < activeCase.expectedGrade;
      const unitCost = getSupplyUnitCost(data, mode, g.id, false);
      const modeEffect = getSupplyModeEffect(g, mode);

      return h('button', {
        type: 'button',
        class: `supply-card paper-press ${isSelected ? 'selected' : ''} ${isSwap ? 'is-swap' : ''} ${!unlocked ? 'is-locked' : ''}`,
        disabled: !unlocked || qty <= 0,
        'data-grade-id': g.id,
        'data-grade-num': String(g.grade),
        onClick: () => {
          selectedGradeId = g.id;
          useMysteryCrate = false;
          audio.play('click');
          render();
        },
      }, [
        isSwap && unlocked ? h('span', {
          class: `swap-badge ${isSelected ? 'active' : ''}`,
          'data-swap-badge': 'true',
          text: 'สับของ!',
        }) : null,
        h('div', { class: 'supply-card-head' }, [
          h('div', { class: 'supply-icon-slot' }, [
            createSupplyIcon(g.id, { size: 42, locked: !unlocked }, mode),
          ]),
          h('div', { class: 'supply-head-info' }, [
            h('div', { class: 'supply-short-name', text: getSupplyNames(g, mode).shortName }),
            h('div', { class: 'supply-meta-row' }, [
              h('span', { class: `supply-stock-chip ${qty <= 0 ? 'empty' : ''}`, text: unlocked ? `มี ${qty}` : 'ล็อก Lv.3' }),
              h('span', { class: 'supply-cost-text', text: fmtMoney(unitCost) }),
            ]),
          ]),
        ]),
        h('div', { class: 'supply-effect-text', 'data-supply-effect': 'true' }, effectLines(unlocked ? modeEffect : 'อัปห้อง Lv.3 เพื่อปลดล็อก')),
      ]);
    }));

    if (mysteryCount > 0) {
      gradeGrid.appendChild(h('button', {
        type: 'button',
        class: `supply-card supply-mystery-card paper-press ${useMysteryCrate ? 'selected' : ''}`,
        'data-mystery-card': 'true',
        onClick: () => { useMysteryCrate = true; audio.play('click'); render(); },
      }, [
        h('div', { class: 'card-top' }, [
          h('span', { text: 'เปิดกล่องลังปริศนา (สุ่มเกรดตอนลงมือ)' }),
          h('span', { class: 'tag-pill festive', text: `มี ${mysteryCount}` }),
        ]),
        h('div', { class: 'supply-effect-text', text: 'ลุ้นว่าจะได้ของพรีเมียมหรือของตลาดมืด!' }),
      ]));
    }

    const trickModeHint = (t) => {
      const m = t.modes || [];
      if (m.length === 1 && m[0] === 'inject') return 'เฉพาะโหมดฉีด';
      if (!m.includes('inject')) return 'ลงมีด/ผ่าตัด';
      return 'ใช้ได้ทุกโหมด';
    };

    const tricksGrid = h('div', { class: 'cabinet-tricks-grid', 'data-tricks-grid': 'true' }, allTricks.map((t) => {
      const usable = Array.isArray(t.modes) && t.modes.includes(mode);
      const active = usable && selectedTricks.has(t.id);
      const badgeText = !usable
        ? trickModeHint(t)
        : (t.flatFee > 0 ? `+${fmtMoney(t.flatFee)}` : `-${Math.round(t.costSaveRatio * 100)}%`);

      return h('button', {
        type: 'button',
        class: `trick-chip-btn paper-press ${active ? 'selected' : ''} ${usable ? '' : 'disabled-mode'}`,
        disabled: !usable,
        'data-trick-id': t.id,
        'data-trick-usable': usable ? 'true' : 'false',
        onClick: () => {
          if (!usable) return;
          if (active) selectedTricks.delete(t.id);
          else selectedTricks.add(t.id);
          audio.play('click');
          render();
        },
      }, [
        h('div', { class: 'trick-chip-top' }, [
          createTrickIconSvg(t.id, { size: 22 }),
          h('span', { class: `trick-cost-pill ${active ? 'active' : ''}`, text: badgeText }),
        ]),
        h('span', { class: 'trick-chip-name', text: t.shortName || t.name }),
      ]);
    }));

    const rescueBox = isOutOfAllStock && !canAffordEmergency
      ? h('div', { class: 'cabinet-rescue-box', 'data-cabinet-rescue': 'true' }, [
          h('div', {
            class: 'cabinet-rescue-text',
            text: canAffordCheapest
              ? `ของห้องนี้หมด และเงินไม่พอสั่งของแท้ด่วน ซื้อของเกรดถูกสุด (${fmtMoney(cheapestCost)}) หรือยกเลิกเคสนี้ได้`
              : 'ของห้องนี้หมดและเงินไม่พอซื้อของ งัดของเหลือท้ายตู้ฟรี (เกรดต่ำสุด) มาแก้ขัด หรือยกเลิกเคสนี้ได้',
          }),
          h('div', { class: 'cabinet-rescue-actions' }, [
            canAffordCheapest
              ? h('button', {
                  type: 'button',
                  class: 'btn btn-gold paper-press cabinet-rescue-btn',
                  'data-act': 'cabinet-buy-cheapest',
                  text: `ซื้อถูกสุด +1 (${fmtMoney(cheapestCost)})`,
                  onClick: () => {
                    const r = buySupply(state, data, mode, 'counterfeit', 1, false);
                    if (!r.ok) { audio.play('deny'); showToast('เงินสดไม่พอซื้อของเกรดถูกสุด'); return; }
                    audio.play('coin');
                    selectedGradeId = 'counterfeit';
                    useMysteryCrate = false;
                    persist();
                    showToast('ซื้อของเกรดถูกสุดเข้าตู้ยาแล้ว!');
                    render();
                  },
                })
              : h('button', {
                  type: 'button',
                  class: 'btn btn-gold paper-press cabinet-rescue-btn',
                  'data-act': 'cabinet-claim-backup',
                  text: 'งัดของเหลือท้ายตู้ +1 (ฟรี)',
                  onClick: () => {
                    const r = claimEmergencyBackupSupply(state, data, mode);
                    if (!r.ok) { audio.play('deny'); showToast('ยังใช้ของที่มีหรือซื้อของในคลังได้อยู่'); return; }
                    audio.play('coin');
                    selectedGradeId = 'counterfeit';
                    useMysteryCrate = false;
                    persist();
                    showToast('งัดของเหลือท้ายตู้มาแก้ขัด 1 ชุดแล้ว (ระวังเสี่ยงแฉ!)');
                    render();
                  },
                }),
            h('button', {
              type: 'button',
              class: 'btn btn-secondary paper-press cabinet-rescue-btn',
              'data-act': 'cabinet-cancel-case',
              text: 'ยกเลิกเคสนี้',
              onClick: () => {
                const r = cancelActiveCase(state);
                if (!r.ok) { audio.play('deny'); return; }
                audio.play('click');
                clearToast();
                scene = 'hub';
                activeTab = 'clinic';
                persist();
                showToast(r.wasFixJob ? 'พักเคสงานแก้ไว้ก่อน กลับหน้าร้านแล้ว' : 'ยกเลิกเคสนี้แล้ว กลับหน้าร้านได้เลย');
                render();
              },
            }),
          ]),
        ])
      : null;

    const body = h('div', { class: 'cabinet-prep-body', 'data-cabinet-scroll': 'true' }, [
      rescueBox,
      gradeGrid,
      h('div', { class: 'cabinet-tricks-section' }, [
        h('div', { class: 'cabinet-section-head' }, [
          h('span', { text: 'ทริกสายเทาเสริม' }),
          h('span', { class: 'cabinet-section-sub', text: 'แตะเปิด/ปิดเพื่อกดต้นทุน' }),
        ]),
        tricksGrid,
      ]),
    ]);

    // 3. Fixed Bottom Profit Summary & Primary CTA (flex-shrink: 0)
    const isRiskyAction = est.riskLevel !== 'safe';
    const footer = h('div', { class: 'cabinet-prep-footer', 'data-cabinet-footer': 'true' }, [
      h('div', { class: 'cabinet-profit-bar', 'data-profit-summary': 'true' }, [
        h('span', {
          class: 'cabinet-profit-math',
          text: `ขาย ${fmtMoney(est.agreedPrice)} − ทุนจริง ${fmtMoney(est.effectiveCost)} = กำไร ${fmtMoney(est.projectedProfit)}`,
        }),
        h('span', {
          class: `cabinet-risk-chip level-${est.riskLevel}`,
          'data-risk-chip': est.riskLevel,
          text: est.riskLabel,
        }),
      ]),
      createDealHint(est),
      h('button', {
        type: 'button',
        class: `btn ${isRiskyAction ? 'btn-coral' : 'btn-primary'} paper-press cabinet-go-btn`,
        'data-act': 'start-minigame',
        text: 'ลงมือทำหัตถการ!',
        onClick: () => {
          const r = selectCabinetLoadout(state, data, {
            gradeId: selectedGradeId,
            tricks: activeTricksArr,
            useMystery: useMysteryCrate,
          });
          if (!r.ok) {
            audio.play('deny');
            showToast('ของเกรดนี้หมดสต็อก กด "สั่งแท้ด่วน +1" หรือเลือกเกรดอื่น');
            return;
          }
          clearToast();
          if (r.loadout.boxCaught) {
            audio.play('boxCheck');
          } else {
            audio.play('glove');
          }
          scene = 'minigame';
          persist();
          render();
        },
      }),
    ]);

    sceneRoot.append(h('div', { class: 'cabinet-prep-stage', 'data-cabinet-stage': 'true' }, [dealBar, body, footer]));
  }

  /** One line on what the picked supply does to this deal later on. */
  function createDealHint(est) {
    if (est.matchTip > 0) return h('div', { class: 'cabinet-deal-hint is-good', 'data-deal-hint': 'tip', text: `ของตรงปก · ได้ 4 ดาวขึ้นไป ทิปเพิ่ม ${fmtMoney(est.matchTip)}` });
    if (est.lateRiskPct > 0) return h('div', { class: 'cabinet-deal-hint is-warn', 'data-deal-hint': 'late', text: `เสี่ยง ${est.lateRiskPct}% โดนแฉทีหลังและเคลมเงินคืนครึ่งหนึ่ง` });
    return null;
  }

  function renderMinigameScene() {
    const activeCase = state.activeCase;
    if (!activeCase || !activeCase.loadout) {
      scene = 'hub';
      render();
      return;
    }

    clearToast();
    const mode = activeCase.mode || 'inject';
    const modeLabel = data?.treatments?.modes?.[mode]?.label || MODE_LABELS_TH[mode] || 'หัตถการ';
    const client = getClientById(data, activeCase.clientId);
    const look = resolveClientLook(activeCase, data?.clients, data?.archetypes);
    const rawDisplayName = activeCase.displayName || client?.name || 'ลูกค้าใหม่';
    const shortDisplayName = rawDisplayName.includes('·') ? rawDisplayName.split('·')[0].trim() : rawDisplayName;
    const gradeSpec = getGradeSpec(data, activeCase.loadout.gradeId);
    const gradeShortLabel = gradeSpec ? getSupplyNames(gradeSpec, mode).shortName : (activeCase.loadout.gradeName || 'แท้มาตรฐาน');

    // 1. Compact Treatment Topbar (flex-shrink: 0)
    const topbar = h('div', { class: 'treatment-topbar', 'data-treatment-topbar': 'true' }, [
      h('div', { class: 'treatment-title-col' }, [
        h('div', { class: 'treatment-client-name', text: shortDisplayName }),
        h('div', { class: 'treatment-mode-sub', text: `ห้องหัตถการ · โหมด${modeLabel}` }),
      ]),
      h('div', { class: 'treatment-supply-pill', 'data-supply-badge': activeCase.loadout.gradeId || 'clinic_std' }, [
        createSupplyIcon(activeCase.loadout.gradeId || 'clinic_std', { size: 24 }, mode),
        h('span', { class: 'treatment-supply-label', text: gradeShortLabel }),
      ]),
    ]);

    // 2. Single-location Bust Warning Banner (NEVER duplicated in bottom toast!)
    const bustBanner = activeCase.loadout.boxCheckMessage
      ? h('div', {
        class: 'treatment-bust-banner',
        'data-bust-banner': 'true',
        role: 'alert',
        text: activeCase.loadout.boxCheckMessage,
      })
      : null;

    // 3. Instruction & Live Progress Strip (flex-shrink: 0)
    const statusTextEl = h('span', { class: 'treatment-status-text', text: 'เตรียมลงมือ...' });
    const progressLabelEl = h('span', { class: 'treatment-progress-label', text: '' });
    const progressFillEl = h('div', { class: 'treatment-progress-fill', style: 'width:0%' });
    const instructionBar = h('div', { class: 'treatment-instruction-bar', 'data-treatment-instruction': 'true' }, [
      h('div', { class: 'treatment-instruction-row' }, [statusTextEl, progressLabelEl]),
      h('div', { class: 'treatment-progress-track', 'aria-hidden': 'true' }, [progressFillEl]),
    ]);

    // 4. 3-Layer Papercut Treatment Stage (Layer 1: Bed/Room -> Layer 2: Real Client Bust + Bib -> Layer 3: Minigame SVG)
    let currentExpr = activeCase.loadout.boxCaught ? 'suspicious' : 'neutral';
    const faceSlot = h('div', { class: 'treatment-face-slot', 'data-real-face': 'true' });
    const mountClientFace = (expr) => {
      clearNode(faceSlot);
      faceSlot.appendChild(createFaceSvg(look, {
        mode: 'consult',
        mood: 'neutral',
        expression: expr === 'brow_off' ? 'annoyed' : expr,
        browOff: expr === 'brow_off',
        procedureMode: mode,
        clues: [],
        compact: false,
      }));
    };
    mountClientFace(currentExpr);

    const alignedFrame = h('div', { class: 'treatment-aligned-frame', 'data-aligned-frame': 'true' }, [
      faceSlot,
      createTreatmentBibSvg({ mode }),
    ]);

    const stageWrap = h('div', { class: `treatment-stage-wrap mode-${mode}`, 'data-treatment-stage': 'true' }, [
      createTreatmentBackdropSvg({ mode }),
      alignedFrame,
    ]);

    // 5. Fixed Bottom Secondary Action Button (flex-shrink: 0, >= 44px, bottom <= 844px)
    const autoBtn = h('button', {
      type: 'button',
      class: 'btn btn-secondary paper-press treatment-auto-btn',
      'data-act': 'auto-minigame',
      text: 'ให้คลินิกจัดการออโต้',
    });
    const footer = h('div', { class: 'treatment-footer', 'data-treatment-footer': 'true' }, [autoBtn]);

    const shell = h('div', { class: 'treatment-shell', 'data-treatment-shell': 'true' }, [
      topbar,
      bustBanner,
      instructionBar,
      stageWrap,
      footer,
    ]);
    sceneRoot.append(shell);

    cleanupMinigame();
    const startMinigame = () => { activeMinigameHandle = mountMinigame(alignedFrame, {
      mode,
      loadout: activeCase.loadout,
      stageHost: alignedFrame,
      autoBtn,
      hasBeard: hasFullBeard(look),
      onSound: (s) => audio.play(s),
      onStatusChange: (msg) => { statusTextEl.textContent = msg; },
      onProgressChange: (pct, label) => {
        progressFillEl.style.width = `${Math.round(pct)}%`;
        if (label !== undefined) progressLabelEl.textContent = label;
      },
      onExpressionChange: (nextExpr) => {
        if (!nextExpr || nextExpr === currentExpr) return;
        currentExpr = nextExpr;
        mountClientFace(currentExpr);
      },
      onComplete: (scoreObj) => {
        const res = completeProcedure(state, data, scoreObj);
        if (res.ok) {
          audio.play({ 5: 'fanfare', 4: 'good', 3: 'meh' }[res.result.stars] || 'fail');
          scene = 'result';
          persist();
          render();
        }
      },
    }); };
    coach.whenReady(state, startMinigame); // a new player reads how to play before the clock starts
  }

  /* ==================== SCENE 4: BEFORE/AFTER & EXCUSES ==================== */

  function createPaperStarsSvg(stars = 0) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 110 20');
    svg.setAttribute('class', 'ba-stars-svg');
    svg.setAttribute('aria-hidden', 'true');
    const count = Math.max(0, Math.min(5, Math.round(Number(stars) || 0)));
    for (let i = 0; i < 5; i += 1) {
      const cx = 11 + i * 22;
      const cy = 10;
      const pts = [];
      for (let k = 0; k < 10; k += 1) {
        const ang = (-Math.PI / 2) + (k * Math.PI) / 5;
        const r = k % 2 === 0 ? 8.6 : 3.9;
        pts.push(`${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`);
      }
      const shadow = document.createElementNS(NS, 'polygon');
      shadow.setAttribute('points', pts.join(' '));
      shadow.setAttribute('transform', 'translate(0,1.2)');
      shadow.setAttribute('fill', i < count ? '#C98A1A' : '#D5C6AE');
      shadow.setAttribute('stroke', 'none');
      svg.appendChild(shadow);

      const star = document.createElementNS(NS, 'polygon');
      star.setAttribute('points', pts.join(' '));
      star.setAttribute('fill', i < count ? '#F2B830' : '#EAE0CE');
      star.setAttribute('stroke', 'none');
      svg.appendChild(star);
    }
    return svg;
  }

  function createStudioArrowSvg() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 28 28');
    svg.setAttribute('class', 'ba-arrow-svg');
    svg.setAttribute('aria-hidden', 'true');
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', '14');
    circle.setAttribute('cy', '14');
    circle.setAttribute('r', '13');
    circle.setAttribute('fill', '#E8D8BC');
    circle.setAttribute('stroke', 'none');
    svg.appendChild(circle);

    const inner = document.createElementNS(NS, 'circle');
    inner.setAttribute('cx', '14');
    inner.setAttribute('cy', '13.2');
    inner.setAttribute('r', '11.5');
    inner.setAttribute('fill', '#FFFDF8');
    inner.setAttribute('stroke', 'none');
    svg.appendChild(inner);

    const arrow = document.createElementNS(NS, 'path');
    arrow.setAttribute('d', 'M8.5 11.7 H15.2 V8.8 L21.2 13.5 L15.2 18.2 V15.3 H8.5 Z');
    arrow.setAttribute('fill', '#4A7C6F');
    arrow.setAttribute('stroke', 'none');
    svg.appendChild(arrow);
    return svg;
  }

  function fmtSignedNum(val, suffix = '', decimals = 0) {
    const n = Number(val) || 0;
    const abs = decimals > 0 ? Math.abs(n).toFixed(decimals) : Math.abs(Math.round(n)).toLocaleString('th-TH');
    if (n > 0) return `+${abs}${suffix}`;
    if (n < 0) return `-${abs}${suffix}`;
    return `0${suffix}`;
  }

  function renderResultScene() {
    const res = state.lastResult;
    if (!res) {
      scene = 'hub';
      render();
      return;
    }
    clearToast();

    const client = getClientById(data, res.clientId);
    const look = resolveClientLook(res, data?.clients, data?.archetypes);
    const resultClientLabel = res.displayName
      ? (res.displayName.includes('·') || !res.roleLabel
        ? res.displayName
        : `${res.displayName} · ${res.roleLabel}`)
      : (res.clientName || client?.name || 'ลูกค้าคลินิก');

    const safeMode = MODES.includes(res.mode) ? res.mode : 'inject';
    const courseLabel = resolveCourseDisplayLabel(data, {
      courseId: res.courseId,
      courseName: res.courseName,
      mode: safeMode,
    });
    const resultTitle = res.legendTitle && !(safeMode === 'inject' && /(ดั้งคม|ดั้งเอียง|สันจมูก|รอยปะ|คิ้ว)/.test(res.legendTitle))
      ? res.legendTitle
      : resolveResultTitle(safeMode, res.stars, res.failStyle, 0);

    const stampTone = res.stars >= 4 ? 'high' : (res.stars === 3 ? 'mid' : 'low');
    const stampText = res.stars >= 4 ? 'สวยปัง!' : (res.stars === 3 ? 'พอไหว' : 'พลาดฮา!');

    const gradeId = res.gradeId || (data?.supplies?.grades || []).find((g) => g.name === res.gradeName)?.id || 'clinic_std';
    const isSwapped = typeof res.isSwappedDown === 'boolean'
      ? res.isSwappedDown
      : Boolean(res.openedMystery || Number(res.gradeNum || 4) < Number(res.expectedGrade || 4) || Number(res.gradeNum || 4) <= 2 || (res.trickIds || []).length > 0);

    const trickNames = (res.trickIds || [])
      .map((tid) => (data?.supplies?.tricks || []).find((t) => t.id === tid)?.shortName)
      .filter(Boolean);

    const bonusTotal = Number(res.vipTip || 0) + Number(res.fixBonus || 0) + Number(res.matchTip || 0) + Number(res.boothTip || 0);
    const revenue = Number.isFinite(Number(res.revenue))
      ? Number(res.revenue)
      : (Number(res.agreedPrice || 0) + bonusTotal);
    const effectiveCost = Math.max(0, Math.round(Number(res.effectiveCost || 0)));
    const profit = Number.isFinite(Number(res.profit)) ? Math.round(Number(res.profit)) : (revenue - effectiveCost);
    const bonusNote = bonusTotal > 0
      ? `รวมโบนัส +${fmtMoney(bonusTotal)}`
      : 'รับสดเข้ากระเป๋า';
    // Built from the case itself, so results stored by older versions get the same wording
    const costNoteLines = getCostSourceNote(res.trickIds) === 'หักสต็อก + ทริก'
      ? ['(หักสต็อก', '+ ทริก)']
      : ['(หักซื้อ', 'สต็อกแล้ว)'];
    const refundPaid = Number(res.excuseOutcome?.refundAmount || 0) > 0;

    // 1) Before / After Studio Review Card
    const studioCard = h('section', { class: `ba-studio-card ba-tone-${stampTone}`, 'data-result-mode': safeMode }, [
      h('div', { class: 'ba-studio-head' }, [
        h('div', { class: 'ba-studio-title-wrap' }, [
          h('h2', { class: 'ba-studio-title', text: resultTitle }),
          h('div', { class: 'ba-studio-client', text: resultClientLabel }),
          res.viralTag ? h('div', { class: 'ba-viral-pill', 'data-viral-tag': '', text: `เคสไวรัล · ${res.viralTag}` }) : null,
          client?.note ? h('div', { class: 'client-note', 'data-client-note': '', text: client.note }) : null,
        ]),
        h('span', { class: `ba-stamp ba-stamp-${stampTone}`, text: stampText }),
      ]),
      h('div', { class: 'ba-stars-bar' }, [
        createPaperStarsSvg(res.stars),
        h('span', { class: 'ba-stars-meta', text: `${res.stars} / 5 ดาว · ${res.score} คะแนน` }),
      ]),
      h('div', { class: 'ba-studio-pair' }, [
        h('div', { class: 'ba-photo-frame ba-photo-before' }, [
          h('span', { class: 'ba-tab-pill ba-tab-before', text: 'ก่อนทำ' }),
          h('div', { class: 'ba-face-slot' }, [
            createCaseFace(look, { mode: 'before', mood: 'neutral', procedureMode: safeMode, compact: true }),
          ]),
        ]),
        h('div', { class: 'ba-arrow-badge', 'aria-hidden': 'true' }, [createStudioArrowSvg()]),
        h('div', { class: `ba-photo-frame ba-photo-after ba-after-${stampTone}` }, [
          h('span', { class: `ba-tab-pill ba-tab-after-${stampTone}`, text: 'หลังทำ' }),
          h('div', { class: 'ba-face-slot' }, [
            createCaseFace(look, { mode: 'after', mood: res.faceMood, procedureMode: safeMode, defectType: res.failStyle, failStyle: res.failStyle, compact: true }),
          ]),
        ]),
      ]),
    ]);

    // 2) Case Receipt & 3-Column Accounting Block
    const supplyIconWrap = h('span', { class: 'result-supply-icon', 'data-supply-grade': gradeId }, [
      createSupplyIcon(gradeId, { size: 24 }, safeMode),
    ]);

    const receiptCard = h('section', { class: 'result-receipt' }, [
      h('div', { class: 'result-receipt-row' }, [
        h('span', { class: 'result-receipt-k', text: 'คอร์สที่ขาย:' }),
        h('span', { class: 'result-receipt-v', 'data-testid': 'result-course-label', text: courseLabel }),
      ]),
      h('div', { class: 'result-receipt-row result-receipt-supply' }, [
        h('span', { class: 'result-receipt-k', text: 'ของที่ใช้จริง:' }),
        h('div', { class: 'result-supply-val' }, [
          supplyIconWrap,
          h('span', { class: 'result-supply-name', text: res.gradeName || 'ของแท้คลินิกมาตรฐาน' }),
          h('span', {
            class: `result-honest-badge ${isSwapped ? 'is-swap' : 'is-honest'}`,
            text: isSwapped ? 'แอบสับ' : 'ตรงปก',
          }),
          trickNames.length ? h('span', { class: 'result-trick-pill', text: `+ ${trickNames.join(' · ')}` }) : null,
        ]),
      ]),
      h('div', { class: 'result-acct-grid' }, [
        h('div', { class: 'result-acct-cell is-rev' }, [
          h('span', { class: 'result-acct-label', text: 'รายรับเคส' }),
          h('strong', { class: 'result-acct-num', text: `+${fmtMoney(revenue)}` }),
          h('span', { class: 'result-acct-note', text: bonusNote }),
        ]),
        h('div', { class: 'result-acct-cell is-cost' }, [
          h('span', { class: 'result-acct-label', text: 'ต้นทุนของที่ใช้' }),
          h('strong', { class: 'result-acct-num', text: fmtMoney(effectiveCost) }),
          h('span', { class: 'result-acct-note', 'data-cost-note': '' }, costNoteLines.map((line) => h('span', { class: 'result-note-line', text: line }))),
        ]),
        h('div', { class: `result-acct-cell is-profit ${profit < 0 ? 'is-neg' : ''}` }, [
          h('span', { class: 'result-acct-label', text: 'กำไรสุทธิ' }),
          h('strong', { class: 'result-acct-num', text: fmtMoney(profit) }),
          h('span', { class: 'result-acct-note', 'data-profit-note': '', text: refundPaid ? 'หลังหักทุนและคืนเงิน' : 'รายรับ − ต้นทุน' }),
        ]),
      ]),
      res.boxCheckMessage ? h('div', { class: 'result-alert-bar is-danger', text: res.boxCheckMessage }) : null,
      res.viralOutcome === 'boom' ? h('div', { class: 'result-alert-bar is-bonus', text: `ไวรัลปัง! ${res.viralTag} พาชื่อเสียงพุ่งและลดเพจแฉ` }) : null,
      res.viralOutcome === 'drama' ? h('div', { class: 'result-alert-bar is-danger', text: `ไวรัลดราม่า! ${res.viralTag} แชร์สนั่นจนเพจแฉพุ่ง` }) : null,
      Array.isArray(res.newlyUnlocked) && res.newlyUnlocked.length
        ? h('div', { class: 'result-alert-bar is-bonus', 'data-achieve-unlock': '', text: `ปลดล็อกฉายาใหม่: ${res.newlyUnlocked.map((a) => a.title).join(' · ')}` })
        : null,
      res.christmasJustUnlocked ? h('div', { class: 'result-alert-bar is-festive', text: 'ปลดล็อกไฟคริสต์มาสเต็มตึก + โบนัส 3,500 บ.!' }) : null,
      res.isFixJob && res.stars >= 4 ? h('div', { class: 'result-alert-bar is-bonus', text: 'งานแก้เทพ! รับโบนัสกู้ชื่อ +800 บ.' }) : null,
    ]);

    // 3) Lower Half Content: Client Reaction (3-5★) OR Bluff Block (1-2★ / below expectation)
    let lowerSection = null;
    // About the case itself, so it sits above the excuses and not beside the numbers an excuse causes
    const recoveryNote = res.recoveryPct ? h('div', { class: 'result-followup-line', 'data-recovery-note': String(res.recoveryPct), text: `ได้นอนห้องพักฟื้น เคสนี้เลยเสียหายน้อยลง ${res.recoveryPct}%` }) : null;
    const isSpecialClient = Boolean(res.isFestive || client?.festive || res.clientTier === 'vip' || client?.tier === 'vip');

    if (res.needsExcuse) {
      if (res.excuseUsed && res.excuseOutcome) {
        const out = res.excuseOutcome;
        const outcomeOk = Boolean(out.success);
        const deltaChips = [];
        deltaChips.push(h('span', {
          class: `result-delta-chip ${Number(out.pageRiskDelta || 0) > 0 ? 'is-bad' : 'is-good'}`,
          text: `เพจแฉ ${fmtSignedNum(out.pageRiskDelta || 0, '%')}`,
        }));
        deltaChips.push(h('span', {
          class: `result-delta-chip ${Number(out.reputationDelta || 0) < 0 ? 'is-bad' : 'is-good'}`,
          text: `ชื่อเสียง ${fmtSignedNum(out.reputationDelta || 0, ' ดาว', 2)}`,
        }));
        if (Number(out.refundAmount || 0) > 0) {
          deltaChips.push(h('span', {
            class: 'result-delta-chip is-warn',
            text: `คืนเงิน -${fmtMoney(out.refundAmount)}`,
          }));
        }

        lowerSection = h('section', { class: `result-bluff-outcome ${outcomeOk ? 'is-ok' : 'is-fail'}` }, [
          h('div', { class: 'result-bluff-outcome-head' }, [
            h('span', {
              class: `result-bluff-status ${outcomeOk ? 'is-ok' : 'is-fail'}`,
              text: outcomeOk ? 'แถรอดหวุดหวิด!' : (out.countered ? 'โดนสวนกลับเต็ม ๆ!' : 'ลูกค้าไม่เชื่อ!'),
            }),
            out.excuseLabel ? h('span', { class: 'result-bluff-used', text: `มุกที่ใช้: ${out.excuseLabel}` }) : null,
          ]),
          h('div', { class: 'result-speech-bubble is-bluff', text: `“${out.reply}”` }),
          h('div', { class: 'result-delta-row' }, deltaChips),
        ]);
      } else {
        const excuseMeta = {
          wait_7_days: { hint: 'เสี่ยงเพจแฉ +18% · แพ้คนรีบใช้หน้า', tone: 'warn' },
          room_lighting: { hint: 'เสี่ยงเพจแฉ +15% · แพ้สายรีวิว', tone: 'warn' },
          free_fix_refund: { hint: `คืนเงิน ${fmtMoney(Math.round(Number(res.agreedPrice || 0) * 0.35))} · รอดสูง 92%`, tone: 'safe' },
        };
        const excuseBtns = (data?.reviews?.excuses || []).map((ex) => {
          const meta = excuseMeta[ex.id] || { hint: 'เสี่ยงเพจแฉตามเคส', tone: 'warn' };
          return h('button', {
            type: 'button',
            class: `result-bluff-btn paper-press is-${meta.tone}`,
            'data-excuse-id': ex.id,
            onClick: () => {
              const out = applyExcuse(state, data, ex.id);
              audio.play(out.outcome?.success ? 'good' : 'oops');
              persist();
              render();
            },
          }, [
            h('span', { class: 'result-bluff-btn-title', text: resolveExcuseLabel(ex, safeMode) }),
            h('span', { class: 'result-bluff-btn-hint', text: meta.hint }),
          ]);
        });

        const badLine = res.stars <= 2 ? getRequestReaction(data, res) : null;
        lowerSection = h('section', { class: 'result-bluff-card' }, [
          badLine ? h('div', { class: 'result-speech-bubble is-bluff', text: `“${formatClientLine(data, res, badLine)}”` }) : null,
          h('div', { class: 'result-bluff-head' }, [
            h('h3', { class: 'result-bluff-title', text: 'งานต่ำกว่าที่ลูกค้าหวัง! เลือกมุกแถแก้สถานการณ์' }),
          ]),
          recoveryNote,
          h('div', { class: 'result-bluff-list' }, excuseBtns),
        ]);
      }
    } else {
      // Always rebuilt from the record so results stored by older versions also speak with the right voice.
      const askedLine = getRequestReaction(data, res);
      const firstReaction = askedLine ? formatClientLine(data, res, askedLine) : getClientFirstReaction(safeMode, res.stars, {
        isFestive: Boolean(res.isFestive || client?.festive),
        isVip: Boolean(res.clientTier === 'vip' || client?.tier === 'vip'),
        speaker: resolveRecordSpeaker(data, res),
      });
      const repDelta = Number.isFinite(Number(res.repDelta))
        ? Number(res.repDelta)
        : (res.stars >= 5 ? 0.16 : res.stars === 4 ? 0.08 : 0);
      const pageDelta = Number.isFinite(Number(res.pageRiskDelta)) ? Number(res.pageRiskDelta) : (res.stars === 5 ? -3 : 0);
      const inspDelta = Number.isFinite(Number(res.inspectRiskDelta)) ? Number(res.inspectRiskDelta) : 0;

      const xmasDone = (state.christmasCompletedIds || []).length;
      const delayedNote = res.delayedScheduled
        ? 'เตือน: ของที่ใช้มีสิทธิ์ออกอาการและโดนรีวิวย้อนหลังในอีก 3–7 วัน'
        : 'รีวิวย้อนหลังจะเข้าในอีก 3–7 วัน เพื่อติดตามผลหลังทำ';

      lowerSection = h('section', { class: 'result-reaction-card' }, [
        h('div', { class: 'result-reaction-head' }, [
          h('h3', { class: 'result-reaction-title', text: 'ปฏิกิริยาลูกค้า & ผลต่อเนื่อง' }),
          isSpecialClient
            ? h('span', {
                class: `result-special-pill ${(res.isFestive || client?.festive) ? 'is-festive' : 'is-vip'}`,
                text: (res.isFestive || client?.festive) ? 'คริสต์มาส · เก็บลงรีวิวแล้ว' : 'VIP · เก็บลงรีวิวแล้ว',
              })
            : h('span', { class: 'result-saved-pill', text: 'เก็บเข้า รีวิว & ผลงาน แล้ว' }),
        ]),
        h('div', { class: 'result-speech-bubble', text: `“${firstReaction}”` }),
        h('div', { class: 'result-impact-grid' }, [
          h('div', { class: `result-impact-item ${repDelta > 0 ? 'is-good' : (repDelta < 0 ? 'is-bad' : '')}` }, [
            h('span', { class: 'result-impact-k', text: 'ชื่อเสียง' }),
            h('strong', { class: 'result-impact-v', text: fmtSignedNum(repDelta, ' ดาว', 2) }),
          ]),
          h('div', { class: `result-impact-item ${pageDelta < 0 ? 'is-good' : (pageDelta > 0 ? 'is-bad' : '')}` }, [
            h('span', { class: 'result-impact-k', text: 'เพจแฉ' }),
            h('strong', { class: 'result-impact-v', text: fmtSignedNum(pageDelta, '%') }),
          ]),
          h('div', { class: `result-impact-item ${inspDelta < 0 ? 'is-good' : (inspDelta > 0 ? 'is-bad' : '')}` }, [
            h('span', { class: 'result-impact-k', text: 'สายตรวจ' }),
            h('strong', { class: 'result-impact-v', text: fmtSignedNum(inspDelta, '%') }),
          ]),
        ]),
        h('div', { class: 'result-followup-notes' }, [
          h('div', { class: `result-followup-line ${res.delayedScheduled ? 'is-warn' : ''}`, text: delayedNote }),
          (res.isFestive || client?.festive)
            ? h('div', { class: 'result-followup-line is-festive', text: `ความคืบหน้าไฟคริสต์มาส: ${Math.min(xmasDone, CHRISTMAS_TARGET_COUNT)} / ${CHRISTMAS_TARGET_COUNT} เคส` })
            : null,
        ]),
      ]);
    }

    const scrollBody = h('div', { class: 'result-scroll' }, [
      studioCard,
      receiptCard,
      lowerSection,
    ]);

    const footerBar = h('div', { class: 'result-footer' }, [
      h('button', {
        type: 'button',
        class: 'btn btn-primary result-action-btn paper-press',
        text: 'รับเคสถัดไปทันที',
        onClick: () => { audio.play('click'); enterConsultScene(); },
      }),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary result-action-btn paper-press',
        'data-act': 'open-brag-result',
        text: 'การ์ดอวด',
        onClick: () => {
          audio.play('click');
          openBragCardModal({
            type: 'case',
            look,
            mode: safeMode,
            stars: res.stars,
            score: res.score,
            faceMood: res.faceMood,
            failStyle: res.failStyle,
            gradeId,
            title: resultTitle,
            clientName: resultClientLabel,
            day: state.day,
            quote: res.excuseOutcome?.reply || res.firstReaction || '',
            viralTag: res.viralTag || client?.viralTag || null,
          });
        },
      }),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary result-action-btn paper-press',
        'data-act': 'back-to-hub',
        text: 'กลับหน้าตึก',
        onClick: () => { audio.play('click'); scene = 'hub'; render(); },
      }),
    ]);

    sceneRoot.appendChild(h('div', { class: 'result-scene' }, [scrollBody, footerBar]));
  }

  /* ==================== MODALS ==================== */

  // Compact display-only copy for the build modal rows (matches data/buildings.json, zero ellipsis)
  const BUILD_ROW_SHORT_DESC = Object.freeze({
    inject_room: 'คอร์สฉีด · Lv.3 ปลดล็อกสูตรลับ',
    incision_room: 'โหมดลงมีด · Lv.3 ปลดล็อกสูตรลับ',
    surgery_room: 'โหมดผ่าตัด · Lv.3 ปลดล็อกสูตรลับ',
    laser_room: 'โหมดเลเซอร์ · Lv.3 ปลดล็อกสูตรลับ',
    mask_room: 'โหมดมาสก์ · Lv.3 ปลดล็อกสูตรลับ',
    whiten_room: 'โหมดฟอกฟัน · Lv.3 ปลดล็อกสูตรลับ',
    lift_room: 'โหมดยกกระชับ · Lv.3 ปลดล็อกสูตรลับ',
    hair_room: 'โหมดปลูกผม · Lv.3 ปลดล็อกสูตรลับ',
    brow_room: 'โหมดสักคิ้ว · Lv.3 ปลดล็อกสูตรลับ',
    lip_room: 'โหมดปั้นปาก · Lv.3 ปลดล็อกสูตรลับ',
    stairs_f2: 'เปิดชั้น 2 เพิ่มอีก 6 ช่องห้อง',
    stairs_f3: 'เปิดชั้น 3 เพิ่มอีก 6 ช่องห้อง',
    pr_office: 'ลดเพจแฉรายวัน · จ้างแอดมิน PR',
    photo_studio: 'เพิ่มดาวและชื่อเสียงหลังจบเคส',
    vip_lounge: 'ลูกค้าอดทนขึ้น · Lv.3 รับเพิ่มวันละคน',
    recovery_ward: 'เคสพัง เสียชื่อเสียงและโดนแฉน้อยลง',
  });

  function openDecorModal() {
    const catalog = getDecorCatalog(data);
    const owned = new Set(Array.isArray(state.decor?.owned) ? state.decor.owned : []);
    const equipped = new Set(getEquippedDecorIds(state));
    const list = h('div', { class: 'decor-modal-list' }, catalog.map((item) => {
      const isOwned = owned.has(item.id);
      const isOn = equipped.has(item.id);
      const canBuy = !isOwned && state.cash >= item.price;
      return h('div', { class: `decor-row ${isOn ? 'is-equipped' : ''}`, 'data-decor-id': item.id }, [
        h('div', { class: 'decor-row-info' }, [
          h('div', { class: 'decor-row-head' }, [
            h('strong', { class: 'decor-row-name', text: item.name }),
            h('span', { class: 'decor-slot-tag', text: item.slot === 'roof' ? 'หลังคา' : 'หน้าร้าน' }),
          ]),
          h('div', { class: 'decor-row-desc', text: item.desc }),
          h('div', { class: 'decor-row-buff', text: item.buffLabel }),
        ]),
        isOwned
          ? h('button', {
            type: 'button',
            class: `btn ${isOn ? 'btn-secondary' : 'btn-primary'} paper-press decor-act-btn`,
            'data-act': 'toggle-decor',
            text: isOn ? 'ซ่อนชั่วคราว' : 'ติดโชว์เลย',
            onClick: () => {
              audio.play('click');
              const res = toggleDecorItem(state, data, item.id);
              if (res.ok) {
                persist();
                render();
                openDecorModal();
              }
            },
          })
          : h('button', {
            type: 'button',
            class: 'btn btn-primary paper-press decor-act-btn',
            'data-act': 'buy-decor',
            disabled: !canBuy,
            text: fmtMoney(item.price),
            onClick: () => {
              const res = buyDecorItem(state, data, item.id);
              if (!res.ok) {
                audio.play('oops');
                showToast(`เงินไม่พอ ต้องการ ${fmtMoney(item.price)}`);
                return;
              }
              audio.play('coin');
              persist();
              render();
              const unlockTxt = res.newlyUnlocked?.length ? ` · ปลดล็อกฉายา "${res.newlyUnlocked[0].title}"!` : '';
              showToast(`ติดตั้ง "${item.name}" บนตึกแล้ว${unlockTxt}`);
              openDecorModal();
            },
          }),
      ]);
    }));
    openModal(`ของแต่งตึกคลินิก (${owned.size}/${catalog.length})`, [
      h('div', { class: 'decor-modal-lead', text: 'ซื้อครั้งเดียว ติดโชว์จริงบนตึกคลินิกพร้อมบัฟพิเศษ สลับเปิด-ปิดได้ตลอด' }),
      list,
    ]);
  }

  function openRivalEventModal(ev) {
    if (!ev) return;
    const choiceNodes = (ev.choices || []).map((c) => {
      const needCash = c.cashDelta < 0 ? Math.abs(c.cashDelta) : 0;
      const disabled = needCash > 0 && state.cash < needCash;
      return h('button', {
        type: 'button',
        class: `btn rival-choice-btn is-${c.tone || 'green'} paper-press`,
        'data-rival-choice': c.id,
        disabled,
        onClick: () => {
          const res = resolveRivalEvent(state, data, c.id);
          if (!res.ok) {
            audio.play('oops');
            showToast(`เงินไม่พอ ต้องการ ${fmtMoney(res.need || needCash)}`);
            return;
          }
          audio.play(c.tone === 'red' ? 'oops' : 'coin');
          persist();
          render();
          const unlockTxt = res.newlyUnlocked?.length ? ` · ปลดล็อกฉายา "${res.newlyUnlocked[0].title}"!` : '';
          openModal('ผลศึกคลินิกข้างบ้าน', [
            h('div', { class: 'rival-outcome-card' }, [
              h('div', { class: 'rival-outcome-text', text: c.outcome }),
              h('div', { class: 'rival-outcome-stats', text: `${c.effectHint}${unlockTxt}` }),
              h('button', {
                type: 'button',
                class: 'btn btn-primary paper-press',
                text: 'กลับหน้าตึก',
                onClick: () => closeModal(),
              }),
            ]),
          ]);
        },
      }, [
        h('span', { class: 'rival-choice-label', text: c.label }),
        h('span', { class: 'rival-choice-hint', text: disabled ? `เงินไม่พอ (ต้องมี ${fmtMoney(needCash)})` : c.effectHint }),
      ]);
    });

    openModal('ศึกคลินิกข้างบ้าน!', [
      h('div', { class: 'rival-modal-box', 'data-rival-event': ev.id }, [
        h('div', { class: 'rival-event-title', text: ev.title }),
        h('div', { class: 'rival-event-intro', text: ev.intro }),
        h('div', { class: 'rival-choice-list' }, choiceNodes),
      ]),
    ]);
  }

  function openBuildModal(floorNum, slot) {
    const buildingId = getActiveBuilding(state)?.id;
    const inMain = buildingId === 'main_clinic';
    const roomTypes = Object.values(data?.buildings?.roomTypes || {}).filter(
      (r) => r.buildCost > 0 && (!r.allowedFloors || r.allowedFloors.includes(floorNum)) && isRoomAllowedIn(data, buildingId, r.id)
    );
    // Stairs that are still missing go on top, stairs that stand already leave the list
    const stairs = inMain ? getStairsPlan(state, data, floorNum + 1) : null;
    const rows = [...roomTypes.filter((r) => r.id === stairs?.id), ...roomTypes.filter((r) => !r.unlocksFloor)];
    const list = h('div', { class: 'build-modal-list' }, rows.map((r) => {
      const limit = getRoomLimit(state, data, r.id);
      return h('div', { class: `build-row ${r.unlocksFloor ? 'is-stairs' : ''}`, 'data-build-room': r.id }, [
      h('div', { class: 'build-row-thumb' }, [createRoomInteriorSvg(r.id, 1)]),
      h('div', { class: 'build-row-info' }, [
        h('div', { class: 'build-row-name', text: r.name.replace('/', '/\u200B') }),
        h('div', { class: 'build-row-desc', text: limit.full ? describeFullRoom(limit) : !r.mode && !r.unlocksFloor && getRoomLevel(state, r.id) ? SPARE_ROOM_NOTE : (BUILD_ROW_SHORT_DESC[r.id] || r.effect) }),
      ]),
      h('button', {
        type: 'button',
        class: 'btn btn-primary build-row-btn paper-press',
        disabled: limit.full,
        onClick: () => buildInSlot(floorNum, slot.slotId, r),
      }, [
        h('span', { class: 'build-btn-verb', text: limit.full ? 'ครบแล้ว' : 'สร้าง' }),
        h('span', { class: 'build-btn-price', text: limit.full ? `${limit.count}/${limit.max}` : fmtMoney(r.buildCost) }),
      ]),
      ]);
    }));
    const hint = inMain ? getLastSlotHint(state, data, floorNum) : '';
    openModal(`ขยายห้อง · ${floorLabel(buildingId, floorNum)}`, [hint ? h('div', { class: 'build-last-slot' }, [createIcon('alert', 16), h('span', { text: hint })]) : null, list].filter(Boolean));
  }

  // Rooms that help the whole clinic count once, at their best level
  const SPARE_ROOM_NOTE = 'มีในตึกอื่นแล้ว ผลไม่ทบกัน ใช้ห้องที่ระดับสูงสุด';
  const isSpareRoom = (type) => type !== 'counter' && !type.endsWith('_room') && getAllSlots(state).filter((x) => x.slot.roomType === type).length > 1;

  function describeFullRoom(limit) {
    return limit.maxed ? 'ห้องนี้ครบและเต็ม Lv.3 แล้ว' : 'มีห้องนี้ครบแล้ว อัปเกรดห้องเดิมแทนได้';
  }

  /** Builds, saves and tells the player. Used by the room list and by the stairs sheet. */
  function buildInSlot(floorNum, slotId, r) {
    const res = buildRoom(state, data, floorNum, slotId, r.id);
    if (!res.ok) {
      audio.play('deny');
      showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินร้านไม่พอสร้างห้องนี้'
        : res.error === 'MAX_ROOM_COUNT_REACHED' ? describeFullRoom(getRoomLimit(state, data, r.id))
          : 'ช่องนี้สร้างห้องนี้ไม่ได้');
      return;
    }
    audio.play('build');
    persist();
    modalEl.close();
    const waiting = getPendingRequest(state, data);
    const requested = waiting?.request.id === r.id && waiting.request.built;
    showToast(requested || (res.unlockedFloor ? `สร้าง ${r.name} และเปิดชั้น ${res.unlockedFloor} แล้ว!` : `สร้าง ${r.name} เรียบร้อย!`));
    render();
  }

  /** Tapping a floor that is not open yet lands here: what it costs, and one button that builds the stairs. */
  function openStairsSheet(floor) {
    const plan = getStairsPlan(state, data, floor);
    if (!plan) return;
    const { spec, from } = plan;
    if (state.activeBuildingId !== 'main_clinic') { // stairs belong to the main clinic
      state.activeBuildingId = 'main_clinic';
      state.activeFloor = from;
      render();
    }
    const slots = (getActiveBuilding(state)?.floors || []).find((f) => f.floor === from)?.slots || [];
    // No free slot: offer the rooms whose refund still leaves enough money for the stairs
    const swaps = plan.slotId ? [] : slots
      .map((slot) => ({ slot, room: data.buildings.roomTypes[slot.roomType], check: canDemolishRoom(state, data, from, slot.slotId) }))
      .filter(({ check }) => (check.ok || check.error === 'STAFF_IN_ROOM') && state.cash + (check.refund || 0) >= plan.cost);
    const note = (text) => h('div', { class: 'staff-desc', text });
    const needCash = plan.slotId ? plan.short > 0 : !swaps.length;
    openStaffSheet(`เปิดชั้น ${plan.opens}`, [h('div', { class: 'story-sheet', 'data-stairs-sheet': plan.id }, [
      h('div', { class: 'stairs-pic' }, [createRoomInteriorSvg(plan.id, 1)]),
      plan.first ? note(`ชั้น ${floor} ต้องเปิดชั้น ${plan.opens} ก่อน`) : null,
      h('div', { class: 'story-goal' }, [createIcon('star', 18), h('span', { text: `${spec.name} เพิ่ม 6 ช่องห้อง` })]),
      plan.slotId
        ? note(`ใช้ช่องว่าง 1 ช่องบนชั้น ${from} สร้างแล้วรื้อไม่ได้`)
        : note(`ชั้น ${from} เต็มแล้ว ต้องเปลี่ยนห้องหนึ่งเป็นบันได`),
      needCash ? h('div', { class: 'stairs-short', text: plan.short ? shortOf(plan.short) : 'ตอนนี้ยังไม่มีห้องที่เปลี่ยนได้ ปิดเคสที่ค้างก่อน' }) : null,
      plan.slotId ? h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press story-go',
        'data-act': 'build-stairs',
        disabled: needCash,
        text: `สร้างเลย ${fmtMoney(plan.cost)}`,
        onClick: () => { state.activeFloor = from; buildInSlot(from, plan.slotId, spec); },
      }) : null,
      ...swaps.map(({ slot, room, check }) => h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press stairs-swap',
        'data-stairs-swap': slot.slotId,
        text: `เปลี่ยน${room.shortName || room.name} Lv.${slot.level} · คืน ${fmtMoney(check.refund)}`,
        onClick: () => {
          audio.play('click');
          state.activeFloor = from;
          render();
          if (check.ok) openDemolishModal(from, slot, room, true);
          else openRoomDetailModal(from, slot, room);
        },
      })),
    ].filter(Boolean))]);
  }

  function openRoomDetailModal(floorNum, slot, spec) {
    const maxLv = spec.maxLevel || 3;
    const canUp = slot.level < maxLv;
    const upCost = canUp ? (spec.upgradeCosts?.[slot.level] || 3000) : 0;
    const body = [
      h('div', { class: 'card-sub', text: `${spec.name} (ระดับปัจจุบัน Lv.${slot.level}/${maxLv})` }),
      h('div', { class: 'card-sub', style: 'margin:6px 0 10px;', text: spec.effect }),
      isSpareRoom(slot.roomType) ? h('div', { class: 'room-manage-note', 'data-spare-room': '', text: SPARE_ROOM_NOTE }) : null,
      canUp
        ? h('button', {
          type: 'button',
          class: 'btn btn-primary paper-press',
          style: 'width:100%;',
          text: `อัปเกรดเป็น Lv.${slot.level + 1} (${fmtMoney(upCost)})`,
          onClick: () => {
            const res = upgradeRoom(state, data, floorNum, slot.slotId);
            if (!res.ok) { audio.play('deny'); showToast('เงินร้านไม่พออัปเกรด'); return; }
            audio.play('build');
            persist();
            modalEl.close();
            showToast(res.unlockedSecretLab ? 'อัปเกรด Lv.3 สำเร็จ! ปลดล็อกสูตรลับโหมดนี้แล้ว!' : `อัปเกรดเป็น Lv.${res.slot.level} เรียบร้อย!`);
            render();
          },
        })
        : (maxLv > 1 ? h('div', { class: 'tag-pill', text: `อัปเกรดถึงระดับสูงสุดแล้ว (Lv.${maxLv})` }) : null),
      createRoomManageBlock(floorNum, slot, spec),
    ].filter(Boolean);
    openModal(spec.name, body);
  }

  /** Change / tear down part of the room sheet, or the reason why it is not possible right now. */
  function createRoomManageBlock(floorNum, slot, spec) {
    const check = canDemolishRoom(state, data, floorNum, slot.slotId);
    if (!check.ok && check.error !== 'STAFF_IN_ROOM') {
      return h('div', { class: 'room-manage' }, [h('div', { class: 'room-manage-note', text: check.message })]);
    }
    const reopen = () => {
      render();
      openRoomDetailModal(floorNum, slot, spec);
    };
    const manageButton = (act, text, danger) => h('button', {
      type: 'button',
      class: `staff-btn ${danger ? 'is-danger' : 'is-soft'} paper-press`,
      'data-act': act,
      disabled: !check.ok,
      text,
      onClick: () => { audio.play('click'); openDemolishModal(floorNum, slot, spec, act === 'change-room'); },
    });
    return h('div', { class: 'room-manage' }, [
      h('div', { class: 'room-manage-note', text: `รื้อหรือเปลี่ยนห้องนี้ ได้เงินคืน ${fmtMoney(check.refund)}` }),
      check.staff.length ? h('div', { class: 'room-manage-note', text: check.message }) : null,
      ...check.staff.map((member) => h('div', { class: 'room-manage-staff', 'data-room-staff': member.id }, [
        h('div', { class: 'room-manage-name', text: `${member.name} · ${member.roleName}` }),
        h('div', { class: 'staff-fire-actions' }, [
          getStaffMoveTargets(state, data, member.id).length ? h('button', {
            type: 'button',
            class: 'staff-btn is-soft paper-press',
            'data-act': 'move-staff',
            text: 'ย้ายห้อง',
            onClick: () => { audio.play('click'); openMoveStaffModal(member, reopen); },
          }) : h('div', { class: 'room-manage-note', text: 'ยังไม่มีห้องอื่นให้ย้ายไป' }),
          h('button', {
            type: 'button',
            class: 'staff-btn is-quiet paper-press',
            'data-act': 'fire-staff',
            text: 'เลิกจ้าง',
            onClick: () => { audio.play('click'); openFireStaffModal(member, reopen); },
          }),
        ]),
      ])),
      h('div', { class: 'staff-fire-actions' }, [
        manageButton('change-room', 'เปลี่ยนห้อง', false),
        manageButton('demolish-room', 'รื้อห้อง', true),
      ]),
    ]);
  }

  function openDemolishModal(floorNum, slot, spec, thenBuild) {
    const { refund } = canDemolishRoom(state, data, floorNum, slot.slotId);
    openStaffSheet(thenBuild ? 'ยืนยันเปลี่ยนห้อง' : 'ยืนยันรื้อห้อง', [
      h('div', { class: 'staff-fire-sheet', 'data-demolish-sheet': slot.slotId }, [
        h('div', { class: 'staff-name', text: `${spec.name} Lv.${slot.level} · ${floorLabel(state.activeBuildingId, floorNum)}` }),
        h('div', { class: 'staff-desc', text: `ได้เงินคืน ${fmtMoney(refund)} (ครึ่งหนึ่งของค่าสร้างและค่าอัปเกรด)` }),
        h('div', { class: 'staff-desc', text: 'ระดับห้องหายไป แต่ของในตู้ยายังอยู่ครบ' }),
        thenBuild ? h('div', { class: 'staff-desc', text: 'ห้องเดิมถูกรื้อก่อน แล้วค่อยเลือกห้องใหม่' }) : null,
        h('div', { class: 'staff-fire-actions' }, [
          h('button', {
            type: 'button',
            class: 'staff-btn is-quiet paper-press',
            'data-act': 'demolish-cancel',
            text: 'เก็บห้องไว้',
            onClick: () => { audio.play('click'); modalEl.close(); },
          }),
          h('button', {
            type: 'button',
            class: 'staff-btn is-danger paper-press',
            'data-act': 'demolish-confirm',
            text: thenBuild ? 'รื้อแล้วเลือกใหม่' : 'รื้อห้อง',
            onClick: () => {
              const res = demolishRoom(state, data, floorNum, slot.slotId);
              modalEl.close();
              if (!res.ok) { showToast(res.message || 'รื้อห้องนี้ไม่ได้'); return; }
              audio.play('demolish');
              persist();
              showToast(`รื้อ${spec.name}แล้ว ได้เงินคืน ${fmtMoney(res.refund)}`);
              render();
              if (thenBuild) openBuildModal(floorNum, slot);
            },
          }),
        ]),
      ]),
    ]);
  }

  function openMoveStaffModal(member, onDone) {
    const roomTypes = data?.buildings?.roomTypes || {};
    const label = (t) => `${roomTypes[t.roomType]?.shortName || 'ห้อง'} Lv.${t.level} · ${floorLabel(t.buildingId, t.floor)}`;
    openStaffSheet(`ย้าย${member.name}ไปห้องไหน`, [
      h('div', { class: 'staff-move-list', 'data-move-sheet': member.id }, getStaffMoveTargets(state, data, member.id).map((t) => h('button', {
        type: 'button',
        class: 'staff-btn is-soft paper-press',
        'data-move-to': t.slotId,
        text: t.staffCount ? `${label(t)} · มีคนอยู่ ${t.staffCount}` : label(t),
        onClick: () => {
          const r = moveStaff(state, data, member.id, t.slotId);
          modalEl.close();
          if (!r.ok) return;
          audio.play('click');
          persist();
          showToast(`ย้าย ${member.name} ไป${label(t)} แล้ว`);
          if (typeof onDone === 'function') onDone();
        },
      }))),
    ]);
  }

  /** Browsers may split these Thai words across two lines, so each one stays in an unbreakable span. */
  /** One phrase per line, so no line of a supply card ends on a loose dot. */
  function effectLines(text) {
    return String(text).split(' · ').map((part) => h('span', { class: 'effect-line', text: part }));
  }

  function staffTextNodes(text) {
    return String(text).split(/(เช็กก่อนปล่อย|คอมเมนต์)/).filter(Boolean)
      .map((part) => h('span', { class: /^(เช็กก่อนปล่อย|คอมเมนต์)$/.test(part) ? 'staff-keep' : '', text: part }));
  }

  function createStaffFace(staff) {
    return createFaceSvg(resolveStaffLook(staff, data?.archetypes, data?.staff?.nameGender), { mode: 'staff', mood: 'neutral', expression: 'happy' });
  }

  function createPendingFace(item, view) {
    const look = resolveClientLook(item, data?.clients, data?.archetypes);
    return createCaseFace(look, {
      mode: view,
      mood: view === 'before' ? 'neutral' : item.faceMood,
      procedureMode: item.mode,
      defectType: view === 'before' ? null : item.failStyle,
      failStyle: view === 'before' ? null : item.failStyle,
      compact: true,
    });
  }

  /** Opens the shared sheet with the borderless staff skin, and drops the skin again on close. */
  function openStaffSheet(title, bodyNodes) {
    if (!modalEl) return;
    modalEl.classList.add('staff-modal');
    openModal(title, bodyNodes);
    modalEl.scrollTop = 0;
  }

  function openFireStaffModal(member, onDone) {
    const waiting = (state.pendingReviews || []).filter((p) => p.staffId === member.id).length;
    openStaffSheet('ยืนยันเลิกจ้าง', [
      h('div', { class: 'staff-fire-sheet', 'data-fire-sheet': member.id }, [
        h('div', { class: 'staff-card-top' }, [
          h('div', { class: 'staff-face' }, [createStaffFace(member)]),
          h('div', { class: 'staff-card-info' }, [
            h('div', { class: 'staff-name', text: member.name }),
            h('div', { class: 'staff-role', text: member.roleName }),
            h('div', { class: 'staff-desc', text: `ค่าจ้างทีมลดลง ${fmtMoney(member.weeklyWage)}/สัปดาห์ · ไม่คืนค่าแรกเข้า` }),
            waiting > 0 ? h('div', { class: 'staff-desc', text: `เคสที่ทำไว้ ${waiting} เคสยังอยู่ในถาดรอตรวจ` }) : null,
          ]),
        ]),
        h('div', { class: 'staff-fire-actions' }, [
          h('button', {
            type: 'button',
            class: 'staff-btn is-quiet paper-press',
            'data-act': 'fire-cancel',
            text: 'ยังไม่เลิกจ้าง',
            onClick: () => { audio.play('click'); modalEl.close(); },
          }),
          h('button', {
            type: 'button',
            class: 'staff-btn is-danger paper-press',
            'data-act': 'fire-confirm',
            text: 'ยืนยันเลิกจ้าง',
            onClick: () => {
              const r = fireStaff(state, member.id);
              modalEl.close();
              if (!r.ok) return;
              audio.play('click');
              persist();
              showToast(`เลิกจ้าง ${member.name} เรียบร้อย`);
              onDone();
            },
          }),
        ]),
      ]),
    ]);
  }

  function openPendingReviewModal(item) {
    const mode = MODES.includes(item.mode) ? item.mode : 'inject';
    const stars = Number(item.stars) || 0;
    const tone = stars >= 4 ? 'high' : (stars === 3 ? 'mid' : 'low');
    const preview = getPendingReviewPreview(state, item);
    const doer = (state.staff || []).find((s) => s.id === item.staffId)
      || { id: item.staffId, name: item.staffName, roleId: 'junior_doc' };
    const grade = getGradeSpec(data, item.usedGradeId) || getGradeSpec(data, 'clinic_std');
    const pageText = (d) => (d === 0 ? 'เพจแฉเท่าเดิม' : `เพจแฉ ${fmtSignedNum(d, '%')}`);
    const repText = (d) => (d === 0 ? 'ชื่อเสียงเท่าเดิม' : `ชื่อเสียง ${fmtSignedNum(d, '', 2)}`);

    const finish = (msg) => {
      const top = sceneRoot.scrollTop;
      persist();
      modalEl.close();
      showToast(msg);
      render();
      sceneRoot.scrollTop = top;
    };

    const photo = (view, label) => h('div', { class: `ba-photo-frame ba-photo-${view} ${view === 'after' ? `ba-after-${tone}` : ''}` }, [
      h('span', { class: `ba-tab-pill ${view === 'after' ? `ba-tab-after-${tone}` : 'ba-tab-before'}`, text: label }),
      h('div', { class: 'ba-face-slot' }, [createPendingFace(item, view)]),
    ]);

    // Effects are phrases that never break in the middle, so Thai copy wraps between facts only
    const decision = (act, cls, label, facts, onClick) => h('button', {
      type: 'button',
      class: `triage-decision ${cls} paper-press`,
      'data-triage-act': act,
      onClick,
    }, [
      h('span', { class: 'triage-decision-label', text: label }),
      h('span', { class: 'triage-decision-effect' }, facts.map((f, i) => h('span', { text: i < facts.length - 1 ? `${f} · ` : f }))),
    ]);

    const body = h('div', { class: 'triage-sheet', 'data-triage-mode': mode }, [
      h('div', { class: 'triage-sheet-client' }, [
        h('div', { class: 'triage-card-info' }, [
          h('div', { class: 'triage-name', text: item.displayName || item.clientName || 'ลูกค้าคลินิก' }),
          h('div', { class: 'triage-line', text: resolveClientResultTitle(data, item.clientId, mode, stars, resolveDefectType(mode, item.failStyle)) }),
        ]),
        h('div', { class: 'triage-star-sticker' }, [
          createPaperStarsSvg(stars),
          h('span', { class: 'triage-score', text: `${stars} ดาว · ${item.score} คะแนน` }),
        ]),
      ]),
      h('div', { class: 'ba-studio-pair triage-pair' }, [
        photo('before', 'ก่อนทำ'),
        h('div', { class: 'ba-arrow-badge', 'aria-hidden': 'true' }, [createStudioArrowSvg()]),
        photo('after', 'หลังทำ'),
      ]),
      h('div', { class: 'triage-doer' }, [
        h('div', { class: 'staff-face is-mini', 'data-staff-face': doer.id || '' }, [createStaffFace(doer)]),
        h('div', { class: 'triage-card-info' }, [
          h('div', { class: 'triage-doer-name', text: `${item.staffName} · นิสัย ${item.staffTrait}` }),
          h('div', { class: 'triage-doer-line', 'data-staff-excuse': item.staffName, text: getStaffExcuseLine(data, item) }),
        ]),
      ]),
      h('div', { class: 'triage-facts' }, [
        h('div', { class: 'triage-fact' }, [
          h('span', { class: 'triage-fact-k', text: 'คอร์ส' }),
          h('span', { class: 'triage-fact-v', text: `${resolveCourseDisplayLabel(data, { courseId: item.courseId, courseName: item.courseName, mode })} · ${fmtMoney(item.agreedPrice)}` }),
        ]),
        h('div', { class: 'triage-fact' }, [
          h('span', { class: 'triage-fact-k', text: 'ของที่ใช้จริง' }),
          h('span', { class: 'triage-fact-v triage-supply', 'data-supply-grade': grade?.id || 'clinic_std' }, [
            createSupplyIcon(grade?.id || 'clinic_std', { size: 24 }, mode),
            h('span', { text: getSupplyNames(grade, mode).name }),
          ]),
        ]),
      ]),
      h('div', { class: 'triage-actions' }, [
        decision('approve', 'is-approve', 'ปล่อยผ่าน & รับเงิน', [
          `รับ ${fmtMoney(preview.approve.cash)}`,
          repText(preview.approve.repDelta),
          pageText(preview.approve.pageRiskDelta),
          ...(preview.approve.delayedBacklash ? ['อีก 3–6 วันโดนรีวิวแฉ'] : []),
        ], () => {
          const r = approvePendingReview(state, data, item.id);
          if (!r.ok) { modalEl.close(); return; }
          audio.play('coin');
          finish(`ปล่อยผ่านแล้ว รับเงิน ${fmtMoney(Math.max(0, r.profit))}`);
        }),
        decision('fix', 'is-fix', 'ลงมือแก้เอง', [
          { inject: 'ฉีดใหม่เอง', incision: 'ลงมีดแก้เอง', surgery: 'ผ่าตัดแก้เอง', laser: 'ยิงเลเซอร์แก้เอง', mask: 'มาสก์แก้เอง', whiten: 'ฟอกฟันแก้เอง', lift: 'ยกกระชับแก้เอง', hair: 'ปลูกผมแก้เอง', brow: 'สักคิ้วแก้เอง' }[mode],
          `รับ ${fmtMoney(preview.fix.cash)}`,
          `4 ดาวขึ้นไป +${fmtMoney(preview.fix.bonus)}`,
        ], () => {
          const r = startFixPendingReview(state, data, item.id);
          modalEl.close();
          if (!r.ok) {
            if (r.error === 'CASE_IN_PROGRESS') showToast('ทำเคสที่ค้างอยู่ให้เสร็จก่อน');
            return;
          }
          audio.play('click');
          scene = 'minigame';
          persist();
          render();
        }),
        decision('excuse', 'is-excuse', 'แถ / ปลอบใจก่อนกลับ', [
          `คืนลูกค้า ${fmtMoney(preview.excuse.refund)}`,
          `เหลือ ${fmtMoney(preview.excuse.cash)}`,
          pageText(preview.excuse.pageRiskDelta),
        ], () => {
          const r = excusePendingReview(state, data, item.id, 'free_fix_refund');
          if (!r.ok) { modalEl.close(); return; }
          audio.play('click');
          finish(`ปลอบใจลูกค้าแล้ว เหลือรับ ${fmtMoney(r.net)}`);
        }),
      ]),
    ]);
    openStaffSheet('ตรวจงานลูกน้อง', [body]);
  }

  function openAccountModal() {
    cloudPanel = cloud && cloud.get().phase !== 'off'
      ? createCloudPanel({ cloud, h, clearNode, getState: () => state, hasSave: () => hasSave, onTake: (next) => { replaceState(next); showToast(`โหลดเซฟแล้ว วันที่ ${next.day}`); } })
      : null;
    const code = exportSaveCode(state);
    const outArea = h('textarea', { class: 'code-textarea', readonly: 'readonly', 'aria-label': 'รหัสย้ายเครื่อง DMIWV1.' });
    outArea.value = code;

    const inArea = h('textarea', { class: 'code-textarea', placeholder: 'วางรหัส DMIWV1.... ที่นี่เพื่อนำเข้าเซฟ', 'aria-label': 'นำเข้ารหัสย้ายเครื่อง' });

    const body = [
      cloudPanel?.el,
      h('h3', { class: 'section-title', style: 'margin-top:14px;', text: 'รหัสย้ายเครื่อง (DMIWV1.)' }),
      outArea,
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press',
        style: 'width:100%;margin:6px 0 10px;',
        text: 'คัดลอกรหัสเซฟ',
        onClick: async () => {
          try { await navigator.clipboard.writeText(outArea.value); showToast('คัดลอกรหัส DMIWV1. แล้ว'); } catch { showToast('เลือกข้อความด้านบนแล้วคัดลอกได้เลย'); }
        },
      }),
      inArea,
      h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press',
        style: 'width:100%;margin:6px 0 12px;',
        text: 'นำเข้าเซฟจากรหัส',
        onClick: () => {
          const r = importSaveCode(inArea.value, data);
          if (!r.ok) { showToast('รหัสไม่ถูกต้อง ต้องขึ้นต้นด้วย DMIWV1.'); return; }
          replaceState(r.state);
          showToast('นำเข้าเซฟสำเร็จ!');
          cloud?.forget();
        },
      }),
    ];
    openModal('บัญชี & เซฟออนไลน์', body.filter(Boolean));
    askAboutCloud();
  }

  function openResetConfirmModal() {
    openModal('ล้างเซฟจริงไหม', [
      h('p', { class: 'reset-warning', text: `${getClinicName(state)} เล่นมาถึงวันที่ ${state.day} มีเงิน ${Math.round(Number(state.cash) || 0).toLocaleString('th-TH')} บาท` }),
      h('p', { class: 'reset-warning', text: cloud?.get().savedAt
        ? 'ถ้าล้างแล้ว ห้อง พนักงาน ของในคลัง และผลงานในเครื่องนี้จะหายหมด เซฟบนคลาวด์ยังอยู่ โหลดกลับได้'
        : 'ถ้าล้างแล้ว ห้อง พนักงาน ของในคลัง และผลงานจะหายหมด กู้คืนไม่ได้' }),
      h('div', { class: 'reset-actions' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-coral paper-press',
          'data-act': 'confirm-reset',
          text: 'ล้างเซฟ เริ่มใหม่',
          onClick: () => {
            clearSave();
            state = createInitialState(20261225, data);
            shownCases = null;
            hasSave = false;
            scene = 'start';
            activeTab = 'clinic';
            modalEl.close();
            showToast('ล้างเซฟแล้ว ตั้งชื่อคลินิกใหม่ได้เลย');
            render();
            askedCloud = cloud?.get().savedAt || ''; // the player just chose a new game, do not ask right away
            cloud?.forget();
          },
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press',
          'data-act': 'cancel-reset',
          text: 'ไม่ล้าง เล่นต่อ',
          onClick: () => {
            audio.play('click');
            modalEl.close();
          },
        }),
      ]),
    ]);
  }

  function openSettingsModal() {
    const whatsNew = data?.whatsNew || {};
    const nameInput = createClinicNameInput('clinic-name-settings');
    const body = [
      h('form', {
        class: 'start-form settings-name-form',
        onSubmit: (ev) => {
          ev.preventDefault();
          audio.play('click');
          applyClinicName(nameInput.value);
          modalEl.close();
          render();
          showToast(`ป้ายใหม่ขึ้นแล้ว: ${getClinicName(state)}`);
        },
      }, [
        h('label', { class: 'start-label', for: 'clinic-name-settings', text: 'ชื่อคลินิก' }),
        h('div', { class: 'start-name-row' }, [
          nameInput,
          h('button', { type: 'submit', class: 'btn btn-primary paper-press', 'data-act': 'rename-clinic', text: 'เปลี่ยนชื่อ' }),
        ]),
      ]),
      h('div', { class: 'card-sub', text: `${GAME_TITLE} (${GAME_TITLE_EN}) v${GAME_VERSION}` }),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press',
        style: 'width:100%;margin:8px 0;',
        'data-act': 'toggle-sound',
        text: audio.isMuted() ? 'เสียงทั้งหมด: ปิดอยู่ (แตะเพื่อเปิด)' : 'เสียงทั้งหมด: เปิดอยู่ (แตะเพื่อปิด)',
        onClick: () => {
          audio.toggleMute();
          audio.play('click');
          openSettingsModal();
          renderHud();
        },
      }),
      audio.isMuted() ? null : h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press',
        style: 'width:100%;margin:0 0 8px;',
        'data-act': 'toggle-music',
        text: audio.isMusicOff() ? 'เพลงพื้นหลัง: ปิดอยู่ (แตะเพื่อเปิด)' : 'เพลงพื้นหลัง: เปิดอยู่ (แตะเพื่อปิด)',
        onClick: () => {
          audio.toggleMusic();
          audio.play('click');
          openSettingsModal();
        },
      }),
      h('div', { class: 'paper-card', style: 'margin:8px 0;' }, [
        h('div', { class: 'card-top', text: whatsNew.title || `อัปเดต v${GAME_VERSION}` }),
        ...(whatsNew.highlights || []).map((line) => h('div', { class: 'card-sub', text: `• ${line}` })),
      ]),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press support-open',
        'data-act': 'open-support',
        onClick: () => {
          audio.play('click');
          openSupportModal();
        },
      }, [createIcon('coffee', 18), h('span', { text: 'เลี้ยงกาแฟผู้พัฒนา' })]),
      h('button', {
        type: 'button',
        class: 'btn btn-coral paper-press',
        style: 'width:100%;margin-top:8px;',
        text: 'เริ่มเล่นใหม่ตั้งแต่ต้น (ล้างเซฟ)',
        'data-act': 'ask-reset',
        onClick: () => {
          audio.play('click');
          openResetConfirmModal();
        },
      }),
    ];
    openModal('ตั้งค่า & บันทึกรุ่น', body.filter(Boolean));
  }

  /** Voluntary tip for the developer. Same PromptPay QR as Nosy Landlord: Full House, nothing in the game depends on it. */
  function openSupportModal() {
    openModal('เลี้ยงกาแฟผู้พัฒนา', [
      h('p', { class: 'support-text', text: 'เกมนี้เล่นฟรีทุกส่วน ถ้าชอบ เลี้ยงกาแฟ Bothklon สักแก้วได้ตามสะดวก' }),
      h('img', { src: './donate-qr.jpg', alt: 'QR พร้อมเพย์ เลี้ยงกาแฟผู้พัฒนา Bothklon', class: 'donate-img', width: 2360, height: 2328 }),
      h('p', { class: 'support-text', text: 'เล่นบนมือถือ: บันทึกรูป QR หรือกดค้างที่รูป แล้วเปิดแอปธนาคารสแกนจากอัลบั้ม' }),
      h('a', { class: 'btn btn-primary paper-press support-save', href: './donate-qr.jpg', download: 'bothklon-promptpay-qr.jpg', 'data-act': 'save-support-qr', text: 'บันทึกรูป QR' }),
      h('p', { class: 'support-text support-note', text: 'นี่คือการโอนเงินจริงและสมัครใจ ไม่มีผลกับเงินหรือของในเกม เช็กชื่อผู้รับในแอปธนาคารก่อนโอนทุกครั้ง' }),
    ]);
  }

  function openGuideModal() {
    const body = GUIDE_SECTIONS.map((sec) => h('div', { class: 'paper-card guide-card' }, [
      h('h3', { class: 'section-title', text: sec.title }),
      ...(sec.steps || []).map((line, i) => h('div', { class: 'guide-step' }, [
        h('span', { class: 'guide-step-num', text: String(i + 1) }),
        h('span', { text: line }),
      ])),
      ...(sec.bullets || []).map((b) => h('div', { class: 'card-sub', text: `• ${b}` })),
    ]));
    body.splice(1, 0, h('button', {
      type: 'button',
      class: 'btn btn-primary paper-press guide-replay',
      'data-act': 'replay-coach',
      text: 'สอนเล่นอีกครั้ง',
      onClick: () => {
        audio.play('click');
        coach.replay(state);
        modalEl.close();
        updateCoach();
      },
    }));
    openModal('คู่มือหมอเจ้าของคลินิก', body);
  }

  function updateCoach() {
    coach.update({ scene, pitchOpen: consultPitchOpen, tab: activeTab, cta: sceneRoot.querySelector('.clinic-main-cta')?.dataset.act, state });
  }

  /* ==================== MAIN RENDER ==================== */

  function render() {
    const view = `${scene}:${consultPitchOpen}:${state.activeConsult?.lookSeed ?? ''}`;
    if (shownView && view !== shownView) tapGuard.arm();
    shownView = view;
    audio.setScene(scene);
    cleanupVisitors();
    renderHud();
    renderDock();
    clearNode(sceneRoot);
    const isPitchView = scene === 'consult' && consultPitchOpen;
    const isConsultRoom = scene === 'consult' && !consultPitchOpen;
    const isCabinetPrep = scene === 'cabinet_prep';
    const isStockTab = scene === 'hub' && activeTab === 'cabinet';
    const isStaffTab = scene === 'hub' && activeTab === 'staff';
    const isReviewsTab = scene === 'hub' && activeTab === 'reviews';
    if (sceneRoot) {
      if (isStockTab && !sceneRoot.classList.contains('stock-mode')) clearToast();
      sceneRoot.classList.toggle('stock-mode', isStockTab);
      if (isStaffTab && !sceneRoot.classList.contains('staff-mode')) {
        clearToast();
        sceneRoot.scrollTop = 0;
      }
      sceneRoot.classList.toggle('staff-mode', isStaffTab);
      if (isReviewsTab && !sceneRoot.classList.contains('reviews-mode')) {
        clearToast();
        sceneRoot.scrollTop = 0;
        reviewsView = 'feed';
        albumGroup = 'all';
      }
      sceneRoot.classList.toggle('reviews-mode', isReviewsTab);
      sceneRoot.classList.toggle('start-mode', scene === 'start');
      sceneRoot.classList.toggle('consult-mode', isConsultRoom);
      sceneRoot.classList.toggle('pitch-mode', isPitchView);
      sceneRoot.classList.toggle('cabinet-prep-mode', isCabinetPrep);
      sceneRoot.classList.toggle('treatment-mode', scene === 'minigame');
      sceneRoot.classList.toggle('result-mode', scene === 'result');
    }
    if (toastEl) toastEl.classList.toggle('in-consult', isConsultRoom);

    if (scene === 'start') renderStartScene();
    else if (isPitchView) renderCoursePitchScene();
    else if (scene === 'consult') renderConsultScene();
    else if (isCabinetPrep) renderCabinetPrepScene();
    else if (scene === 'minigame') renderMinigameScene();
    else if (scene === 'result') renderResultScene();
    else {
      if (activeTab === 'cabinet') renderCabinetTab();
      else if (activeTab === 'staff') renderStaffTab();
      else if (activeTab === 'reviews') renderReviewsTab();
      else {
        announceGoals();
        renderClinicTab();
      }
    }
    updateCoach();
  }

  return {
    render,
    showToast,
    getState: () => state,
    getLocal: () => ({ state, hasSave }),
    onCloudChange,
    attachCloud: (sync) => { cloud = sync; },
    getActiveRafCount: () => getActiveRafCount(),
    setSceneForQa: (nextScene, opts = {}) => {
      cleanupMinigame();
      if (opts.tab) activeTab = opts.tab;
      if (nextScene === 'consult') {
        enterConsultScene(opts.clientId || null, { gender: opts.gender || null });
        return;
      }
      if (nextScene === 'cabinet_prep') {
        startConsult(state, data, opts.clientId || 'cli_qr_hunter');
        pitchCourse(state, data, opts.courseId || 'inj_gold', 'direct');
        if (!state.activeCase) {
          state.activeCase = {
            caseId: 'qa_case',
            clientId: 'cli_qr_hunter',
            mode: 'inject',
            courseId: 'inj_gold',
            courseName: 'คอร์สกล่องทองพรีเมียม · ออร่าตัวท็อป',
            courseShortName: 'กล่องทอง (ฉีด)',
            pitchStyleId: 'direct',
            agreedPrice: 5800,
            expectedGrade: 5,
            expectedStars: 4.4,
            revealedSecrets: ['box_checker'],
            loadout: null,
          };
          state.activeConsult = null;
        }
        scene = 'cabinet_prep';
        render();
        return;
      }
      if (nextScene === 'minigame') {
        const mode = opts.mode || 'inject';
        const clientId = opts.clientId || 'cli_office_bride';
        const gradeId = opts.gradeId || 'clinic_std';
        const gradeSpec = getGradeSpec(data, gradeId) || getGradeSpec(data, 'clinic_std');
        const client = getClientById(data, clientId);
        const courseMap = { inject: 'inj_std', incision: 'inc_std', surgery: 'sur_std', laser: 'las_std', mask: 'msk_std', whiten: 'wht_std', lift: 'lft_std', hair: 'hair_std', brow: 'brow_std' };
        const courseId = opts.courseId || courseMap[mode] || 'inj_std';
        const course = (data?.treatments?.courses || []).find((c) => c.id === courseId)
          || (data?.treatments?.courses || []).find((c) => c.mode === mode)
          || null;
        const unitCost = getSupplyUnitCost(data, mode, gradeSpec?.id || gradeId, false);
        state.activeConsult = null;
        state.activeCase = {
          caseId: `qa_mg_${mode}`,
          clientId,
          displayName: client?.name || 'ลูกค้าคลินิก',
          roleLabel: client?.role || '',
          mode,
          courseId: course?.id || courseId,
          courseName: course?.name || resolveCourseDisplayLabel(data, { courseId, mode }),
          courseShortName: course?.shortName || resolveCourseDisplayLabel(data, { courseId, mode }),
          pitchStyleId: 'direct',
          agreedPrice: course?.price || 3000,
          expectedGrade: course?.expectedGrade || 4,
          expectedStars: course?.expectedStars || 3.8,
          revealedSecrets: [],
          loadout: {
            gradeId: gradeSpec?.id || gradeId,
            gradeNum: gradeSpec?.grade || 4,
            gradeName: getSupplyNames(gradeSpec, mode).name,
            trickIds: [],
            unitCost,
            flatFees: 0,
            effectiveCost: unitCost,
            scoreBonus: gradeSpec?.scoreBonus || 0,
            jitter: Math.max(0, gradeSpec?.jitter || 0),
            extraTargets: 0,
            snagPenalty: 0,
            corridorScale: 1,
            pageRisk: 0,
            inspectRisk: 0,
            delayedChance: 0,
            boxCaught: Boolean(opts.boxCaught),
            boxCheckMessage: opts.boxCheckMessage || '',
          },
        };
        scene = 'minigame';
        render();
        return;
      }
      if (nextScene === 'result') {
        const mode = MODES.includes(opts.mode) ? opts.mode : 'inject';
        const clientId = opts.clientId || 'cli_rush_date';
        const client = getClientById(data, clientId);
        const stars = Number.isFinite(Number(opts.stars)) ? Number(opts.stars) : 2;
        const score = Number.isFinite(Number(opts.score)) ? Number(opts.score) : (stars >= 5 ? 94 : stars === 4 ? 82 : stars === 3 ? 62 : 38);
        const courseMap = { inject: 'inj_gold', incision: 'inc_std', surgery: 'sur_std', laser: 'las_std', mask: 'msk_std', whiten: 'wht_std', lift: 'lft_std', hair: 'hair_std', brow: 'brow_std', lip: 'lip_cupid_bow' };
        const courseId = opts.courseId || courseMap[mode] || 'inj_gold';
        const course = (data?.treatments?.courses || []).find((c) => c.id === courseId)
          || (data?.treatments?.courses || []).find((c) => c.mode === mode)
          || null;
        const gradeId = opts.gradeId || (stars <= 2 ? 'counterfeit' : 'clinic_std');
        const gradeSpec = getGradeSpec(data, gradeId) || getGradeSpec(data, 'clinic_std');
        const trickIds = Array.isArray(opts.trickIds) ? opts.trickIds : (stars <= 2 && mode === 'inject' ? ['dilute_saline'] : []);
        const agreedPrice = Number.isFinite(Number(opts.agreedPrice)) ? Number(opts.agreedPrice) : (course?.price || 5800);
        // Same cost formula as a played case
        const estimate = computeCabinetEstimate(data, { mode, agreedPrice, expectedGrade: course?.expectedGrade }, { gradeId: gradeSpec.id, tricks: trickIds });
        const effectiveCost = Number.isFinite(Number(opts.effectiveCost)) ? Number(opts.effectiveCost) : estimate.effectiveCost;
        const vipTip = client?.tier === 'vip' && stars >= 4 ? 1200 : (stars === 5 ? 450 : 0);
        const revenue = agreedPrice + vipTip;
        const failStyle = stars <= 2
          ? (opts.failStyle || (mode === 'surgery' ? 'crooked_nose' : mode === 'incision' ? 'uneven_brow' : mode === 'laser' ? 'shrimp_goggles' : mode === 'mask' ? 'brow_off' : mode === 'whiten' ? 'flash_teeth' : mode === 'lift' ? 'over_tight' : mode === 'hair' ? 'hair_patchy' : mode === 'brow' ? 'brow_leech' : mode === 'lip' ? 'lip_duck' : 'one_cheek'))
          : null;
        const faceMood = stars >= 4 ? 'glow' : (stars === 3 ? 'ok' : 'wild_fail');
        const expectedGrade = course?.expectedGrade || 4;
        const isSwappedDown = gradeSpec.grade < expectedGrade || gradeSpec.grade <= 2 || trickIds.length > 0;

        // A played festive case counts before its result shows, so this shortcut must do the same
        if (client?.festive && stars >= 3 && !state.christmasCompletedIds.includes(clientId)) {
          state.christmasCompletedIds.push(clientId);
        }

        state.lastResult = {
          caseId: `qa_res_${mode}`,
          clientId,
          displayName: client?.name || 'คุณเมย์',
          roleLabel: client?.role || 'นัดเดตคืนนี้',
          clientName: client?.name || 'คุณเมย์',
          clientTier: client?.tier || 'normal',
          isFestive: Boolean(client?.festive),
          clientSecrets: client?.secrets || ['urgent_tonight', 'influencer_leak'],
          mode,
          courseId: course?.id || courseId,
          courseName: resolveCourseDisplayLabel(data, { courseId: course?.id || courseId, courseName: course?.shortName, mode }),
          gradeId: gradeSpec.id,
          gradeName: getSupplyNames(gradeSpec, mode).name,
          gradeNum: gradeSpec.grade,
          expectedGrade,
          isSwappedDown,
          openedMystery: false,
          trickIds,
          agreedPrice,
          effectiveCost,
          flatFees: estimate.flatFees,
          costSourceNote: getCostSourceNote(trickIds),
          vipTip,
          fixBonus: 0,
          revenue,
          cashDelta: revenue,
          profit: revenue - effectiveCost,
          score,
          stars,
          repDelta: stars >= 5 ? 0.16 : stars === 4 ? 0.08 : stars === 3 ? 0 : -0.18,
          pageRiskDelta: stars >= 5 ? -3 : stars <= 2 ? 12 : 0,
          inspectRiskDelta: isSwappedDown ? 8 : 0,
          faceMood,
          failStyle,
          legendTitle: resolveClientResultTitle(data, clientId, mode, stars, failStyle),
          firstReaction: getClientFirstReaction(mode, stars, {
            isFestive: Boolean(client?.festive),
            isVip: client?.tier === 'vip',
            speaker: resolveRecordSpeaker(data, { clientId, displayName: client?.name }),
          }),
          needsExcuse: typeof opts.needsExcuse === 'boolean' ? opts.needsExcuse : stars <= 2,
          excuseUsed: false,
          excuseOutcome: null,
          boxCaught: Boolean(opts.boxCaught),
          boxCheckMessage: opts.boxCheckMessage || '',
          delayedScheduled: isSwappedDown,
          christmasJustUnlocked: false,
          isFixJob: false,
        };
        scene = 'result';
        render();
        return;
      }
      scene = 'hub';
      render();
    },
  };
}
