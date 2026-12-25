/**
 * Lip sculpting / cupid's bow art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Overlay layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218", mouth at cx=144, cy=146..154).
 *
 *   createLipOverlay(grade)                  dashed cupid guide + layered lips + sparkle/tick + duck overpump
 *   setLipLevel(overlay, value)              0..1 level: empty / thin / cupid+tick (0.53..0.80) / duck (>0.80)
 *   createLipResultFaceSvg(client, out, gr)  Before/After result portrait ('glow' | 'ok' | 'fail')
 *   createLipIconSvg(grade, opts)            64x56 stock icon for the 6 filler grades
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

/** Per-grade lip filler palettes for sculpted lips, gloss highlights, guides, and overpumped duck lips. */
const GRADES = Object.freeze({
  counterfeit: {
    lip: '#E24E7E',
    dark: '#AD2B58',
    light: '#FF8AB0',
    shine: '#FFE0EC',
    guide: '#C8783A',
    accent: '#E8843C',
    accentDark: '#B85E20',
    duck: '#EE5288',
    duckDark: '#B42A5E',
    duckShine: '#FFD2E4',
    sparkle: null,
  },
  grey_import: {
    lip: '#BA5678',
    dark: '#883654',
    light: '#E088A6',
    shine: '#F8DAE4',
    guide: '#C76D8E',
    accent: '#E58CAA',
    accentDark: '#B95F7F',
    duck: '#C85E84',
    duckDark: '#8F3858',
    duckShine: '#F2C4D6',
    sparkle: null,
  },
  economy_near_exp: {
    lip: '#CA6558',
    dark: '#994238',
    light: '#E89386',
    shine: '#FCE2DC',
    guide: '#DF745C',
    accent: '#DF745C',
    accentDark: '#B34F3A',
    duck: '#D86C5E',
    duckDark: '#A3453A',
    duckShine: '#F8CEC6',
    sparkle: null,
  },
  clinic_std: {
    lip: '#DC5B74',
    dark: '#A83B52',
    light: '#F592A5',
    shine: '#FFF8F6',
    guide: '#3F8EA8',
    accent: '#4FA9C4',
    accentDark: '#2F7F99',
    duck: '#E8647E',
    duckDark: '#B03D56',
    duckShine: '#FFE8EE',
    sparkle: null,
  },
  premium_vip: {
    lip: '#D63E66',
    dark: '#992244',
    light: '#F67D9E',
    shine: '#FFE8AD',
    guide: '#C98F2A',
    accent: '#E9AC35',
    accentDark: '#B57A18',
    duck: '#E24A74',
    duckDark: '#A3274B',
    duckShine: '#FFE5B4',
    sparkle: '#FFD662',
  },
  secret_lab: {
    lip: '#BA468E',
    dark: '#802662',
    light: '#E88AC6',
    shine: '#FFF0FA',
    guide: '#8C68C6',
    accent: '#8C68C6',
    accentDark: '#5F4394',
    duck: '#CA509E',
    duckDark: '#8A2B6B',
    duckShine: '#F8D8F2',
    sparkle: '#FFE08A',
  },
});

const gradeOf = (grade) => GRADES[grade] || GRADES.clinic_std;
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

/**
 * Local lip geometry centered at (0, 0) -> placed at translate(144 150) over createFaceSvg.
 * Upper cupid's bow sits around y=-7..+1, lower lip cushion around y=0..+9.
 */
const MOUTH_AT = 'translate(144 150)';

