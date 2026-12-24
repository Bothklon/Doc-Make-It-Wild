/**
 * Teeth whitening art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Overlay layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218"), so they can sit in the same overlay svg.
 *
 *   WHITEN_TEETH / createWhitenMouth      big open smile over the lower face, one group per tooth
 *   setToothShade / setToothDone          0..1 shade of one tooth, and the tick under a finished one
 *   createWhitenLamp(grade)               light pen, origin (0,0) = the lit spot on the tooth
 *   createWhitenGauge / setWhitenShade    0..1 shade bar over the bib with a green stop zone
 *   createWhitenFlash                     blinding light when a tooth was lit for too long
 *   createWhitenResultFaceSvg             glow / ok / fail (teeth that light up the room)
 *   createWhitenIconSvg(grade)            64x56 stock icon for the 6 supply grades
 */

import { createFaceSvg } from './face-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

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
const CORAL = '#DF745C';
const GOLD = '#F0BC4A';
const ESPRESSO = '#4A2E22';
const FOLD = '#8A3A2C';

/** (x, y) = middle of the visible tooth */
export const WHITEN_TEETH = Object.freeze([
  { id: 't1', x: 87.5, y: 170, w: 20, h: 27 },
  { id: 't2', x: 108.5, y: 172, w: 21, h: 31 },
  { id: 't3', x: 131.5, y: 174, w: 24, h: 36 },
  { id: 't4', x: 156.5, y: 174, w: 24, h: 36 },
  { id: 't5', x: 179.5, y: 172, w: 21, h: 31 },
  { id: 't6', x: 200.5, y: 170, w: 20, h: 27 },
]);

const STOPS = [[0, [196, 138, 58]], [0.35, [226, 184, 104]], [0.62, [244, 224, 174]], [0.78, [255, 252, 242]], [1, [232, 250, 255]]];
/** Coffee brown at 0, clean white at the green zone, cold white at 1 */
export function toothColor(shade) {
  const v = Math.max(0, Math.min(1, Number(shade) || 0));
  const i = Math.max(1, STOPS.findIndex(([at]) => v <= at));
  const [a, from] = STOPS[i - 1];
  const [b, to] = STOPS[i];
  const k = (v - a) / (b - a);
  return `rgb(${from.map((c, n) => Math.round(c + (to[n] - c) * k)).join(',')})`;
}

const toothPath = ({ x, y, w, h }) => {
  const l = x - w / 2;
  const r = x + w / 2;
  const t = y - h / 2;
  const b = y + h / 2;
  return `M${l + 1.5} ${t}H${r - 1.5}Q${r + 0.6} ${y} ${r - 1} ${b - 6}Q${r - 2} ${b} ${x} ${b}T${l + 1} ${b - 6}Q${l - 0.6} ${y} ${l + 1.5} ${t}Z`;
};

