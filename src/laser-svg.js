/**
 * Laser treatment art kit — Doc, Make It Wild! (borderless layered papercut SVG+)
 * Art only: no timers, input, money or save logic. Every face layer uses the
 * createFaceSvg coordinate system (viewBox="44 36 200 218"), so it can sit in the same overlay svg.
 *
 *   createLaserSpot / LASER_SPOTS      dark spots to rub away (clear of eyes and goggles)
 *   createLaserGoggles                 oversized safety goggles
 *   createLaserHandpiece(grade)        handpiece + beam, origin (0,0) = where the beam lands
 *   createLaserHeatGauge / setLaserHeat   0..1 heat bar over the bib, ends in a shrimp
 *   createLaserHeatFlush / same setter    cheeks and chin turning red while overheating
 *   createLaserResultFaceSvg           glow / ok / fail (shrimp red with goggle mark)
 *   createLaserHeadIconSvg(grade)      64x56 stock icon for the 6 supply grades
 */

import { createFaceSvg, SKIN_TONES } from './face-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let laserUid = 0;

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const c of [children].flat(3)) if (c) node.appendChild(c);
  return node;
}

function star(cx, cy, r, fill) {
  const i = r * 0.3;
  return el('path', {
    d: `M${cx} ${cy - r}L${cx + i} ${cy - i}L${cx + r} ${cy}L${cx + i} ${cy + i}L${cx} ${cy + r}L${cx - i} ${cy + i}L${cx - r} ${cy}L${cx - i} ${cy - i}Z`,
    fill,
  });
}

const SHADE = 'rgba(20,32,48,0.16)';
const PLUM = '#2A2048';
const CREAM = '#FFFDF8';
const SHRIMP = '#EE7F68';
const SHRIMP_DARK = '#CF5A47';

/** Outline shared by the goggles and the pale mark they leave behind. */
const GOGGLE_D = 'M116 101H172Q188 101 188 117Q188 134 171 134H161Q153 134 149 128Q144 122 139 128Q135 134 127 134H117Q100 134 100 117Q100 101 116 101Z';

export const LASER_SPOTS = Object.freeze([
  { id: 'brow_l', x: 131, y: 94, r: 3.8 },
  { id: 'brow_r', x: 158, y: 93, r: 4.2 },
  { id: 'cheek_l1', x: 113, y: 143, r: 5 },
  { id: 'cheek_l2', x: 124, y: 152, r: 3.9 },
  { id: 'cheek_r1', x: 174, y: 143, r: 4.4 },
  { id: 'cheek_r2', x: 164, y: 152, r: 5 },
  { id: 'chin', x: 143, y: 165, r: 3.8 },
]);

/** One irregular paper-cut dark spot. Fade by lowering the group's opacity. */
export function createLaserSpot({ id = 'spot', x = 0, y = 0, r = 4 } = {}, index = 0) {
  return el('g', { class: 'laser-spot', 'data-laser-spot': id, transform: `translate(${x} ${y}) rotate(${(index * 67) % 360}) scale(${r / 5})`, stroke: 'none' }, [
    // Freckle-like cluster of soft flat patches (no dark centre, so it never reads as a hole or mole)
    el('path', { d: 'M-5.500 0Q-5 -4 -1.500 -3.600Q1 -5.600 3.600 -3.200Q6.400 -1.500 4.600 1.200Q4.600 4.400 1 3.600Q-2.500 5.400 -3.600 2.800Q-5.400 2.400 -5.500 0Z', fill: '#B98058', opacity: 0.72 }),
    el('path', { d: 'M-3.500 0.200Q-2.600 -2.200 0 -1.600Q2.600 -3 3.300 -0.600Q2.600 1.600 0.400 1.400Q-2.600 2.600 -3.500 0.200Z', fill: '#9C6642', opacity: 0.55 }),
    el('circle', { cx: 7, cy: 2.6, r: 1.3, fill: '#B98058', opacity: 0.72 }),
    el('circle', { cx: -5.4, cy: -4.6, r: 1, fill: '#B98058', opacity: 0.72 }),
  ]);
}

export function createLaserGoggles() {
  const shine = 'M109 121L121 106H127L112 125ZM153 121L165 106H171L156 125Z';
  return el('g', { class: 'laser-goggles', stroke: 'none' }, [
    el('path', { d: 'M99 111H189V122H99Z', fill: PLUM }),
    el('path', { d: GOGGLE_D, fill: SHADE, transform: 'translate(1 3)' }),
    el('path', { d: GOGGLE_D, fill: CREAM }),
    el('rect', { x: 104, y: 105, width: 36, height: 25, rx: 11.5, fill: '#1F7F69' }),
    el('rect', { x: 148, y: 105, width: 36, height: 25, rx: 11.5, fill: '#1F7F69' }),
    el('rect', { x: 104, y: 105, width: 36, height: 22, rx: 11, fill: '#38B596' }),
    el('rect', { x: 148, y: 105, width: 36, height: 22, rx: 11, fill: '#38B596' }),
    el('path', { d: shine, fill: '#D6FFF3', opacity: 0.7 }),
    el('path', { d: 'M116 101H172Q180 101 184 105Q178 103.400 170 103.400H118Q110 103.400 104 105Q108 101 116 101Z', fill: '#DCD2EC' }),
  ]);
}

