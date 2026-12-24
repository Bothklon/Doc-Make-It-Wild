/**
 * Face mask treatment art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Face layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218"), so they can sit in the same overlay svg.
 *
 *   MASK_PATCHES / createMaskPatch        areas to cover; all of them together make one mask sheet
 *   createMaskSpatula(grade)              spreading brush, origin (0,0) = where it touches
 *   createMaskDryGauge / setMaskDry       0..1 dryness bar over the bib with a green peel zone
 *   createMaskBrowScrap                   the brow that came off with the mask
 *   createMaskResultFaceSvg               glow / ok / fail (one brow gone)
 *   createMaskIconSvg(grade)              64x56 stock icon for the 6 supply grades
 */

import { createFaceSvg } from './face-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let clipSeq = 0;

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const c of [children].flat(3)) if (c) node.appendChild(c);
  return node;
}
const cut = (d, fill, more = {}) => el('path', { d, fill, stroke: 'none', ...more });

const SHADE = 'rgba(20,32,48,0.16)';
const CREAM = '#FFFDF8';
const OLIVE = '#4C5F1E';
const CORAL = '#DF745C';
const GOLD = '#F0BC4A';
const BROW_INK = '#14233C'; // same ink as the brows in face-svg.js

export const MASK_PATCHES = Object.freeze([
  { id: 'bridge', x: 144, y: 110, r: 7 },
  { id: 'nose', x: 144, y: 127, r: 8 },
  { id: 'cheek_l1', x: 110, y: 138, r: 11 },
  { id: 'cheek_l2', x: 125, y: 142, r: 11 },
  { id: 'cheek_r1', x: 178, y: 138, r: 11 },
  { id: 'cheek_r2', x: 163, y: 142, r: 11 },
  { id: 'jaw_l', x: 119, y: 158, r: 10 },
  { id: 'jaw_r', x: 169, y: 158, r: 10 },
  { id: 'chin', x: 144, y: 163, r: 9 },
]);

/** cream / dark / light = the mask itself, fleck = bits mixed into it */
const JARS = Object.freeze({
  counterfeit: { cream: '#D6C894', dark: '#AF9E68', light: '#EDE3BC', fleck: '#8E7D49' },
  grey_import: { cream: '#EDB4C6', dark: '#CB859D', light: '#FAD9E3', fleck: '#C06C8A' },
  economy_near_exp: { cream: '#CFDB98', dark: '#A7B567', light: '#E9F0C6', fleck: '#8C9A4C' },
  clinic_std: { cream: '#B4DA84', dark: '#87B154', light: '#DDF2BC', fleck: '#6C9A3C' },
  premium_vip: { cream: '#F6D06A', dark: '#D6A436', light: '#FFECB0', fleck: '#FFF8DC' },
  secret_lab: { cream: '#C3A0EE', dark: '#9672CB', light: '#E6D5FB', fleck: '#FF9ADB' },
});
const jarOf = (grade) => JARS[grade] || JARS.clinic_std;

/*
 * One mask, cut into cells. Every patch draws the same sheet through its own wavy cell, and
 * neighbouring cells overlap a little, so a finished face shows a single sheet without joints.
 * The outline clears brows (y<104), both eyes, glasses frames and the mouth on every head shape.
 */
