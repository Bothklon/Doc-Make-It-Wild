/**
 * UI module for Async Online Imposter Raid mode ("แอบป่วนคลินิก").
 * - Pure DOM creation + textContent (zero innerHTML, zero emojis, zero filters/blur).
 * - Mobile-first 390x844 & 320x568 with >=44px tap targets and >=16px inputs.
 */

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
  getRaidsRemainingToday,
  mergeOnlineInbox,
  resolveRaidExcuse,
  rollRaidDetection,
  tapCleanPendingPrank,
} from './raid-engine.js';
import {
  buildClinicSnapshot,
  computeClinicTier,
  decodeClinicCode,
  encodeClinicCode,
} from './raid-online.js';
import {
  createDefensePropSvg,
  createDisguiseBadgeSvg,
  createPolaroidEvidenceSvg,
  createPrankOverlaySvg,
} from './raid-svg.js';

function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') {
      el.textContent = String(v);
    } else if (k === 'class') {
      el.className = String(v);
    } else if (k === 'disabled') {
      el.disabled = Boolean(v);
    } else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      el.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

const fmtMoney = (n) => `${Math.round(Number(n) || 0).toLocaleString('th-TH')} บ.`;
const riskLabel = (lvl) => ({ low: 'เนียนง่าย', medium: 'ลุ้นกำลังดี', high: 'เสี่ยงสูงแต่แสบ' }[lvl] || 'ปกติ');

async function copyText(str) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {}
  return false;
}

/**
 * Renders the pending prank alert card on the Clinic Hub when another clinic pranked you.
 */
export function createPendingPranksStrip({ state, data, audio, raidOnline, persist, render, showToast }) {
  const r = ensureRaidState(state);
  if (!r.pendingPranks.length) return null;
  const pranks = data?.raids?.pranks || [];

  return h('div', { class: 'raid-prank-alert', 'data-raid-prank-alert': '1' }, [
    h('div', { class: 'raid-prank-alert-head' }, [
      h('span', { class: 'raid-rec-dot' }),
      h('strong', { text: `มีคนแอบมาป่วนหน้าร้าน! (${r.pendingPranks.length} จุด)` }),
    ]),
    h('div', { class: 'raid-prank-list' }, r.pendingPranks.map((p) => {
      const def = pranks.find((x) => x.id === p.prankId);
      return h('div', { class: 'raid-prank-item', 'data-pending-prank': p.id }, [
        h('div', { class: 'raid-prank-art' }, [createPrankOverlaySvg(p.prankId, { size: 48 })]),
        h('div', { class: 'raid-prank-meta' }, [
          h('div', { class: 'raid-prank-title', text: def?.name || 'รอยป่วนจากคลินิกคู่แข่ง' }),
          h('div', { class: 'raid-prank-sub', text: `ฝีมือ: ${p.attackerName}` }),
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-coral paper-press raid-clean-btn',
          'data-act': 'clean-prank',
          text: `จิ้มแก้ (${p.tapsLeft})`,
          onClick: () => {
            const res = tapCleanPendingPrank(state, data, p.id);
            if (!res.ok) return;
            audio.play(res.done ? 'coin' : 'click');
            persist();
            render();
            if (res.done) {
              showToast(res.text);
              if (res.remoteId && raidOnline) {
                raidOnline.markInboxCleaned(res.remoteId).catch(() => {});
              }
            }
          },
        }),
      ]);
    })),
  ]);
}

/**
 * Opens the full Imposter Raid modal (Targets / Online / Friend Code / CCTV Inbox / Defenses).
 */
