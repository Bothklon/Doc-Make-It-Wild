/**
 * Face lift art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Overlay layers use the createFaceSvg
 * coordinate system (viewBox="44 36 200 218"), so they can sit in the same overlay svg.
 *
 *   LIFT_TABS                              6 tapes in 3 left/right pairs. (x, y) = anchor on the skin, (dx, dy) = pull direction
 *   createLiftTape(tab, grade)             one tape at rest
 *   setLiftPull(tape, 0..1)                stretch while the finger pulls; 0 puts it back to rest
 *   setLiftStuck(tape, 0..1)               stuck tape with a tick
 *   createLiftGauge / setLiftTension       0..1 bar over the bib with a green stop zone
 *   setLiftPartner(gauge, 0..1 | null)     notch of the other side, the value to match
 *   createLiftSnap                         shown when a tape was pulled too far
 *   createLiftResultFaceSvg                glow / ok / fail (a smile that will not come down)
 *   createLiftIconSvg(grade)               64x56 stock icon for the 6 supply grades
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
const FOLD = '#8A3A2C';
const GREEN = '#4FB06D';

const pair = (n, x, y, deg) => {
  const dx = Math.cos((deg * Math.PI) / 180);
  const dy = Math.sin((deg * Math.PI) / 180);
  return [
    { id: `l${n}`, pair: n, x: 288 - x, y, dx: -dx, dy },
    { id: `r${n}`, pair: n, x, y, dx, dy },
  ];
};
export const LIFT_TABS = Object.freeze([...pair(1, 184, 104, -52), ...pair(2, 180, 134, -48), ...pair(3, 168, 160, -44)]);

/** body / dark / light = the tape, tab / tabDark = the end you hold */
const TAPES = Object.freeze({
  counterfeit: { body: '#C99A5B', dark: '#A67738', light: '#E2BE88', tab: '#E8843C', tabDark: '#B85E20' },
  grey_import: { body: '#C6CED4', dark: '#8B98A1', light: '#F1F5F7', tab: '#E58CAA', tabDark: '#B95F7F' },
  economy_near_exp: { body: '#A9D3C6', dark: '#64998A', light: '#D5ECE4', tab: '#DF745C', tabDark: '#B34F3A' },
  clinic_std: { body: '#FBE3D0', dark: '#D9A98C', light: '#FFFAF3', tab: '#4FA9C4', tabDark: '#2F7F99' },
  premium_vip: { body: '#FFE08A', dark: '#C98F2A', light: '#FFF6DC', tab: '#E9AC35', tabDark: '#B57A18' },
  secret_lab: { body: '#C9AEF0', dark: '#7F5FC0', light: '#F3E4FF', tab: '#8C68C6', tabDark: '#5F4394' },
});
const tapeOf = (grade) => TAPES[grade] || TAPES.clinic_std;

const REST = 19;
const STRETCH = 40;