const MOUTH = 'M144 142.500Q157 140.500 161 147Q161 158.500 144 160T127 147Q131 140.500 144 142.500Z';
const SHEET = `M144 97Q149.500 97 150 103Q149.500 112 150.500 118Q152.500 131 163 131.500Q176 132 183 125Q186.500 123.500 186 129Q184 139 178.500 147Q169 166.500 144 167.500T109.500 147Q104 139 102 129Q101.500 123.500 105 125Q112 132 125 131.500Q135.500 131 137.500 118Q138.500 112 138 103Q138.500 97 144 97Z${MOUTH}`;
const SHEET_TOP = `M144 98Q148.600 98 149 103Q148.500 112 149.500 118.500Q152 132.300 163 132.700Q176 133 183.300 126.500Q185 125.500 184.700 129Q182.800 138 177.300 145.500Q168 164 144 165T110.700 145.500Q105.200 138 103.300 129Q103 125.500 104.700 126.500Q112 133 125 132.700Q136 132.300 138.500 118.500Q139.500 112 139 103Q139.400 98 144 98Z${MOUTH}`;
const CELLS = Object.freeze({
  bridge: 'M128 92H160V117Q152 121 144 118T128 117Z',
  nose: 'M128 112Q136 116 144 114T160 112L156 126Q152 133 155.500 139L154 147H134L132.500 139Q136 133 132 126Z',
  cheek_l1: 'M96 116H113Q117 124 115.500 131T118 142T116 151L98 156Z',
  cheek_l2: 'M112 116H131L133 126Q137 133 133.500 139L135 147Q128 149 129 154Q122 152 115 151Q119 146 117 141T114.500 131Q116 124 112 116Z',
  cheek_r1: 'M192 116H175Q171 124 172.500 131T170 142T172 151L190 156Z',
  cheek_r2: 'M176 116H157L155 126Q151 133 154.500 139L153 147Q160 149 159 154Q166 152 173 151Q169 146 171 141T173.500 131Q172 124 176 116Z',
  jaw_l: 'M98 155L115.500 150Q122 151 130 153L134 157Q132 163 136 172H98Z',
  jaw_r: 'M190 155L172.500 150Q166 151 158 153L154 157Q156 163 152 172H190Z',
  chin: 'M133 156H155Q153 163 157 173H131Q135 163 133 156Z',
});
const BRUSHED = [
  // Brush sweeps from the nose out to the ears, then along the jaw
  'M107 131Q112 138.500 126 137.500Q114 142 106.500 134Z', 'M181 131Q176 138.500 162 137.500Q174 142 181.500 134Z',
  'M112.500 143.500Q116 147.500 123 147Q117 150.500 112.500 146.500Z', 'M175.500 143.500Q172 147.500 165 147Q171 150.500 175.500 146.500Z',
  'M119 153Q127 161.500 140 162Q126 164 117.500 155Z', 'M169 153Q161 161.500 148 162Q162 164 170.500 155Z',
  'M141.500 102Q143.500 100 145.500 102Q143.500 113 144 127Q140.500 116 141.500 102Z',
];
const FLECKS = 'M118 140h2v1.300h-2zM110 128h1.500v1.500h-1.500zM129.500 134h1.600v1.600h-1.600zM170 141.500h2v1.300h-2zM177 128.500h1.500v1.500h-1.500zM157 134h1.600v1.600h-1.600zM125 156h1.800v1.300h-1.800zM162 156.500h1.800v1.300h-1.800zM146 132h1.500v1.500h-1.500zM141 163h1.800v1.200h-1.800zM145.800 107h1.400v1.400h-1.400z';

/** Loose dab, for leftovers that are not part of the sheet */
function dab(id, x, y, r, index, c) {
  const at = `translate(${x} ${y}) rotate(${(index * 53) % 360}) scale(${(r / 10).toFixed(2)})`;
  const blob = 'M-14 1L-10 -5L-4 -4L1 -8L7 -4L14 -5L11 1L13 6L5 5L0 9L-5 5L-11 7Z';
  return el('g', { class: 'mask-patch', 'data-mask-patch': id, transform: at, stroke: 'none' }, [
    cut(blob, c.dark, { transform: 'translate(0.500 1.500)' }),
    cut(blob, c.cream),
    cut('M-9 0L-4 -2.500L1 -5.500L5 -2.500L0 -1.500L-5 1.500Z', c.light),
  ]);
}

/** One area of the mask. Fade in by raising the group's opacity. */
export function createMaskPatch({ id = 'patch', x = 0, y = 0, r = 9 } = {}, index = 0, grade = 'clinic_std') {
  const c = jarOf(grade);
  if (!CELLS[id]) return dab(id, x, y, r, index, c);
  clipSeq += 1;
  const clipId = `mask-cell-${clipSeq}`;
  return el('g', { class: 'mask-patch', 'data-mask-patch': id, stroke: 'none' }, [
    el('clipPath', { id: clipId }, [el('path', { d: CELLS[id] })]),
    el('g', { 'clip-path': `url(#${clipId})` }, [
      cut(SHEET, c.dark, { 'fill-rule': 'evenodd' }),
      cut(SHEET_TOP, c.cream, { 'fill-rule': 'evenodd' }),
      cut(BRUSHED.join(''), c.light, { opacity: 0.85 }),
      cut(FLECKS, c.fleck, { opacity: 0.7 }),
    ]),
  ]);
}

