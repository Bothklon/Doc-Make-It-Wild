/**
 * 4 Single-Handed Papercut SVG Minigames (inject / incision / surgery / laser) — Doc, Make It Wild! (v0.1.9)
 * - Overlay coordinates aligned 1:1 with createFaceSvg viewBox="44 36 200 218" (real client bust sits underneath)
 * - Inject mode features Borderless Layered Papercut Syringe Poke FX with grade-matched liquid colors (0 blood)
 * - Strict iOS Safari hardening: touch-action: none ONLY on <svg>, window pointerup/pointercancel, activePointers guard,
 *   blur/visibilitychange/pagehide cleanup, cancelAnimationFrame + clearTimeout on transition timer
 * - Pure scoring delegated to src/engine.js (unchanged formulas & balance)
 */

import {
  scoreInjectionTaps,
  scoreIncisionPath,
  scoreSurgerySteps,
  scoreLaserRub,
  scoreMaskSpread,
  scoreWhitenGlow,
  scoreLiftPull,
  scoreHairPlant,
  scoreBrowDraw,
  scoreLipPump,
  clamp,
} from './engine.js';
import {
  LASER_SPOTS,
  createLaserSpot,
  createLaserGoggles,
  createLaserHandpiece,
  createLaserHeatGauge,
  createLaserHeatFlush,
  setLaserHeat,
} from './laser-svg.js';
import {
  MASK_PATCHES,
  createMaskPatch,
  createMaskSpatula,
  createMaskDryGauge,
  setMaskDry,
  createMaskBrowScrap,
} from './mask-svg.js';
import {
  WHITEN_TEETH,
  createWhitenMouth,
  setToothShade,
  setToothDone,
  createWhitenLamp,
  setLampLit,
  createWhitenGauge,
  setWhitenShade,
  createWhitenFlash,
} from './whiten-svg.js';
import {
  LIFT_TABS,
  createLiftTape,
  setLiftPull,
  setLiftStuck,
  createLiftGauge,
  setLiftTension,
  setLiftPartner,
  createLiftSnap,
} from './lift-svg.js';
import {
  HAIR_SPOTS,
  createHairSpot,
  setHairSpotLevel,
} from './hair-svg.js';
import {
  createBrowOverlay,
  setBrowLevel,
} from './brow-svg.js';
import {
  createLipOverlay,
  setLipLevel,
} from './lip-svg.js';
import { MODE_LABELS_TH } from './dialogue.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Active rAF loop counter for QA verification (must return to 0 outside minigame). */
let activeRafCount = 0;

export function getActiveRafCount() {
  return activeRafCount;
}

/**
 * Liquid color mapping for all 6 supply grade IDs from data/supplies.json.
 * Strictly zero blood-red tones; all splash droplets use liquid color or soft aqua.
 */
export const SUPPLY_LIQUID_PALETTES = Object.freeze({
  counterfeit: Object.freeze({
    id: 'counterfeit',
    label: 'ส้มขุ่น',
    fill: '#E08242',
    highlight: '#F5B076',
    droplet: '#E89354',
    plunger: '#D97B62',
  }),
  grey_import: Object.freeze({
    id: 'grey_import',
    label: 'เหลืองตุ่น',
    fill: '#D8B14A',
    highlight: '#F1D47E',
    droplet: '#E0BD5C',
    plunger: '#C9A148',
  }),
  economy_near_exp: Object.freeze({
    id: 'economy_near_exp',
    label: 'เขียวมินต์อ่อน',
    fill: '#7AC4AE',
    highlight: '#B2E2D3',
    droplet: '#85CCB7',
    plunger: '#5E9E8C',
  }),
  clinic_std: Object.freeze({
    id: 'clinic_std',
    label: 'เขียวมินต์ใส',
    fill: '#4CA692',
    highlight: '#86D3C1',
    droplet: '#5BB6A2',
    plunger: '#3E8A79',
  }),
  premium_vip: Object.freeze({
    id: 'premium_vip',
    label: 'ทองแชมเปญ',
    fill: '#E9BF56',
    highlight: '#FCE4A2',
    droplet: '#F0CA6C',
    plunger: '#D6A135',
  }),
  secret_lab: Object.freeze({
    id: 'secret_lab',
    label: 'ฟ้าอมทองประกาย',
    fill: '#64C6DE',
    highlight: '#B8ECFA',
    droplet: '#77D2E8',
    plunger: '#E9BF56',
  }),
});

export function getSupplyLiquidPalette(gradeId) {
  return SUPPLY_LIQUID_PALETTES[gradeId] || SUPPLY_LIQUID_PALETTES.clinic_std;
}

/**
 * Pure deterministic helper computing syringe poke pose & FX parameters for Inject mode.
 * @param {'perfect'|'good'|'miss'} tier
 * @param {{ x: number, y: number, side?: 'left'|'right' }} target
 * @param {{ x?: number, y?: number }} [tapOffset]
 * @param {'left'|'right'} [side]
 */
export function computeSyringePokePose(tier, target = { x: 144, y: 141 }, tapOffset = { x: 0, y: 0 }, side = null) {
  const tx = Number.isFinite(Number(target?.x)) ? Number(target.x) : 144;
  const ty = Number.isFinite(Number(target?.y)) ? Number(target.y) : 141;
  const resolvedSide = side === 'left' || side === 'right'
    ? side
    : (target?.side === 'left' || target?.side === 'right'
      ? target.side
      : (tx < 140 ? 'left' : 'right'));
  const dir = resolvedSide === 'left' ? -1 : 1; // -1 enters from upper-left, +1 enters from upper-right
  const baseAngle = dir * 35; // symmetric: -35 deg (left) or +35 deg (right)

  const rawDx = Number.isFinite(Number(tapOffset?.x)) ? Number(tapOffset.x) : 0;
  const rawDy = Number.isFinite(Number(tapOffset?.y)) ? Number(tapOffset.y) : 0;

  if (tier === 'perfect') {
    return {
      tier: 'perfect',
      side: resolvedSide,
      tipX: tx,
      tipY: ty,
      offsetX: 0,
      offsetY: 0,
      angleDeg: baseAngle,
      tiltDeltaDeg: 0,
      plunger: 1,
      sparkles: 3,
      droplets: [],
      shake: false,
      expression: 'happy',
      label: 'เป๊ะ!',
    };
  }

  if (tier === 'good') {
    const fallbackDx = dir * 5;
    const fallbackDy = 3;
    const dx = Math.abs(rawDx) > 0.5 ? clamp(rawDx, -8, 8) : fallbackDx;
    const dy = Math.abs(rawDy) > 0.5 ? clamp(rawDy, -8, 8) : fallbackDy;
    return {
      tier: 'good',
      side: resolvedSide,
      tipX: Number((tx + dx).toFixed(2)),
      tipY: Number((ty + dy).toFixed(2)),
      offsetX: Number(dx.toFixed(2)),
      offsetY: Number(dy.toFixed(2)),
      angleDeg: baseAngle + dir * 4,
      tiltDeltaDeg: 4,
      plunger: 0.65,
      sparkles: 1,
      droplets: [],
      shake: false,
      expression: 'neutral',
      label: 'พอไหว',
    };
  }

  // tier === 'miss'
  const missDx = Math.abs(rawDx) > 1 ? clamp(rawDx, -12, 12) : dir * 10;
  const missDy = Math.abs(rawDy) > 1 ? clamp(rawDy, -10, 10) : 6;
  const tiltDeltaDeg = 15; // strictly within 12..18 deg
  return {
    tier: 'miss',
    side: resolvedSide,
    tipX: Number((tx + missDx).toFixed(2)),
    tipY: Number((ty + missDy).toFixed(2)),
    offsetX: Number(missDx.toFixed(2)),
    offsetY: Number(missDy.toFixed(2)),
    angleDeg: baseAngle + dir * tiltDeltaDeg,
    tiltDeltaDeg,
    plunger: 0.35,
    sparkles: 0,
    droplets: [
      { dx: -dir * 9, dy: -8, r: 2.6 },
      { dx: -dir * 14, dy: -2, r: 2.0 },
    ],
    shake: true,
    expression: 'awkward',
    label: 'เฉี่ยว!',
  };
}

function sEl(tag, attrs = {}, children = []) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    n.setAttribute(k, String(v));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c) n.appendChild(c);
  }
  return n;
}

