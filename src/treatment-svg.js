/**
 * Borderless Layered Papercut SVG+ Treatment Room & Bed Backdrop — Doc, Make It Wild! (v0.1.9)
 * - Separated cleanly from src/face-svg.js
 * - Pure DOM createElementNS (no raw HTML injection, no SVG filters or CSS blur, zero emojis, stroke="none" default)
 * - Deep mode palettes matching each hub room: inject (emerald), incision (royal blue), surgery (teal), laser (plum), mask (olive), whiten (espresso), lift (wine)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

let treatUid = 0;
function nextUid(prefix) {
  treatUid += 1;
  return `${prefix}_${treatUid}`;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    node.setAttribute(k, String(v));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c) node.appendChild(c);
  }
  return node;
}

function linearGrad(id, stops, coords = {}) {
  const g = el('linearGradient', {
    id,
    x1: coords.x1 ?? '0%',
    y1: coords.y1 ?? '0%',
    x2: coords.x2 ?? '0%',
    y2: coords.y2 ?? '100%',
  });
  for (const [offset, color, opacity] of stops) {
    const attrs = { offset, 'stop-color': color };
    if (opacity !== undefined) attrs['stop-opacity'] = opacity;
    g.appendChild(el('stop', attrs));
  }
  return g;
}

const MODE_THEMES = Object.freeze({
  inject: {
    floorA: '#2F8F78',
    floorB: '#1B5B4C',
    tileLine: 'rgba(189,235,216,0.14)',
    bedFrame: '#123F36',
    bedTopA: '#8ED1B8',
    bedTopB: '#5DAF93',
    pillowA: '#FFFDF9',
    pillowB: '#EFE6D7',
    lampGlow: '#FFF4CE',
    bibA: '#E4F3EE',
    bibB: '#C7E2D8',
    bibTrim: '#4A7C6F',
  },
  incision: {
    floorA: '#4668B8',
    floorB: '#283F7C',
    tileLine: 'rgba(195,211,248,0.14)',
    bedFrame: '#1D2C59',
    bedTopA: '#9DB4E8',
    bedTopB: '#6F8BCC',
    pillowA: '#FBFCFF',
    pillowB: '#D9E2F6',
    lampGlow: '#FFF6DC',
    bibA: '#EAF0FD',
    bibB: '#C3D3F8',
    bibTrim: '#4A66AC',
  },
  surgery: {
    floorA: '#23728E',
    floorB: '#12445B',
    tileLine: 'rgba(183,224,236,0.14)',
    bedFrame: '#0E3142',
    bedTopA: '#8CC6D8',
    bedTopB: '#569DB4',
    pillowA: '#FAFDFF',
    pillowB: '#E2EEF6',
    lampGlow: '#F2FAFF',
    bibA: '#DCEEF8',
    bibB: '#BAD9EC',
    bibTrim: '#3C7296',
  },
  laser: {
    floorA: '#5A4790',
    floorB: '#382B62',
    tileLine: 'rgba(201,182,236,0.14)',
    bedFrame: '#2A2048',
    bedTopA: '#A994DA',
    bedTopB: '#7D68B4',
    pillowA: '#FBF8FF',
    pillowB: '#DDD2F0',
    lampGlow: '#E4D6FF',
    bibA: '#EFE8FA',
    bibB: '#CDBDEB',
    bibTrim: '#6A549F',
  },
  mask: {
    floorA: '#7E9A35',
    floorB: '#546A20',
    tileLine: 'rgba(230,240,196,0.16)',
    bedFrame: '#33420F',
    bedTopA: '#D3DCA0',
    bedTopB: '#A9BC6A',
    pillowA: '#FFFDF4',
    pillowB: '#F3E6CB',
    lampGlow: '#FFF6D0',
    bibA: '#FFF8E8',
    bibB: '#F0D9BB',
    bibTrim: '#C8623F',
  },
  whiten: {
    floorA: '#7A5443',
    floorB: '#573829',
    tileLine: 'rgba(246,226,204,0.14)',
    bedFrame: '#33201A',
    bedTopA: '#E3C7AE',
    bedTopB: '#C09B7E',
    pillowA: '#FFFDF8',
    pillowB: '#F1E3D2',
    lampGlow: '#DDF3FF',
    bibA: '#E9F6FB',
    bibB: '#BFE0EC',
    bibTrim: '#3E8FA8',
  },
  lift: {
    floorA: '#9C3B4C',
    floorB: '#6B2230',
    tileLine: 'rgba(255,222,206,0.14)',
    bedFrame: '#421520',
    bedTopA: '#F3C9B6',
    bedTopB: '#D99C8A',
    pillowA: '#FFFDF8',
    pillowB: '#F6E2D3',
    lampGlow: '#FFF0D6',
    bibA: '#FFF6EC',
    bibB: '#F4D6C2',
    bibTrim: '#B34A58',
  },
});

/**
 * Layer 1 (Bottom): Treatment Room Floor, Pastel Bed, Layered Pillow, and Warm Surgical Lamp Cone.
 * Uses viewBox="0 0 360 390" to fill the treatment stage edge-to-edge without distorting the face layer.
 */
