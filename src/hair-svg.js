/**
 * Hair transplant art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Overlay layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218"), so they can sit in the same overlay svg.
 *
 *   HAIR_SPOTS                                7 hairline spots (h1..h7) curving across forehead & temples
 *   createHairSpot(spot, grade)               one hairline spot with data-part: ring / sparse / lush / tick / over
 *   setHairSpotLevel(node, level)             switch spot state between 0 (empty), 1 (sparse), 2 (lush), 3 (overgrown)
 *   createHairResultFaceSvg(client, out, gr)  Before/After result portrait ('glow' | 'ok' | 'fail')
 *   createHairIconSvg(grade, opts)            64x56 stock icon for the 6 supply grades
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

/** 7 spots curving symmetrically along the forehead hairline & temples (viewBox="44 36 200 218"). */
export const HAIR_SPOTS = Object.freeze([
  Object.freeze({ id: 'h1', x: 96, y: 92 }),
  Object.freeze({ id: 'h2', x: 108, y: 78 }),
  Object.freeze({ id: 'h3', x: 125, y: 69 }),
  Object.freeze({ id: 'h4', x: 144, y: 66 }),
  Object.freeze({ id: 'h5', x: 163, y: 69 }),
  Object.freeze({ id: 'h6', x: 180, y: 78 }),
  Object.freeze({ id: 'h7', x: 192, y: 92 }),
]);

/**
 * Per-grade colour palettes for hair grafts, shine, accents, and over-planted broccoli puffs.
 * Every grade has distinct visual character while staying clean & paper-cut.
 */
const GRADES = Object.freeze({
  counterfeit: {
    base: '#8D673E',
    dark: '#694A2A',
    light: '#B99262',
    shine: '#DFC496',
    ring: '#C8783A',
    accent: '#E8843C',
    accentDark: '#B85E20',
    over: '#785A34',
    overMid: '#9E7B48',
    sparkle: null,
  },
  grey_import: {
    base: '#4C4E5D',
    dark: '#353744',
    light: '#76788C',
    shine: '#D8DDE6',
    ring: '#C76D8E',
    accent: '#E58CAA',
    accentDark: '#B95F7F',
    over: '#484C5C',
    overMid: '#6E7387',
    sparkle: null,
  },
  economy_near_exp: {
    base: '#6E4B39',
    dark: '#523628',
    light: '#99715B',
    shine: '#E4C8B4',
    ring: '#DF745C',
    accent: '#DF745C',
    accentDark: '#B34F3A',
    over: '#664836',
    overMid: '#8C6850',
    sparkle: null,
  },
  clinic_std: {
    base: '#3D2B24',
    dark: '#2A1D18',
    light: '#64483D',
    shine: '#FFF8EB',
    ring: '#3F8EA8',
    accent: '#4FA9C4',
    accentDark: '#2F7F99',
    over: '#3A4A36',
    overMid: '#56754B',
    sparkle: null,
  },
  premium_vip: {
    base: '#2E201B',
    dark: '#1F1410',
    light: '#5A3E32',
    shine: '#FFE08A',
    ring: '#C98F2A',
    accent: '#E9AC35',
    accentDark: '#B57A18',
    over: '#3A281F',
    overMid: '#6E4D37',
    sparkle: '#FFD662',
  },
  secret_lab: {
    base: '#3D2B5E',
    dark: '#281B42',
    light: '#6D52A1',
    shine: '#F3E4FF',
    ring: '#8C68C6',
    accent: '#8C68C6',
    accentDark: '#5F4394',
    over: '#46326E',
    overMid: '#7F5FC0',
    sparkle: '#FFE08A',
  },
});

const gradeOf = (grade) => GRADES[grade] || GRADES.clinic_std;

