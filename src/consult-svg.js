/**
 * Borderless Layered Papercut Consultation Room & Prop Renderer (Doc, Make It Wild! v0.1.7)
 * - Full-bleed 390x256 Apgujeong consultation room backdrop + front wooden counter + tabletop clues props
 * - Strictly separated from src/face-svg.js so consult props never leak into Before/After
 * - Zero heavy dark strokes (>= 1.5), zero SVG filters, zero CSS blurs, zero innerHTML, zero emojis, zero rAF
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
let consultUidSeq = 0;

function nextUid(prefix) {
  consultUidSeq += 1;
  return `${prefix}-${consultUidSeq}`;
}

function el(tag, attrs = {}, text = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined) continue;
    n.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) n.textContent = String(text);
  return n;
}

function append(parent, ...children) {
  for (const c of children) {
    if (!c) continue;
    if (Array.isArray(c)) append(parent, ...c);
    else parent.appendChild(c);
  }
  return parent;
}

function addLinearGrad(defs, id, x1, y1, x2, y2, stops) {
  const g = el('linearGradient', { id, x1, y1, x2, y2 });
  for (const [offset, color, opacity] of stops) {
    g.appendChild(el('stop', {
      offset,
      'stop-color': color,
      'stop-opacity': opacity === undefined ? undefined : opacity,
    }));
  }
  defs.appendChild(g);
  return `url(#${id})`;
}

export const CONSULT_STAGE_W = 390;
export const CONSULT_STAGE_H = 256;

const PAL = {
  wallTop: '#F9F3E6',
  wallMid: '#EFE7D6',
  wallSage: '#DCE9E2',
  wallSageDeep: '#C8DDD3',
  molding: '#E2D4BC',
  sunbeam: '#FFFBF0',
  woodTop: '#D8B48A',
  woodEdge: '#BD9368',
  woodFront: '#9F744C',
  woodDeep: '#845D3B',
  sage: '#4E8274',
  sageLight: '#8CB4A7',
  sageSoft: '#D8EAE2',
  coral: '#E07A5F',
  coralSoft: '#F8D4C9',
  coralDeep: '#BD553E',
  gold: '#E5AE49',
  goldLight: '#F9D884',
  cream: '#FFFDF8',
  kraft: '#DFC7A2',
  kraftDark: '#C4A57B',
  slate: '#4F6475',
  slateLight: '#7D93A5',
  festiveRed: '#C8444B',
  festiveGreen: '#3C7254',
  shadow: '#142030',
};

/**
 * Compute clean, non-overlapping tabletop anchor coordinates on the 390x256 stage
 * so every prop sits visibly on the consultation desk and never overlaps the face or clips edges.
 */
export function resolveConsultPropPositions(clues = []) {
  const list = Array.isArray(clues) ? clues : [];
  const slotsByCount = {
    1: [{ x: 206, y: 214 }],
    2: [{ x: 118, y: 215 }, { x: 286, y: 215 }],
    3: [{ x: 102, y: 215 }, { x: 196, y: 218 }, { x: 294, y: 215 }],
  };
  const preset = slotsByCount[list.length] || list.map((_, idx) => ({
    x: Math.round(96 + idx * (210 / Math.max(1, list.length - 1))),
    y: 215,
  }));

  return list.map((clue, idx) => {
    const pos = preset[idx] || { x: 196, y: 215 };
    return {
      clue,
      clueId: clue.id,
      propType: clue.propType || inferPropType(clue),
      x: pos.x,
      y: pos.y,
    };
  });
}

export function inferPropType(clue = {}) {
  const id = String(clue.id || '');
  const map = {
    cl_bride_1: 'wedding_card',
    cl_bride_2: 'compact_mirror',
    cl_uncle_1: 'gold_watch',
    cl_uncle_2: 'buzzing_phone',
    cl_owl_1: 'qr_phone',
    cl_owl_2: 'discount_coupon',
    cl_grad_1: 'resume_folder',
    cl_grad_2: 'tiny_wallet',
    cl_sales_1: 'compact_mirror',
    cl_sales_2: 'namecard_gold',
    cl_date_1: 'qr_phone',
    cl_date_2: 'selfie_stick',
    cl_qr_1: 'mini_cam',
    cl_qr_2: 'fda_notebook',
    cl_insp_1: 'lanyard_badge',
    cl_insp_2: 'fda_notebook',
    cl_rival_1: 'rival_bag',
    cl_rival_2: 'sunglasses_case',
    cl_nose_1: 'mini_cam',
    cl_nose_2: 'handkerchief',
    cl_vip1_1: 'drama_script',
    cl_vip1_2: 'platinum_card',
    cl_vip1_3: 'compact_mirror',
    cl_vip2_1: 'ring_light',
    cl_vip2_2: 'barcode_scanner',
    cl_vip2_3: 'buzzing_phone',
    cl_xmas1_1: 'festive_bow',
    cl_xmas1_2: 'cold_gel',
    cl_xmas2_1: 'velvet_sack',
    cl_xmas2_2: 'sticky_note',
    cl_xmas3_1: 'star_clip_prop',
    cl_xmas3_2: 'buzzing_phone',
  };
  return map[id] || 'fda_notebook';
}