function buildCupidLips(c, glossy = true) {
  return [
    // Soft cut-paper shadow beneath lower lip
    cut('M-16.5 0.5Q-9 -7.2 -3.2 -4.2Q0 -2.6 3.2 -4.2Q9 -7.2 16.5 0.5Q12.5 9.8 0 10Q-12.5 9.8 -16.5 0.5Z', SHADE, { transform: 'translate(0 2)' }),
    // Lower lip outer cushion
    cut('M-15.5 0.4Q-8 2.2 0 2.2Q8 2.2 15.5 0.4Q12.4 9.5 0 9.8Q-12.4 9.5 -15.5 0.4Z', c.dark),
    cut('M-13.8 1Q-7.2 2.4 0 2.4Q7.2 2.4 13.8 1Q10.8 8.2 0 8.5Q-10.8 8.2 -13.8 1Z', c.lip),
    // Upper cupid's bow M-arch
    cut('M-16.5 0.5Q-9.2 -7.4 -3.2 -4.2Q0 -2.4 3.2 -4.2Q9.2 -7.4 16.5 0.5Q8.8 2.5 0 1.4Q-8.8 2.5 -16.5 0.5Z', c.dark),
    cut('M-14.8 0.2Q-8.6 -6 -3.1 -3.3Q0 -1.7 3.1 -3.3Q8.6 -6 14.8 0.2Q8.2 1.8 0 0.9Q-8.2 1.8 -14.8 0.2Z', c.lip),
    // Soft highlight ridge on upper bow
    cut('M-7.5 -2.2Q-4.5 -4.2 -1.8 -2.4Q-4.4 -2.2 -7.5 -2.2Z', c.light, { opacity: 0.78 }),
    cut('M7.5 -2.2Q4.5 -4.2 1.8 -2.4Q4.4 -2.2 7.5 -2.2Z', c.light, { opacity: 0.78 }),
    // Plump lower-lip gloss pill
    glossy ? el('ellipse', { cx: -3.2, cy: 5.2, rx: 4.4, ry: 1.5, fill: c.shine, opacity: 0.82, stroke: 'none' }) : null,
    glossy ? el('circle', { cx: 4.2, cy: 5.2, r: 1.4, fill: c.shine, opacity: 0.76, stroke: 'none' }) : null,
  ];
}

function buildDuckLips(c, includeBadge = true) {
  return [
    // Heavy comic drop shadow
    cut('M-25 0Q-23 -13 -8 -12.5Q0 -10.5 8 -12.5Q23 -13 25 0Q24.5 14.5 0 15.2Q-24.5 14.5 -25 0Z', SHADE, { transform: 'translate(1.2 2.8)' }),
    // Oversized sausage lower lip
    cut('M-24 0.5Q-12 3.5 0 3.5Q12 3.5 24 0.5Q23.5 14.5 0 15.2Q-23.5 14.5 -24 0.5Z', c.duckDark),
    cut('M-21.8 1.5Q-11 4 0 4Q11 4 21.8 1.5Q21 12.6 0 13.2Q-21 12.6 -21.8 1.5Z', c.duck),
    // Oversized sausage upper lip jutting outward
    cut('M-25 0Q-22 -13.2 -7.5 -12.4Q0 -9.8 7.5 -12.4Q22 -13.2 25 0Q14 4.2 0 2.8Q-14 4.2 -25 0Z', c.duckDark),
    cut('M-22.8 -0.4Q-19.8 -11 -7.2 -10.4Q0 -8 7.2 -10.4Q19.8 -11 22.8 -0.4Q12.6 3 0 1.8Q-12.6 3 -22.8 -0.4Z', c.duck),
    // Center pout seam
    cut('M-16 0.8Q0 3.2 16 0.8Q0 5.2 -16 0.8Z', c.duckDark, { opacity: 0.7 }),
    // Big glossy balloon shine strips
    cut('M-15.5 -6.2Q-8.5 -9.5 -2.5 -6.5Q-8.2 -5.8 -14.5 -4.4Z', c.duckShine, { opacity: 0.78 }),
    cut('M15.5 -6.2Q8.5 -9.5 2.5 -6.5Q8.2 -5.8 14.5 -4.4Z', c.duckShine, { opacity: 0.72 }),
    el('ellipse', { cx: -6, cy: 8.2, rx: 7.4, ry: 2.4, fill: c.duckShine, opacity: 0.78, stroke: 'none' }),
    el('ellipse', { cx: 8.2, cy: 8.2, rx: 3.4, ry: 1.8, fill: CREAM, opacity: 0.52, stroke: 'none' }),
    // Comical orange/coral warning badge (no blood, no scary needle)
    includeBadge ? el('g', { transform: 'translate(22 -12)' }, [
      el('circle', { cx: 0.6, cy: 1, r: 5.2, fill: SHADE, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 5.2, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 4.1, fill: CORAL, stroke: 'none' }),
      el('rect', { x: -0.85, y: -2.5, width: 1.7, height: 3.2, rx: 0.85, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 0, cy: 2.2, r: 0.95, fill: CREAM, stroke: 'none' }),
    ]) : null,
  ];
}