function shadeHex(hex, factor = 0.85) {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#3D2B24';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * One hairline planting spot. Starts at level 0 (dashed ring visible).
 * Parts controlled via data-part: ring, sparse, lush, tick, over.
 */
export function createHairSpot(spot, grade = 'clinic_std') {
  const c = gradeOf(grade);
  const tilt = spot.x < 130 ? -10 : spot.x > 158 ? 10 : 0;

  return el('g', {
    class: 'hair-spot',
    'data-spot': spot.id,
    'data-level': '0',
    'data-grade': grade,
    transform: `translate(${spot.x} ${spot.y})`,
  }, [
    // Level 0: dashed target ring waiting to be planted
    el('g', { 'data-part': 'ring', visibility: 'visible' }, [
      el('circle', { cx: 0, cy: 0, r: 9.2, fill: CREAM, opacity: 0.72, stroke: 'none' }),
      el('circle', {
        cx: 0,
        cy: 0,
        r: 8.6,
        fill: 'none',
        stroke: c.ring,
        'stroke-width': 2,
        'stroke-dasharray': '4 3',
        'stroke-linecap': 'round',
      }),
      el('circle', { cx: 0, cy: 0, r: 2.3, fill: c.ring, stroke: 'none' }),
    ]),

    // Level 1: sparse first sprout (tiny cute hair blades)
    el('g', { 'data-part': 'sparse', visibility: 'hidden', transform: `rotate(${tilt})` }, [
      el('ellipse', { cx: 0.6, cy: 3.2, rx: 6.2, ry: 2.6, fill: SHADE, stroke: 'none' }),
      cut('M-4.6 2.8Q-6.8 -3.5 -3.6 -8.2Q-1.2 -3.2 -1.2 2.8Z', c.dark),
      cut('M-1.5 2.8Q-1.8 -5.5 1.2 -10.5Q3.4 -4.5 2.4 2.8Z', c.base),
      cut('M1.6 2.8Q4.2 -3 6.2 -6.8Q6.5 -1.4 4.4 2.8Z', c.light),
      el('circle', { cx: 0.2, cy: 3, r: 2.2, fill: c.dark, stroke: 'none' }),
    ]),

    // Level 2: lush, neat, glossy hair tuft (just right!)
    el('g', { 'data-part': 'lush', visibility: 'hidden', transform: `rotate(${tilt})` }, [
      el('ellipse', { cx: 1, cy: 3.4, rx: 10.6, ry: 4.4, fill: SHADE, stroke: 'none' }),
      cut('M-10.5 2.5Q-12 -5.5 -6.2 -9.5Q-2.8 -12.5 0 -12.2Q3.2 -12.5 6.4 -9.5Q12 -5.5 10.5 2.5Q5 6.4 0 6.2Q-5 6.4 -10.5 2.5Z', c.dark),
      cut('M-9 1.6Q-9.6 -5 -4.8 -8.6Q-1.6 -11 0.6 -10.6Q4 -11 6.8 -7.8Q10.4 -4.4 9 1.6Q4.4 5 0 4.8Q-4.4 5 -9 1.6Z', c.base),
      cut('M-6.4 -2.2Q-3 -7.6 1.4 -7.8Q5.4 -7.4 7.2 -2.6Q4.4 -4.4 0.8 -4.4Q-3.2 -4.2 -6.4 -2.2Z', c.light),
      cut('M-4.6 -5.4Q0 -8.2 4.6 -5.4Q2.2 -5.8 0 -5.6Q-2.2 -5.8 -4.6 -5.4Z', c.shine, { opacity: 0.82 }),
      c.sparkle ? sparkle(7.8, -8.5, 3.6, c.sparkle) : null,
    ]),

    // Level 2 badge: crisp green checkmark
    el('g', { 'data-part': 'tick', visibility: 'hidden', transform: 'translate(8.5 -8.5)' }, [
      el('circle', { cx: 0.7, cy: 1, r: 5.4, fill: SHADE, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 5.4, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 4.3, fill: GREEN, stroke: 'none' }),
      cut('M-2.6 -0.1l1.1-1.1l1.2 1.3l2.3-2.5l1.1 1.1l-3.4 3.6Z', CREAM),
    ]),

    // Level 3: overgrown comical puffy bush / broccoli tuft!
    el('g', { 'data-part': 'over', visibility: 'hidden', transform: `rotate(${tilt})` }, [
      el('ellipse', { cx: 1.4, cy: 4.5, rx: 14.5, ry: 5.5, fill: SHADE, stroke: 'none' }),
      // Thick comical stem/base
      cut('M-5.5 4.5L-4 -3.5H4L5.5 4.5Z', c.dark),
      // Big layered broccoli / afro puff crown
      el('circle', { cx: -8.5, cy: -5, r: 7.4, fill: c.over, stroke: 'none' }),
      el('circle', { cx: 8.5, cy: -5, r: 7.4, fill: c.over, stroke: 'none' }),
      el('circle', { cx: -4.2, cy: -11.5, r: 7.8, fill: c.over, stroke: 'none' }),
      el('circle', { cx: 4.6, cy: -11.2, r: 7.4, fill: c.over, stroke: 'none' }),
      el('circle', { cx: 0, cy: -7.5, r: 8.6, fill: c.overMid, stroke: 'none' }),
      el('circle', { cx: -5.4, cy: -8.6, r: 5.2, fill: c.overMid, stroke: 'none' }),
      el('circle', { cx: 5.4, cy: -8.2, r: 5, fill: c.overMid, stroke: 'none' }),
      // Bouncy top highlights & comical stray curl
      el('circle', { cx: -3.2, cy: -13.2, r: 2.8, fill: c.light, opacity: 0.72, stroke: 'none' }),
      el('circle', { cx: 4.2, cy: -12.4, r: 2.4, fill: c.light, opacity: 0.72, stroke: 'none' }),
      cut('M-1 -18.5Q-3 -23 2 -23.5Q6 -23.2 4.8 -19.2Q3.8 -16.8 1.4 -18Q3 -19.6 2 -20.8Q0.4 -21 0.8 -18.2Z', c.base),
      // Small coral "too much!" badge
      el('circle', { cx: 10.5, cy: -13.5, r: 4.8, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 10.5, cy: -13.5, r: 3.8, fill: CORAL, stroke: 'none' }),
      el('rect', { x: 9.7, y: -15.8, width: 1.6, height: 3, rx: 0.8, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 10.5, cy: -11.4, r: 0.9, fill: CREAM, stroke: 'none' }),
    ]),
  ]);
}

const part = (node, name) => node.querySelector(`[data-part="${name}"]`);

/** Switches a hair spot between level 0 (empty), 1 (sparse), 2 (lush + tick), 3 (overgrown). */
export function setHairSpotLevel(node, level) {
  if (!node) return;
  const lv = Math.max(0, Math.min(3, Math.round(Number(level) || 0)));
  node.setAttribute('data-level', String(lv));
  const show = (name, on) => {
    const p = part(node, name);
    if (p) p.setAttribute('visibility', on ? 'visible' : 'hidden');
  };
  show('ring', lv === 0);
  show('sparse', lv === 1);
  show('lush', lv === 2);
  show('tick', lv === 2);
  show('over', lv === 3);
}

/**
 * Result portrait for hair transplant Before/After.
 * Accepts either (client, outcome, grade) or (look, { outcome | result, grade, compact }).
 * outcome: 'glow' | 'ok' | 'fail'
 */
export function createHairResultFaceSvg(client = {}, outcome = 'glow', grade = 'clinic_std') {
  const look = (client && typeof client === 'object' && client.look && typeof client.look === 'object')
    ? client.look
    : (client || {});
  const opts = (outcome && typeof outcome === 'object') ? outcome : { outcome, grade };
  const res = opts.outcome || opts.result || 'glow';
  const compact = Boolean(opts.compact);
  const c = gradeOf(opts.grade || grade || 'clinic_std');
  const hairCol = look.hairColor || look.hair || c.base;
  const hairDark = shadeHex(hairCol, 0.78);
  const hairLight = shadeHex(hairCol, 1.24);

  if (res === 'fail') {
    // Awkward expression without unrelated cheek/nose defects; tint backdrop warm fail coral-cream
    const svg = createFaceSvg(look, { mode: 'result', mood: 'neutral', expression: 'awkward', compact });
    const stops = svg.querySelectorAll('linearGradient stop');
    if (stops.length >= 2) {
      stops[0].setAttribute('stop-color', '#FDF1EE');
      stops[1].setAttribute('stop-color', '#F7DCD5');
    }
    svg.setAttribute('data-defect', 'hair_patchy');

    const failG = el('g', { class: 'hair-result-overlay hair-result-fail', stroke: 'none' }, [
      // Patchy bare forehead spots with tiny stray sprouts
      el('ellipse', { cx: 124, cy: 71, rx: 10.5, ry: 6.2, fill: '#F3D2BA', opacity: 0.92 }),
      el('ellipse', { cx: 164, cy: 73, rx: 9.5, ry: 5.8, fill: '#F3D2BA', opacity: 0.92 }),
      cut('M123 72Q122 65 125 62Q126 67 125 72Z', hairDark),
      cut('M163 74Q165 67 168 65Q167 70 165 74Z', hairDark),

      // Comical giant broccoli / afro puff sticking out on left temple (h1/h2)
      el('g', { transform: 'translate(100 82) rotate(-18)' }, [
        el('ellipse', { cx: 1.4, cy: 4, rx: 15, ry: 6, fill: SHADE }),
        el('circle', { cx: -8, cy: -5, r: 8.2, fill: hairDark }),
        el('circle', { cx: 7.5, cy: -4.5, r: 8, fill: hairDark }),
        el('circle', { cx: -2.5, cy: -12, r: 8.8, fill: hairDark }),
        el('circle', { cx: 5, cy: -11, r: 7.5, fill: hairCol }),
        el('circle', { cx: 0, cy: -7, r: 9.2, fill: hairCol }),
        el('circle', { cx: -4, cy: -12.5, r: 3.4, fill: hairLight, opacity: 0.6 }),
      ]),

      // Another comical mismatched puff on right crown (h5/h6)
      el('g', { transform: 'translate(182 78) rotate(20) scale(0.92)' }, [
        el('ellipse', { cx: 1.4, cy: 4, rx: 14, ry: 5.5, fill: SHADE }),
        el('circle', { cx: -7.5, cy: -4.5, r: 7.6, fill: c.over }),
        el('circle', { cx: 7.5, cy: -4.5, r: 7.8, fill: c.over }),
        el('circle', { cx: 0, cy: -11, r: 8.6, fill: c.overMid }),
        el('circle', { cx: 0, cy: -6.5, r: 8.5, fill: c.overMid }),
        cut('M0 -18.5Q-2 -23.5 3 -24Q7 -23 5.5 -19Q4 -16.5 1.5 -18Z', c.over),
      ]),

      // Tiny comical lone tuft in the dead center
      el('g', { transform: 'translate(144 65)' }, [
        cut('M-2 3Q-4 -8 0 -14Q3 -7 2 3Z', hairDark),
        cut('M1 3Q5 -6 7 -10Q6 -3 3 3Z', hairCol),
      ]),
    ]);
    svg.appendChild(failG);
    return svg;
  }

  const good = res !== 'ok';
  const svg = createFaceSvg(look, { mode: 'result', mood: good ? 'glow' : 'ok', compact });

  // Lush filled hairline arch (glow = fuller, shinier + sparkles; ok = neat tidy fill)
  const overlay = el('g', { class: `hair-result-overlay hair-result-${good ? 'glow' : 'ok'}`, stroke: 'none' }, [
    // Soft cast shadow on forehead under new hairline
    cut('M95 88Q114 64 144 62Q174 64 193 88Q174 75 144 74Q114 75 95 88Z', SHADE, { transform: 'translate(0 3)' }),
    // Base lush hair arch
    cut(
      good
        ? 'M92 92Q102 66 122 59Q144 53 166 59Q186 66 196 92Q182 77 164 73Q144 70 124 73Q106 77 92 92Z'
        : 'M96 90Q108 69 125 63Q144 59 163 63Q180 69 192 90Q178 78 162 75Q144 73 126 75Q110 78 96 90Z',
      hairCol,
    ),
    // Layered highlight wave along the new hairline
    cut(
      good
        ? 'M108 74Q124 62 144 60Q164 62 180 74Q164 67 144 66Q124 67 108 74Z'
        : 'M114 73Q128 65 144 64Q160 65 174 73Q160 69 144 68Q128 69 114 73Z',
      good ? c.shine : hairLight,
      { opacity: good ? 0.55 : 0.45 },
    ),
    // Extra crown gloss and star sparkles on glow
    good ? [
      cut('M124 64Q144 57 164 64Q144 61 124 64Z', CREAM, { opacity: 0.72 }),
      sparkle(102, 66, 6.2, c.sparkle || GOLD_LIGHT),
      sparkle(186, 66, 6.2, c.sparkle || GOLD_LIGHT),
      sparkle(144, 52, 5.4, CREAM),
      sparkle(172, 56, 3.8, GOLD_LIGHT),
    ] : null,
  ]);
  svg.appendChild(overlay);
  return svg;
}

/** 64x56 stock icons for hair transplant supplies. Each grade has its own distinct silhouette. */
const ICONS = {
  // Cardboard parcel box with a dry straw-bristle wig tuft poking out + orange tape
  counterfeit: (c) => [
    cut('M18 22Q14 10 23 8Q29 3 36 8Q46 9 45 22Z', c.dark),
    cut('M21 21Q20 11 28 9Q34 6 41 11Q45 14 43 21Z', c.light),
    cut('M26 11L29 5L32 10L36 4L38 11Z', c.shine),
    cut('M9 24L32 17L55 24V45L32 52L9 45Z', '#B5844A'),
    cut('M9 24L32 32V52L9 45Z', '#D9AE72'),
    cut('M9 24L32 17L55 24L32 32Z', '#EBCB98'),
    cut('M27 19L37 22.4V35L32 33.4L27 35Z', c.accent),
    cut('M15 36H25V39H15ZM15 41H22V43.5H15Z', '#8C5B2A', { opacity: 0.65 }),
  ],

  // Smuggled zip pouch with luggage tag & follicle pods peeking out
  grey_import: (c) => [
    cut('M14 16H48L52 50H10Z', '#9BA7B0'),
    cut('M14 16H45L47 50H10Z', '#CFD8DE'),
    el('rect', { x: 14, y: 15, width: 31, height: 4.5, rx: 1.5, fill: c.accent }),
    // Visible hair graft pods inside clear window
    el('rect', { x: 16, y: 23, width: 26, height: 19, rx: 3, fill: CREAM }),
    [22, 29, 36].map((x) => [
      el('circle', { cx: x, cy: 36, r: 3.4, fill: c.dark }),
      cut(`M${x - 2} 35Q${x - 3} 28 ${x} 26Q${x + 3} 28 ${x + 2} 35Z`, c.base),
    ]),
    // Hanging luggage tag
    cut('M44 25L56 30V46H44V30Z', '#E8B24E', { transform: 'rotate(-8 50 36)' }),
    cut('M47 34H53V36.2H47ZM47 38.5H53V40.5H47Z', '#8C5B1C', { transform: 'rotate(-8 50 36)' }),
  ],

  // Near-expiry discount follicle tray + bold coral clock badge
  economy_near_exp: (c) => [
    cut('M7 22H47L51 47H11Z', '#85B8AA'),
    cut('M7 22H43L46 47H11Z', '#B9DED3'),
    el('rect', { x: 13, y: 26, width: 27, height: 16, rx: 3, fill: CREAM }),
    // Only 2 sparse sprouts left on the tray
    [20, 32].map((x) => [
      el('circle', { cx: x, cy: 37, r: 3.6, fill: c.dark }),
      cut(`M${x - 2} 36Q${x - 3} 28 ${x} 25Q${x + 3} 28 ${x + 2} 36Z`, c.base),
    ]),
    // Clock badge
    el('circle', { cx: 48, cy: 32, r: 11.5, fill: c.accent }),
    el('circle', { cx: 48, cy: 32, r: 8.8, fill: CREAM }),
    cut('M46.8 25.5H49.2V31.5L53 34L51.7 36L46.8 32.8Z', c.accentDark),
  ],

  // Clean sterile clinical tray + neat hair graft pods + rounded blunt tweezer
  clinic_std: (c) => [
    el('rect', { x: 8, y: 24, width: 48, height: 24, rx: 6, fill: c.accentDark }),
    el('rect', { x: 8, y: 22, width: 48, height: 22, rx: 6, fill: c.accent }),
    el('rect', { x: 12, y: 26, width: 40, height: 14, rx: 3.5, fill: CREAM }),
    // 3 neat glossy hair graft pods
    [20, 32, 44].map((x) => [
      el('ellipse', { cx: x, cy: 36, rx: 4.5, ry: 2.2, fill: '#D8ECEF' }),
      cut(`M${x - 3.6} 35Q${x - 4.2} 27 ${x} 24Q${x + 4.2} 27 ${x + 3.6} 35Z`, c.base),
      cut(`M${x - 1.5} 31Q${x} 27 ${x + 1.5} 31Z`, c.shine, { opacity: 0.7 }),
    ]),
    // Rounded blunt tweezers hovering above (no sharp needle!)
    cut('M20 7L43 16L41 19L18 11Z', '#9FB0B8'),
    cut('M22 5L45 14L43 17L20 9Z', '#CFDCE2'),
    el('circle', { cx: 20, cy: 8.5, r: 3.2, fill: c.accent }),
  ],

  // Golden VIP display case with crown and lush glossy hair crest
  premium_vip: (c) => [
    cut('M10 26H54L51 49H13Z', c.accentDark),
    cut('M10 26H50L48 49H13Z', '#FFD662'),
    el('rect', { x: 15, y: 30, width: 32, height: 14, rx: 4, fill: '#5A2D38' }),
    // Lush glossy hair crest inside velvet box
    cut('M19 41Q20 31 31 29Q42 31 43 41Q37 44 31 44Q25 44 19 41Z', c.base),
    cut('M24 35Q31 30 38 35Q31 33 24 35Z', c.shine),
    // Golden crown on top
    cut('M19 22L17 8L25.5 14L32 5L38.5 14L47 8L45 22Z', c.accentDark),
    cut('M19 20L17 7L25.5 13L32 4.5L38.5 13L47 7L45 20Z', '#FFD662'),
    cut('M19.5 17.5H44.5V20H19.5Z', CREAM),
    sparkle(52, 13, 4.2, '#FFE08A'),
  ],

  // Secret lab bio-dome pod with floating golden stars & hovering hair sprouts
  secret_lab: (c) => [
    el('ellipse', { cx: 32, cy: 46, rx: 20, ry: 5, fill: c.accentDark }),
    el('rect', { x: 14, y: 38, width: 36, height: 8, rx: 4, fill: c.accent }),
    // Glass dome (opaque layered paper cut, no blur)
    cut('M16 38Q16 11 32 11T48 38Z', '#E8D9FF'),
    cut('M19 38Q19 15 32 15T45 38Z', '#3E2A66'),
    cut('M21 26Q22 18 28 16Q25 21 24 27Z', CREAM, { opacity: 0.6 }),
    // Floating lush hair sprout inside dome
    cut('M26 35Q24 25 32 21Q40 25 38 35Z', c.light),
    cut('M28 35Q28 27 32 23Q36 27 36 35Z', c.shine, { opacity: 0.65 }),
    sparkle(32, 19, 3.8, '#FFE08A'),
    sparkle(13, 19, 4.2, '#E58CC8'),
    sparkle(51, 21, 3.8, '#FFE08A'),
  ],
};

export function createHairIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg hair-graft-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('ellipse', { cx: 32, cy: 51.5, rx: gradeId === 'secret_lab' ? 18 : 23, ry: 3.4, fill: 'rgba(20,32,48,0.14)' }),
    el('g', { opacity: locked ? 0.45 : 1, stroke: 'none' }, (ICONS[gradeId] || ICONS.clinic_std)(gradeOf(gradeId))),
  ]);
}