const HAND_THEMES = Object.freeze({
  counterfeit: { beam: '#FFE27A', body: '#E7A93B', bodyDark: '#B97A1E', nose: '#5D6670' },
  grey_import: { beam: '#F2A5D6', body: '#B8C2C8', bodyDark: '#84929B', nose: '#5D6B75' },
  economy_near_exp: { beam: '#A8E8D4', body: '#EFE4D0', bodyDark: '#CDBB9C', nose: '#9B7B5B' },
  clinic_std: { beam: '#7CF0D0', body: '#FFFDF8', bodyDark: '#D3C7E8', nose: '#8E78C8' },
  premium_vip: { beam: '#8CF6DA', body: '#4A377F', bodyDark: '#30244F', nose: '#F0BC4A' },
  secret_lab: { beam: '#FF8FD8', body: '#273247', bodyDark: '#151D2C', nose: '#D65AAE' },
});

const themeFor = (grade) => HAND_THEMES[grade] || HAND_THEMES.clinic_std;

/** Tool drawn along +x from its lens at x=0. */
function drawTool(grade) {
  const t = themeFor(grade);
  if (grade === 'counterfeit') {
    // Pocket torch wearing a hand-cut "laser" sticker
    return [
      el('path', { d: 'M0 -11L15 -7.500V7.500L0 11Z', fill: t.nose }),
      el('path', { d: 'M0 -11L3 -10.300V10.300L0 11Z', fill: '#FFF3C2' }),
      el('path', { d: 'M15 -7.500H52Q55 -7.500 55 -4.500V4.500Q55 7.500 52 7.500H15Z', fill: t.body }),
      el('path', { d: 'M15 2.500H55V4.500Q55 7.500 52 7.500H15Z', fill: t.bodyDark }),
      el('g', { transform: 'rotate(-6 35 0)' }, [
        el('path', { d: 'M22 -6L48 -6.500L49 5L23 5.500Z', fill: CREAM }),
        star(28.500, -0.500, 4.200, '#DF745C'),
        el('path', { d: 'M35 -2.500H45M35 1.500H42', stroke: '#6A549F', 'stroke-width': 1.7, 'stroke-linecap': 'round' }),
      ]),
    ];
  }
  const parts = [
    el('path', { d: 'M0 -5L12 -8V8L0 5Z', fill: t.nose }),
    el('path', { d: 'M0 -5L2.500 -5.700V5.700L0 5Z', fill: t.beam }),
    el('path', { d: 'M12 -8.500H46Q54 -8.500 54 0T46 8.500H12Z', fill: t.body }),
    el('path', { d: 'M12 3H53.400Q51.500 8.500 46 8.500H12Z', fill: t.bodyDark }),
    el('rect', { x: 21, y: -5, width: 11, height: 5, rx: 2.5, fill: t.nose }),
  ];
  if (grade === 'grey_import') {
    parts.push(
      el('path', { d: 'M37 -9.500L44 -9V9L36 9.500Z', fill: '#E9C98F' }),
      el('path', { d: 'M38.500 -9.400L40.500 -9.300L39.500 9.200L37.500 9.300Z', fill: '#F7E3BC' }),
    );
  } else if (grade === 'economy_near_exp') {
    parts.push(
      el('circle', { cx: 42, cy: -0.5, r: 6, fill: '#DF745C' }),
      el('circle', { cx: 42, cy: -0.5, r: 4.4, fill: CREAM }),
      el('path', { d: 'M42 -3.300V-0.500H44.300', fill: 'none', stroke: PLUM, 'stroke-width': 1.2, 'stroke-linecap': 'round' }),
    );
  } else if (grade === 'premium_vip') {
    parts.push(el('rect', { x: 36, y: -8.5, width: 3, height: 17, fill: '#FFD662' }), star(45.500, -1, 4, '#FFD662'));
  } else if (grade === 'secret_lab') {
    parts.push(el('path', { d: 'M43 -6L48 -1L43 5L38 -1Z', fill: '#FF8FD8' }), el('path', { d: 'M43 -6L48 -1H38Z', fill: '#FFD0EF' }));
  } else {
    parts.push(el('rect', { x: 38, y: -8.5, width: 4, height: 17, fill: '#4AD69B' }));
  }
  return parts;
}