/** Soft mask brush. The loaded tip sits on (0,0), the handle leans away to the lower right. */
export function createMaskSpatula(grade = 'clinic_std') {
  const c = jarOf(grade);
  const head = 'M-8 -6.500Q-10.500 0 -8 6.500Q2 10 13 5.500L18 3V-3L13 -5.500Q2 -10 -8 -6.500Z';
  return el('g', { class: 'mask-spatula', stroke: 'none' }, [
    el('g', { transform: 'rotate(42)' }, [
      cut(`${head}M22 -3H54Q58 -3 58 0T54 3H22Z`, SHADE, { transform: 'translate(2.500 1.500)' }),
      cut(head, '#F7E3C4'),
      cut('M3 -7.600L13 -5.500L18 -3V-1.200Q9 -2.500 1 -2.200ZM2 2.400Q10 2.600 18 1.200V3L13 5.500L4 7.500Z', '#E3C195'),
      // Load of mask on the bristles
      cut('M-8 -6.500Q-10.500 0 -8 6.500Q-2 8.600 4 7.700Q8 4.500 4.500 2Q9 -1 5 -3.500Q7.500 -6 4.500 -7.700Q-2 -8.600 -8 -6.500Z', c.cream),
      cut('M-6.500 -4Q-1 -6.800 3 -5.500Q-2 -4.800 -6.500 -1.500Z', c.light),
      cut('M-8.800 3Q-3 6 4.500 5.600L4 7.700Q-2 8.600 -8 6.500Z', c.dark),
      // Ferrule and wooden handle
      el('rect', { x: 16.5, y: -4, width: 8, height: 8, rx: 1.6, fill: GOLD }),
      el('rect', { x: 19, y: -4, width: 1.6, height: 8, fill: '#C98F2A' }),
      cut('M24 -2.600Q40 -4.600 54 -3Q58 -2.600 58 0T54 3Q40 4.600 24 2.600Z', '#D98F66'),
      cut('M24 0.600Q40 1.600 57.800 0.800Q57.300 2.700 54 3Q40 4.600 24 2.600Z', '#B66B47'),
    ]),
  ]);
}

const DRY_X = 74;
const DRY_W = 126;

/** Bottom bar over the bib, same place as the laser gauge. green = [from, to]. */
export function createMaskDryGauge(green = [0.66, 0.82]) {
  const [a, b] = green;
  const zone = (from, to, fill, cls, y = 230.5, h = 9) => el('rect', { class: cls, x: DRY_X + DRY_W * from, y, width: DRY_W * (to - from), height: h, fill });
  const mid = DRY_X + DRY_W * ((a + b) / 2);
  return el('g', { class: 'mask-dry-gauge', stroke: 'none' }, [
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: SHADE, transform: 'translate(0 2)' }),
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: CREAM }),
    // Wet end
    cut('M66 228.500Q71.500 235 71 237.500Q70 241.500 66 241.500T61 237.500Q60.500 235 66 228.500Z', '#5BBBE0'),
    cut('M63 236.500Q63 239.500 66 240Q62.800 241 62.300 238Z', '#D8F2FA'),
    zone(0, 0.5, '#BFE2F0'),
    zone(0.5, a, '#F6DC94'),
    zone(b, 1, '#EE7F68'),
    // Too dry: cracks grow towards the end
    cut(`M${DRY_X + DRY_W * (b + 0.05)} 230.500l1.600 3.500l-1.300 2l1.800 3.500h1.200l-1.500-3.600l1.300-2l-1.800-3.400zM${DRY_X + DRY_W * 0.95} 230.500l-1.800 3l2.200 2.500l-2 3.500h1.400l2-3.600l-2.200-2.400l1.700-3z`, '#B4482F', { opacity: 0.6 }),
    // Peel zone stands a little taller than the bar
    zone(a, b, '#4FB06D', 'mask-dry-green', 228.5, 13),
    cut(`M${mid} 230.500l4.500 5h-2.800v4h-3.400v-4h-2.800z`, CREAM),
    // Dry end: cracked piece of mask
    cut('M206.500 230Q213 226.500 221 229.500Q224 235 221 240.500Q213 243 206.500 240Q204.500 235 206.500 230Z', '#D9A97E'),
    cut('M213 228L215.300 233L211.800 236L214.800 242H216.300L213.700 236.400L217.200 233.300L214.600 228ZM216.700 233L221.800 231.800V232.900L217 234.200Z', '#7A4B30'),
    el('g', { class: 'mask-dry-needle' }, [
      el('rect', { x: -4, y: 226, width: 8, height: 18, rx: 4, fill: OLIVE }),
      el('rect', { x: -1.6, y: 229, width: 3.2, height: 12, rx: 1.6, fill: '#F3F8D8' }),
    ]),
  ]);
}

