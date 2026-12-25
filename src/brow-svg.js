/**
 * Eyebrow tattoo art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Overlay layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218"), so they can sit in the same overlay svg.
 *
 *   createBrowOverlay(grade)                  left/right dashed guides + scalable brow layers + leech/sparkle groups
 *   setBrowLevel(overlay, side, value)        0..1 fill per side: empty / thin / sharp+tick (0.50..0.75) / leech (>0.78)
 *   createBrowResultFaceSvg(client, out, gr)  Before/After result portrait ('glow' | 'ok' | 'fail')
 *   createBrowIconSvg(grade, opts)            64x56 stock icon for the 6 supply grades
 */

import { createFaceSvg } from './face-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const c of [children].flat(3)) if (c) node.appendChild(c);
  return node;
}

const cut = (d, fill, more = {}) => el('path', { d, fill, stroke: 'none', ...more });

const SHADE = 'rgba(20,32,48,0.16)';
const CREAM = '#FFFDF8';
const GREEN = '#4FB06D';
const CORAL = '#DF745C';
const GOLD_LIGHT = '#FFE08A';

function sparkle(cx, cy, r, fill = GOLD_LIGHT) {
  const i = r * 0.34;
  return cut(
    `M${cx} ${cy - r}L${cx + i} ${cy - i}L${cx + r} ${cy}L${cx + i} ${cy + i}L${cx} ${cy + r}L${cx - i} ${cy + i}L${cx - r} ${cy}L${cx - i} ${cy - i}Z`,
    fill,
  );
}

/** Per-grade pigment palettes for brow strokes, shine, guides, and leech-thick overfill. */
const GRADES = Object.freeze({
  counterfeit: {
    ink: '#212D42',
    dark: '#161F2E',
    light: '#475D85',
    shine: '#9BB6E0',
    guide: '#C8783A',
    accent: '#E8843C',
    accentDark: '#B85E20',
    leech: '#1A2438',
    leechShine: '#6B86B8',
    sparkle: null,
  },
  grey_import: {
    ink: '#544852',
    dark: '#3B3139',
    light: '#82717E',
    shine: '#DCD4DC',
    guide: '#C76D8E',
    accent: '#E58CAA',
    accentDark: '#B95F7F',
    leech: '#443842',
    leechShine: '#A3909F',
    sparkle: null,
  },
  economy_near_exp: {
    ink: '#704B3A',
    dark: '#523426',
    light: '#9E715B',
    shine: '#E8CCB9',
    guide: '#DF745C',
    accent: '#DF745C',
    accentDark: '#B34F3A',
    leech: '#5A3828',
    leechShine: '#BA8B74',
    sparkle: null,
  },
  clinic_std: {
    ink: '#3C2A22',
    dark: '#261A15',
    light: '#684B3E',
    shine: '#FFF8EB',
    guide: '#3F8EA8',
    accent: '#4FA9C4',
    accentDark: '#2F7F99',
    leech: '#2C1D17',
    leechShine: '#856455',
    sparkle: null,
  },
  premium_vip: {
    ink: '#2D1E19',
    dark: '#1D120E',
    light: '#5B3E33',
    shine: '#FFE08A',
    guide: '#C98F2A',
    accent: '#E9AC35',
    accentDark: '#B57A18',
    leech: '#241612',
    leechShine: '#C99B58',
    sparkle: '#FFD662',
  },
  secret_lab: {
    ink: '#382652',
    dark: '#241738',
    light: '#6B4E96',
    shine: '#F3E4FF',
    guide: '#8C68C6',
    accent: '#8C68C6',
    accentDark: '#5F4394',
    leech: '#2C1B45',
    leechShine: '#A889DB',
    sparkle: '#FFE08A',
  },
});

const gradeOf = (grade) => GRADES[grade] || GRADES.clinic_std;
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

/**
 * Brow geometry in local coordinates centered at (0, 0), drawn for the LEFT brow
 * (tail at left x=-15, arch peak at x=-2, inner head at right x=+14).
 * Right brow mirrors horizontally via scale(-1 1).
 */
const LEFT_AT = 'translate(124 98)';
const RIGHT_AT = 'translate(164 98) scale(-1 1)';