/** Open smile held by two clear clips. Teeth are found by data-tooth. */
export function createWhitenMouth() {
  const teeth = WHITEN_TEETH.map((t) => el('g', { 'data-tooth': t.id }, [
    cut(toothPath(t), '#7E2C38', { transform: 'translate(0.8 1.8)', opacity: 0.45 }),
    cut(toothPath(t), toothColor(0), { 'data-part': 'enamel' }),
    cut(`M${t.x - t.w * 0.3} ${t.y - 4}Q${t.x - t.w * 0.34} ${t.y + 5} ${t.x - t.w * 0.22} ${t.y + 9}Q${t.x - t.w * 0.12} ${t.y + 3} ${t.x - t.w * 0.16} ${t.y - 5}Z`, CREAM, { opacity: 0.45 }),
    el('g', { 'data-part': 'tick', visibility: 'hidden' }, [
      el('circle', { cx: t.x, cy: t.y + t.h / 2 + 8, r: 5.2, fill: '#4FB06D' }),
      cut(`M${t.x - 3} ${t.y + t.h / 2 + 7.6}l1.2-1.2l1.4 1.5l2.8-3l1.2 1.2l-4 4.2Z`, CREAM),
    ]),
  ]));
  // Clear cheek opener: two small paper clips at the corners of the smile
  const clip = (flip) => el('g', flip ? { transform: 'translate(288 0) scale(-1 1)' } : {}, [
    cut('M71 151Q57 151 57 168T71 187L77 181Q67 178 67 168.5T77 157Z', SHADE, { transform: 'translate(0 2)' }),
    cut('M71 150Q57 150 57 167T71 186L77 180Q67 177 67 167.5T77 156Z', '#A9DDEB'),
    cut('M69.5 153Q60 154 60 167T67 181Q62.5 176 63 167T69.5 153Z', '#E6F8FC'),
  ]);
  return el('g', { class: 'whiten-mouth', stroke: 'none' }, [
    // Stretched skin: see-through warm folds, so they suit every skin tone
    cut('M96 146Q92 137 99 127Q102 126 102.5 128Q98 137 101 144ZM192 146Q196 137 189 127Q186 126 185.5 128Q190 137 187 144Z', FOLD, { opacity: 0.24 }),
    cut('M141 136.5Q144 138 147 136.5L149 142Q144 145 139 142Z', FOLD, { opacity: 0.2 }),
    cut('M66 166Q74 218 144 218T222 166Q216 222 144 222T66 166Z', FOLD, { opacity: 0.24 }),
    // Lips, lit from the upper left
    cut('M65 165Q70 143 108 142Q131 141 144 147Q157 141 180 142Q218 143 223 165Q212 216 144 216T65 165Z', '#D96B6E'),
    cut('M72 157Q82 145.5 108 145Q130 144.5 144 150Q158 144.5 180 145Q206 145.5 216 157Q202 149.5 180 149Q158 148.5 144 153.5Q130 148.5 108 149Q86 149.5 72 157Z', '#EE9A94'),
    cut('M111 211Q128 214 146 213Q160 212.5 168 210Q160 208.5 144 209Q124 209.5 111 211Z', '#F3B0A8'),
    cut('M73 166Q76 150.5 108 150.5Q130 151 144 156Q158 151 180 150.5Q212 150.5 215 166Q206 207 144 207.5T73 166Z', '#6E2430'),
    cut('M97 199Q108 184 129 187Q144 191 159 187Q180 184 191 199Q174 207.5 144 207.5T97 199Z', '#E98085'),
    cut('M104 196Q112 188.5 126 189.5Q116 192 110 198Q105 199 104 196Z', '#F5A9A6'),
    cut('M143 191Q144.6 198 144 206Q142.6 198 143 191Z', '#C95E67'),
    teeth,
    // Gum scallops over the top of the teeth
    cut('M75 163Q79 150.5 108 150.5Q130 151 144 156Q158 151 180 150.5Q209 150.5 213 163Q207 158.5 200.5 159Q194 155.5 190 160Q179 153 168.5 160Q156 152.5 144.5 161Q132 152.5 119.5 160Q109 153 98 160Q94 155.5 87.5 159Q81 158.5 75 163Z', '#F2A0A0'),
    cut('M80 156.5Q90 152 108 152Q128 152.3 142 157Q128 155 108 154.5Q92 154 80 156.5Z', '#FAC4BE'),
    clip(false),
    clip(true),
  ]);
}

const partOf = (mouth, id, part) => mouth.querySelector(`[data-tooth="${id}"] [data-part="${part}"]`);
export function setToothShade(mouth, id, shade) {
  partOf(mouth, id, 'enamel').setAttribute('fill', toothColor(shade));
}
export function setToothDone(mouth, id, done = true) {
  partOf(mouth, id, 'tick').setAttribute('visibility', done ? 'visible' : 'hidden');
}