export function setMaskDry(gauge, value) {
  const v = Math.max(0, Math.min(1, Number(value) || 0));
  gauge.querySelector('.mask-dry-needle').setAttribute('transform', `translate(${(DRY_X + DRY_W * v).toFixed(1)} 0)`);
}

/** Torn mask scrap with a curled corner and a brow stuck to it. */
export function createMaskBrowScrap(x = 0, y = 0, grade = 'clinic_std', rot = 14) {
  const c = jarOf(grade);
  const d = 'M-19 -7L-14 -10.500L-9 -8.500L-2 -12L5 -9.500L11 -12Q18 -11 19 -5L16.500 0L19.500 5L14 9.500L8 8L2 11.500L-5 9L-11 11.500L-18 7L-16 1Z';
  return el('g', { class: 'mask-brow-scrap', transform: `translate(${x} ${y}) rotate(${rot})`, stroke: 'none' }, [
    cut(d, SHADE, { transform: 'translate(1.500 3)' }),
    cut(d, c.dark),
    cut(d, c.cream, { transform: 'translate(0 -0.800) scale(0.940 0.920)' }),
    cut('M-13 -5Q-5 -9.500 3 -7.500Q-5 -7 -12 -2.500Z', c.light),
    // The lost brow: same ink as on the face, and wider than the scrap, so it reads as a brow and not as a mouth
    cut('M-22 2Q-20 -5.500 -9 -7.500Q6 -10 21 0Q24 2.400 22.500 4Q21 5 18 3.800Q5 -1.500 -7 -0.300Q-14 0.400 -18.500 4.500Q-22 6 -22 2Z', BROW_INK),
    // Curled corner
    cut('M19.500 5L14 9.500L11.500 4.500Q15.500 2.800 19.500 5Z', c.light),
  ]);
}