export function openRaidHubModal({
  state,
  data,
  audio,
  raidOnline,
  openModal,
  closeModal,
  persist,
  render,
  showToast,
  openCloudModal,
  initialTab = 'raid',
}) {
  const r = ensureRaidState(state);
  let subTab = initialTab; // 'raid' | 'cctv' | 'defense'
  let onlineTargets = [];
  let onlineStatus = raidOnline?.getSession?.() ? 'loading' : 'signed_out'; // 'signed_out' | 'loading' | 'ready' | 'setup_needed' | 'offline'
  let statusNote = '';
  let codeInputVal = '';
  let customTarget = null;

  // Active raid flow state inside modal
  let step = 'list'; // 'list' | 'disguise' | 'prank' | 'excuse' | 'result'
  let activeTarget = null;
  let activeRevengeOf = null;
  let chosenDisguiseId = 'consult_guest';
  let chosenPrankId = null;
  let activeExcuse = null;
  let lastResult = null;

  async function syncOnlineData() {
    if (!raidOnline || !raidOnline.getSession?.()) {
      onlineStatus = 'signed_out';
      draw();
      return;
    }
    onlineStatus = 'loading';
    draw();
    const snap = buildClinicSnapshot(state, data);
    const [pubRes, targetsRes, inboxRes] = await Promise.all([
      raidOnline.publishSnapshot(snap, r.optIn),
      raidOnline.fetchTargets(computeClinicTier(state), 6),
      raidOnline.fetchInbox(10),
    ]);

    const firstErr = [pubRes, targetsRes, inboxRes].find((x) => x && !x.ok) || null;
    const firstCode = firstErr?.code || '';
    const statusTag = firstErr?.status ? ` (รหัส ${firstErr.status})` : '';
    if (firstCode === 'SETUP_NEEDED' || firstCode === 'PERMISSION_DENIED') {
      onlineStatus = 'setup_needed';
      statusNote = `ระบบออนไลน์กำลังเตรียมเปิดใช้งาน${statusTag} (เล่นกับคู่แข่งในเกมและรหัสคลินิกเพื่อนได้ทันที)`;
    } else if (firstCode === 'NETWORK' || firstCode === 'SERVER' || firstCode === 'RATE') {
      onlineStatus = 'offline';
      statusNote = `ต่อเน็ตไม่ได้ตอนนี้${statusTag} สลับเป็นคู่แข่งในเกมและรหัสคลินิกเพื่อนให้ก่อน`;
    } else if (firstCode === 'SESSION_EXPIRED' || firstCode === 'SIGNED_OUT') {
      onlineStatus = 'signed_out';
      statusNote = 'บัญชีร้านหลุดออก เข้าสู่ระบบใหม่เพื่อบุกผู้เล่นอื่น';
    } else {
      onlineStatus = 'ready';
      onlineTargets = targetsRes.ok ? (targetsRes.targets || []) : [];
      if (inboxRes.ok && inboxRes.items?.length) {
        const added = mergeOnlineInbox(state, data, inboxRes.items);
        if (added.length) {
          persist();
          render();
        }
      }
      statusNote = onlineTargets.length
        ? `เจอคลินิกผู้เล่นอื่น ${onlineTargets.length} ร้าน`
        : 'ตอนนี้ยังไม่มีคลินิกผู้เล่นอื่นเปิดให้บุก ลองบุกคู่แข่งในเกมหรือวางรหัสคลินิกเพื่อนก่อนได้เลย';
    }
    draw();
  }

  function startTargetRaid(target, revengeOf = null) {
    const gate = canRaidTarget(state, target.id);
    if (!gate.ok) {
      audio.play('oops');
      showToast(gate.reason);
      return;
    }
    activeTarget = target;
    activeRevengeOf = revengeOf;
    chosenDisguiseId = 'consult_guest';
    chosenPrankId = null;
    activeExcuse = null;
    lastResult = null;
    step = 'disguise';
    draw();
  }

  async function completeRaid(caught, excuseText = '') {
    const out = finalizeRaidOutcome(state, data, {
      target: activeTarget,
      disguiseId: chosenDisguiseId,
      prankId: chosenPrankId,
      caught,
    });
    persist();
    render();

    let remoteNote = '';
    if (activeTarget?.source === 'online' && activeTarget.userId && raidOnline) {
      const snap = buildClinicSnapshot(state, data);
      const sub = await raidOnline.submitRaid({
        targetUserId: activeTarget.userId,
        attackerClinicName: snap.clinicName,
        attackerTitle: snap.clinicTitle,
        disguiseId: chosenDisguiseId,
        prankId: chosenPrankId,
        caught,
        revengeOf: activeRevengeOf,
      });
      if (sub.ok) {
        remoteNote = caught
          ? 'ส่งภาพหลักฐานโป๊ะแตกขึ้นกล้องวงจรปิดฝั่งเจ้าบ้านแล้ว!'
          : 'ฝากรอยป่วนไว้บนตึกผู้เล่นจริงแล้ว รอดูเขาเปิดเกมมาเอาคืนได้เลย!';
      } else if (sub.code === 'SHIELDED') {
        remoteNote = 'คลินิกนี้เพิ่งโดนบุกไป กำลังปลอดภัยชั่วคราว รอบนี้บันทึกเฉพาะรางวัลในเครื่อง';
      } else if (sub.code === 'DAILY_LIMIT') {
        remoteNote = 'ครบโควตาออนไลน์ 3 รอบ/วันบนเซิร์ฟเวอร์แล้ว';
      }
    }

    lastResult = { ...out, excuseText, remoteNote };
    step = 'result';
    audio.play(caught ? 'oops' : 'coin');
    draw();
  }

  function renderSubTabs() {
    const unread = r.inbox.filter((x) => !x.cleaned && !x.caught).length;
    const defs = [
      { id: 'raid', label: 'บุกคลินิก' },
      { id: 'cctv', label: unread > 0 ? `กล้อง (${unread})` : 'กล้องวงจรปิด' },
      { id: 'defense', label: `ตั้งรับ (${r.defenses.length}/3)` },
    ];
    return h('div', { class: 'raid-subtabs' }, defs.map((t) => h('button', {
      type: 'button',
      class: `raid-subtab ${subTab === t.id ? 'is-active' : ''}`,
      'data-raid-tab': t.id,
      text: t.label,
      onClick: () => {
        audio.play('click');
        subTab = t.id;
        step = 'list';
        draw();
      },
    })));
  }

  function renderOnlineStatusBar() {
    const badgeMap = {
      ready: { cls: 'is-online', text: 'ออนไลน์พร้อมลุย' },
      loading: { cls: 'is-loading', text: 'กำลังหาคลินิกผู้เล่นอื่น...' },
      signed_out: { cls: 'is-offline', text: 'โหมดออฟไลน์ · ยังไม่เข้าบัญชีร้าน' },
      setup_needed: { cls: 'is-warn', text: 'โหมดออฟไลน์ · ระบบออนไลน์กำลังเตรียมเปิดใช้งาน' },
      offline: { cls: 'is-offline', text: 'โหมดออฟไลน์' },
    };
    const b = badgeMap[onlineStatus] || badgeMap.offline;
    return h('div', { class: 'raid-status-card' }, [
      h('div', { class: 'raid-status-top' }, [
        h('span', { class: `raid-status-pill ${b.cls}`, text: b.text }),
        h('span', { class: 'raid-quota-pill', text: `เหลือ ${getRaidsRemainingToday(state)}/${MAX_RAIDS_PER_DAY} รอบวันนี้ · ${r.points} แต้ม` }),
      ]),
      statusNote ? h('div', { class: 'raid-status-note', text: statusNote }) : null,
      r.nextCaseBonusPct > 0
        ? h('div', { class: 'raid-title-unlock', text: `ตัวช่วย "กระแสย้ายร้าน" พร้อมใช้: เคสถัดไปรายได้ +${r.nextCaseBonusPct}%` })
        : null,
      onlineStatus === 'signed_out' && typeof openCloudModal === 'function'
        ? h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press raid-cloud-btn',
          text: 'เข้าสู่ระบบบัญชีร้านเพื่อบุกผู้เล่นอื่น',
          onClick: () => {
            audio.play('click');
            closeModal();
            openCloudModal();
          },
        })
        : null,
    ]);
  }

  function renderTargetCard(target) {
    const check = canRaidTarget(state, target.id);
    const sourceLabel = target.source === 'online'
      ? 'ผู้เล่นอื่น'
      : (target.source === 'code' ? 'รหัสเพื่อน' : 'คู่แข่งในเกม');
    return h('div', { class: `raid-target-card is-${target.source}`, 'data-raid-target': target.id }, [
      h('div', { class: 'raid-target-info' }, [
        h('div', { class: 'raid-target-head' }, [
          h('span', { class: `raid-source-pill is-${target.source}`, text: target.source === 'online' ? 'ผู้เล่นจริง · โบนัส +35%' : sourceLabel }),
          h('strong', { class: 'raid-target-name', text: target.clinicName }),
        ]),
        h('div', {
          class: 'raid-target-meta',
          text: `${target.floors} ชั้น · ${target.rooms.length} ห้อง · ป้องกัน ${target.defenses.length}/3${target.clinicTitle ? ` · ${target.clinicTitle}` : ''}`,
        }),
        target.tagline ? h('div', { class: 'raid-target-tag', text: target.tagline }) : null,
      ]),
      h('button', {
        type: 'button',
        class: 'btn btn-coral paper-press raid-go-btn',
        'data-act': 'start-raid',
        disabled: !check.ok,
        text: check.ok ? 'ปลอมตัวบุก' : 'บุกแล้ว',
        onClick: () => {
          audio.play('click');
          startTargetRaid(target);
        },
      }),
    ]);
  }

  function renderRaidList() {
    const npcList = getMatchedNpcTargets(state, data);
    const myCode = encodeClinicCode(buildClinicSnapshot(state, data));
    const codeInput = h('input', {
      type: 'text',
      class: 'raid-code-input',
      placeholder: 'วางรหัสคลินิกเพื่อน (DMIW-RAID1-...)',
      value: codeInputVal,
      autocomplete: 'off',
      spellcheck: 'false',
    });
    codeInput.addEventListener('input', (e) => { codeInputVal = e.target.value; });

    return h('div', { class: 'raid-body' }, [
      renderOnlineStatusBar(),
      onlineTargets.length
        ? h('div', { class: 'raid-section' }, [
          h('div', { class: 'raid-section-title', text: 'คลินิกผู้เล่นอื่น (สุ่มตามระดับตึก)' }),
          ...onlineTargets.map(renderTargetCard),
        ])
        : null,
      customTarget
        ? h('div', { class: 'raid-section' }, [
          h('div', { class: 'raid-section-title', text: 'คลินิกเพื่อนจากรหัส' }),
          renderTargetCard(customTarget),
        ])
        : null,
      h('div', { class: 'raid-section' }, [
        h('div', { class: 'raid-section-title', text: 'ท้าเพื่อนด้วยรหัสคลินิก (เล่นได้ทันทีแม้ไม่ออนไลน์)' }),
        h('div', { class: 'raid-code-row' }, [
          codeInput,
          h('button', {
            type: 'button',
            class: 'btn btn-primary paper-press raid-code-load-btn',
            'data-act': 'load-clinic-code',
            text: 'ค้นหา',
            onClick: () => {
              const decoded = decodeClinicCode(codeInputVal);
              if (!decoded.ok) {
                audio.play('oops');
                showToast(decoded.error);
                return;
              }
              audio.play('click');
              customTarget = decoded.target;
              showToast(`เจอคลินิก "${decoded.target.clinicName}" แล้ว!`);
              draw();
            },
          }),
        ]),
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press raid-copy-btn',
          'data-act': 'copy-my-clinic-code',
          text: 'คัดลอกรหัสคลินิกเราไปท้าเพื่อน',
          onClick: async () => {
            audio.play('click');
            const ok = await copyText(myCode);
            showToast(ok ? 'คัดลอกรหัสคลินิกแล้ว เอาไปแปะท้าเพื่อนได้เลย!' : `รหัสคลินิกของคุณ: ${myCode.slice(0, 28)}...`);
          },
        }),
      ]),
      h('div', { class: 'raid-section' }, [
        h('div', { class: 'raid-section-title', text: 'คลินิกคู่แข่งประจำซอย (ซ้อมมือก่อนลุยจริง)' }),
        ...npcList.map(renderTargetCard),
      ]),
    ]);
  }

  function renderDisguiseStep() {
    const disguises = data?.raids?.disguises || [];
    return h('div', { class: 'raid-body' }, [
      h('div', { class: 'raid-cctv-banner' }, [
        h('span', { class: 'raid-rec-dot' }),
        h('span', { text: `เป้าหมาย: ${activeTarget.clinicName} (${activeTarget.floors} ชั้น · ป้องกัน ${activeTarget.defenses.length}/3)` }),
      ]),
      h('div', { class: 'raid-section-title', text: 'ขั้นที่ 1: เลือกชุดปลอมตัวก่อนย่องเข้าตึก' }),
      h('div', { class: 'raid-disguise-grid' }, disguises.map((d) => {
        const pct = Math.round(computeDetectionChance(d, activeTarget, data) * 100);
        const selected = chosenDisguiseId === d.id;
        return h('button', {
          type: 'button',
          class: `raid-disguise-card paper-press ${selected ? 'is-selected' : ''}`,
          'data-disguise': d.id,
          onClick: () => {
            audio.play('click');
            chosenDisguiseId = d.id;
            draw();
          },
        }, [
          h('div', { class: 'raid-disguise-art' }, [createDisguiseBadgeSvg(d.id, { size: 58 })]),
          h('div', { class: 'raid-disguise-info' }, [
            h('strong', { text: d.name }),
            h('div', { class: 'raid-disguise-tag', text: d.tagline }),
            h('div', { class: 'raid-disguise-stats', text: `${riskLabel(d.riskLevel)} · โอกาสโดนทัก ~${pct}% · โบนัส x${d.rewardBonus}` }),
          ]),
        ]);
      })),
      h('div', { class: 'raid-footer-row' }, [
        h('button', {
          type: 'button',
          class: 'btn btn-secondary paper-press',
          text: 'ย้อนกลับ',
          onClick: () => { audio.play('click'); step = 'list'; draw(); },
        }),
        h('button', {
          type: 'button',
          class: 'btn btn-coral paper-press',
          'data-act': 'confirm-disguise',
          text: 'สวมชุดนี้ ย่องเข้าตึกเลย',
          onClick: () => { audio.play('click'); step = 'prank'; draw(); },
        }),
      ]),
    ]);
  }

  function renderPrankStep() {
    const disguises = data?.raids?.disguises || [];
    const disguise = disguises.find((d) => d.id === chosenDisguiseId) || disguises[0];
    const allowed = new Set(disguise?.allowedPranks || []);
    const pranks = (data?.raids?.pranks || []).filter((p) => allowed.has(p.id));

    return h('div', { class: 'raid-body' }, [
      h('div', { class: 'raid-cctv-banner' }, [
        h('span', { class: 'raid-rec-dot' }),
        h('span', { text: `กำลังย่องในตึก ${activeTarget.clinicName} (${disguise?.name || ''})` }),
      ]),
      activeTarget.defenses.length
        ? h('div', { class: 'raid-defense-warn' }, [
          h('span', { text: 'ระบบเฝ้าระวังของตึกนี้:' }),
          h('div', { class: 'raid-defense-icons' }, activeTarget.defenses.map((id) => createDefensePropSvg(id, { size: 32 }))),
        ])
        : null,
      h('div', { class: 'raid-section-title', text: 'ขั้นที่ 2: เลือกท่าป่วนหน้าตึก (ป่วนการตลาดแบบแสบคัน)' }),
      h('div', { class: 'raid-prank-choices' }, pranks.map((p) => h('button', {
        type: 'button',
        class: 'raid-prank-choice paper-press',
        'data-prank-choice': p.id,
        onClick: () => {
          audio.play('click');
          chosenPrankId = p.id;
          const roll = rollRaidDetection(state, data, chosenDisguiseId, activeTarget);
          if (roll.detected && roll.excuse) {
            activeExcuse = roll.excuse;
            step = 'excuse';
            audio.play('oops');
            draw();
          } else {
            completeRaid(false, 'ย่องเข้าไปป่วนเสร็จแล้วชิ่งออกมาแบบไม่มีใครสงสัย!');
          }
        },
      }, [
        h('div', { class: 'raid-prank-choice-art' }, [createPrankOverlaySvg(p.id, { size: 52 })]),
        h('div', { class: 'raid-prank-choice-info' }, [
          h('strong', { text: p.name }),
          h('div', { class: 'raid-prank-choice-desc', text: p.desc }),
          (() => {
            const pv = computeRaidRewardPreview(state, data, chosenDisguiseId, p.id, activeTarget?.source === 'online');
            return h('div', {
              class: 'raid-prank-choice-reward',
              text: `+${fmtMoney(pv.cashBonus)} · +${pv.pointsBonus} แต้ม · ชื่อเสียง +${pv.repBonus} · เคสถัดไป +${pv.nextCaseBonusPct}%`,
            });
          })(),
        ]),
      ]))),
    ]);
  }

  function renderExcuseStep() {
    const ex = activeExcuse;
    return h('div', { class: 'raid-body' }, [
      h('div', { class: 'raid-cctv-banner is-alert' }, [
        h('span', { class: 'raid-rec-dot' }),
        h('span', { text: `โดนจับพิรุธ! ${ex.npcRole}เดินเข้ามาทัก` }),
      ]),
      h('div', { class: 'raid-excuse-bubble' }, [
        h('div', { class: 'raid-excuse-role', text: ex.npcRole }),
        h('div', { class: 'raid-excuse-text', text: `"${ex.challenge}"` }),
      ]),
      h('div', { class: 'raid-section-title', text: 'เลือกคำแถสดเอาตัวรอด:' }),
      h('div', { class: 'raid-excuse-choices' }, (ex.choices || []).map((c) => h('button', {
        type: 'button',
        class: 'btn btn-secondary paper-press raid-excuse-btn',
        'data-excuse-choice': c.id,
        onClick: () => {
          const res = resolveRaidExcuse(state, ex, c.id);
          completeRaid(!res.escaped, res.text);
        },
      }, [
        h('span', { class: 'raid-excuse-label', text: c.label }),
        h('span', { class: 'raid-excuse-pct', text: `โอกาสรอด ${Math.round((c.successChance || 0.5) * 100)}%` }),
      ]))),
    ]);
  }

  function renderResultStep() {
    const res = lastResult;
    const polaroid = createPolaroidEvidenceSvg({
      disguiseId: chosenDisguiseId,
      caught: res.caught,
      clinicName: activeTarget?.clinicName || '',
      stampText: res.caught ? 'โป๊ะแตก!' : 'เนียนกริบ!',
    });
    return h('div', { class: 'raid-body raid-result-body' }, [
      h('div', { class: 'raid-polaroid-wrap' }, [polaroid]),
      h('div', { class: `raid-result-headline ${res.caught ? 'is-caught' : 'is-win'}`, text: res.caught ? 'โดนจับโป๊ะกลางตึก!' : 'ปฏิบัติการป่วนสำเร็จ!' }),
      res.excuseText ? h('div', { class: 'raid-result-desc', text: res.excuseText }) : null,
      h('div', {
        class: 'raid-result-stats',
        text: res.caught
          ? `ค่าปรับแก้เขิน ${fmtMoney(Math.abs(res.cashDelta))} · ชื่อเสียง ${res.repDelta}`
          : `โบนัส +${fmtMoney(res.cashDelta)} · +${res.pointsDelta} แต้มป่วน · ชื่อเสียง +${res.repDelta}`,
      }),
      !res.caught && res.nextCaseBonusPct > 0
        ? h('div', { class: 'raid-title-unlock', text: `ได้ตัวช่วย "กระแสย้ายร้าน": เคสถัดไปรายได้ +${res.nextCaseBonusPct}%` })
        : null,
      res.newTitles?.length
        ? h('div', { class: 'raid-title-unlock', text: `ปลดล็อกฉายาใหม่: "${res.newTitles[0].name}"` })
        : null,
      res.remoteNote ? h('div', { class: 'raid-remote-note', text: res.remoteNote }) : null,
      h('button', {
        type: 'button',
        class: 'btn btn-primary paper-press raid-done-btn',
        'data-act': 'raid-finish',
        text: 'กลับหน้าแอบป่วน',
        onClick: () => {
          audio.play('click');
          step = 'list';
          draw();
        },
      }),
    ]);
  }

  function renderCctvTab() {
    const pranks = data?.raids?.pranks || [];
    const disguises = data?.raids?.disguises || [];
    const shieldLeftHrs = r.shieldUntil > Date.now()
      ? Math.max(1, Math.ceil((r.shieldUntil - Date.now()) / 3600000))
      : 0;

    return h('div', { class: 'raid-body' }, [
      h('div', { class: 'raid-optin-card' }, [
        h('div', { class: 'raid-optin-info' }, [
          h('strong', { text: 'เปิดให้คนอื่นแอบมาป่วน' }),
          h('div', { class: 'raid-optin-desc', text: r.optIn ? 'อนุญาตให้ผู้เล่นอื่นแอบมาป่วนตึกเรา (และเราบุกเอาคืนได้)' : 'ปิดโหมดออนไลน์ชั่วคราว (ไม่โดนผู้เล่นอื่นบุก)' }),
          shieldLeftHrs > 0 ? h('div', { class: 'raid-shield-note', text: `ปลอดภัยชั่วคราว: กันโดนบุกซ้ำอีก ~${shieldLeftHrs} ชม.` }) : null,
        ]),
        h('button', {
          type: 'button',
          class: `btn ${r.optIn ? 'btn-primary' : 'btn-secondary'} paper-press`,
          'data-act': 'toggle-raid-optin',
          text: r.optIn ? 'เปิดอยู่' : 'ปิดอยู่',
          onClick: () => {
            audio.play('click');
            r.optIn = !r.optIn;
            persist();
            syncOnlineData();
          },
        }),
      ]),
      h('div', { class: 'raid-section-title', text: 'บันทึกกล้องวงจรปิดล่าสุด' }),
      r.inbox.length === 0
        ? h('div', { class: 'raid-empty', text: 'ยังไม่มีใครแอบย่องมาป่วนคลินิกของคุณในตอนนี้' })
        : h('div', { class: 'raid-inbox-list' }, r.inbox.map((item) => {
          const pDef = pranks.find((x) => x.id === item.prankId);
          const dDef = disguises.find((x) => x.id === item.disguiseId);
          const catchAmt = item.catchBonus || computeDefenseCatchBonus(state, data);
          const verb = item.caught
            ? `จับโป๊ะคาหนังคาเขา! รับรางวัลค่าปรับตามอุปกรณ์ป้องกัน +${fmtMoney(catchAmt)}`
            : (pDef?.cctvVerb || 'แอบมาป่วนหน้าร้าน');
          return h('div', { class: `raid-inbox-card ${item.caught ? 'is-defended' : ''}` }, [
            h('div', { class: 'raid-inbox-top' }, [
              h('strong', { text: item.attackerClinicName }),
              h('span', { class: 'raid-inbox-tag', text: dDef?.name || 'คนแอบป่วน' }),
            ]),
            h('div', { class: 'raid-inbox-msg', text: verb }),
            !item.caught && item.attackerUserId
              ? h('button', {
                type: 'button',
                class: 'btn btn-coral paper-press raid-revenge-btn',
                text: 'ปลอมตัวไปเอาคืน',
                onClick: () => {
                  audio.play('click');
                  subTab = 'raid';
                  startTargetRaid({
                    id: item.attackerUserId,
                    userId: item.attackerUserId,
                    source: 'online',
                    clinicName: item.attackerClinicName,
                    clinicTitle: item.attackerTitle || '',
                    tier: computeClinicTier(state),
                    floors: computeClinicTier(state),
                    booths: 1,
                    rooms: ['reception', 'inject_room'],
                    decor: [],
                    defenses: [],
                  }, item.id);
                },
              })
              : null,
          ]);
        })),
    ]);
  }

  function renderDefenseTab() {
    const defenses = data?.raids?.defenses || [];
    return h('div', { class: 'raid-body' }, [
      h('div', { class: 'raid-optin-desc', text: 'ติดตั้งอุปกรณ์เฝ้าระวังไว้หน้าคลินิก เพื่อเพิ่มโอกาสจับโป๊ะคนแอบมาป่วนและรับเงินรางวัลเมื่อจับได้' }),
      h('div', { class: 'raid-defense-list' }, defenses.map((d) => {
        const owned = r.defenses.includes(d.id);
        const canBuy = !owned && state.cash >= d.cost;
        return h('div', { class: `raid-defense-card ${owned ? 'is-owned' : ''}`, 'data-defense-id': d.id }, [
          h('div', { class: 'raid-defense-art' }, [createDefensePropSvg(d.id, { size: 48 })]),
          h('div', { class: 'raid-defense-info' }, [
            h('strong', { text: d.name }),
            h('div', { class: 'raid-defense-desc', text: d.desc }),
            h('div', { class: 'raid-defense-stat', text: `จับพิรุธ +${Math.round(d.detectBonus * 100)}% · รางวัลจับได้ +${fmtMoney(d.catchBonus)}` }),
          ]),
          owned
            ? h('span', { class: 'raid-owned-pill', text: 'ติดตั้งแล้ว' })
            : h('button', {
              type: 'button',
              class: 'btn btn-primary paper-press raid-buy-def-btn',
              'data-act': 'buy-defense',
              disabled: !canBuy,
              text: fmtMoney(d.cost),
              onClick: () => {
                const res = buyRaidDefense(state, data, d.id);
                if (!res.ok) {
                  audio.play('oops');
                  showToast(res.error);
                  return;
                }
                audio.play('coin');
                persist();
                render();
                const unlockTxt = res.newTitles?.length ? ` · ปลดล็อกฉายา "${res.newTitles[0].name}"!` : '';
                showToast(`ติดตั้ง "${d.name}" เรียบร้อย${unlockTxt}`);
                if (raidOnline?.getSession?.()) {
                  raidOnline.publishSnapshot(buildClinicSnapshot(state, data), r.optIn).catch(() => {});
                }
                draw();
              },
            }),
        ]);
      })),
    ]);
  }

  function draw() {
    let content;
    if (subTab === 'cctv') {
      content = renderCctvTab();
    } else if (subTab === 'defense') {
      content = renderDefenseTab();
    } else if (step === 'disguise') {
      content = renderDisguiseStep();
    } else if (step === 'prank') {
      content = renderPrankStep();
    } else if (step === 'excuse') {
      content = renderExcuseStep();
    } else if (step === 'result') {
      content = renderResultStep();
    } else {
      content = renderRaidList();
    }

    openModal('แอบป่วนคลินิก (ออนไลน์)', [
      renderSubTabs(),
      content,
    ]);
  }

  draw();
  syncOnlineData();
}