/** dark / body / light = the pack, gel = what is inside */
const GELS = Object.freeze({
  counterfeit: { body: '#E8843C', dark: '#C9652A', light: '#F6B26B', gel: '#E9E0C2' },
  grey_import: { body: '#C6CED4', dark: '#8B98A1', light: '#E4EAEE', gel: '#EDB4C6' },
  economy_near_exp: { body: '#8FC3B4', dark: '#64998A', light: '#C3E2D8', gel: '#D6ECE4' },
  clinic_std: { body: '#4FA9C4', dark: '#34819A', light: '#9BD6E6', gel: '#D8F2FA' },
  premium_vip: { body: '#F0BC4A', dark: '#C98F2A', light: '#FFE08A', gel: '#FFF6DC' },
  secret_lab: { body: '#8C68C6', dark: '#5F4394', light: '#C9AEF0', gel: '#F3D9FF' },
});
const gelOf = (grade) => GELS[grade] || GELS.clinic_std;

/** Light pen. Its cone ends on (0,0); the body leans away to the lower right, clear of the tooth. */
export function createWhitenLamp(grade = 'clinic_std') {
  const c = gelOf(grade);
  return el('g', { class: 'whiten-lamp', stroke: 'none' }, [
    // Light sits around the tooth, so its colour stays readable while it whitens
    el('g', { 'data-part': 'beam', visibility: 'hidden' }, [
      el('circle', { cx: 0, cy: 0, r: 18, fill: '#9BE4FF', opacity: 0.3 }),
      cut('M-7 7L7 -7L34 25L25 34Z', '#D8F6FF', { opacity: 0.5 }),
    ]),
    el('g', { transform: 'translate(29 29) rotate(45)' }, [
      cut('M0 -8H14L18 -6.5H44Q54 -6 54 0T44 6.5H18L14 8H0Z', SHADE, { transform: 'translate(3 2)' }),
      // Lit rim, collar, grip, tail
      cut('M1 -9Q-3 0 1 9H8V-9Z', '#EAFBFF'),
      cut('M4.5 -9H9L18 -6.5V6.5L9 9H4.5Z', c.dark),
      cut('M6 -7.5H9.5L18 -5V-2.5L6 -4.5Z', c.light),
      cut('M18 -6.5H44Q54 -6 54 0T44 6.5H18Z', c.body),
      cut('M18 2H53.6Q51.5 6.2 44 6.5H18Z', c.dark, { opacity: 0.55 }),
      cut('M20 -5H43Q48 -4.8 50 -2.8H20Z', c.light),
      cut('M40 -6.5H43V6.5H40Z', CREAM),
      el('circle', { cx: 28, cy: 0.5, r: 3.3, fill: c.dark }),
      el('circle', { cx: 28, cy: 0, r: 2.5, fill: CREAM }),
    ]),
  ]);
}
export function setLampLit(lamp, lit) {
  lamp.querySelector('[data-part="beam"]').setAttribute('visibility', lit ? 'visible' : 'hidden');
}

const BAR_X = 78;
const BAR_W = 120;