/** Drawn pointing right from the anchor, then turned to the pull direction. */
export function createLiftTape(tab, grade = 'clinic_std') {
  const c = tapeOf(grade);
  const deg = (Math.atan2(tab.dy, tab.dx) * 180) / Math.PI;
  const flip = tab.dx < 0 ? ' scale(1 -1)' : '';
  return el('g', { class: 'lift-tape', 'data-tab': tab.id, stroke: 'none', transform: `translate(${tab.x} ${tab.y}) rotate(${deg.toFixed(1)})${flip}` }, [
    // Skin gathering in front of the tape
    el('g', { 'data-part': 'folds', opacity: 0 }, [
      cut('M-11 -8Q-16 0 -11 8Q-9.500 8.500 -9.500 7Q-13 0 -9.500 -7Q-9.500 -8.500 -11 -8Z', FOLD),
      cut('M-16 -6Q-20 0 -16 6Q-14.600 6.300 -14.700 5Q-17.500 0 -14.700 -5Q-14.600 -6.300 -16 -6Z', FOLD),
    ]),
    el('rect', { 'data-part': 'shade', x: -6, y: -4.6, width: REST + 9, height: 13, rx: 1, fill: SHADE }),
    // Pinking-shear cut end that sticks to the cheek
    cut('M-5.500 -6.500L-9 -4.300L-6.500 -2.200L-9 0L-6.500 2.200L-9 4.300L-5.500 6.500Z', c.body),
    el('rect', { 'data-part': 'strip', x: -6, y: -6.5, width: REST + 7, height: 13, rx: 0.6, fill: c.body }),
    el('rect', { 'data-part': 'edge', x: -6, y: 4.3, width: REST + 7, height: 2.2, fill: c.dark, opacity: 0.55 }),
    el('rect', { 'data-part': 'shine', x: -4, y: -4.6, width: REST + 3, height: 2.8, rx: 1.4, fill: c.light }),
    // Torn end, only after the spare piece is gone
    cut('M-1 -6.500H1L4 -3.500L1.500 -1L4.500 1.800L1.500 4L3 6.500H-1Z', c.body, { 'data-part': 'torn', visibility: 'hidden' }),
    el('g', { 'data-part': 'tab', transform: `translate(${REST} 0)` }, [
      el('rect', { x: -5, y: -7, width: 17, height: 18, rx: 5, fill: SHADE }),
      el('rect', { x: -6, y: -9, width: 17, height: 18, rx: 5, fill: c.tabDark }),
      el('rect', { x: -6, y: -9, width: 17, height: 15.6, rx: 5, fill: c.tab }),
      cut('M-6 -6.500H-3.600V6.500H-6Z', c.light),
      cut('M-1.500 -4.800L3 -1.200L-1.500 2.400V-0.200L-0.300 -1.200L-1.500 -2.200ZM3.500 -4.800L8 -1.200L3.500 2.400V-0.200L4.700 -1.200L3.500 -2.200Z', CREAM),
    ]),
    el('g', { 'data-part': 'tick', visibility: 'hidden', transform: `${flip.trim()} rotate(${(-deg).toFixed(1)})`.trim() }, [
      el('circle', { cx: 0.8, cy: 1.2, r: 6, fill: SHADE }),
      el('circle', { cx: 0, cy: 0, r: 6, fill: CREAM }),
      el('circle', { cx: 0, cy: 0, r: 4.9, fill: GREEN }),
      cut('M-3 -0.200l1.200-1.200l1.400 1.500l2.600-2.800l1.200 1.200l-3.800 4Z', CREAM),
    ]),
  ]);
}

const part = (node, name) => node.querySelector(`[data-part="${name}"]`);
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

export function setLiftPull(tape, value) {
  const v = clamp01(value);
  const len = REST + STRETCH * v;
  part(tape, 'shade').setAttribute('width', (len + 9).toFixed(1));
  part(tape, 'strip').setAttribute('width', (len + 7).toFixed(1));
  part(tape, 'edge').setAttribute('width', (len + 7).toFixed(1));
  part(tape, 'shine').setAttribute('width', (len + 3).toFixed(1));
  part(tape, 'tab').setAttribute('transform', `translate(${len.toFixed(1)} 0)`);
  part(tape, 'folds').setAttribute('opacity', (v * 0.45).toFixed(2));
}

export function setLiftStuck(tape, value) {
  // The spare end is torn off, the tighter side keeps the longer strip
  const v = clamp01(value) * 0.3;
  setLiftPull(tape, v);
  part(tape, 'folds').setAttribute('opacity', '0');
  part(tape, 'tab').setAttribute('visibility', 'hidden');
  part(tape, 'torn').setAttribute('transform', `translate(${(REST + STRETCH * v + 1).toFixed(1)} 0)`);
  part(tape, 'torn').setAttribute('visibility', 'visible');
  part(tape, 'tick').setAttribute('visibility', 'visible');
}

const BAR_X = 78;
const BAR_W = 120;