function buildBrowSide(side, c) {
  const isRight = side === 'right';
  const at = isRight ? RIGHT_AT : LEFT_AT;
  // Counter-flip badges so checkmarks & exclamation marks never mirror backwards
  const unflip = isRight ? ' scale(-1 1)' : '';

  return el('g', {
    class: `brow-side brow-side-${side}`,
    'data-side': side,
    'data-level': '0',
    'data-state': 'empty',
    transform: at,
  }, [
    // Stage 1: thin / building brow (0.15..0.48)
    el('g', { 'data-part': 'thin', visibility: 'hidden' }, [
      cut('M-14 3.6Q-4.5 -3.4 12.5 0.6Q13.5 2.4 11.8 3.2Q-4 0.2 -13.2 4.8Z', c.ink),
      cut('M-9 1.6Q-2.5 -1.4 8 0.8Q-2 0 -8.5 2.4Z', c.light, { opacity: 0.72 }),
    ]),

    // Stage 2: crisp, sculpted, symmetrical brow (0.50..0.75 green zone)
    el('g', { 'data-part': 'sharp', visibility: 'hidden' }, [
      cut('M-15.5 4.8Q-5.5 -5.8 13.5 -0.8Q15.2 1.6 13.2 4.2Q-3.8 0.2 -14.5 5.8Z', SHADE, { transform: 'translate(0 1.6)' }),
      cut('M-15.5 4.8Q-5.5 -5.8 13.5 -0.8Q15.2 1.6 13.2 4.2Q-3.8 0.2 -14.5 5.8Z', c.dark),
      cut('M-14 4.1Q-5 -4.4 12.6 -0.2Q14 1.6 12.4 3.4Q-3.6 0 -13.4 4.8Z', c.ink),
      cut('M-9.5 0.8Q-3.5 -3.4 8.5 -0.4Q3 -1.2 -3 -1.2Q-6.8 -1 -9.5 0.8Z', c.shine, { opacity: 0.68 }),
      c.sparkle ? sparkle(-10, -6.5, 3.6, c.sparkle) : null,
    ]),

    // Green-zone checkmark + sparkle badge (0.50..0.75)
    el('g', { 'data-part': 'tick', visibility: 'hidden', transform: `translate(-12 -9.5)${unflip}` }, [
      el('circle', { cx: 0.6, cy: 1, r: 5.2, fill: SHADE, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 5.2, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 4.2, fill: GREEN, stroke: 'none' }),
      cut('M-2.5 -0.1l1-1l1.2 1.2l2.2-2.4l1 1l-3.2 3.5Z', CREAM),
    ]),

    // Stage 3: comical mega-thick leech brow (>0.78)
    el('g', { 'data-part': 'leech', visibility: 'hidden' }, [
      // Heavy paper shadow
      cut('M-18.5 5.2Q-15.5 -10.5 0 -10.2Q15.5 -10 16.8 1.5Q17.2 7.8 11.2 7.8Q-3.5 5.4 -15.5 9.2Q-19.5 9.2 -18.5 5.2Z', SHADE, { transform: 'translate(1 2.2)' }),
      // Outer dark slab
      cut('M-18.5 5.2Q-15.5 -10.5 0 -10.2Q15.5 -10 16.8 1.5Q17.2 7.8 11.2 7.8Q-3.5 5.4 -15.5 9.2Q-19.5 9.2 -18.5 5.2Z', c.dark),
      // Main chunky caterpillar/leech body
      cut('M-16.8 4.6Q-14 -8.6 0 -8.4Q13.8 -8.2 15 1.4Q15.2 6.2 10.6 6.2Q-3.2 4 -14.2 7.4Q-17.4 7.4 -16.8 4.6Z', c.leech),
      // Glossy comic shine bands across the chunky brow
      cut('M-11.5 -3.6Q-3 -7.4 9.5 -4.4Q10.5 -2.6 8.2 -2.4Q-2.5 -4.6 -10.2 -1.6Z', c.leechShine, { opacity: 0.72 }),
      el('ellipse', { cx: -11, cy: 1.5, rx: 2.8, ry: 1.4, fill: CREAM, opacity: 0.35, stroke: 'none' }),
      // Comical "too thick!" coral badge
      el('g', { transform: `translate(-14 -11.5)${unflip}` }, [
        el('circle', { cx: 0, cy: 0, r: 4.8, fill: CREAM, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0, r: 3.8, fill: CORAL, stroke: 'none' }),
        el('rect', { x: -0.8, y: -2.3, width: 1.6, height: 3, rx: 0.8, fill: CREAM, stroke: 'none' }),
        el('circle', { cx: 0, cy: 2.1, r: 0.9, fill: CREAM, stroke: 'none' }),
      ]),
    ]),
  ]);
}