export function createTreatmentBackdropSvg({ mode = 'inject' } = {}) {
  const theme = MODE_THEMES[mode] || MODE_THEMES.inject;
  const uid = nextUid(`trbg_${mode}`);

  const svg = el('svg', {
    class: `treatment-bg-svg treatment-mode-${mode}`,
    viewBox: '0 0 360 390',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-hidden': 'true',
  });

  const defs = el('defs', {}, [
    linearGrad(`${uid}_floor`, [['0%', theme.floorA], ['100%', theme.floorB]]),
    linearGrad(`${uid}_bed`, [['0%', theme.bedTopA], ['100%', theme.bedTopB]]),
    linearGrad(`${uid}_pillow`, [['0%', theme.pillowA], ['100%', theme.pillowB]]),
    linearGrad(`${uid}_lamp`, [
      ['0%', theme.lampGlow, 0.56],
      ['65%', theme.lampGlow, 0.16],
      ['100%', theme.lampGlow, 0],
    ], { x1: '50%', y1: '0%', x2: '50%', y2: '100%' }),
  ]);
  svg.appendChild(defs);

  // 1. Pastel clinic tiled floor
  svg.appendChild(el('rect', { x: 0, y: 0, width: 360, height: 390, fill: `url(#${uid}_floor)`, stroke: 'none' }));

  const tiles = el('g', { stroke: 'none' });
  for (let x = 30; x < 360; x += 60) {
    tiles.appendChild(el('rect', { x, y: 0, width: 1.5, height: 390, fill: theme.tileLine }));
  }
  for (let y = 45; y < 390; y += 60) {
    tiles.appendChild(el('rect', { x: 0, y, width: 360, height: 1.5, fill: theme.tileLine }));
  }
  svg.appendChild(tiles);

  // Subtle side tray hint (top-right corner, clean papercut cardstock)
  svg.appendChild(el('g', { opacity: '0.88' }, [
    el('rect', { x: 294, y: 26, width: 54, height: 82, rx: 10, fill: 'rgba(20,32,48,0.1)', transform: 'translate(2 3)', stroke: 'none' }),
    el('rect', { x: 294, y: 26, width: 54, height: 82, rx: 10, fill: '#FBF7EE', stroke: 'none' }),
    el('rect', { x: 300, y: 34, width: 42, height: 22, rx: 5, fill: '#E4EDE9', stroke: 'none' }),
    el('circle', { cx: 312, cy: 74, r: 7, fill: '#F2E5CE', stroke: 'none' }),
    el('circle', { cx: 330, cy: 74, r: 7, fill: '#DFECE6', stroke: 'none' }),
    el('rect', { x: 302, y: 88, width: 38, height: 10, rx: 4, fill: '#E8DFCF', stroke: 'none' }),
  ]));

  // 2. Treatment bed body (layered drop shadow + outer frame + soft mattress)
  svg.appendChild(el('g', {}, [
    el('rect', { x: 40, y: 22, width: 280, height: 356, rx: 28, fill: 'rgba(20,32,48,0.12)', transform: 'translate(0 6)', stroke: 'none' }),
    el('rect', { x: 40, y: 22, width: 280, height: 356, rx: 28, fill: theme.bedFrame, stroke: 'none' }),
    el('rect', { x: 48, y: 30, width: 264, height: 340, rx: 22, fill: `url(#${uid}_bed)`, stroke: 'none' }),
    // Crisp white clinic sheet folded over lower half of the bed
    el('path', {
      d: 'M48,256 L312,256 L312,348 C312,360 302,370 290,370 L70,370 C58,370 48,360 48,348 Z',
      fill: '#FBF8F1',
      stroke: 'none',
    }),
    el('rect', { x: 48, y: 254, width: 264, height: 10, fill: 'rgba(255,255,255,0.65)', stroke: 'none' }),
    el('rect', { x: 48, y: 264, width: 264, height: 4, fill: 'rgba(20,32,48,0.06)', stroke: 'none' }),
  ]));

  // 3. Soft clinic headrest pillow (centered right behind the client's head)
  svg.appendChild(el('g', {}, [
    el('rect', { x: 74, y: 44, width: 212, height: 138, rx: 32, fill: 'rgba(20,32,48,0.12)', transform: 'translate(0 5)', stroke: 'none' }),
    el('rect', { x: 74, y: 44, width: 212, height: 138, rx: 32, fill: `url(#${uid}_pillow)`, stroke: 'none' }),
    // Soft pillow dimple shadow where client head rests
    el('ellipse', { cx: 180, cy: 112, rx: 74, ry: 44, fill: 'rgba(20,32,48,0.05)', stroke: 'none' }),
    // Top-left sunlit paper rim on pillow
    el('path', {
      d: 'M102,48 L258,48 C270,48 280,56 282,66 C276,58 266,53 254,53 L106,53 C94,53 84,58 78,66 C80,56 90,48 102,48 Z',
      fill: 'rgba(255,255,255,0.72)',
      stroke: 'none',
    }),
  ]));

  // 4. Overhead clinic lamp bar & soft warm light cone (linearGradient only, zero filters/blur)
  svg.appendChild(el('g', {}, [
    el('polygon', { points: '110,0 250,0 326,270 34,270', fill: `url(#${uid}_lamp)`, stroke: 'none' }),
    el('rect', { x: 122, y: -6, width: 116, height: 18, rx: 9, fill: '#FBF7EE', stroke: 'none' }),
    el('rect', { x: 136, y: 6, width: 88, height: 5, rx: 2.5, fill: '#FFE79A', stroke: 'none' }),
  ]));

  return svg;
}

