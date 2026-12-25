/**
 * Static 2D Borderless Layered Papercut SVG+ Clinic Building & Room Interiors (v0.1.4)
 * - Default stroke="none" on all furniture, clouds, skyline, plants, vials, and props
 * - Depth via 2-3 tone fills, lightweight <linearGradient>, and multi-step cast shadows
 * - Pure createElementNS + textContent (no SVG filters, no CSS blurs, no rAF, no emojis)
 */

import { createRoomHead, createRoomBody, createRoomBackHair } from './face-svg.js';
import { createPersonHead, shadeColor, skinOf } from './person-svg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let uidSeq = 0;

function nextUid(prefix) {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
}

const PAL = Object.freeze({
  frame: '#223544',
  frameLight: '#365266',
  frameDark: '#162430',
  shadow: '#142030',
  skyTop: '#A4CCD4',
  skyMid: '#CFE4E6',
  skyBot: '#F5EDE0',
  skyLitTop: '#8FB9C9',
  skyLitMid: '#BED7DF',
  farDeep: '#B8CDD2',
  farNear: '#9DB6BE',
  farWin: '#F2F8F8',
  cloud: '#FFFDF8',
  cloudShade: '#EAE4D8',
  sage: '#3D7872',
  sageLight: '#5E9B92',
  sageDark: '#26534F',
  sageSoft: '#D8ECE6',
  coral: '#DF745C',
  coralLight: '#EE957F',
  coralDark: '#B34F3A',
  coralBright: '#F25C43',
  coralSoft: '#FBE5DD',
  gold: '#F0BC4A',
  goldBright: '#FFD662',
  goldDark: '#BC881E',
  goldSoft: '#FDF3D8',
  mintBright: '#4AD69B',
  cream: '#FFFDF8',
  creamWarm: '#FAF2E3',
  wood: '#B6724D',
  woodLight: '#D89E74',
  woodDark: '#874D30',
  steel: '#9FB0B8',
  steelLight: '#CFDCE2',
  steelDark: '#6A7D87',
  leafDark: '#357E70',
  leafMid: '#519E88',
  leafLight: '#7CC0A3',
  floorWood: '#DFC7A7',
  floorWoodDark: '#C6A984',
  floorTile: '#D8E2E1',
  floorTileLine: '#BAC7C6',
  kraftTop: '#C9A077',
  kraftBot: '#A97F58',
  sidewalk: '#D9CFBA',
  sidewalkLine: '#C1B59E',
  curb: '#B5A68E',
  asphalt: '#2E3C4F',
  verge: '#1B2A40',
  ink: '#223544',
});

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined) continue;
    node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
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
    const attrs = { offset, 'stop-color': color };
    if (opacity !== undefined) attrs['stop-opacity'] = opacity;
    g.appendChild(el('stop', attrs));
  }
  defs.appendChild(g);
  return `url(#${id})`;
}

/** Borderless layered cardstock rectangle with soft flat cast shadow */
function softRect(x, y, w, h, fill, opts = {}) {
  const g = el('g');
  const rx = opts.rx || 0;
  if (opts.shadow !== false) {
    g.appendChild(el('rect', {
      x: x + (opts.dx ?? 1.4),
      y: y + (opts.dy ?? 1.8),
      width: w,
      height: h,
      rx,
      fill: PAL.shadow,
      opacity: opts.shadowOpacity ?? 0.12,
      stroke: 'none',
    }));
  }
  g.appendChild(el('rect', {
    x,
    y,
    width: w,
    height: h,
    rx,
    fill,
    stroke: 'none',
  }));
  if (opts.rim) {
    g.appendChild(el('rect', {
      x,
      y,
      width: w,
      height: Math.min(2, h),
      rx,
      fill: '#FFFDF8',
      opacity: opts.rimOpacity ?? 0.35,
      stroke: 'none',
    }));
  }
  return g;
}

/** Borderless layered path with flat cast shadow */
function softPath(d, fill, opts = {}) {
  const g = el('g');
  if (opts.shadow !== false) {
    g.appendChild(el('path', {
      d,
      fill: PAL.shadow,
      opacity: opts.shadowOpacity ?? 0.12,
      transform: `translate(${opts.dx ?? 1.4} ${opts.dy ?? 1.8})`,
      stroke: 'none',
    }));
  }
  g.appendChild(el('path', { d, fill, stroke: 'none' }));
  return g;
}

function sparkleStar(cx, cy, r, fill = PAL.goldBright) {
  const inner = r * 0.32;
  const d = [
    `M${cx} ${cy - r}`,
    `L${cx + inner} ${cy - inner}`,
    `L${cx + r} ${cy}`,
    `L${cx + inner} ${cy + inner}`,
    `L${cx} ${cy + r}`,
    `L${cx - inner} ${cy + inner}`,
    `L${cx - r} ${cy}`,
    `L${cx - inner} ${cy - inner}Z`,
  ].join(' ');
  return el('path', { d, fill, stroke: 'none' });
}

function drawLayeredBushPot(parent, cx, baseY, scale = 1, festive = false) {
  const g = el('g', { transform: `translate(${cx} ${baseY}) scale(${scale})` });
  // Ground contact shadow
  g.appendChild(el('ellipse', { cx: 1.2, cy: 0, rx: 10, ry: 2, fill: PAL.shadow, opacity: 0.16, stroke: 'none' }));
  // Terracotta pot (3-tone, borderless)
  g.appendChild(el('path', { d: 'M-7 -9h14l-2.2 9h-9.6z', fill: PAL.coral, stroke: 'none' }));
  g.appendChild(el('path', { d: 'M1 -9h6l-2.2 9h-3.8z', fill: PAL.coralDark, opacity: 0.35, stroke: 'none' }));
  g.appendChild(el('rect', { x: -8.2, y: -11, width: 16.4, height: 2.6, rx: 1, fill: PAL.coralLight, stroke: 'none' }));
  // Sculpted 3-shade round foliage cluster
  g.appendChild(el('circle', { cx: -5, cy: -15.5, r: 6.2, fill: PAL.leafDark, stroke: 'none' }));
  g.appendChild(el('circle', { cx: 5.2, cy: -15, r: 5.8, fill: PAL.leafDark, stroke: 'none' }));
  g.appendChild(el('circle', { cx: 0, cy: -19, r: 6.8, fill: PAL.leafMid, stroke: 'none' }));
  g.appendChild(el('circle', { cx: -2.2, cy: -21, r: 4.2, fill: PAL.leafLight, stroke: 'none' }));
  if (festive) {
    g.appendChild(el('circle', { cx: -4, cy: -16, r: 1.5, fill: PAL.goldBright, stroke: 'none' }));
    g.appendChild(el('circle', { cx: 4, cy: -17, r: 1.5, fill: PAL.coralBright, stroke: 'none' }));
    g.appendChild(el('circle', { cx: 0.5, cy: -22, r: 1.4, fill: PAL.cream, stroke: 'none' }));
  }
  parent.appendChild(g);
}

/** Awning, sign frame and emblem colours of each building. */
const ROOF_THEMES = Object.freeze({
  main: { awning: PAL.coral, awningDark: PAL.coralDark, sign: PAL.gold, signLit: PAL.goldBright, badge: PAL.coralSoft, cross: PAL.coral },
  vip: { awning: '#7C5C92', awningDark: '#583D6C', sign: '#D9B25A', signLit: PAL.goldBright, badge: '#EFE4F4', cross: '#7C5C92' },
  agency: { awning: '#3F84A8', awningDark: '#2A6080', sign: '#F2A65A', signLit: PAL.goldBright, badge: '#DDEDF5', cross: '#3F84A8' },
});

/** Sign wording and size that stay inside the 174-unit clear area right of the cross. Wide letters count for more. */
export function fitSignText(name, floorNum = 1) {
  const widthOf = (text) => [...text].reduce((sum, ch) => {
    if (/\p{M}/u.test(ch)) return sum;
    if (/[๗๛๚]/.test(ch)) return sum + 1.5;
    if (/[MWmw@#%&+=^~๐-๙]/.test(ch)) return sum + 1.22;
    if (/[ฃชซทฌฒณญฬฉฆฑฐฎฏผฝพฟฅ]/.test(ch)) return sum + 1;
    if (/[^\u0000-\u024F\u0E00-\u0E7F]/u.test(ch)) return sum + 1.05;
    if (/[A-Z]/.test(ch)) return sum + 0.84;
    return sum + (ch === ' ' ? 0.36 : 0.72);
  }, 0);
  const sizeFor = (text) => Math.min(13.5, Math.floor((174 / Math.max(1, widthOf(text))) * 10) / 10);
  const withFloor = `${name} · ชั้น ${floorNum}`;
  // A long name drops the floor suffix, which the floor buttons already show
  return sizeFor(withFloor) >= 11 ? { text: withFloor, size: sizeFor(withFloor) } : { text: name, size: sizeFor(name) };
}

/**
 * Full-Bleed 390px Clinic Roof + Pastel Gradient Sky + 2-Depth Skyline + Rooftop Props + Awning + Vivid Fairy Lights
 * viewBox="0 0 390 116"
 */
export function createClinicRoofSvg({ floorNum = 1, lightsUnlocked = false, xmasCount = 0, clinicName = 'คลินิกความงาม', theme = 'main', decor = [] } = {}) {
  const look = ROOF_THEMES[theme] || ROOF_THEMES.main;
  const sign = fitSignText(clinicName, floorNum);
  const isFullLit = Boolean(lightsUnlocked) || xmasCount >= 3;
  const decorSet = new Set(Array.isArray(decor) ? decor : []);
  const svg = el('svg', {
    class: 'clinic-roof-svg',
    viewBox: '0 0 390 116',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': `ป้ายคลินิก ${sign.text}`,
  });

  const defs = el('defs');
  const skyGrad = addLinearGrad(defs, nextUid('sky'), '0%', '0%', '0%', '100%', isFullLit
    ? [['0%', PAL.skyLitTop], ['52%', PAL.skyLitMid], ['100%', PAL.skyBot]]
    : [['0%', PAL.skyTop], ['55%', PAL.skyMid], ['100%', PAL.skyBot]]);
  svg.appendChild(defs);

  // 1. Warm pastel sky gradient
  svg.appendChild(el('rect', { x: 0, y: 0, width: 390, height: 116, fill: skyGrad, stroke: 'none' }));

  // 2. Layered capsule clouds (borderless, soft flat shadow)
  const drawCloud = (x, y, s = 1) => {
    const cg = el('g', { transform: `translate(${x} ${y}) scale(${s})` });
    cg.appendChild(el('rect', { x: 2, y: 5, width: 54, height: 12, rx: 6, fill: PAL.shadow, opacity: 0.06, stroke: 'none' }));
    cg.appendChild(el('rect', { x: 0, y: 3, width: 54, height: 12, rx: 6, fill: PAL.cloud, stroke: 'none' }));
    cg.appendChild(el('circle', { cx: 18, cy: 4, r: 9, fill: PAL.cloud, stroke: 'none' }));
    cg.appendChild(el('circle', { cx: 33, cy: 2, r: 11, fill: PAL.cloud, stroke: 'none' }));
    cg.appendChild(el('rect', { x: 4, y: 12, width: 46, height: 3, rx: 1.5, fill: PAL.cloudShade, opacity: 0.45, stroke: 'none' }));
    svg.appendChild(cg);
  };
  drawCloud(12, 14, 0.72);
  drawCloud(312, 12, 0.8);
  drawCloud(146, 6, 0.56);

  // 3. Two-depth rival clinic skyline (far misty layer + closer sage-slate layer, stroke="none")
  const farG = el('g', { class: 'clinic-far-skyline' });
  const farTowers = [
    { x: -4, w: 42, h: 52 },
    { x: 42, w: 38, h: 66 },
    { x: 84, w: 34, h: 46 },
    { x: 272, w: 34, h: 48 },
    { x: 308, w: 40, h: 68 },
    { x: 350, w: 44, h: 54 },
  ];
  for (const t of farTowers) {
    farG.appendChild(el('rect', { x: t.x, y: 80 - t.h, width: t.w, height: t.h + 26, fill: PAL.farDeep, stroke: 'none' }));
  }

  const nearTowers = [
    { x: 8, w: 36, h: 42 },
    { x: 52, w: 32, h: 54 },
    { x: 300, w: 36, h: 52 },
    { x: 342, w: 42, h: 44 },
  ];
  let winPath = '';
  for (const t of nearTowers) {
    const ty = 80 - t.h;
    farG.appendChild(el('rect', { x: t.x, y: ty, width: t.w, height: t.h + 26, fill: PAL.farNear, stroke: 'none' }));
    for (let ry = ty + 7; ry < 64; ry += 9) {
      for (let rx = t.x + 5; rx < t.x + t.w - 6; rx += 8.5) {
        winPath += `M${rx} ${ry}h4.2v5h-4.2z`;
      }
    }
  }
  farG.appendChild(el('path', { d: winPath, fill: PAL.farWin, opacity: 0.72, stroke: 'none' }));
  svg.appendChild(farG);

  // Twinkling stars in sky when 3/3 lit
  if (isFullLit) {
    append(
      svg,
      sparkleStar(58, 16, 5.2, PAL.goldBright),
      sparkleStar(332, 15, 5.4, PAL.goldBright),
      sparkleStar(88, 28, 3.6, PAL.cream),
      sparkleStar(302, 27, 3.8, PAL.cream),
    );
  }

  // 4. Rooftop parapet beam (deep architectural slate-teal, full 390px bleed)
  append(
    svg,
    el('rect', { x: 0, y: 66, width: 390, height: 11, fill: PAL.frame, stroke: 'none' }),
    el('rect', { x: 0, y: 66, width: 390, height: 2.2, fill: PAL.frameLight, stroke: 'none' }),
  );

  // 5. Realistic rooftop props resting flush on parapet y=66 (zero black strokes!)
  // Left potted bush
  drawLayeredBushPot(svg, 26, 66, 0.96, isFullLit);
  // Left-inner mini rooftop vent pipe
  append(
    svg,
    softRect(54, 48, 8, 18, '#A9BCC4', { rx: 1, shadowOpacity: 0.1 }),
    softRect(51, 44, 14, 4.5, '#7E95A0', { rx: 1.5, shadowOpacity: 0.12 }),
  );
  // Right-inner AC condenser unit (Full House DNA, borderless!)
  const acG = el('g');
  append(
    acG,
    softRect(310, 48, 30, 18, '#EFE6D5', { rx: 2, shadowOpacity: 0.12, rim: true }),
    el('circle', { cx: 320, cy: 57, r: 6.2, fill: '#C2CFD4', stroke: 'none' }),
    el('circle', { cx: 320, cy: 57, r: 2.2, fill: '#7E939D', stroke: 'none' }),
    el('path', { d: 'M316 57h8M320 53v8', stroke: '#6A7D87', 'stroke-width': 0.9, opacity: 0.35 }),
    el('path', { d: 'M330 52h6M330 56h6M330 60h6', stroke: '#6A7D87', 'stroke-width': 1, opacity: 0.35 }),
  );
  svg.appendChild(acG);
  // Right potted bush
  drawLayeredBushPot(svg, 364, 66, 0.96, isFullLit);

  // 6. Architectural Rooftop Signboard mounted on open steel truss posts (borderless!)
  const signG = el('g', { class: 'clinic-signboard' });
  append(
    signG,
    // Steel truss legs anchored to parapet
    el('rect', { x: 112, y: 47, width: 4.5, height: 19, fill: PAL.frame, stroke: 'none' }),
    el('rect', { x: 273.5, y: 47, width: 4.5, height: 19, fill: PAL.frame, stroke: 'none' }),
    el('path', { d: 'M116 54L132 66h-4L116 57z M274 54L258 66h4L274 57z', fill: PAL.frameLight, stroke: 'none' }),
    el('rect', { x: 108, y: 63.5, width: 13, height: 2.5, fill: PAL.frameDark, stroke: 'none' }),
    el('rect', { x: 269, y: 63.5, width: 13, height: 2.5, fill: PAL.frameDark, stroke: 'none' }),
    // Layered warm signboard (multi-tone borderless cardstock)
    softRect(84, 15, 222, 34, PAL.frame, { rx: 4, dx: 2, dy: 2.6, shadowOpacity: 0.16, rim: true }),
    el('rect', { x: 88, y: 18.5, width: 214, height: 27, rx: 2.5, fill: isFullLit ? look.signLit : look.sign, stroke: 'none' }),
    el('rect', { x: 90.5, y: 21, width: 209, height: 22, rx: 1.8, fill: PAL.cream, stroke: 'none' }),
    // Soft coral medical-beauty cross emblem
    el('circle', { cx: 106, cy: 32, r: 7.5, fill: look.badge, stroke: 'none' }),
    el('rect', { x: 104.7, y: 27.5, width: 2.6, height: 9, rx: 1.2, fill: look.cross, stroke: 'none' }),
    el('rect', { x: 101.5, y: 30.7, width: 9, height: 2.6, rx: 1.2, fill: look.cross, stroke: 'none' }),
    el('text', {
      x: 206,
      y: 36.5,
      'text-anchor': 'middle',
      fill: PAL.frame,
      'font-size': sign.size,
      'text-rendering': 'geometricPrecision',
      'font-weight': 800,
    }, sign.text),
  );

  // Festive pine wreath & red satin bow on top of signboard when 3/3
  if (isFullLit) {
    const wx = 195;
    const wy = 14;
    append(
      signG,
      el('circle', { cx: wx + 1, cy: wy + 1.5, r: 7.8, fill: PAL.shadow, opacity: 0.16, stroke: 'none' }),
      el('circle', { cx: wx, cy: wy, r: 7.8, fill: PAL.leafDark, stroke: 'none' }),
      el('circle', { cx: wx - 1, cy: wy - 1, r: 5.8, fill: PAL.leafMid, stroke: 'none' }),
      el('circle', { cx: wx, cy: wy, r: 3.3, fill: PAL.skyLitTop, stroke: 'none' }),
      el('circle', { cx: wx - 5, cy: wy - 1, r: 1.5, fill: PAL.goldBright, stroke: 'none' }),
      el('circle', { cx: wx + 5, cy: wy - 1, r: 1.5, fill: PAL.goldBright, stroke: 'none' }),
      el('path', { d: `M${wx} ${wy + 4.5}l-6.5 -3.2l1.2 6.4z M${wx} ${wy + 4.5}l6.5 -3.2l-1.2 6.4z`, fill: PAL.coralBright, stroke: 'none' }),
      el('circle', { cx: wx, cy: wy + 4.5, r: 2.2, fill: PAL.coralDark, stroke: 'none' }),
    );
  }
  svg.appendChild(signG);

  // 7. Borderless Striped Clinic Awning (coral + cream with soft underside shadow lip)
  const awning = el('g', { class: 'clinic-awning' });
  // Soft shadow cast onto facade below awning
  awning.appendChild(el('rect', { x: 0, y: 90, width: 390, height: 10, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }));
  const stripeW = 24.375;
  for (let i = 0; i < 16; i += 1) {
    const sx = i * stripeW;
    const isCoral = i % 2 === 0;
    // Underside darker fold lip
    awning.appendChild(el('path', {
      d: `M${sx} 77h${stripeW}v15.5a12.2 6.5 0 0 1-${stripeW} 0z`,
      fill: isCoral ? look.awningDark : '#E2D6C3',
      stroke: 'none',
    }));
    // Main awning panel
    awning.appendChild(el('path', {
      d: `M${sx} 76h${stripeW}v14a12.2 6.2 0 0 1-${stripeW} 0z`,
      fill: isCoral ? look.awning : PAL.cream,
      stroke: 'none',
    }));
    // Subtle sunlit top sheen
    awning.appendChild(el('rect', {
      x: sx,
      y: 76,
      width: stripeW,
      height: 3.5,
      fill: '#FFFDF8',
      opacity: isCoral ? 0.16 : 0.45,
      stroke: 'none',
    }));
  }
  // Upper awning mounting trim
  awning.appendChild(el('rect', { x: 0, y: 74, width: 390, height: 3.5, fill: PAL.frameDark, stroke: 'none' }));

  // Pine garland along awning top when 3/3 lit
  if (isFullLit) {
    for (let gx = 10; gx <= 380; gx += 18) {
      awning.appendChild(el('ellipse', {
        cx: gx,
        cy: 77,
        rx: 10.5,
        ry: 3.8,
        fill: gx % 36 === 10 ? PAL.leafDark : PAL.leafMid,
        stroke: 'none',
      }));
    }
  }
  svg.appendChild(awning);

  // 8. Vivid Borderless Christmas Fairy Lights across awning front (0/3 dim vs 3/3 glowing)
  const lightsG = el('g', {
    class: `clinic-eaves-lights ${isFullLit ? 'full-lit' : 'dim-lit'}`,
    'data-lights-lit': isFullLit ? 'true' : 'false',
  });
  lightsG.appendChild(el('path', {
    d: 'M4 89 Q68 106 130 89 Q195 107 260 89 Q322 106 386 89',
    fill: 'none',
    stroke: isFullLit ? PAL.frameDark : '#6E7A84',
    'stroke-width': 1,
    opacity: isFullLit ? 0.72 : 0.45,
  }));

  const bulbColors = [PAL.goldBright, PAL.coralBright, PAL.mintBright];
  const bulbPts = [
    [22, 94], [52, 98], [82, 98], [112, 94],
    [148, 94], [178, 99], [212, 99], [242, 94],
    [278, 94], [308, 98], [338, 98], [368, 94],
  ];
  bulbPts.forEach(([bx, by], idx) => {
    const col = bulbColors[idx % bulbColors.length];
    const cy = by + 3.2;
    if (isFullLit) {
      lightsG.appendChild(el('circle', { cx: bx, cy, r: 10.2, fill: col, opacity: 0.24, stroke: 'none' }));
      lightsG.appendChild(el('circle', { cx: bx, cy, r: 6.8, fill: PAL.goldSoft, opacity: 0.58, stroke: 'none' }));
    }
    lightsG.appendChild(el('rect', { x: bx - 1.6, y: by - 1.8, width: 3.2, height: 2.8, rx: 0.6, fill: PAL.frame, stroke: 'none' }));
    lightsG.appendChild(el('circle', {
      cx: bx,
      cy,
      r: isFullLit ? 4.6 : 3.4,
      fill: isFullLit ? col : '#CCC4B6',
      opacity: isFullLit ? 1 : 0.72,
      stroke: 'none',
    }));
    if (isFullLit) {
      lightsG.appendChild(el('circle', { cx: bx - 1.3, cy: cy - 1.3, r: 1.4, fill: PAL.cream, stroke: 'none' }));
    }
  });

  // Secondary festive lights along signboard top when 3/3 lit
  if (isFullLit) {
    [96, 120, 144, 168, 222, 246, 270, 294].forEach((sx, idx) => {
      const col = bulbColors[(idx + 1) % bulbColors.length];
      lightsG.appendChild(el('circle', { cx: sx, cy: 15, r: 5.8, fill: col, opacity: 0.28, stroke: 'none' }));
      lightsG.appendChild(el('circle', { cx: sx, cy: 15, r: 2.8, fill: col, stroke: 'none' }));
    });
  }

  svg.appendChild(lightsG);

  // 9. Optional rooftop clinic decor props (only drawn when their id is in decor)
  if (decorSet.has('golden_arch')) {
    const archG = el('g', { class: 'decor-prop decor-golden-arch', 'data-decor': 'golden_arch' });
    append(
      archG,
      // Gold cornice rail along parapet
      el('rect', { x: 0, y: 65, width: 390, height: 3.4, fill: PAL.gold, stroke: 'none' }),
      el('rect', { x: 0, y: 65, width: 390, height: 1.2, fill: PAL.goldBright, stroke: 'none' }),
      // Ornate golden crown arch pediment crowning the signboard
      softPath('M118 16Q156 1 195 1Q234 1 272 16H258Q228 6.5 195 6.5Q162 6.5 132 16Z', PAL.gold, { dx: 1.2, dy: 1.4, shadowOpacity: 0.16 }),
      el('path', { d: 'M130 15Q162 4.5 195 4.5Q228 4.5 260 15H250Q224 8 195 8Q166 8 140 15Z', fill: PAL.goldBright, stroke: 'none' }),
      // Corner golden finials on signboard
      el('circle', { cx: 86, cy: 16, r: 4.2, fill: PAL.goldDark, stroke: 'none' }),
      el('circle', { cx: 86, cy: 15.4, r: 3.2, fill: PAL.goldBright, stroke: 'none' }),
      el('circle', { cx: 304, cy: 16, r: 4.2, fill: PAL.goldDark, stroke: 'none' }),
      el('circle', { cx: 304, cy: 15.4, r: 3.2, fill: PAL.goldBright, stroke: 'none' }),
      // Crown jewel centerpiece
      el('circle', { cx: 195, cy: 6.5, r: 4.8, fill: PAL.goldDark, stroke: 'none' }),
      el('circle', { cx: 195, cy: 6.5, r: 3.6, fill: PAL.cream, stroke: 'none' }),
      sparkleStar(195, 6.5, 3.2, PAL.gold),
      sparkleStar(146, 8, 2.4, PAL.cream),
      sparkleStar(244, 8, 2.4, PAL.cream),
    );
    svg.appendChild(archG);
  }

  if (decorSet.has('promo_banner')) {
    const bannerG = el('g', { class: 'decor-prop decor-promo-banner', 'data-decor': 'promo_banner' });
    const drawPennant = (px, dir) => {
      const fx = dir < 0 ? px - 22 : px + 2;
      return [
        // Pole anchored to parapet
        el('rect', { x: px - 1.3, y: 12, width: 2.6, height: 54, rx: 1, fill: PAL.frame, stroke: 'none' }),
        el('circle', { cx: px, cy: 11.5, r: 2.6, fill: PAL.goldBright, stroke: 'none' }),
        // Swallowtail layered paper banner
        softPath(`M${fx} 16H${fx + 20}V42L${fx + 10} 36.5L${fx} 42Z`, PAL.coralBright, { dx: 1.2, dy: 1.5, shadowOpacity: 0.16 }),
        el('path', { d: `M${fx + 2} 18H${fx + 18}V39L${fx + 10} 34.5L${fx + 2} 39Z`, fill: PAL.goldBright, stroke: 'none' }),
        el('path', { d: `M${fx + 3.6} 19.6H${fx + 16.4}V36.4L${fx + 10} 32.8L${fx + 3.6} 36.4Z`, fill: PAL.coral, stroke: 'none' }),
        sparkleStar(fx + 10, 26.5, 4.2, PAL.cream),
      ];
    };
    append(bannerG, drawPennant(75, -1), drawPennant(315, 1));
    svg.appendChild(bannerG);
  }

  if (decorSet.has('neon_sign')) {
    const neonG = el('g', { class: 'decor-prop decor-neon-sign', 'data-decor': 'neon_sign' });
    append(
      neonG,
      // Layered borderless paper-cut neon bars (pink top/left + cyan bottom/right, zero stroke/filter/blur)
      el('rect', { x: 81.5, y: 12.5, width: 227, height: 5.5, rx: 2.7, fill: '#FF5CA8', opacity: 0.28, stroke: 'none' }),
      el('rect', { x: 81.5, y: 46, width: 227, height: 5.5, rx: 2.7, fill: '#4CE8F5', opacity: 0.28, stroke: 'none' }),
      // Crisp pink neon top + left L-tube
      el('rect', { x: 83.5, y: 14, width: 223, height: 2.4, rx: 1.2, fill: '#FF5CA8', stroke: 'none' }),
      el('rect', { x: 83.5, y: 14, width: 2.4, height: 34, rx: 1.2, fill: '#FF5CA8', stroke: 'none' }),
      el('rect', { x: 86, y: 14.6, width: 218, height: 1, rx: 0.5, fill: '#FFD6EC', opacity: 0.85, stroke: 'none' }),
      // Crisp cyan neon bottom + right L-tube
      el('rect', { x: 83.5, y: 47.6, width: 223, height: 2.4, rx: 1.2, fill: '#4CE8F5', stroke: 'none' }),
      el('rect', { x: 304.1, y: 16, width: 2.4, height: 34, rx: 1.2, fill: '#4CE8F5', stroke: 'none' }),
      el('rect', { x: 86, y: 48.2, width: 218, height: 1, rx: 0.5, fill: '#E6FDFF', opacity: 0.85, stroke: 'none' }),
      // Corner neon star bursts
      el('circle', { cx: 85, cy: 15.2, r: 5.5, fill: '#FF5CA8', opacity: 0.28, stroke: 'none' }),
      sparkleStar(85, 15.2, 3.8, '#FFF0F8'),
      el('circle', { cx: 305, cy: 48.8, r: 5.5, fill: '#4CE8F5', opacity: 0.28, stroke: 'none' }),
      sparkleStar(305, 48.8, 3.8, '#E6FDFF'),
      // Mini neon accent bars along awning eaves
      el('rect', { x: 18, y: 74, width: 76, height: 2.2, rx: 1.1, fill: '#FF5CA8', stroke: 'none' }),
      el('rect', { x: 296, y: 74, width: 76, height: 2.2, rx: 1.1, fill: '#4CE8F5', stroke: 'none' }),
    );
    svg.appendChild(neonG);
  }

  return svg;
}

/**
 * Full-Bleed 390px Sidewalk + Sculpted Borderless Potted Trees + Dashed Yellow Asphalt Street
 * viewBox="0 0 390 56" — trees strictly inside y=3..29 (zero clipping!)
 */
export function createClinicStreetSvg({ lightsUnlocked = false, entrance = false } = {}) {
  const decor = arguments[0]?.decor;
  const decorSet = new Set(Array.isArray(decor) ? decor : []);
  const svg = el('svg', {
    class: 'clinic-street-svg',
    viewBox: '0 0 390 56',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': 'ฟุตบาทและถนนหน้าคลินิก',
  });

  // Building plinth + Sidewalk + Curb (y=0..33)
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 390, height: 5, fill: '#364B59', stroke: 'none' }),
    el('rect', { x: 0, y: 5, width: 390, height: 24, fill: PAL.sidewalk, stroke: 'none' }),
    el('rect', { x: 0, y: 5, width: 390, height: 2.5, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    el('path', {
      d: 'M48 5v24M112 5v24M176 5v24M240 5v24M304 5v24M356 5v24',
      stroke: PAL.sidewalkLine,
      'stroke-width': 1,
      opacity: 0.65,
    }),
    el('rect', { x: 0, y: 29, width: 390, height: 4, fill: PAL.curb, stroke: 'none' }),
  );

  // Asphalt road + yellow dashed centerline (y=33..56)
  append(
    svg,
    el('rect', { x: 0, y: 33, width: 390, height: 19, fill: PAL.asphalt, stroke: 'none' }),
    el('path', {
      d: 'M12 42.5h366',
      fill: 'none',
      stroke: PAL.gold,
      'stroke-width': 2.6,
      'stroke-dasharray': '22 14',
      opacity: 0.9,
    }),
    el('rect', { x: 0, y: 52, width: 390, height: 4, fill: PAL.verge, stroke: 'none' }),
  );

  // F1 entrance threshold: concrete step + sidewalk welcome mat right below the counter's glass door
  if (entrance) {
    append(
      svg,
      el('rect', { x: 9, y: 0, width: 38, height: 6, rx: 1, fill: '#C9BDA6', stroke: 'none' }),
      el('rect', { x: 9, y: 0, width: 38, height: 1.6, fill: '#E4DAC6', stroke: 'none' }),
      el('rect', { x: 9, y: 6, width: 38, height: 1.6, fill: PAL.shadow, opacity: 0.16, stroke: 'none' }),
      el('rect', { x: 13, y: 9, width: 30, height: 7, rx: 1.5, fill: PAL.coralDark, opacity: 0.8, stroke: 'none' }),
      el('rect', { x: 15, y: 10.5, width: 26, height: 4, rx: 1, fill: PAL.goldSoft, opacity: 0.85, stroke: 'none' }),
    );
  }

  // Sculpted organic borderless potted trees on sidewalk (zero stiff triangles, zero clipping!)
  for (const tx of [entrance ? 74 : 26, 364]) {
    const tg = el('g', { class: 'street-xmas-tree' });
    tg.appendChild(el('ellipse', { cx: tx + 1.5, cy: 27.5, rx: 11, ry: 2.2, fill: PAL.shadow, opacity: 0.18, stroke: 'none' }));
    // Terracotta planter
    tg.appendChild(el('path', { d: `M${tx - 6.5} 20.5h13l-2 7h-9z`, fill: PAL.coral, stroke: 'none' }));
    tg.appendChild(el('path', { d: `M${tx + 1} 20.5h5.5l-2 7h-3.5z`, fill: PAL.coralDark, opacity: 0.35, stroke: 'none' }));
    tg.appendChild(el('rect', { x: tx - 7.5, y: 19, width: 15, height: 2.2, rx: 0.8, fill: PAL.coralLight, stroke: 'none' }));
    // Multi-layered sculpted pine/ornamental foliage (rounded scalloped tiers, 3 shades)
    tg.appendChild(el('ellipse', { cx: tx, cy: 16.5, rx: 9.5, ry: 4.5, fill: PAL.leafDark, stroke: 'none' }));
    tg.appendChild(el('ellipse', { cx: tx, cy: 12.2, rx: 7.4, ry: 4.2, fill: PAL.leafMid, stroke: 'none' }));
    tg.appendChild(el('circle', { cx: tx, cy: 8.4, r: 4.6, fill: PAL.leafLight, stroke: 'none' }));
    tg.appendChild(el('circle', { cx: tx - 2, cy: 7.4, r: 2.2, fill: '#9CD3BA', stroke: 'none' }));
    if (lightsUnlocked) {
      tg.appendChild(el('circle', { cx: tx, cy: 3.8, r: 4.5, fill: PAL.goldBright, opacity: 0.35, stroke: 'none' }));
      tg.appendChild(sparkleStar(tx, 3.8, 3.2, PAL.goldBright));
      tg.appendChild(el('circle', { cx: tx - 4.2, cy: 16, r: 1.5, fill: PAL.coralBright, stroke: 'none' }));
      tg.appendChild(el('circle', { cx: tx + 4.2, cy: 16.2, r: 1.5, fill: PAL.goldBright, stroke: 'none' }));
      tg.appendChild(el('circle', { cx: tx, cy: 12, r: 1.4, fill: PAL.cream, stroke: 'none' }));
    } else {
      tg.appendChild(el('circle', { cx: tx, cy: 4.2, r: 1.8, fill: PAL.gold, stroke: 'none' }));
    }
    svg.appendChild(tg);
  }

  // Optional street-level clinic decor props (only drawn when their id is in decor)
  if (decorSet.has('red_carpet')) {
    const carpetG = el('g', { class: 'decor-prop decor-red-carpet', 'data-decor': 'red_carpet' });
    append(
      carpetG,
      // Perspective royal red carpet unrolled from doorway across sidewalk to curb
      el('path', { d: 'M11 4H45L51 31H5Z', fill: PAL.shadow, opacity: 0.16, transform: 'translate(1.2 1.2)', stroke: 'none' }),
      el('path', { d: 'M11 4H45L51 31H5Z', fill: '#B82B3E', stroke: 'none' }),
      el('path', { d: 'M13.5 4H42.5L47.8 30H8.2Z', fill: '#D93B4E', stroke: 'none' }),
      // Gold runner border lines
      el('path', { d: 'M14.5 5L9.8 29.5H12.2L16.5 5Z M41.5 5L46.2 29.5H43.8L39.5 5Z', fill: PAL.goldBright, stroke: 'none' }),
      // Mini gold velvet-rope stanchions flanking the carpet
      [8, 48].map((sx) => [
        el('ellipse', { cx: sx, cy: 27, rx: 3.2, ry: 1.2, fill: PAL.goldDark, stroke: 'none' }),
        el('rect', { x: sx - 1, y: 17, width: 2, height: 10, rx: 0.8, fill: PAL.gold, stroke: 'none' }),
        el('circle', { cx: sx, cy: 16.5, r: 2, fill: PAL.goldBright, stroke: 'none' }),
      ]),
    );
    svg.appendChild(carpetG);
  }

  if (decorSet.has('lucky_tree')) {
    const lx = entrance ? 98 : 54;
    const luckyG = el('g', { class: 'decor-prop decor-lucky-tree', 'data-decor': 'lucky_tree' });
    append(
      luckyG,
      el('ellipse', { cx: lx + 1.2, cy: 27.5, rx: 10.5, ry: 2.2, fill: PAL.shadow, opacity: 0.18, stroke: 'none' }),
      // Ornate gold lucky pot with red auspicious band
      el('path', { d: `M${lx - 7} 19.5H${lx + 7}L${lx + 5} 27.5H${lx - 5}Z`, fill: PAL.gold, stroke: 'none' }),
      el('path', { d: `M${lx + 1} 19.5H${lx + 7}L${lx + 5} 27.5H${lx + 1}Z`, fill: PAL.goldDark, opacity: 0.35, stroke: 'none' }),
      el('rect', { x: lx - 7.8, y: 18, width: 15.6, height: 2.2, rx: 0.9, fill: PAL.goldBright, stroke: 'none' }),
      el('rect', { x: lx - 5.6, y: 22.5, width: 11.2, height: 2.2, rx: 0.8, fill: '#D93B4E', stroke: 'none' }),
      // Trunk + lush rounded jade canopy
      el('rect', { x: lx - 1.5, y: 13.5, width: 3, height: 5.5, fill: PAL.woodDark, stroke: 'none' }),
      el('circle', { cx: lx - 4.5, cy: 12.5, r: 5, fill: '#2B7D5F', stroke: 'none' }),
      el('circle', { cx: lx + 4.5, cy: 12.5, r: 5, fill: '#2B7D5F', stroke: 'none' }),
      el('circle', { cx: lx, cy: 8.8, r: 5.8, fill: '#47A87C', stroke: 'none' }),
      el('circle', { cx: lx - 1.8, cy: 7.4, r: 3.2, fill: '#82D4A8', stroke: 'none' }),
      // Hanging red fortune charms + gold sparkle
      el('rect', { x: lx - 5.2, y: 12, width: 2.4, height: 3.4, rx: 0.6, fill: '#E5424E', stroke: 'none' }),
      el('rect', { x: lx + 3.2, y: 11.5, width: 2.4, height: 3.4, rx: 0.6, fill: '#E5424E', stroke: 'none' }),
      sparkleStar(lx + 7.5, 5.5, 2.8, PAL.goldBright),
    );
    svg.appendChild(luckyG);
  }

  if (decorSet.has('coffee_bar')) {
    const coffeeG = el('g', { class: 'decor-prop decor-coffee-bar', 'data-decor': 'coffee_bar' });
    append(
      coffeeG,
      // Ground shadow
      el('ellipse', { cx: 314, cy: 28, rx: 28, ry: 2.4, fill: PAL.shadow, opacity: 0.18, stroke: 'none' }),
      // Cart support poles
      el('rect', { x: 291, y: 9, width: 2.4, height: 18, fill: PAL.woodDark, stroke: 'none' }),
      el('rect', { x: 334.6, y: 9, width: 2.4, height: 18, fill: PAL.woodDark, stroke: 'none' }),
      // Warm wood coffee bar counter
      softRect(288, 17.5, 52, 10.5, PAL.wood, { rx: 1.8, dx: 1, dy: 1.2, shadowOpacity: 0.16 }),
      el('rect', { x: 291, y: 19.5, width: 46, height: 6.5, rx: 1, fill: PAL.woodLight, stroke: 'none' }),
      el('rect', { x: 286.5, y: 16, width: 55, height: 2.6, rx: 1.2, fill: PAL.cream, stroke: 'none' }),
      // Mini espresso machine + takeaway coffee cup on counter
      el('rect', { x: 295, y: 10.5, width: 11, height: 5.8, rx: 1.2, fill: PAL.steelDark, stroke: 'none' }),
      el('rect', { x: 296.8, y: 12, width: 7.4, height: 2.4, rx: 0.6, fill: PAL.steelLight, stroke: 'none' }),
      el('path', { d: 'M313 11.4H319L318.2 16H313.8Z', fill: PAL.cream, stroke: 'none' }),
      el('rect', { x: 312.5, y: 10.4, width: 7, height: 1.5, rx: 0.7, fill: PAL.coral, stroke: 'none' }),
      el('rect', { x: 313.6, y: 12.8, width: 4.8, height: 1.8, fill: PAL.wood, stroke: 'none' }),
      // Tiny chalkboard menu sign on right side of bar
      el('rect', { x: 324, y: 10.2, width: 8.5, height: 6, rx: 1, fill: PAL.frame, stroke: 'none' }),
      el('rect', { x: 325.4, y: 12, width: 5.6, height: 1.2, rx: 0.5, fill: PAL.goldBright, stroke: 'none' }),
      el('rect', { x: 325.4, y: 14, width: 4, height: 1, rx: 0.5, fill: PAL.cream, stroke: 'none' }),
      // Striped mini cafe awning canopy
      softRect(286, 4.5, 56, 5.2, PAL.coral, { rx: 1.8, dx: 0.8, dy: 1, shadowOpacity: 0.14 }),
      [293, 307, 321, 335].map((ax) => el('rect', { x: ax, y: 4.5, width: 6.5, height: 5.2, fill: PAL.cream, stroke: 'none' })),
      el('rect', { x: 286, y: 8.4, width: 56, height: 1.6, rx: 0.8, fill: PAL.coralDark, opacity: 0.6, stroke: 'none' }),
    );
    svg.appendChild(coffeeG);
  }

  return svg;
}

/**
 * Full-Bleed Borderless Construction Room Slot SVG (viewBox="0 0 180 108")
 */
export function createConstructionSlotSvg() {
  const svg = el('svg', {
    class: 'room-construction-svg',
    viewBox: '0 0 180 108',
    preserveAspectRatio: 'xMidYMax slice',
    'aria-hidden': 'true',
  });

  const defs = el('defs');
  const wallGrad = addLinearGrad(defs, nextUid('kraft'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.kraftTop],
    ['100%', PAL.kraftBot],
  ]);
  const ceilGrad = addLinearGrad(defs, nextUid('cceil'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.shadow, 0.16],
    ['100%', PAL.shadow, 0],
  ]);
  svg.appendChild(defs);

  // Kraft wall gradient
  svg.appendChild(el('rect', { x: 0, y: 0, width: 180, height: 108, fill: wallGrad, stroke: 'none' }));

  // Subtle architectural grid lines (thin, low opacity)
  let gridD = '';
  for (let gx = 18; gx < 180; gx += 18) gridD += `M${gx} 0v90`;
  for (let gy = 18; gy < 90; gy += 18) gridD += `M0 ${gy}h180`;
  svg.appendChild(el('path', { d: gridD, stroke: '#F3DDB8', 'stroke-width': 0.8, opacity: 0.3 }));

  // Recessed ceiling & side cavity shadows
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 180, height: 16, fill: ceilGrad, stroke: 'none' }),
    el('rect', { x: 0, y: 0, width: 5, height: 90, fill: PAL.shadow, opacity: 0.06, stroke: 'none' }),
    el('rect', { x: 175, y: 0, width: 5, height: 90, fill: PAL.shadow, opacity: 0.06, stroke: 'none' }),
  );

  // Raw concrete subfloor strip
  append(
    svg,
    el('rect', { x: 0, y: 90, width: 180, height: 18, fill: '#96704E', stroke: 'none' }),
    el('rect', { x: 0, y: 89, width: 180, height: 2, fill: '#7C5A3D', stroke: 'none' }),
  );

  // Dashed blueprint inset guide + borderless timber barrier
  append(
    svg,
    el('rect', {
      x: 11,
      y: 11,
      width: 158,
      height: 70,
      rx: 2,
      fill: 'none',
      stroke: PAL.goldSoft,
      'stroke-width': 1,
      'stroke-dasharray': '6 4',
      opacity: 0.6,
    }),
    softRect(16, 74, 5.5, 18, PAL.woodLight, { rx: 1, shadowOpacity: 0.1 }),
    softRect(158.5, 74, 5.5, 18, PAL.woodLight, { rx: 1, shadowOpacity: 0.1 }),
    append(
      el('g', { 'data-barricade': 'true' }),
      softRect(15, 80, 150, 5, PAL.goldSoft, { rx: 1, shadowOpacity: 0.1 }),
      el('path', {
        d: 'M24 80l5 5h4l-5-5z M42 80l5 5h4l-5-5z M60 80l5 5h4l-5-5z M78 80l5 5h4l-5-5z M96 80l5 5h4l-5-5z M114 80l5 5h4l-5-5z M132 80l5 5h4l-5-5z M150 80l5 5h4l-5-5z',
        fill: PAL.coral,
        opacity: 0.85,
        stroke: 'none',
      }),
    ),
  );

  return svg;
}