/** Result portrait. result: 'glow' | 'ok' | 'fail'. Fail = one brow left on the mask. */
export function createMaskResultFaceSvg(look = {}, { result = 'glow', compact = false } = {}) {
  if (result === 'fail') {
    const svg = createFaceSvg(look, { mode: 'result', mood: 'wild_fail', procedureMode: 'mask', compact });
    svg.appendChild(createMaskBrowScrap(177, 150, 'clinic_std', -26));
    return svg;
  }
  const beard = /beard/.test(String(look.facialMark || ''));
  const svg = createFaceSvg(look, { mode: 'result', mood: result === 'ok' ? 'ok' : 'glow', compact });
  if (result === 'ok') {
    // Star plaster covers the right cheek; crumbs of dry mask stay around the left edge
    [['c1', 109, 130, 3], ['c2', 113, 140, 4.6], ['c3', 121, beard ? 133 : 152, 3]]
      .forEach(([id, x, y, r], i) => svg.appendChild(createMaskPatch({ id: `leftover_${id}`, x, y, r }, i + 1)));
  } else {
    // Dewy skin: shine on both cheekbones and the nose tip, plus two water drops
    svg.appendChild(el('g', { class: 'mask-dew', stroke: 'none' }, [
      el('ellipse', { cx: 112.5, cy: 132, rx: 5, ry: 2.2, fill: CREAM, opacity: 0.85, transform: 'rotate(24 112.500 132)' }),
      el('ellipse', { cx: 175.5, cy: 132, rx: 5, ry: 2.2, fill: CREAM, opacity: 0.85, transform: 'rotate(-24 175.500 132)' }),
      el('circle', { cx: 119.5, cy: 135.8, r: 1.3, fill: CREAM, opacity: 0.85 }),
      el('circle', { cx: 168.5, cy: 135.8, r: 1.3, fill: CREAM, opacity: 0.85 }),
      el('circle', { cx: 143.2, cy: 127.5, r: 1.6, fill: CREAM, opacity: 0.7 }),
      beard ? null : cut('M138.500 163.500Q144 166 149.500 163.500Q144 161.800 138.500 163.500Z', CREAM, { opacity: 0.75 }),
      cut('M87 128Q92.500 135 91.500 138Q90.500 141.500 87 141.500T82.500 138Q81.500 135 87 128ZM210 114Q214 119 213.300 121.300Q212.500 124 210 124T206.700 121.300Q206 119 210 114Z', '#7CCBE6'),
      cut('M84.300 137Q84.600 139.800 87 140.200Q84 140.500 83.600 138ZM208 120.500Q208.300 122.600 210 123Q207.800 123 207.500 121.200Z', CREAM),
    ]));
  }
  return svg;
}