/** Bottom bar over the bib, same place as the other gauges. green = [from, to]. */
export function createWhitenGauge(green = [0.66, 0.84]) {
  const [a, b] = green;
  const zone = (from, to, fill, y = 230.5, h = 9) => el('rect', { x: BAR_X + BAR_W * from, y, width: BAR_W * (to - from), height: h, fill });
  const mid = BAR_X + BAR_W * ((a + b) / 2);
  return el('g', { class: 'whiten-gauge', stroke: 'none' }, [
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: SHADE, transform: 'translate(0 2)' }),
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: CREAM }),
    // Coffee end
    cut('M62 231.5H72V237Q72 241.8 67 241.8T62 237ZM72 233Q76 233 75.5 236T71.5 239V237.5Q74 237.5 74 235.8T72 234.5Z', '#8A5A3C'),
    cut('M63 232.5H71V234.3H63Z', '#E9C9A2'),
    cut('M64.5 230.5Q63.5 229 64.8 227.5Q66 229 65.3 230.5ZM68.5 230.5Q67.5 229 68.8 227.5Q70 229 69.3 230.5Z', '#C9B7A4'),
    // The track wears the same colours as the teeth do on their way to white
    zone(0, a * 0.34, '#C48A3A'),
    zone(a * 0.34, a * 0.68, '#DFB264'),
    zone(a * 0.68, a, '#F2DBA2'),
    zone(b, 1, '#EE7F68'),
    zone(a, b, '#4FB06D', 228.5, 13),
    cut(`M${mid - 4.5} 234.6l1.6-1.6l2 2.1l4-4.3l1.6 1.6l-5.6 6Z`, CREAM),
    // Blinding end: sunglasses
    cut('M203 232H225V235Q225 240 220 240T215 235.5H213Q213 240 208 240T203 235Z', '#2B2A33'),
    cut('M205 233.5H208L206 237Q205 236 205 233.5ZM217 233.5H220L218 237Q217 236 217 233.5Z', '#8FD3EA'),
    el('g', { class: 'whiten-needle' }, [
      el('rect', { x: -4, y: 226, width: 8, height: 18, rx: 4, fill: ESPRESSO }),
      el('rect', { x: -1.6, y: 229, width: 3.2, height: 12, rx: 1.6, fill: '#FBE7D2' }),
    ]),
  ]);
}

export function setWhitenShade(gauge, value) {
  const v = Math.max(0, Math.min(1, Number(value) || 0));
  gauge.querySelector('.whiten-needle').setAttribute('transform', `translate(${(BAR_X + BAR_W * v).toFixed(1)} 0)`);
}

/** Paper light bursting out of the mouth. Rays leave a gap where the eyes are, so the reaction stays visible. */
export function createWhitenFlash(x = 144, y = 176) {
  const fan = (list, spread, fill) => cut(list.map(([deg, len]) => {
    const at = (a, r) => `${(x + Math.cos((a * Math.PI) / 180) * r).toFixed(1)} ${(y + Math.sin((a * Math.PI) / 180) * r).toFixed(1)}`;
    return `M${at(deg - spread * 1.6, 16)}L${at(deg - spread, len)}L${at(deg + spread, len)}L${at(deg + spread * 1.6, 16)}Z`;
  }).join(''), fill);
  const beams = [[-90, 88], [-42, 108], [-16, 100], [10, 108], [36, 92], [62, 80], [90, 74], [118, 80], [144, 92], [170, 108], [196, 100], [222, 108]];
  return el('g', { class: 'whiten-flash', stroke: 'none' }, [
    fan(beams, 5, '#FFE08A'),
    fan(beams, 2.4, '#FFF9DC'),
    el('ellipse', { cx: x, cy: y + 1, rx: 80, ry: 36, fill: '#FFE08A' }),
    el('ellipse', { cx: x, cy: y + 1, rx: 75, ry: 32, fill: '#CDEFFB' }),
    el('ellipse', { cx: x, cy: y + 1, rx: 64, ry: 25, fill: '#E9F9FF' }),
    cut(`M${x} ${y - 46}L${x + 11} ${y - 11}L${x + 62} ${y}L${x + 11} ${y + 11}L${x} ${y + 40}L${x - 11} ${y + 11}L${x - 62} ${y}L${x - 11} ${y - 11}Z`, '#FFFFFF'),
    twinkle(x - 52, y - 14, 9, '#FFFFFF'),
    twinkle(x + 54, y + 12, 9, '#FFFFFF'),
  ]);
}