/**
 * Handpiece for the rubbing scene. Move the whole group with translate(x y);
 * the tool trails to the lower right so the finger never hides the spot.
 */
export function createLaserHandpiece(grade = 'clinic_std') {
  const t = themeFor(grade);
  const torch = grade === 'counterfeit';
  return el('g', { class: 'laser-handpiece', 'data-laser-grade': grade, stroke: 'none' }, [
    el('g', { class: 'laser-beam' }, [
      el('circle', { cx: 0, cy: 0, r: torch ? 12 : 8.5, fill: t.beam, opacity: 0.38 }),
      el('g', { transform: 'rotate(42)' }, el('polygon', { points: torch ? '0,-9 20,-9 20,9 0,9' : '0,-2.600 20,-4.200 20,4.200 0,2.600', fill: t.beam, opacity: torch ? 0.5 : 0.88 })),
      star(0, 0, torch ? 5 : 7, CREAM),
    ]),
    // Cable drops straight down so it stays inside the 200-wide stage; draw the heat gauge after the handpiece
    torch ? null : el('path', { d: 'M50 45Q62 54 58 68T61 92', fill: 'none', stroke: t.bodyDark, 'stroke-width': 4.5, 'stroke-linecap': 'round' }),
    el('g', { transform: 'rotate(42) translate(18 0)' }, [
      el('g', { transform: 'translate(3 2)', opacity: 0.16 }, el('path', { d: 'M0 -5L12 -8.500H46Q54 -8.500 54 0T46 8.500H12L0 5Z', fill: '#142030' })),
      drawTool(grade),
    ]),
  ]);
}

function shrimp(x, y, s = 1) {
  return el('g', { transform: `translate(${x} ${y}) scale(${s})`, stroke: 'none' }, [
    el('path', { d: 'M5 -5Q10 -9 13 -7M5 -4Q11 -5 13 -2', fill: 'none', stroke: SHRIMP_DARK, 'stroke-width': 0.9, 'stroke-linecap': 'round' }),
    el('path', { d: 'M7 -2Q5 -7 -1 -7Q-8 -6 -8 1Q-7 7 -1 7L1 9L4 7L2 4Q-3 4 -3 0Q-2 -2 2 -1Q6 1 7 -2Z', fill: SHRIMP }),
    el('path', { d: 'M-1 -7L0 -2.300M-6.500 -3.500L-2.800 -1M-7.600 3L-3 1.500M-3 6.600L-1.200 3.500', fill: 'none', stroke: '#FFD9CC', 'stroke-width': 1.1 }),
    el('circle', { cx: 3.6, cy: -3.6, r: 0.9, fill: PLUM }),
  ]);
}

const HEAT_X = 74;
const HEAT_W = 126;

/** Bottom bar (y 227..243) over the bib, same zone as the surgery gauge. */
export function createLaserHeatGauge(heat = 0) {
  const zone = (from, to, fill) => el('rect', { x: HEAT_X + HEAT_W * from, y: 231, width: HEAT_W * (to - from), height: 8, fill });
  const g = el('g', { class: 'laser-heat-gauge', stroke: 'none' }, [
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: SHADE, transform: 'translate(0 2)' }),
    el('rect', { x: 57, y: 225, width: 174, height: 20, rx: 10, fill: CREAM }),
    // Cool drop at the safe end
    el('path', { d: 'M66 229Q71 235 66 240Q61 235 66 229Z', fill: '#6CC9E8' }),
    zone(0, 0.55, '#8FD9BE'),
    zone(0.55, 0.8, '#F6CF6B'),
    zone(0.8, 1, SHRIMP),
    el('g', { class: 'laser-heat-needle' }, [
      el('rect', { x: -3.5, y: 226.5, width: 7, height: 17, rx: 3.5, fill: PLUM }),
      el('rect', { x: -1.2, y: 229, width: 2.4, height: 12, rx: 1.2, fill: '#C9B6EC' }),
    ]),
    shrimp(214, 235, 0.95),
  ]);
  setLaserHeat(g, heat);
  return g;
}

/** Cheek / forehead / chin flush. Sits above the face and below spots and goggles. */
export function createLaserHeatFlush(heat = 0) {
  const g = el('g', { class: 'laser-heat-flush', fill: '#E8563F', stroke: 'none' }, [
    [[118, 146, 12, 11], [169, 146, 13, 11], [144, 165, 13, 6], [144, 92, 18, 4]].map(([cx, cy, rx, ry]) => [
      el('ellipse', { cx, cy, rx, ry, opacity: 0.5 }),
      el('ellipse', { cx, cy, rx: rx * 0.7, ry: ry * 0.7, opacity: 0.55 }),
    ]),
  ]);
  setLaserHeat(g, heat);
  return g;
}

