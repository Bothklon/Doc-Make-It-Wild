/**
 * 3 Single-Handed Papercut SVG Minigames (inject / incision / surgery)
 * - Runs ~5-8s per round; rAF stops immediately on finish or destroy
 * - touch-action: none ONLY on the minigame <svg>
 * - Binds pointerup / pointercancel on window with activePointers guard + blur/visibilitychange/pagehide cleanup
 * - Pure scoring delegated to src/engine.js
 */

import {
  scoreInjectionTaps,
  scoreIncisionPath,
  scoreSurgerySteps,
  clamp,
} from './engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function sEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  return n;
}

function getSvgPoint(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = ((clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
  const y = ((clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
  return { x, y };
}

function drawBasePaperFace(svg) {
  svg.append(
    sEl('rect', { x: 0, y: 0, width: 320, height: 270, rx: 14, fill: '#F7EFE0' }),
    sEl('path', {
      d: 'M86,62 L92,168 L128,218 L160,228 L192,218 L228,168 L234,62 C234,34 202,22 160,22 C118,22 86,34 86,62 Z',
      fill: '#F5D6BE',
      stroke: '#2C2520',
      'stroke-width': 2.4,
    }),
    sEl('ellipse', { cx: 126, cy: 108, rx: 12, ry: 7, fill: '#FFFDF9', stroke: '#2C2520', 'stroke-width': 1.8 }),
    sEl('circle', { cx: 126, cy: 108, r: 4, fill: '#2C2520' }),
    sEl('ellipse', { cx: 194, cy: 108, rx: 12, ry: 7, fill: '#FFFDF9', stroke: '#2C2520', 'stroke-width': 1.8 }),
    sEl('circle', { cx: 194, cy: 108, r: 4, fill: '#2C2520' }),
    sEl('path', { d: 'M160,112 L154,142 L166,144', fill: 'none', stroke: '#8C624A', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    sEl('path', { d: 'M138,176 Q160,188 182,176', fill: 'none', stroke: '#2C2520', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
  );
}

/**
 * Mounts one of the 3 SVG minigames into `container`.
 * Returns { destroy(), finishAuto() }.
 */
export function mountMinigame(container, { mode = 'inject', loadout = {}, onComplete, onSound } = {}) {
  while (container.firstChild) container.removeChild(container.firstChild);

  const svg = sEl('svg', {
    viewBox: '0 0 320 270',
    class: `minigame-svg minigame-${mode}`,
    role: 'application',
    'aria-label': `มินิเกม ${mode}`,
  });
  // Strict guardrail: touch-action: none ONLY on minigame SVG
  svg.style.touchAction = 'none';
  drawBasePaperFace(svg);

  const statusLine = document.createElement('div');
  statusLine.className = 'minigame-status';

  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'btn btn-secondary minigame-auto-btn';
  autoBtn.textContent = 'ให้คลินิกจัดการออโต้';

  container.append(statusLine, svg, autoBtn);

  let destroyed = false;
  let finished = false;
  let rafId = 0;
  const activePointers = new Set();
  const cleanups = [];

  function addWindowListener(type, fn, opts) {
    window.addEventListener(type, fn, opts);
    cleanups.push(() => window.removeEventListener(type, fn, opts));
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stopLoop();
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
    const baseAuto = clamp(Math.round(74 + (Number(loadout.scoreBonus) || 0) * 0.5), 25, 92);
    const stars = baseAuto >= 88 ? 5 : baseAuto >= 72 ? 4 : baseAuto >= 54 ? 3 : 2;
    if (onSound) onSound('tap');
    complete({ score: baseAuto, stars, autoResolved: true });
  }

  autoBtn.addEventListener('click', finishAuto);

  // Expose active pointer state for QA verification
  svg.__getActivePointerCount = () => activePointers.size;

  const jitter = Math.max(0, Number(loadout.jitter) || 0);
  const scoreBonus = Number(loadout.scoreBonus) || 0;

  /* ---------------- MODE 1: INJECT ---------------- */
  if (mode === 'inject') {
    const baseTargets = [
      { x: 118, y: 146 },
      { x: 202, y: 146 },
      { x: 160, y: 74 },
      { x: 160, y: 196 },
    ];
    const targetCount = clamp(3 + (Number(loadout.extraTargets) || 0), 2, 4);
    const targets = baseTargets.slice(0, targetCount);
    let idx = 0;
    const taps = [];
    let phase = 0;

    const ringGroup = sEl('g');
    const goalCircle = sEl('circle', { cx: targets[0].x, cy: targets[0].y, r: 18, fill: 'rgba(74,124,111,0.18)', stroke: '#3E7A69', 'stroke-width': 2.6, 'stroke-dasharray': '4 3' });
    const shrinkRing = sEl('circle', { cx: targets[0].x, cy: targets[0].y, r: 44, fill: 'none', stroke: '#E07A5F', 'stroke-width': 3.5 });
    const centerDot = sEl('circle', { cx: targets[0].x, cy: targets[0].y, r: 5, fill: '#3E7A69' });
    ringGroup.append(goalCircle, shrinkRing, centerDot);
    svg.appendChild(ringGroup);

    statusLine.textContent = `แตะตอนวงสีส้มหดพอดีเส้นประ (จุด 1/${targetCount})`;

    let lastTs = performance.now();
    const speed = 1.25 + jitter * 0.9;

    function tick(now) {
      if (destroyed || finished) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      phase = (phase + dt * speed) % 1;
      const jOffset = jitter > 0 ? Math.sin(now * 0.025) * jitter * 6 : 0;
      const r = clamp(48 - phase * 38 + jOffset, 8, 52);
      shrinkRing.setAttribute('r', r.toFixed(1));
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    const onDown = (e) => {
      if (finished || destroyed) return;
      activePointers.add(e.pointerId);
      const curR = Number(shrinkRing.getAttribute('r')) || 30;
      const errorRatio = Math.abs(curR - 18) / 26;
      taps.push({ errorRatio });
      if (onSound) onSound('tap');

      // Stamp cute star sticker at tapped spot
      svg.appendChild(sEl('circle', { cx: targets[idx].x, cy: targets[idx].y, r: 7, fill: '#F2C14E', stroke: '#8A5B14', 'stroke-width': 1.4 }));

      idx += 1;
      if (idx >= targetCount) {
        complete(scoreInjectionTaps(taps, { expectedTargets: targetCount, scoreBonus }));
        return;
      }
      goalCircle.setAttribute('cx', targets[idx].x);
      goalCircle.setAttribute('cy', targets[idx].y);
      shrinkRing.setAttribute('cx', targets[idx].x);
      shrinkRing.setAttribute('cy', targets[idx].y);
      centerDot.setAttribute('cx', targets[idx].x);
      centerDot.setAttribute('cy', targets[idx].y);
      phase = 0;
      statusLine.textContent = `แตะตอนวงสีส้มหดพอดีเส้นประ (จุด ${idx + 1}/${targetCount})`;
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', () => activePointers.clear());
    addWindowListener('pagehide', () => activePointers.clear());
    const onVis = () => { if (document.hidden) activePointers.clear(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }

  /* ---------------- MODE 2: INCISION ---------------- */
  else if (mode === 'incision') {
    const waypoints = [
      { x: 96, y: 126 },
      { x: 120, y: 112 },
      { x: 148, y: 108 },
      { x: 176, y: 114 },
      { x: 204, y: 126 },
      { x: 224, y: 138 },
    ];
    const corridorWidth = Math.round(28 * (Number(loadout.corridorScale) || 1));
    const pathD = waypoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

    svg.append(
      sEl('path', { d: pathD, fill: 'none', stroke: 'rgba(186,143,93,0.34)', 'stroke-width': corridorWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('path', { d: pathD, fill: 'none', stroke: '#8F6438', 'stroke-width': 3, 'stroke-dasharray': '7 6', 'stroke-linecap': 'round' }),
      sEl('circle', { cx: waypoints[0].x, cy: waypoints[0].y, r: 9, fill: '#4A7C6F', stroke: '#FFF9EF', 'stroke-width': 2 }),
      sEl('circle', { cx: waypoints[waypoints.length - 1].x, cy: waypoints[waypoints.length - 1].y, r: 9, fill: '#E07A5F', stroke: '#FFF9EF', 'stroke-width': 2 })
    );

    const tracePath = sEl('path', { d: '', fill: 'none', stroke: '#2F6F5E', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.appendChild(tracePath);

    statusLine.textContent = 'ลากนิ้วเดียวจากจุดเขียวไปจุดส้มตามเส้นรอยปะกระดาษคราฟต์';
    const samples = [];
    let drawingPointerId = null;

    const finishTrace = () => {
      if (drawingPointerId === null) return;
      drawingPointerId = null;
      activePointers.clear();
      if (samples.length >= 2) {
        complete(scoreIncisionPath(samples, waypoints, corridorWidth, {
          scoreBonus,
          snagPenalty: Number(loadout.snagPenalty) || 0,
          corridorScale: Number(loadout.corridorScale) || 1,
        }));
      }
    };

    const onDown = (e) => {
      if (finished || destroyed) return;
      activePointers.add(e.pointerId);
      drawingPointerId = e.pointerId;
      samples.length = 0;
      const pt = getSvgPoint(svg, e.clientX, e.clientY);
      samples.push(pt);
      tracePath.setAttribute('d', `M${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      if (onSound) onSound('paperCut');
    };

    const onMove = (e) => {
      if (drawingPointerId !== e.pointerId || finished || destroyed) return;
      const pt = getSvgPoint(svg, e.clientX, e.clientY);
      samples.push(pt);
      const prev = tracePath.getAttribute('d') || '';
      tracePath.setAttribute('d', `${prev} L${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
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

  /* ---------------- MODE 3: SURGERY (3 STEPS) ---------------- */
  else {
    let step = 1; // 1: align piece, 2: tension gauge, 3: place 3 star tapes
    let alignError = 24;
    let tensionDelta = 0.25;
    let stitchesHit = 0;
    const stitchesTotal = 3;

    // Step 1 visuals: center line + sliding nose/cheek paper piece
    const guideLine = sEl('line', { x1: 160, y1: 56, x2: 160, y2: 202, stroke: '#4A7C6F', 'stroke-width': 2.2, 'stroke-dasharray': '5 4' });
    const piece = sEl('polygon', { points: '0,-20 12,18 -12,18', fill: '#E8B892', stroke: '#2C2520', 'stroke-width': 2, transform: 'translate(120 132)' });
    svg.append(guideLine, piece);

    // Step 2 visuals: tension gauge bar (hidden until step 2)
    const gaugeGroup = sEl('g', { visibility: 'hidden' });
    gaugeGroup.append(
      sEl('rect', { x: 46, y: 222, width: 228, height: 24, rx: 12, fill: '#E8DEC9', stroke: '#2C2520', 'stroke-width': 2 }),
      sEl('rect', { x: 132, y: 224, width: 56, height: 20, rx: 8, fill: '#7BA594' })
    );
    const gaugeNeedle = sEl('rect', { x: 60, y: 218, width: 10, height: 32, rx: 4, fill: '#E07A5F', stroke: '#2C2520', 'stroke-width': 1.6 });
    gaugeGroup.appendChild(gaugeNeedle);
    svg.appendChild(gaugeGroup);

    // Step 3 visuals: 3 star plaster targets
    const tapeGroup = sEl('g', { visibility: 'hidden' });
    const tapeSpots = [
      { x: 132, y: 126, done: false },
      { x: 160, y: 146, done: false },
      { x: 188, y: 126, done: false },
    ];
    const spotNodes = tapeSpots.map((sp, i) => {
      const c = sEl('circle', { cx: sp.x, cy: sp.y, r: 16, fill: 'rgba(242,193,78,0.28)', stroke: '#B07B20', 'stroke-width': 2.4, 'stroke-dasharray': '4 3', 'data-tape-idx': i });
      tapeGroup.appendChild(c);
      return c;
    });
    svg.appendChild(tapeGroup);

    statusLine.textContent = 'ขั้น 1/3: แตะหยุดชิ้นส่วนกระดาษให้ตรงเส้นกลาง';

    let animT = 0;
    let lastTs = performance.now();
    const oscSpeed = 2.1 + jitter * 1.4;

    function tick(now) {
      if (destroyed || finished) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      animT += dt * oscSpeed;
      if (step === 1) {
        const px = 160 + Math.sin(animT) * 52;
        piece.setAttribute('transform', `translate(${px.toFixed(1)} 132)`);
        piece.dataset.curX = px.toFixed(1);
      } else if (step === 2) {
        const norm = (Math.sin(animT * 1.25) + 1) / 2; // 0..1
        const nx = 52 + norm * 206;
        gaugeNeedle.setAttribute('x', nx.toFixed(1));
        gaugeNeedle.dataset.curNorm = norm.toFixed(3);
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    const onDown = (e) => {
      if (finished || destroyed) return;
      activePointers.add(e.pointerId);

      if (step === 1) {
        const px = Number(piece.dataset.curX || 160);
        alignError = Math.abs(px - 160);
        if (onSound) onSound('tap');
        step = 2;
        gaugeGroup.setAttribute('visibility', 'visible');
        statusLine.textContent = 'ขั้น 2/3: แตะหยุดเข็มความตึงให้อยู่ในแถบสีเขียว';
      } else if (step === 2) {
        const norm = Number(gaugeNeedle.dataset.curNorm || 0.5);
        tensionDelta = Math.abs(norm - 0.5);
        if (onSound) onSound('paperCut');
        step = 3;
        stopLoop();
        tapeGroup.setAttribute('visibility', 'visible');
        statusLine.textContent = 'ขั้น 3/3: แตะแปะเทปใส/พลาสเตอร์รูปดาวครบ 3 จุด';
      } else if (step === 3) {
        const pt = getSvgPoint(svg, e.clientX, e.clientY);
        let hitAny = false;
        tapeSpots.forEach((sp, i) => {
          if (!sp.done && Math.hypot(pt.x - sp.x, pt.y - sp.y) <= 28) {
            sp.done = true;
            stitchesHit += 1;
            hitAny = true;
            spotNodes[i].setAttribute('fill', '#F2C14E');
            spotNodes[i].setAttribute('stroke-dasharray', 'none');
            if (onSound) onSound('tape');
          }
        });
        if (!hitAny) {
          // Even if tapped slightly off, advance next pending tape spot so single-hand mobile never sticks
          const nextIdx = tapeSpots.findIndex((s) => !s.done);
          if (nextIdx >= 0) {
            tapeSpots[nextIdx].done = true;
            spotNodes[nextIdx].setAttribute('fill', '#DFC39D');
            spotNodes[nextIdx].setAttribute('stroke-dasharray', 'none');
            if (onSound) onSound('tape');
          }
        }
        if (tapeSpots.every((s) => s.done)) {
          complete(scoreSurgerySteps({ alignError, tensionDelta, stitchesHit, stitchesTotal }, { scoreBonus }));
        }
      }
    };

    const onUpOrCancel = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
    };

    svg.addEventListener('pointerdown', onDown);
    cleanups.push(() => svg.removeEventListener('pointerdown', onDown));
    addWindowListener('pointerup', onUpOrCancel);
    addWindowListener('pointercancel', onUpOrCancel);
    addWindowListener('blur', () => activePointers.clear());
    addWindowListener('pagehide', () => activePointers.clear());
    const onVis = () => { if (document.hidden) activePointers.clear(); };
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  }

  return { destroy, finishAuto };
}