/**
 * One deep, saturated paper colour per room (the laser room set the look), so rooms read apart at a glance.
 * walls: [top, bottom] per level. tint/mid/deep: light, side and darkest tone for that room's furniture.
 */
const ROOM_THEMES = Object.freeze({
  counter: {
    walls: [['#C9694C', '#A34B36'], ['#BF5F44', '#96422F'], ['#AF5139', '#843626']],
    stripe: '#F2A583', panel: '#E08A68', rail: '#F0B48E', floor: '#D9A877', base: '#8A4330', line: '#A87548', rug: '#F6C9A0',
    trim: '#F7DDB6', deep: '#4A2420', lamp: '#2F8580',
  },
  inject_room: {
    walls: [['#2F8F78', '#216A59'], ['#29836D', '#1B5B4C'], ['#22745F', '#154A3E']],
    stripe: '#6CC4A8', panel: '#58B196', rail: '#8ED9C0', floor: '#7DB9A2', base: '#3F8A74', line: '#4C8C77', rug: '#BDEBD8',
    trim: '#A9E6D0', tint: '#BDEBD8', mid: '#82C9AF', deep: '#123F36',
  },
  incision_room: {
    walls: [['#4668B8', '#304B8E'], ['#3E5EAB', '#283F7C'], ['#35529A', '#203368']],
    stripe: '#84A3E8', panel: '#6C8CD6', rail: '#9DB8F2', floor: '#8BA2D2', base: '#5069A8', line: '#5B72AC', rug: '#C3D3F8',
    trim: '#B5CAF8', tint: '#C3D3F8', mid: '#8FA8E0', deep: '#1D2C59', capColor: '#5B4BC2',
  },
  surgery_room: {
    walls: [['#23728E', '#17506A'], ['#1D667F', '#12445B'], ['#18586F', '#0E374B']],
    stripe: '#62B4CE', panel: '#4A9DB8', rail: '#86CCE0', floor: '#78A9BA', base: '#38768D', line: '#477F93', rug: '#B7E0EC',
    trim: '#A5DDED', tint: '#BCE3EE', mid: '#7FBBCD', deep: '#0E3142',
  },
  laser_room: {
    walls: [['#5A4790', '#41336E'], ['#523F88', '#382B62'], ['#4A377F', '#30244F']],
    stripe: '#8E78C8', panel: '#7A64B4', rail: '#A08CD6', floor: '#8475AE', base: '#66569A', line: '#5C4D8C', rug: '#C9B6EC',
  },
  mask_room: {
    walls: [['#7E9A35', '#5B7322'], ['#738E2E', '#50661C'], ['#678026', '#435714']],
    stripe: '#A9C25C', panel: '#96B046', rail: '#C2D67E', floor: '#A9B07C', base: '#5F7526', line: '#7F8950', rug: '#E3EDB8',
    trim: '#DDE9AC', tint: '#D8E4A8', mid: '#AFC26C', deep: '#33420F',
  },
  whiten_room: {
    walls: [['#A0745B', '#835A45'], ['#7A5241', '#583727'], ['#573629', '#3B231A']],
    stripe: '#C9A184', panel: '#A47A62', rail: '#E3C3A8', floor: '#B79580', base: '#4E3226', line: '#8C6A57', rug: '#CDEAF2',
    trim: '#CDEAF2', tint: '#C5E6EE', mid: '#8FC6D4', deep: '#33201A',
  },
  lift_room: {
    walls: [['#9C3B4C', '#722735'], ['#8E3343', '#64202D'], ['#7F2B3A', '#551925']],
    stripe: '#DE8C8C', panel: '#BC5B66', rail: '#F0B3A6', floor: '#C08C86', base: '#5E1F2B', line: '#96605E', rug: '#F9D9C4',
    trim: '#F9D9C4', tint: '#F9D9C4', mid: '#E3A08E', deep: '#421520',
  },
  hair_room: {
    walls: [['#266A43', '#194D30'], ['#205E3B', '#144128'], ['#1B5133', '#103520']],
    stripe: '#6CC48E', panel: '#3C855A', rail: '#A8E2BC', floor: '#95B89A', base: '#1B4B30', line: '#5D8A68', rug: '#D6F0DC',
    trim: '#C9ECD0', tint: '#D4F0DA', mid: '#8AC99C', deep: '#133A25',
  },
  brow_room: {
    walls: [['#C46E78', '#9B4C57'], ['#B8616C', '#8C404B'], ['#A9535E', '#7B343F']],
    stripe: '#F2B2B8', panel: '#D98992', rail: '#FAD2D5', floor: '#CFA69E', base: '#7B3C45', line: '#A87C75', rug: '#FCE2DD',
    trim: '#FCE2DD', tint: '#FDE7E3', mid: '#E8ADA6', deep: '#4D1F28',
  },
  lip_room: {
    walls: [['#9E4A78', '#753159'], ['#8F3F6B', '#67284D'], ['#7E345E', '#571F40']],
    stripe: '#F4A6D2', panel: '#C26699', rail: '#FACAE6', floor: '#C99EB6', base: '#5E2447', line: '#9E708B', rug: '#FAD9EC',
    trim: '#FCE0F0', tint: '#FDEAF5', mid: '#E6A1C7', deep: '#421632',
  },
  pr_office: {
    walls: [['#A8477F', '#7E2F60'], ['#9B3D74', '#6D2652'], ['#8B3266', '#5A1D44']],
    stripe: '#DB82B4', panel: '#C566A0', rail: '#EBA3CB', floor: '#BD86A6', base: '#83406A', line: '#925A7C', rug: '#F6C6DE',
    trim: '#F4BEDA', tint: '#F6C6DE', mid: '#DB92B9', deep: '#451636',
  },
  photo_studio: {
    walls: [['#C98A2E', '#9A631C'], ['#BC7D26', '#885516'], ['#AB6F1F', '#744611']],
    stripe: '#F0BE68', panel: '#DDA148', rail: '#F6D08C', floor: '#C9A06A', base: '#85561F', line: '#9A7038', rug: '#FBE0AC',
    trim: '#FBE0AC', deep: '#4A2E10',
  },
  vip_lounge: {
    walls: [['#73717C', '#54525D'], ['#615F6B', '#444250'], ['#4B4956', '#302E3A']],
    stripe: '#B9B2C0', panel: '#8B8894', rail: '#D9D2DC', floor: '#B3A595', base: '#3A3843', line: '#8A7D70', rug: '#F1DDBB',
    trim: '#F1DDBB', tint: '#F1DDBB', mid: '#CFA877', deep: '#2A2833',
  },
  recovery_ward: {
    walls: [['#E3D3A6', '#C9B47C'], ['#DCC994', '#BDA568'], ['#D2BB7E', '#AC9152']],
    stripe: '#FFF6D8', panel: '#F0E2B8', rail: '#FFF6DC', floor: '#BFA98A', base: '#8D7650', line: '#97825F', rug: '#C9C3EA',
    trim: '#FFF3D2', tint: '#DAD5F3', mid: '#A9A1D8', deep: '#4C4478',
  },
  stairs_f2: {
    walls: [['#5B7488', '#3F5568'], ['#5B7488', '#3F5568'], ['#5B7488', '#3F5568']],
    floor: '#8FA3B0', base: '#3A4F60', line: '#647A89',
    trim: '#E8D3A6', deep: '#22333F',
  },
  stairs_f3: {
    walls: [['#8A6170', '#61414E'], ['#8A6170', '#61414E'], ['#8A6170', '#61414E']],
    floor: '#B79AA5', base: '#573A46', line: '#8E707B',
    trim: '#E8D3A6', deep: '#3A2430',
  },
});

/**
 * Full-Bleed Borderless Layered Papercut Room Interior SVG (viewBox="0 0 180 108")
 * Features:
 * - Deep wall colour per room from ROOM_THEMES, soft top-to-bottom <linearGradient>
 * - Recessed ceiling & side cavity shadows
 * - Sculpted borderless furniture with floor drop shadows
 * - Clear Lv.1 / Lv.2 / Lv.3 progression
 */
export function createRoomInteriorSvg(roomType, level = 1, opts = {}) {
  const lv = Math.max(1, Math.min(3, Number(level) || 1));
  const svg = el('svg', {
    class: 'room-interior-svg',
    viewBox: '0 0 180 108',
    preserveAspectRatio: 'xMidYMax slice',
    'aria-hidden': 'true',
  });

  const theme = ROOM_THEMES[roomType] || ROOM_THEMES.counter;
  const pair = theme.walls[lv - 1];

  const defs = el('defs');
  const wallGrad = addLinearGrad(defs, nextUid('wall'), '0%', '0%', '0%', '100%', [
    ['0%', pair[0]],
    ['100%', pair[1]],
  ]);
  const ceilGrad = addLinearGrad(defs, nextUid('ceil'), '0%', '0%', '0%', '100%', [
    ['0%', PAL.shadow, 0.18],
    ['50%', PAL.shadow, 0.05],
    ['100%', PAL.shadow, 0],
  ]);
  const leftGrad = addLinearGrad(defs, nextUid('wl'), '0%', '0%', '100%', '0%', [
    ['0%', PAL.shadow, 0.14],
    ['100%', PAL.shadow, 0],
  ]);
  const rightGrad = addLinearGrad(defs, nextUid('wr'), '100%', '0%', '0%', '0%', [
    ['0%', PAL.shadow, 0.14],
    ['100%', PAL.shadow, 0],
  ]);
  svg.appendChild(defs);

  // 1. Full-bleed gradient back wall
  svg.appendChild(el('rect', { x: 0, y: 0, width: 180, height: 108, fill: wallGrad, stroke: 'none' }));

  // Lv.3 VIP vertical pastel-gold wallpaper stripes
  if (lv >= 3 && !/^stairs_/.test(roomType)) {
    for (let sx = 0; sx < 180; sx += 16) {
      svg.appendChild(el('rect', { x: sx, y: 0, width: 7.5, height: 88, fill: theme.stripe, opacity: 0.16, stroke: 'none' }));
    }
  }

  // Lv.2+ Wainscoting wall paneling + thin gold picture rail
  if (lv >= 2 && !/^stairs_/.test(roomType)) {
    append(
      svg,
      el('rect', { x: 0, y: 60, width: 180, height: 28, fill: theme.panel, opacity: 0.38, stroke: 'none' }),
      el('rect', { x: 0, y: 59, width: 180, height: lv >= 3 ? 2 : 1.4, fill: lv >= 3 ? PAL.gold : theme.rail, stroke: 'none' }),
    );
  }

  // Lv.3 Ornate gold crown molding along ceiling
  if (lv >= 3 && !/^stairs_/.test(roomType)) {
    append(
      svg,
      el('rect', { x: 0, y: 0, width: 180, height: 4.5, fill: PAL.gold, stroke: 'none' }),
      el('rect', { x: 0, y: 4.5, width: 180, height: 1.5, fill: PAL.goldDark, opacity: 0.45, stroke: 'none' }),
    );
  }

  // 2. Floor & baseboard (y=88..108)
  append(
    svg,
    el('rect', { x: 0, y: 88, width: 180, height: 20, fill: theme.floor, stroke: 'none' }),
    el('rect', { x: 0, y: 85.5, width: 180, height: 3, fill: theme.base, stroke: 'none' }),
  );
  let floorD = '';
  for (let fx = 30; fx < 180; fx += 30) floorD += `M${fx} 89v19`;
  svg.appendChild(el('path', {
    d: floorD,
    stroke: theme.line,
    'stroke-width': 0.85,
    opacity: 0.35,
  }));

  // Lv.3 Plush VIP accent rug on the floor (borderless!)
  if (lv >= 3 && !/^stairs_/.test(roomType)) {
    append(
      svg,
      el('rect', { x: 26, y: 94.5, width: 128, height: 8.5, rx: 4, fill: theme.rug, stroke: 'none' }),
      el('rect', { x: 30, y: 96.5, width: 120, height: 4.5, rx: 2, fill: PAL.goldSoft, opacity: 0.7, stroke: 'none' }),
    );
  }

  // 3. Room-specific borderless furniture & props
  if (roomType === 'counter') {
    drawCounterInterior(svg, lv, opts);
  } else if (roomType === 'inject_room') {
    drawInjectRoomInterior(svg, lv);
  } else if (roomType === 'incision_room') {
    drawIncisionRoomInterior(svg, lv);
  } else if (roomType === 'surgery_room') {
    drawSurgeryRoomInterior(svg, lv);
  } else if (roomType === 'laser_room') {
    drawLaserRoomInterior(svg, lv);
  } else if (roomType === 'pr_office') {
    drawPrOfficeInterior(svg, lv);
  } else if (roomType === 'photo_studio') {
    drawPhotoStudioInterior(svg, lv);
  } else if (roomType === 'mask_room') {
    drawMaskRoomInterior(svg, lv);
  } else if (roomType === 'whiten_room') {
    drawWhitenRoomInterior(svg, lv);
  } else if (roomType === 'lift_room') {
    drawLiftRoomInterior(svg, lv);
  } else if (roomType === 'hair_room') {
    drawHairRoomInterior(svg, lv);
  } else if (roomType === 'brow_room') {
    drawBrowRoomInterior(svg, lv);
  } else if (roomType === 'lip_room') {
    drawLipRoomInterior(svg, lv);
  } else if (roomType === 'vip_lounge') {
    drawVipLoungeInterior(svg, lv);
  } else if (roomType === 'recovery_ward') {
    drawRecoveryWardInterior(svg, lv);
  } else if (/^stairs_f\d$/.test(roomType)) {
    drawStairsInterior(svg, roomType);
  }

  if (opts.people) dressPeople(svg, roomType, opts.people);

  // 4. Recessed cavity shading on top & side edges
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 180, height: 18, fill: ceilGrad, stroke: 'none' }),
    el('rect', { x: 0, y: 0, width: 10, height: 108, fill: leftGrad, stroke: 'none' }),
    el('rect', { x: 170, y: 0, width: 10, height: 108, fill: rightGrad, stroke: 'none' }),
  );

  return svg;
}

