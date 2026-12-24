/**
 * Whole paper people for the clinic, built on the shared Full House head and body from face-svg.js.
 * 100-wide frame, feet at (0,0) once placed. Plain shapes only: no filters, blurs or frame loops.
 */
import { createRoomHead, createRoomBody, createRoomBackHair, SKIN_TONES } from './face-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const INK = '#14233C';
const CREAM = '#FFFDF7';
const SHADOW = '#0E1A2B';

export function svgEl(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  for (const c of kids.flat(3)) if (c) n.appendChild(c);
  return n;
}

export function shadeColor(hex, k) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return '#5A857C';
  return `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`;
}

export const skinOf = (look) => SKIN_TONES[look?.skinTone]?.[0] || look?.skin || '#F7D9C4';

const paper = (d, fill, more = {}) => svgEl('path', { d, fill, ...more });
const line = (d, stroke, width, more = {}) => svgEl('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', ...more });
const dot = (cx, cy, r, fill) => svgEl('circle', { cx, cy, r, fill });

/** Facial marks and headwear at small size, on top of createRoomHead() */
function smallExtras(look, { eyewear = true } = {}) {
  const out = [];
  const hair = look.hairColor || '#3A2A24';
  const mark = String(look.facialMark || '');
  if (mark === 'mole') out.push(dot(60, 63, 1.3, '#5B3A2E'));
  if (mark === 'mustache') out.push(paper('M50 58.5Q41 57.5 39 62.5Q45 64 50 61Q55 64 61 62.5Q59 57.5 50 58.5Z', hair));
  if (/beard/.test(mark)) out.push(paper('M26.5 51Q30 59 40 59.5Q50 56 60 59.5Q70 59 73.5 51Q77 75 50 80Q23 75 26.5 51Z', hair), line('M45 65Q50 68.5 55 65', '#A84B4B', 2.2));
  const acc = look.accessory;
  if (eyewear && acc === 'glasses') {
    for (const x of [40, 60]) out.push(svgEl('rect', { x: x - 8, y: 41, width: 16, height: 13, rx: 6, fill: CREAM, 'fill-opacity': 0.22, stroke: '#1D3C52', 'stroke-width': 1.9 }));
  }
  if (eyewear && acc === 'sunglasses') out.push(paper('M30 42H48V47Q47 54 39 54T30 47ZM52 42H70V47Q69 54 61 54T52 47ZM47 43H53V46H47Z', '#26242C'), line('M34 45H38M56 45H60', CREAM, 1.4, { opacity: 0.6 }));
  if (acc === 'hairclip') out.push(paper('M61 17L72 22L68 28L58 22Z', '#F2C14E'));
  if (['pearl', 'gold_hoop', 'vip_gold_earring'].includes(acc)) for (const x of [25, 75]) out.push(dot(x, 57, 2.7, acc === 'pearl' ? CREAM : '#F2C14E'));
  if (acc === 'santa_hat') out.push(paper('M24 27Q34 -6 62 -3Q86 2 90 24Q80 14 74 27Z', '#C93A44'), paper('M22 23Q50 13 78 23Q80 31 76 32Q50 22 24 32Q20 30 22 23Z', CREAM), dot(90, 26, 6, CREAM));
  if (acc === 'santa_ribbon') out.push(paper('M50 8L33 -2V17ZM50 8L67 -2V17Z', '#D3404C'), dot(50, 8, 4.2, '#F2C14E'));
  if (acc === 'reindeer_headband') out.push(line('M36 10Q30 2 32 -8M32 0L24 -4M64 10Q70 2 68 -8M68 0L76 -4', '#8A5A3A', 4), line('M27 25Q50 4 73 25', '#C93A44', 4.4));
  return out;
}

/** Small head that still looks like the same client: hair, marks, hat and glasses */
export function createPersonHead(look, mood = 'calm', { back = true, eyewear = true } = {}) {
  return svgEl('g', {},
    back ? createRoomBackHair(look) : null,
    createRoomHead(look, mood, { back: false }),
    smallExtras(look, { eyewear }));
}

/** Standing person. Hooks for walking: .leg-a and .leg-b swing from the hip, .upper bobs. */
export function createPerson(look, { mood = 'calm' } = {}) {
  const outfit = String(look.outfit || 'shirt');
  const top = look.outfitColor || '#5A857C';
  const skin = skinOf(look);
  const skirt = look.gender === 'f' && /^(blazer|knit|shirt)/.test(outfit);
  const pants = outfit === 'santa_coat' ? '#B5353E' : (look.gender === 'f' ? '#5A4568' : '#2D4258');
  const leg = (x, fill, cls) => svgEl('g', { class: cls, style: `transform-origin:${x + 6}px 128px` },
    svgEl('rect', { x, y: 126, width: 12, height: 38, rx: 4, fill }),
    paper(`M${x - 1} 170V161H${x + 8}Q${x + 17} 161 ${x + 17} 170Z`, INK));
  const legFill = skirt ? skin : pants;
  return svgEl('g', { transform: 'translate(-50 -170)' },
    svgEl('ellipse', { cx: 51, cy: 169, rx: 27, ry: 4.6, fill: SHADOW, opacity: 0.24 }),
    leg(52, shadeColor(legFill, 0.88), 'leg-b'),
    leg(36, legFill, 'leg-a'),
    skirt ? paper('M30 122H70L76 148H24Z', shadeColor(top, 0.72)) : null,
    svgEl('g', { class: 'upper' },
      dot(23, 133, 5, skin), dot(77, 133, 5, skin),
      createRoomBackHair(look),
      createRoomBody(look),
      createPersonHead(look, mood, { back: false })));
}