/**
 * Overlay group sitting directly over createFaceSvg (viewBox="44 36 200 218").
 * Contains dashed cupid's bow guide, layered thin/cupid lips, sparkle+tick group, and duck-lip overpump group.
 */
export function createLipOverlay(grade = 'clinic_std') {
  const c = gradeOf(grade);
  return el('g', {
    class: 'lip-overlay',
    'data-grade': grade,
    'data-level': '0.00',
    'data-state': 'empty',
  }, [
    // Dashed cupid's bow target guide
    el('g', { class: 'lip-guide', 'data-guide': 'cupid', transform: MOUTH_AT }, [
      cut('M-16.5 0.5Q-9.2 -7.4 -3.2 -4.2Q0 -2.4 3.2 -4.2Q9.2 -7.4 16.5 0.5Q12.4 9.6 0 9.8Q-12.4 9.6 -16.5 0.5Z', CREAM, { opacity: 0.48 }),
      el('path', {
        d: 'M-16.2 0.4Q-9 -7 -3.1 -4Q0 -2.2 3.1 -4Q9 -7 16.2 0.4Q12.2 9.2 0 9.4Q-12.2 9.2 -16.2 0.4Z',
        fill: 'none',
        stroke: c.guide,
        'stroke-width': 1.8,
        'stroke-dasharray': '4 3',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    ]),

    // Stage 1: thin budding lips (0.15..0.52)
    el('g', { class: 'lip-stage lip-thin', 'data-part': 'thin', visibility: 'hidden', transform: MOUTH_AT }, [
      cut('M-12.5 0.2Q-6.8 -4.4 -2.4 -2.5Q0 -1.3 2.4 -2.5Q6.8 -4.4 12.5 0.2Q9.6 5.6 0 5.8Q-9.6 5.6 -12.5 0.2Z', c.lip),
      cut('M-9.2 0.5Q0 1.4 9.2 0.5Q0 2.5 -9.2 0.5Z', c.dark, { opacity: 0.55 }),
      el('ellipse', { cx: -2.2, cy: 3.1, rx: 3, ry: 1, fill: c.shine, opacity: 0.65, stroke: 'none' }),
    ]),

    // Stage 2: sculpted juicy Korean cupid's bow lips (0.53..0.80 green zone)
    el('g', { class: 'lip-stage lip-cupid', 'data-part': 'cupid', visibility: 'hidden', transform: MOUTH_AT }, buildCupidLips(c, true)),

    // Green-zone checkmark + star sparkles (0.53..0.80)
    el('g', { class: 'lip-sparkle-group', 'data-part': 'sparkle', visibility: 'hidden', transform: MOUTH_AT }, [
      sparkle(-22, -4, 4.4, c.sparkle || GOLD_LIGHT),
      sparkle(21, 5, 3.6, CREAM),
      sparkle(0, -11, 3.4, c.sparkle || GOLD_LIGHT),
      el('g', { 'data-part': 'tick', transform: 'translate(20 -9.5)' }, [
        el('circle', { cx: 0.6, cy: 1, r: 5.2, fill: SHADE, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0, r: 5.2, fill: CREAM, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0, r: 4.2, fill: GREEN, stroke: 'none' }),
        cut('M-2.5 -0.1l1-1l1.2 1.2l2.2-2.4l1 1l-3.2 3.5Z', CREAM),
      ]),
    ]),

    // Stage 3: comical mega-plump duck / sausage lips (>0.80)
    el('g', { class: 'lip-stage lip-duck', 'data-part': 'duck', visibility: 'hidden', transform: MOUTH_AT }, buildDuckLips(c, true)),
  ]);
}

/**
 * Updates lip shape/stage from 0..1:
 *   0..0.14    -> empty
 *   0.15..0.52 -> thin
 *   0.53..0.80 -> cupid (green zone + green tick + star sparkles)
 *   >0.80      -> duck (oversized comical duck/sausage lips + coral warning badge)
 */
export function setLipLevel(overlay, value) {
  if (!overlay) return;
  const v = clamp01(value);
  overlay.setAttribute('data-level', v.toFixed(2));

  const guide = overlay.querySelector('[data-guide="cupid"]');
  const part = (name) => overlay.querySelector(`[data-part="${name}"]`);
  const show = (name, on) => {
    const node = part(name);
    if (node) node.setAttribute('visibility', on ? 'visible' : 'hidden');
  };

  if (v < 0.15) {
    overlay.setAttribute('data-state', 'empty');
    show('thin', false);
    show('cupid', false);
    show('sparkle', false);
    show('duck', false);
    if (guide) guide.setAttribute('opacity', '1');
    return;
  }

  if (v <= 0.52) {
    overlay.setAttribute('data-state', 'thin');
    show('thin', true);
    show('cupid', false);
    show('sparkle', false);
    show('duck', false);
    const thinNode = part('thin');
    if (thinNode) {
      const ratio = (v - 0.15) / 0.37;
      thinNode.setAttribute('opacity', (0.45 + ratio * 0.55).toFixed(2));
      thinNode.setAttribute('transform', `${MOUTH_AT} scale(${(0.84 + ratio * 0.24).toFixed(2)} ${(0.78 + ratio * 0.34).toFixed(2)})`);
    }
    if (guide) guide.setAttribute('opacity', '0.78');
    return;
  }

  if (v <= 0.8) {
    overlay.setAttribute('data-state', 'cupid');
    show('thin', false);
    show('cupid', true);
    show('sparkle', true);
    show('duck', false);
    const cupidNode = part('cupid');
    if (cupidNode) {
      const ratio = (v - 0.53) / 0.27;
      cupidNode.setAttribute('transform', `${MOUTH_AT} scale(${(0.96 + ratio * 0.12).toFixed(2)} ${(0.95 + ratio * 0.16).toFixed(2)})`);
    }
    if (guide) guide.setAttribute('opacity', '0.22');
    return;
  }

  // >0.80: comical duck / sausage lips!
  overlay.setAttribute('data-state', 'duck');
  show('thin', false);
  show('cupid', false);
  show('sparkle', false);
  show('duck', true);
  const duckNode = part('duck');
  if (duckNode) {
    const extra = Math.min(1, (v - 0.8) / 0.2);
    duckNode.setAttribute('transform', `${MOUTH_AT} scale(${(1 + extra * 0.1).toFixed(2)} ${(1 + extra * 0.14).toFixed(2)})`);
  }
  if (guide) guide.setAttribute('opacity', '0');
}

/**
 * Result portrait for lip sculpting Before/After.
 * Accepts either (client, outcome, grade) or (look, { outcome | result, grade, compact }).
 * outcome: 'glow' | 'ok' | 'fail'
 */
export function createLipResultFaceSvg(client = {}, outcome = 'glow', grade = 'clinic_std') {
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
    svg.setAttribute('data-defect', 'lip_duck');

    const failG = el('g', { class: 'lip-result-overlay lip-result-fail', stroke: 'none' }, [
      el('g', { transform: 'translate(144 151) scale(1.06 1.08)' }, buildDuckLips(c, false)),
    ]);
    svg.appendChild(failG);
    return svg;
  }

  const good = res !== 'ok';
  const svg = createFaceSvg(look, { mode: 'result', mood: good ? 'glow' : 'ok', compact });

  const overlay = el('g', { class: `lip-result-overlay lip-result-${good ? 'glow' : 'ok'}`, stroke: 'none' }, [
    el('g', { transform: good ? 'translate(144 150) scale(1.04)' : 'translate(144 150) scale(0.92)' }, buildCupidLips(c, good)),
    good ? [
      sparkle(114, 146, 5.4, c.sparkle || GOLD_LIGHT),
      sparkle(174, 146, 5.4, c.sparkle || GOLD_LIGHT),
      sparkle(144, 134, 4.2, CREAM),
    ] : null,
  ]);
  svg.appendChild(overlay);
  return svg;
}

/** Mini cupid-bow emblem reused on supply labels. */
function miniLip(cx, cy, s, fill) {
  return cut(
    'M-8 0Q-4.5 -4 -1.6 -2.2Q0 -1.2 1.6 -2.2Q4.5 -4 8 0Q6 4.8 0 5Q-6 4.8 -8 0Z',
    fill,
    { transform: `translate(${cx} ${cy}) scale(${s})` },
  );
}

/** 64x56 stock icons for lip filler / gloss supplies. Distinct silhouettes for all 6 grades, no sharp needles. */
const ICONS = {
  // Sketchy unmarked plastic squeeze tube wrapped in orange warning tape
  counterfeit: (c) => [
    el('g', { transform: 'translate(31 28) rotate(-18)' }, [
      cut('M-11 -16H11L8 12H-8Z', '#D4DAE2'),
      cut('M-11 -16H7L5 12H-8Z', '#E8EDF2'),
      el('rect', { x: -12, y: -19, width: 24, height: 4.5, rx: 1.5, fill: c.dark }),
      el('rect', { x: -5, y: 12, width: 10, height: 6.5, rx: 2, fill: c.accentDark }),
      // Orange tape wrap across middle
      el('rect', { x: -10.5, y: -6, width: 21, height: 10, rx: 1.5, fill: c.accent }),
      miniLip(0, -1, 0.72, CREAM),
    ]),
    // Tiny leaked gloss drop
    cut('M48 39Q52 44 48 48Q44 44 48 39Z', c.lip),
  ],

  // Smuggled lip-plumper ampoule inside a carrier pouch with yellow luggage tag
  grey_import: (c) => [
    cut('M12 16H46L50 50H8Z', '#9BA7B0'),
    cut('M12 16H43L45 50H8Z', '#CFD8DE'),
    el('rect', { x: 12, y: 15, width: 31, height: 4.5, rx: 1.5, fill: c.accent }),
    // Lip gloss bottle inside clear pouch window
    el('rect', { x: 15, y: 23, width: 25, height: 21, rx: 3, fill: CREAM }),
    el('rect', { x: 22.5, y: 27, width: 10, height: 14, rx: 3, fill: c.lip }),
    el('rect', { x: 24, y: 23.5, width: 7, height: 4.5, rx: 1.2, fill: c.dark }),
    miniLip(27.5, 34.5, 0.58, c.shine),
    // Hanging yellow luggage tag
    cut('M44 25L56 30V46H44V30Z', '#E8B24E', { transform: 'rotate(-8 50 36)' }),
    cut('M47 34H53V36.2H47ZM47 38.5H53V40.5H47Z', '#8C5B1C', { transform: 'rotate(-8 50 36)' }),
  ],

  // Near-expiry lip-plumper bottle + bold coral countdown clock badge
  economy_near_exp: (c) => [
    el('rect', { x: 13, y: 20, width: 24, height: 28, rx: 6, fill: c.dark }),
    el('rect', { x: 13, y: 20, width: 20, height: 28, rx: 6, fill: c.lip }),
    el('rect', { x: 18.5, y: 10.5, width: 13, height: 10.5, rx: 3, fill: '#F7D7CE' }),
    el('rect', { x: 16, y: 27, width: 16, height: 12, rx: 2.2, fill: CREAM }),
    miniLip(24, 33, 0.72, c.lip),
    // Countdown clock badge
    el('circle', { cx: 47, cy: 33, r: 11.5, fill: c.accent }),
    el('circle', { cx: 47, cy: 33, r: 8.8, fill: CREAM }),
    cut('M45.8 26.5H48.2V32.5L52 35L50.7 37L45.8 33.8Z', c.accentDark),
  ],

  // Clean clinical lip-serum bottle + rounded soft-tip gloss applicator wand
  clinic_std: (c) => [
    el('rect', { x: 12, y: 21, width: 26, height: 28, rx: 6, fill: c.accentDark }),
    el('rect', { x: 12, y: 21, width: 22, height: 28, rx: 6, fill: c.accent }),
    el('rect', { x: 18, y: 11.5, width: 14, height: 10.5, rx: 3, fill: CREAM }),
    el('rect', { x: 15.5, y: 27, width: 17, height: 14, rx: 2.5, fill: CREAM }),
    miniLip(24, 34, 0.78, c.lip),
    // Blunt soft-tip lip applicator wand beside bottle (no sharp needle)
    el('g', { transform: 'translate(47 28) rotate(12)' }, [
      el('rect', { x: -3.2, y: -15, width: 6.4, height: 26, rx: 3.2, fill: c.accentDark }),
      el('rect', { x: -2.4, y: -15, width: 4.8, height: 22, rx: 2.4, fill: CREAM }),
      el('ellipse', { cx: 0, cy: 13.5, rx: 3.4, ry: 5, fill: c.lip }),
      el('ellipse', { cx: -1, cy: 12.5, rx: 1, ry: 2, fill: c.shine }),
    ]),
  ],

  // Golden VIP faceted lip-elixir bottle with golden crown cap & sparkle
  premium_vip: (c) => [
    cut('M14 25H50L47 49H17Z', c.accentDark),
    cut('M14 25H46L44 49H17Z', '#FFD662'),
    el('rect', { x: 19, y: 30, width: 24, height: 14, rx: 3.5, fill: '#5E1A36' }),
    miniLip(31, 37, 0.92, '#FF96B8'),
    // Golden crown cap
    cut('M20 22L18 9L26 14.5L32 6L38 14.5L46 9L44 22Z', c.accentDark),
    cut('M20 20L18 8L26 13.5L32 5.5L38 13.5L46 8L44 20Z', '#FFD662'),
    cut('M20.5 17.5H43.5V20H20.5Z', CREAM),
    sparkle(52, 14, 4.2, '#FFE08A'),
  ],

  // Secret lab cosmic crystal lip-elixir pod with floating orbital ring & golden sparkles
  secret_lab: (c) => [
    el('ellipse', { cx: 32, cy: 46, rx: 18, ry: 4.6, fill: c.accentDark }),
    cut('M18 32L32 10L46 32L32 47Z', c.accent),
    cut('M21 32L32 14L43 32L32 44Z', '#4A1E5A'),
    miniLip(32, 31, 0.92, '#FF96D6'),
    el('ellipse', { cx: 32, cy: 31, rx: 22, ry: 5.5, fill: 'none', stroke: '#FF84C6', 'stroke-width': 2.2, transform: 'rotate(-14 32 31)' }),
    sparkle(32, 19, 3.8, '#FFE08A'),
    sparkle(13, 19, 4.2, '#FF84C6'),
    sparkle(51, 22, 3.8, '#FFE08A'),
  ],
};

export function createLipIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg lip-filler-svg supply-${gradeId}`,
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