function drawBorderlessChandelier(svg, cx) {
  append(
    svg,
    // Soft ambient warm halo cone
    el('polygon', { points: `${cx - 18},20 ${cx + 18},20 ${cx + 42},88 ${cx - 42},88`, fill: PAL.goldBright, opacity: 0.1, stroke: 'none' }),
    el('rect', { x: cx - 1, y: 4, width: 2, height: 12, fill: PAL.goldDark, stroke: 'none' }),
    el('path', { d: `M${cx - 17} 17 Q${cx} 25 ${cx + 17} 17 Q${cx} 21 ${cx - 17} 17z`, fill: PAL.gold, stroke: 'none' }),
    el('circle', { cx: cx - 14, cy: 17, r: 4.2, fill: PAL.goldBright, opacity: 0.4, stroke: 'none' }),
    el('circle', { cx, cy: 20, r: 4.8, fill: PAL.goldBright, opacity: 0.45, stroke: 'none' }),
    el('circle', { cx: cx + 14, cy: 17, r: 4.2, fill: PAL.goldBright, opacity: 0.4, stroke: 'none' }),
    el('circle', { cx: cx - 14, cy: 17, r: 2.1, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx, cy: 20, r: 2.4, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: cx + 14, cy: 17, r: 2.1, fill: PAL.cream, stroke: 'none' }),
  );
}

/**
 * Borderless glass entrance door for the F1 counter (left wall, opens onto the sidewalk).
 * Slate door frame as filled rects (no outlines), 2-tone glass + diagonal sheen,
 * tiny hanging OPEN sign and a kraft doormat at the threshold.
 */