/**
 * Subtle clinic bib drape overlay sitting cleanly over client shoulders (y >= 198 in 44 36 200 218 face viewBox)
 * without covering hair, chin, or accessories.
 */
export function createTreatmentBibSvg({ mode = 'inject' } = {}) {
  const theme = MODE_THEMES[mode] || MODE_THEMES.inject;
  const uid = nextUid(`trbib_${mode}`);

  const svg = el('svg', {
    class: 'treatment-bib-svg',
    viewBox: '44 36 200 218',
    role: 'img',
    'aria-hidden': 'true',
  });

  const defs = el('defs', {}, [
    linearGrad(`${uid}_bib`, [['0%', theme.bibA], ['100%', theme.bibB]]),
  ]);
  svg.appendChild(defs);

  // Soft clinic drape sitting neatly below the chin/neck (y >= 204)
  svg.appendChild(el('g', {}, [
    el('path', {
      d: 'M78,214 Q144,230 210,214 L220,256 L68,256 Z',
      fill: 'rgba(20,32,48,0.09)',
      transform: 'translate(0 2)',
      stroke: 'none',
    }),
    el('path', {
      d: 'M78,214 Q144,230 210,214 L220,256 L68,256 Z',
      fill: `url(#${uid}_bib)`,
      stroke: 'none',
    }),
    el('path', {
      d: 'M82,216 Q144,231 206,216 L207,221 Q144,236 81,221 Z',
      fill: theme.bibTrim,
      opacity: '0.32',
      stroke: 'none',
    }),
    // Two cute pastel bib clips
    el('circle', { cx: 102, cy: 221, r: 3.4, fill: '#FFFDF8', stroke: 'none' }),
    el('circle', { cx: 186, cy: 221, r: 3.4, fill: '#FFFDF8', stroke: 'none' }),
  ]));

  return svg;
}
