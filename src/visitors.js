/**
 * Clients walking through the clinic: street, counter, warp to a staff doctor's room, and home again.
 * Decoration only. The rooms are already drawn in their final state, so stopping at any moment is safe:
 * the layer is removed and the real scene shows. Finite transform/opacity animations, no frame loop.
 */
import { createPerson, svgEl } from './person-svg.js';

export const MAX_WALKERS = 4;
const SCALE = 0.345; // same height as the client drawn at the counter
const STREET = 190; // px per second
const INDOOR = 120;

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * visits: [{ kind: 'arrive' | 'leave' | 'wait', look, slotId, label, color }]
 * 'arrive' walks to the counter and warps to slotId, 'wait' stays at the counter, 'leave' warps out to the street.
 * A slot on another floor simply has no tile here: the client warps away and is seen again on that floor.
 * Returns stop(), or null when there is nothing to play.
 */
export function mountVisitors(shell, visits, { onDone = null } = {}) {
  const list = (visits || []).filter((v) => v?.look).slice(0, MAX_WALKERS);
  if (!shell || !list.length || prefersReducedMotion() || document.hidden || typeof shell.animate !== 'function') return null;
  const box = shell.getBoundingClientRect();
  if (!box.width || !box.height) return null;

  const layer = svgEl('svg', { class: 'visitor-layer', viewBox: `0 0 ${box.width} ${box.height}`, 'aria-hidden': 'true' });
  const jobs = [];
  const running = [];
  const job = (node, frames) => { if (node) jobs.push([node, frames]); };

  // Room art is 180x108, bottom-aligned and scaled to cover the tile; feet stand on y=96
  const tileOf = (selector) => {
    const node = shell.querySelector(selector);
    if (!node) return null;
    const r = node.getBoundingClientRect();
    const u = Math.max(r.width / 180, r.height / 108);
    const mid = r.left - box.left + r.width / 2;
    return { node, floor: r.bottom - box.top - 12 * u, u, px: (x) => mid + (x - 90) * u };
  };
  const counter = tileOf('[data-room-type="counter"]');
  const streetBox = shell.querySelector('.clinic-street-wrap')?.getBoundingClientRect();
  const streetY = streetBox ? streetBox.top - box.top + 22 : box.height - 10;
  const outside = box.width + 26;

  const hideUntil = (nodes, t) => nodes.forEach((n) => job(n, [{ t: 0, opacity: 0 }, { t, opacity: 0 }, { t: t + 0.14, opacity: 1 }]));

  const warpFx = (x, y, t, color) => {
    const star = 'M0 -30L3 -24L9 -21L3 -18L0 -12L-3 -18L-9 -21L-3 -24Z';
    const ring = svgEl('g', { opacity: 0 }, [0, 60, 120, 180, 240, 300].map((a, i) => svgEl('path', { d: star, fill: i % 2 ? color : '#FFE084', transform: `rotate(${a})` })));
    const disc = svgEl('ellipse', { cx: 0, cy: 26, rx: 20, ry: 5, fill: color, opacity: 0 });
    layer.appendChild(svgEl('g', { transform: `translate(${x} ${y - 26})` }, disc, ring));
    job(ring, [{ t, opacity: 0, transform: 'scale(.2) rotate(0deg)' }, { t: t + 0.16, opacity: 1, transform: 'scale(.75) rotate(25deg)' }, { t: t + 0.55, opacity: 0, transform: 'scale(1.3) rotate(70deg)' }]);
    job(disc, [{ t, opacity: 0, transform: 'scale(.1)' }, { t: t + 0.15, opacity: 0.7, transform: 'scale(1)' }, { t: t + 0.55, opacity: 0, transform: 'scale(1.3)' }]);
  };
  const tag = (x, y, text, color, from, to) => {
    const w = 14 + text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length * 6.4;
    const label = svgEl('text', { x: 2.5, y: 12, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#22333F' });
    label.textContent = text;
    const g = svgEl('g', { opacity: 0 },
      svgEl('rect', { x: -w / 2 + 1.2, y: 1.8, width: w, height: 17, rx: 4, fill: '#0E1A2B', opacity: 0.22 }),
      svgEl('rect', { x: -w / 2, y: 0, width: w, height: 17, rx: 4, fill: '#FFFDF7' }),
      svgEl('rect', { x: -w / 2, y: 0, width: 4.5, height: 17, rx: 2, fill: color }), label);
    layer.appendChild(svgEl('g', { transform: `translate(${x} ${y})` }, g));
    job(g, [{ t: from, opacity: 0 }, { t: from + 0.12, opacity: 1 }, { t: to, opacity: 1 }, { t: to + 0.12, opacity: 0 }]);
  };

  const walker = (v, start) => {
    const person = createPerson(v.look, { mood: v.kind === 'arrive' ? 'nervous' : 'calm' });
    const flip = svgEl('g', {}, svgEl('g', { transform: `scale(${SCALE})` }, person));
    const fold = svgEl('g', {}, flip);
    const move = svgEl('g', { opacity: 0 }, fold);
    layer.appendChild(move);
    let t = start;
    let dir = 0;
    const pos = [], seen = [], flips = [], folds = [], steps = [];
    const at = (x, y) => pos.push({ t, transform: `translate(${x}px,${y}px)` });
    const face = (d) => {
      if (dir && dir !== d) flips.push({ t, transform: `scaleX(${dir})` }, { t: t + 0.12, transform: `scaleX(${d})` });
      else if (!dir) flips.push({ t, transform: `scaleX(${d})` });
      dir = d;
    };
    return {
      now: () => t,
      wait: (s) => { t += s; },
      at,
      face,
      show: () => seen.push({ t, opacity: 0 }, { t: t + 0.08, opacity: 1 }),
      hide: () => seen.push({ t, opacity: 1 }, { t: t + 0.08, opacity: 0 }),
      walk: (x0, y0, x1, y1, speed) => {
        const d = Math.max(0.2, Math.hypot(x1 - x0, y1 - y0) / speed);
        at(x0, y0);
        face(x1 < x0 ? -1 : 1);
        steps.push([t, t + d]);
        t += d;
        at(x1, y1);
      },
      foldOut: () => { folds.push({ t, transform: 'scale(1,1)' }, { t: t + 0.1, transform: 'scale(1.12,.92)' }, { t: t + 0.3, transform: 'scale(.03,1.15)' }); t += 0.3; },
      foldIn: () => { folds.push({ t, transform: 'scale(.03,1.15)' }, { t: t + 0.2, transform: 'scale(1.12,.92)' }, { t: t + 0.32, transform: 'scale(1,1)' }); t += 0.32; },
      end: () => {
        const swing = (node, pose) => {
          const k = [];
          for (const [a, b] of steps) {
            const n = Math.max(2, Math.round((b - a) / 0.13));
            k.push({ t: a, transform: pose(0) });
            for (let i = 1; i < n; i += 1) k.push({ t: a + ((b - a) * i) / n, transform: pose([0, 1, 0, -1][i % 4], i % 2 === 0) });
            k.push({ t: b, transform: pose(0) });
          }
          if (k.length) job(node, k);
        };
        job(move, pos);
        job(move, seen);
        job(flip, flips);
        if (folds.length) job(fold, folds);
        swing(person.querySelector('.leg-a'), (s) => `rotate(${s * 24}deg)`);
        swing(person.querySelector('.leg-b'), (s) => `rotate(${-s * 24}deg)`);
        swing(person.querySelector('.upper'), (s, up) => `translateY(${up ? -4 : 0}px)`);
      },
    };
  };

  list.forEach((v, i) => {
    const w = walker(v, i * 0.9);
    const color = v.color || '#F0BC4A';
    const room = v.slotId ? tileOf(`[data-slot-id="${CSS.escape(v.slotId)}"]`) : null;
    if (v.kind === 'leave') {
      if (room) {
        const x = room.px(112);
        w.at(x, room.floor); w.face(1); w.show(); w.wait(0.45);
        warpFx(x, room.floor, w.now(), color);
        w.foldOut(); w.at(x, room.floor);
        if (counter) w.wait(0.15);
      }
      if (counter) {
        const door = counter.px(23);
        w.at(door, streetY);
        warpFx(door, streetY, w.now(), color);
        if (!room) { w.show(); }
        w.face(1); w.foldIn(); w.wait(0.12);
        w.walk(door, streetY, outside, streetY, STREET);
      } else if (!room) return;
      w.hide();
    } else {
      const queueX = counter?.px(154);
      if (counter) {
        const door = counter.px(23);
        w.show();
        w.walk(outside, streetY, door, streetY, STREET);
        w.walk(door, streetY, door + 6, counter.floor, 70);
        w.walk(door + 6, counter.floor, queueX, counter.floor, INDOOR);
        w.face(-1);
      } else if (!room) return;
      if (v.kind === 'wait') {
        if (!counter) return;
        const t = w.now();
        hideUntil([...counter.node.querySelectorAll('.who-patient')], t + 0.1);
        w.wait(0.14); w.hide();
        tag(counter.px(100), counter.floor - 23 * counter.u, v.label || 'รอคุณหมอ', color, t, t + 1.6);
      } else {
        if (counter) {
          tag(counter.px(100), counter.floor - 23 * counter.u, v.label || 'หมอพร้อม', color, w.now(), w.now() + 0.5);
          w.wait(0.45);
          warpFx(queueX, counter.floor, w.now(), color);
          w.foldOut(); w.at(queueX, counter.floor);
        }
        if (room) {
          const x = room.px(112);
          if (counter) w.wait(0.15); else w.show();
          w.at(x, room.floor);
          warpFx(x, room.floor, w.now(), color);
          w.face(-1); w.foldIn(); w.wait(0.1);
          w.walk(x, room.floor, room.px(72), room.floor, 60);
          hideUntil([...room.node.querySelectorAll('.who-patient, .who-work, .room-bubble')], w.now());
        }
        w.hide();
      }
    }
    w.end();
  });
  if (!jobs.length) return null;

  const total = Math.max(...jobs.map(([, f]) => f[f.length - 1].t)) + 0.05;
  shell.appendChild(layer);
  for (const [node, frames] of jobs) {
    const keys = frames.map(({ t, ...k }) => ({ ...k, offset: Math.min(1, t / total) }));
    if (keys[0].offset > 0) keys.unshift({ ...keys[0], offset: 0 });
    keys.push({ ...keys[keys.length - 1], offset: 1 });
    running.push(node.animate(keys, { duration: total * 1000, fill: 'both' }));
  }

  let stopped = false;
  let timer = null;
  const onHidden = () => { if (document.hidden) stop(); };
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener('pointerdown', stop, true);
    window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', onHidden);
    running.forEach((a) => a.cancel());
    layer.remove();
    if (typeof onDone === 'function') onDone();
  }
  // Any tap skips the walk and still does what it was meant to do
  window.addEventListener('pointerdown', stop, true);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', onHidden);
  timer = setTimeout(stop, total * 1000);
  return stop;
}