/** Packages differ in shape as well as colour, so the 6 grades read apart at 24-46px */
const PACKS = {
  // Reused food tub, label scribbled on tape
  counterfeit: (c) => [
    cut('M16 19Q18 11 26 13Q31 7 37 12Q46 10 48 19Z', c.dark),
    cut('M18 19Q20 13 27 15Q32 9.500 36 14Q44 12.500 46 19Z', c.cream),
    cut('M13 21H51L47 46Q46.500 49 43 49H21Q17.500 49 17 46Z', '#E8843C'),
    cut('M42 21H51L47 46Q46.500 49 43 49H37Q41 40 42 21Z', '#C9652A'),
    el('rect', { x: 11, y: 18, width: 42, height: 5, rx: 2.5, fill: '#F6B26B' }),
    cut('M18 29L45 27L46.500 38L19.500 40Z', '#FFF3D0'),
    cut('M22 32.500L27 31L30 34L34 30.500L38 33.500L42 31.500V33.500L38 36L34 33L30 36.500L27 33.500L22 35Z', '#8E4A24'),
  ],
  // Unlabelled tube with a luggage tag
  grey_import: (c) => [
    cut('M20 7H44L41 41H23Z', '#C6CED4'),
    cut('M36 7H44L41 41H34Z', '#A3AEB6'),
    el('rect', { x: 18.5, y: 5, width: 27, height: 5, rx: 1.2, fill: '#8B98A1' }),
    el('rect', { x: 24.5, y: 41, width: 15, height: 8, rx: 2, fill: '#5E6B75' }),
    cut('M23 18H42L41 29H24Z', c.cream),
    cut('M42 15Q51 16 50 24L48.500 24Q49 17.500 42 16.500Z', '#8E6A3C'),
    cut('M44 27L49.500 22L55 27V42H44Z', '#E9C98F'),
    el('circle', { cx: 49.5, cy: 27, r: 1.5, fill: '#8E6A3C' }),
    cut('M46.500 32H52.500V33.800H46.500ZM46.500 36H51V37.800H46.500Z', '#B08850'),
  ],
  // Real jar, dented, with a clock sticker
  economy_near_exp: (c) => [
    cut('M14 25H48L47 33L49 38L46 46Q45 49 41 49H21Q17 49 16 45Z', '#F2E6CE'),
    cut('M39 25H48L47 33L49 38L46 46Q45 49 41 49H35Q40 40 39 25Z', '#DCCAA6'),
    cut('M12 16Q12 13 15 13L46 11Q49 11 49.500 14L50.500 22L13 25Z', '#B9A67E'),
    cut('M12 18L50 15.500L50.300 18L12.300 20.500Z', '#D8C8A2'),
    cut('M19 33H31V43Q25 45 20 43Z', c.cream),
    el('circle', { cx: 43, cy: 37, r: 9.5, fill: CREAM }),
    el('circle', { cx: 43, cy: 37, r: 7.8, fill: CORAL }),
    cut('M42 31.500H44V36.500L47.800 38.700L46.800 40.400L42 37.700Z', CREAM),
  ],
  // Clean clinic jar with a cross
  clinic_std: (c) => [
    cut('M17 20Q17 12 25 13Q29 5 36 11Q45 10 47 20Z', c.dark),
    cut('M19 20Q19.500 14 26 15Q30 8 35.500 13Q43 12 45 20Z', c.cream),
    cut('M25 17Q28 12 32.500 13Q28.500 14.500 27 18Z', c.light),
    cut('M14 24H50L48.500 44Q48 49 43 49H21Q16 49 15.500 44Z', CREAM),
    cut('M41 24H50L48.500 44Q48 49 43 49H36Q41 41 41 24Z', '#DDE6CC'),
    el('rect', { x: 12, y: 19, width: 40, height: 6.5, rx: 3.2, fill: '#6F9A3A' }),
    cut('M28.800 28.500H34.200V33.300H39V38.700H34.200V43.500H28.800V38.700H24V33.300H28.800Z', '#6F9A3A'),
  ],
  // Footed glass jar, gold dome lid and star
  premium_vip: (c) => [
    el('circle', { cx: 32, cy: 7, r: 3.2, fill: '#FFE08A' }),
    cut('M14 21Q16 9 32 9T50 21Z', GOLD),
    cut('M37 9.400Q49 11 50 21H41Q41 14 37 9.400Z', '#C98F2A'),
    cut('M20 18Q22 12.500 29 11.500Q24 14 22.500 18.500Z', '#FFF1C2'),
    cut('M13 24H51Q51 43 38 44.500V46.500L43 49.500H21L26 46.500V44.500Q13 43 13 24Z', '#3F5A2A'),
    cut('M17 27H47Q46 40 32 41T17 27Z', c.cream),
    cut('M40 27H47Q46 38 36 40.600Q40 35 40 27Z', c.dark),
    el('rect', { x: 11, y: 20, width: 42, height: 5, rx: 2.5, fill: '#FFD662' }),
    cut('M32 26.500L34 31.500L39 33L34 34.800L32 40L30 34.800L25 33L30 31.500Z', CREAM),
  ],
  // Lab flask with glowing mask and bubbles
  secret_lab: (c) => [
    cut('M26 9H38V21L50 42Q53 49 45 49H19Q11 49 14 42L26 21Z', '#3A4468'),
    cut('M35 9H38V21L50 42Q53 49 45 49H38Q44 47 41 40L35 24Z', '#273050'),
    cut('M22.500 33Q27 29.500 32 33T41.500 33L47 43Q48.500 46.500 44.500 46.500H19.500Q15.500 46.500 17 43Z', c.cream),
    cut('M20 40Q24 37 28 39Q23.500 40.500 21 44Z', c.light),
    el('rect', { x: 23, y: 6, width: 18, height: 5, rx: 2.5, fill: '#E06BB8' }),
    el('circle', { cx: 30, cy: 26, r: 2, fill: '#FF9ADB' }),
    el('circle', { cx: 34.5, cy: 20.5, r: 1.6, fill: c.light }),
    cut('M35 36L36.500 39.500L40 41L36.500 42.500L35 46L33.500 42.500L30 41L33.500 39.500Z', '#FFE9F8'),
  ],
};

/** 64x56 stock icon, same frame as createSupplyBoxSvg. */
export function createMaskIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg mask-jar-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('ellipse', { cx: 33, cy: 50, rx: 21, ry: 3.6, fill: 'rgba(20,32,48,0.14)' }),
    el('g', { opacity: locked ? 0.45 : 1, stroke: 'none' }, (PACKS[gradeId] || PACKS.clinic_std)(jarOf(gradeId))),
  ]);
}