function getSvgPoint(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = vb.x + ((clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const y = vb.y + ((clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  return { x, y };
}

function createStarPolygon(cx, cy, outerR, innerR, fill) {
  const pts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return sEl('polygon', { points: pts.join(' '), fill, stroke: 'none' });
}

/**
 * Draws a cute Borderless Layered Papercut Cartoon Syringe whose blunt rounded tip sits at local (0, 0)
 * and barrel extends upward along -Y so rotating around (0,0) aims naturally at the cheek/target.
 */
function createPapercutSyringeGroup(palette, plungerRatio = 0.2) {
  const g = sEl('g', {
    class: 'syringe-poke-group',
    'data-syringe-fx': 'true',
    'data-liquid-grade': palette.id,
    'data-liquid-color': palette.fill,
  });

  // Barrel geometry: tip at y=0, blunt rounded tip y=0..-9, barrel y=-9..-47, plunger slides inward
  const liquidMaxH = 26;
  const liquidH = Math.max(4, liquidMaxH * (1 - clamp(plungerRatio, 0, 1) * 0.78));
  const liquidY = -10 - liquidH;
  const plungerShift = clamp(plungerRatio, 0, 1) * 18;

  // Flat layered shadow behind barrel (no filter/blur)
  const shadowLayer = sEl('g', { transform: 'translate(2.2 2.6)', opacity: '0.16' }, [
    sEl('rect', { x: -7.5, y: -46, width: 15, height: 37, rx: 5, fill: '#142030', stroke: 'none' }),
    sEl('rect', { x: -2.2, y: -10, width: 4.4, height: 10, rx: 2.2, fill: '#142030', stroke: 'none' }),
  ]);

  // Plunger rod & pastel thumb cap
  const plungerGroup = sEl('g', {
    class: 'syringe-plunger',
    transform: `translate(0 ${plungerShift.toFixed(1)})`,
  }, [
    sEl('rect', { x: -2.3, y: -62, width: 4.6, height: 22, rx: 2, fill: '#DCE6E2', stroke: 'none' }),
    sEl('rect', { x: -8, y: -66, width: 16, height: 5.5, rx: 2.7, fill: palette.plunger, stroke: 'none' }),
    sEl('rect', { x: -5.5, y: -42, width: 11, height: 3.4, rx: 1.5, fill: '#4A7C6F', stroke: 'none' }),
  ]);

  // Cute blunt rounded cartoon nozzle tip (non-scary beauty applicator tip)
  const tipGroup = sEl('g', {}, [
    sEl('rect', { x: -3.2, y: -12, width: 6.4, height: 6, rx: 2.4, fill: '#C8DBD4', stroke: 'none' }),
    sEl('rect', { x: -1.7, y: -7, width: 3.4, height: 7.5, rx: 1.7, fill: '#94B3A9', stroke: 'none' }),
  ]);

  // Translucent chubby barrel + grade-matched liquid + diagonal paper sheen + faint scale ticks
  const barrelGroup = sEl('g', {}, [
    sEl('rect', { x: -7.5, y: -46, width: 15, height: 36, rx: 5, fill: '#F7FBF9', 'fill-opacity': '0.92', stroke: 'none' }),
    // Liquid chamber (matches real supply grade color)
    sEl('rect', {
      x: -5.6,
      y: liquidY.toFixed(1),
      width: 11.2,
      height: liquidH.toFixed(1),
      rx: 3,
      fill: palette.fill,
      'data-syringe-liquid': 'true',
      stroke: 'none',
    }),
    // Liquid top highlight
    sEl('rect', {
      x: -4.2,
      y: (liquidY + 1.2).toFixed(1),
      width: 3.2,
      height: Math.max(2, liquidH - 2.4).toFixed(1),
      rx: 1.5,
      fill: palette.highlight,
      opacity: '0.78',
      stroke: 'none',
    }),
    // Barrel finger flange
    sEl('rect', { x: -10.5, y: -48, width: 21, height: 4.5, rx: 2.2, fill: '#E3ECE8', stroke: 'none' }),
    // Diagonal white reflection strip
    sEl('polygon', { points: '-5.8,-42 -2.6,-42 -4.8,-13 -6.4,-13', fill: '#FFFFFF', opacity: '0.52', stroke: 'none' }),
    // Faint measurement scale ticks (borderless rects)
    sEl('rect', { x: 2.6, y: -38, width: 3.4, height: 1.1, rx: 0.5, fill: '#6D857E', opacity: '0.55', stroke: 'none' }),
    sEl('rect', { x: 2.6, y: -31, width: 4.2, height: 1.1, rx: 0.5, fill: '#6D857E', opacity: '0.55', stroke: 'none' }),
    sEl('rect', { x: 2.6, y: -24, width: 3.4, height: 1.1, rx: 0.5, fill: '#6D857E', opacity: '0.55', stroke: 'none' }),
    sEl('rect', { x: 2.6, y: -17, width: 4.2, height: 1.1, rx: 0.5, fill: '#6D857E', opacity: '0.55', stroke: 'none' }),
  ]);

  g.append(shadowLayer, plungerGroup, tipGroup, barrelGroup);
  return { group: g, plungerGroup };
}

/**
 * Mounts one of the 5 SVG minigames onto a layered stage host.
 * Backward compatible with mountMinigame(container, opts) and supports split hosts:
 * { mode, loadout, onComplete, onSound, onExpressionChange, onStatusChange, onProgressChange, stageHost, autoBtn, hasBeard }
 */
export function mountMinigame(container, {
  mode = 'inject',
  loadout = {},
  onComplete,
  onSound,
  onExpressionChange,
  onStatusChange,
  onProgressChange,
  stageHost = null,
  autoBtn = null,
  hasBeard = false,
} = {}) {
  const host = stageHost || container;
  let internalStatus = null;
  let internalAutoBtn = autoBtn;

  if (!stageHost) {
    while (container.firstChild) container.removeChild(container.firstChild);
    internalStatus = document.createElement('div');
    internalStatus.className = 'minigame-status';
    internalAutoBtn = document.createElement('button');
    internalAutoBtn.type = 'button';
    internalAutoBtn.className = 'btn btn-secondary minigame-auto-btn';
    internalAutoBtn.textContent = 'ให้คลินิกจัดการออโต้';
  }

  const svg = sEl('svg', {
    viewBox: '44 36 200 218',
    class: `minigame-svg minigame-${mode}`,
    role: 'application',
    'aria-label': `มินิเกม${MODE_LABELS_TH[mode] || 'ในห้องหัตถการ'}`,
  });
  // Strict iOS Safari guardrail: touch-action: none ONLY on the minigame <svg>
  svg.style.touchAction = 'none';

  if (stageHost) {
    host.appendChild(svg);
  } else {
    container.append(internalStatus, svg, internalAutoBtn);
  }

  const setStatus = (msg) => {
    if (internalStatus) internalStatus.textContent = msg;
    if (typeof onStatusChange === 'function') onStatusChange(msg);
  };
  const setProgress = (pct, label) => {
    if (typeof onProgressChange === 'function') onProgressChange(clamp(pct, 0, 100), label);
  };
  const setExpr = (expr) => {
    if (typeof onExpressionChange === 'function') onExpressionChange(expr);
  };

  let destroyed = false;
  let finished = false;
  let rafId = 0;
  let transitionTimer = null;
  let exprResetTimer = null;
  const activePointers = new Set();
  const cleanups = [];

  function addWindowListener(type, fn, opts) {
    window.addEventListener(type, fn, opts);
    cleanups.push(() => window.removeEventListener(type, fn, opts));
  }

  function startRaf(loopFn) {
    if (destroyed || finished || rafId) return;
    activeRafCount += 1;
    const wrapped = (now) => {
      if (destroyed || finished) {
        rafId = 0;
        activeRafCount = Math.max(0, activeRafCount - 1);
        return;
      }
      const keepGoing = loopFn(now);
      if (keepGoing === false || destroyed || finished) {
        rafId = 0;
        activeRafCount = Math.max(0, activeRafCount - 1);
        return;
      }
      rafId = requestAnimationFrame(wrapped);
    };
    rafId = requestAnimationFrame(wrapped);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      activeRafCount = Math.max(0, activeRafCount - 1);
    }
  }

  function clearTimers() {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    if (exprResetTimer) {
      clearTimeout(exprResetTimer);
      exprResetTimer = null;
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stopLoop();
    clearTimers();
    activePointers.clear();
    for (const fn of cleanups) {
      try { fn(); } catch {}
    }
    cleanups.length = 0;
  }

  function complete(scoreObj) {
    if (finished || destroyed) return;
    finished = true;
    destroy();
    if (typeof onComplete === 'function') onComplete(scoreObj);
  }

  function finishAuto() {
    if (finished || destroyed) return;
    stopLoop();
    clearTimers();
    activePointers.clear();
    const baseAuto = clamp(Math.round(74 + (Number(loadout.scoreBonus) || 0) * 0.5), 25, 92);
    const stars = baseAuto >= 88 ? 5 : baseAuto >= 72 ? 4 : baseAuto >= 54 ? 3 : 2;
    if (onSound) onSound('tap');
    complete({ score: baseAuto, stars, autoResolved: true });
  }

  if (internalAutoBtn) {
    internalAutoBtn.addEventListener('click', finishAuto);
    cleanups.push(() => internalAutoBtn.removeEventListener('click', finishAuto));
  }

  // Expose QA inspection hooks
  svg.__getActivePointerCount = () => activePointers.size;
  svg.__getActiveRafCount = () => activeRafCount;

  const jitter = Math.max(0, Number(loadout.jitter) || 0);
  const scoreBonus = Number(loadout.scoreBonus) || 0;
  const palette = getSupplyLiquidPalette(loadout.gradeId);

  /* ---------------- MODE 1: INJECT (4+ cheek/forehead/chin targets + Syringe Poke FX) ---------------- */
  if (mode === 'inject') {
    // Coordinates strictly avoid eyes (y: 109..125) on createFaceSvg viewBox="44 36 200 218"
    const baseTargets = [
      { x: 116, y: 141, side: 'left', area: 'แก้มซ้าย' },
      { x: 172, y: 141, side: 'right', area: 'แก้มขวา' },
      { x: 144, y: 84, side: 'right', area: 'หน้าผาก' },
      { x: 144, y: 164, side: 'left', area: 'คาง' },
      { x: 122, y: 88, side: 'left', area: 'ขมับซ้าย' },
    ];
    const extra = Math.max(0, Number(loadout.extraTargets) || 0);
    const targetCount = clamp(4 + extra, 4, 5);
    const targets = baseTargets.slice(0, targetCount);

    let idx = 0;
    const taps = [];
    let phase = 0;
    let tapLockUntil = 0;
    let activePoke = null; // { startMs, durationMs, pose, node, plungerNode, fxGroup }

    const stampsLayer = sEl('g', { 'data-layer': 'stamps' });
    const ringGroup = sEl('g', { 'data-layer': 'target-ring' });
    const fxLayer = sEl('g', { 'data-layer': 'syringe-fx' });

    const goalR = clamp(12.5 + (scoreBonus > 0 ? 1.8 : 0), 11, 15);
    const goalCircle = sEl('circle', {
      cx: targets[0].x,
      cy: targets[0].y,
      r: goalR.toFixed(1),
      fill: 'rgba(74,124,111,0.18)',
      stroke: '#3E7A69',
      'stroke-width': 2.0,
      'stroke-dasharray': '3.5 2.5',
    });
    const shrinkRing = sEl('circle', {
      cx: targets[0].x,
      cy: targets[0].y,
      r: '28',
      fill: 'none',
      stroke: '#E07A5F',
      'stroke-width': 2.6,
    });
    const centerDot = sEl('circle', {
      cx: targets[0].x,
      cy: targets[0].y,
      r: '3.2',
      fill: '#3E7A69',
      stroke: 'none',
    });
    ringGroup.append(goalCircle, shrinkRing, centerDot);
    svg.append(stampsLayer, ringGroup, fxLayer);

    setStatus(`แตะตอนวงส้มหดพอดีเส้นประ · ${targets[0].area} (จุด 1/${targetCount})`);
    setProgress(0, `0/${targetCount} จุด`);

    let lastTs = performance.now();
    const speed = 1.18 + jitter * 0.85;

    function spawnPokeFx(pose, nowMs) {
      while (fxLayer.firstChild) fxLayer.removeChild(fxLayer.firstChild);

      const fxWrap = sEl('g', { 'data-poke-tier': pose.tier });
      const { group: syrGroup, plungerGroup } = createPapercutSyringeGroup(palette, 0.1);
      syrGroup.setAttribute('transform', `translate(${pose.tipX} ${pose.tipY}) rotate(${pose.angleDeg})`);

      // Soft impact ripple ring (no red blood)
      const rippleCol = pose.tier === 'miss' ? '#E89B54' : (pose.tier === 'perfect' ? '#58B09C' : '#E8B84B');
      const ripple = sEl('circle', {
        cx: pose.tipX,
        cy: pose.tipY,
        r: '6',
        fill: 'none',
        stroke: rippleCol,
        'stroke-width': 1.4,
        opacity: '0.85',
      });
      fxWrap.appendChild(ripple);

      // Sparkles for perfect/good
      if (pose.sparkles > 0) {
        const offsets = [
          [-12, -10, 5.2],
          [12, -8, 4.4],
          [0, -15, 3.8],
        ].slice(0, pose.sparkles);
        for (const [ox, oy, sr] of offsets) {
          fxWrap.appendChild(createStarPolygon(pose.tipX + ox, pose.tipY + oy, sr, sr * 0.42, '#F5C451'));
        }
      }

      // Splash droplets for miss (uses liquid color or soft aqua — NEVER blood red!)
      for (const d of pose.droplets) {
        fxWrap.appendChild(sEl('circle', {
          cx: (pose.tipX + d.dx).toFixed(1),
          cy: (pose.tipY + d.dy).toFixed(1),
          r: String(d.r),
          fill: palette.droplet,
          'data-splash-droplet': 'true',
          'data-droplet-color': palette.droplet,
          stroke: 'none',
        }));
      }

      // Floating short feedback badge
      const pillBg = pose.tier === 'perfect' ? '#3E7A69' : (pose.tier === 'good' ? '#C78A22' : '#D97B48');
      const badgeY = Math.max(48, pose.tipY - 22);
      const badgeG = sEl('g', { transform: `translate(${pose.tipX} ${badgeY})`, 'data-poke-label': pose.label }, [
        sEl('rect', { x: -20, y: -9, width: 40, height: 17, rx: 8.5, fill: pillBg, stroke: 'none' }),
        (() => {
          const t = sEl('text', {
            x: 0,
            y: 3,
            'text-anchor': 'middle',
            fill: '#FFFDF8',
            'font-size': '9.5',
            'font-weight': '800',
            stroke: 'none',
          });
          t.textContent = pose.label;
          return t;
        })(),
      ]);

      fxWrap.append(syrGroup, badgeG);
      fxLayer.appendChild(fxWrap);

      activePoke = {
        startMs: nowMs,
        durationMs: 380,
        pose,
        syrGroup,
        plungerGroup,
        ripple,
        fxWrap,
      };
    }

    startRaf((now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (idx < targetCount) {
        phase = (phase + dt * speed) % 1;
        const jOffset = jitter > 0 ? Math.sin(now * 0.028) * jitter * 4.2 : 0;
        const r = clamp(30 - phase * 23 + jOffset, 5.5, 33);
        shrinkRing.setAttribute('r', r.toFixed(1));
        if (jitter >= 0.25) {
          const jx = Math.sin(now * 0.032) * jitter * 2.2;
          const jy = Math.cos(now * 0.027) * jitter * 1.6;
          shrinkRing.setAttribute('cx', (targets[idx].x + jx).toFixed(1));
          shrinkRing.setAttribute('cy', (targets[idx].y + jy).toFixed(1));
        }
      }

      if (activePoke) {
        const p = clamp((now - activePoke.startMs) / activePoke.durationMs, 0, 1);
        const { pose, syrGroup, plungerGroup, ripple, fxWrap } = activePoke;
        // Approach -> press -> slight lift
        const travel = p < 0.28
          ? (1 - p / 0.28) * 14
          : (p > 0.78 ? ((p - 0.78) / 0.22) * 8 : 0);
        const shakeAngle = pose.shake && p >= 0.2 && p <= 0.75 ? Math.sin(p * 38) * 4.5 : 0;
        const rad = ((pose.angleDeg - 90) * Math.PI) / 180;
        const bx = pose.tipX + Math.cos(rad) * travel;
        const by = pose.tipY + Math.sin(rad) * travel;
        syrGroup.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${(pose.angleDeg + shakeAngle).toFixed(1)})`);

        const plungeP = p < 0.25 ? 0 : clamp((p - 0.25) / 0.45, 0, 1);
        plungerGroup.setAttribute('transform', `translate(0 ${(plungeP * pose.plunger * 18).toFixed(1)})`);
        ripple.setAttribute('r', (6 + p * 14).toFixed(1));
        ripple.setAttribute('opacity', (1 - p).toFixed(2));
        if (p > 0.82) {
          fxWrap.setAttribute('opacity', ((1 - p) / 0.18).toFixed(2));
        }
        if (p >= 1) {
          while (fxLayer.firstChild) fxLayer.removeChild(fxLayer.firstChild);
          activePoke = null;
        }
      }

      return true;
    });

    const onDown = (e) => {
      if (finished || destroyed || idx >= targetCount) return;
      const nowMs = performance.now();
      if (nowMs < tapLockUntil) return; // 180ms rapid-tap guard
      tapLockUntil = nowMs + 180;

      activePointers.add(e.pointerId);
      const curTarget = targets[idx];
      const pt = getSvgPoint(svg, e.clientX, e.clientY);
      const curR = Number(shrinkRing.getAttribute('r')) || 22;
      const errorRatio = Math.abs(curR - goalR) / 16.5;
      taps.push({ errorRatio });

      const tier = errorRatio <= 0.28 ? 'perfect' : (errorRatio <= 0.62 ? 'good' : 'miss');
      const pose = computeSyringePokePose(
        tier,
        curTarget,
        { x: pt.x - curTarget.x, y: pt.y - curTarget.y },
        curTarget.side
      );

      if (onSound) onSound(tier === 'miss' ? 'oops' : tier === 'perfect' ? 'perfect' : 'tap');
      setExpr(pose.expression);
      if (exprResetTimer) clearTimeout(exprResetTimer);
      exprResetTimer = setTimeout(() => {
        if (!destroyed && !finished) setExpr('neutral');
      }, 420);

      spawnPokeFx(pose, nowMs);

      // Leave cute star or mini star plaster on completed point
      if (tier === 'miss') {
        stampsLayer.appendChild(sEl('g', { transform: `translate(${curTarget.x} ${curTarget.y}) rotate(-12)` }, [
          sEl('rect', { x: -7, y: -3, width: 14, height: 6, rx: 2, fill: '#F3DFB8', stroke: 'none' }),
          createStarPolygon(0, 0, 2.4, 1.1, '#E07A5F'),
        ]));
      } else {
        stampsLayer.appendChild(createStarPolygon(curTarget.x, curTarget.y, 4.6, 2.1, '#F2C14E'));
      }

      idx += 1;
      setProgress((idx / targetCount) * 100, `${idx}/${targetCount} จุด`);

      if (idx >= targetCount) {
        ringGroup.setAttribute('visibility', 'hidden');
        setStatus(`ฉีดครบ ${targetCount}/${targetCount} จุดแล้ว กำลังเช็กผล...`);
        transitionTimer = setTimeout(() => {
          transitionTimer = null;
          complete(scoreInjectionTaps(taps, { expectedTargets: targetCount, scoreBonus }));
        }, 380);
        return;
      }

      goalCircle.setAttribute('cx', targets[idx].x);
      goalCircle.setAttribute('cy', targets[idx].y);
      shrinkRing.setAttribute('cx', targets[idx].x);
      shrinkRing.setAttribute('cy', targets[idx].y);
      centerDot.setAttribute('cx', targets[idx].x);
      centerDot.setAttribute('cy', targets[idx].y);
      phase = 0;
      setStatus(`แตะตอนวงส้มหดพอดีเส้นประ · ${targets[idx].area} (จุด ${idx + 1}/${targetCount})`);
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
    };

    const onInterrupt = () => {
      activePointers.clear();
      stopLoop();
      clearTimers();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 2: INCISION (Brow/Eyelid Comedy Guide + Cosmetic Stylus) ---------------- */
  else if (mode === 'incision') {
    // Arch cleanly ABOVE brows/eyes (y=94..102) on createFaceSvg viewBox="44 36 200 218"
    const waypoints = [
      { x: 106, y: 102 },
      { x: 124, y: 95 },
      { x: 144, y: 93 },
      { x: 164, y: 95 },
      { x: 182, y: 102 },
    ];
    const corridorWidth = Math.round(16 * (Number(loadout.corridorScale) || 1));
    const pathD = waypoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

    const guideLane = sEl('path', {
      d: pathD,
      fill: 'none',
      stroke: 'rgba(74,124,111,0.22)',
      'stroke-width': corridorWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    const guideDash = sEl('path', {
      d: pathD,
      fill: 'none',
      stroke: '#D97156',
      'stroke-width': 2.2,
      'stroke-dasharray': '4.5 3.5',
      'stroke-linecap': 'round',
    });
    // Direction chevron arrow along midpoint
    const dirArrow = sEl('polygon', {
      points: '141,89 148,93 141,97 143,93',
      fill: '#3E7A69',
      stroke: 'none',
    });
    const startDot = sEl('circle', { cx: waypoints[0].x, cy: waypoints[0].y, r: 6.5, fill: '#4A7C6F', stroke: '#FFFDF8', 'stroke-width': 1.4 });
    const endDot = sEl('circle', { cx: waypoints[waypoints.length - 1].x, cy: waypoints[waypoints.length - 1].y, r: 6.5, fill: '#E07A5F', stroke: '#FFFDF8', 'stroke-width': 1.4 });

    const tracePath = sEl('path', {
      d: '',
      fill: 'none',
      stroke: '#3E8A79',
      'stroke-width': 3.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'data-incision-trace': 'true',
    });

    // Cute cosmetic pen / cotton swab cursor following finger (0 blood)
    const stylusGroup = sEl('g', {
      visibility: 'hidden',
      'data-cosmetic-stylus': 'true',
    }, [
      sEl('polygon', { points: '0,0 5,-8 14,-22 10,-25 1,-11', fill: '#F3DFC1', stroke: 'none' }),
      sEl('circle', { cx: 0, cy: 0, r: 3.2, fill: '#FFFDF8', stroke: 'none' }),
      sEl('polygon', { points: '10,-25 14,-22 18,-28 14,-31', fill: '#4A7C6F', stroke: 'none' }),
    ]);

    const sparkLayer = sEl('g');
    svg.append(guideLane, guideDash, dirArrow, startDot, endDot, tracePath, sparkLayer, stylusGroup);

    setStatus('ลากนิ้วเดียวตามเส้นประเหนือคิ้ว จากจุดเขียวไปจุดส้ม');
    setProgress(0, 'พร้อมลากแนว');

    const samples = [];
    let drawingPointerId = null;
    let lastSparkIdx = 0;

    const minDistToWaypoints = (pt) => {
      let best = Infinity;
      for (const w of waypoints) {
        const d = Math.hypot(pt.x - w.x, pt.y - w.y);
        if (d < best) best = d;
      }
      return best;
    };

    const finishTrace = () => {
      if (drawingPointerId === null) return;
      drawingPointerId = null;
      activePointers.clear();
      stylusGroup.setAttribute('visibility', 'hidden');
      if (samples.length >= 2) {
        setProgress(100, 'ลากครบแล้ว');
        complete(scoreIncisionPath(samples, waypoints, corridorWidth, {
          scoreBonus,
          snagPenalty: Number(loadout.snagPenalty) || 0,
          corridorScale: Number(loadout.corridorScale) || 1,
        }));
      }
    };

    const onDown = (e) => {
      if (finished || destroyed || drawingPointerId !== null) return;
      activePointers.add(e.pointerId);
      drawingPointerId = e.pointerId;
      samples.length = 0;
      lastSparkIdx = 0;
      while (sparkLayer.firstChild) sparkLayer.removeChild(sparkLayer.firstChild);
      const pt = getSvgPoint(svg, e.clientX, e.clientY);
      samples.push(pt);
      tracePath.setAttribute('d', `M${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      stylusGroup.setAttribute('visibility', 'visible');
      stylusGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      if (onSound) onSound('paperCut');
    };

    const onMove = (e) => {
      if (drawingPointerId !== e.pointerId || finished || destroyed) return;
      const pt = getSvgPoint(svg, e.clientX, e.clientY);
      samples.push(pt);
      const prev = tracePath.getAttribute('d') || '';
      tracePath.setAttribute('d', `${prev} L${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      stylusGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);

      const offLane = minDistToWaypoints(pt) > corridorWidth * 0.95;
      if (onSound) onSound('trace');
      tracePath.setAttribute('stroke', offLane ? '#E89B54' : '#3E8A79');
      if (!offLane && samples.length - lastSparkIdx >= 6) {
        lastSparkIdx = samples.length;
        sparkLayer.appendChild(createStarPolygon(pt.x, pt.y - 5, 3.2, 1.4, '#F5C451'));
      }
      const prog = clamp(((pt.x - waypoints[0].x) / (waypoints[waypoints.length - 1].x - waypoints[0].x)) * 100, 5, 98);
      setProgress(prog, offLane ? 'ระวังออกนอกเลน!' : 'แนวเนียนสวย');
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (drawingPointerId === e.pointerId) {
        finishTrace();
      }
    };

    const onInterrupt = () => {
      activePointers.clear();
      drawingPointerId = null;
      stylusGroup.setAttribute('visibility', 'hidden');
      stopLoop();
      clearTimers();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointermove', onMove);
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 4: LASER (Rub the spots away, keep moving, lift to cool down) ---------------- */
  else if (mode === 'laser') {
    const RUB_DISTANCE = 72; // rubbing length (viewBox units) that wipes one spot
    const HOT = 0.8;
    const WARM = 0.55;
    // Better heads run cooler. A nurse widens corridorScale, so she helps here too.
    const heatMult = clamp(1 + (1 - (Number(loadout.corridorScale) || 1)) * 2, 0.6, 1.8);

    const flush = createLaserHeatFlush(0);
    const gauge = createLaserHeatGauge(0);
    const spotLayer = sEl('g', { 'data-layer': 'laser-spots' });
    const sparkLayer = sEl('g', { 'data-layer': 'laser-sparks' });
    const handpiece = createLaserHandpiece(loadout.gradeId || 'clinic_std');
    const beam = handpiece.querySelector('.laser-beam');

    // A full beard covers the chin, so that spot is not part of the job
    const spots = LASER_SPOTS.filter((s) => !(hasBeard && s.id === 'chin')).map((s, i) => {
      const node = createLaserSpot(s, i);
      node.setAttribute('data-laser-spot', s.id);
      spotLayer.appendChild(node);
      return { ...s, node, rubbed: 0 };
    });
    const total = spots.length;

    let pointerId = null;
    let pt = { x: 176, y: 172 };
    let movedSinceFrame = 0;
    let speed = 0;
    let heat = 0;
    let peakHeat = 0;
    let lastNow = 0;
    let zone = 'idle';
    let ending = false;

    const HINTS = {
      idle: 'ถูนิ้วไปมาบนจุดด่าง อย่าค้างที่เดิม',
      cool: 'ถูไปเรื่อย ๆ เกจยังเย็น',
      warm: 'เริ่มร้อนแล้ว ยกนิ้วพักแป๊บ',
      hot: 'ร้อนจัด! ยกนิ้วเดี๋ยวนี้',
    };
    const setZone = (next) => {
      if (next === zone) return;
      zone = next;
      setStatus(HINTS[next]);
      setExpr(next === 'hot' ? 'awkward' : 'neutral');
      if (next === 'hot' && onSound) onSound('hot');
    };
    const clearedCount = () => spots.filter((s) => s.rubbed >= 1).length;
    const averageCleared = () => spots.reduce((sum, s) => sum + s.rubbed, 0) / total;
    const showProgress = () => setProgress(averageCleared() * 100, `หายแล้ว ${clearedCount()}/${total} จุด`);
    const placeHandpiece = (x, y) => handpiece.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    // Same oval as the face, so resting the finger on the pillow does not cook anyone
    const isOnFace = (p) => ((p.x - 144) / 52) ** 2 + ((p.y - 126) / 56) ** 2 <= 1;

    const endWith = (burned, wait) => {
      if (ending) return;
      ending = true;
      pointerId = null;
      activePointers.clear();
      beam.setAttribute('visibility', 'hidden');
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(scoreLaserRub({ cleared: averageCleared(), peakHeat, burned }, { scoreBonus }));
      }, wait);
    };

    svg.append(flush, spotLayer, createLaserGoggles(), sparkLayer, handpiece, gauge);
    placeHandpiece(pt.x, pt.y);
    beam.setAttribute('visibility', 'hidden');
    setStatus(HINTS.idle);
    showProgress();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - (lastNow || now)) / 1000));
      lastNow = now;
      if (ending) return false;
      const firing = pointerId !== null;
      const moved = Math.min(movedSinceFrame, 26);
      movedSinceFrame = 0;
      if (dt > 0) speed = speed * 0.8 + (moved / dt) * 0.2;

      const wobble = firing ? jitter * 13 : 0;
      const bx = pt.x + Math.sin(now / 61) * wobble;
      const by = pt.y + Math.cos(now / 47) * wobble;
      placeHandpiece(bx, by);

      if (firing && isOnFace(pt)) {
        if (onSound) onSound('laser');
        // Standing still heats about five times faster than a steady rub
        const still = 1 - clamp(speed / 65, 0, 1);
        heat += (0.13 + still * 0.49) * heatMult * dt;
        for (const s of spots) {
          if (s.rubbed >= 1 || Math.hypot(bx - s.x, by - s.y) > s.r + 8) continue;
          s.rubbed = Math.min(1, s.rubbed + moved / RUB_DISTANCE);
          s.node.setAttribute('opacity', (1 - s.rubbed).toFixed(2));
          if (s.rubbed >= 1) {
            sparkLayer.appendChild(createStarPolygon(s.x, s.y, 4.6, 2.1, '#FFF7DF'));
            if (onSound) onSound('tap');
          }
        }
      } else {
        heat -= 0.34 * dt;
      }
      heat = clamp(heat, 0, 1);
      peakHeat = Math.max(peakHeat, heat);
      setLaserHeat(gauge, heat);
      setLaserHeat(flush, heat);
      showProgress();

      if (heat >= 1) {
        setStatus('ร้อนเกิน! หน้าแดงเป็นกุ้งแล้ว');
        setExpr('annoyed');
        if (onSound) onSound('sizzle');
        endWith(true, 700);
        return false;
      }
      if (clearedCount() === total) {
        setStatus('จุดด่างหายครบแล้ว กำลังเช็กผล...');
        setExpr('happy');
        endWith(false, 420);
        return false;
      }
      setZone(heat >= HOT ? 'hot' : heat >= WARM ? 'warm' : 'cool');
      // Nothing left to animate once the finger is up and the skin is cool again
      return firing || heat > 0;
    };

    const wake = () => {
      lastNow = 0;
      startRaf(loop);
    };

    const onDown = (e) => {
      if (finished || destroyed || ending || pointerId !== null) return;
      activePointers.add(e.pointerId);
      pointerId = e.pointerId;
      pt = getSvgPoint(svg, e.clientX, e.clientY);
      movedSinceFrame = 0;
      speed = 65; // a fresh touch is not a dwell yet
      beam.setAttribute('visibility', 'visible');
      if (!rafId) wake();
    };

    const onMove = (e) => {
      if (pointerId !== e.pointerId || finished || destroyed || ending) return;
      const next = getSvgPoint(svg, e.clientX, e.clientY);
      movedSinceFrame += Math.hypot(next.x - pt.x, next.y - pt.y);
      pt = next;
    };

    const release = () => {
      pointerId = null;
      movedSinceFrame = 0;
      beam.setAttribute('visibility', 'hidden');
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (pointerId === e.pointerId) release();
    };

    // The ending timer stays alive: leaving the app right after the last spot must still pay out
    const onInterrupt = () => {
      activePointers.clear();
      release();
      stopLoop();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointermove', onMove);
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 5: MASK (Spread it before it dries, then peel upwards while the gauge is green) ---------------- */
  else if (mode === 'mask') {
    const SPREAD_DISTANCE = 26; // finger travel (viewBox units) that covers one patch
    const LOCK = 0.5; // the mask is too dry to spread from here on
    const PEEL_PULL = 24;
    // Better masks dry slower and forgive more. A nurse widens corridorScale, so she helps here too.
    const ease = clamp(Number(loadout.corridorScale) || 1, 0.6, 1.35);
    const green = [0.74 - 0.08 * ease, 0.74 + 0.08 * ease];
    const gradeId = loadout.gradeId || 'clinic_std';

    const sheet = sEl('g', { 'data-layer': 'mask-sheet' });
    const gauge = createMaskDryGauge(green);
    const spatula = createMaskSpatula(gradeId);
    const hint = sEl('g', { 'data-layer': 'mask-peel-hint', visibility: 'hidden' }, [
      sEl('path', { d: 'M196 150V120M188 129L196 119L204 129', fill: 'none', stroke: '#FFFDF8', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M196 150V120M188 129L196 119L204 129', fill: 'none', stroke: '#3F8A57', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    ]);
    // A full beard covers the chin, so that patch is not part of the job
    const patches = MASK_PATCHES.filter((p) => !(hasBeard && p.id === 'chin')).map((p, i) => {
      const node = createMaskPatch(p, i, gradeId);
      node.setAttribute('opacity', '0.14');
      sheet.appendChild(node);
      return { ...p, node, done: 0 };
    });
    const total = patches.length;

    let phase = 'spread';
    let pointerId = null;
    let pt = { x: 186, y: 178 };
    let grabY = null;
    let dry = 0;
    let lastNow = 0;
    let ending = false;
    let shownStatus = '';
    let greenRung = false;

    const say = (text) => {
      if (text === shownStatus) return;
      shownStatus = text;
      setStatus(text);
    };
    const coveredCount = () => patches.filter((p) => p.done >= 1).length;
    const averageCovered = () => patches.reduce((sum, p) => sum + p.done, 0) / total;
    const isGreen = () => dry >= green[0] && dry <= green[1];
    const liftSheet = (dy) => sheet.setAttribute('transform', `translate(0 ${dy.toFixed(1)}) rotate(${(dy * 0.12).toFixed(2)} 144 140)`);
    const placeSpatula = () => spatula.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);

    const endWith = (browOff, wait) => {
      if (ending) return;
      ending = true;
      pointerId = null;
      grabY = null;
      activePointers.clear();
      hint.setAttribute('visibility', 'hidden');
      const outside = dry < green[0] ? green[0] - dry : Math.max(0, dry - green[1]);
      const result = scoreMaskSpread({ covered: averageCovered(), peelDelta: outside / 0.16, browOff }, { scoreBonus });
      liftSheet(-46);
      sheet.setAttribute('opacity', '0.9');
      if (onSound) onSound(browOff ? 'browOff' : 'peel');
      if (browOff) {
        svg.appendChild(createMaskBrowScrap(166, 74, gradeId, -10));
        say('แห้งเกิน! คิ้วติดมากับมาสก์แล้ว');
        setExpr('brow_off');
      } else {
        say(outside > 0 ? 'ลอกออกแล้ว ยังมีเศษติดนิดหน่อย' : 'ลอกเนียนพอดี กำลังเช็กผล...');
        setExpr('happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, wait);
    };

    const startPeel = () => {
      phase = 'peel';
      pointerId = null; // a new touch is needed, so the last stroke never tears the mask
      spatula.setAttribute('visibility', 'hidden');
      hint.setAttribute('visibility', 'visible');
      for (const p of patches) p.node.setAttribute('opacity', (p.done >= 1 ? 1 : p.done * 0.8).toFixed(2));
      if (onSound) onSound('tap');
    };

    svg.append(sheet, spatula, hint, gauge);
    placeSpatula();
    setMaskDry(gauge, 0);
    say('ถูนิ้วทามาสก์ให้ทั่วหน้า ก่อนแห้ง');
    setProgress(0, `ทาแล้ว 0/${total} จุด`);

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - (lastNow || now)) / 1000));
      lastNow = now;
      if (ending) return false;
      if (phase === 'spread') {
        const allDone = coveredCount() === total;
        dry += (dt / (9 * ease)) * LOCK * (allDone ? 6 : 1);
        setProgress(averageCovered() * 100, `ทาแล้ว ${coveredCount()}/${total} จุด`);
        if (allDone) say('ทาครบแล้ว ยกนิ้วรอให้แห้ง');
        else if (dry > LOCK * 0.7) say('ใกล้แห้งแล้ว รีบทาให้ครบ');
        if (dry >= LOCK) {
          dry = LOCK;
          startPeel();
        }
      } else {
        dry = Math.min(1, dry + (dt / 3.6) * (1 - LOCK));
        if (isGreen()) {
          if (!greenRung && onSound) onSound('ready');
          greenRung = true;
          say('เขียวแล้ว! แตะแล้วลากขึ้นเพื่อลอก');
          setExpr('happy');
        } else if (dry < green[0]) {
          say('รอเกจเขียว แล้วลากขึ้นเพื่อลอก');
        } else {
          say('แห้งไปแล้ว ลอกเดี๋ยวนี้!');
          setExpr('awkward');
        }
        setProgress(dry * 100, isGreen() ? 'ลอกได้เลย' : dry < green[0] ? 'รอแห้ง' : 'แห้งเกิน');
        if (dry >= 1) {
          setMaskDry(gauge, 1);
          endWith(true, 900);
          return false;
        }
      }
      setMaskDry(gauge, dry);
      return true;
    };

    const spreadTo = (next) => {
      const moved = Math.min(26, Math.hypot(next.x - pt.x, next.y - pt.y));
      // Sample the stroke, so a fast finger does not jump over a patch
      const near = (p) => [0.25, 0.5, 0.75, 1].some((k) => Math.hypot(pt.x + (next.x - pt.x) * k - p.x, pt.y + (next.y - pt.y) * k - p.y) <= p.r + 3);
      for (const p of patches) {
        if (p.done >= 1 || !near(p)) continue;
        p.done = Math.min(1, p.done + moved / SPREAD_DISTANCE);
        if (onSound) onSound('smear');
        p.node.setAttribute('opacity', (0.14 + p.done * 0.86).toFixed(2));
        if (p.done >= 1 && onSound) onSound('tap');
      }
      pt = next;
      placeSpatula();
    };

    const onDown = (e) => {
      if (finished || destroyed || ending || pointerId !== null) return;
      activePointers.add(e.pointerId);
      pointerId = e.pointerId;
      const at = getSvgPoint(svg, e.clientX, e.clientY);
      if (phase === 'spread') {
        pt = at;
        placeSpatula();
      } else {
        grabY = at.y;
      }
      if (!rafId) {
        lastNow = 0;
        startRaf(loop);
      }
    };

    const onMove = (e) => {
      if (pointerId !== e.pointerId || finished || destroyed || ending) return;
      const next = getSvgPoint(svg, e.clientX, e.clientY);
      if (phase === 'spread') {
        spreadTo(next);
        return;
      }
      if (grabY === null) return;
      const pull = grabY - next.y;
      if (pull >= PEEL_PULL) endWith(dry >= green[1] + 0.12, dry >= green[1] + 0.12 ? 900 : 520);
      else liftSheet(-Math.max(0, pull) * 0.5);
    };

    const release = () => {
      pointerId = null;
      grabY = null;
      if (phase === 'peel' && !ending) liftSheet(0);
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (pointerId === e.pointerId) release();
    };

    // Drying waits while the player is away; the ending timer stays alive so a finished case still pays out
    const onInterrupt = () => {
      const paused = Boolean(rafId) && !ending;
      activePointers.clear();
      release();
      stopLoop();
      if (paused) say('พักไว้ให้แล้ว แตะหน้าลูกค้าเพื่อทำต่อ');
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointermove', onMove);
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 6: WHITEN (Hold the light on each tooth, let go while the gauge is green) ---------------- */
  else if (mode === 'whiten') {
    // Better gel brightens slower and has a wider green zone. A nurse widens corridorScale, so she helps here too.
    const ease = clamp(Number(loadout.corridorScale) || 1, 0.6, 1.35);
    const green = [0.75 - 0.1 * ease, 0.75 + 0.1 * ease];
    const wobble = clamp(Number(loadout.jitter) || 0, 0, 0.6);
    const mouth = createWhitenMouth();
    const lamp = createWhitenLamp(loadout.gradeId || 'clinic_std');
    const gauge = createWhitenGauge(green);
    // Every tooth has drunk a different amount of coffee and takes the light at its own pace
    const teeth = WHITEN_TEETH.map((t, i) => ({ ...t, shade: [0.3, 0.12, 0.22, 0.05, 0.26, 0.16][i], pace: [1, 0.86, 1.12, 0.94, 1.18, 0.9][i], done: false }));
    const total = teeth.length;

    let pointerId = null;
    let lit = null;
    let lastNow = 0;
    let litFor = 0;
    let ending = false;
    let shownStatus = '';

    const say = (text) => {
      if (text === shownStatus) return;
      shownStatus = text;
      setStatus(text);
    };
    const doneCount = () => teeth.filter((t) => t.done).length;
    const showProgress = () => setProgress((doneCount() / total) * 100, `ขาวแล้ว ${doneCount()}/${total} ซี่`);
    const placeLamp = (t) => lamp.setAttribute('transform', `translate(${t.x} ${t.y + 2})`);

    const endWith = (flashed, wait) => {
      if (ending) return;
      ending = true;
      pointerId = null;
      lit = null;
      activePointers.clear();
      setLampLit(lamp, false);
      const share = (fn) => teeth.reduce((sum, t) => sum + fn(t), 0) / total;
      const result = scoreWhitenGlow({
        brightened: share((t) => Math.min(1, t.shade / green[0])),
        overshoot: share((t) => Math.max(0, t.shade - green[1]) / (1 - green[1])),
        flashed,
      }, { scoreBonus });
      if (flashed) {
        lamp.setAttribute('visibility', 'hidden');
        svg.insertBefore(createWhitenFlash(), gauge);
        if (onSound) onSound('browOff');
        say('สว่างเกิน! ทั้งห้องต้องหยีตาแล้ว');
        setExpr('awkward');
      } else {
        const over = teeth.some((t) => t.shade > green[1]);
        say(over ? 'เสร็จแล้ว บางซี่สว่างกว่าเพื่อนนิดหน่อย' : 'ขาวเท่ากันทุกซี่ กำลังเช็กผล...');
        setExpr('happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, wait);
    };

    svg.append(mouth, lamp, gauge);
    for (const t of teeth) setToothShade(mouth, t.id, t.shade);
    placeLamp(teeth[2]);
    setWhitenShade(gauge, 0);
    say('กดค้างบนฟันทีละซี่ แล้วปล่อยตอนเกจเขียว');
    showProgress();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - (lastNow || now)) / 1000));
      lastNow = now;
      if (ending || !lit) return false;
      litFor += dt;
      lit.shade = Math.min(1, lit.shade + (dt * 0.38 * lit.pace / ease) * (1 + wobble * Math.sin(litFor * 11)));
      setToothShade(mouth, lit.id, lit.shade);
      setWhitenShade(gauge, lit.shade);
      if (lit.shade >= 1) {
        endWith(true, 950);
        return false;
      }
      if (lit.shade > green[1]) {
        say('สว่างไปแล้ว ปล่อยเดี๋ยวนี้!');
        setExpr('awkward');
        if (onSound) onSound('hot');
      } else if (lit.shade >= green[0]) {
        say('เขียวแล้ว! ปล่อยนิ้วเลย');
        if (!lit.rung && onSound) onSound('ready');
        lit.rung = true;
      } else {
        say('ค้างไว้ รอเกจเขียว');
        if (onSound) onSound('laser');
      }
      return true;
    };

    const onDown = (e) => {
      if (finished || destroyed || ending || pointerId !== null) return;
      const at = getSvgPoint(svg, e.clientX, e.clientY);
      const hit = teeth.find((t) => Math.abs(at.x - t.x) <= t.w / 2 + 1 && Math.abs(at.y - t.y) <= t.h / 2 + 12);
      if (!hit) return;
      if (hit.done) {
        say('ซี่นี้เสร็จแล้ว เลือกซี่ที่ยังเหลือง');
        return;
      }
      activePointers.add(e.pointerId);
      pointerId = e.pointerId;
      lit = hit;
      litFor = 0;
      lastNow = 0;
      placeLamp(hit);
      setLampLit(lamp, true);
      setWhitenShade(gauge, hit.shade);
      if (!rafId) startRaf(loop);
    };

    const release = () => {
      const t = lit;
      pointerId = null;
      lit = null;
      if (!t || ending) return;
      setLampLit(lamp, false);
      if (t.shade < green[0]) {
        say('ยังเหลืองอยู่ กดค้างซี่เดิมต่อได้');
        return;
      }
      t.done = true;
      setToothDone(mouth, t.id);
      const over = t.shade > green[1];
      if (onSound) onSound(over ? 'oops' : 'perfect');
      setExpr(over ? 'awkward' : 'happy');
      showProgress();
      if (doneCount() === total) endWith(false, 620);
      else say(over ? 'สว่างไปนิด ซี่ต่อไปปล่อยเร็วขึ้น' : 'ขาวพอดี ต่อซี่ถัดไป');
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (pointerId === e.pointerId) release();
    };

    // The light goes off while the player is away; the ending timer stays alive so a finished case still pays out
    const onInterrupt = () => {
      activePointers.clear();
      release();
      stopLoop();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 7: LIFT (Drag each tape up and out, let go while the gauge is green, match both sides) ---------------- */
  else if (mode === 'lift') {
    // Better tape gives a wider green zone and creeps less. A nurse widens corridorScale, so she helps here too.
    const ease = clamp(Number(loadout.corridorScale) || 1, 0.6, 1.35);
    const green = [0.75 - 0.1 * ease, 0.75 + 0.1 * ease];
    const wobble = clamp(Number(loadout.jitter) || 0, 0, 0.6);
    const FULL_PULL = 66; // svg units of drag from resting to the end of the gauge
    const pulls = LIFT_TABS.map((t) => ({ ...t, tape: createLiftTape(t, loadout.gradeId || 'clinic_std'), hold: 0, done: false }));
    const partnerOf = (p) => pulls.find((q) => q.pair === p.pair && q !== p);
    const gauge = createLiftGauge(green);
    const total = pulls.length;

    let pointerId = null;
    let held = null;
    let grabbed = null;
    let drag = 0;
    let tension = 0;
    let creep = 0;
    let heldFor = 0;
    let lastNow = 0;
    let rung = false;
    let ending = false;
    let shownStatus = '';

    const say = (text) => {
      if (text === shownStatus) return;
      shownStatus = text;
      setStatus(text);
    };
    const doneCount = () => pulls.filter((p) => p.done).length;
    const showProgress = () => setProgress((doneCount() / total) * 100, `ยกแล้ว ${doneCount()}/${total} จุด`);
    // Within 0.08 the eye cannot tell the two sides apart
    const leanOf = (p) => clamp((Math.abs(p.hold - partnerOf(p).hold) - 0.08) / 0.3, 0, 1);

    const endWith = (overPulled, wait) => {
      if (ending) return;
      ending = true;
      pointerId = null;
      held = null;
      activePointers.clear();
      const share = (fn) => pulls.reduce((sum, p) => sum + fn(p), 0) / total;
      const uneven = overPulled ? 1 : share(leanOf);
      const result = scoreLiftPull({
        lifted: share((p) => (p.done ? 1 - clamp((p.hold - green[1]) / (1 - green[1]), 0, 1) * 0.9 : 0)),
        uneven,
        overPulled,
      }, { scoreBonus });
      if (overPulled) {
        svg.insertBefore(createLiftSnap(), gauge);
        if (onSound) onSound('browOff');
        say('ตึงเกิน! ยิ้มค้างไปแล้ว');
        setExpr('awkward');
      } else {
        say(uneven > 0.25 ? 'เสร็จแล้ว สองข้างยังไม่ค่อยเท่ากัน' : 'ยกเท่ากันสองข้าง กำลังเช็กผล...');
        setExpr('happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, wait);
    };

    svg.append(...pulls.map((p) => p.tape), gauge);
    setLiftTension(gauge, 0);
    setLiftPartner(gauge, null);
    say('จับเทปแล้วลากขึ้น ปล่อยตอนเกจเขียว');
    showProgress();

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - (lastNow || now)) / 1000));
      lastNow = now;
      if (ending || !held) return false;
      heldFor += dt;
      // Held tape keeps creeping, so waiting in the green is not free. The rate limit forgives a fast swipe.
      if (drag > 0.2) creep += (dt * (0.045 + wobble * 0.08)) / ease;
      const want = drag <= 0.02 ? 0 : drag + creep + wobble * 0.05 * Math.sin(heldFor * 9);
      const step = 1.3 * dt;
      tension = clamp(tension + clamp(want - tension, -step * 2, step), 0, 1);
      setLiftPull(held.tape, tension);
      setLiftTension(gauge, tension);
      if (tension >= 1) {
        endWith(true, 950);
        return false;
      }
      if (tension > green[1]) {
        say('ตึงไปแล้ว ผ่อนลงหน่อย!');
        setExpr('awkward');
        if (onSound) onSound('hot');
      } else if (tension >= green[0]) {
        say(partnerOf(held).done ? 'เขียวแล้ว! ปล่อยให้ตรงขีดอีกข้าง' : 'เขียวแล้ว! ปล่อยนิ้วเลย');
        setExpr('neutral');
        if (!rung && onSound) onSound('ready');
        rung = true;
      } else {
        say('ลากขึ้นอีก รอเกจเขียว');
        setExpr('neutral');
      }
      return true;
    };

    const onDown = (e) => {
      if (finished || destroyed || ending || pointerId !== null) return;
      const at = getSvgPoint(svg, e.clientX, e.clientY);
      const near = pulls
        .map((p) => ({ p, d: Math.hypot(at.x - p.x - p.dx * 9, at.y - p.y - p.dy * 9) }))
        .filter(({ d }) => d <= 19)
        .sort((a, b) => a.p.done - b.p.done || a.d - b.d)[0];
      if (!near) return;
      if (near.p.done) {
        say('จุดนี้ติดแล้ว เลือกเทปที่ยังไม่ได้ดึง');
        return;
      }
      activePointers.add(e.pointerId);
      pointerId = e.pointerId;
      held = near.p;
      grabbed = at;
      drag = 0;
      tension = 0;
      creep = 0;
      heldFor = 0;
      lastNow = 0;
      rung = false;
      const mate = partnerOf(held);
      setLiftPartner(gauge, mate.done ? mate.hold : null);
      setLiftTension(gauge, 0);
      if (!rafId) startRaf(loop);
    };

    const onMove = (e) => {
      if (!held || e.pointerId !== pointerId) return;
      const at = getSvgPoint(svg, e.clientX, e.clientY);
      drag = Math.max(0, ((at.x - grabbed.x) * held.dx + (at.y - grabbed.y) * held.dy) / FULL_PULL);
    };

    const slideBack = (p) => {
      setLiftPull(p.tape, 0);
      setLiftTension(gauge, 0);
    };

    const release = () => {
      const p = held;
      pointerId = null;
      held = null;
      if (!p || ending) return;
      if (tension < green[0]) {
        slideBack(p);
        say(tension < 0.12 ? 'จับเทปแล้วลากขึ้น ปล่อยตอนเกจเขียว' : 'ยังหย่อนอยู่ ลองดึงใหม่');
        setExpr('neutral');
        return;
      }
      p.hold = tension;
      p.done = true;
      setLiftStuck(p.tape, tension);
      const over = tension > green[1];
      const mate = partnerOf(p);
      const lean = mate.done && leanOf(p) > 0.25;
      if (onSound) onSound(over || lean ? 'oops' : 'perfect');
      setExpr(over ? 'awkward' : 'happy');
      showProgress();
      setLiftPartner(gauge, mate.done ? null : tension);
      if (doneCount() === total) endWith(false, 620);
      else if (!mate.done) say(over ? 'ตึงไปนิด ดึงอีกข้างให้ตรงขีดนะ' : 'ติดแล้ว ดึงอีกข้างให้ตรงขีด');
      else say(lean ? 'สองข้างต่างกันนิด ไปคู่ต่อไป' : 'เท่ากันพอดี ไปคู่ต่อไป');
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (pointerId === e.pointerId) release();
    };

    // Leaving the game lets go of the tape without sticking it; the ending timer stays alive so a finished case still pays out
    const onInterrupt = () => {
      activePointers.clear();
      if (held && !ending) {
        slideBack(held);
        say('จับเทปแล้วลากขึ้น ปล่อยตอนเกจเขียว');
      }
      pointerId = null;
      held = null;
      stopLoop();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointermove', onMove);
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  /* ---------------- MODE 8: HAIR (Tap each hairline spot twice for lush density; 3rd tap over-plants into broccoli puff) ---------------- */
  else if (mode === 'hair') {
    const wobble = clamp(Number(loadout.jitter) || 0, 0, 0.6);
    const gradeId = loadout.gradeId || 'clinic_std';
    const spots = HAIR_SPOTS.map((s) => ({
      ...s,
      node: createHairSpot(s, gradeId),
      level: 0,
      lastTapAt: 0,
    }));
    const total = spots.length;
    let ending = false;
    let shownStatus = '';

    const say = (text) => {
      if (text === shownStatus) return;
      shownStatus = text;
      setStatus(text);
    };
    const countDone = () => spots.filter((s) => s.level >= 2).length;
    const countOver = () => spots.filter((s) => s.level >= 3).length;
    const showProgress = () => setProgress((countDone() / total) * 100, `ปักไรผม ${countDone()}/${total} จุด`);

    const endWith = (wait) => {
      if (ending) return;
      ending = true;
      activePointers.clear();
      const levels = spots.map((s) => s.level);
      const result = scoreHairPlant({ levels }, { scoreBonus });
      if (result.overGrown) {
        if (onSound) onSound('browOff');
        say('ปักเกินจนหัวฟูเป็นพุ่มบรอกโคลีแล้ว!');
        setExpr('awkward');
      } else {
        say(countOver() > 0 ? 'เสร็จแล้ว แต่มีบางกอฟูนำเพื่อนไปนิด' : 'ไรผมดกเนียนครบทุกจุด กำลังเช็กผล...');
        setExpr(countOver() > 0 ? 'neutral' : 'happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, wait);
    };

    svg.append(...spots.map((s) => s.node));
    say('แตะปักจุดละ 2 ครั้งให้ดกพอดี อย่ากดครั้งที่ 3');
    showProgress();

    const onDown = (e) => {
      if (finished || destroyed || ending) return;
      activePointers.add(e.pointerId);
      const at = getSvgPoint(svg, e.clientX, e.clientY);
      const near = spots
        .map((s) => ({ s, d: Math.hypot(at.x - s.x, at.y - s.y) }))
        .filter(({ d }) => d <= 18)
        .sort((a, b) => a.d - b.d)[0];
      if (!near) return;
      const spot = near.s;
      const now = performance.now ? performance.now() : Date.now();
      const rushedLowGrade = wobble >= 0.25 && spot.level === 1 && (now - spot.lastTapAt) < 260;
      spot.lastTapAt = now;

      if (spot.level >= 3) {
        say('จุดนี้ฟูเป็นพุ่มไปแล้ว ไปปักจุดอื่นต่อ');
        return;
      }
      if (spot.level === 0) {
        spot.level = 1;
        setHairSpotLevel(spot.node, 1);
        if (onSound) onSound('ready');
        setExpr('neutral');
        say('ปักหน่อแรกแล้ว แตะซ้ำอีก 1 ครั้งให้ดกพอดี');
      } else if (spot.level === 1 && !rushedLowGrade) {
        spot.level = 2;
        setHairSpotLevel(spot.node, 2);
        if (onSound) onSound('perfect');
        setExpr('happy');
        say('ดกพอดีเป๊ะ! อย่าแตะจุดนี้ซ้ำนะ');
      } else {
        spot.level = 3;
        setHairSpotLevel(spot.node, 3);
        if (onSound) onSound('oops');
        setExpr('awkward');
        say(rushedLowGrade ? 'ของเกรดต่ำฟูพรวด! กดช้า ๆ หน่อย' : 'โอ๊ะ ปักเกิน! ฟูเป็นพุ่มบรอกโคลีไปแล้ว');
      }
      showProgress();

      if (countOver() >= 2) {
        endWith(850);
      } else if (countDone() === total) {
        endWith(650);
      }
    };

    const onUpOrCancel = (e) => {
      activePointers.delete(e.pointerId);
    };
    const onInterrupt = () => {
      activePointers.clear();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }

  /* ---------------- MODE 9: BROW (Hold to fill left brow, then right brow; >0.78 = leech brow) ---------------- */
  else if (mode === 'brow') {
    const wobble = clamp(Number(loadout.jitter) || 0, 0, 0.6);
    const gradeId = loadout.gradeId || 'clinic_std';
    const overlay = createBrowOverlay(gradeId);
    svg.appendChild(overlay);

    // Compact bottom fill gauge inside SVG (y=222..238, clear of face)
    const gx = 68;
    const gy = 224;
    const gw = 152;
    const gh = 14;
    const gaugeG = sEl('g', { class: 'brow-gauge' });
    gaugeG.append(
      sEl('rect', { x: gx - 2, y: gy - 2, width: gw + 4, height: gh + 4, rx: 9, fill: '#FFFDF8', stroke: '#D7C6B4', 'stroke-width': 1.5 }),
      sEl('rect', { x: gx, y: gy, width: gw, height: gh, rx: 7, fill: '#F1E6D8' }),
      sEl('rect', { x: gx + gw * 0.5, y: gy, width: gw * 0.25, height: gh, fill: '#B8E5C5' }),
      sEl('rect', { x: gx + gw * 0.78, y: gy, width: gw * 0.22, height: gh, rx: 5, fill: '#F5C1B5' }),
    );
    const fillBar = sEl('rect', { x: gx, y: gy + 2, width: 0, height: gh - 4, rx: 5, fill: '#4FA9C4' });
    const marker = sEl('rect', { x: gx - 2, y: gy - 3, width: 4, height: gh + 6, rx: 2, fill: '#2D2620' });
    gaugeG.append(fillBar, marker);
    svg.appendChild(gaugeG);

    let side = 'left'; // 'left' -> 'right' -> 'done'
    let leftVal = 0;
    let rightVal = 0;
    let holding = false;
    let holdPointerId = null;
    let rafId = null;
    let lastTs = 0;
    let ending = false;
    let shownStatus = '';

    const fillRate = 0.56 + wobble * 0.62; // units per second

    const say = (text) => {
      if (text === shownStatus) return;
      shownStatus = text;
      setStatus(text);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = 0;
    };

    const renderGauge = (val) => {
      const v = clamp(val, 0, 1);
      fillBar.setAttribute('width', String(Math.max(0, gw * v)));
      fillBar.setAttribute('fill', v > 0.78 ? '#DF745C' : v >= 0.5 ? '#4FB06D' : '#4FA9C4');
      marker.setAttribute('x', String(gx + gw * v - 2));
    };

    const showStepProgress = () => {
      if (side === 'left') setProgress(0, 'คิ้วซ้าย (1/2) · กดค้างเติมสี');
      else if (side === 'right') setProgress(50, 'คิ้วขวา (2/2) · กดค้างให้เท่ากัน');
      else setProgress(100, 'สักคิ้วครบ 2 ข้าง');
    };

    const finishBrow = () => {
      if (ending) return;
      ending = true;
      holding = false;
      holdPointerId = null;
      activePointers.clear();
      stopLoop();
      side = 'done';
      showStepProgress();
      const result = scoreBrowDraw({ left: leftVal, right: rightVal }, { scoreBonus });
      if (result.leech) {
        if (onSound) onSound('browOff');
        say('โอ๊ะ ค้างนานเกิน! ได้คิ้วปลิงหนาเตอะไปแล้ว');
        setExpr('awkward');
      } else if (result.skewed) {
        if (onSound) onSound('oops');
        say('คิ้วสองข้างหนาไม่เท่ากัน กำลังเช็กผล...');
        setExpr('awkward');
      } else {
        if (onSound) onSound('perfect');
        say('คิ้วคมเป๊ะครบสองข้าง กำลังเช็กผล...');
        setExpr('happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, result.leech ? 850 : 650);
    };

    const lockCurrentSide = () => {
      holding = false;
      holdPointerId = null;
      stopLoop();
      const v = side === 'left' ? leftVal : rightVal;
      if (v > 0.78) {
        if (onSound) onSound('oops');
        setExpr('awkward');
      } else if (v >= 0.5) {
        if (onSound) onSound('perfect');
        setExpr('happy');
      } else {
        if (onSound) onSound('ready');
        setExpr('neutral');
      }

      if (side === 'left') {
        side = 'right';
        renderGauge(0);
        showStepProgress();
        say(v > 0.78
          ? 'คิ้วซ้ายหนาเป็นปลิงแล้ว! ลองกดค้างคิ้วขวาต่อ'
          : v >= 0.5
            ? 'คิ้วซ้ายคมเป๊ะ! กดค้างเติมคิ้วขวาให้เท่ากัน'
            : 'คิ้วซ้ายยังบางนิดนึง กดค้างเติมคิ้วขวาต่อ');
      } else if (side === 'right') {
        finishBrow();
      }
    };

    const tick = (ts) => {
      if (!holding || finished || destroyed || ending) {
        stopLoop();
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (side === 'left') {
        leftVal = clamp(leftVal + fillRate * dt, 0, 1);
        setBrowLevel(overlay, 'left', leftVal);
        renderGauge(leftVal);
        if (leftVal >= 0.99) {
          lockCurrentSide();
          return;
        }
      } else if (side === 'right') {
        rightVal = clamp(rightVal + fillRate * dt, 0, 1);
        setBrowLevel(overlay, 'right', rightVal);
        renderGauge(rightVal);
        if (rightVal >= 0.99) {
          lockCurrentSide();
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    setBrowLevel(overlay, 'left', 0);
    setBrowLevel(overlay, 'right', 0);
    renderGauge(0);
    showStepProgress();
    say('กดค้างที่หน้าเพื่อเติมคิ้วซ้าย ปล่อยตอนเข้าโซนเขียว');

    const onDown = (e) => {
      if (finished || destroyed || ending || holding || side === 'done') return;
      activePointers.add(e.pointerId);
      holding = true;
      holdPointerId = e.pointerId;
      if (onSound) onSound('ready');
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    };

    const onUpOrCancel = (e) => {
      activePointers.delete(e.pointerId);
      if (holding && holdPointerId === e.pointerId && !finished && !destroyed && !ending) {
        lockCurrentSide();
      }
    };

    const onInterrupt = () => {
      activePointers.clear();
      if (holding && !finished && !destroyed && !ending) {
        lockCurrentSide();
      } else {
        stopLoop();
      }
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => {
      stopLoop();
      svg.removeEventListener('pointerdown', onDown);
    });
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }

  /* ---------------- MODE 10: LIP (Tap to pump filler into green zone 0.53..0.80; >0.80 = duck lips) ---------------- */
  else if (mode === 'lip') {
    const wobble = clamp(Number(loadout.jitter) || 0, 0, 0.6);
    const gradeId = loadout.gradeId || 'clinic_std';
    const overlay = createLipOverlay(gradeId);
    svg.appendChild(overlay);

    const gx = 68;
    const gy = 224;
    const gw = 152;
    const gh = 14;
    const gaugeG = sEl('g', { class: 'lip-gauge' });
    gaugeG.append(
      sEl('rect', { x: gx - 2, y: gy - 2, width: gw + 4, height: gh + 4, rx: 9, fill: '#FFFDF8', stroke: '#D7C6B4', 'stroke-width': 1.5 }),
      sEl('rect', { x: gx, y: gy, width: gw, height: gh, rx: 7, fill: '#F1E6D8' }),
      sEl('rect', { x: gx + gw * 0.53, y: gy, width: gw * 0.27, height: gh, fill: '#B8E5C5' }),
      sEl('rect', { x: gx + gw * 0.8, y: gy, width: gw * 0.2, height: gh, rx: 5, fill: '#F5C1B5' }),
    );
    const fillBar = sEl('rect', { x: gx, y: gy + 2, width: 0, height: gh - 4, rx: 5, fill: '#D86C88' });
    const marker = sEl('rect', { x: gx - 2, y: gy - 3, width: 4, height: gh + 6, rx: 2, fill: '#2D2620' });
    gaugeG.append(fillBar, marker);
    svg.appendChild(gaugeG);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-primary lip-finish-btn';
    doneBtn.textContent = 'หยุดปั๊ม · ส่งงานเลย';
    doneBtn.disabled = true;
    doneBtn.setAttribute('data-lip-finish', 'true');
    const footerEl = container.closest?.('[data-treatment-shell]')?.querySelector?.('[data-treatment-footer]');
    if (footerEl) {
      footerEl.insertBefore(doneBtn, footerEl.firstChild);
    } else {
      container.appendChild(doneBtn);
    }

    let level = 0;
    let taps = 0;
    let ending = false;

    const renderGauge = (val) => {
      const v = clamp(val, 0, 1);
      fillBar.setAttribute('width', String(Math.max(0, gw * v)));
      fillBar.setAttribute('fill', v > 0.8 ? '#DF745C' : v >= 0.53 ? '#4FB06D' : '#D86C88');
      marker.setAttribute('x', String(gx + gw * v - 2));
    };

    const finishLip = () => {
      if (ending || finished || destroyed) return;
      ending = true;
      doneBtn.disabled = true;
      activePointers.clear();
      const result = scoreLipPump({ level, taps }, { scoreBonus });
      setProgress(100, result.duck ? 'ปากเป็ดเจ่อ!' : 'ปั้นปากเสร็จแล้ว');
      if (result.duck) {
        if (onSound) onSound('browOff');
        setStatus('โอ๊ะ มือลั่นปั๊มเกิน! ได้ปากเป็ดไส้กรอกไปแล้ว');
        setExpr('awkward');
      } else if (result.underfilled) {
        if (onSound) onSound('oops');
        setStatus('ปากยังอิ่มไม่ถึงโซนเขียว กำลังเช็กผล...');
        setExpr('neutral');
      } else {
        if (onSound) onSound('perfect');
        setStatus('ทรงปากกระจับฉ่ำเป๊ะ กำลังเช็กผล...');
        setExpr('happy');
      }
      transitionTimer = setTimeout(() => {
        transitionTimer = null;
        complete(result);
      }, result.duck ? 850 : 600);
    };

    setLipLevel(overlay, 0);
    renderGauge(0);
    setProgress(0, 'แตะที่ปากเพื่อปั๊มทีละจึ้ก');
    setStatus('แตะที่หน้าเพื่อปั๊มฟิลเลอร์ปากเข้าโซนเขียว แล้วกดส่งงาน');

    const onDown = (e) => {
      if (finished || destroyed || ending) return;
      activePointers.add(e.pointerId);
      taps += 1;
      const baseStep = 0.13 + wobble * 0.08;
      const jitterShift = wobble > 0 ? ((taps % 2 === 0 ? 1 : -0.45) * wobble * 0.05) : 0;
      level = clamp(level + baseStep + jitterShift, 0, 1);
      setLipLevel(overlay, level);
      renderGauge(level);
      doneBtn.disabled = false;

      if (level > 0.8) {
        finishLip();
        return;
      }
      if (level >= 0.53) {
        if (onSound) onSound('perfect');
        setExpr('happy');
        setProgress(Math.round(level * 100), 'เข้าโซนเขียวแล้ว! กดส่งงานได้เลย');
        setStatus('ทรงกระจับเข้าโซนเขียวแล้ว! กดปุ่มหยุดปั๊มด้านล่างได้เลย');
      } else {
        if (onSound) onSound('tap');
        setProgress(Math.round(level * 100), `ปั๊มไปแล้ว ${taps} จึ้ก`);
        setStatus('แตะปั๊มต่ออีกนิดให้เข้าโซนเขียว');
      }
    };

    const onUpOrCancel = (e) => {
      activePointers.delete(e.pointerId);
    };
    const onInterrupt = () => {
      activePointers.clear();
    };
    const onFinishClick = () => {
      if (taps > 0) finishLip();
    };

    svg.addEventListener('pointerdown', onDown);
    doneBtn.addEventListener('click', onFinishClick);
    cleanups.push(() => {
      svg.removeEventListener('pointerdown', onDown);
      doneBtn.removeEventListener('click', onFinishClick);
      if (doneBtn.parentNode) doneBtn.parentNode.removeChild(doneBtn);
    });
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
  }

  /* ---------------- MODE 3: SURGERY (Nose Bridge Splint + Bottom Rhythm Gauge, 0 Eye Obstruction) ---------------- */
  else {
    let step = 1; // 1: align kraft nose guide, 2: rhythm tension gauge, 3: 3 star plasters
    let alignError = 20;
    let tensionDelta = 0.22;
    let stitchesHit = 0;
    const stitchesTotal = 3;

    // Nose bridge guide (centered x=144, y=114..142 — strictly between eyes, never covering them)
    const guideLine = sEl('line', {
      x1: 144,
      y1: 108,
      x2: 144,
      y2: 144,
      stroke: '#4A7C6F',
      'stroke-width': 1.8,
      'stroke-dasharray': '3.5 3',
    });

    // Translucent kraft nose bridge template piece (borderless papercut)
    const piece = sEl('g', { transform: 'translate(124 128)', 'data-surgery-piece': 'true' }, [
      sEl('polygon', { points: '0,-13 8,11 -8,11', fill: 'rgba(20,32,48,0.14)', transform: 'translate(1.2 1.4)', stroke: 'none' }),
      sEl('polygon', { points: '0,-13 8,11 -8,11', fill: '#E8C59B', stroke: 'none' }),
      sEl('polygon', { points: '0,-10 4.5,8 -4.5,8', fill: '#F5DFC0', opacity: '0.75', stroke: 'none' }),
    ]);

    // Step 2: Rhythm gauge at BOTTOM of SVG (y=226..244, strictly over bib/chest, never blocking eyes/nose!)
    const gaugeGroup = sEl('g', { 'data-surgery-gauge': 'true' }, [
      sEl('rect', { x: 60, y: 226, width: 168, height: 18, rx: 9, fill: 'rgba(20,32,48,0.14)', transform: 'translate(0 1.5)', stroke: 'none' }),
      sEl('rect', { x: 60, y: 226, width: 168, height: 18, rx: 9, fill: '#F3EAD8', stroke: 'none' }),
      sEl('rect', { x: 122, y: 228, width: 44, height: 14, rx: 7, fill: '#69A896', 'data-perfect-zone': 'true', stroke: 'none' }),
      (() => {
        const lbl = sEl('text', {
          x: 144,
          y: 237.5,
          'text-anchor': 'middle',
          fill: '#FFFDF8',
          'font-size': '7.2',
          'font-weight': '800',
          stroke: 'none',
        });
        lbl.textContent = 'PERFECT';
        return lbl;
      })(),
    ]);
    const gaugeNeedle = sEl('rect', { x: 70, y: 223, width: 7, height: 24, rx: 3.5, fill: '#E07A5F', stroke: 'none' });
    gaugeGroup.appendChild(gaugeNeedle);

    // Step 3: 3 star plaster spots below eyes along nose bridge/sides
    const tapeGroup = sEl('g', { visibility: 'hidden', 'data-surgery-tapes': 'true' });
    const tapeSpots = [
      { x: 130, y: 130, done: false },
      { x: 144, y: 136, done: false },
      { x: 158, y: 130, done: false },
    ];
    const spotNodes = tapeSpots.map((sp, i) => {
      const c = sEl('circle', {
        cx: sp.x,
        cy: sp.y,
        r: 9,
        fill: 'rgba(242,193,78,0.28)',
        stroke: '#B07B20',
        'stroke-width': 1.6,
        'stroke-dasharray': '3 2',
        'data-tape-idx': i,
      });
      tapeGroup.appendChild(c);
      return c;
    });

    const fxSpark = sEl('g');
    svg.append(guideLine, piece, tapeGroup, fxSpark, gaugeGroup);

    setStatus('ขั้น 1/3: แตะล็อกแนวเฝือกสันจมูกให้ตรงเส้นประ');
    setProgress(10, 'ขั้น 1/3');

    let animT = 0;
    let lastTs = performance.now();
    const oscSpeed = 2.05 + jitter * 1.3;

    startRaf((now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      animT += dt * oscSpeed;
      if (step === 1) {
        const px = 144 + Math.sin(animT) * 28;
        piece.setAttribute('transform', `translate(${px.toFixed(1)} 128)`);
        piece.dataset.curX = px.toFixed(1);
        const norm = (Math.sin(animT) + 1) / 2;
        gaugeNeedle.setAttribute('x', (64 + norm * 153).toFixed(1));
      } else if (step === 2) {
        const norm = (Math.sin(animT * 1.25) + 1) / 2;
        gaugeNeedle.setAttribute('x', (64 + norm * 153).toFixed(1));
        gaugeNeedle.dataset.curNorm = norm.toFixed(3);
      }
      return step < 3;
    });

    const onDown = (e) => {
      if (finished || destroyed) return;
      activePointers.add(e.pointerId);

      if (step === 1) {
        const px = Number(piece.dataset.curX || 144);
        alignError = Math.abs(px - 144) * 1.4;
        if (onSound) onSound('tap');
        fxSpark.appendChild(createStarPolygon(144, 114, 5.2, 2.2, '#F5C451'));
        step = 2;
        setStatus('ขั้น 2/3: แตะหยุดตัวชี้เกจให้อยู่ในโซนเขียว PERFECT');
        setProgress(45, 'ขั้น 2/3');
      } else if (step === 2) {
        const norm = Number(gaugeNeedle.dataset.curNorm || 0.5);
        tensionDelta = Math.abs(norm - 0.5);
        if (onSound) onSound('paperCut');
        fxSpark.appendChild(createStarPolygon(158, 120, 4.5, 2.0, '#F5C451'));
        step = 3;
        stopLoop();
        tapeGroup.setAttribute('visibility', 'visible');
        setStatus('ขั้น 3/3: แตะแปะพลาสเตอร์รูปดาวล็อกเฝือก 3 จุด');
        setProgress(70, 'ขั้น 3/3');
      } else if (step === 3) {
        const pt = getSvgPoint(svg, e.clientX, e.clientY);
        let hitAny = false;
        tapeSpots.forEach((sp, i) => {
          if (!sp.done && Math.hypot(pt.x - sp.x, pt.y - sp.y) <= 18) {
            sp.done = true;
            stitchesHit += 1;
            hitAny = true;
            spotNodes[i].setAttribute('fill', '#F2C14E');
            spotNodes[i].setAttribute('stroke-dasharray', 'none');
            fxSpark.appendChild(createStarPolygon(sp.x, sp.y, 4.2, 1.8, '#FFFDF8'));
            if (onSound) onSound('tape');
          }
        });
        if (!hitAny) {
          const nextIdx = tapeSpots.findIndex((s) => !s.done);
          if (nextIdx >= 0) {
            tapeSpots[nextIdx].done = true;
            spotNodes[nextIdx].setAttribute('fill', '#DFC39D');
            spotNodes[nextIdx].setAttribute('stroke-dasharray', 'none');
            if (onSound) onSound('tape');
          }
        }
        const doneCount = tapeSpots.filter((s) => s.done).length;
        setProgress(70 + (doneCount / stitchesTotal) * 30, `แปะเทป ${doneCount}/${stitchesTotal}`);
        if (doneCount >= stitchesTotal) {
          transitionTimer = setTimeout(() => {
            transitionTimer = null;
            complete(scoreSurgerySteps({ alignError, tensionDelta, stitchesHit, stitchesTotal }, { scoreBonus }));
          }, 260);
        }
      }
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
    };

    const onInterrupt = () => {
      activePointers.clear();
      stopLoop();
      clearTimers();
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', onInterrupt);
    addWindowListener('pagehide', onInterrupt);
    const onVis = () => { if (document.hidden) onInterrupt(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }


  return { destroy, finishAuto };
}