/** Update a gauge or flush group in place. heat: 0 cool .. 1 shrimp. */
export function setLaserHeat(group, heat) {
  const h = Math.max(0, Math.min(1, Number(heat) || 0));
  const needle = group.querySelector('.laser-heat-needle');
  if (needle) needle.setAttribute('transform', `translate(${(HEAT_X + HEAT_W * h).toFixed(1)} 0)`);
  else group.setAttribute('opacity', (Math.max(0, h - 0.35) * 0.8).toFixed(2));
}

function skinOf(look) {
  return (SKIN_TONES[look.skinTone] || [look.skin || '#F7D9C4'])[0];
}

/**
 * Result portrait. result: 'glow' | 'ok' | 'fail'.
 * Fail = shrimp-red skin plus a pale goggle-shaped mark in the client's own skin tone (mark sits under the eyes).
 */
export function createLaserResultFaceSvg(look = {}, { result = 'glow', compact = false } = {}) {
  if (result === 'fail') {
    const svg = createFaceSvg({ ...look, skinTone: null, skin: SHRIMP, cheek: '#D94F3E' }, { mode: 'result', mood: 'neutral', expression: 'awkward', compact });
    const mark = el('g', { class: 'laser-goggle-mark', stroke: 'none' }, [
      el('path', { d: 'M101 112H108V121H101ZM180 112H187V121H180Z', fill: skinOf(look) }),
      el('path', { d: GOGGLE_D, fill: SHRIMP_DARK, opacity: 0.35, transform: 'translate(144 117.500) scale(0.980 1.070) translate(-144 -117.500)' }),
      el('path', { d: GOGGLE_D, fill: skinOf(look), transform: 'translate(144 117.500) scale(0.950 1) translate(-144 -117.500)' }),
    ]);
    // Right after the two blush ellipses: above the red skin, below brows and eyes
    svg.querySelector('ellipse[cx="118"][cy="136"]').nextElementSibling.after(mark);
    svg.dataset.defect = 'shrimp_goggles';
    return svg;
  }
  const svg = createFaceSvg(look, { mode: 'result', mood: result === 'ok' ? 'ok' : 'glow', compact });
  if (result === 'ok') {
    // Star plaster already covers the right cheek; two faded leftovers stay on the left
    [2, 3].forEach((i) => {
      const s = createLaserSpot(LASER_SPOTS[i], i);
      s.setAttribute('opacity', '0.5');
      svg.appendChild(s);
    });
  } else {
    // "Glass skin" paper glints
    svg.appendChild(el('g', { stroke: 'none' }, [
      el('path', { d: 'M108 138Q109 149 117 155Q111 146 111.500 138Z', fill: CREAM, opacity: 0.85 }),
      el('path', { d: 'M176 147Q172 154 166 157Q174 156 179 148Z', fill: CREAM, opacity: 0.6 }),
      star(113, 134, 4.500, CREAM),
      star(175, 140, 5.500, CREAM),
    ]));
  }
  return svg;
}

/** 64x56 stock icon, same frame as createSupplyBoxSvg. */
export function createLaserHeadIconSvg(gradeId = 'clinic_std', { size = 46, locked = false } = {}) {
  const px = Math.max(24, Number(size) || 46);
  const t = themeFor(gradeId);
  laserUid += 1;
  const gid = `laser_head_${laserUid}`;
  return el('svg', {
    class: `supply-box-svg laser-head-svg supply-${gradeId}`,
    viewBox: '0 0 64 56',
    width: px,
    height: Math.round((px * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  }, [
    el('defs', {}, el('linearGradient', { id: gid, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
      el('stop', { offset: '0%', 'stop-color': t.beam, 'stop-opacity': 0.15 }),
      el('stop', { offset: '100%', 'stop-color': t.beam, 'stop-opacity': 0.95 }),
    ])),
    el('ellipse', { cx: 34, cy: 49, rx: 21, ry: 4, fill: 'rgba(20,32,48,0.12)' }),
    el('g', { transform: 'translate(15.500 38) rotate(-32) scale(0.880)', opacity: locked ? 0.45 : 1, stroke: 'none' }, [
      el('path', { d: gradeId === 'counterfeit' ? 'M0 -10L-14 -15V15L0 10Z' : 'M0 -4L-15 -9V9L0 4Z', fill: `url(#${gid})` }),
      el('path', { d: 'M0 -5L12 -8.500H46Q54 -8.500 54 0T46 8.500H12L0 5Z', fill: 'rgba(20,32,48,0.16)', transform: 'translate(1 3.500)' }),
      drawTool(gradeId),
    ]),
  ]);
}