/** Bottom bar over the bib, same place as the other gauges. green = [from, to]. */
export function createLiftGauge(green = [0.65, 0.85]) {
  const [a, b] = green;
  const zone = (from, to, fill, y = 230.5, h = 9) => el('rect', { x: BAR_X + BAR_W * from, y, width: BAR_W * (to - from), height: h, fill });
  const mid = BAR_X + BAR_W * ((a + b) / 2);
  return el('g', { class: 'lift-gauge', stroke: 'none' }, [
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: SHADE, transform: 'translate(0 2)' }),
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: CREAM }),
    // Droopy face: cheeks hang down like two bags
    cut('M61.800 232H74.200Q76 241.500 72.500 242.500Q70 243 69.200 240.500H66.800Q66 243 63.500 242.500Q60 241.500 61.800 232Z', '#E3AC86'),
    el('circle', { cx: 68, cy: 234, r: 6.2, fill: '#F1C9A8' }),
    cut('M61.600 234Q61 226.500 68 226.500T74.400 234Q72 230.500 68 230.500T61.600 234Z', '#6E3F31'),
    cut('M64.600 233.400h2.200v1.400h-2.200zM69.200 233.400h2.200v1.400h-2.200zM65.400 238.800Q68 235.600 70.600 238.800L69.900 239.300Q68 237.400 66.100 239.300Z', '#4A2E22'),
    zone(0, a * 0.5, '#E7DCCB'),
    zone(a * 0.5, a, '#F3CFA0'),
    zone(b, 1, '#EE7F68'),
    zone(a, b, GREEN, 228.5, 13),
    cut(`M${mid - 4.5} 234.6l1.6-1.6l2 2.1l4-4.3l1.6 1.6l-5.6 6Z`, CREAM),
    // Overtight face: pulled out to both ears by two bits of tape
    cut('M204.500 230L209 228V232.500L205.500 234ZM223.500 230L219 228V232.500L222.500 234Z', '#4FA9C4'),
    cut('M206.500 230Q214 225.500 221.500 230Q221 239 214 243Q207 239 206.500 230Z', '#EDBE9B'),
    cut('M206.200 231Q207 225.800 214 225.800T221.800 231Q218 228.400 214 228.400T206.200 231Z', '#6E3F31'),
    cut('M210.200 230.300a1.300 1.300 0 1 0 2.600 0a1.300 1.300 0 1 0 -2.600 0ZM215.200 230.300a1.300 1.300 0 1 0 2.600 0a1.300 1.300 0 1 0 -2.600 0Z', '#4A2E22'),
    cut('M207.800 232.800Q214 236.500 220.200 232.800Q219 239.500 214 239.500T207.800 232.800Z', '#B0453F'),
    cut('M209.400 234.700Q214 236.800 218.600 234.700Q217.500 237.800 214 237.800T209.400 234.700Z', CREAM),
    // Flag of the other side: stop here to match (=)
    el('g', { class: 'lift-partner', visibility: 'hidden' }, [
      cut('M-6.500 211.500H6.500V221L0 227.500L-6.500 221Z', CREAM),
      cut('M-5.200 212.800H5.200V220.400L0 225.700L-5.200 220.400Z', '#7F2B3A'),
      cut('M-3 214.800H3V216.300H-3ZM-3 217.700H3V219.200H-3Z', CREAM),
      el('rect', { x: -1.9, y: 226, width: 3.8, height: 18, rx: 1, fill: CREAM }),
      el('rect', { x: -1.1, y: 224.5, width: 2.2, height: 18.8, fill: '#7F2B3A' }),
    ]),
    el('g', { class: 'lift-needle' }, [
      el('rect', { x: -4, y: 226, width: 8, height: 18, rx: 4, fill: '#4A2E22' }),
      el('rect', { x: -1.6, y: 229, width: 3.2, height: 12, rx: 1.6, fill: '#FBE7D2' }),
    ]),
  ]);
}
const place = (gauge, cls, v) => gauge.querySelector(cls).setAttribute('transform', `translate(${(BAR_X + BAR_W * clamp01(v)).toFixed(1)} 0)`);
export function setLiftTension(gauge, value) {
  place(gauge, '.lift-needle', value);
}
export function setLiftPartner(gauge, value) {
  gauge.querySelector('.lift-partner').setAttribute('visibility', value === null ? 'hidden' : 'visible');
  if (value !== null) place(gauge, '.lift-partner', value);
}

/** The tape lets go: curls fly off and the smile jumps up to the ears. */
export function createLiftSnap() {
  const side = (at) => el('g', { transform: at }, [
    // Paper burst, then the sprung tape curl
    cut('M0 -20L4.500 -7.500L17 -13L9.500 -1.500L22 4L8.500 6L12 19L0.500 10.500L-9 20L-8 7L-21 6L-10 -1.500L-18 -12L-5 -8Z', '#FFE08A'),
    cut('M0 -11L2.600 -4L9.500 -7L5.200 -0.600L12 2.400L4.600 3.500L6.500 10.600L0.300 6L-5 11L-4.500 4L-11.500 3.400L-5.500 -0.800L-10 -6.600L-2.800 -4.400Z', CREAM),
    cut('M3 5Q16 -2 15 -14Q13.500 -25 3 -24.500Q-6 -23 -4.500 -14.500Q-2.500 -8 4 -10.500L3 -14.500Q0 -13.500 -0.500 -16Q-0.500 -20 4 -20.200Q10.500 -20 11 -13Q11 -4.500 0.500 0.500Z', '#D9A98C'),
    cut('M1.500 3.500Q14.500 -3 13.500 -14Q12 -24 3 -23.200Q-4.800 -22 -3.300 -14.800Q-1.800 -9.800 2.800 -11.200L2.200 -13.200Q-1 -12.500 -1.700 -16Q-1.700 -21 4 -21.200Q11.500 -21 12 -13.500Q12 -4.500 0 1Z', '#FFF0E2'),
  ]);
  return el('g', { class: 'lift-snap', stroke: 'none' }, [
    side('translate(212 92)'),
    side('translate(76 92) scale(-1 1)'),
    el('ellipse', { cx: 104, cy: 128, rx: 10, ry: 7, fill: '#F08A8A' }),
    el('ellipse', { cx: 184, cy: 128, rx: 10, ry: 7, fill: '#F08A8A' }),
    cut('M97 124Q112 143 144 143T191 124Q187 167 144 168T97 124Z', '#D95C66'),
    cut('M103.500 133.500Q118 146.500 144 146.500T184.500 133.500Q178 162.500 144 163T103.500 133.500Z', CREAM),
    cut('M119.500 144.500H120.700V158H119.500ZM131.500 146H132.700V162H131.500ZM143.400 146.500H144.600V163H143.400ZM155.300 146H156.500V162H155.300ZM167.300 144.500H168.500V158H167.300Z', '#D9C9B8'),
  ]);
}