/** Wide grin for the result card. yellow = indexes of teeth that kept their old colour. */
function grin(yellow = []) {
  const xs = [122, 129, 136.5, 144, 151.5, 159, 166];
  const drops = [153.5, 156.8, 158.6, 158.6, 156.8, 153.5];
  return el('g', { class: 'whiten-grin', stroke: 'none' }, [
    cut('M118 142.5Q144 149 170 142.5Q169 165.5 144 165.5T118 142.5Z', '#D95C66'),
    cut('M121 145.5Q144 150.5 167 145.5Q165 161.5 144 161.5T121 145.5Z', '#7E2C38'),
    cut('M133 159.5Q144 155.5 155 159.5Q151 161.5 144 161.5T133 159.5Z', '#E98085'),
    xs.slice(0, 6).map((x, i) => {
      const r = xs[i + 1];
      const top = [146.3, 147.3, 148, 148, 147.3, 146.3][i];
      const b = drops[i];
      return cut(`M${x + 0.25} ${top}H${r - 0.25}V${b - 2}Q${r - 0.25} ${b} ${r - 2.3} ${b}H${x + 2.3}Q${x + 0.25} ${b} ${x + 0.25} ${b - 2}Z`, yellow.includes(i) ? '#E9BE67' : '#FFFFFF');
    }),
  ]);
}

const twinkle = (x, y, r, fill = CREAM) => cut(`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`, fill);

/** Result portrait. result: 'glow' | 'ok' | 'fail'. Fail = teeth so bright they light the room. */
export function createWhitenResultFaceSvg(look = {}, { result = 'glow', compact = false } = {}) {
  if (result === 'fail') return createFaceSvg(look, { mode: 'result', mood: 'wild_fail', procedureMode: 'whiten', compact });
  const svg = createFaceSvg(look, { mode: 'result', mood: result === 'ok' ? 'ok' : 'glow', compact });
  svg.appendChild(grin(result === 'ok' ? [1, 4] : []));
  if (result === 'glow') svg.append(twinkle(162, 148, 10, '#8FDCF5'), twinkle(162, 148, 7, '#FFFFFF'));
  return svg;
}