function buildGuide(side, c) {
  const at = side === 'right' ? RIGHT_AT : LEFT_AT;
  return el('g', {
    class: `brow-guide brow-guide-${side}`,
    'data-guide': side,
    transform: at,
  }, [
    cut('M-15.5 4.8Q-5.5 -5.8 13.5 -0.8Q15.2 1.6 13.2 4.2Q-3.8 0.2 -14.5 5.8Z', CREAM, { opacity: 0.52 }),
    el('path', {
      d: 'M-15.2 4.6Q-5.4 -5.4 13.2 -0.6Q14.8 1.6 13 4Q-3.8 0.2 -14.2 5.6Z',
      fill: 'none',
      stroke: c.guide,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 3',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
}

/**
 * Overlay group sitting directly over createFaceSvg (viewBox="44 36 200 218").
 * Contains dashed guides (data-guide="left"/"right") and adjustable brow sides (data-side="left"/"right").
 */
export function createBrowOverlay(grade = 'clinic_std') {
  const c = gradeOf(grade);
  return el('g', { class: 'brow-overlay', 'data-grade': grade }, [
    buildGuide('left', c),
    buildGuide('right', c),
    buildBrowSide('left', c),
    buildBrowSide('right', c),
  ]);
}

/**
 * Updates left or right brow thickness/stage from 0..1:
 *   0           -> empty/faint
 *   0.15..0.48  -> thin brow forming
 *   0.50..0.75  -> crisp green-zone brow + tick/sparkle
 *   >0.78       -> oversized comical leech brow
 */
export function setBrowLevel(overlay, side, value) {
  if (!overlay) return;
  const sideName = side === 'right' ? 'right' : 'left';
  const group = overlay.querySelector(`[data-side="${sideName}"]`);
  const guide = overlay.querySelector(`[data-guide="${sideName}"]`);
  if (!group) return;

  const v = clamp01(value);
  group.setAttribute('data-level', v.toFixed(2));

  const part = (name) => group.querySelector(`[data-part="${name}"]`);
  const show = (name, on) => {
    const node = part(name);
    if (node) node.setAttribute('visibility', on ? 'visible' : 'hidden');
  };

  if (v <= 0.01) {
    group.setAttribute('data-state', 'empty');
    show('thin', false);
    show('sharp', false);
    show('tick', false);
    show('leech', false);
    if (guide) guide.setAttribute('opacity', '1');
    return;
  }

  if (v < 0.5) {
    group.setAttribute('data-state', 'thin');
    show('thin', true);
    show('sharp', false);
    show('tick', false);
    show('leech', false);
    const thinNode = part('thin');
    if (thinNode) {
      const ratio = Math.max(0, Math.min(1, (v - 0.05) / 0.43));
      thinNode.setAttribute('opacity', (0.3 + ratio * 0.7).toFixed(2));
      thinNode.setAttribute('transform', `scale(1 ${(0.72 + ratio * 0.42).toFixed(2)})`);
    }
    if (guide) guide.setAttribute('opacity', '0.78');
    return;
  }

  if (v <= 0.78) {
    group.setAttribute('data-state', 'sharp');
    show('thin', false);
    show('sharp', true);
    show('tick', v <= 0.75);
    show('leech', false);
    const sharpNode = part('sharp');
    if (sharpNode) {
      const ratio = (v - 0.5) / 0.28;
      sharpNode.setAttribute('transform', `scale(1 ${(0.96 + ratio * 0.16).toFixed(2)})`);
    }
    if (guide) guide.setAttribute('opacity', '0.24');
    return;
  }

  // > 0.78: mega-thick leech brow!
  group.setAttribute('data-state', 'leech');
  show('thin', false);
  show('sharp', false);
  show('tick', false);
  show('leech', true);
  const leechNode = part('leech');
  if (leechNode) {
    const extra = Math.min(1, (v - 0.78) / 0.22);
    leechNode.setAttribute('transform', `scale(${(1 + extra * 0.08).toFixed(2)} ${(1 + extra * 0.14).toFixed(2)})`);
  }
  if (guide) guide.setAttribute('opacity', '0');
}

/**
 * Result portrait for brow tattoo Before/After.
 * Accepts either (client, outcome, grade) or (look, { outcome | result, grade, compact }).
 * outcome: 'glow' | 'ok' | 'fail'
 */
export function createBrowResultFaceSvg(client = {}, outcome = 'glow', grade = 'clinic_std') {
  const look = (client && typeof client === 'object' && client.look && typeof client.look === 'object')
    ? client.look
    : (client || {});
  const opts = (outcome && typeof outcome === 'object') ? outcome : { outcome, grade };
  const res = opts.outcome || opts.result || 'glow';
  const compact = Boolean(opts.compact);
  const useGrade = opts.grade || grade || 'clinic_std';
  const c = gradeOf(useGrade);

  if (res === 'fail') {
    const svg = createFaceSvg(look, { mode: 'result', mood: 'neutral', expression: 'awkward', compact });
    const stops = svg.querySelectorAll('linearGradient stop');
    if (stops.length >= 2) {
      stops[0].setAttribute('stop-color', '#FDF1EE');
      stops[1].setAttribute('stop-color', '#F7DCD5');
    }
    svg.setAttribute('data-defect', 'brow_leech');

    // Comical lopsided mega-thick leech brows (left arched too high, right thick & dipping low)
    const failG = el('g', { class: 'brow-result-overlay brow-result-fail', stroke: 'none' }, [
      // Left mega-leech brow tilted up
      el('g', { transform: 'translate(124 94) rotate(-10)' }, [
        cut('M-19 5Q-16 -11 0 -10.5Q16 -10 17 2Q17 8 11 8Q-4 5.5 -16 9.5Q-20 9.5 -19 5Z', SHADE, { transform: 'translate(1 2.2)' }),
        cut('M-19 5Q-16 -11 0 -10.5Q16 -10 17 2Q17 8 11 8Q-4 5.5 -16 9.5Q-20 9.5 -19 5Z', c.dark),
        cut('M-17 4.4Q-14 -8.8 0 -8.4Q14 -8 15 1.6Q15 6.4 10.4 6.4Q-3.2 4.2 -14.4 7.6Q-17.6 7.6 -17 4.4Z', c.leech),
        cut('M-11.5 -3.6Q-3 -7.4 9.5 -4.2Q10.5 -2.4 8.2 -2.2Q-2.5 -4.4 -10.2 -1.6Z', c.leechShine, { opacity: 0.72 }),
      ]),
      // Right mega-leech brow thicker & dipping crooked
      el('g', { transform: 'translate(164 102) scale(-1 1) rotate(13) scale(1.08 1.12)' }, [
        cut('M-19 5Q-16 -11 0 -10.5Q16 -10 17 2Q17 8 11 8Q-4 5.5 -16 9.5Q-20 9.5 -19 5Z', SHADE, { transform: 'translate(1 2.2)' }),
        cut('M-19 5Q-16 -11 0 -10.5Q16 -10 17 2Q17 8 11 8Q-4 5.5 -16 9.5Q-20 9.5 -19 5Z', c.dark),
        cut('M-17 4.4Q-14 -8.8 0 -8.4Q14 -8 15 1.6Q15 6.4 10.4 6.4Q-3.2 4.2 -14.4 7.6Q-17.6 7.6 -17 4.4Z', c.leech),
        cut('M-11.5 -3.6Q-3 -7.4 9.5 -4.2Q10.5 -2.4 8.2 -2.2Q-2.5 -4.4 -10.2 -1.6Z', c.leechShine, { opacity: 0.72 }),
      ]),
    ]);
    svg.appendChild(failG);
    return svg;
  }

  const good = res !== 'ok';
  const svg = createFaceSvg(look, { mode: 'result', mood: good ? 'glow' : 'ok', compact });

  const neatBrow = (at) => el('g', { transform: at, stroke: 'none' }, [
    cut('M-15.5 4.8Q-5.5 -5.8 13.5 -0.8Q15.2 1.6 13.2 4.2Q-3.8 0.2 -14.5 5.8Z', c.dark),
    cut('M-14 4.1Q-5 -4.4 12.6 -0.2Q14 1.6 12.4 3.4Q-3.6 0 -13.4 4.8Z', c.ink),
    cut('M-9.5 0.8Q-3.5 -3.4 8.5 -0.4Q3 -1.2 -3 -1.2Q-6.8 -1 -9.5 0.8Z', good ? c.shine : c.light, { opacity: good ? 0.74 : 0.48 }),
  ]);

  const overlay = el('g', { class: `brow-result-overlay brow-result-${good ? 'glow' : 'ok'}`, stroke: 'none' }, [
    neatBrow('translate(124 97)'),
    neatBrow('translate(164 97) scale(-1 1)'),
    good ? [
      sparkle(104, 92, 5.8, c.sparkle || GOLD_LIGHT),
      sparkle(184, 92, 5.8, c.sparkle || GOLD_LIGHT),
      sparkle(144, 86, 4.4, CREAM),
    ] : null,
  ]);
  svg.appendChild(overlay);
  return svg;
}

/** 64x56 stock icons for brow tattoo pigments. Distinct silhouettes for all 6 grades. */
const ICONS = {
  // Fat permanent marker pen + tiny reused vial wrapped with orange tape
  counterfeit: (c) => [
    // Tilted permanent marker pen
    el('g', { transform: 'translate(22 28) rotate(-28)' }, [
      el('rect', { x: -7, y: -16, width: 14, height: 32, rx: 3, fill: '#D5DBE2' }),
      el('rect', { x: -7, y: -16, width: 14, height: 9, rx: 2, fill: c.ink }),
      cut('M-4 -16L-2.4 -22H2.4L4 -16Z', c.dark),
      el('rect', { x: -5, y: -2, width: 10, height: 10, rx: 1.5, fill: c.accent }),
      el('rect', { x: -3.5, y: 1, width: 7, height: 2.2, rx: 1, fill: CREAM }),
    ]),
    // Small decanted ink bottle on the right
    el('rect', { x: 36, y: 24, width: 16, height: 24, rx: 4, fill: c.dark }),
    el('rect', { x: 36, y: 24, width: 13, height: 24, rx: 4, fill: c.ink }),
    el('rect', { x: 40, y: 17, width: 8, height: 7.5, rx: 2, fill: c.accentDark }),
    el('rect', { x: 35, y: 31, width: 18, height: 8, rx: 1, fill: c.accent }),
  ],

  // Smuggled ink bottle inside a carrier pouch with yellow luggage tag
  grey_import: (c) => [
    cut('M12 16H46L50 50H8Z', '#9BA7B0'),
    cut('M12 16H43L45 50H8Z', '#CFD8DE'),
    el('rect', { x: 12, y: 15, width: 31, height: 4.5, rx: 1.5, fill: c.accent }),
    // Pigment bottle inside clear pouch window
    el('rect', { x: 15, y: 23, width: 25, height: 21, rx: 3, fill: CREAM }),
    el('rect', { x: 22, y: 28, width: 11, height: 13, rx: 2.5, fill: c.ink }),
    el('rect', { x: 24.5, y: 24.5, width: 6, height: 4, rx: 1.2, fill: c.dark }),
    cut('M24 33Q27.5 30.5 31 33Q27.5 32.5 24 33Z', c.shine),
    // Hanging luggage tag
    cut('M44 25L56 30V46H44V30Z', '#E8B24E', { transform: 'rotate(-8 50 36)' }),
    cut('M47 34H53V36.2H47ZM47 38.5H53V40.5H47Z', '#8C5B1C', { transform: 'rotate(-8 50 36)' }),
  ],

  // Near-expiry pigment bottle + bold coral countdown clock badge
  economy_near_exp: (c) => [
    el('rect', { x: 13, y: 20, width: 24, height: 28, rx: 5, fill: c.dark }),
    el('rect', { x: 13, y: 20, width: 20, height: 28, rx: 5, fill: c.ink }),
    el('rect', { x: 18.5, y: 11, width: 13, height: 10, rx: 2.5, fill: '#B9DED3' }),
    el('rect', { x: 16, y: 27, width: 16, height: 12, rx: 2, fill: CREAM }),
    cut('M18.5 34.5Q24 30.5 29.5 33.5Q24 33.8 18.5 34.5Z', c.ink),
    // Clock badge
    el('circle', { cx: 47, cy: 33, r: 11.5, fill: c.accent }),
    el('circle', { cx: 47, cy: 33, r: 8.8, fill: CREAM }),
    cut('M45.8 26.5H48.2V32.5L52 35L50.7 37L45.8 33.8Z', c.accentDark),
  ],

  // Clean clinical pigment bottle + rounded precision brow brush applicator
  clinic_std: (c) => [
    el('rect', { x: 12, y: 21, width: 26, height: 28, rx: 5.5, fill: c.accentDark }),
    el('rect', { x: 12, y: 21, width: 22, height: 28, rx: 5.5, fill: c.accent }),
    el('rect', { x: 18, y: 12, width: 14, height: 10, rx: 2.8, fill: CREAM }),
    el('rect', { x: 15.5, y: 27, width: 17, height: 14, rx: 2.5, fill: CREAM }),
    // Clean brow emblem on label
    cut('M18 35.5Q23.5 30.5 30 33.5Q23.5 34 18 35.5Z', c.ink),
    // Rounded brow-brush pen beside bottle (blunt tip, no sharp needle)
    el('g', { transform: 'translate(47 28) rotate(12)' }, [
      el('rect', { x: -3.2, y: -15, width: 6.4, height: 32, rx: 3.2, fill: c.accentDark }),
      el('rect', { x: -2.4, y: -15, width: 4.8, height: 26, rx: 2.4, fill: c.accent }),
      el('rect', { x: -2.2, y: 12, width: 4.4, height: 7, rx: 2, fill: c.ink }),
    ]),
  ],

  // Golden VIP faceted pigment bottle with crown & sparkle
  premium_vip: (c) => [
    cut('M14 25H50L47 49H17Z', c.accentDark),
    cut('M14 25H46L44 49H17Z', '#FFD662'),
    el('rect', { x: 19, y: 30, width: 24, height: 14, rx: 3.5, fill: '#4A222C' }),
    cut('M22 39Q30.5 32.5 39.5 36.5Q30.5 37.5 22 39Z', '#FFE08A'),
    // Golden crown cap
    cut('M20 22L18 9L26 14.5L32 6L38 14.5L46 9L44 22Z', c.accentDark),
    cut('M20 20L18 8L26 13.5L32 5.5L38 13.5L46 8L44 20Z', '#FFD662'),
    cut('M20.5 17.5H43.5V20H20.5Z', CREAM),
    sparkle(52, 14, 4.2, '#FFE08A'),
  ],

  // Secret lab cosmic crystal ink vial with floating ring & golden star sparkles
  secret_lab: (c) => [
    el('ellipse', { cx: 32, cy: 46, rx: 18, ry: 4.6, fill: c.accentDark }),
    cut('M18 32L32 10L46 32L32 47Z', c.accent),
    cut('M21 32L32 14L43 32L32 44Z', '#3E2A66'),
    cut('M24 31Q32 24 40 29Q32 30.5 24 31Z', '#F3E4FF'),
    el('ellipse', { cx: 32, cy: 31, rx: 22, ry: 5.5, fill: 'none', stroke: '#E58CC8', 'stroke-width': 2.2, transform: 'rotate(-14 32 31)' }),
    sparkle(32, 20, 3.8, '#FFE08A'),
    sparkle(13, 19, 4.2, '#E58CC8'),
    sparkle(51, 22, 3.8, '#FFE08A'),
  ],
};

export function createBrowIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg brow-ink-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('ellipse', { cx: 32, cy: 51.5, rx: gradeId === 'secret_lab' ? 16 : 22, ry: 3.4, fill: 'rgba(20,32,48,0.14)' }),
    el('g', { opacity: locked ? 0.45 : 1, stroke: 'none' }, (ICONS[gradeId] || ICONS.clinic_std)(gradeOf(gradeId))),
  ]);
}