function drawGlassEntrance(svg, lv) {
  const frame = lv >= 3 ? PAL.goldDark : '#365266';
  append(
    svg,
    // Soft door cast shadow & lower-proportioned borderless frame (y: 44..103, clear below top tag)
    el('rect', { x: 5, y: 44, width: 32, height: 59, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    el('rect', { x: 6, y: 44, width: 30, height: 59, rx: 1.5, fill: frame, stroke: 'none', 'data-door-frame': 'true' }),
    // Two-tone glass panes
    el('rect', { x: 8.5, y: 46.5, width: 12, height: 50, fill: '#CFE8EE', stroke: 'none' }),
    el('rect', { x: 21.5, y: 46.5, width: 12, height: 50, fill: '#BCDDE5', stroke: 'none' }),
    // Subtle diagonal glass reflections (stroke="none")
    el('polygon', { points: '8.5,56 17,46.5 20.5,46.5 8.5,61', fill: '#FFFFFF', opacity: 0.35, stroke: 'none' }),
    el('polygon', { points: '21.5,75 33.5,61 33.5,66 21.5,80', fill: '#FFFFFF', opacity: 0.3, stroke: 'none' }),
    // Mini vertical door handles
    el('rect', { x: 17.5, y: 73, width: 2, height: 10, rx: 1, fill: PAL.steelLight, stroke: 'none' }),
    el('rect', { x: 22.5, y: 73, width: 2, height: 10, rx: 1, fill: PAL.steelLight, stroke: 'none' }),
    // Bottom kickplate
    el('rect', { x: 8.5, y: 94.5, width: 25, height: 6.5, fill: frame, opacity: 0.55, stroke: 'none' }),
    // Hanging cord + OPEN sign centered cleanly inside the glass (y: 57..66)
    el('rect', { x: 20.6, y: 46.5, width: 0.8, height: 10.5, fill: PAL.steelDark, opacity: 0.55, stroke: 'none' }),
    el('rect', { x: 11.5, y: 57, width: 19, height: 9, rx: 1.8, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 11.5, y: 57, width: 19, height: 2, rx: 1, fill: PAL.coralLight, opacity: 0.65, stroke: 'none' }),
    el('text', {
      x: 21,
      y: 63.6,
      'text-anchor': 'middle',
      'font-size': 5.2,
      'font-weight': 800,
      fill: '#FFFDF8',
      'letter-spacing': 0.3,
    }, 'OPEN'),
    // Threshold doormat hugging the bottom edge (y: 102..107.5) connecting to the sidewalk
    el('ellipse', { cx: 21, cy: 107, rx: 17, ry: 1.5, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    el('rect', { x: 6, y: 102.5, width: 30, height: 4.5, rx: 1.2, fill: PAL.coralDark, opacity: 0.88, stroke: 'none' }),
    el('rect', { x: 8, y: 103.5, width: 26, height: 2.5, rx: 0.8, fill: PAL.goldSoft, opacity: 0.85, stroke: 'none' }),
  );
}

function drawTallLuxuryPlant(svg, px, baseY = 96) {
  append(
    svg,
    el('ellipse', { cx: px + 1, cy: baseY, rx: 9, ry: 2.2, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    el('path', { d: `M${px - 6.5} ${baseY - 12}h13l-2 12h-9z`, fill: PAL.gold, stroke: 'none' }),
    el('path', { d: `M${px + 1} ${baseY - 12}h5.5l-2 12h-3.5z`, fill: PAL.goldDark, opacity: 0.3, stroke: 'none' }),
    el('path', { d: `M${px} ${baseY - 12} Q${px - 12} ${baseY - 23} ${px - 6} ${baseY - 34} Q${px} ${baseY - 25} ${px} ${baseY - 12}Z`, fill: PAL.leafDark, stroke: 'none' }),
    el('path', { d: `M${px} ${baseY - 12} Q${px + 12} ${baseY - 22} ${px + 7} ${baseY - 33} Q${px} ${baseY - 24} ${px} ${baseY - 12}Z`, fill: PAL.leafMid, stroke: 'none' }),
    el('path', { d: `M${px} ${baseY - 13} Q${px - 3.5} ${baseY - 29} ${px} ${baseY - 38} Q${px + 4.5} ${baseY - 28} ${px} ${baseY - 13}Z`, fill: PAL.leafLight, stroke: 'none' }),
  );
}

/** Filled round-ended bar between two points (arms, handles): never a thick stroke */
function paperLimb(x1, y1, x2, y2, w, fill) {
  const len = Math.hypot(x2 - x1, y2 - y1) + w;
  const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return el('rect', { x: x1 - w / 2, y: y1 - w / 2, width: len, height: w, rx: w / 2, fill, transform: `rotate(${deg.toFixed(2)} ${x1} ${y1})`, stroke: 'none' });
}

/** Layer that holds one role, so a room can be shown with or without its people */
function who(svg, role) {
  const g = el('g', { class: `who-${role}` });
  svg.appendChild(g);
  return g;
}

/**
 * Locked scene, swapped people: the room is drawn once and only the people change.
 * people = { staff, patient }, each a look, true (stock art) or null (nobody there).
 * The 'work' layer (reaching arms, laser beam) needs a patient on the couch.
 */
function dressPeople(svg, roomType, { staff = null, patient = null }) {
  const layers = (role) => [...svg.querySelectorAll(`.who-${role}`)];
  if (!staff) layers('staff').forEach((g) => g.remove());
  if (!patient) layers('patient').forEach((g) => g.remove());
  if (!staff || !patient) layers('work').forEach((g) => g.remove());
  const recolor = (g, map) => g.querySelectorAll('[fill]').forEach((n) => {
    if (map[n.getAttribute('fill')]) n.setAttribute('fill', map[n.getAttribute('fill')]);
  });
  const dress = (g, look, isStaff) => {
    // In surgery the lead doctor is drawn last; the assistant keeps the stock face
    const last = (cls) => [...g.querySelectorAll(cls)].pop();
    const head = last('.room-head');
    const torso = last('.room-torso');
    if (!head) return;
    const covered = roomType === 'laser_room' || (isStaff ? roomType === 'incision_room' : /^(incision|surgery)_room$/.test(roomType));
    const next = createPersonHead(look, head.getAttribute('data-mood'), { back: !torso, eyewear: !covered });
    for (const a of ['class', 'data-mood', 'transform']) next.setAttribute(a, head.getAttribute(a));
    const frame = head.parentNode;
    head.replaceWith(next);
    g.querySelectorAll('.room-back').forEach((n) => n.remove());
    if (torso) {
      const back = el('g', { class: 'room-back', transform: frame.getAttribute('transform') });
      const hair = createRoomBackHair(look);
      hair.setAttribute('transform', next.getAttribute('transform'));
      back.appendChild(hair);
      torso.before(back);
      const wear = isStaff
        ? { outfit: torso.getAttribute('data-outfit'), outfitColor: torso.getAttribute('data-color'), skin: skinOf(look) }
        : look;
      const body = createRoomBody(wear, torso.getAttribute('data-arms'));
      for (const a of ['class', 'data-arms', 'transform']) body.setAttribute(a, torso.getAttribute(a));
      torso.replaceWith(body);
    }
    recolor(g, { '#F1C9A8': skinOf(look), ...(isStaff ? {} : { '#D9A233': shadeColor(look.outfitColor, 0.9), '#C68B24': shadeColor(look.outfitColor, 0.8) }) });
  };
  if (staff && staff !== true) {
    layers('staff').forEach((g) => dress(g, staff, true));
    layers('work').forEach((g) => recolor(g, { '#F1C9A8': skinOf(staff) }));
  }
  if (patient && patient !== true) layers('patient').forEach((g) => dress(g, patient, false));
}

/** Full House head, same family as the close-up client bust. (0,0) is the middle of the face. */
function paperHead(cx, cy, s, o = {}) {
  const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${o.rot || 0}) scale(${s})` });
  const hairStyle = o.bun ? 'bun' : ({ short: 'short_male', long: 'long' }[o.style] || 'bob');
  const mood = o.eyes === 'closed' ? 'closed' : o.mouth === 'nervous' ? 'nervous' : 'calm';
  const head = createRoomHead({ hairStyle, hairColor: o.hair || '#3B2923', cheek: '#F09B9B' }, mood);
  head.setAttribute('class', 'room-head');
  head.setAttribute('data-mood', mood);
  head.setAttribute('transform', 'translate(-21.5 -17.5) scale(0.43 0.41)');
  g.appendChild(head);
  if (o.mask) {
    append(
      g,
      el('path', { d: 'M-10 4.6Q0 2.8 10 4.6Q8.6 13 0 14Q-8.6 13 -10 4.6Z', fill: o.mask, stroke: 'none' }),
      el('path', { d: 'M-6 7.8Q0 6.8 6 7.8V8.9Q0 7.9 -6 8.9Z', fill: PAL.shadow, opacity: 0.16, stroke: 'none' }),
    );
  }
  if (o.cap) {
    append(
      g,
      el('path', { d: 'M-11.6 -2Q-13 -16 0 -16.4Q13 -16 11.6 -2Q0 -8 -11.6 -2Z', fill: o.cap, stroke: 'none' }),
      el('path', { d: 'M-11.6 -2Q0 -8 11.6 -2V-4.3Q0 -10 -11.6 -4.3Z', fill: PAL.cream, opacity: 0.45, stroke: 'none' }),
    );
  }
  return g;
}

/** Long hair that hangs behind the body; same numbers as the paperHead it belongs to */
function paperLongHair(cx, cy, s, hair) {
  const g = el('g', { class: 'room-back', transform: `translate(${cx} ${cy}) scale(${s})` });
  const back = createRoomBackHair({ hairStyle: 'long', hairColor: hair });
  back.setAttribute('transform', 'translate(-21.5 -17.5) scale(0.43 0.41)');
  g.appendChild(back);
  return g;
}

/** Full House body. A cream coat is the doctor's coat with the `inner` colour under it. */
function paperTorso(cx, topY, coat, inner, arms = 'both') {
  const doctor = coat === PAL.cream;
  const outfit = doctor ? 'coat' : 'shirt';
  const outfitColor = doctor ? inner : coat;
  const body = createRoomBody({ outfit, outfitColor }, arms);
  for (const [k, v] of Object.entries({ class: 'room-torso', 'data-outfit': outfit, 'data-color': outfitColor, 'data-arms': arms })) body.setAttribute(k, v);
  body.setAttribute('transform', `translate(${cx - 20.5} ${topY - 31.5}) scale(0.41)`);
  return body;
}

/** Treatment couch in the room's own tint, same cut as the laser couch */
function drawPaperCouch(svg, t, trim) {
  append(
    svg,
    el('ellipse', { cx: 68, cy: 96.5, rx: 42, ry: 3, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
    softRect(52, 82, 38, 13, t.deep, { rx: 2, shadowOpacity: 0.2 }),
    el('rect', { x: 55, y: 85, width: 32, height: 2, rx: 1, fill: trim, opacity: 0.85, stroke: 'none' }),
    softPath('M24 56Q30 51 36 58L48 73H107Q112 73 112 78T106 83H46Q39 83 35 77L23 62Q21 59 24 56Z', t.tint, { shadowOpacity: 0.22 }),
    el('path', { d: 'M35 77L23 62Q21 59 24 56L41 77.5H111Q110 83 106 83H46Q39 83 35 77Z', fill: t.mid, stroke: 'none' }),
  );
}

/** Straight bed for the two procedure rooms */
function drawPaperBed(svg, t, trim, x, w) {
  append(
    svg,
    el('ellipse', { cx: x + w / 2, cy: 96.5, rx: w / 2 + 3, ry: 3, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(x + w / 2 - 19, 82, 38, 13, t.deep, { rx: 2, shadowOpacity: 0.2 }),
    el('rect', { x: x + w / 2 - 16, y: 86, width: 32, height: 2, rx: 1, fill: trim, opacity: 0.85, stroke: 'none' }),
    softRect(x, 72, w, 11, t.tint, { rx: 4, shadowOpacity: 0.22 }),
    el('path', { d: `M${x} 78H${x + w}V79Q${x + w} 83 ${x + w - 4} 83H${x + 4}Q${x} 83 ${x} 79Z`, fill: t.mid, stroke: 'none' }),
  );
}

function drawPendantLamp(svg, cx, shade, topY = 27, coneX = cx) {
  append(
    svg,
    el('polygon', { points: `${cx - 9},${topY + 7} ${cx + 9},${topY + 7} ${coneX + 27},88 ${coneX - 27},88`, fill: '#FFF0B8', opacity: 0.13, stroke: 'none' }),
    el('rect', { x: cx - 0.7, y: 0, width: 1.4, height: topY, fill: PAL.goldDark, stroke: 'none' }),
    softPath(`M${cx - 10} ${topY + 7}Q${cx - 9} ${topY - 2} ${cx} ${topY - 2}Q${cx + 9} ${topY - 2} ${cx + 10} ${topY + 7}Z`, shade, { shadowOpacity: 0.2 }),
    el('ellipse', { cx, cy: topY + 7, rx: 7, ry: 1.9, fill: PAL.goldBright, stroke: 'none' }),
  );
}

/** Shelf with small colourful product bottles */
function drawBottleShelf(svg, x, y, w, trim, cols) {
  const step = w / cols.length;
  append(
    svg,
    cols.map((c, i) => {
      const h = [8, 10.5, 7][i % 3];
      const bx = x + step * i + step / 2 - 2.6;
      return [
        el('rect', { x: bx, y: y - h, width: 5.2, height: h, rx: 1.3, fill: c, stroke: 'none' }),
        el('rect', { x: bx + 1, y: y - h - 1.8, width: 3.2, height: 2.2, rx: 0.7, fill: PAL.cream, stroke: 'none' }),
        el('rect', { x: bx + 1, y: y - h * 0.6, width: 3.2, height: 2, rx: 0.5, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
      ];
    }),
    softRect(x, y, w, 2.6, trim, { rx: 1, shadowOpacity: 0.22 }),
  );
}

function drawCounterInterior(svg, lv, opts) {
  const t = ROOM_THEMES.counter;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const hasQueue = opts.hasQueue !== false;
  const hasEntrance = opts.entrance === true;

  // Lit arch behind the receptionist
  append(
    svg,
    softPath('M61 66V44Q61 22 84 22T107 44V66Z', trim, { shadowOpacity: 0.2 }),
    el('path', { d: 'M63.5 66V44.5Q63.5 24.5 84 24.5T104.5 44.5V66Z', fill: '#F6C9A0', stroke: 'none' }),
    el('path', { d: 'M69 66V46Q69 30 84 30T99 46V66Z', fill: '#FFE3B5', stroke: 'none' }),
  );
  drawBottleShelf(svg, 109, 56, 19, trim, [PAL.mintBright, PAL.goldBright, '#8FD3E8']);
  if (!hasEntrance) drawBottleShelf(svg, 34, 56, 22, trim, [PAL.goldBright, '#8FD3E8', PAL.mintBright]);
  if (hasEntrance) drawGlassEntrance(svg, lv);
  if (lv >= 2) {
    // Queue screen beside the door, second light
    append(
      svg,
      softRect(41, 41, 17, 13, t.deep, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 43, y: 43, width: 13, height: 9, rx: 1, fill: '#2B5E60', stroke: 'none' }),
      el('path', { d: 'M46 45.5h2v4h-2zM49.5 45.5h4v1.6h-4zM49.5 48h4v1.6h-4z', fill: '#7CF0D0', stroke: 'none' }),
    );
  }
  if (vip) drawBorderlessChandelier(svg, 84);

  // Receptionist: teal uniform and headset
  append(
    who(svg, 'staff'),
    paperTorso(84, 60, '#2F8580', PAL.cream),
    paperHead(84, 48, 0.86, { bun: true, hair: '#3B2923' }),
    el('path', { d: 'M71.8 46Q72 35.2 84 35.2T96.2 46H94.4Q94 37 84 37T73.6 46Z', fill: '#2F8580', stroke: 'none' }),
    el('rect', { x: 70.5, y: 45, width: 4, height: 7, rx: 2, fill: PAL.goldBright, stroke: 'none' }),
    el('rect', { x: 93.5, y: 45, width: 4, height: 7, rx: 2, fill: PAL.goldBright, stroke: 'none' }),
  );

  // Desk: deep teal paper front, lit edge, cross badge
  const face = vip ? '#1F5F5D' : '#2F7F7A';
  append(
    svg,
    el('ellipse', { cx: 85, cy: 96.5, rx: 47, ry: 3.2, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(42, 68, 86, 27, face, { rx: 2.5, shadowOpacity: 0.26 }),
    el('path', { d: 'M49 74h1.6v19H49zM56 74h1.6v19H56zM63 74h1.6v19H63zM107 74h1.6v19H107zM114 74h1.6v19H114zM121 74h1.6v19H121z', fill: '#184E4D', opacity: 0.55, stroke: 'none' }),
    el('rect', { x: 44, y: 70.5, width: 82, height: 2, rx: 1, fill: PAL.goldBright, stroke: 'none' }),
    el('circle', { cx: 85, cy: 81, r: 7.4, fill: trim, stroke: 'none' }),
    el('circle', { cx: 85, cy: 81, r: 6, fill: PAL.cream, stroke: 'none' }),
    el('path', { d: 'M83.6 77h2.8v2.6h2.6v2.8h-2.6v2.6h-2.8v-2.6h-2.6v-2.8h2.6z', fill: PAL.coral, stroke: 'none' }),
    softRect(38, 65, 94, 5, vip ? PAL.gold : '#F7DDB6', { rx: 2, shadowOpacity: 0.24, rim: true }),
    // Laptop, booking cards, flowers
    el('path', { d: 'M100 65l3-10h13l-3 10z', fill: t.deep, stroke: 'none' }),
    el('path', { d: 'M102.3 63.5l2.2-7h9l-2.2 7z', fill: '#7CF0D0', stroke: 'none' }),
    el('rect', { x: 46, y: 62, width: 13, height: 3, rx: 1, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 47.5, y: 60, width: 11, height: 2.4, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: 123, cy: 57.5, r: 3, fill: '#F49AA8', stroke: 'none' }),
    el('circle', { cx: 127, cy: 58.5, r: 2.4, fill: PAL.goldBright, stroke: 'none' }),
    el('path', { d: 'M121.5 60h7l-1 5h-5z', fill: PAL.cream, stroke: 'none' }),
  );
  if (lv < 3) {
    drawPendantLamp(svg, 119, t.lamp, 26);
  }
  if (!hasEntrance) {
    if (vip) drawTallLuxuryPlant(svg, 20, 96);
    else drawLayeredBushPot(svg, 20, 96, 0.95, false);
  }

  // Waiting client with a thought bubble
  if (hasQueue) {
    append(
      who(svg, 'patient'),
      el('ellipse', { cx: 154, cy: 96.5, rx: 13, ry: 2.6, fill: PAL.shadow, opacity: 0.28, stroke: 'none' }),
      el('rect', { x: 146, y: 86, width: 6, height: 10, rx: 1.5, fill: '#3C2F57', stroke: 'none' }),
      el('rect', { x: 156, y: 86, width: 6, height: 10, rx: 1.5, fill: '#33284B', stroke: 'none' }),
      paperLongHair(154, 53, 0.86, '#6A3F2C'),
      paperTorso(154, 65, '#F0B93F', '#FFF1CB', 'none'),
      paperLimb(145, 73, 150, 81, 4.6, '#D9A233'),
      paperLimb(163, 73, 157, 81, 4.6, '#C68B24'),
      softRect(149, 77, 10, 8, '#8A6BC4', { rx: 1.6, shadowOpacity: 0.16 }),
      el('path', { d: 'M151.5 77Q154 72.5 156.5 77H155.3Q154 74.5 152.7 77Z', fill: '#6A4EA0', stroke: 'none' }),
      paperHead(154, 53, 0.86, { style: 'long', hair: '#6A3F2C', fringe: '#82503A', look: -1 }),
      softRect(127, 40, 16, 9.5, PAL.cream, { rx: 4.5, shadowOpacity: 0.2 }),
      [131, 135, 139].map((x) => el('circle', { cx: x, cy: 44.7, r: 1.3, fill: PAL.coral, stroke: 'none' })),
    );
  }
  if (vip) append(svg, sparkleStar(66, 34, 2.6), sparkleStar(103, 32, 2.2));
}

function drawInjectRoomInterior(svg, lv) {
  const t = ROOM_THEMES.inject_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;

  if (vip) drawBorderlessChandelier(svg, 72);
  else drawPendantLamp(svg, 66, PAL.cream, 24, 60);
  if (lv >= 2) {
    // Skin chart screen
    append(
      svg,
      softRect(108, 32, 32, 16, t.deep, { rx: 2.4, shadowOpacity: 0.24 }),
      el('ellipse', { cx: 116, cy: 40, rx: 4.2, ry: 5.2, fill: '#F1C9A8', stroke: 'none' }),
      el('circle', { cx: 114.5, cy: 41.5, r: 0.9, fill: PAL.coral, stroke: 'none' }),
      el('circle', { cx: 118, cy: 38.5, r: 0.9, fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M124 43h2v2h-2zM127.5 40h2v5h-2zM131 37.5h2v7.5h-2zM134.5 35.5h2v9.5h-2z', fill: '#7CF0D0', stroke: 'none' }),
    );
  }

  // Doctor behind the couch
  append(
    who(svg, 'staff'),
    paperTorso(88, 58, PAL.cream, '#2FA889'),
    paperHead(88, 46, 0.86, { style: 'short', look: -1.4, hair: '#2F2A35', fringe: '#443C4B' }),
  );
  drawPaperCouch(svg, t, trim);

  // Client under a blanket, unsure about the ampoule
  append(
    who(svg, 'patient'),
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#F1FBF6', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#F3B843', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#FFD985', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(43, 54, 0.96, { rot: -20, style: 'bob', hair: '#7A3F2E', fringe: '#97543D', look: 1.4, mouth: 'nervous' }),
  );
  append(
    who(svg, 'work'),
    // Doctor's arm and a friendly round ampoule pen
    paperLimb(79, 66, 69, 57, 5, '#E4F1EC'),
    el('circle', { cx: 68, cy: 56, r: 2.8, fill: '#F1C9A8', stroke: 'none' }),
    paperLimb(70.5, 57, 61, 52, 4, PAL.cream),
    paperLimb(66, 54.6, 61.5, 52.2, 2.6, '#F48FA0'),
    el('circle', { cx: 58.5, cy: 50.8, r: 1.3, fill: PAL.goldBright, stroke: 'none' }),
    sparkleStar(57.5, 46.5, 2.6, '#EFFFF8'),
  );

  // Trolley with colourful ampoules
  append(
    svg,
    el('ellipse', { cx: 137, cy: 96.5, rx: 20, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    el('circle', { cx: 124, cy: 95, r: 2.6, fill: t.deep, stroke: 'none' }),
    el('circle', { cx: 150, cy: 95, r: 2.6, fill: t.deep, stroke: 'none' }),
    softRect(120, 65, 34, 28, PAL.cream, { rx: 2.5, shadowOpacity: 0.26 }),
    el('rect', { x: 146, y: 65, width: 8, height: 28, rx: 2.5, fill: '#D3E6DF', stroke: 'none' }),
    el('rect', { x: 123, y: 70, width: 28, height: 8, rx: 1.5, fill: t.tint, stroke: 'none' }),
    el('rect', { x: 123, y: 81, width: 28, height: 8, rx: 1.5, fill: t.tint, stroke: 'none' }),
    el('rect', { x: 133, y: 73, width: 8, height: 1.8, rx: 0.9, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 133, y: 84, width: 8, height: 1.8, rx: 0.9, fill: t.deep, stroke: 'none' }),
  );
  drawBottleShelf(svg, 118, 64, 38, trim, ['#F48FA0', PAL.goldBright, '#8FD3E8', PAL.coral]);
  if (vip) {
    drawTallLuxuryPlant(svg, 168, 96);
    append(svg, sparkleStar(147, 46, 2.8), sparkleStar(104, 38, 2.2));
  }
}

/** Client lying on a straight bed: pillow, tucked drape and a sideways head */
function drawLyingClient(svg, x, drape, drapeLight, pillow, headOpts, extra) {
  append(
    svg,
    softRect(x, 65, 25, 9, pillow, { rx: 4, shadowOpacity: 0.16 }),
    softPath(`M${x + 22} 74Q${x + 21} 62 ${x + 34} 61Q${x + 50} 57 ${x + 62} 63Q${x + 74} 61 ${x + 82} 66Q${x + 85} 69 ${x + 84} 76H${x + 23}Z`, drape, { shadowOpacity: 0.18 }),
    el('path', { d: `M${x + 22} 70Q${x + 22} 62 ${x + 34} 61Q${x + 50} 57 ${x + 62} 63Q${x + 74} 61 ${x + 82} 66L${x + 83} 68Q${x + 73} 64.5 ${x + 62} 67Q${x + 48} 61 ${x + 34} 65Q${x + 25} 65.5 ${x + 22} 70Z`, fill: drapeLight, stroke: 'none' }),
  );
  const head = paperHead(x + 13, 58, 0.9, headOpts);
  if (extra) append(head, extra);
  svg.appendChild(head);
}

function drawIncisionRoomInterior(svg, lv) {
  const t = ROOM_THEMES.incision_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;

  if (lv >= 2) {
    // Eyelid design board
    append(
      svg,
      softRect(108, 31, 32, 18, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('path', { d: 'M112 40Q117.5 34 123 40Q117.5 44.5 112 40ZM126 40Q131.5 34 137 40Q131.5 44.5 126 40Z', fill: '#BFD3F5', stroke: 'none' }),
      el('circle', { cx: 117.5, cy: 39.6, r: 2.1, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 131.5, cy: 39.6, r: 2.1, fill: t.deep, stroke: 'none' }),
      el('path', { d: 'M112 36.5Q117.5 31.5 123 36.5M126 36.5Q131.5 31.5 137 36.5', fill: 'none', stroke: PAL.coral, 'stroke-width': 1, 'stroke-dasharray': '1.6 1.2' }),
    );
  }
  if (vip) drawBorderlessChandelier(svg, 122);

  // Doctor with loupe behind the bed, lamp light first so it never washes over a face
  append(
    svg,
    el('polygon', { points: '47,46 65,43 88,72 32,76', fill: '#FFF3C0', opacity: 0.16, stroke: 'none' }),
  );
  append(
    who(svg, 'staff'),
    paperTorso(86, 57, '#79A7F0', '#D8E6FF'),
    paperHead(86, 45, 0.86, { mask: '#D8E6FF', cap: t.capColor, look: -1.4 }),
    el('rect', { x: 77.5, y: 44.6, width: 7, height: 4.6, rx: 2.1, fill: trim, stroke: 'none' }),
    el('rect', { x: 85.6, y: 44.6, width: 7, height: 4.6, rx: 2.1, fill: trim, stroke: 'none' }),
    el('rect', { x: 78.8, y: 45.6, width: 4.4, height: 2.6, rx: 1.3, fill: '#22335F', stroke: 'none' }),
    el('rect', { x: 86.9, y: 45.6, width: 4.4, height: 2.6, rx: 1.3, fill: '#22335F', stroke: 'none' }),
  );

  drawPaperBed(svg, t, trim, 24, 92);
  drawLyingClient(who(svg, 'patient'), 27, '#EF9D86', '#F8BCA9', PAL.cream, { rot: -34, eyes: 'closed', hair: '#4A3550', fringe: '#64496B' }, [
    // Dotted eyelid plan
    el('path', { d: 'M-7 -0.5Q-4 -3 -1 -0.5M1 -0.5Q4 -3 7 -0.5', fill: 'none', stroke: '#5B4BC2', 'stroke-width': 0.9, 'stroke-dasharray': '1.3 1' }),
  ]);
  append(
    who(svg, 'work'),
    paperLimb(77, 65, 64, 58, 5, '#79A7F0'),
    el('circle', { cx: 63, cy: 57.4, r: 2.8, fill: '#CFE6F5', stroke: 'none' }),
    // Marker pen, not a blade
    paperLimb(64.5, 58, 55, 53, 2.8, '#6C5BD0'),
    el('circle', { cx: 53.6, cy: 52.2, r: 1, fill: PAL.cream, stroke: 'none' }),
  );

  // Boom lamp: filled bars over the bed
  append(
    svg,
    paperLimb(13, 94, 13, 44, 3.4, trim),
    paperLimb(13, 44, 52, 40, 3.4, trim),
    el('rect', { x: 6, y: 93, width: 15, height: 3.4, rx: 1.6, fill: t.deep, stroke: 'none' }),
    el('circle', { cx: 13, cy: 44, r: 3.4, fill: PAL.cream, stroke: 'none' }),
    softPath('M46 44Q45 35 55 35Q65 34 67 41Z', PAL.cream, { shadowOpacity: 0.22 }),
    el('ellipse', { cx: 56.5, cy: 43, rx: 9, ry: 2, fill: PAL.goldBright, transform: 'rotate(-8 56.5 43)', stroke: 'none' }),
  );

  // Instrument cart
  append(
    svg,
    el('ellipse', { cx: 142, cy: 96.5, rx: 17, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(127, 66, 30, 28, PAL.cream, { rx: 2.5, shadowOpacity: 0.26 }),
    el('rect', { x: 149, y: 66, width: 8, height: 28, rx: 2.5, fill: '#D3DEF3', stroke: 'none' }),
    el('rect', { x: 130, y: 72, width: 24, height: 7, rx: 1.5, fill: t.tint, stroke: 'none' }),
    el('rect', { x: 130, y: 82, width: 24, height: 7, rx: 1.5, fill: t.tint, stroke: 'none' }),
    el('rect', { x: 138, y: 74.6, width: 8, height: 1.8, rx: 0.9, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 138, y: 84.6, width: 8, height: 1.8, rx: 0.9, fill: t.deep, stroke: 'none' }),
    softRect(123, 62, 38, 4.4, trim, { rx: 2, shadowOpacity: 0.22 }),
    // Gauze roll, tape, jar
    el('circle', { cx: 131, cy: 58, r: 4.2, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: 131, cy: 58, r: 1.6, fill: '#AFC3EC', stroke: 'none' }),
    el('rect', { x: 138, y: 54, width: 6, height: 8, rx: 1.5, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 147, y: 51.5, width: 7, height: 10.5, rx: 1.6, fill: '#7CF0D0', stroke: 'none' }),
    el('rect', { x: 146.5, y: 50, width: 8, height: 2.4, rx: 1, fill: PAL.cream, stroke: 'none' }),
  );
  if (vip) {
    drawTallLuxuryPlant(svg, 169, 96);
    append(svg, sparkleStar(104, 44, 2.4), sparkleStar(162, 46, 2.8));
  }
}

function drawSurgeryRoomInterior(svg, lv) {
  const t = ROOM_THEMES.surgery_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;

  // Twin surgical lamp with light on the bed
  append(
    svg,
    el('polygon', { points: '70,30 116,30 128,74 38,74', fill: '#FFF6CF', opacity: 0.17, stroke: 'none' }),
    el('rect', { x: 91.5, y: 0, width: 3, height: 22, fill: trim, stroke: 'none' }),
    softPath('M67 26Q67 20 93 20T119 26Q119 31 93 31T67 26Z', PAL.cream, { shadowOpacity: 0.24 }),
    el('ellipse', { cx: 93, cy: 28, rx: 22, ry: 3, fill: t.deep, stroke: 'none' }),
    [77, 88, 98, 109].map((x) => [
      el('circle', { cx: x, cy: 28, r: 3.4, fill: PAL.goldBright, opacity: 0.35, stroke: 'none' }),
      el('circle', { cx: x, cy: 28, r: 2, fill: '#FFF3B8', stroke: 'none' }),
    ]),
  );

  // Medicine cabinet under the name tag
  if (lv >= 2) {
    append(
      svg,
      softRect(6, 41, 20, 24, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 8, y: 43, width: 16, height: 9, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 8, y: 54, width: 16, height: 9, rx: 1, fill: t.tint, stroke: 'none' }),
      el('path', { d: 'M10 46h3v6h-3zM18.5 45h3v7h-3z', fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M14.5 47h3v5h-3zM10.5 57.5h3v5.5h-3z', fill: PAL.goldBright, stroke: 'none' }),
      el('path', { d: 'M15 56.5h3v6.5h-3zM19 58h3v5h-3z', fill: '#2FA889', stroke: 'none' }),
    );
  }

  // Two-person team behind the bed
  append(
    who(svg, 'staff'),
    paperTorso(113, 59, '#46B7A8', '#C9F2EA'),
    paperHead(113, 48.5, 0.78, { mask: '#C9F2EA', cap: '#2F9286', look: -1 }),
    paperTorso(82, 57, '#3CA7CF', '#D3F1FB'),
    paperHead(82, 45.5, 0.86, { mask: '#D3F1FB', cap: PAL.coral, look: -1.2 }),
  );

  drawPaperBed(svg, t, trim, 26, 104);
  drawLyingClient(who(svg, 'patient'), 30, '#5CC3B4', '#93E0D3', PAL.cream, { rot: -34, eyes: 'closed', hair: '#5A3A2C', fringe: '#74503E' }, [
    // Soft oxygen mask
    el('path', { d: 'M-5.5 6Q0 1.5 5.5 6Q5.5 12 0 13Q-5.5 12 -5.5 6Z', fill: '#C9F4FF', opacity: 0.92, stroke: 'none' }),
    el('circle', { cx: 0, cy: 8.5, r: 1.6, fill: '#3CA7CF', stroke: 'none' }),
  ]);
  append(
    who(svg, 'work'),
    paperLimb(73, 65, 62, 63, 5, '#3CA7CF'),
    el('circle', { cx: 61, cy: 62.8, r: 2.8, fill: '#D3F1FB', stroke: 'none' }),
    paperLimb(104, 67, 98, 64, 4.6, '#46B7A8'),
    el('circle', { cx: 97, cy: 63.6, r: 2.6, fill: '#C9F2EA', stroke: 'none' }),
    // Small cream towel in hand
    softRect(91, 60, 7, 5, PAL.cream, { rx: 1.4, shadowOpacity: 0.14 }),
  );

  // Vital-signs monitor tower
  append(
    svg,
    el('ellipse', { cx: 153, cy: 96.5, rx: 16, ry: 2.6, fill: PAL.shadow, opacity: 0.28, stroke: 'none' }),
    softRect(142, 72, 22, 22, PAL.cream, { rx: 2.5, shadowOpacity: 0.26 }),
    el('rect', { x: 157, y: 72, width: 7, height: 22, rx: 2.5, fill: '#CBE1EA', stroke: 'none' }),
    el('circle', { cx: 148, cy: 79, r: 2.2, fill: PAL.coral, stroke: 'none' }),
    el('circle', { cx: 154, cy: 79, r: 2.2, fill: PAL.goldBright, stroke: 'none' }),
    el('rect', { x: 145, y: 86, width: 15, height: 2.4, rx: 1.2, fill: trim, stroke: 'none' }),
    softRect(136, 47, 34, 24, PAL.cream, { rx: 3, shadowOpacity: 0.28 }),
    el('rect', { x: 138.5, y: 49.5, width: 29, height: 19, rx: 1.8, fill: '#0E2F40', stroke: 'none' }),
    el('path', { d: 'M141 59.5h5l2.5-5 3 8.5 2.5-4.5h4', fill: 'none', stroke: '#7CF0D0', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    el('path', { d: 'M162 55.2Q160 52 158.8 54.6Q158.8 56.6 162 58.6Q165.2 56.6 165.2 54.6Q164 52 162 55.2Z', fill: PAL.coral, stroke: 'none' }),
    el('path', { d: 'M141 65h9v1.5h-9zM152 65h6v1.5h-6z', fill: PAL.goldBright, stroke: 'none' }),
  );
  if (vip) append(svg, sparkleStar(60, 42, 2.6), sparkleStar(130, 38, 2.6));
}

/**
 * Laser room: deep plum light-proof walls, long articulated-arm machine on the right,
 * and a relaxed client under oversized safety goggles. Key art stays below y=20 (name / Lv tags).
 */
function drawLaserRoomInterior(svg, lv) {
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : '#B9A6E6';
  const armDark = vip ? PAL.goldDark : PAL.steelDark;
  const armLight = vip ? PAL.goldBright : PAL.steelLight;
  const beam = '#7CF0D0';

  // Wall: rack of spare goggles, plus a skin chart from Lv.2 (both clear of the name / Lv tags)
  append(
    svg,
    softRect(76, 43, 27, 3, trim, { rx: 1.2, shadowOpacity: 0.2 }),
    [[83, PAL.coral], [96.5, PAL.mintBright]].map(([gx, col]) => [
      el('path', { d: `M${gx - 5} 46h1.2v4h-1.2zM${gx + 3.8} 46h1.2v4h-1.2z`, fill: '#2A2048', stroke: 'none' }),
      el('rect', { x: gx - 6, y: 49, width: 12, height: 6.5, rx: 3, fill: PAL.cream, stroke: 'none' }),
      el('rect', { x: gx - 4.7, y: 50.3, width: 4.2, height: 4, rx: 1.8, fill: col, stroke: 'none' }),
      el('rect', { x: gx + 0.5, y: 50.3, width: 4.2, height: 4, rx: 1.8, fill: col, stroke: 'none' }),
    ]),
  );
  if (lv >= 2) {
    append(
      svg,
      softRect(108, 38, 15, 20, PAL.cream, { rx: 1.8, shadowOpacity: 0.2 }),
      el('ellipse', { cx: 115.5, cy: 46, rx: 4.6, ry: 5.6, fill: '#F1C9A8', stroke: 'none' }),
      el('circle', { cx: 113.5, cy: 48, r: 0.9, fill: '#94603F', stroke: 'none' }),
      el('circle', { cx: 117.5, cy: 44, r: 0.8, fill: '#94603F', stroke: 'none' }),
      el('rect', { x: 111, y: 54, width: 9, height: 1.6, rx: 0.8, fill: '#8E78C8', stroke: 'none' }),
    );
  }

  // Doctor behind the couch, same goggles as the client (placement from the artist's walking study)
  const doctorHead = paperHead(88, 46, 0.86, { style: 'short', hair: '#4B3126' });
  append(
    doctorHead,
    el('rect', { x: -12, y: -0.5, width: 24, height: 3.2, rx: 1.4, fill: '#2A2048', stroke: 'none' }),
    [-9.4, 0.4].map((gx) => [
      el('rect', { x: gx - 0.8, y: -3.6, width: 10.6, height: 9.4, rx: 4.4, fill: PAL.cream, stroke: 'none' }),
      el('rect', { x: gx + 0.6, y: -2.2, width: 7.8, height: 6.6, rx: 3.2, fill: '#2FA889', stroke: 'none' }),
    ]),
  );
  append(who(svg, 'staff'), paperTorso(88, 58, PAL.cream, '#8E78C8'), doctorHead);

  // Reclining couch
  append(
    svg,
    el('ellipse', { cx: 68, cy: 96.5, rx: 42, ry: 3, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
    softRect(52, 82, 38, 13, '#2F2450', { rx: 2, shadowOpacity: 0.2 }),
    el('rect', { x: 55, y: 85, width: 32, height: 2, rx: 1, fill: trim, opacity: 0.8, stroke: 'none' }),
    softPath('M24 56Q30 51 36 58L48 73H107Q112 73 112 78T106 83H46Q39 83 35 77L23 62Q21 59 24 56Z', '#C6B2EC', { shadowOpacity: 0.22 }),
    el('path', { d: 'M35 77L23 62Q21 59 24 56L41 77.500H111Q110 83 106 83H46Q39 83 35 77Z', fill: '#9C86CF', stroke: 'none' }),
  );

  // Client: blanket, gown, hand, tilted head with huge goggles
  const client = who(svg, 'patient');
  append(
    client,
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#F4F0FA', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#EF9D86', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#F8BCA9', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
  );
  const head = paperHead(44, 53, 0.96, { rot: -22, hair: '#3B2923' });
  append(
    head,
    el('rect', { x: -12, y: -0.5, width: 24, height: 3.4, rx: 1.4, fill: '#2A2048', stroke: 'none' }),
    el('rect', { x: -10.5, y: -4, width: 21, height: 11, rx: 5.2, fill: PAL.cream, stroke: 'none' }),
    el('rect', { x: -9, y: -2.6, width: 8.4, height: 8, rx: 3.7, fill: '#2FA889', stroke: 'none' }),
    el('rect', { x: 0.6, y: -2.6, width: 8.4, height: 8, rx: 3.7, fill: '#2FA889', stroke: 'none' }),
    el('path', { d: 'M-7 2.5L-3.5 -1.8H-1.8L-6 4ZM2.6 2.5L6 -1.8H7.8L3.6 4Z', fill: '#C8FFEE', opacity: 0.75, stroke: 'none' }),
  );
  client.appendChild(head);

  // Machine cabinet
  append(
    svg,
    el('ellipse', { cx: 142, cy: 96.5, rx: 20, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    el('circle', { cx: 131, cy: 95, r: 3, fill: '#211838', stroke: 'none' }),
    el('circle', { cx: 154, cy: 95, r: 3, fill: '#211838', stroke: 'none' }),
    softPath('M127 55Q127 51 131 51H154Q158 51 158 55L160 93H125Z', PAL.cream, { shadowOpacity: 0.26 }),
    el('path', { d: 'M149 51H154Q158 51 158 55L160 93H151Z', fill: '#DCD2EC', stroke: 'none' }),
    softRect(130, 55, 24, 15, '#2A2048', { rx: 2.2, shadowOpacity: 0.12 }),
    el('path', { d: 'M132 63h2v4h-2zM136 60h2v7h-2zM140 62h2v5h-2zM144 58h2v9h-2zM148 61h2v6h-2z', fill: beam, stroke: 'none' }),
    el('circle', { cx: 134, cy: 76, r: 2.4, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 139.5, y: 74.5, width: 12, height: 3, rx: 1.5, fill: '#8E78C8', stroke: 'none' }),
    el('rect', { x: 128.5, y: 83, width: 27, height: 2.6, rx: 1.2, fill: trim, stroke: 'none' }),
  );

  // Long articulated arm, held over the client
  // Filled bars (never thick strokes): [pivot x, pivot y, length, angle]
  const bars = [[137, 52, 18, -90], [137, 34, 34.93, -166.76], [103, 26, 35, 166.8]];
  const bar = ([bx, by, len, deg], y, h, fill, extra = {}) => el('rect', {
    x: bx, y: by + y, width: len, height: h, rx: h / 2, fill, transform: `rotate(${deg} ${bx} ${by})`, stroke: 'none', ...extra,
  });
  append(
    svg,
    append(el('g', { opacity: 0.22, transform: 'translate(1.5 2.2)' }), bars.map((b) => bar(b, -2.6, 5.2, PAL.shadow))),
    bars.map((b) => bar(b, -2.6, 5.2, armDark)),
    bars.map((b) => bar(b, -1.5, 2.2, armLight)),
    [[137, 34], [103, 26]].map(([jx, jy]) => [
      el('circle', { cx: jx, cy: jy, r: 4.4, fill: PAL.cream, stroke: 'none' }),
      el('circle', { cx: jx, cy: jy, r: 2.1, fill: vip ? PAL.goldDark : '#8E78C8', stroke: 'none' }),
    ]),
  );
  // Beam (flat paper wedge) and landing dot on the cheek: only fires when a client is there
  append(
    who(svg, 'work'),
    el('polygon', { points: '61.500,44 65,46 56.500,60.500 53.500,59', fill: beam, opacity: 0.9, stroke: 'none' }),
    el('circle', { cx: 55, cy: 60, r: 3.8, fill: beam, opacity: 0.4, stroke: 'none' }),
    sparkleStar(55, 60, 3.6, '#F2FFFA'),
  );
  append(
    svg,
    // Handpiece
    softPath('M66 31L73 35L67 47L60 43Z', PAL.cream, { shadowOpacity: 0.22 }),
    el('path', { d: 'M61.700 40L68.700 44L67 47L60 43Z', fill: vip ? PAL.gold : PAL.coral, stroke: 'none' }),
  );

  if (lv >= 2) {
    // Second cart: cooling tubs
    append(
      svg,
      softRect(112, 79, 11, 16, '#EDE5F8', { rx: 1.5, shadowOpacity: 0.2 }),
      el('rect', { x: 114, y: 73, width: 7, height: 6, rx: 1.4, fill: '#8FD3E8', stroke: 'none' }),
      el('rect', { x: 113.5, y: 71.8, width: 8, height: 2, rx: 0.9, fill: trim, stroke: 'none' }),
      el('rect', { x: 114, y: 84, width: 7, height: 1.4, rx: 0.7, fill: '#8E78C8', stroke: 'none' }),
    );
  }
  if (vip) {
    drawTallLuxuryPlant(svg, 168, 96);
    append(svg, sparkleStar(164, 48, 3.2), sparkleStar(86, 37, 2.4));
  }
}

function heartShape(cx, cy, r, fill) {
  return el('path', { d: `M${cx} ${cy + r}Q${cx - r * 1.5} ${cy - r * 0.1} ${cx - r * 0.8} ${cy - r * 0.8}Q${cx - r * 0.2} ${cy - r * 1.1} ${cx} ${cy - r * 0.35}Q${cx + r * 0.2} ${cy - r * 1.1} ${cx + r * 0.8} ${cy - r * 0.8}Q${cx + r * 1.5} ${cy - r * 0.1} ${cx} ${cy + r}Z`, fill, stroke: 'none' });
}

function drawPrOfficeInterior(svg, lv) {
  const t = ROOM_THEMES.pr_office;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;

  // Pinned review board
  append(
    svg,
    softRect(8, 40, 38, 26, '#D9A066', { rx: 2, shadowOpacity: 0.24 }),
    softRect(11, 43, 10, 9, PAL.goldBright, { rx: 0.8, dx: 0.8, dy: 1, shadowOpacity: 0.2 }),
    softRect(24, 44, 9, 8, '#7CF0D0', { rx: 0.8, dx: 0.8, dy: 1, shadowOpacity: 0.2 }),
    softRect(35, 43, 8, 9, PAL.cream, { rx: 0.8, dx: 0.8, dy: 1, shadowOpacity: 0.2 }),
    softRect(13, 55, 16, 8, PAL.cream, { rx: 0.8, dx: 0.8, dy: 1, shadowOpacity: 0.2 }),
    softRect(32, 55, 10, 8, '#F48FA0', { rx: 0.8, dx: 0.8, dy: 1, shadowOpacity: 0.2 }),
    heartShape(39, 47.5, 2.4, PAL.coral),
    sparkleStar(17, 59, 2.4),
    sparkleStar(22.5, 59, 2.4),
  );
  if (lv >= 2) {
    append(
      svg,
      softRect(88, 23, 40, 19, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('path', { d: 'M93 35h4v4h-4zM100 32h4v7h-4zM107 33h4v6h-4zM114 29h4v10h-4zM121 26h4v13h-4z', fill: '#B85A93', stroke: 'none' }),
      el('path', { d: 'M121 26h4v13h-4z', fill: PAL.gold, stroke: 'none' }),
    );
  }
  if (vip) drawBorderlessChandelier(svg, 70);

  // PR lead on the phone
  append(
    who(svg, 'staff'),
    softPath('M50 78V62Q50 55 57 55H75Q82 55 82 62V78Z', t.deep, { shadowOpacity: 0.2 }),
    paperLongHair(66, 49, 0.88, '#33253C'),
    paperTorso(66, 61, '#F0B93F', PAL.cream, 'left'),
    paperHead(66, 49, 0.88, { style: 'long', hair: '#33253C', fringe: '#4B3856', look: 1 }),
    paperLimb(77, 70, 79, 57, 4.8, '#D9A233'),
    el('circle', { cx: 79, cy: 55, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    softRect(77, 45, 5.6, 11, t.deep, { rx: 1.4, shadowOpacity: 0.16 }),
    el('rect', { x: 78, y: 46.4, width: 3.6, height: 7.6, rx: 0.7, fill: '#7CF0D0', stroke: 'none' }),
  );

  // Desk and screen
  append(
    svg,
    el('ellipse', { cx: 82, cy: 96.5, rx: 46, ry: 3, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(42, 76, 80, 18, t.tint, { rx: 2, shadowOpacity: 0.24 }),
    el('rect', { x: 42, y: 85, width: 80, height: 9, rx: 2, fill: t.mid, stroke: 'none' }),
    heartShape(82, 85, 5, PAL.cream),
    heartShape(82, 85, 3.4, PAL.coral),
    softRect(37, 72, 90, 5, trim, { rx: 2, shadowOpacity: 0.24, rim: true }),
    el('rect', { x: 102, y: 67, width: 6, height: 5, fill: t.deep, stroke: 'none' }),
    softRect(87, 47, 36, 21, PAL.cream, { rx: 2.5, shadowOpacity: 0.26 }),
    el('rect', { x: 89.5, y: 49.5, width: 31, height: 16, rx: 1.4, fill: t.deep, stroke: 'none' }),
    el('path', { d: 'M92 62h2v2h-2zM95.5 60h2v4h-2zM99 58h2v6h-2zM102.5 55h2v9h-2z', fill: '#7CF0D0', stroke: 'none' }),
    heartShape(113, 57.5, 4.2, '#F48FA0'),
    el('rect', { x: 45, y: 68, width: 7, height: 4, rx: 1, fill: PAL.coral, stroke: 'none' }),
  );

  // Ring light with a phone
  append(
    svg,
    el('ellipse', { cx: 150, cy: 96.5, rx: 14, ry: 2.4, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    paperLimb(150, 68, 150, 82, 2.8, trim),
    paperLimb(150, 82, 141, 94, 2.4, trim),
    paperLimb(150, 82, 159, 94, 2.4, trim),
    el('circle', { cx: 150, cy: 54, r: 18, fill: '#FFF0B8', opacity: lv >= 2 ? 0.24 : 0.14, stroke: 'none' }),
    el('path', { d: 'M136 54a14 14 0 1 0 28 0a14 14 0 1 0 -28 0z M141 54a9 9 0 1 0 18 0a9 9 0 1 0 -18 0z', fill: '#FFF3C4', 'fill-rule': 'evenodd', stroke: 'none' }),
    el('path', { d: 'M137.8 54a12.2 12.2 0 1 0 24.4 0a12.2 12.2 0 1 0 -24.4 0z M139.3 54a10.7 10.7 0 1 0 21.4 0a10.7 10.7 0 1 0 -21.4 0z', fill: PAL.gold, 'fill-rule': 'evenodd', stroke: 'none' }),
    softRect(146.5, 47.5, 7, 13, t.deep, { rx: 1.4, shadowOpacity: 0.16 }),
    el('rect', { x: 147.6, y: 49.2, width: 4.8, height: 9.4, rx: 0.8, fill: '#F48FA0', stroke: 'none' }),
    heartShape(130, 48, 3, PAL.coral),
    heartShape(133.5, 41, 2.1, '#FFB9C6'),
  );
  if (vip) append(svg, sparkleStar(52, 44, 2.6), sparkleStar(168, 78, 2.8));
}

function drawPhotoStudioInterior(svg, lv) {
  const t = ROOM_THEMES.photo_studio;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;

  // Paper backdrop sweeping onto the floor
  append(
    svg,
    softPath('M46 26H122V86Q124 97 132 101H36Q44 97 46 86Z', '#2F8580', { shadowOpacity: 0.24 }),
    el('path', { d: 'M46 84H122V86Q124 97 132 101H36Q44 97 46 86Z', fill: '#4FA79C', stroke: 'none' }),
    el('circle', { cx: 84, cy: 54, r: 25, fill: '#F6C65A', stroke: 'none' }),
    el('circle', { cx: 84, cy: 54, r: 20, fill: '#FFDD8A', stroke: 'none' }),
    softRect(42, 22.5, 84, 4.6, trim, { rx: 2.2, shadowOpacity: 0.22 }),
  );
  if (vip) drawBorderlessChandelier(svg, 84);

  // Model showing off the new face
  append(
    who(svg, 'patient'),
    el('ellipse', { cx: 84, cy: 95.5, rx: 17, ry: 2.4, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
    el('rect', { x: 77, y: 84, width: 6, height: 11, rx: 1.6, fill: '#3C2F57', stroke: 'none' }),
    el('rect', { x: 86, y: 84, width: 6, height: 11, rx: 1.6, fill: '#33284B', stroke: 'none' }),
    paperLongHair(84, 50.5, 0.92, '#7A3F2E'),
    paperTorso(84, 63, '#E0607E', '#FFD3DC', 'none'),
    paperLimb(75, 71, 70, 60, 4.8, '#E0607E'),
    paperLimb(93, 71, 98, 60, 4.8, '#BC4463'),
    paperHead(84, 50.5, 0.92, { style: 'long', hair: '#7A3F2E', fringe: '#97543D' }),
    el('circle', { cx: 71.5, cy: 57.5, r: 2.8, fill: '#F1C9A8', stroke: 'none' }),
    el('circle', { cx: 96.5, cy: 57.5, r: 2.8, fill: '#F1C9A8', stroke: 'none' }),
    sparkleStar(66, 44, 3.4, PAL.cream),
    sparkleStar(103, 46, 2.8, PAL.cream),
  );

  // Softboxes left and right
  for (const [lx, tilt, beam] of [[20, 12, '24,40 78,62 78,90 24,62'], ...(lv >= 2 ? [[158, -12, '154,40 96,62 96,90 154,62']] : [])]) {
    append(
      svg,
      el('polygon', { points: beam, fill: '#FFF3C0', opacity: 0.16, stroke: 'none' }),
      el('ellipse', { cx: lx, cy: 96.5, rx: 12, ry: 2.2, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      paperLimb(lx, 58, lx, 84, 2.8, t.deep),
      paperLimb(lx, 82, lx - 8, 94, 2.4, t.deep),
      paperLimb(lx, 82, lx + 8, 94, 2.4, t.deep),
      append(
        el('g', { transform: `rotate(${tilt} ${lx} 51)` }),
        softRect(lx - 12, 41, 24, 20, t.deep, { rx: 2.4, shadowOpacity: 0.24 }),
        el('rect', { x: lx - 9.5, y: 43.5, width: 19, height: 15, rx: 1.6, fill: '#FFF3C4', stroke: 'none' }),
        el('path', { d: `M${lx - 0.6} 43.5h1.2v15h-1.2zM${lx - 9.5} 50.4h19v1.2h-19z`, fill: PAL.gold, opacity: 0.6, stroke: 'none' }),
      ),
    );
  }

  // Camera on a tripod in front
  append(
    svg,
    el('ellipse', { cx: 126, cy: 98, rx: 13, ry: 2.2, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    paperLimb(126, 80, 118, 96, 2.6, t.deep),
    paperLimb(126, 80, 134, 96, 2.6, t.deep),
    paperLimb(126, 78, 126, 95, 2.6, t.deep),
    softRect(114, 64, 24, 15, '#3A2D22', { rx: 3, shadowOpacity: 0.24 }),
    el('rect', { x: 120, y: 61, width: 10, height: 4, rx: 1.2, fill: '#5B4735', stroke: 'none' }),
    el('rect', { x: 114, y: 68, width: 24, height: 2.2, fill: trim, stroke: 'none' }),
    el('circle', { cx: 126, cy: 72, r: 5.6, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: 126, cy: 72, r: 4, fill: '#2FA889', stroke: 'none' }),
    el('circle', { cx: 124.4, cy: 70.4, r: 1.3, fill: '#C8FFEE', stroke: 'none' }),
    el('circle', { cx: 135, cy: 66.2, r: 1.1, fill: PAL.coralBright, stroke: 'none' }),
  );
}

/** Cucumber slice: rind, flesh, seeds */
function cucumberSlice(cx, cy, r) {
  const at = (deg) => [cx + Math.cos((deg * Math.PI) / 180) * r * 0.42, cy + Math.sin((deg * Math.PI) / 180) * r * 0.42];
  return [
    el('circle', { cx, cy, r, fill: '#3F7D46', stroke: 'none' }),
    el('circle', { cx, cy, r: r * 0.8, fill: '#E4F4BE', stroke: 'none' }),
    [30, 150, 270].map((deg) => el('circle', { cx: at(deg)[0].toFixed(2), cy: at(deg)[1].toFixed(2), r: (r * 0.17).toFixed(2), fill: '#86B45A', stroke: 'none' })),
  ];
}

/** Mixing bowl with a heap of mask in it. (cx, y) = middle of the rim */
function maskBowl(cx, y, w, cream, shell, band) {
  const h = w / 2;
  return [
    el('path', { d: `M${cx - h * 0.8} ${y}Q${cx - h * 0.7} ${y - h * 0.62} ${cx - h * 0.2} ${y - h * 0.5}Q${cx + h * 0.1} ${y - h * 1.05} ${cx + h * 0.4} ${y - h * 0.5}Q${cx + h * 0.8} ${y - h * 0.45} ${cx + h * 0.8} ${y}Z`, fill: cream, stroke: 'none' }),
    softPath(`M${cx - h} ${y - 0.6}H${cx + h}Q${cx + h * 0.9} ${y + h * 0.95} ${cx} ${y + h * 0.95}T${cx - h} ${y - 0.6}Z`, shell, { shadowOpacity: 0.16 }),
    el('path', { d: `M${cx - h * 0.95} ${y + h * 0.2}H${cx + h * 0.95}L${cx + h * 0.84} ${y + h * 0.48}H${cx - h * 0.84}Z`, fill: band, stroke: 'none' }),
  ];
}

/** Arched wall alcove with jars, bowls and rolled towels. Grows from one plank to a lit gold arch. */
function drawMaskAlcove(svg, lv, t, trim, cream) {
  const vip = lv >= 3;
  const jar = (x, y, w, h, body, lid) => [
    el('rect', { x, y: y - h, width: w, height: h, rx: 1.4, fill: body, stroke: 'none' }),
    el('rect', { x: x - 0.6, y: y - h - 1.8, width: w + 1.2, height: 2.6, rx: 1, fill: lid, stroke: 'none' }),
    el('rect', { x: x + 1.2, y: y - h * 0.62, width: w - 2.4, height: 2, rx: 0.8, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
  ];
  const roll = (x, y, col) => [
    el('rect', { x, y: y - 5, width: 11, height: 5, rx: 2.5, fill: col, stroke: 'none' }),
    el('circle', { cx: x + 2.6, cy: y - 2.5, r: 2.5, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: x + 2.6, cy: y - 2.5, r: 1.1, fill: col, stroke: 'none' }),
  ];
  if (lv === 1) {
    append(
      svg,
      jar(121, 53, 7, 8, '#F2B7A2', PAL.cream),
      roll(132, 53, PAL.coral),
      roll(144, 53, '#F3C98B'),
      roll(138, 48.4, '#F2B7A2'),
      softRect(117, 53, 42, 2.8, PAL.woodLight, { rx: 1, shadowOpacity: 0.24 }),
      el('path', { d: 'M122 55.8h3v4zM151 55.8h3l-3 4z', fill: PAL.wood, stroke: 'none' }),
    );
    return;
  }
  const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w * 0.42}Q${x} ${y} ${x + w / 2} ${y}T${x + w} ${y + w * 0.42}V${y + h}Z`;
  append(
    svg,
    softPath(arch(114, 23, 48, 62.5), trim, { shadowOpacity: 0.24 }),
    el('path', { d: arch(117, 26, 42, 59.5), fill: vip ? '#5B7030' : '#566F1E', stroke: 'none' }),
    vip ? el('path', { d: 'M138 27L156 57H120Z', fill: '#FFF0B8', opacity: 0.3, stroke: 'none' }) : null,
    vip ? el('circle', { cx: 138, cy: 29.5, r: 2.4, fill: '#FFF3B8', stroke: 'none' }) : null,
    // Upper plank
    jar(123.5, 43, 6, 7, '#F2B7A2', PAL.cream),
    jar(133, 43, 7.5, 9, vip ? '#C9A8F0' : '#BFD9EE', vip ? PAL.goldBright : PAL.cream),
    jar(144, 43, 6, 6.5, cream, PAL.cream),
    softRect(117, 43, 42, 2.4, vip ? PAL.goldBright : PAL.woodLight, { rx: 0.8, dx: 0, shadowOpacity: 0.26 }),
    // Lower plank
    roll(119.5, 59, PAL.coral),
    roll(131.5, 59, '#F3C98B'),
    roll(125.5, 54.4, '#F2B7A2'),
    jar(147, 59, 8, 9, PAL.cream, vip ? PAL.goldBright : PAL.coral),
    softRect(117, 59, 42, 2.4, vip ? PAL.goldBright : PAL.woodLight, { rx: 0.8, dx: 0, shadowOpacity: 0.26 }),
  );
}

/** Face steamer on a stand: the arm bends over the head end of the couch */
function drawMaskSteamer(svg, t, vip) {
  const metal = vip ? PAL.gold : '#EFE4C8';
  const shade = vip ? PAL.goldDark : '#CDBE97';
  append(
    svg,
    el('ellipse', { cx: 12, cy: 97, rx: 11, ry: 2.2, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    el('rect', { x: 3, y: 94, width: 18, height: 3, rx: 1.5, fill: t.deep, stroke: 'none' }),
    paperLimb(12, 94, 12, 62, 2.8, shade),
    // Water tank
    softPath('M5 64Q4 62 6 62H18Q20 62 19 64L18 77Q17.5 80 15 80H9Q6.500 80 6 77Z', PAL.cream, { shadowOpacity: 0.24 }),
    el('path', { d: 'M6.200 69Q9 67.500 12 69T17.800 69L17.200 76.500Q17 78.500 15 78.500H9Q7 78.500 6.800 76.500Z', fill: '#8FD3E8', stroke: 'none' }),
    el('circle', { cx: 9.5, cy: 74, r: 1.1, fill: '#D8F2FA', stroke: 'none' }),
    el('circle', { cx: 14, cy: 72.5, r: 0.9, fill: '#D8F2FA', stroke: 'none' }),
    // Arm and hood
    paperLimb(12, 61, 12, 47, 3.4, metal),
    paperLimb(12, 47, 23, 40, 3.4, metal),
    el('circle', { cx: 12, cy: 47, r: 2.8, fill: PAL.cream, stroke: 'none' }),
    softPath('M21 37L29 38.500L31 45Q26 47.500 20.500 43Z', PAL.cream, { shadowOpacity: 0.2 }),
    el('path', { d: 'M20.500 43Q26 47.500 31 45L30.300 42.800Q26 44.500 21 41Z', fill: vip ? PAL.gold : PAL.coral, stroke: 'none' }),
  );
}

/**
 * Mask room: olive spa corner. A client with cucumber eyes, a mixing trolley and warm towels.
 * Lv.1 shelf and towel hook, Lv.2 arched alcove, steamer and face chart, Lv.3 gold arch, lamp and plant.
 */
function drawMaskRoomInterior(svg, lv) {
  const t = ROOM_THEMES.mask_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const cream = vip ? '#F6D266' : '#CBE58F';
  const creamDark = vip ? '#DDB13F' : '#9FC25E';

  drawMaskAlcove(svg, lv, t, trim, cream);

  if (lv === 1) {
    // Towel on a hook rail under the name tag
    append(
      svg,
      softRect(5, 46, 25, 2.4, PAL.woodLight, { rx: 1.2, shadowOpacity: 0.2 }),
      softPath('M8 47.500H19V66Q13.500 68 8 66Z', PAL.cream, { shadowOpacity: 0.18 }),
      el('path', { d: 'M8 59.500Q13.500 61.500 19 59.500V62.500Q13.500 64.500 8 62.500Z', fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M15.500 47.500H19V66L15.500 66.800Z', fill: PAL.shadow, opacity: 0.08, stroke: 'none' }),
      // Round mirror
      el('circle', { cx: 69.200, cy: 42.100, r: 9.5, fill: PAL.shadow, opacity: 0.22, stroke: 'none' }),
      el('circle', { cx: 68, cy: 40.500, r: 9.5, fill: PAL.woodLight, stroke: 'none' }),
      el('circle', { cx: 68, cy: 40.500, r: 7.6, fill: '#D5EBEE', stroke: 'none' }),
      el('path', { transform: 'translate(2 5.500)', d: 'M60.500 38L69 29.200Q71 30 72 31.500L63.500 40.500Q61.500 40 60.500 38Z', fill: PAL.cream, opacity: 0.6, stroke: 'none' }),
    );
  } else {
    // Face chart: which way to spread the mask, hung between the client and the artist
    append(
      svg,
      append(
        el('g', { transform: 'translate(24.500 6.500) scale(0.800)' }),
        softRect(43, 27, 24, 28, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
        el('rect', { x: 43, y: 27, width: 24, height: 3, rx: 1.5, fill: vip ? PAL.gold : PAL.coral, stroke: 'none' }),
        el('path', { d: 'M47.500 38Q47.500 32 55 32T62.500 38Q62.500 51.500 55 51.500T47.500 38Z', fill: '#F3C9A6', stroke: 'none' }),
        el('path', { d: 'M48 41.500Q51.500 43.500 53.800 41V37H56.200V41Q58.500 43.500 62 41.500Q60.500 50.200 55 50.200T48 41.500ZM52.600 46.300Q55 48 57.400 46.300Q55 45.200 52.600 46.300Z', fill: creamDark, 'fill-rule': 'evenodd', stroke: 'none' }),
        el('path', { d: 'M49.800 39.500Q51.400 38 53 39.500M57 39.500Q58.600 38 60.200 39.500', fill: 'none', stroke: '#5A4636', 'stroke-width': 0.9, 'stroke-linecap': 'round' }),
      ),
    );
    drawMaskSteamer(svg, t, vip);
  }
  if (vip) drawPendantLamp(svg, 101, PAL.goldBright, 27, 84);

  // Mask artist behind the couch
  append(who(svg, 'staff'), paperTorso(88, 58, PAL.cream, '#D9795C'), paperHead(88, 46, 0.86, { bun: true, hair: '#4B3126' }));

  drawPaperCouch(svg, t, trim);
  // Folded towel on the foot end, so the empty couch still looks ready
  append(
    svg,
    softRect(88, 68.5, 19, 5, PAL.coral, { rx: 2, shadowOpacity: 0.18 }),
    softRect(89.5, 64.8, 16, 4.4, PAL.cream, { rx: 2, shadowOpacity: 0.14 }),
    el('path', { d: 'M27 57.500Q31 53.500 35 58.500L41 66Q38.500 69.500 35.500 68Z', fill: PAL.cream, opacity: 0.92, stroke: 'none' }),
  );

  // Client under a warm towel, spa headband on
  const client = who(svg, 'patient');
  append(
    client,
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#FFF8E6', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#EF9D86', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#F8C3AF', stroke: 'none' }),
    el('path', { d: 'M97 64.700Q100.500 64.400 104 65.100L105 76H98Z', fill: '#FFF3DC', opacity: 0.7, stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
  );
  const head = paperHead(44, 53, 0.96, { rot: -22, hair: '#3B2923', eyes: 'closed' });
  append(
    head,
    el('path', { d: 'M-11.800 -3Q0 -9.500 11.800 -3L11.400 -7.600Q0 -14 -11.400 -7.600Z', fill: PAL.cream, stroke: 'none' }),
    el('path', { d: 'M-11.800 -3Q0 -9.500 11.800 -3L11.700 -4.500Q0 -11 -11.700 -4.500Z', fill: '#F2B7A2', stroke: 'none' }),
  );
  client.appendChild(head);

  // Mask, cucumber eyes, bowl and brush: only while someone is being treated
  append(
    who(svg, 'work'),
    append(
      el('g', { transform: 'translate(44 53) rotate(-22) scale(0.96)' }),
      el('path', { d: 'M-9.600 2Q-7 -4.500 0 -4.600T9.600 2Q9.800 12.900 0 13.100T-9.600 2ZM-3.200 8.700Q0 11.600 3.200 8.700Q0 7.600 -3.200 8.700Z', fill: creamDark, 'fill-rule': 'evenodd', stroke: 'none' }),
      el('path', { d: 'M-9 1.600Q-6.500 -4 0 -4.100T9 1.600Q9 11.900 0 12.200T-9 1.600ZM-3.200 8.700Q0 11.600 3.200 8.700Q0 7.600 -3.200 8.700Z', fill: cream, 'fill-rule': 'evenodd', stroke: 'none' }),
      cucumberSlice(-4.4, 2, 3.5),
      cucumberSlice(4.4, 2, 3.5),
    ),
    // Brush hand and bowl hand
    paperLimb(76, 66, 66, 59.5, 4.8, '#F4F1E6'),
    paperLimb(64.5, 58.6, 56.5, 56.6, 1.8, PAL.wood),
    el('path', { d: 'M58.200 54.600L53 53.800Q51 56 52.600 58.300L57.400 58.500Z', fill: cream, stroke: 'none' }),
    el('circle', { cx: 65, cy: 58.8, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    maskBowl(82, 65.5, 14, cream, PAL.cream, PAL.coral),
    el('circle', { cx: 89, cy: 68, r: 2.5, fill: '#F1C9A8', stroke: 'none' }),
  );
  if (lv >= 2) {
    // Paper steam drifting from the hood to the face
    append(
      svg.lastChild,
      el('path', { d: 'M27 47Q31 48 30 51T34 55Q30 56 28.500 53T27 47Z', fill: '#F4FBFF', opacity: 0.75, stroke: 'none' }),
      el('path', { d: 'M22.500 46Q25.500 48.500 24 52T27 58Q22.500 57 22 53T22.500 46Z', fill: '#F4FBFF', opacity: 0.6, stroke: 'none' }),
    );
  }

  // Mixing trolley: drawers, bowl of mask, plate of cucumber
  const body = vip ? PAL.cream : t.deep;
  const drawer = vip ? '#EADFC0' : '#5F7A25';
  append(
    svg,
    el('ellipse', { cx: 140, cy: 96.5, rx: 22, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    el('circle', { cx: 127, cy: 95.5, r: 2.4, fill: '#2A3410', stroke: 'none' }),
    el('circle', { cx: 153, cy: 95.5, r: 2.4, fill: '#2A3410', stroke: 'none' }),
    softRect(122, 75, 36, 19, body, { rx: 2.5, shadowOpacity: 0.24 }),
    [78, 86].map((y) => [
      el('rect', { x: 125, y, width: 30, height: 6, rx: 1.4, fill: drawer, stroke: 'none' }),
      el('rect', { x: 136, y: y + 2.2, width: 8, height: 1.6, rx: 0.8, fill: trim, stroke: 'none' }),
    ]),
    softRect(119.5, 73, 41, 3.2, vip ? PAL.gold : PAL.woodLight, { rx: 1.4, shadowOpacity: 0.2 }),
    maskBowl(131, 66, 15, cream, vip ? PAL.goldBright : PAL.cream, vip ? PAL.goldDark : PAL.coral),
    paperLimb(134, 63, 139, 55.5, 1.8, PAL.wood),
    // Cucumber plate
    el('path', { d: 'M142 71H158Q157 73.200 154 73.200H146Q143 73.200 142 71Z', fill: PAL.cream, stroke: 'none' }),
    cucumberSlice(146.5, 68.4, 3),
    cucumberSlice(153.6, 68.4, 3),
    cucumberSlice(150, 66.6, 3.2),
  );
  if (vip) {
    drawTallLuxuryPlant(svg, 169, 96);
    append(svg, sparkleStar(128, 64, 2.2, '#FFF3B8'), sparkleStar(74, 33, 2.4));
  }
}

/** Molar cut from paper. (cx, y) = middle of the crown top, w = crown width */
function paperMolar(cx, y, w, fill = '#FFFDF8', shade = '#D9E8EC') {
  const at = `translate(${cx} ${y}) scale(${(w / 20).toFixed(3)})`;
  const d = 'M-9 1.5Q-7.5 -1.5 -4.5 -0.8Q-2 1.2 0 1.2T4.5 -0.8Q7.5 -1.5 9 1.5Q11.5 8 8 14Q8 22 5.5 24Q3 24.5 3 18Q2.5 14.5 0 14.5T-3 18Q-3 24.5 -5.5 24Q-8 22 -8 14Q-11.5 8 -9 1.5Z';
  return append(
    el('g', { transform: at }),
    el('path', { d, fill: PAL.shadow, opacity: 0.2, transform: 'translate(1.6 2)', stroke: 'none' }),
    el('path', { d, fill, stroke: 'none' }),
    el('path', { d: 'M6.3 -1Q8.2 -0.4 9 1.5Q11.5 8 8 14Q8 22 5.5 24Q4.6 24.2 4 23Q6 20 5.6 14Q9 7 6.3 -1Z', fill: shade, stroke: 'none' }),
    el('path', { d: 'M-7.4 2.6Q-5.6 0.7 -4.3 1.9Q-6.8 5 -6 10Q-9 6 -7.4 2.6Z', fill: PAL.cream, opacity: 0.8, stroke: 'none' }),
  );
}

/** Waiting lounge: the queue board has barely moved, the guest is holding number 99 */
function drawVipLoungeInterior(svg, lv) {
  const t = ROOM_THEMES.vip_lounge;
  const vip = lv >= 3;
  const flat = (d, fill, opacity) => el('path', { d, fill, opacity, stroke: 'none' });
  const digits = (x, y, size, fill, s) => el('text', { x, y, 'font-size': size, 'font-weight': 800, 'font-family': 'Arial, sans-serif', textLength: size * 1.1, lengthAdjust: 'spacingAndGlyphs', 'text-anchor': 'middle', fill }, s);
  const floorShade = (cx, rx) => el('ellipse', { cx, cy: 96.5, rx, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' });

  if (vip) drawBorderlessChandelier(svg, 72);

  // Queue board
  append(
    svg,
    el('rect', { x: 99, y: 0, width: 1.4, height: 24, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 113, y: 0, width: 1.4, height: 24, fill: t.deep, stroke: 'none' }),
    softRect(93, 22, 28, 17, vip ? PAL.gold : lv === 2 ? t.trim : '#A9A5B2', { rx: 2.4, shadowOpacity: 0.26 }),
    el('rect', { x: 95.4, y: 24.4, width: 23.2, height: 12.2, rx: 1.2, fill: '#24222D', stroke: 'none' }),
    digits(107, 34.7, 11.5, PAL.goldBright, '03'),
  );
  if (lv === 1) {
    // Been waiting so long that a spider moved in
    append(
      svg,
      el('rect', { x: 117, y: 38, width: 0.6, height: 7, fill: '#E6E2EA', stroke: 'none' }),
      flat('M113.5 46.5L115 45.8L117.3 47L119.6 45.8L121.1 46.5L119.6 47.4L121 49.4L119 48.8H115.6L113.6 49.4L115 47.4Z', t.deep),
      el('circle', { cx: 117.3, cy: 47.2, r: 2.5, fill: t.deep, stroke: 'none' }),
      [116.4, 118.2].map((x) => el('circle', { cx: x, cy: 46.9, r: 0.7, fill: PAL.cream, stroke: 'none' })),
    );
  }

  // Left corner
  if (lv === 1) {
    append(
      svg,
      floorShade(20, 13),
      paperLimb(13, 80, 10.5, 94, 2, '#8C8996'),
      paperLimb(27, 80, 29.5, 94, 2, '#8C8996'),
      softRect(8, 77, 24, 4, '#4F9FC4', { rx: 2, shadowOpacity: 0.22 }),
      [['#E8C25A', 10, 73.6], ['#7FC0A8', 12, 70.2], ['#EE8F7C', 9.5, 66.8], ['#F6EBD2', 11.5, 63.4]].map(([c, x, y]) => [
        softRect(x, y, 18, 3.4, c, { rx: 0.6, dx: 0.7, dy: 0.8, shadowOpacity: 0.2 }),
        el('rect', { x: x + 14.5, y: y + 0.8, width: 3.5, height: 1.8, fill: PAL.cream, stroke: 'none' }),
      ]),
    );
  } else if (lv === 2) {
    append(
      svg,
      floorShade(20, 15),
      softRect(8, 74, 24, 21, PAL.wood, { rx: 1.4, shadowOpacity: 0.24 }),
      flat('M8 84H32V93.6Q32 95 30.6 95H9.4Q8 95 8 93.6Z', PAL.woodDark, 0.45),
      softRect(6, 50, 28, 24, '#BFE6EE', { rx: 2, shadowOpacity: 0.24 }),
      flat('M6 55Q13 53.5 20 55T34 55V72Q34 74 32 74H8Q6 74 6 72Z', '#6DBFD2'),
      flat('M6 70H34V72Q34 74 32 74H8Q6 74 6 72Z', '#E7C98F'),
      flat('M28 70Q25 66 28 63T27.5 57Q32 61 29.8 64T30.5 70Z', PAL.leafDark),
      flat('M10 62.5Q14.5 57.5 19.5 62L23 59V66.5L19.5 63.5Q14.5 67.5 10 62.5Z', '#F28A4B'),
      el('circle', { cx: 13.2, cy: 61.8, r: 0.9, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 10.5, cy: 57.6, r: 1, fill: PAL.cream, stroke: 'none' }),
      el('rect', { x: 5, y: 48.6, width: 30, height: 2.6, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
    );
  } else {
    drawTallLuxuryPlant(svg, 20, 96);
  }

  // Seats
  append(svg, floorShade(74, 42));
  if (lv === 1) {
    append(
      svg,
      [44, 74, 104].map((x) => [paperLimb(x, 82, x, 94, 2.4, '#8C8996'), paperLimb(x - 5, 95, x + 5, 95, 2, '#8C8996')]),
      el('rect', { x: 36, y: 84.5, width: 76, height: 2.6, rx: 1.3, fill: '#B7B4C0', stroke: 'none' }),
      [36, 62, 88].map((x) => [
        softPath(`M${x + 1} 59Q${x + 1} 55.5 ${x + 5} 55.5H${x + 19}Q${x + 23} 55.5 ${x + 23} 59L${x + 21.5} 78H${x + 2.5}Z`, '#E9683F', { shadowOpacity: 0.2 }),
        el('rect', { x: x + 7, y: 59, width: 10, height: 2.4, rx: 1.2, fill: '#A9401F', stroke: 'none' }),
        softRect(x, 77, 24, 7.5, '#F58A5C', { rx: 3, shadowOpacity: 0.2 }),
      ]),
      // Tape over a crack: nobody ordered a new one
      flat('M92 66L103 71.5L101.8 74L90.8 68.5Z', '#F6EBD2'),
    );
  } else {
    const back = vip ? '#B5304A' : '#3C9C93';
    const front = vip ? '#D2465E' : '#58B8AD';
    const dark = vip ? '#84203A' : '#2A756F';
    append(
      svg,
      [42, 106].map((x) => el('rect', { x: x - 2.5, y: 90, width: 5, height: 5.6, rx: 1, fill: vip ? PAL.goldDark : PAL.woodDark, stroke: 'none' })),
    );
    if (vip) {
      append(
        svg,
        softPath('M38 84V55Q38 48 46 48Q54 48 57 42Q62 35 74 35T91 42Q94 48 102 48Q110 48 110 55V84Z', PAL.gold, { shadowOpacity: 0.26 }),
        flat('M41 84V56Q41 51 47 51Q56 51 59.5 44Q63.5 38 74 38T88.5 44Q92 51 101 51Q107 51 107 56V84Z', back),
        [48, 57, 91, 100].map((x) => el('circle', { cx: x, cy: 60, r: 1.3, fill: PAL.goldBright, stroke: 'none' })),
        [52.5, 95.5].map((x) => el('circle', { cx: x, cy: 67.5, r: 1.3, fill: PAL.goldBright, stroke: 'none' })),
        // The sofa wears the crown, right above whoever sits down
        softPath('M65.5 36.5L64 27L69.5 31.2L74 25L78.5 31.2L84 27L82.5 36.5Z', PAL.goldBright, { shadowOpacity: 0.24 }),
        flat('M65.5 36.5L65 33.6H83L82.5 36.5Z', PAL.goldDark, 0.6),
        el('circle', { cx: 74, cy: 32.4, r: 1.5, fill: PAL.coral, stroke: 'none' }),
      );
    } else {
      append(
        svg,
        softRect(40, 54, 68, 30, back, { rx: 7, shadowOpacity: 0.24 }),
        el('rect', { x: 73.4, y: 56, width: 1.2, height: 22, fill: dark, opacity: 0.6, stroke: 'none' }),
        softPath('M46 63L58 60.5L61 73L49 76Z', '#F2C14E', { shadowOpacity: 0.2 }),
      );
    }
    append(
      svg,
      softRect(40, 76, 68, 9, front, { rx: 3.5, shadowOpacity: 0.2 }),
      el('rect', { x: 40, y: 83, width: 68, height: 8, rx: 2, fill: dark, stroke: 'none' }),
      [33.5, 103.5].map((x) => [
        softRect(x, 65, 11, 26, back, { rx: 5, shadowOpacity: 0.22 }),
        el('rect', { x: x + 1.2, y: 66.2, width: 8.6, height: 6.4, rx: 3.2, fill: vip ? PAL.gold : front, stroke: 'none' }),
      ]),
    );
  }

  // Guest with ticket 99
  append(
    who(svg, 'patient'),
    paperLongHair(74, 51, 0.88, '#7A3F2E'),
    paperTorso(74, 63, '#E0607E', '#FFD3DC'),
    paperHead(74, 51, 0.88, { style: 'long', hair: '#7A3F2E' }),
    softPath('M63 80Q63 75.5 68 75.5H80Q85 75.5 85 80V92H75.8V84H72.2V92H63Z', '#46507A', { shadowOpacity: 0.16 }),
    flat('M72.2 84H75.8V80Q74 78.5 72.2 80Z', '#333B5E'),
    flat('M61 95.5Q61 91 66 91H72.2V95.5ZM87 95.5Q87 91 82 91H75.8V95.5Z', PAL.cream),
    paperLimb(84, 73, 88.5, 67.5, 4.4, '#D9A233'),
    el('circle', { cx: 89.6, cy: 66, r: 2.5, fill: '#F1C9A8', stroke: 'none' }),
    softPath('M83.5 54H97.5V66L95.2 64.6L92.8 66L90.5 64.6L88.2 66L85.8 64.6L83.5 66Z', PAL.cream, { shadowOpacity: 0.22 }),
    digits(90.5, 62.6, 8.6, '#C33F2B', '99'),
  );

  if (lv === 2) {
    // A cat that got the best seat
    append(
      svg,
      flat('M99 65.5Q97 58 104 57Q113 55.5 117 60Q119.5 63 117 66.5Q121 68 119.5 74.5Q118.5 77 117 75Q117.5 70 113 67.5H101Q99.5 67 99 65.5Z', '#F0A65A'),
      flat('M97 64Q95.8 59.5 96.5 55L99.6 57.2H102.8L105.8 55Q106.5 60 105 64Q101 67.5 97 64Z', '#F6BC78'),
      flat('M98 60.8Q99.2 62.2 100.4 60.8V61.6Q99.2 63 98 61.6ZM102 60.8Q103.2 62.2 104.4 60.8V61.6Q103.2 63 102 61.6Z', t.deep),
      flat('M108 57L110 62L111.5 56.6ZM113 57.3L113.6 62.5L116 59Z', '#C97A34'),
    );
  }

  // Clinic sales keeps the snacks coming
  append(
    who(svg, 'staff'),
    paperTorso(134, 62, '#2F8580', PAL.cream),
    paperHead(134, 50, 0.86, { style: 'short', hair: '#33253C' }),
  );

  // Snack corner
  append(svg, floorShade(144, 28));
  if (lv === 1) {
    append(
      svg,
      paperLimb(123, 80, 121, 94, 2.2, '#8C8996'),
      paperLimb(165, 80, 167, 94, 2.2, '#8C8996'),
      softRect(118, 75, 52, 13, '#F6EBD2', { rx: 1, shadowOpacity: 0.24 }),
      [0, 1, 2, 3, 4].map((i) => el('rect', { x: 121 + i * 10, y: 75, width: 5, height: 13, fill: '#E58A78', stroke: 'none' })),
      el('rect', { x: 118, y: 79, width: 52, height: 4, fill: '#D9604C', opacity: 0.45, stroke: 'none' }),
      // Hot-water flask, one shared biscuit
      softRect(153, 55, 12, 20, '#4F9FC4', { rx: 2.4, shadowOpacity: 0.24 }),
      el('rect', { x: 153, y: 64, width: 12, height: 3, fill: PAL.cream, stroke: 'none' }),
      softPath('M154.5 55Q154.5 50.5 159 50.5T163.5 55Z', PAL.cream, { shadowOpacity: 0.16 }),
      flat('M153 57.5H149.5V60H153Z', PAL.cream),
      softRect(142.5, 68.5, 6.5, 6.5, PAL.coral, { rx: 1.2, shadowOpacity: 0.18 }),
      flat('M149 70H151.2V73.4H149V72.3H150V71.1H149Z', PAL.coral),
      el('ellipse', { cx: 128, cy: 74.4, rx: 7, ry: 1.5, fill: PAL.cream, stroke: 'none' }),
      el('circle', { cx: 128, cy: 71.6, r: 2.8, fill: '#D59A55', stroke: 'none' }),
      [[127, 70.8], [129.1, 71.2], [127.8, 72.8]].map(([cx, cy]) => el('circle', { cx, cy, r: 0.6, fill: PAL.woodDark, stroke: 'none' })),
    );
  } else {
    append(
      svg,
      softRect(118, 76, 52, 19, vip ? '#3B2A4A' : PAL.woodLight, { rx: 1.6, shadowOpacity: 0.26 }),
      [121, 145.5].map((x) => el('rect', { x, y: 80, width: 21.5, height: 12, rx: 1, fill: vip ? '#57406B' : PAL.wood, stroke: 'none' })),
      [139, 148].map((x) => el('circle', { cx: x, cy: 86, r: 1.2, fill: PAL.goldBright, stroke: 'none' })),
      softRect(115.5, 73, 57, 4, vip ? PAL.gold : PAL.cream, { rx: 1.4, shadowOpacity: 0.22 }),
    );
    if (vip) {
      // Chocolate fountain, because one coffee machine was not enough
      const choc = '#7B4330';
      append(
        svg,
        softPath('M146 73Q143.5 73 143.5 69.5H169.5Q169.5 73 167 73Z', PAL.gold, { shadowOpacity: 0.24 }),
        el('rect', { x: 154.7, y: 44, width: 3.6, height: 26, fill: PAL.goldDark, stroke: 'none' }),
        flat('M147 60H166V69.5H147Z', choc),
        flat('M150 60H151.8V69.5H150ZM156 60H157.8V69.5H156ZM161.5 60H163.3V69.5H161.5Z', '#A5654A'),
        flat('M151 51H162V59H151Z', choc),
        flat('M153.5 51H155.2V59H153.5ZM158.5 51H160.2V59H158.5Z', '#A5654A'),
        softPath('M145 58H168Q166.5 62 162 62H151Q146.5 62 145 58Z', PAL.goldBright, { shadowOpacity: 0.18 }),
        softPath('M149 49.5H164Q163 53 160 53H153Q150 53 149 49.5Z', PAL.goldBright, { shadowOpacity: 0.18 }),
        flat('M151.5 49.5Q152 43 156.5 41.5Q161 43 161.5 49.5Z', choc),
        // Strawberry tower
        el('ellipse', { cx: 125, cy: 72.6, rx: 8, ry: 1.6, fill: PAL.cream, stroke: 'none' }),
        [[120.4, 69.5], [125, 69.5], [129.6, 69.5], [122.7, 65.6], [127.3, 65.6]].map(([x, y]) => [
          flat(`M${x - 2.6} ${y - 1.2}Q${x} ${y - 3} ${x + 2.6} ${y - 1.2}Q${x + 2.2} ${y + 2} ${x} ${y + 3}Q${x - 2.2} ${y + 2} ${x - 2.6} ${y - 1.2}Z`, '#E8485A'),
          flat(`M${x - 1.8} ${y - 1.8}L${x} ${y - 3.2}L${x + 1.8} ${y - 1.8}L${x} ${y - 0.8}Z`, PAL.leafMid),
        ]),
        sparkleStar(168, 47, 2.6),
      );
    } else {
      append(
        svg,
        // Coffee machine
        softRect(149.5, 50, 20, 23, '#D9604C', { rx: 2.4, shadowOpacity: 0.26 }),
        el('rect', { x: 152, y: 58, width: 15, height: 12, rx: 1, fill: t.deep, stroke: 'none' }),
        el('rect', { x: 157.5, y: 58, width: 4, height: 3, fill: PAL.steelLight, stroke: 'none' }),
        flat('M156 64H163V68.5Q163 70 161.5 70H157.5Q156 70 156 68.5Z', PAL.cream),
        [154.5, 159.5].map((x) => el('circle', { cx: x, cy: 54, r: 1.4, fill: PAL.goldBright, stroke: 'none' })),
        // Biscuit jar
        softRect(119, 63.5, 13, 9.5, '#DDF0F2', { rx: 3, shadowOpacity: 0.2 }),
        [[122.6, 70], [128.2, 70.1], [125.6, 67]].map(([cx, cy]) => el('circle', { cx, cy, r: 2.4, fill: '#C98A48', stroke: 'none' })),
        softRect(120.5, 61.4, 10, 2.8, PAL.coral, { rx: 1.2, shadowOpacity: 0.16 }),
      );
    }
  }
}

/** Recovery ward: a nap, a patched-up teddy and socks that refuse to stay under the blanket */
function drawRecoveryWardInterior(svg, lv) {
  const t = ROOM_THEMES.recovery_ward;
  const vip = lv >= 3;
  const flat = (d, fill, opacity) => el('path', { d, fill, opacity, stroke: 'none' });
  const dot = (cx, cy, r, fill) => el('circle', { cx, cy, r, fill, stroke: 'none' });
  const floorShade = (cx, rx) => el('ellipse', { cx, cy: 96.5, rx, ry: 2.8, fill: PAL.shadow, opacity: 0.22, stroke: 'none' });
  // Bear with the clinic's star plaster on its forehead; (x, y) is the middle of its bottom
  const teddy = (x, y, s, fur, light) => {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` });
    append(
      g,
      dot(-6.4, -22.5, 3.4, fur), dot(6.4, -22.5, 3.4, fur), dot(-6.4, -22.5, 1.7, light), dot(6.4, -22.5, 1.7, light),
      softPath('M-7.5 -11Q0 -14 7.5 -11Q10 -1 6 0H-6Q-10 -1 -7.5 -11Z', fur, { shadowOpacity: 0.18 }),
      el('ellipse', { cx: 0, cy: -5.2, rx: 4.6, ry: 4.8, fill: light, stroke: 'none' }),
      dot(-6.6, -1.6, 3, fur), dot(6.6, -1.6, 3, fur), dot(-6.6, -1.6, 1.5, light), dot(6.6, -1.6, 1.5, light),
      el('ellipse', { cx: 0, cy: -17, rx: 9, ry: 7.8, fill: fur, stroke: 'none' }),
      el('ellipse', { cx: 0, cy: -14.4, rx: 4.2, ry: 3.2, fill: light, stroke: 'none' }),
      dot(-3.8, -18.2, 1.1, t.deep), dot(3.8, -18.2, 1.1, t.deep),
      flat('M-1.5 -16H1.5L0 -14.2Z', t.deep),
      el('rect', { x: -1.5, y: -24.2, width: 9, height: 4, rx: 1.6, fill: '#F7B9A4', transform: 'rotate(18 3 -22)', stroke: 'none' }),
      sparkleStar(3, -22.1, 1.8, PAL.coral),
    );
    return g;
  };

  // Wall
  if (vip) {
    append(
      svg,
      // Moon and stars mobile
      el('rect', { x: 118, y: 21, width: 24, height: 1.8, rx: 0.9, fill: PAL.goldDark, stroke: 'none' }),
      el('rect', { x: 129.4, y: 0, width: 1.2, height: 21, fill: PAL.goldDark, stroke: 'none' }),
      [[120, 7], [130, 4], [140, 9]].map(([x, h]) => el('rect', { x: x - 0.4, y: 22, width: 0.8, height: h, fill: PAL.goldDark, stroke: 'none' })),
      sparkleStar(120, 31.5, 3.6, t.mid),
      flat('M131.5 25.5A5 5 0 1 0 134.5 33.5A5.5 5.5 0 0 1 131.5 25.5Z', PAL.cream),
      sparkleStar(140, 34, 3.4, PAL.coral),
    );
  } else {
    // Bedtime window
    append(
      svg,
      softRect(78, 22, 32, 27, lv === 1 ? PAL.woodLight : PAL.cream, { rx: 1.6, shadowOpacity: 0.2 }),
      el('rect', { x: 80.6, y: 24.6, width: 26.8, height: 21.8, fill: '#4B5A93', stroke: 'none' }),
      flat('M97 28A5.2 5.2 0 1 0 101.5 36.5A6 6 0 0 1 97 28Z', '#FFE9A8'),
      sparkleStar(86, 31, 1.8, PAL.cream),
      sparkleStar(103, 42, 1.4, PAL.cream),
      el('rect', { x: 93.3, y: 24.6, width: 1.4, height: 21.8, fill: lv === 1 ? PAL.woodLight : PAL.cream, stroke: 'none' }),
    );
    if (lv === 2) {
      append(
        svg,
        softPath('M75 22H87Q87 36 79 48H75Z', t.mid, { shadowOpacity: 0.18 }),
        softPath('M113 22H101Q101 36 109 48H113Z', t.mid, { shadowOpacity: 0.18 }),
        softRect(72, 20, 44, 2.8, PAL.wood, { rx: 1.4, shadowOpacity: 0.18 }),
      );
    }
  }

  // Bed
  append(svg, floorShade(64, 50));
  if (vip) {
    append(
      svg,
      softRect(14, 38, 100, 46, t.mid, { rx: 2, shadowOpacity: 0.16 }),
      [26, 42, 58, 74, 90].map((x) => el('rect', { x, y: 42, width: 6, height: 38, fill: '#958CC8', stroke: 'none' })),
    );
  }
  if (lv === 1) {
    append(
      svg,
      // Folding camp bed
      paperLimb(26, 82, 40, 95, 2.4, '#8D8A84'), paperLimb(40, 82, 26, 95, 2.4, '#A9A69E'),
      paperLimb(90, 82, 104, 95, 2.4, '#8D8A84'), paperLimb(104, 82, 90, 95, 2.4, '#A9A69E'),
      softRect(16, 78, 98, 5, '#4E9A86', { rx: 2.5, shadowOpacity: 0.24 }),
      softRect(18, 74, 94, 5, '#F2E6CC', { rx: 2.4, shadowOpacity: 0.12 }),
      softRect(20, 64, 27, 11, PAL.cream, { rx: 5, shadowOpacity: 0.16 }),
      flat('M25 65H27V74H25ZM31 64.2H33V74.6H31ZM37 64.2H39V74.6H37Z', '#9CC7D8'),
    );
  } else if (lv === 2) {
    append(
      svg,
      softRect(13, 50, 7, 45, PAL.wood, { rx: 3, shadowOpacity: 0.24 }),
      softRect(109, 64, 6, 31, PAL.wood, { rx: 3, shadowOpacity: 0.24 }),
      softRect(17, 82, 95, 8, PAL.woodLight, { rx: 1.4, shadowOpacity: 0.22 }),
      softRect(19, 73, 91, 10, PAL.cream, { rx: 4, shadowOpacity: 0.14 }),
      softRect(21, 57, 24, 17, t.tint, { rx: 7, shadowOpacity: 0.16 }),
      softRect(24, 64, 26, 10.5, PAL.cream, { rx: 5, shadowOpacity: 0.16 }),
    );
  } else {
    append(
      svg,
      // A cloud with a price tag
      softPath('M17 94Q9 93 11 85Q8 76 17 74H110Q119 75 117 84Q120 93 111 94Q105 98 98 94.5Q91 98 84 94.5Q77 98 70 94.5Q63 98 56 94.5Q49 98 42 94.5Q35 98 28 94.5Q22 97 17 94Z', PAL.cream, { shadowOpacity: 0.24 }),
      flat('M11.5 86Q30 90 64 88T117 85Q119.5 93 111 94Q105 98 98 94.5Q91 98 84 94.5Q77 98 70 94.5Q63 98 56 94.5Q49 98 42 94.5Q35 98 28 94.5Q22 97 17 94Q10 93 11.5 86Z', t.tint),
      softPath('M18 74Q14 64 23 61Q25 53 34 56Q43 51 48 59Q56 62 52 74Z', PAL.cream, { shadowOpacity: 0.16 }),
      flat('M18 74Q16.5 70 18.5 66.5Q26 72 35 70.5T53 68Q53.5 71 52 74Z', t.tint),
    );
  }
  // Spare blanket folded at the foot, so an empty bed still looks ready
  const quilt = lv === 1 ? ['#D9705C', '#F2B26B'] : lv === 2 ? ['#6E9FC2', '#A8CBE0'] : ['#7C6FC0', '#FFD662'];
  append(
    svg,
    softRect(82, 68.5, 25, 6.5, quilt[0], { rx: 2.6, shadowOpacity: 0.18 }),
    el('rect', { x: 82, y: 70.8, width: 25, height: 1.8, fill: quilt[1], stroke: 'none' }),
  );

  // Sleeping client
  const nap = who(svg, 'patient');
  const head = paperHead(38, 58, 0.88, { eyes: 'closed', rot: -16, hair: '#5A3A2C' });
  append(
    head,
    el('rect', { x: 1, y: -11.4, width: 11, height: 4.8, rx: 2, fill: '#F7B9A4', transform: 'rotate(16 6 -9)', stroke: 'none' }),
    sparkleStar(6.5, -9, 2.2, PAL.coral),
  );
  append(
    nap,
    head,
    // Striped socks
    [[100, 6], [106.5, 12]].map(([x, deg]) => {
      const g = el('g', { transform: `translate(${x} 74) rotate(${deg})` });
      append(
        g,
        softPath('M-3 0V-10Q-3 -14 0.5 -14T4 -10V0Z', '#F28A4B', { shadowOpacity: 0.16 }),
        flat('M-3 -8.5H4V-6.3H-3ZM-3 -4.3H4V-2.1H-3Z', PAL.cream),
      );
      return g;
    }),
    softPath('M45 82Q42 68 53 65Q66 59 78 64.5Q90 61 98 66Q103 69 102 82Q97 84 92 82T82 82T72 82T62 82T52 82Q48 84 45 82Z', quilt[0], { shadowOpacity: 0.2 }),
    flat('M46 71Q48 66.5 53 65Q66 59 78 64.5Q90 61 98 66Q100 67 101 69.5Q91 65 78 69Q64 63.5 54 69.5Q49 70 46.5 73.5Z', quilt[1]),
    lv === 1
      ? [flat('M60 71L68 70L69 78L61 79Z', '#F2E6CC'), flat('M84 72L91 73L90 80L83 79Z', '#7FB79F')]
      : (vip ? [[58, 75], [71, 74], [84, 75], [94, 74]] : [[60, 75], [76, 75], [91, 75]]).map(([x, y]) => (vip ? sparkleStar(x, y, 3, PAL.goldBright) : heartShape(x, y, 2.6, PAL.cream))),
    // Snore bubbles
    dot(55, 53, 1.3, PAL.cream),
    dot(59.5, vip ? 50.5 : 49, 2, PAL.cream),
    softPath(vip ? 'M65 46H75V48.2L69.2 54H75V56.4H64.8V54.2L70.6 48.4H65Z' : 'M64 38H74V40.2L68.2 46H74V48.4H63.8V46.2L69.6 40.4H64Z', PAL.cream, { shadowOpacity: 0.2, dx: 0.8, dy: 1 }),
  );

  if (vip) {
    // Four-poster canopy
    append(
      svg,
      [13, 111].map((x) => [softRect(x, 36, 4, 58, PAL.gold, { rx: 1.6, shadowOpacity: 0.2 }), dot(x + 2, 33.5, 2.8, PAL.goldBright)]),
      softPath('M12 35H116V39.5Q109.5 45 103 39.5Q96.5 45 90 39.5Q83.5 45 77 39.5Q70.5 45 64 39.5Q57.5 45 51 39.5Q44.5 45 38 39.5Q31.5 45 25 39.5Q18.5 45 12 39.5Z', '#7C6FC0', { shadowOpacity: 0.2 }),
      el('rect', { x: 11, y: 33.6, width: 106, height: 2.6, rx: 1.3, fill: PAL.goldBright, stroke: 'none' }),
    );
  }

  // Nurse assistant with a warm bowl
  append(
    who(svg, 'staff'),
    paperTorso(134, 61, '#8FCBBE', PAL.cream),
    paperHead(134, 49, 0.86, { style: 'bun', hair: '#3A2A2A' }),
  );

  // Aftercare corner
  append(svg, floorShade(146, 26));
  if (lv === 1) {
    append(
      svg,
      // Parcel box doing the job of a cabinet
      softRect(122, 76, 46, 19, PAL.kraftTop, { rx: 1, shadowOpacity: 0.24 }),
      el('rect', { x: 122, y: 76, width: 46, height: 4, fill: PAL.kraftBot, stroke: 'none' }),
      el('rect', { x: 141, y: 76, width: 8, height: 19, fill: '#F2E6CC', opacity: 0.8, stroke: 'none' }),
      heartShape(158, 87.5, 3, PAL.coral),
      teddy(157, 76, 0.82, '#B77E54', '#E9C79C'),
    );
  } else {
    append(
      svg,
      softRect(120, 76, 50, 19, vip ? '#FFF8E6' : PAL.woodLight, { rx: 1.6, shadowOpacity: 0.24 }),
      [123, 146.5].map((x) => el('rect', { x, y: 80, width: 20.5, height: 12, rx: 1, fill: vip ? t.tint : PAL.wood, stroke: 'none' })),
      [140, 149.5].map((x) => dot(x, 86, 1.2, PAL.goldBright)),
      softRect(117.5, 73, 55, 4, vip ? PAL.gold : PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
    );
    if (vip) {
      append(svg, teddy(160, 73, 1.12, '#C98F5E', '#F3D8AE'), softPath('M154.5 45.5L153.5 39.5L157 42L160 38L163 42L166.5 39.5L165.5 45.5Z', PAL.goldBright, { shadowOpacity: 0.2 }));
    } else {
      append(
        svg,
        teddy(149.5, 73, 0.74, '#B77E54', '#E9C79C'),
        // Bedside lamp
        el('rect', { x: 162.6, y: 60, width: 1.8, height: 11, fill: PAL.goldDark, stroke: 'none' }),
        el('rect', { x: 159, y: 70.6, width: 9, height: 2.4, rx: 1.2, fill: PAL.goldDark, stroke: 'none' }),
        softPath('M159.5 48H167.5L171 61H156Z', '#F28F7C', { shadowOpacity: 0.22 }),
        flat('M156 61L156.8 58H170.2L171 61Z', '#FFE9A8'),
      );
    }
  }
  // Rice soup, always hot
  const top = lv === 1 ? 76 : 73;
  append(
    svg,
    softPath(`M124 ${top - 7}H138Q137.5 ${top} 133.5 ${top}H128.5Q124.5 ${top} 124 ${top - 7}Z`, vip ? PAL.goldBright : '#5E9FC0', { shadowOpacity: 0.2 }),
    el('ellipse', { cx: 131, cy: top - 7, rx: 7, ry: 1.7, fill: PAL.cream, stroke: 'none' }),
    dot(129, top - 7.2, 0.9, PAL.leafMid),
    dot(133, top - 7, 0.9, PAL.coral),
  );
}

function drawLiftRoomInterior(svg, lv) {
  const t = ROOM_THEMES.lift_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const beam = vip ? PAL.gold : lv === 2 ? PAL.steelLight : PAL.woodLight;
  const beamDark = vip ? PAL.goldDark : lv === 2 ? PAL.steel : PAL.woodDark;
  const wheel = (x, y, r) => [
    el('circle', { cx: x + 1, cy: y + 1.4, r, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
    el('circle', { cx: x, cy: y, r, fill: vip ? PAL.goldBright : lv === 2 ? PAL.cream : PAL.coral, stroke: 'none' }),
    el('circle', { cx: x, cy: y, r: r * 0.66, fill: vip ? PAL.goldDark : lv === 2 ? PAL.steel : PAL.coralDark, stroke: 'none' }),
    el('circle', { cx: x, cy: y, r: r * 0.28, fill: PAL.cream, stroke: 'none' }),
  ];
  const tapeRoll = (x, y, r, body, side) => [
    el('circle', { cx: x + 1.8, cy: y, r, fill: side, stroke: 'none' }),
    el('circle', { cx: x, cy: y, r, fill: body, stroke: 'none' }),
    el('circle', { cx: x, cy: y, r: r * 0.55, fill: side, stroke: 'none' }),
    el('circle', { cx: x + 0.5, cy: y, r: r * 0.42, fill: t.deep, stroke: 'none' }),
  ];
  const upArrow = (x, y, s, fill) => el('path', { d: 'M0 -6L6 0.5H2.6V6H-2.6V0.5H-6Z', transform: `translate(${x} ${y}) scale(${s})`, fill, stroke: 'none' });

  // Left wall, below the name tag
  if (lv === 1) {
    // Paper ruler: how high is the cheek today
    append(
      svg,
      softRect(8, 45, 8, 36, PAL.goldSoft, { rx: 1, shadowOpacity: 0.26 }),
      el('path', { d: 'M8 49h4v1H8zM8 54h2.500v1H8zM8 59h4v1H8zM8 64h2.500v1H8zM8 69h4v1H8zM8 74h2.500v1H8z', fill: t.deep, stroke: 'none' }),
      el('path', { d: 'M19 54.500L13.500 57.500L19 60.500Z', fill: PAL.coralBright, stroke: 'none' }),
    );
  } else if (lv === 2) {
    // Tension dial
    append(
      svg,
      el('circle', { cx: 13.2, cy: 53, r: 9, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      el('circle', { cx: 12, cy: 51.4, r: 9, fill: PAL.steelLight, stroke: 'none' }),
      el('circle', { cx: 12, cy: 51.4, r: 7.2, fill: PAL.cream, stroke: 'none' }),
      el('path', { d: 'M6 51.400A6 6 0 0 1 9 46.200L10.500 48.800A3 3 0 0 0 9 51.400Z', fill: PAL.goldBright, stroke: 'none' }),
      el('path', { d: 'M9 46.200A6 6 0 0 1 15 46.200L13.500 48.800A3 3 0 0 0 10.500 48.800Z', fill: '#4FB06D', stroke: 'none' }),
      el('path', { d: 'M15 46.200A6 6 0 0 1 18 51.400H15A3 3 0 0 0 13.500 48.800Z', fill: PAL.coral, stroke: 'none' }),
      paperLimb(12, 52.6, 13.6, 47.6, 1.2, t.deep),
    );
  } else {
    drawTallLuxuryPlant(svg, 12, 96);
  }

  // The pulley beam is what makes this room: faces go up like cargo
  const beamEnd = lv === 1 ? 97 : 121;
  append(
    svg,
    [78, beamEnd - 6].map((x) => el('rect', { x, y: 0, width: 2.6, height: 23, fill: beamDark, stroke: 'none' })),
    softRect(74, 21, beamEnd - 74, 4.4, beam, { rx: 1.2, shadowOpacity: 0.26 }),
    el('rect', { x: 74, y: 24, width: beamEnd - 74, height: 1.4, rx: 0.7, fill: beamDark, opacity: 0.7, stroke: 'none' }),
  );
  if (lv >= 2) {
    // Counterweight on the second pulley
    const w = vip ? [PAL.goldBright, PAL.goldDark] : ['#F3C9B6', t.mid];
    append(
      svg,
      el('rect', { x: 81, y: 26.4, width: 34, height: 1.1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 117.4, y: 30, width: 1.2, height: vip ? 9 : 12, fill: t.tint, stroke: 'none' }),
      wheel(115, 30, 3.8),
    );
    if (vip) {
      append(svg, softPath('M115.500 38H120.500L122 48H114Z', w[0], { shadowOpacity: 0.24 }), el('path', { d: 'M118.800 38H120.500L122 48H119.600Z', fill: w[1], opacity: 0.6, stroke: 'none' }));
    } else {
      append(svg, [41, 45.4, 49.8].map((y, i) => [softRect(113.6 - i, y, 8.4 + i * 2, 3.8, i % 2 ? w[1] : w[0], { rx: 1.2, shadowOpacity: 0.2 })]));
    }
  }

  // Doctor hauls the rope behind the couch
  append(who(svg, 'staff'), paperTorso(98, 58, PAL.cream, '#C85A5A'), paperHead(98, 46, 0.86, { look: -1.4, style: 'bun', hair: '#3A2A2A' }));
  append(
    svg,
    el('rect', { x: 83.2, y: 30, width: 1.3, height: 29, fill: t.tint, stroke: 'none' }),
    softRect(79.8, 58, 8, 2.6, vip ? PAL.gold : PAL.coral, { rx: 1.3, shadowOpacity: 0.2 }),
  );
  drawPaperCouch(svg, t, trim);
  append(
    who(svg, 'patient'),
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#FFF6EC', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#C85A5A', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#EDA39A', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(44, 53, 0.96, { rot: -22, hair: '#5B3A2C', style: 'bob', look: 1.2 }),
  );
  // One cheek already on its way up, only while someone is being treated
  append(
    who(svg, 'work'),
    append(
      el('g', { transform: 'translate(44 53) rotate(-22) scale(0.96)' }),
      el('path', { d: 'M-5 6.200Q2 8.500 9 1.500Q8.500 12 1.500 12.200Q-4 12 -5 6.200Z', fill: '#C94F5A', stroke: 'none' }),
      el('path', { d: 'M-3.800 7.300Q3 9 8.200 4Q7 9.800 1.500 10Q-2.800 9.800 -3.800 7.300Z', fill: '#FFFFFF', stroke: 'none' }),
    ),
    el('path', { d: 'M51.200 46.500L78.700 27.600L80.500 30.300L54.500 51.300Z', fill: '#FFE3CC', stroke: 'none' }),
    el('path', { d: 'M51.200 46.500L78.700 27.600L79.200 28.400L52.300 48.100Z', fill: PAL.cream, stroke: 'none' }),
    paperLimb(94, 65, 85, 56.5, 4.6, '#F4F1E6'),
    el('circle', { cx: 84, cy: 56, r: 2.8, fill: '#F1C9A8', stroke: 'none' }),
  );
  append(svg, wheel(81, 30, 4.6));

  if (vip) {
    // A real golden lift, jealous of the faces next to it
    append(
      svg,
      el('rect', { x: 126, y: 38, width: 28, height: 52, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      el('rect', { x: 124, y: 37, width: 29, height: 52, rx: 1.4, fill: PAL.gold, stroke: 'none' }),
      el('rect', { x: 150.4, y: 38.4, width: 2.6, height: 50.6, fill: PAL.goldDark, opacity: 0.55, stroke: 'none' }),
      el('rect', { x: 126.6, y: 40, width: 23.8, height: 49, fill: t.deep, stroke: 'none' }),
      el('rect', { x: 126.6, y: 40, width: 11, height: 49, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 139.4, y: 40, width: 11, height: 49, fill: t.mid, stroke: 'none' }),
      el('path', { d: 'M136.600 51V74H133.200V61.500H128.800Z', fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M140.400 51V74H143.800V61.500H148.200Z', fill: '#B34A58', stroke: 'none' }),
      softRect(126, 27, 20, 8.4, t.deep, { rx: 2, shadowOpacity: 0.24 }),
      [130.4, 136, 141.6].map((x, i) => upArrow(x, 31.2, 0.44, i === 2 ? PAL.goldBright : '#B0626C')),
      // Golden tape on its own stand
      el('ellipse', { cx: 166, cy: 96.5, rx: 9, ry: 2.2, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      el('path', { d: 'M161 78H171L173 96H159Z', fill: PAL.cream, stroke: 'none' }),
      el('path', { d: 'M168 78H171L173 96H169Z', fill: t.mid, opacity: 0.7, stroke: 'none' }),
      softRect(158, 75.5, 16, 3.2, PAL.gold, { rx: 1.2, shadowOpacity: 0.2 }),
      tapeRoll(165.4, 67.6, 7.8, PAL.goldBright, PAL.goldDark),
      sparkleStar(172.5, 59, 2.8, '#FFF3B8'),
    );
    return;
  }

  // Poster: droopy cheeks below the line, lifted above it
  const px = lv === 1 ? 110 : 126;
  append(
    svg,
    softRect(px, lv === 1 ? 27 : 25, lv === 1 ? 32 : 26, lv === 1 ? 26 : 23, lv === 1 ? PAL.creamWarm : PAL.steelLight, { rx: lv === 1 ? 0.8 : 2, shadowOpacity: 0.26 }),
  );
  if (lv === 1) {
    append(
      svg,
      el('rect', { x: px + 11, y: 25.4, width: 10, height: 3.4, rx: 0.6, fill: PAL.gold, stroke: 'none' }),
      el('circle', { cx: px + 11.5, cy: 41, r: 7.4, fill: t.mid, stroke: 'none' }),
      el('path', { d: `M${px + 4} 41Q${px + 3} 32 ${px + 11.5} 32T${px + 19} 41Q${px + 16} 36.500 ${px + 11.5} 36.500T${px + 4} 41Z`, fill: PAL.woodDark, stroke: 'none' }),
      el('path', { d: `M${px + 8} 39.200h2v2h-2zM${px + 13} 39.200h2v2h-2zM${px + 8.5} 45.500Q${px + 11.500} 42 ${px + 14.500} 45.500Q${px + 11.500} 44 ${px + 8.500} 45.500Z`, fill: t.deep, stroke: 'none' }),
      upArrow(px + 25.3, 40.5, 1, PAL.coral),
    );
  } else {
    append(
      svg,
      el('rect', { x: px + 1.8, y: 26.8, width: 22.4, height: 19.4, rx: 1.4, fill: PAL.cream, stroke: 'none' }),
      el('circle', { cx: px + 13, cy: 37, r: 6.8, fill: '#F6CDB4', stroke: 'none' }),
      el('path', { d: `M${px + 6} 37Q${px + 5} 28.500 ${px + 13} 28.500T${px + 20} 37Q${px + 17.500} 33 ${px + 13} 33T${px + 6} 37Z`, fill: PAL.woodDark, stroke: 'none' }),
      [10.4, 15.6].map((x) => el('circle', { cx: px + x, cy: 37, r: 0.9, fill: t.deep, stroke: 'none' })),
      el('path', { d: `M${px + 9.4} 39.400Q${px + 13} 41.200 ${px + 16.600} 39.400Q${px + 13} 44 ${px + 9.400} 39.400Z`, fill: '#C94F5A', stroke: 'none' }),
      upArrow(px + 5, 41.5, 0.46, '#3E9A8A'),
      upArrow(px + 21, 41.5, 0.46, '#3E9A8A'),
    );
  }
  if (lv === 1) {
    // Parcel crate as a table, one big roll
    append(
      svg,
      el('ellipse', { cx: 138, cy: 96.5, rx: 20, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      softRect(122, 76, 32, 19, PAL.kraftTop, { rx: 1, shadowOpacity: 0.24 }),
      el('rect', { x: 122, y: 76, width: 32, height: 4, rx: 1, fill: PAL.floorWood, stroke: 'none' }),
      el('rect', { x: 134.5, y: 76, width: 7, height: 19, fill: t.tint, opacity: 0.85, stroke: 'none' }),
      upArrow(147.8, 87.4, 0.62, PAL.woodDark),
      tapeRoll(132, 66.6, 9.4, t.tint, t.mid),
      el('path', { d: 'M132 74H148.500L147 76H132Z', fill: t.tint, stroke: 'none' }),
    );
    return;
  }
  // Steel trolley with tape rolls on pegs
  append(
    svg,
    el('ellipse', { cx: 143, cy: 97, rx: 22, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    [127, 159].map((x) => el('circle', { cx: x, cy: 94.6, r: 2.4, fill: t.deep, stroke: 'none' })),
    softRect(123, 74, 40, 18, PAL.steelLight, { rx: 2, shadowOpacity: 0.24 }),
    el('rect', { x: 125.5, y: 79, width: 35, height: 5, rx: 1, fill: t.mid, stroke: 'none' }),
    el('rect', { x: 125.5, y: 85.4, width: 35, height: 5, rx: 1, fill: t.mid, stroke: 'none' }),
    el('rect', { x: 139, y: 80.8, width: 8, height: 1.3, rx: 0.6, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 139, y: 87.2, width: 8, height: 1.3, rx: 0.6, fill: t.deep, stroke: 'none' }),
    softRect(121, 72.4, 44, 3.2, PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
    tapeRoll(131, 64.6, 7.8, t.tint, t.mid),
    tapeRoll(150, 66.4, 6, '#F2B25E', '#C07C2C'),
  );
}

/**
 * Hair transplant room (Lv.1-3): reclining transplant chair, hairline ring lamp / LED growth dome,
 * follicle graft tray, and wall wig stands. Reads clearly as a hair room even when empty.
 */
function drawHairRoomInterior(svg, lv) {
  const t = ROOM_THEMES.hair_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const metal = vip ? PAL.gold : lv === 2 ? PAL.steelLight : PAL.woodLight;
  const metalDark = vip ? PAL.goldDark : lv === 2 ? PAL.steelDark : PAL.woodDark;

  const wigStand = (cx, baseY, hairCol, hairShade, style = 'bob') => [
    el('ellipse', { cx: cx + 0.6, cy: baseY, rx: 5.5, ry: 1.3, fill: PAL.shadow, opacity: 0.2, stroke: 'none' }),
    el('rect', { x: cx - 3.6, y: baseY - 1.8, width: 7.2, height: 1.8, rx: 0.8, fill: vip ? PAL.gold : PAL.steel, stroke: 'none' }),
    el('rect', { x: cx - 1, y: baseY - 7, width: 2, height: 5.4, fill: metalDark, stroke: 'none' }),
    el('ellipse', { cx, cy: baseY - 10.5, rx: 4.5, ry: 5.2, fill: PAL.creamWarm, stroke: 'none' }),
    style === 'wave'
      ? el('path', { d: `M${cx - 5.4} ${baseY - 7.5}Q${cx - 6.6} ${baseY - 16.5} ${cx} ${baseY - 17}Q${cx + 6.6} ${baseY - 16.5} ${cx + 5.4} ${baseY - 7.5}Q${cx + 3.2} ${baseY - 10.5} ${cx} ${baseY - 11.5}Q${cx - 3.2} ${baseY - 10.5} ${cx - 5.4} ${baseY - 7.5}Z`, fill: hairCol, stroke: 'none' })
      : el('path', { d: `M${cx - 5} ${baseY - 9}Q${cx - 5.5} ${baseY - 16.5} ${cx} ${baseY - 16.8}Q${cx + 5.5} ${baseY - 16.5} ${cx + 5} ${baseY - 9}Q${cx + 2.5} ${baseY - 12} ${cx} ${baseY - 12}Q${cx - 2.5} ${baseY - 12} ${cx - 5} ${baseY - 9}Z`, fill: hairCol, stroke: 'none' }),
    el('path', { d: `M${cx - 2.6} ${baseY - 14.2}Q${cx} ${baseY - 15.6} ${cx + 2.6} ${baseY - 14.2}Q${cx} ${baseY - 14.5} ${cx - 2.6} ${baseY - 14.2}Z`, fill: hairShade, opacity: 0.72, stroke: 'none' }),
  ];

  const graftTray = (x, y, count) => {
    const w = count * 6.5 + 8;
    const sprouts = [];
    for (let i = 0; i < count; i += 1) {
      const sx = x + 6.5 + i * 6.5;
      sprouts.push(
        el('ellipse', { cx: sx, cy: y - 1.5, rx: 2.2, ry: 1.1, fill: t.mid, stroke: 'none' }),
        el('path', { d: `M${sx - 1.8} ${y - 1.6}Q${sx - 2.2} ${y - 6.2} ${sx} ${y - 7.6}Q${sx + 2.2} ${y - 6.2} ${sx + 1.8} ${y - 1.6}Z`, fill: '#3B2923', stroke: 'none' }),
        el('path', { d: `M${sx - 0.6} ${y - 3.8}Q${sx} ${y - 6.4} ${sx + 0.8} ${y - 3.8}Z`, fill: vip ? PAL.goldBright : PAL.cream, opacity: 0.75, stroke: 'none' }),
      );
    }
    return [
      softRect(x, y - 3, w, 4.2, vip ? PAL.gold : PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
      el('rect', { x: x + 2, y: y - 2.4, width: w - 4, height: 2.4, rx: 0.8, fill: t.tint, stroke: 'none' }),
      ...sprouts,
    ];
  };

  // Left wall (below name tag): hairline chart / scalp scan / luxury plant
  if (lv === 1) {
    append(
      svg,
      softRect(8, 43, 22, 24, PAL.creamWarm, { rx: 1, shadowOpacity: 0.24 }),
      el('rect', { x: 14, y: 41.4, width: 10, height: 3, rx: 0.6, fill: PAL.gold, stroke: 'none' }),
      el('circle', { cx: 19, cy: 56, r: 6.4, fill: '#F1C9A8', stroke: 'none' }),
      el('path', { d: 'M12.6 55.5Q13 48.5 19 48.5T25.4 55.5Q22.5 52.5 19 52.5T12.6 55.5Z', fill: '#3B2923', stroke: 'none' }),
      el('path', { d: 'M19 46.5Q17 44 19 43Q21 44 19 46.5Z', fill: PAL.leafMid, stroke: 'none' }),
      el('rect', { x: 13.5, y: 63.5, width: 11, height: 1.6, rx: 0.8, fill: t.mid, stroke: 'none' }),
    );
  } else if (lv === 2) {
    append(
      svg,
      softRect(6, 41, 26, 21, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 8, y: 43, width: 22, height: 17, rx: 1.2, fill: t.deep, stroke: 'none' }),
      [13, 19, 25].map((sx, idx) => [
        el('path', { d: `M${sx - 2} 57Q${sx - 2.2} ${49 - idx * 1.4} ${sx} ${47 - idx * 1.4}Q${sx + 2.2} ${49 - idx * 1.4} ${sx + 2} 57Z`, fill: PAL.mintBright, stroke: 'none' }),
        el('circle', { cx: sx, cy: 57, r: 1.8, fill: PAL.goldBright, stroke: 'none' }),
      ]),
    );
  } else {
    drawTallLuxuryPlant(svg, 12, 96);
    append(
      svg,
      softRect(22, 39, 17, 19, PAL.gold, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 23.8, y: 40.8, width: 13.4, height: 15.4, rx: 1.2, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 30.5, cy: 49.5, r: 4.8, fill: '#F1C9A8', stroke: 'none' }),
      el('path', { d: 'M25.7 49Q26 43.5 30.5 43.5T35.3 49Q33 46.5 30.5 46.5T25.7 49Z', fill: PAL.goldBright, stroke: 'none' }),
    );
  }

  // Overhead / side hairline lighting or LED growth dome (light cone behind people)
  if (lv === 1) {
    append(
      svg,
      el('polygon', { points: '49,36 62,36 74,72 34,72', fill: '#FFF4C8', opacity: 0.14, stroke: 'none' }),
      paperLimb(33, 94, 33, 38, 2.4, metalDark),
      paperLimb(33, 38, 52, 33, 2.4, metal),
      el('rect', { x: 27, y: 93, width: 12, height: 3, rx: 1.4, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 33, cy: 38, r: 2.6, fill: PAL.cream, stroke: 'none' }),
      softPath('M46 35Q47 28 55.5 28Q64 28 65 35Z', PAL.cream, { shadowOpacity: 0.22 }),
      el('ellipse', { cx: 55.5, cy: 35, rx: 8.5, ry: 2, fill: PAL.goldBright, stroke: 'none' }),
    );
  } else if (lv === 2) {
    append(
      svg,
      el('polygon', { points: '44,35 67,35 80,74 32,74', fill: '#E8FFF2', opacity: 0.15, stroke: 'none' }),
      el('rect', { x: 54.4, y: 0, width: 2.2, height: 24, fill: metalDark, stroke: 'none' }),
      el('circle', { cx: 55.5, cy: 25, r: 3.2, fill: PAL.steelLight, stroke: 'none' }),
      // Magnifying ring lamp head
      softRect(42, 27, 27, 8, PAL.cream, { rx: 4, shadowOpacity: 0.24 }),
      el('rect', { x: 45, y: 31.6, width: 21, height: 2.8, rx: 1.4, fill: '#8BF2CE', stroke: 'none' }),
      el('circle', { cx: 55.5, cy: 31, r: 3.6, fill: '#CDEAF2', stroke: 'none' }),
    );
  } else {
    // Lv.3 Overhead LED Hair-Growth Dome!
    append(
      svg,
      el('polygon', { points: '40,38 71,38 84,76 28,76', fill: '#FFE6A8', opacity: 0.17, stroke: 'none' }),
      el('rect', { x: 54.2, y: 0, width: 2.6, height: 19, fill: PAL.goldDark, stroke: 'none' }),
      softPath('M38 38Q38 19 55.5 19T73 38Q64 41 55.5 41T38 38Z', PAL.cream, { shadowOpacity: 0.26 }),
      el('path', { d: 'M39.5 34Q41 21 55.5 21T71.5 34Q63 31 55.5 31T39.5 34Z', fill: PAL.gold, stroke: 'none' }),
      el('ellipse', { cx: 55.5, cy: 38, rx: 15.5, ry: 3.2, fill: t.deep, stroke: 'none' }),
      [44, 50, 55.5, 61, 67].map((lx, idx) => el('circle', { cx: lx, cy: 38, r: 2.1, fill: idx % 2 === 0 ? PAL.coralBright : PAL.goldBright, stroke: 'none' })),
      sparkleStar(38, 25, 2.8, PAL.goldBright),
      sparkleStar(74, 26, 2.6, '#E8FFF2'),
    );
  }

  // Doctor behind the chair with magnifying headband
  const docHead = paperHead(96, 46, 0.86, { style: 'short', hair: '#3B2923', look: -1.4 });
  append(
    docHead,
    el('rect', { x: -11, y: -7.5, width: 22, height: 3, rx: 1.4, fill: vip ? PAL.gold : '#2F8F78', stroke: 'none' }),
    el('circle', { cx: -3.5, cy: -5.8, r: 2.8, fill: PAL.cream, stroke: 'none' }),
    el('circle', { cx: -3.5, cy: -5.8, r: 1.6, fill: '#7CF0D0', stroke: 'none' }),
  );
  append(who(svg, 'staff'), paperTorso(96, 58, PAL.cream, '#2E8B57'), docHead);

  // Hair transplant reclining chair (distinct pedestal + high headrest + footrest)
  append(
    svg,
    el('ellipse', { cx: 68, cy: 96.5, rx: 32, ry: 3, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    // Pedestal base & hydraulic column
    el('ellipse', { cx: 66, cy: 95, rx: 18, ry: 3, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 61, y: 81, width: 10, height: 14, rx: 1.5, fill: metalDark, stroke: 'none' }),
    el('rect', { x: 63, y: 81, width: 3, height: 14, fill: metal, opacity: 0.65, stroke: 'none' }),
    // Cushioned headrest + reclining backrest + seat + footrest
    softRect(38, 49, 13, 12, t.tint, { rx: 5, shadowOpacity: 0.18 }),
    softPath('M43 56Q49 52 54 60L62 74H96Q102 74 102 79T96 84H58Q51 84 47 77L41 63Q39 59 43 56Z', t.tint, { shadowOpacity: 0.24 }),
    el('path', { d: 'M47 77L41 63Q39 59 43 56L54 78H101Q100 84 96 84H58Q51 84 47 77Z', fill: t.mid, stroke: 'none' }),
    // Armrest & footrest bar
    softRect(58, 69, 24, 4.4, trim, { rx: 2, shadowOpacity: 0.18 }),
    el('rect', { x: 96, y: 84, width: 3.4, height: 9, rx: 1.4, fill: metalDark, stroke: 'none' }),
    el('rect', { x: 93, y: 91.5, width: 12, height: 3, rx: 1.4, fill: trim, stroke: 'none' }),
  );

  // Patient sitting/reclining in the transplant chair with salon cape
  append(
    who(svg, 'patient'),
    softPath('M53 63Q62 56 73 63L82 76H55Q49 71 53 63Z', '#F3FBF5', { shadowOpacity: 0.14 }),
    softPath('M61 67Q75 61 92 67Q97 70 96 76H61Z', '#E8A86C', { shadowOpacity: 0.14 }),
    el('ellipse', { cx: 70, cy: 67, rx: 4, ry: 2.5, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(52, 53, 0.94, { rot: -16, style: 'short', hair: '#5A3A2C', look: 1.2 }),
  );

  // Doctor's working hand with blunt rounded graft-planter wand + freshly planted sprout sparkle
  append(
    who(svg, 'work'),
    paperLimb(88, 65, 74, 56, 4.8, '#E4F1EC'),
    el('circle', { cx: 73, cy: 55.4, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperLimb(74.5, 55.5, 65, 49.5, 3.2, vip ? PAL.gold : '#4FA9C4'),
    el('circle', { cx: 63.6, cy: 48.6, r: 1.5, fill: PAL.cream, stroke: 'none' }),
    sparkleStar(57, 44.5, 3, PAL.goldBright),
  );

  // Right wall wig shelf (wig stands!)
  append(
    svg,
    softRect(121, 47, 49, 3.2, trim, { rx: 1.2, shadowOpacity: 0.24 }),
    wigStand(133, 47, '#4B3126', '#7A5442', 'bob'),
    lv >= 2 ? wigStand(152, 47, vip ? '#E6B24C' : '#6A3F2C', vip ? '#FFF2B8' : '#976348', 'wave') : [
      // Cute mini potted sprout on Lv.1 shelf
      el('path', { d: 'M152 40h8l-1.4 7h-5.2z', fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M156 40Q151 34 154 31Q157 34 156 40ZM156 40Q161 34 159 31Q155 34 156 40Z', fill: PAL.leafLight, stroke: 'none' }),
    ],
    vip ? [
      el('rect', { x: 162, y: 37, width: 5.5, height: 10, rx: 1.5, fill: PAL.goldBright, stroke: 'none' }),
      el('rect', { x: 163.2, y: 34.8, width: 3.1, height: 2.5, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
      sparkleStar(165, 32, 2.5, PAL.goldBright),
    ] : null,
  );

  // Right floor furniture: graft tray table (Lv.1 wood -> Lv.2 steel trolley -> Lv.3 VIP gold cabinet)
  if (lv === 1) {
    append(
      svg,
      el('ellipse', { cx: 144, cy: 96.5, rx: 21, ry: 2.5, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      paperLimb(130, 77, 128, 94, 2.8, PAL.woodDark),
      paperLimb(158, 77, 160, 94, 2.8, PAL.woodDark),
      el('rect', { x: 129, y: 86, width: 30, height: 2.2, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
      softRect(122, 74, 44, 4, PAL.woodLight, { rx: 1.5, shadowOpacity: 0.24 }),
      graftTray(125, 74, 3),
      // Hair mist spray bottle
      el('rect', { x: 155, y: 65, width: 6.5, height: 9, rx: 1.6, fill: '#7CCBE6', stroke: 'none' }),
      el('rect', { x: 156.5, y: 62.5, width: 3.5, height: 2.8, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
    );
    return;
  }

  if (lv === 2) {
    append(
      svg,
      el('ellipse', { cx: 145, cy: 97, rx: 23, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      [129, 161].map((x) => el('circle', { cx: x, cy: 94.6, r: 2.4, fill: t.deep, stroke: 'none' })),
      softRect(124, 73, 42, 19, PAL.steelLight, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 127, y: 78, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 127, y: 84.8, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 141, y: 79.8, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      el('rect', { x: 141, y: 86.6, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      softRect(122, 71.4, 46, 3.2, PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
      graftTray(124, 71.4, 4),
      el('rect', { x: 160, y: 62.5, width: 5.5, height: 9, rx: 1.5, fill: PAL.mintBright, stroke: 'none' }),
      el('rect', { x: 161.2, y: 60.4, width: 3.1, height: 2.4, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
    );
    return;
  }

  // Lv.3 VIP cream & gold cabinet + illuminated graft tray
  append(
    svg,
    el('ellipse', { cx: 145, cy: 96.5, rx: 24, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(122, 73, 46, 22, PAL.cream, { rx: 2.4, shadowOpacity: 0.26 }),
    [125, 146].map((x) => [
      el('rect', { x, y: 77, width: 19, height: 14, rx: 1.4, fill: t.tint, stroke: 'none' }),
      el('rect', { x: x + 7, y: 82.5, width: 5, height: 1.8, rx: 0.9, fill: PAL.goldDark, stroke: 'none' }),
    ]),
    softRect(119.5, 70.6, 51, 3.6, PAL.gold, { rx: 1.4, shadowOpacity: 0.22 }),
    graftTray(122, 70.6, 4),
    el('rect', { x: 158.5, y: 61, width: 6.5, height: 9.6, rx: 1.6, fill: PAL.goldBright, stroke: 'none' }),
    el('rect', { x: 160, y: 58.6, width: 3.5, height: 2.6, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
    sparkleStar(145, 58, 2.8, PAL.goldBright),
  );
}

/**
 * Brow tattoo room (Lv.1-3): warm peach-rose studio with brow-shape posters / gold plaque,
 * floor lamp -> ring lamp -> studio vanity mirror, beauty couch, and pigment bottle trolley/display.
 */
function drawBrowRoomInterior(svg, lv) {
  const t = ROOM_THEMES.brow_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const metal = vip ? PAL.gold : lv === 2 ? PAL.steelLight : PAL.woodLight;
  const metalDark = vip ? PAL.goldDark : lv === 2 ? PAL.steelDark : PAL.woodDark;

  const browPair = (cx, cy, s, fill) => el('g', { transform: `translate(${cx} ${cy}) scale(${s})`, stroke: 'none' }, [
    el('path', { d: 'M-11 1.5Q-6.5 -3 -1.8 -0.4Q-1.4 0.8 -2.2 1.4Q-6.4 -0.4 -10.5 2.2Z', fill }),
    el('path', { d: 'M11 1.5Q6.5 -3 1.8 -0.4Q1.4 0.8 2.2 1.4Q6.4 -0.4 10.5 2.2Z', fill }),
  ]);

  const inkBottle = (x, baseY, bodyFill, capFill, h = 8.5) => [
    el('rect', { x: x - 2.6, y: baseY - h, width: 5.2, height: h, rx: 1.3, fill: bodyFill, stroke: 'none' }),
    el('rect', { x: x - 1.5, y: baseY - h - 2.2, width: 3, height: 2.6, rx: 0.8, fill: capFill, stroke: 'none' }),
    el('rect', { x: x - 1.6, y: baseY - h * 0.62, width: 3.2, height: 2.6, rx: 0.5, fill: PAL.cream, opacity: 0.9, stroke: 'none' }),
  ];

  // Left wall (below name tag): brow shape poster (Lv.1) -> framed chart (Lv.2) -> plant + gold plaque (Lv.3)
  if (lv === 1) {
    append(
      svg,
      softRect(7, 42, 24, 24, PAL.creamWarm, { rx: 1, shadowOpacity: 0.24 }),
      el('rect', { x: 14, y: 40.4, width: 10, height: 3, rx: 0.6, fill: PAL.gold, stroke: 'none' }),
      browPair(19, 50, 0.72, '#3B2923'),
      browPair(19, 56.5, 0.82, '#6A4435'),
      el('rect', { x: 11.5, y: 61.5, width: 15, height: 1.6, rx: 0.8, fill: t.mid, stroke: 'none' }),
    );
  } else if (lv === 2) {
    append(
      svg,
      softRect(6, 40, 26, 22, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 8, y: 42, width: 22, height: 18, rx: 1.2, fill: t.deep, stroke: 'none' }),
      browPair(19, 49.5, 0.85, PAL.goldBright),
      el('rect', { x: 18.4, y: 44.5, width: 1.2, height: 11, fill: t.trim, opacity: 0.5, stroke: 'none' }),
      el('rect', { x: 11, y: 56, width: 16, height: 1.6, rx: 0.8, fill: '#F49AA8', stroke: 'none' }),
    );
  } else {
    drawTallLuxuryPlant(svg, 11, 96);
    append(
      svg,
      softRect(21, 39, 19, 19, PAL.gold, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 22.8, y: 40.8, width: 15.4, height: 15.4, rx: 1.2, fill: t.deep, stroke: 'none' }),
      browPair(30.5, 48.5, 0.65, PAL.goldBright),
      sparkleStar(30.5, 43.5, 2.2, PAL.cream),
    );
  }

  // Lighting / Vanity mirror centerpiece (behind people so light never hides faces)
  if (lv === 1) {
    append(
      svg,
      el('polygon', { points: '44,37 59,37 72,72 30,72', fill: '#FFF4C8', opacity: 0.14, stroke: 'none' }),
      paperLimb(33, 94, 33, 39, 2.4, metalDark),
      paperLimb(33, 39, 50, 34, 2.4, metal),
      el('rect', { x: 27, y: 93, width: 12, height: 3, rx: 1.4, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 33, cy: 39, r: 2.6, fill: PAL.cream, stroke: 'none' }),
      softPath('M43 36Q44 29 51.5 29Q59 29 60 36Z', PAL.cream, { shadowOpacity: 0.22 }),
      el('ellipse', { cx: 51.5, cy: 36, rx: 7.8, ry: 1.9, fill: PAL.goldBright, stroke: 'none' }),
    );
  } else if (lv === 2) {
    // Overhead magnifying ring lamp
    append(
      svg,
      el('polygon', { points: '44,36 66,36 79,74 31,74', fill: '#FFF2DC', opacity: 0.16, stroke: 'none' }),
      el('rect', { x: 54, y: 0, width: 2.2, height: 22, fill: metalDark, stroke: 'none' }),
      el('circle', { cx: 55, cy: 23, r: 3, fill: PAL.steelLight, stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 9.2, fill: PAL.cream, stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 6.4, fill: '#FFE7B5', stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 4, fill: t.walls[1][0], stroke: 'none' }),
    );
  } else {
    // Lv.3 Hollywood studio vanity mirror with warm glowing bulbs behind the couch!
    append(
      svg,
      softRect(54, 20, 56, 36, PAL.gold, { rx: 4, shadowOpacity: 0.26 }),
      el('rect', { x: 57, y: 23, width: 50, height: 30, rx: 2.4, fill: '#FDECE8', stroke: 'none' }),
      el('polygon', { points: '61,23 73,23 63,53 57,53', fill: '#FFFFFF', opacity: 0.48, stroke: 'none' }),
      el('polygon', { points: '79,23 86,23 76,53 69,53', fill: '#FFFFFF', opacity: 0.34, stroke: 'none' }),
      // Hollywood bulbs along top and sides
      [60, 71, 82, 93, 104].map((bx) => [
        el('circle', { cx: bx, cy: 22.2, r: 3.4, fill: PAL.goldBright, opacity: 0.32, stroke: 'none' }),
        el('circle', { cx: bx, cy: 22.2, r: 1.9, fill: PAL.cream, stroke: 'none' }),
      ]),
      [30, 39, 48].map((by) => [
        el('circle', { cx: 56.2, cy: by, r: 1.8, fill: PAL.cream, stroke: 'none' }),
        el('circle', { cx: 107.8, cy: by, r: 1.8, fill: PAL.cream, stroke: 'none' }),
      ]),
      sparkleStar(52, 23, 2.8, PAL.goldBright),
      sparkleStar(112, 24, 2.6, PAL.cream),
    );
  }

  // Brow artist behind the beauty couch
  const artistHead = paperHead(90, 46, 0.86, { bun: true, hair: '#3B2923', look: -1.4 });
  append(
    artistHead,
    el('path', { d: 'M-10.5 -5.5Q0 -10 10.5 -5.5V-3Q0 -7 -10.5 -3Z', fill: vip ? PAL.gold : '#D97B86', stroke: 'none' }),
  );
  append(who(svg, 'staff'), paperTorso(90, 58, PAL.cream, '#B85C6E'), artistHead);

  // Beauty treatment couch
  drawPaperCouch(svg, t, trim);

  // Client reclining peacefully with cozy blanket
  append(
    who(svg, 'patient'),
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#FFF8F5', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#E8958A', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#F8C4B8', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(44, 53, 0.96, { rot: -22, eyes: 'closed', style: 'bob', hair: '#5A3A2C' }),
  );

  // Artist's working hand with blunt rounded brow-brush pen + sparkle near brow
  append(
    who(svg, 'work'),
    paperLimb(81, 66, 67, 56, 4.8, '#F6ECE9'),
    el('circle', { cx: 66, cy: 55.4, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperLimb(67.5, 55.5, 57, 49.5, 2.8, vip ? PAL.gold : '#B85C6E'),
    el('circle', { cx: 55.6, cy: 48.6, r: 1.4, fill: '#3B2923', stroke: 'none' }),
    sparkleStar(52, 45.5, 2.8, PAL.goldBright),
  );

  // Right side: Lv.1 wooden table -> Lv.2 pigment trolley + tabletop mirror -> Lv.3 luxury pigment display cabinet
  if (lv === 1) {
    append(
      svg,
      el('ellipse', { cx: 144, cy: 96.5, rx: 20, ry: 2.5, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      paperLimb(130, 77, 128, 94, 2.8, PAL.woodDark),
      paperLimb(158, 77, 160, 94, 2.8, PAL.woodDark),
      el('rect', { x: 129, y: 86, width: 30, height: 2.2, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
      softRect(122, 74, 44, 4, PAL.woodLight, { rx: 1.5, shadowOpacity: 0.24 }),
      inkBottle(131, 74, '#4A3128', PAL.cream, 9),
      inkBottle(139, 74, '#7A4F3D', PAL.cream, 7.5),
      // Brow stencil card standing on table
      softRect(147, 63, 15, 11, PAL.cream, { rx: 1.4, shadowOpacity: 0.18 }),
      browPair(154.5, 68.5, 0.45, '#3B2923'),
    );
    return;
  }

  if (lv === 2) {
    append(
      svg,
      el('ellipse', { cx: 145, cy: 97, rx: 23, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      [129, 161].map((x) => el('circle', { cx: x, cy: 94.6, r: 2.4, fill: t.deep, stroke: 'none' })),
      softRect(124, 73, 42, 19, PAL.steelLight, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 127, y: 78, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 127, y: 84.8, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 141, y: 79.8, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      el('rect', { x: 141, y: 86.6, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      softRect(122, 71.4, 46, 3.2, PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
      // Pigment bottle set on trolley
      inkBottle(129, 71.4, '#3D2A22', PAL.goldBright, 8.5),
      inkBottle(136.5, 71.4, '#6E4B3A', PAL.cream, 9.5),
      inkBottle(144, 71.4, '#8A5A6A', PAL.cream, 7.5),
      // Tabletop vanity mirror on the right of trolley
      el('rect', { x: 155, y: 69.4, width: 9, height: 2, rx: 1, fill: PAL.steelDark, stroke: 'none' }),
      el('rect', { x: 158.7, y: 65, width: 1.6, height: 5, fill: PAL.steelDark, stroke: 'none' }),
      el('ellipse', { cx: 159.5, cy: 58.5, rx: 6.2, ry: 7.4, fill: PAL.cream, stroke: 'none' }),
      el('ellipse', { cx: 159.5, cy: 58.5, rx: 4.8, ry: 6, fill: '#FDECE8', stroke: 'none' }),
      el('path', { d: 'M156.5 57L160.5 53.5L162 55L158 58.5Z', fill: '#FFFFFF', opacity: 0.65, stroke: 'none' }),
    );
    return;
  }

  // Lv.3 Luxury wall pigment display shelf + cream & gold cabinet
  append(
    svg,
    softRect(121, 31, 49, 26, PAL.gold, { rx: 2.2, shadowOpacity: 0.24 }),
    el('rect', { x: 123, y: 33, width: 45, height: 22, rx: 1.4, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 124, y: 43, width: 43, height: 1.8, fill: PAL.gold, stroke: 'none' }),
    // Top row of luxury gold-capped pigments
    inkBottle(131, 43, '#3D2A22', PAL.goldBright, 7),
    inkBottle(139, 43, '#6E4B3A', PAL.goldBright, 7.5),
    inkBottle(147, 43, '#8C5266', PAL.goldBright, 7),
    inkBottle(155, 43, '#4F3570', PAL.goldBright, 7.5),
    // Bottom row
    inkBottle(133, 54, '#C8785A', PAL.goldBright, 7),
    inkBottle(143, 54, '#2E1F1A', PAL.goldBright, 7.5),
    inkBottle(153, 54, '#D9A043', PAL.goldBright, 7),
    // Lower VIP cream & gold cabinet
    el('ellipse', { cx: 145, cy: 96.5, rx: 24, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(122, 73, 46, 22, PAL.cream, { rx: 2.4, shadowOpacity: 0.26 }),
    [125, 146].map((x) => [
      el('rect', { x, y: 77, width: 19, height: 14, rx: 1.4, fill: t.tint, stroke: 'none' }),
      el('rect', { x: x + 7, y: 82.5, width: 5, height: 1.8, rx: 0.9, fill: PAL.goldDark, stroke: 'none' }),
    ]),
    softRect(119.5, 70.6, 51, 3.6, PAL.gold, { rx: 1.4, shadowOpacity: 0.22 }),
    inkBottle(132, 70.6, '#3D2A22', PAL.goldBright, 9),
    inkBottle(141, 70.6, '#6E4B3A', PAL.goldBright, 8),
    softRect(150, 60.6, 15, 10, PAL.gold, { rx: 1.5, shadowOpacity: 0.18 }),
    el('rect', { x: 151.6, y: 62.2, width: 11.8, height: 6.8, rx: 0.8, fill: PAL.cream, stroke: 'none' }),
    browPair(157.5, 65.6, 0.42, '#3B2923'),
    sparkleStar(164, 58, 2.8, PAL.goldBright),
  );
}

/** Lip-sculpting studio (Lv.1-3, viewBox="0 0 180 108"): rose-berry/pastel-plum tone, readable even when empty. */
function drawLipRoomInterior(svg, lv) {
  const t = ROOM_THEMES.lip_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const metal = vip ? PAL.gold : lv === 2 ? '#E8DCE4' : PAL.steel;
  const metalDark = vip ? PAL.goldDark : PAL.steelDark;

  const lipEmblem = (cx, cy, s, fill = '#E55A8A', shine = '#FFE8F2') => el('g', { transform: `translate(${cx} ${cy}) scale(${s})` }, [
    el('path', { d: 'M-11 0Q-6.2 -5.8 -2.2 -3Q0 -1.5 2.2 -3Q6.2 -5.8 11 0Q8.4 6.6 0 6.8Q-8.4 6.6 -11 0Z', fill, stroke: 'none' }),
    el('path', { d: 'M-7.8 0.4Q0 1.4 7.8 0.4Q0 2.6 -7.8 0.4Z', fill: t.deep, opacity: 0.45, stroke: 'none' }),
    el('ellipse', { cx: -2.4, cy: 3.4, rx: 3, ry: 1.1, fill: shine, opacity: 0.85, stroke: 'none' }),
  ]);

  const glossBottle = (x, y, bodyCol, capCol, h = 8.5) => [
    el('rect', { x: x - 2.3, y: y - h, width: 4.6, height: h, rx: 1.5, fill: bodyCol, stroke: 'none' }),
    el('rect', { x: x - 1.5, y: y - h - 2.4, width: 3, height: 2.8, rx: 0.9, fill: capCol, stroke: 'none' }),
    el('rect', { x: x - 1.3, y: y - h * 0.65, width: 2.6, height: 2.4, rx: 0.6, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
  ];

  // Left wall: Lv.1 taped cupid-lip poster -> Lv.2 framed 3-lip chart -> Lv.3 luxury plant + gold lip emblem plaque
  if (lv === 1) {
    append(
      svg,
      softRect(8, 41, 21, 21, PAL.creamWarm, { rx: 0.8, shadowOpacity: 0.24 }),
      el('rect', { x: 14, y: 39.4, width: 9, height: 3.2, rx: 0.6, fill: PAL.gold, opacity: 0.9, stroke: 'none' }),
      lipEmblem(18.5, 49.5, 0.72, '#DE5482', '#FFF4F8'),
      el('rect', { x: 11.5, y: 57, width: 14, height: 1.8, rx: 0.9, fill: '#C26699', stroke: 'none' }),
    );
  } else if (lv === 2) {
    append(
      svg,
      softRect(6, 39, 26, 23, PAL.cream, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 8, y: 41, width: 22, height: 19, rx: 1.2, fill: t.deep, stroke: 'none' }),
      lipEmblem(19, 46.5, 0.56, '#F48FB6', PAL.cream),
      lipEmblem(19, 54.5, 0.74, '#FF689B', '#FFE8F2'),
      sparkleStar(26.5, 45.5, 2, PAL.goldBright),
    );
  } else {
    drawTallLuxuryPlant(svg, 11, 96);
    append(
      svg,
      softRect(21, 39, 19, 19, PAL.gold, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 22.8, y: 40.8, width: 15.4, height: 15.4, rx: 1.2, fill: t.deep, stroke: 'none' }),
      lipEmblem(30.5, 48.5, 0.62, '#FF70A4', '#FFF2F8'),
      sparkleStar(30.5, 43.2, 2.2, PAL.goldBright),
    );
  }

  // Lighting / Vanity centerpiece (behind people so light never covers faces)
  if (lv === 1) {
    append(
      svg,
      el('polygon', { points: '44,37 59,37 72,72 30,72', fill: '#FFE6F2', opacity: 0.14, stroke: 'none' }),
      paperLimb(33, 94, 33, 39, 2.4, metalDark),
      paperLimb(33, 39, 50, 34, 2.4, metal),
      el('rect', { x: 27, y: 93, width: 12, height: 3, rx: 1.4, fill: t.deep, stroke: 'none' }),
      el('circle', { cx: 33, cy: 39, r: 2.6, fill: PAL.cream, stroke: 'none' }),
      softPath('M43 36Q44 29 51.5 29Q59 29 60 36Z', '#FCE0F0', { shadowOpacity: 0.22 }),
      el('ellipse', { cx: 51.5, cy: 36, rx: 7.8, ry: 1.9, fill: PAL.goldBright, stroke: 'none' }),
    );
  } else if (lv === 2) {
    // Overhead pastel-pink ring light
    append(
      svg,
      el('polygon', { points: '44,36 66,36 79,74 31,74', fill: '#FFE2F4', opacity: 0.16, stroke: 'none' }),
      el('rect', { x: 54, y: 0, width: 2.2, height: 22, fill: metalDark, stroke: 'none' }),
      el('circle', { cx: 55, cy: 23, r: 3, fill: PAL.steelLight, stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 9.2, fill: '#F8BDD8', stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 6.4, fill: '#FFF4FA', stroke: 'none' }),
      el('circle', { cx: 55, cy: 31, r: 4, fill: t.walls[1][0], stroke: 'none' }),
    );
  } else {
    // Lv.3 Arched gold Hollywood vanity mirror with warm bulbs
    append(
      svg,
      softPath('M54 56V32Q54 18 82 18Q110 18 110 32V56Z', PAL.gold, { shadowOpacity: 0.26 }),
      el('path', { d: 'M57 54V33Q57 21 82 21Q107 21 107 33V54Z', fill: '#FDECF5', stroke: 'none' }),
      el('polygon', { points: '61,24 73,21 63,54 57,54', fill: '#FFFFFF', opacity: 0.48, stroke: 'none' }),
      el('polygon', { points: '79,21 87,21 77,54 69,54', fill: '#FFFFFF', opacity: 0.32, stroke: 'none' }),
      [[61, 26], [71, 21.5], [82, 20], [93, 21.5], [103, 26]].map(([bx, by]) => [
        el('circle', { cx: bx, cy: by, r: 3.4, fill: PAL.goldBright, opacity: 0.34, stroke: 'none' }),
        el('circle', { cx: bx, cy: by, r: 1.9, fill: PAL.cream, stroke: 'none' }),
      ]),
      sparkleStar(52, 23, 2.8, PAL.goldBright),
      sparkleStar(112, 24, 2.6, PAL.cream),
    );
  }

  // Lip specialist behind the beauty couch
  const artistHead = paperHead(90, 46, 0.86, { bun: true, hair: '#3B2923', look: -1.4 });
  append(
    artistHead,
    el('path', { d: 'M-10.5 -5.5Q0 -10 10.5 -5.5V-3Q0 -7 -10.5 -3Z', fill: vip ? PAL.gold : '#E67AA6', stroke: 'none' }),
  );
  append(who(svg, 'staff'), paperTorso(90, 58, PAL.cream, '#B84A7E'), artistHead);

  // Beauty couch in rose-berry tint
  drawPaperCouch(svg, t, trim);

  // Client reclining peacefully with pastel berry blanket
  append(
    who(svg, 'patient'),
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#FFF8FC', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#DF7AA4', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#FAC4DC', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(44, 53, 0.96, { rot: -22, eyes: 'closed', style: 'long', hair: '#4A2E28' }),
  );

  // Working hand with blunt soft-tip lip gloss/plumper applicator wand (zero scary needles!) + sparkle
  append(
    who(svg, 'work'),
    paperLimb(81, 66, 67, 58, 4.8, '#F6EAF0'),
    el('circle', { cx: 66, cy: 57.6, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperLimb(67.2, 57.8, 56.5, 54.5, 2.8, vip ? PAL.gold : '#D65A8C'),
    el('circle', { cx: 54.8, cy: 54, r: 1.7, fill: '#FF70A4', stroke: 'none' }),
    sparkleStar(50, 56, 2.8, PAL.goldBright),
  );

  // Right side: Lv.1 wooden gloss table -> Lv.2 berry serum trolley + lip mirror -> Lv.3 luxury lip-serum showcase + golden lip sculpture
  if (lv === 1) {
    append(
      svg,
      el('ellipse', { cx: 144, cy: 96.5, rx: 20, ry: 2.5, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      paperLimb(130, 77, 128, 94, 2.8, PAL.woodDark),
      paperLimb(158, 77, 160, 94, 2.8, PAL.woodDark),
      el('rect', { x: 129, y: 86, width: 30, height: 2.2, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
      softRect(122, 74, 44, 4, PAL.woodLight, { rx: 1.5, shadowOpacity: 0.24 }),
      glossBottle(130, 74, '#E25484', PAL.cream, 9),
      glossBottle(137.5, 74, '#C24A7A', PAL.goldBright, 7.5),
      // Standing lip-shade palette card
      softRect(146, 63, 16, 11, PAL.cream, { rx: 1.4, shadowOpacity: 0.18 }),
      lipEmblem(154, 68.5, 0.48, '#E25484', '#FFF4F8'),
    );
    return;
  }

  if (lv === 2) {
    append(
      svg,
      el('ellipse', { cx: 145, cy: 97, rx: 23, ry: 2.6, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      [129, 161].map((x) => el('circle', { cx: x, cy: 94.6, r: 2.4, fill: t.deep, stroke: 'none' })),
      softRect(124, 73, 42, 19, PAL.steelLight, { rx: 2, shadowOpacity: 0.24 }),
      el('rect', { x: 127, y: 78, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 127, y: 84.8, width: 36, height: 5.2, rx: 1, fill: t.tint, stroke: 'none' }),
      el('rect', { x: 141, y: 79.8, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      el('rect', { x: 141, y: 86.6, width: 8, height: 1.5, rx: 0.7, fill: t.deep, stroke: 'none' }),
      softRect(122, 71.4, 46, 3.2, PAL.cream, { rx: 1.4, shadowOpacity: 0.2 }),
      glossBottle(129, 71.4, '#E25484', PAL.goldBright, 8.5),
      glossBottle(136.5, 71.4, '#BA468E', PAL.cream, 9.5),
      glossBottle(144, 71.4, '#F07AA4', PAL.cream, 7.5),
      // Tabletop pink-framed vanity mirror
      el('rect', { x: 155, y: 69.4, width: 9, height: 2, rx: 1, fill: PAL.steelDark, stroke: 'none' }),
      el('rect', { x: 158.7, y: 65, width: 1.6, height: 5, fill: PAL.steelDark, stroke: 'none' }),
      el('ellipse', { cx: 159.5, cy: 58.5, rx: 6.4, ry: 7.4, fill: '#F6A8CC', stroke: 'none' }),
      el('ellipse', { cx: 159.5, cy: 58.5, rx: 4.8, ry: 5.8, fill: '#FFF2F8', stroke: 'none' }),
      el('path', { d: 'M156.5 57L160.5 53.5L162 55L158 58.5Z', fill: '#FFFFFF', opacity: 0.7, stroke: 'none' }),
    );
    return;
  }

  // Lv.3 Gold-trimmed lip-elixir wall showcase + VIP cream-gold cabinet with showpiece lip sculpture
  append(
    svg,
    softRect(121, 31, 49, 26, PAL.gold, { rx: 2.2, shadowOpacity: 0.24 }),
    el('rect', { x: 123, y: 33, width: 45, height: 22, rx: 1.4, fill: t.deep, stroke: 'none' }),
    el('rect', { x: 124, y: 43, width: 43, height: 1.8, fill: PAL.gold, stroke: 'none' }),
    glossBottle(131, 43, '#FF689B', PAL.goldBright, 7),
    glossBottle(139, 43, '#D63E66', PAL.goldBright, 7.5),
    glossBottle(147, 43, '#BA468E', PAL.goldBright, 7),
    glossBottle(155, 43, '#F088B8', PAL.goldBright, 7.5),
    glossBottle(133, 54, '#E85A82', PAL.goldBright, 7),
    glossBottle(143, 54, '#A83268', PAL.goldBright, 7.5),
    glossBottle(153, 54, '#F59CC2', PAL.goldBright, 7),
    // Lower VIP cream & gold cabinet
    el('ellipse', { cx: 145, cy: 96.5, rx: 24, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(122, 73, 46, 22, PAL.cream, { rx: 2.4, shadowOpacity: 0.26 }),
    [125, 146].map((x) => [
      el('rect', { x, y: 77, width: 19, height: 14, rx: 1.4, fill: t.tint, stroke: 'none' }),
      el('rect', { x: x + 7, y: 82.5, width: 5, height: 1.8, rx: 0.9, fill: PAL.goldDark, stroke: 'none' }),
    ]),
    softRect(119.5, 70.6, 51, 3.6, PAL.gold, { rx: 1.4, shadowOpacity: 0.22 }),
    glossBottle(130, 70.6, '#D63E66', PAL.goldBright, 9),
    glossBottle(138, 70.6, '#BA468E', PAL.goldBright, 8),
    // Golden showpiece cupid-lips trophy on stand
    softRect(148, 67.4, 16, 3.2, t.deep, { rx: 1, shadowOpacity: 0.16 }),
    lipEmblem(156, 62.5, 0.72, '#FF689B', '#FFE8F4'),
    sparkleStar(164, 57, 2.8, PAL.goldBright),
  );
}

function drawWhitenRoomInterior(svg, lv) {
  const t = ROOM_THEMES.whiten_room;
  const vip = lv >= 3;
  const trim = vip ? PAL.gold : t.trim;
  const metal = vip ? PAL.gold : lv === 2 ? '#DDEBEF' : PAL.steel;
  const joint = vip ? PAL.goldDark : lv === 2 ? '#8FC6D4' : PAL.steelDark;

  // Lv.3 round light wall behind the dentist, so the dark coffee wall never swallows the hair
  if (vip) {
    append(
      svg,
      el('circle', { cx: 89.4, cy: 51.8, r: 27, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      el('circle', { cx: 88, cy: 50, r: 27, fill: PAL.gold, stroke: 'none' }),
      el('circle', { cx: 88, cy: 50, r: 24.6, fill: t.mid, stroke: 'none' }),
      el('path', { d: 'M88 25.4A24.6 24.6 0 0 1 88 74.6A31 31 0 0 0 88 25.4Z', fill: '#6FAEBF', opacity: 0.6, stroke: 'none' }),
    );
  }

  // Shade guide: from coffee to white. The last tooth is always the clean one.
  const shades = [
    ['#C98F45', '#FFFFFF'],
    ['#C98F45', '#F0CF8C', '#FFFFFF'],
    ['#B87A34', '#DDAA55', '#F4DDA6', '#FFFFFF'],
  ][Math.min(3, Math.max(1, lv)) - 1];
  const gx = vip ? 109.5 : lv === 2 ? 106 : 111;
  const step = vip ? 7.2 : 11;
  const chartW = shades.length * step + 5;
  const guide = lv === 1 ? [
    // A sheet of paper taped to the wall
    softRect(gx, 28, chartW, 21, PAL.creamWarm, { rx: 0.8, shadowOpacity: 0.26 }),
    el('rect', { x: gx + chartW / 2 - 5, y: 26.4, width: 10, height: 3.6, rx: 0.6, fill: PAL.gold, opacity: 0.9, stroke: 'none' }),
    el('rect', { x: gx + 2.5, y: 32, width: chartW - 5, height: 14, rx: 1, fill: '#8C6A57', stroke: 'none' }),
  ] : [
    softRect(gx, 26, chartW, 20, vip ? PAL.gold : t.tint, { rx: 2.4, shadowOpacity: 0.26 }),
    el('rect', { x: gx + 1.8, y: 27.8, width: chartW - 3.6, height: 16.4, rx: 1.6, fill: t.deep, stroke: 'none' }),
  ];
  const gy = lv === 1 ? 34 : 31;
  append(
    svg,
    guide,
    shades.map((c, i) => {
      const last = i === shades.length - 1;
      return paperMolar(gx + 2.5 + step * (i + 0.5), gy + (vip ? 1 : 0), vip ? 5.6 : 7.6, c, last ? '#E3F4FA' : '#A8743A');
    }),
  );

  if (lv === 1) {
    // Rule number one of this room: no coffee
    append(
      svg,
      el('circle', { cx: 13, cy: 52.2, r: 8, fill: PAL.shadow, opacity: 0.22, stroke: 'none' }),
      el('circle', { cx: 12, cy: 51, r: 8, fill: PAL.coral, stroke: 'none' }),
      el('circle', { cx: 12, cy: 51, r: 6.2, fill: PAL.cream, stroke: 'none' }),
      el('path', { d: 'M8 48.5H14.5V52.5Q14.5 54.8 12.2 54.8H10.3Q8 54.8 8 52.5ZM14.5 49.5Q17.2 49.3 16.8 51.3T14.5 53V51.9Q15.7 51.8 15.7 51.1T14.5 50.5Z', fill: PAL.woodDark, stroke: 'none' }),
      paperLimb(8, 46.8, 16, 55.2, 1.5, PAL.coral),
      // Paper bin
      el('ellipse', { cx: 13, cy: 96.5, rx: 8.5, ry: 2, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      el('path', { d: 'M6 82H20L18.5 96.5H7.5Z', fill: t.mid, stroke: 'none' }),
      el('path', { d: 'M15.5 82H20L18.5 96.5H14.5Z', fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
      el('rect', { x: 5, y: 80, width: 16, height: 3, rx: 1.4, fill: t.tint, stroke: 'none' }),
    );
  } else {
    // Rinse basin on a column
    const bowl = vip ? PAL.gold : t.tint;
    append(
      svg,
      el('ellipse', { cx: 12, cy: 96.5, rx: 10, ry: 2.4, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
      el('path', { d: 'M8.5 78H15.5L17.5 96.5H6.5Z', fill: vip ? PAL.cream : t.mid, stroke: 'none' }),
      el('path', { d: 'M13 78H15.5L17.5 96.5H13.5Z', fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
      paperLimb(5.5, 73, 5.5, 62, 1.7, metal),
      paperLimb(5.5, 62, 11, 62, 1.7, metal),
      el('path', { d: 'M10 63.5H12V72H10Z', fill: '#7CCBE6', stroke: 'none' }),
      softPath('M2.5 72H21.5Q20.5 80 14.5 80H9.5Q3.5 80 2.5 72Z', bowl, { shadowOpacity: 0.2 }),
      el('ellipse', { cx: 12, cy: 72, rx: 9.5, ry: 2, fill: vip ? '#FFE7A3' : PAL.cream, stroke: 'none' }),
      el('ellipse', { cx: 12, cy: 72.3, rx: 7.2, ry: 1.2, fill: '#7CCBE6', stroke: 'none' }),
    );
  }

  // Whitening light: floor pole at Lv.1, ceiling arm from Lv.2. The head always aims at the smile.
  if (lv === 1) append(svg, paperLimb(72.5, 41, 72.5, 92, 2.2, metal));
  else append(svg, paperLimb(75, 0, 75, 34, 2.8, metal));

  // Dentist behind the chair
  append(
    who(svg, 'staff'),
    paperTorso(90, 58, PAL.cream, '#3E9DB8'),
    paperHead(90, 46, 0.86, { mask: '#CDEAF2', look: -1.4, style: 'short', hair: '#2F2A35' }),
  );
  drawPaperCouch(svg, t, trim);

  // Client leaning back, bib on
  const client = who(svg, 'patient');
  append(
    client,
    softPath('M48 63Q55 57 63 63L68 74H50Q43 70 48 63Z', '#EAF7FB', { shadowOpacity: 0.12 }),
    softPath('M59 66Q74 58 88 65Q99 63 107 66Q111 69 110 76H60Q56 71 59 66Z', '#E58A6C', { shadowOpacity: 0.14 }),
    el('path', { d: 'M59 66Q74 58 88 65Q99 63 107 66L108 68Q98 66 88 69Q74 62 60 70Z', fill: '#F6B79F', stroke: 'none' }),
    el('ellipse', { cx: 69, cy: 66, rx: 4.4, ry: 2.6, fill: '#F1C9A8', stroke: 'none' }),
    paperHead(44, 53, 0.96, { rot: -22, hair: '#5B3A2C', style: 'bob', look: 1.2 }),
  );

  // Light, open smile and working hand: only while someone is being treated.
  // The beam is pale opaque paper, so it stays bright over any hair colour.
  append(
    who(svg, 'work'),
    el('path', { d: 'M62 45L69 51L52 65.5L47.5 60Z', fill: '#C9F1FF', stroke: 'none' }),
    el('path', { d: 'M64 46.8L67.2 49.6L51.3 63.3L49 60.3Z', fill: '#F2FCFF', stroke: 'none' }),
    append(
      el('g', { transform: 'translate(44 53) rotate(-22) scale(0.96)' }),
      el('path', { d: 'M-6.6 4.6Q0 6.4 6.6 4.6Q6.6 12.8 0 12.8T-6.6 4.6Z', fill: '#C94F5A', stroke: 'none' }),
      el('path', { d: 'M-5.4 5.9Q0 7.3 5.4 5.9Q5.4 10.4 0 10.4T-5.4 5.9Z', fill: '#FFFFFF', stroke: 'none' }),
    ),
    sparkleStar(50, 61, 3.2, '#FFFFFF'),
    paperLimb(80, 67, 67, 63.5, 4.8, '#F4F1E6'),
    paperLimb(65, 63.2, 56, 63.5, 1.7, '#5FA9BE'),
    el('circle', { cx: 65.5, cy: 63.2, r: 2.6, fill: '#F1C9A8', stroke: 'none' }),
  );

  // Lamp head in front of everybody
  const lampHead = el('g', { transform: 'translate(67.5 43.5) rotate(45)' });
  if (lv === 1) {
    append(
      lampHead,
      softPath('M-2.5 -5H2.5L6.5 4H-6.5Z', PAL.coral, { shadowOpacity: 0.22 }),
      el('path', { d: 'M1 -5H2.5L6.5 4H3Z', fill: PAL.coralDark, stroke: 'none' }),
      el('rect', { x: -6.5, y: 3.2, width: 13, height: 2, rx: 1, fill: '#F2FCFF', stroke: 'none' }),
    );
  } else {
    const w = vip ? 9.5 : 8;
    append(
      lampHead,
      softRect(-w, -5, w * 2, 8.5, PAL.cream, { rx: 3, shadowOpacity: 0.24 }),
      el('rect', { x: -w, y: -5, width: w * 2, height: 2.6, rx: 1.3, fill: vip ? PAL.gold : t.mid, stroke: 'none' }),
      el('rect', { x: -w + 1.5, y: 2.2, width: w * 2 - 3, height: 3, rx: 1.5, fill: '#7FDCFA', stroke: 'none' }),
      (vip ? [-5, -1.7, 1.7, 5] : [-3, 0, 3]).map((x) => el('circle', { cx: x, cy: 3.7, r: 0.9, fill: '#FFFFFF', stroke: 'none' })),
    );
  }
  append(
    svg,
    lv === 1 ? null : paperLimb(75, 34, 70.5, 40.5, 2.8, metal),
    lampHead,
    el('circle', { cx: lv === 1 ? 72 : 75, cy: lv === 1 ? 40.5 : 34, r: lv === 1 ? 1.8 : 2.4, fill: joint, stroke: 'none' }),
  );

  if (lv === 2) {
    // Mouth scan screen on the right wall
    append(
      svg,
      softRect(149, 44, 26, 18, PAL.cream, { rx: 2.4, shadowOpacity: 0.26 }),
      el('rect', { x: 150.6, y: 45.6, width: 22.8, height: 14.8, rx: 1.4, fill: '#17303A', stroke: 'none' }),
      el('path', { d: 'M152.5 50Q162 46.5 171.5 50Q170 58 162 58T152.5 50Z', fill: '#E98085', stroke: 'none' }),
      el('path', { d: 'M154.5 51Q162 48.8 169.5 51V53Q162 55.5 154.5 53Z', fill: '#FFFFFF', stroke: 'none' }),
      el('path', { d: 'M157.9 50.3H158.5V54H157.9ZM161.7 50H162.3V54.5H161.7ZM165.5 50.3H166.1V54H165.5Z', fill: '#9CC7D2', stroke: 'none' }),
    );
  }

  // Furniture grows with the room: wooden stool, dark cabinet, cream and gold cabinet
  const cup = (x, y) => [
    paperLimb(x + 5.5, y + 1, x + 9, y - 6, 1.4, PAL.coral),
    el('path', { d: `M${x} ${y}H${x + 10}L${x + 8.5} ${y + 9.5}H${x + 1.5}Z`, fill: '#D5F0F7', stroke: 'none' }),
    el('path', { d: `M${x + 0.5} ${y + 3}H${x + 9.5}L${x + 8.5} ${y + 9.5}H${x + 1.5}Z`, fill: '#7CCBE6', stroke: 'none' }),
  ];
  const toothFace = (x, y, s) => el('path', {
    transform: `translate(${x} ${y}) scale(${s})`,
    d: 'M-4.2 -1.2A1.2 1.2 0 1 1 -1.8 -1.2A1.2 1.2 0 1 1 -4.2 -1.2ZM1.8 -1.2A1.2 1.2 0 1 1 4.2 -1.2A1.2 1.2 0 1 1 1.8 -1.2ZM-2.4 1.3Q0 2.3 2.4 1.3Q2.2 4.2 0 4.2T-2.4 1.3Z',
    fill: '#5A3A2B',
    stroke: 'none',
  });
  if (lv === 1) {
    append(
      svg,
      el('ellipse', { cx: 140, cy: 96.5, rx: 18, ry: 2.4, fill: PAL.shadow, opacity: 0.24, stroke: 'none' }),
      paperLimb(128, 77, 126, 94, 2.8, PAL.woodDark),
      paperLimb(152, 77, 154, 94, 2.8, PAL.woodDark),
      el('rect', { x: 127, y: 85.5, width: 26, height: 2, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
      softRect(122, 74, 36, 4, PAL.woodLight, { rx: 1.6, shadowOpacity: 0.24 }),
      paperMolar(132, 58, 13),
      toothFace(131.6, 63, 0.75),
      cup(143, 64.5),
    );
    return;
  }
  const body = vip ? PAL.cream : t.deep;
  append(
    svg,
    el('ellipse', { cx: 138, cy: 96.5, rx: 23, ry: 2.8, fill: PAL.shadow, opacity: 0.26, stroke: 'none' }),
    softRect(119, 75, 38, 20, body, { rx: 2.5, shadowOpacity: 0.24 }),
    [122, 139].map((x) => [
      el('rect', { x, y: 78, width: 15, height: 14, rx: 1.4, fill: vip ? '#EADFC0' : '#6B4636', stroke: 'none' }),
      el('rect', { x: x + 5, y: 80, width: 5, height: 1.6, rx: 0.8, fill: trim, stroke: 'none' }),
    ]),
    softRect(116.5, 73, 43, 3.2, vip ? PAL.gold : PAL.woodLight, { rx: 1.4, shadowOpacity: 0.2 }),
  );
  if (vip) {
    // Golden show tooth on its own stand
    append(
      svg,
      softRect(121, 70, 20, 3.5, t.deep, { rx: 1.2, shadowOpacity: 0.18 }),
      paperMolar(131, 48.5, 18, '#FFDC7A', PAL.goldDark),
      toothFace(130.4, 56, 1),
      cup(145, 63.5),
      sparkleStar(142.5, 51, 3, '#FFF3B8'),
    );
    drawTallLuxuryPlant(svg, 169, 96);
  } else {
    append(svg, paperMolar(129, 52, 16.5), toothFace(128.5, 58.5, 0.95), cup(142, 63.5));
  }
}

function drawStairsInterior(svg, roomType) {
  const t = ROOM_THEMES[roomType] || ROOM_THEMES.stairs_f2;
  for (let i = 0; i < 6; i += 1) {
    const sx = 24 + i * 22;
    const sy = 80 - i * 10;
    append(
      svg,
      el('rect', { x: sx, y: sy, width: i === 5 ? 46 : 24, height: 96 - sy, fill: i % 2 === 0 ? '#C77F55' : '#B56E46', stroke: 'none' }),
      el('rect', { x: sx, y: sy, width: i === 5 ? 46 : 22, height: 3, fill: '#F3C79A', stroke: 'none' }),
    );
  }
  append(
    who(svg, 'patient'),
    // Client on the way up, behind the handrail
    el('rect', { x: 73, y: 50, width: 5, height: 10.5, rx: 1.4, fill: '#3C2F57', stroke: 'none' }),
    el('rect', { x: 80, y: 50, width: 5, height: 10.5, rx: 1.4, fill: '#33284B', stroke: 'none' }),
    paperTorso(79, 36, '#E0607E', '#FFD3DC'),
    paperHead(79, 27, 0.68, { style: 'bob', hair: '#33253C', fringe: '#4B3856', look: 1.4 }),
  );
  append(
    svg,
    // Handrail: filled bars
    [0, 1, 2, 3, 4].map((i) => el('rect', { x: 34 + i * 22, y: 63 - i * 10, width: 2, height: 19, rx: 1, fill: t.trim, stroke: 'none' })),
    paperLimb(28, 66, 128, 20.5, 3.6, PAL.gold),
    softRect(8, 42, 28, 17, t.deep, { rx: 3, shadowOpacity: 0.24 }),
    el('rect', { x: 10, y: 44, width: 24, height: 13, rx: 2, fill: PAL.gold, stroke: 'none' }),
    el('text', { x: 22, y: 54.3, 'text-anchor': 'middle', fill: t.deep, 'font-size': 10.5, 'font-weight': 800 }, roomType === 'stairs_f3' ? 'F3' : 'F2'),
  );
}