/**
 * Layer 1: Full-bleed Apgujeong Consultation Room Backdrop (390x256)
 */
export function createConsultBackdropSvg({ festive = false } = {}) {
  const svg = el('svg', {
    viewBox: `0 0 ${CONSULT_STAGE_W} ${CONSULT_STAGE_H}`,
    preserveAspectRatio: 'xMidYMid slice',
    class: 'consult-bg-svg',
    'aria-hidden': 'true',
  });

  const defs = el('defs');
  const wallFill = addLinearGrad(defs, nextUid('cwall'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.wallTop],
    ['56%', PAL.wallMid],
    ['100%', PAL.wallSage],
  ]);
  const dadoFill = addLinearGrad(defs, nextUid('cdado'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.wallSage],
    ['100%', PAL.wallSageDeep],
  ]);
  const sunFill = addLinearGrad(defs, nextUid('csun'), '0%', '0%', '100%', '100%', [
    ['0%', PAL.sunbeam, 0.52],
    ['100%', PAL.sunbeam, 0.0],
  ]);
  svg.appendChild(defs);

  // Back wall + lower sage wainscot paneling
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 390, height: 256, fill: wallFill, stroke: 'none' }),
    // Soft ceiling shadow strip
    el('rect', { x: 0, y: 0, width: 390, height: 14, fill: PAL.shadow, opacity: 0.07, stroke: 'none' }),
    // Wainscot panel
    el('rect', { x: 0, y: 122, width: 390, height: 74, fill: dadoFill, stroke: 'none' }),
    el('rect', { x: 0, y: 120, width: 390, height: 5, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
    el('rect', { x: 0, y: 125, width: 390, height: 3, fill: PAL.shadow, opacity: 0.08, stroke: 'none' }),
  );

  // Subtle vertical paper panels on wainscot
  for (const x of [16, 108, 286, 344]) {
    svg.appendChild(el('rect', {
      x,
      y: 132,
      width: 44,
      height: 52,
      rx: 4,
      fill: PAL.cream,
      opacity: 0.24,
      stroke: 'none',
    }));
  }

  // Soft diagonal Apgujeong clinic sunlight beam
  svg.appendChild(el('polygon', {
    points: '150,0 264,0 166,196 42,196',
    fill: sunFill,
    stroke: 'none',
  }));

  // Right-side minimalist face-contour clinic poster (borderless papercut)
  const poster = el('g', { transform: 'translate(314 26)' });
  append(
    poster,
    el('rect', { x: 3, y: 4, width: 58, height: 76, rx: 6, fill: PAL.shadow, opacity: 0.11, stroke: 'none' }),
    el('rect', { x: 0, y: 0, width: 58, height: 76, rx: 6, fill: PAL.kraft, stroke: 'none' }),
    el('rect', { x: 5, y: 5, width: 48, height: 66, rx: 4, fill: PAL.cream, stroke: 'none' }),
    // Abstract minimalist aesthetic silhouette inside poster
    el('circle', { cx: 29, cy: 31, r: 14, fill: PAL.coralSoft, stroke: 'none' }),
    el('path', { d: 'M22,30 Q29,42 36,30 Q34,21 29,21 Q24,21 22,30 Z', fill: PAL.cream, opacity: 0.72, stroke: 'none' }),
    el('rect', { x: 14, y: 53, width: 30, height: 4, rx: 2, fill: PAL.sageLight, stroke: 'none' }),
    el('rect', { x: 19, y: 60, width: 20, height: 3, rx: 1.5, fill: PAL.molding, stroke: 'none' }),
  );
  svg.appendChild(poster);

  // Wall shelf with serum bottles & small potted leaf on far right (below poster)
  const shelf = el('g', { transform: 'translate(310 116)' });
  append(
    shelf,
    el('rect', { x: 2, y: 3, width: 66, height: 6, rx: 2, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    el('rect', { x: 0, y: 0, width: 66, height: 6, rx: 2, fill: PAL.woodEdge, stroke: 'none' }),
    // Serum bottle 1
    el('rect', { x: 8, y: -18, width: 10, height: 18, rx: 3, fill: PAL.sageLight, stroke: 'none' }),
    el('rect', { x: 10, y: -22, width: 6, height: 4, rx: 1, fill: PAL.gold, stroke: 'none' }),
    // Serum bottle 2
    el('rect', { x: 22, y: -14, width: 9, height: 14, rx: 2.5, fill: PAL.coralSoft, stroke: 'none' }),
    el('rect', { x: 24, y: -17, width: 5, height: 3, rx: 1, fill: PAL.cream, stroke: 'none' }),
    // Mini potted succulent
    el('polygon', { points: '44,-14 58,-14 55,0 47,0', fill: PAL.coral, stroke: 'none' }),
    el('ellipse', { cx: 48, cy: -18, rx: 5, ry: 8, fill: PAL.sage, transform: 'rotate(-20 48 -18)', stroke: 'none' }),
    el('ellipse', { cx: 54, cy: -19, rx: 5, ry: 8, fill: PAL.sageLight, transform: 'rotate(22 54 -19)', stroke: 'none' }),
  );
  svg.appendChild(shelf);

  // Warm wall sconce lamp (left-top subtle glow shape, no blur)
  const sconce = el('g', { transform: 'translate(22 22)' });
  append(
    sconce,
    el('circle', { cx: 12, cy: 14, r: 22, fill: PAL.goldLight, opacity: 0.22, stroke: 'none' }),
    el('rect', { x: 9, y: 18, width: 6, height: 12, rx: 2, fill: PAL.gold, stroke: 'none' }),
    el('path', { d: 'M4,18 Q12,2 20,18 Z', fill: PAL.cream, stroke: 'none' }),
    el('ellipse', { cx: 12, cy: 18, rx: 8, ry: 2.2, fill: PAL.goldLight, stroke: 'none' }),
  );
  svg.appendChild(sconce);

  // Subtle left corner foliage shadow for depth
  append(
    svg,
    el('ellipse', { cx: 14, cy: 174, rx: 18, ry: 24, fill: PAL.sage, opacity: 0.22, stroke: 'none' }),
    el('ellipse', { cx: 28, cy: 180, rx: 14, ry: 18, fill: PAL.sageLight, opacity: 0.28, stroke: 'none' }),
  );

  // Festive Christmas wall garland & warm fairy lights along top edge (kept high so it never collides with speech bubble or hats)
  if (festive) {
    const fest = el('g', { 'data-consult-festive': 'true' });
    append(
      fest,
      el('path', { d: 'M0,10 Q65,24 130,11 Q195,22 260,10 Q325,22 390,9 L390,0 L0,0 Z', fill: PAL.festiveGreen, opacity: 0.88, stroke: 'none' }),
      el('path', { d: 'M0,8 Q65,20 130,8 Q195,18 260,7 Q325,18 390,6', fill: 'none', stroke: PAL.goldLight, 'stroke-width': 1.2, opacity: 0.85 }),
    );
    const bulbs = [
      [26, 15, PAL.goldLight],
      [66, 19, PAL.festiveRed],
      [106, 15, PAL.goldLight],
      [158, 15, PAL.festiveRed],
      [204, 18, PAL.goldLight],
      [252, 13, PAL.festiveRed],
      [300, 16, PAL.goldLight],
      [348, 15, PAL.festiveRed],
      [376, 11, PAL.goldLight],
    ];
    for (const [bx, by, col] of bulbs) {
      append(
        fest,
        el('circle', { cx: bx, cy: by, r: 5.2, fill: col, opacity: 0.24, stroke: 'none' }),
        el('circle', { cx: bx, cy: by, r: 2.6, fill: col, stroke: 'none' }),
      );
    }
    // Mini red ribbon bow on right corner of poster
    append(
      fest,
      el('path', { d: 'M343,24 L334,19 L336,28 Z', fill: PAL.festiveRed, stroke: 'none' }),
      el('path', { d: 'M343,24 L352,19 L350,28 Z', fill: PAL.festiveRed, stroke: 'none' }),
      el('circle', { cx: 343, cy: 24, r: 2.8, fill: PAL.gold, stroke: 'none' }),
    );
    svg.appendChild(fest);
  }

  return svg;
}

/* ==================== PAPERCUT TABLETOP PROPS (ZERO HEAVY DARK STROKES) ==================== */

function drawPropShape(propType) {
  const g = el('g', { 'data-prop-shape': propType });
  // Grounded paper-cut cast shadow under every prop
  g.appendChild(el('ellipse', { cx: 2, cy: 13, rx: 22, ry: 6, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }));

  switch (propType) {
    case 'wedding_card':
      append(
        g,
        el('rect', { x: -18, y: -12, width: 36, height: 24, rx: 3, fill: PAL.cream, stroke: 'none' }),
        el('polygon', { points: '-18,-12 0,2 18,-12', fill: PAL.coralSoft, stroke: 'none' }),
        el('rect', { x: -12, y: 5, width: 24, height: 2.6, rx: 1.3, fill: PAL.gold, opacity: 0.85, stroke: 'none' }),
        el('circle', { cx: 0, cy: 1, r: 4.5, fill: PAL.coral, stroke: 'none' }),
        el('circle', { cx: 0, cy: 1, r: 1.8, fill: PAL.cream, stroke: 'none' }),
      );
      break;

    case 'compact_mirror':
      append(
        g,
        el('ellipse', { cx: -4, cy: 4, rx: 14, ry: 9, fill: PAL.coral, stroke: 'none' }),
        el('ellipse', { cx: -4, cy: 3, rx: 11, ry: 6.5, fill: PAL.coralSoft, stroke: 'none' }),
        el('ellipse', { cx: 7, cy: -7, rx: 11, ry: 11, fill: PAL.gold, stroke: 'none' }),
        el('ellipse', { cx: 7, cy: -7, rx: 8.5, ry: 8.5, fill: '#DCEEF2', stroke: 'none' }),
        el('path', { d: 'M3,-11 L11,-3', fill: 'none', stroke: PAL.cream, 'stroke-width': 1.2, opacity: 0.9 }),
      );
      break;

    case 'gold_watch':
      append(
        g,
        el('rect', { x: -20, y: -4, width: 40, height: 9, rx: 4, fill: PAL.woodDeep, stroke: 'none' }),
        el('rect', { x: -16, y: -3, width: 32, height: 7, rx: 3, fill: PAL.gold, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0.5, r: 11, fill: PAL.gold, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0.5, r: 8.2, fill: PAL.cream, stroke: 'none' }),
        el('path', { d: 'M0,0.5 L0,-4.5 M0,0.5 L4,2', fill: 'none', stroke: PAL.woodDeep, 'stroke-width': 1.2, 'stroke-linecap': 'round' }),
      );
      break;

    case 'buzzing_phone':
      append(
        g,
        el('rect', { x: -11, y: -15, width: 22, height: 30, rx: 4, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: -8.5, y: -12, width: 17, height: 22, rx: 2, fill: PAL.cream, stroke: 'none' }),
        el('rect', { x: -6, y: -9, width: 12, height: 6, rx: 2, fill: PAL.coral, stroke: 'none' }),
        el('rect', { x: -5, y: 0, width: 10, height: 3, rx: 1.5, fill: PAL.sageLight, stroke: 'none' }),
        el('circle', { cx: 0, cy: 12.5, r: 1.5, fill: PAL.cream, opacity: 0.7, stroke: 'none' }),
        // Buzzing arcs
        el('path', { d: 'M-15,-7 Q-18,-2 -15,3 M15,-7 Q18,-2 15,3', fill: 'none', stroke: PAL.coral, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      );
      break;

    case 'qr_phone':
      append(
        g,
        el('rect', { x: -11, y: -15, width: 22, height: 30, rx: 4, fill: PAL.sage, stroke: 'none' }),
        el('rect', { x: -8.5, y: -12, width: 17, height: 22, rx: 2, fill: PAL.cream, stroke: 'none' }),
        // Mini QR blocks
        el('rect', { x: -6, y: -9, width: 5, height: 5, rx: 1, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: 1, y: -9, width: 5, height: 5, rx: 1, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: -6, y: -2, width: 5, height: 5, rx: 1, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: 1, y: -2, width: 5, height: 5, rx: 1, fill: PAL.coral, stroke: 'none' }),
        el('rect', { x: -6, y: 5, width: 12, height: 2.4, rx: 1.2, fill: PAL.sageLight, stroke: 'none' }),
      );
      break;

    case 'discount_coupon':
      append(
        g,
        el('rect', { x: -19, y: -10, width: 38, height: 20, rx: 3, fill: PAL.goldLight, stroke: 'none' }),
        el('circle', { cx: -19, cy: 0, r: 4, fill: PAL.woodTop, stroke: 'none' }),
        el('circle', { cx: 19, cy: 0, r: 4, fill: PAL.woodTop, stroke: 'none' }),
        el('rect', { x: -13, y: -5, width: 15, height: 4, rx: 2, fill: PAL.coral, stroke: 'none' }),
        el('rect', { x: -13, y: 2, width: 22, height: 3, rx: 1.5, fill: PAL.woodDeep, opacity: 0.55, stroke: 'none' }),
      );
      break;

    case 'resume_folder':
      append(
        g,
        el('path', { d: 'M-19,-11 L-5,-11 L-2,-8 L19,-8 L19,12 L-19,12 Z', fill: PAL.kraftDark, stroke: 'none' }),
        el('rect', { x: -16, y: -6, width: 32, height: 16, rx: 2, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: -8, cy: 1, r: 4, fill: PAL.sageLight, stroke: 'none' }),
        el('rect', { x: -1, y: -2, width: 13, height: 2.5, rx: 1, fill: PAL.slateLight, stroke: 'none' }),
        el('rect', { x: -1, y: 3, width: 10, height: 2.5, rx: 1, fill: PAL.kraftDark, stroke: 'none' }),
      );
      break;

    case 'tiny_wallet':
      append(
        g,
        el('rect', { x: -16, y: -9, width: 32, height: 20, rx: 5, fill: PAL.coral, stroke: 'none' }),
        el('path', { d: 'M-16,-4 Q0,3 16,-4 L16,-9 Q0,-9 -16,-9 Z', fill: PAL.coralDeep, stroke: 'none' }),
        el('circle', { cx: 0, cy: 1, r: 3.2, fill: PAL.goldLight, stroke: 'none' }),
      );
      break;

    case 'namecard_gold':
      append(
        g,
        el('rect', { x: -19, y: -11, width: 38, height: 22, rx: 3, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: -19, y: -11, width: 8, height: 22, rx: 2, fill: PAL.gold, stroke: 'none' }),
        el('rect', { x: -7, y: -5, width: 20, height: 3.2, rx: 1.5, fill: PAL.goldLight, stroke: 'none' }),
        el('rect', { x: -7, y: 1, width: 14, height: 2.6, rx: 1.2, fill: PAL.cream, opacity: 0.78, stroke: 'none' }),
      );
      break;

    case 'selfie_stick':
      append(
        g,
        el('rect', { x: -3, y: -8, width: 5, height: 22, rx: 2.5, fill: PAL.slate, transform: 'rotate(-24 0 3)', stroke: 'none' }),
        el('rect', { x: -12, y: -16, width: 22, height: 13, rx: 3, fill: PAL.coral, transform: 'rotate(-16 -1 -10)', stroke: 'none' }),
        el('rect', { x: -9, y: -13.5, width: 16, height: 8, rx: 1.5, fill: PAL.cream, transform: 'rotate(-16 -1 -10)', stroke: 'none' }),
        el('circle', { cx: -6, cy: -10, r: 2, fill: PAL.slate, stroke: 'none' }),
      );
      break;

    case 'mini_cam':
      append(
        g,
        el('rect', { x: -17, y: -10, width: 34, height: 21, rx: 5, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: -11, y: -14, width: 11, height: 5, rx: 2, fill: PAL.slateLight, stroke: 'none' }),
        el('circle', { cx: 1, cy: 1, r: 7.5, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: 1, cy: 1, r: 4.8, fill: PAL.sage, stroke: 'none' }),
        el('circle', { cx: 3, cy: -1, r: 1.6, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: -11, cy: -5, r: 2, fill: PAL.coral, stroke: 'none' }),
      );
      break;

    case 'fda_notebook':
      append(
        g,
        el('rect', { x: -15, y: -14, width: 30, height: 28, rx: 3, fill: PAL.kraftDark, stroke: 'none' }),
        el('rect', { x: -12, y: -12, width: 24, height: 24, rx: 2, fill: PAL.cream, stroke: 'none' }),
        el('rect', { x: -15, y: -14, width: 6, height: 28, rx: 2, fill: PAL.woodDeep, stroke: 'none' }),
        el('rect', { x: -6, y: -7, width: 14, height: 3, rx: 1.2, fill: PAL.sage, stroke: 'none' }),
        el('rect', { x: -6, y: -1, width: 12, height: 2.5, rx: 1.2, fill: PAL.slateLight, stroke: 'none' }),
        el('rect', { x: -6, y: 4, width: 14, height: 2.5, rx: 1.2, fill: PAL.coral, stroke: 'none' }),
      );
      break;

    case 'lanyard_badge':
      append(
        g,
        el('path', { d: 'M-8,-15 L0,-5 L8,-15', fill: 'none', stroke: PAL.sage, 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
        el('rect', { x: -13, y: -7, width: 26, height: 19, rx: 3, fill: PAL.cream, stroke: 'none' }),
        el('rect', { x: -13, y: -7, width: 26, height: 5, rx: 2, fill: PAL.slate, stroke: 'none' }),
        el('circle', { cx: -5, cy: 4, r: 3.8, fill: PAL.gold, stroke: 'none' }),
        el('rect', { x: 2, y: 1, width: 8, height: 2.4, rx: 1, fill: PAL.slateLight, stroke: 'none' }),
        el('rect', { x: 2, y: 5.5, width: 6, height: 2.2, rx: 1, fill: PAL.kraftDark, stroke: 'none' }),
      );
      break;

    case 'rival_bag':
      append(
        g,
        el('path', { d: 'M-7,-11 Q0,-19 7,-11', fill: 'none', stroke: PAL.coralDeep, 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
        el('polygon', { points: '-14,-11 14,-11 17,12 -17,12', fill: PAL.coral, stroke: 'none' }),
        el('polygon', { points: '8,-11 14,-11 17,12 11,12', fill: PAL.coralDeep, opacity: 0.45, stroke: 'none' }),
        el('rect', { x: -8, y: -2, width: 16, height: 6, rx: 2, fill: PAL.cream, stroke: 'none' }),
      );
      break;

    case 'sunglasses_case':
      append(
        g,
        el('rect', { x: -19, y: -9, width: 38, height: 18, rx: 8, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: -17, y: -1, width: 34, height: 2.4, rx: 1.2, fill: PAL.goldLight, stroke: 'none' }),
        el('circle', { cx: 0, cy: -4.5, r: 2.2, fill: PAL.gold, stroke: 'none' }),
      );
      break;

    case 'handkerchief':
      append(
        g,
        el('polygon', { points: '-18,4 -4,-13 18,-3 5,13', fill: PAL.cream, stroke: 'none' }),
        el('polygon', { points: '-4,-13 18,-3 5,13 1,0', fill: PAL.sageSoft, stroke: 'none' }),
        el('circle', { cx: -2, cy: 1, r: 2.4, fill: PAL.sageLight, stroke: 'none' }),
      );
      break;

    case 'drama_script':
      append(
        g,
        el('rect', { x: -19, y: -8, width: 38, height: 15, rx: 6, fill: PAL.cream, stroke: 'none' }),
        el('ellipse', { cx: -16, cy: -0.5, rx: 3.5, ry: 7.5, fill: PAL.kraft, stroke: 'none' }),
        el('rect', { x: -4, y: -8.5, width: 7, height: 16, rx: 2, fill: PAL.coral, stroke: 'none' }),
        el('rect', { x: 6, y: -3, width: 9, height: 2.4, rx: 1, fill: PAL.slateLight, stroke: 'none' }),
        el('rect', { x: 6, y: 1.5, width: 7, height: 2.4, rx: 1, fill: PAL.kraftDark, stroke: 'none' }),
      );
      break;

    case 'platinum_card':
      append(
        g,
        el('rect', { x: -19, y: -11, width: 38, height: 22, rx: 4, fill: '#5B6C7D', stroke: 'none' }),
        el('polygon', { points: '-19,11 19,-11 19,11', fill: '#7D90A3', opacity: 0.45, stroke: 'none' }),
        el('rect', { x: -14, y: -4, width: 8, height: 6, rx: 1.5, fill: PAL.goldLight, stroke: 'none' }),
        el('rect', { x: -14, y: 5, width: 22, height: 2.4, rx: 1, fill: PAL.cream, opacity: 0.82, stroke: 'none' }),
      );
      break;

    case 'ring_light':
      append(
        g,
        el('rect', { x: -2.2, y: 2, width: 4.4, height: 12, rx: 2, fill: PAL.slate, stroke: 'none' }),
        el('ellipse', { cx: 0, cy: 13, rx: 10, ry: 3, fill: PAL.slateLight, stroke: 'none' }),
        el('circle', { cx: 0, cy: -6, r: 12, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: 0, cy: -6, r: 7.5, fill: PAL.woodTop, stroke: 'none' }),
        el('circle', { cx: 0, cy: -6, r: 14, fill: PAL.goldLight, opacity: 0.25, stroke: 'none' }),
      );
      break;

    case 'barcode_scanner':
      append(
        g,
        el('rect', { x: -13, y: -11, width: 22, height: 10, rx: 4, fill: PAL.slate, stroke: 'none' }),
        el('rect', { x: 4, y: -10, width: 6, height: 8, rx: 2, fill: PAL.coral, stroke: 'none' }),
        el('rect', { x: -6, y: -3, width: 7, height: 15, rx: 3, fill: PAL.slateLight, transform: 'rotate(16 -2 4)', stroke: 'none' }),
        el('polygon', { points: '10,-8 20,-12 20,0 10,-4', fill: PAL.coral, opacity: 0.35, stroke: 'none' }),
      );
      break;

    case 'festive_bow':
      append(
        g,
        el('polygon', { points: '0,0 -17,-10 -15,8', fill: PAL.festiveRed, stroke: 'none' }),
        el('polygon', { points: '0,0 17,-10 15,8', fill: PAL.festiveRed, stroke: 'none' }),
        el('polygon', { points: '-3,2 -11,14 -5,14', fill: PAL.coralDeep, stroke: 'none' }),
        el('polygon', { points: '3,2 11,14 5,14', fill: PAL.coralDeep, stroke: 'none' }),
        el('circle', { cx: 0, cy: 0, r: 4.5, fill: PAL.gold, stroke: 'none' }),
      );
      break;

    case 'cold_gel':
      append(
        g,
        el('rect', { x: -17, y: -10, width: 34, height: 20, rx: 6, fill: '#7EC4D9', stroke: 'none' }),
        el('rect', { x: -13, y: -6, width: 26, height: 12, rx: 4, fill: '#BCE6F2', stroke: 'none' }),
        el('circle', { cx: -6, cy: 0, r: 2.5, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: 4, cy: -2, r: 2, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: 7, cy: 3, r: 1.5, fill: PAL.cream, stroke: 'none' }),
      );
      break;

    case 'velvet_sack':
      append(
        g,
        el('ellipse', { cx: 0, cy: 3, rx: 15, ry: 12, fill: PAL.festiveRed, stroke: 'none' }),
        el('polygon', { points: '-9,-12 9,-12 5,-4 -5,-4', fill: PAL.festiveRed, stroke: 'none' }),
        el('rect', { x: -7, y: -6, width: 14, height: 3.5, rx: 1.6, fill: PAL.gold, stroke: 'none' }),
        el('circle', { cx: 5, cy: 3, r: 4, fill: PAL.goldLight, opacity: 0.35, stroke: 'none' }),
      );
      break;

    case 'sticky_note':
      append(
        g,
        el('rect', { x: -14, y: -13, width: 28, height: 26, rx: 2, fill: PAL.goldLight, transform: 'rotate(-5 0 0)', stroke: 'none' }),
        el('polygon', { points: '7,12 15,5 15,12', fill: PAL.gold, transform: 'rotate(-5 0 0)', stroke: 'none' }),
        el('rect', { x: -9, y: -6, width: 16, height: 2.6, rx: 1.2, fill: PAL.coralDeep, opacity: 0.72, transform: 'rotate(-5 0 0)', stroke: 'none' }),
        el('rect', { x: -9, y: 0, width: 12, height: 2.4, rx: 1.2, fill: PAL.woodDeep, opacity: 0.65, transform: 'rotate(-5 0 0)', stroke: 'none' }),
      );
      break;

    case 'star_clip_prop':
      append(
        g,
        el('rect', { x: -18, y: 1, width: 34, height: 5, rx: 2.5, fill: PAL.gold, stroke: 'none' }),
        el('polygon', {
          points: '4,-14 7,-6 15,-5 9,0 11,8 4,4 -3,8 -1,0 -7,-5 1,-6',
          fill: PAL.goldLight,
          stroke: 'none',
        }),
        el('circle', { cx: 4, cy: -2, r: 2.4, fill: PAL.festiveRed, stroke: 'none' }),
      );
      break;

    default:
      append(
        g,
        el('rect', { x: -16, y: -10, width: 32, height: 20, rx: 4, fill: PAL.kraft, stroke: 'none' }),
        el('rect', { x: -11, y: -4, width: 22, height: 3, rx: 1.5, fill: PAL.sage, stroke: 'none' }),
      );
      break;
  }
  return g;
}

/**
 * Layer 3: Front Wooden Consultation Counter + Doctor Tablet + Tabletop Clues Props
 */
export function createConsultForegroundSvg({ clues = [], inspectedClueIds = [], festive = false } = {}) {
  const svg = el('svg', {
    viewBox: `0 0 ${CONSULT_STAGE_W} ${CONSULT_STAGE_H}`,
    preserveAspectRatio: 'xMidYMid meet',
    class: 'consult-fg-svg',
    'aria-hidden': 'true',
  });

  const defs = el('defs');
  const deskTopFill = addLinearGrad(defs, nextUid('cdesk'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.woodTop],
    ['100%', PAL.woodEdge],
  ]);
  const deskFrontFill = addLinearGrad(defs, nextUid('cdeskf'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.woodFront],
    ['100%', PAL.woodDeep],
  ]);
  svg.appendChild(defs);

  // Front wooden consultation desk (masks lower torso of client seamlessly)
  append(
    svg,
    // Soft shadow cast onto client's lap/lower body
    el('rect', { x: 0, y: 184, width: 390, height: 6, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    // Desk tabletop
    el('rect', { x: 0, y: 188, width: 390, height: 50, fill: deskTopFill, stroke: 'none' }),
    // Crisp paper highlight strip along front bevel
    el('rect', { x: 0, y: 188, width: 390, height: 2.5, fill: PAL.cream, opacity: 0.45, stroke: 'none' }),
    // Subtle wood grain strips
    el('rect', { x: 24, y: 200, width: 96, height: 2.2, rx: 1, fill: PAL.cream, opacity: 0.16, stroke: 'none' }),
    el('rect', { x: 248, y: 226, width: 112, height: 2.2, rx: 1, fill: PAL.woodDeep, opacity: 0.14, stroke: 'none' }),
    // Desk front apron edge
    el('rect', { x: 0, y: 238, width: 390, height: 18, fill: deskFrontFill, stroke: 'none' }),
    el('rect', { x: 0, y: 238, width: 390, height: 3, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
  );

  // Doctor's clipboard/tablet tucked cleanly on the far left corner (never overlaps client props)
  const tablet = el('g', { transform: 'translate(10 198)' });
  append(
    tablet,
    el('rect', { x: 2, y: 4, width: 46, height: 32, rx: 5, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    el('rect', { x: 0, y: 0, width: 46, height: 32, rx: 5, fill: PAL.sage, stroke: 'none' }),
    el('rect', { x: 4, y: 4, width: 38, height: 24, rx: 3, fill: PAL.cream, stroke: 'none' }),
    el('rect', { x: 16, y: -2, width: 14, height: 5, rx: 2, fill: PAL.gold, stroke: 'none' }),
    el('rect', { x: 8, y: 9, width: 22, height: 2.6, rx: 1, fill: PAL.sageLight, stroke: 'none' }),
    el('rect', { x: 8, y: 14, width: 28, height: 2.4, rx: 1, fill: PAL.kraftDark, stroke: 'none' }),
    el('rect', { x: 8, y: 19, width: 18, height: 2.4, rx: 1, fill: PAL.coralSoft, stroke: 'none' }),
  );
  svg.appendChild(tablet);

  // Tiny festive table accent on far right corner (when festive:true, safely away from props)
  if (festive) {
    const miniTree = el('g', { transform: 'translate(362 214)' });
    append(
      miniTree,
      el('ellipse', { cx: 0, cy: 14, rx: 12, ry: 4, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
      el('rect', { x: -4, y: 6, width: 8, height: 7, rx: 1.5, fill: PAL.coral, stroke: 'none' }),
      el('polygon', { points: '0,-16 -12,7 12,7', fill: PAL.festiveGreen, stroke: 'none' }),
      el('circle', { cx: 0, cy: -16, r: 2.8, fill: PAL.goldLight, stroke: 'none' }),
      el('circle', { cx: -4, cy: -2, r: 1.8, fill: PAL.festiveRed, stroke: 'none' }),
      el('circle', { cx: 4, cy: 2, r: 1.8, fill: PAL.goldLight, stroke: 'none' }),
    );
    svg.appendChild(miniTree);
  }

  // Render each clue's actual papercut prop on the consultation desk
  const placements = resolveConsultPropPositions(clues);
  for (const item of placements) {
    const inspected = inspectedClueIds.includes(item.clueId);
    const propGroup = el('g', {
      class: `consult-prop-group ${inspected ? 'inspected' : 'pending'}`,
      'data-prop-clue-id': item.clueId,
      'data-prop-type': item.propType,
      'data-prop-x': item.x,
      'data-prop-y': item.y,
      transform: `translate(${item.x} ${item.y})`,
    });
    propGroup.appendChild(drawPropShape(item.propType));
    svg.appendChild(propGroup);
  }

  return svg;
}