/** Result portrait. result: 'glow' | 'ok' | 'fail'. Fail = the smile is stuck up at the ears. */
export function createLiftResultFaceSvg(look = {}, { result = 'glow', compact = false } = {}) {
  if (result === 'fail') return createFaceSvg(look, { mode: 'result', mood: 'wild_fail', procedureMode: 'lift', compact });
  const good = result !== 'ok';
  const svg = createFaceSvg(look, { mode: 'result', mood: good ? 'glow' : 'ok', compact });
  // Paper chevrons along the pull direction; in the average result the right side stayed lower
  const chevrons = (x, y, deg, n, fill, dark) => el('g', { transform: `translate(${x} ${y}) rotate(${deg})`, stroke: 'none' }, Array.from({ length: n }, (_, i) => {
    const d = `M0 ${-6 - i * 9}L9 ${3 - i * 9}V${9 - i * 9}L0 ${i * -9}L-9 ${9 - i * 9}V${3 - i * 9}Z`;
    return [cut(d, dark, { transform: 'translate(0.8 1.6)' }), cut(d, fill)];
  }));
  if (good) {
    svg.append(
      chevrons(82, 143, -14, 3, '#5CC07B', '#2F8250'),
      chevrons(206, 143, 14, 3, '#5CC07B', '#2F8250'),
    );
  } else {
    svg.append(
      // One corner of the smile made it up, the other did not
      cut('M126.500 138Q141 149.500 160 148Q157 160.500 144.500 160Q130 158 126.500 138Z', '#D95C66'),
      cut('M129.500 143Q142 152 157 150.500Q155 154.500 146 154.500Q134 153 129.500 143Z', CREAM),
      chevrons(82, 143, -14, 3, '#FFD36B', '#BC881E'),
      chevrons(206, 154, 14, 1, '#FFD36B', '#BC881E'),
    );
  }
  return svg;
}