/** Packages differ in shape as well as colour, so the 6 grades read apart at 24-46px */
const PACKS = {
  // Striped toothpaste resold in a tied drink bag, straw included
  counterfeit: (c) => [
    cut('M37 14L43 2L46 3.5L41 16Z', '#7CCBE6'),
    cut('M28 13L20 5L29 7L32 3L35 7L41 6L36 13Z', c.light),
    cut('M27 12H37Q38 17 46 23Q53 32 49 44Q47 49 40 49H24Q17 49 15 44Q11 32 18 23Q26 17 27 12Z', c.light),
    cut('M17 31Q24 26 32 30T47 29Q50.5 37 47 43Q46 46.5 40 46.5H24Q18 46.5 17 43Q14 37 17 31Z', CREAM),
    cut('M21 29Q26 27.5 29 29Q24 37 29 46.5H23.5Q19 37 21 29Z', CORAL),
    cut('M36 30.8Q40 31.3 43 30Q46.5 38 42 46.5H36.5Q41 38 36 30.8Z', '#4FA9C4'),
    cut('M19.5 25Q16.5 29 16.5 34Q14.5 29 19.5 25Z', CREAM),
    el('rect', { x: 26, y: 12, width: 12, height: 3.6, rx: 1.8, fill: CORAL }),
  ],
  // Unlabelled tube with a luggage tag
  grey_import: (c) => [
    cut('M19 8H45L42 40H22Z', c.body),
    cut('M36 8H45L42 40H34Z', c.dark, { opacity: 0.55 }),
    el('rect', { x: 17.5, y: 5, width: 29, height: 5.5, rx: 1.2, fill: c.dark }),
    cut('M21 6.5H25L24 9H20ZM35 6.5H39L38 9H34Z', CORAL),
    cut('M28 6.5H32L31 9H27ZM42 6.5H45L44 9H41Z', '#7CCBE6'),
    el('rect', { x: 25, y: 40, width: 14, height: 9, rx: 2, fill: '#5E6B75' }),
    cut('M25 16H35Q36 23 33.5 28Q32 30 31.5 25H28.5Q28 30 26.5 28Q24 23 25 16Z', CREAM),
    cut('M44 27L49.5 22L55 27V42H44Z', '#E9C98F'),
    el('circle', { cx: 49.5, cy: 27, r: 1.5, fill: '#8E6A3C' }),
    cut('M46.5 32H52.5V33.8H46.5ZM46.5 36H51V37.8H46.5Z', '#B08850'),
  ],
  // Real gel jar with a clock sticker
  economy_near_exp: (c) => [
    cut('M14 22H46V44Q46 49 41 49H19Q14 49 14 44Z', c.gel),
    cut('M38 22H46V44Q46 49 41 49H34Q38 42 38 22Z', c.light),
    el('rect', { x: 11, y: 12, width: 38, height: 10, rx: 3, fill: c.body }),
    cut('M36 12H46Q49 12 49 15V19Q49 22 46 22H36Z', c.dark),
    cut('M19 27H31Q32 35 29 41Q27 43 26.5 37H23.5Q23 43 21 41Q18 35 19 27Z', CREAM),
    el('circle', { cx: 43, cy: 38, r: 9.5, fill: CREAM }),
    el('circle', { cx: 43, cy: 38, r: 7.8, fill: CORAL }),
    cut('M42 32.5H44V37.5L47.8 39.7L46.8 41.4L42 38.7Z', CREAM),
  ],
  // Clean pump bottle with a tooth
  clinic_std: (c) => [
    cut('M28 6H42Q46 6 46 10V12H42V10H36V15H28Z', c.dark),
    el('rect', { x: 24, y: 14, width: 16, height: 6, rx: 2, fill: c.body }),
    cut('M20 20H44Q50 21 50 28V44Q50 49 45 49H19Q14 49 14 44V28Q14 21 20 20Z', c.light),
    cut('M42 20H44Q50 21 50 28V44Q50 49 45 49H38Q42 40 42 20Z', c.body),
    cut('M23 27Q28 25 32 27Q36 25 41 27Q43.5 34 39 43Q36 46 35 38H29Q28 46 25 43Q20.5 34 23 27Z', CREAM),
  ],
  // Gold tooth-shaped flacon with a dome cap
  premium_vip: (c) => [
    el('circle', { cx: 32, cy: 7, r: 3.2, fill: c.light }),
    cut('M25 10H39V16H25Z', c.dark),
    cut('M15 17Q24 13 32 17Q40 13 49 17Q54 28 46 45Q41 53 38.5 38H25.5Q23 53 18 45Q10 28 15 17Z', c.body),
    cut('M41 15.5Q45 15.5 49 17Q54 28 46 45Q43 49.5 41 46Q46 32 41 15.5Z', c.dark),
    cut('M18 20Q21 18 25 19Q19 25 20 36Q15 27 18 20Z', c.gel),
    twinkle(33, 27, 8, CREAM),
  ],
  // Lab vial that glows by itself
  secret_lab: (c) => [
    cut('M8 27L12 29.5L8 32ZM56 27L52 29.5L56 32ZM12 15L16.5 17.5L14 20ZM52 15L47.5 17.5L50 20Z', GOLD),
    cut('M24 10H40V18Q50 23 50 34T40 49H24Q14 45 14 34T24 18Z', c.dark),
    cut('M18 33Q25 29 32 33T46 32Q46 42 38.5 45.5H25.5Q18 42 18 33Z', c.gel),
    el('rect', { x: 22, y: 6, width: 20, height: 5.5, rx: 2.7, fill: '#E06BB8' }),
    el('circle', { cx: 28, cy: 25, r: 2, fill: c.light }),
    el('circle', { cx: 35, cy: 22, r: 1.6, fill: c.light }),
    twinkle(33, 38, 6, GOLD),
  ],
};

/** 64x56 stock icon, same frame as createSupplyBoxSvg. */
export function createWhitenIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg whiten-gel-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('ellipse', { cx: 33, cy: 50, rx: 21, ry: 3.6, fill: 'rgba(20,32,48,0.14)' }),
    el('g', { opacity: locked ? 0.45 : 1, stroke: 'none' }, (PACKS[gradeId] || PACKS.clinic_std)(gelOf(gradeId))),
  ]);
}