/** 64x56 stock icon, same frame as createSupplyBoxSvg. Each grade has its own outline, not only its own colour. */
const ICONS = {
  // Parcel box sealed with parcel tape
  counterfeit: (c) => [
    cut('M8 25L32 17L56 25V45L32 52L8 45Z', c.dark),
    cut('M8 25L32 33V52L8 45Z', '#D9AE72'),
    cut('M8 25L32 17L56 25L32 33Z', '#EBCB98'),
    cut('M17 22L41 30V39L36.500 37L32 41V33.500L41 30L17 22L23 20L47.500 28L41 30V39.500L36.500 41.500L32 40V33L15 27.300Z', c.tab),
    el('circle', { cx: 32, cy: 14, r: 11, fill: c.tabDark }),
    el('circle', { cx: 30, cy: 14, r: 11, fill: c.tab }),
    el('circle', { cx: 30, cy: 14, r: 5, fill: CREAM }),
  ],
  // Roll smuggled in a carrier bag with a luggage tag
  grey_import: (c) => [
    el('circle', { cx: 31, cy: 18, r: 13, fill: c.tab }),
    el('circle', { cx: 31, cy: 18, r: 6.5, fill: CREAM }),
    cut('M12 22H50L54 50H8Z', c.dark),
    cut('M12 22H46L48 50H8Z', c.body),
    cut('M19 28V20Q19 12 25 12V15Q22 15 22 20V28ZM40 28V20Q40 12 34 12V15Q37 15 37 20V28Z', '#6A7D87'),
    cut('M44 26L56 31V46H44V31Z', '#E8B24E', { transform: 'rotate(-10 50 36)' }),
    cut('M47 35H53V37H47ZM47 39H53V41H47Z', '#8C5B1C', { transform: 'rotate(-10 50 36)' }),
  ],
  // Nearly used up: a thin ring and a clock
  economy_near_exp: (c) => [
    cut('M26 43H50L47 46L50 49H26Z', c.body),
    el('circle', { cx: 27, cy: 27, r: 21, fill: c.dark }),
    el('circle', { cx: 26, cy: 26, r: 20, fill: c.body }),
    el('circle', { cx: 26, cy: 26, r: 15.5, fill: '#D9AE72' }),
    el('circle', { cx: 26, cy: 26, r: 12.5, fill: CREAM }),
    el('circle', { cx: 47, cy: 33, r: 11.5, fill: c.tab }),
    el('circle', { cx: 47, cy: 33, r: 8.8, fill: CREAM }),
    cut('M45.800 26.500H48.200V32.500L52 35L50.700 37L45.800 33.800Z', c.tabDark),
  ],
  // Clean desk dispenser
  clinic_std: (c) => [
    el('circle', { cx: 25, cy: 21, r: 16, fill: c.dark }),
    el('circle', { cx: 24, cy: 20, r: 16, fill: c.body }),
    el('circle', { cx: 24, cy: 20, r: 7.5, fill: c.tab }),
    el('circle', { cx: 24, cy: 20, r: 4, fill: CREAM }),
    cut('M30 6L58 25V29L31 14Z', c.dark),
    cut('M30 5L58 23V26.500L30 11Z', c.light),
    cut('M6 27Q14 40 26 38Q38 36 44 27H59V32H56L58 50H6Z', c.tabDark),
    cut('M6 27Q14 40 26 38Q38 36 44 27H54V50H6Z', c.tab),
    cut('M54 23L56 26L58 23L60 27H52Z', '#6A7D87'),
    cut('M26 40H30V42.500H32.500V46H30V48.500H26V46H23.500V42.500H26Z', CREAM),
  ],
  // Gold roll with a crown
  premium_vip: (c) => [
    cut('M19 40L11 53L18 51.500L21 56L28 44ZM45 40L53 53L46 51.500L43 56L36 44Z', '#B34A58'),
    el('circle', { cx: 33.5, cy: 32, r: 18, fill: c.dark }),
    el('circle', { cx: 32, cy: 31, r: 18, fill: '#FFD662' }),
    el('circle', { cx: 32, cy: 31, r: 11.5, fill: c.tab }),
    el('circle', { cx: 32, cy: 31, r: 9, fill: CREAM }),
    cut('M32 23.500L34.300 28.500L39.500 29L35.600 32.500L36.800 37.600L32 35L27.200 37.600L28.400 32.500L24.500 29L29.700 28.500Z', c.tab),
    cut('M19 16L17 2L25.500 8L32 0L38.500 8L47 2L45 16Z', c.dark),
    cut('M19 14L17 1.500L25.500 7L32 -0.500L38.500 7L47 1.500L45 14Z', '#FFD662'),
    cut('M19.500 11.500H44.500V14H19.500Z', c.light),
  ],
  // It lifts itself: a roll with wings
  secret_lab: (c) => [
    cut('M20 26Q4 24 1 6Q9 13 17 13Q22 14 24 20ZM44 26Q60 24 63 6Q55 13 47 13Q42 14 40 20Z', '#E58CC8'),
    cut('M19 24Q8 20 5 11Q12 16 20 17ZM45 24Q56 20 59 11Q52 16 44 17Z', '#FBE0F2'),
    el('circle', { cx: 33.5, cy: 27, r: 16, fill: c.tabDark }),
    el('circle', { cx: 32, cy: 26, r: 16, fill: c.tab }),
    el('circle', { cx: 32, cy: 26, r: 10, fill: c.light }),
    el('circle', { cx: 32, cy: 26, r: 7.5, fill: '#3E2A66' }),
    cut('M32 19.500L33.800 24.200L38.500 26L33.800 27.800L32 32.500L30.200 27.800L25.500 26L30.200 24.200Z', '#FFE08A'),
    cut('M36 40H50Q55 41 53 46L50 44.500Q50 44 48 44H34Z', c.body),
  ],
};
export function createLiftIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  return el('svg', {
    class: `supply-box-svg lift-tape-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('ellipse', { cx: 32, cy: 51.5, rx: gradeId === 'secret_lab' ? 13 : 24, ry: 3.4, fill: 'rgba(20,32,48,0.14)' }),
    el('g', { opacity: locked ? 0.45 : 1, stroke: 'none' }, (ICONS[gradeId] || ICONS.clinic_std)(tapeOf(gradeId))),
  ]);
}
