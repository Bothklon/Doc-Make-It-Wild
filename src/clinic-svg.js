/**
 * Static 2D Papercut Clinic Building & Room Interior SVGs (v0.1.3)
 * True architectural cross-section cutaway — flat cut-paper layers,
 * pure createElementNS + textContent (no SVG filters, no CSS blurs, no animation loops, no emojis).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const PAL = Object.freeze({
  ink: '#2A231E',
  inkSoft: '#5A4D43',
  wallFrame: '#2F403F',
  skyTop: '#C5E0E6',
  skyMid: '#DCECEF',
  skyBot: '#F5EDE0',
  farA: '#B2C8CE',
  farB: '#9FB8BF',
  farWin: '#EEF6F7',
  cloud: '#FFFDF8',
  shadow: '#382F28',
  sage: '#4A7C6F',
  sageDark: '#2C5047',
  sageSoft: '#D5E6DE',
  coral: '#E07A5F',
  coralBright: '#F25C43',
  coralDark: '#A94B34',
  coralSoft: '#FBE6DF',
  gold: '#F2C14E',
  goldBright: '#FFD45A',
  goldDark: '#B6841A',
  goldSoft: '#FDF3DA',
  mintBright: '#4AD69B',
  cream: '#FFFDF8',
  wallWarm: '#FFF6E8',
  wallWarmLv2: '#FDF0DB',
  wallWarmLv3: '#FBF0D9',
  wallMint: '#EBF5F0',
  wallMintLv2: '#DFEFE8',
  wallMintLv3: '#E4F0E9',
  wallBlue: '#EAF2F6',
  wallBlueLv2: '#DCEAF2',
  wallBlueLv3: '#E2ECF4',
  wallSurg: '#E5EFF2',
  wallSurgLv2: '#D8E8EE',
  wallSurgLv3: '#DDEAF0',
  wallLav: '#F3EDF6',
  wallLavLv2: '#EAE0F2',
  wallLavLv3: '#EDE2F4',
  wallStudio: '#F6F2EA',
  wallStudioLv2: '#EFE8DB',
  wallStudioLv3: '#F3EBDC',
  floorWood: '#DFC7A7',
  floorWoodDark: '#C8AB86',
  floorTile: '#D8DFDE',
  floorTileLine: '#B9C4C2',
  kraft: '#EDE1CA',
  kraftLine: '#D6C4A5',
  kraftDark: '#BFA988',
  wood: '#B86E4B',
  woodLight: '#D99B72',
  leafDark: '#3E8E7E',
  leafLight: '#72B59A',
  sidewalk: '#DDD3BE',
  sidewalkLine: '#C1B59E',
  curb: '#B5A68E',
  asphalt: '#2E3C4F',
  verge: '#1E2B3D',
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

function paperRect(x, y, w, h, fill, opts = {}) {
  const g = el('g');
  const rx = opts.rx || 0;
  if (opts.shadow !== false) {
    g.appendChild(el('rect', {
      x: x + (opts.dx ?? 1.5),
      y: y + (opts.dy ?? 1.8),
      width: w,
      height: h,
      rx,
      fill: PAL.shadow,
      opacity: opts.shadowOpacity ?? 0.16,
    }));
  }
  g.appendChild(el('rect', {
    x,
    y,
    width: w,
    height: h,
    rx,
    fill,
    stroke: opts.stroke ?? PAL.ink,
    'stroke-width': opts.strokeWidth ?? 1.2,
  }));
  return g;
}

function sparkleStar(cx, cy, r, fill = PAL.goldBright) {
  const inner = r * 0.34;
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
  return el('path', { d, fill, stroke: PAL.ink, 'stroke-width': 0.65, 'stroke-linejoin': 'round' });
}

/**
 * Clinic Roof + Apgujeong Pastel Sky + Rival Skyline + Mounted Signboard + Awning + Vivid Fairy Lights
 * viewBox="0 0 360 112"
 */
export function createClinicRoofSvg({ floorNum = 1, lightsUnlocked = false, xmasCount = 0 } = {}) {
  const isFullLit = Boolean(lightsUnlocked) || xmasCount >= 3;
  const svg = el('svg', {
    class: 'clinic-roof-svg',
    viewBox: '0 0 360 112',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': `หลังคาคลินิกอัพกูจอง ชั้น ${floorNum}`,
  });

  // 1. Pastel sky bands (flat papercut horizon)
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 360, height: 112, fill: isFullLit ? '#B8D4DF' : PAL.skyTop }),
    el('rect', { x: 0, y: 34, width: 360, height: 32, fill: isFullLit ? '#D2E4EA' : PAL.skyMid }),
    el('rect', { x: 0, y: 64, width: 360, height: 48, fill: PAL.skyBot }),
  );

  // 2. Distant Apgujeong rival clinic silhouettes (two-tone .far style)
  const skyline = el('g', { class: 'clinic-far-skyline' });
  const towers = [
    { x: 2, w: 36, h: 52, c: PAL.farA },
    { x: 34, w: 34, h: 66, c: PAL.farB },
    { x: 68, w: 26, h: 44, c: PAL.farA },
    { x: 266, w: 26, h: 46, c: PAL.farA },
    { x: 290, w: 36, h: 68, c: PAL.farB },
    { x: 324, w: 36, h: 54, c: PAL.farA },
  ];
  let winPath = '';
  for (const t of towers) {
    const ty = 78 - t.h;
    skyline.appendChild(el('rect', { x: t.x, y: ty, width: t.w, height: t.h + 24, fill: t.c }));
    for (let ry = ty + 7; ry < 64; ry += 10) {
      for (let rx = t.x + 6; rx < t.x + t.w - 7; rx += 9) {
        winPath += `M${rx} ${ry}h4.5v5.5h-4.5z`;
      }
    }
  }
  skyline.appendChild(el('path', { d: winPath, fill: PAL.farWin, opacity: 0.72 }));
  svg.appendChild(skyline);

  // 3. Flat cut-paper clouds
  const clouds = [
    { x: 14, y: 20, s: 0.52 },
    { x: 294, y: 19, s: 0.56 },
  ];
  for (const c of clouds) {
    const cg = el('g', { transform: `translate(${c.x} ${c.y}) scale(${c.s})` });
    cg.appendChild(el('path', {
      d: 'M2.5 3.5q5-18 24-14 11-20 32-7 20-2 18 21z',
      fill: PAL.shadow,
      opacity: 0.1,
    }));
    cg.appendChild(el('path', {
      d: 'M0 0q5-18 24-14 11-20 32-7 20-2 18 21z',
      fill: PAL.cloud,
    }));
    svg.appendChild(cg);
  }

  // Festive twinkling stars in sky when 3/3 unlocked
  if (isFullLit) {
    append(
      svg,
      sparkleStar(54, 15, 5.2, PAL.goldBright),
      sparkleStar(308, 13, 5.4, PAL.goldBright),
      sparkleStar(78, 30, 3.6, PAL.cream),
      sparkleStar(282, 28, 3.8, PAL.cream),
    );
  }

  // 4. Rooftop parapet slab (flush edge-to-edge on building walls)
  append(
    svg,
    el('rect', { x: 0, y: 63, width: 360, height: 11, fill: PAL.wallFrame, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('rect', { x: 2, y: 64.5, width: 356, height: 2.5, fill: PAL.sageSoft, opacity: 0.35 }),
  );

  // 5. Potted plants resting FLUSH on top of the parapet (y = 63)
  for (const px of [28, 332]) {
    const pg = el('g');
    pg.appendChild(el('ellipse', { cx: px, cy: 63, rx: 9, ry: 1.8, fill: PAL.shadow, opacity: 0.25 }));
    pg.appendChild(el('path', { d: `M${px - 7} 54h14l-2 9h-10z`, fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1 }));
    pg.appendChild(el('rect', { x: px - 8, y: 52.5, width: 16, height: 2.5, rx: 0.8, fill: PAL.coralDark, stroke: PAL.ink, 'stroke-width': 0.8 }));
    pg.appendChild(el('circle', { cx: px - 5, cy: 48, r: 5.5, fill: PAL.leafDark, stroke: PAL.ink, 'stroke-width': 0.8 }));
    pg.appendChild(el('circle', { cx: px + 5, cy: 48.5, r: 5, fill: PAL.leafDark, stroke: PAL.ink, 'stroke-width': 0.8 }));
    pg.appendChild(el('circle', { cx: px, cy: 44, r: 6.2, fill: PAL.leafLight, stroke: PAL.ink, 'stroke-width': 0.8 }));
    if (isFullLit) {
      pg.appendChild(el('circle', { cx: px - 3, cy: 46, r: 1.6, fill: PAL.goldBright }));
      pg.appendChild(el('circle', { cx: px + 3, cy: 45, r: 1.6, fill: PAL.coralBright }));
    }
    svg.appendChild(pg);
  }

  // 6. Architectural Rooftop Signboard mounted solidly on steel truss legs bolted to parapet
  const signG = el('g', { class: 'clinic-signboard' });
  // Steel legs + cross struts + parapet base plates
  append(
    signG,
    // Left & right main vertical steel posts (y=46..63)
    el('rect', { x: 96, y: 45, width: 5, height: 18, fill: PAL.wallFrame, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('rect', { x: 259, y: 45, width: 5, height: 18, fill: PAL.wallFrame, stroke: PAL.ink, 'stroke-width': 0.9 }),
    // Diagonal brace struts anchoring to parapet
    el('line', { x1: 101, y1: 52, x2: 118, y2: 63, stroke: PAL.wallFrame, 'stroke-width': 2.4 }),
    el('line', { x1: 259, y1: 52, x2: 242, y2: 63, stroke: PAL.wallFrame, 'stroke-width': 2.4 }),
    // Base plates on parapet
    el('rect', { x: 91, y: 60.5, width: 15, height: 3, fill: PAL.ink }),
    el('rect', { x: 254, y: 60.5, width: 15, height: 3, fill: PAL.ink }),
    // Rectangular architectural signboard frame (not a floating capsule!)
    paperRect(70, 14, 220, 34, PAL.sageDark, { rx: 3, strokeWidth: 1.6 }),
    el('rect', { x: 75, y: 18, width: 210, height: 26, rx: 1.5, fill: PAL.cream, stroke: isFullLit ? PAL.goldBright : PAL.gold, 'stroke-width': isFullLit ? 2 : 1.5 }),
    // Medical beauty cross mark on left of sign
    el('circle', { cx: 92, cy: 31, r: 8, fill: PAL.coralSoft, stroke: PAL.coralDark, 'stroke-width': 1 }),
    el('path', { d: 'M92 26.5v9M87.5 31h9', stroke: PAL.coralDark, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    el('text', {
      x: 190,
      y: 35.5,
      'text-anchor': 'middle',
      fill: PAL.sageDark,
      'font-size': 13.5,
      'font-weight': 800,
    }, `คลินิกอัพกูจอง · ชั้น ${floorNum}`),
  );

  // Festive Christmas wreath & red ribbon bow mounted on top of signboard when 3/3
  if (isFullLit) {
    const wx = 180;
    const wy = 13;
    append(
      signG,
      // Pine wreath ring
      el('circle', { cx: wx, cy: wy, r: 7.5, fill: PAL.leafDark, stroke: PAL.ink, 'stroke-width': 1 }),
      el('circle', { cx: wx, cy: wy, r: 3.4, fill: PAL.skyTop }),
      el('circle', { cx: wx - 5, cy: wy - 1, r: 1.4, fill: PAL.goldBright }),
      el('circle', { cx: wx + 5, cy: wy - 1, r: 1.4, fill: PAL.goldBright }),
      // Red festive bow on bottom of wreath
      el('path', { d: `M${wx} ${wy + 4}l-6 -3l1 6z M${wx} ${wy + 4}l6 -3l-1 6z`, fill: PAL.coralBright, stroke: PAL.ink, 'stroke-width': 0.8 }),
      el('circle', { cx: wx, cy: wy + 4, r: 2, fill: PAL.coralDark, stroke: PAL.ink, 'stroke-width': 0.7 }),
    );
  }
  svg.appendChild(signG);

  // 7. Clinic Striped Awning (กันสาดคลินิกติดขอบคานหลังคา)
  const awning = el('g', { class: 'clinic-awning' });
  const stripeW = 22.5;
  for (let i = 0; i < 16; i += 1) {
    const sx = i * stripeW;
    const isCoral = i % 2 === 0;
    awning.appendChild(el('path', {
      d: `M${sx} 74h${stripeW}v15a11.25 6.5 0 0 1-${stripeW} 0z`,
      fill: isCoral ? PAL.coral : PAL.cream,
      stroke: PAL.ink,
      'stroke-width': 1.1,
    }));
  }
  // Upper awning beam
  awning.appendChild(el('rect', { x: 0, y: 72, width: 360, height: 4, fill: PAL.wallFrame }));
  // Pine garland along top of awning when 3/3 lit
  if (isFullLit) {
    for (let gx = 10; gx <= 350; gx += 18) {
      awning.appendChild(el('ellipse', {
        cx: gx,
        cy: 75.5,
        rx: 10,
        ry: 3.5,
        fill: gx % 36 === 10 ? PAL.leafDark : PAL.leafLight,
        stroke: PAL.ink,
        'stroke-width': 0.7,
      }));
    }
  }
  svg.appendChild(awning);

  // 8. Vivid Christmas Fairy Lights draped boldly across the front of the awning
  const lightsG = el('g', {
    class: `clinic-eaves-lights ${isFullLit ? 'full-lit' : 'dim-lit'}`,
    'data-lights-lit': isFullLit ? 'true' : 'false',
  });

  // Main festoon wire across awning front (clearly visible, dips down into bright strip)
  lightsG.appendChild(el('path', {
    d: 'M4 86 Q62 103 120 86 Q180 104 240 86 Q298 103 356 86',
    fill: 'none',
    stroke: isFullLit ? PAL.ink : '#6A655D',
    'stroke-width': 1.8,
  }));

  const bulbColors = [PAL.goldBright, PAL.coralBright, PAL.mintBright];
  const bulbPts = [
    [22, 91], [48, 95], [76, 95], [102, 91],
    [136, 91], [164, 96], [196, 96], [224, 91],
    [258, 91], [284, 95], [312, 95], [338, 91],
  ];

  bulbPts.forEach(([bx, by], idx) => {
    const col = bulbColors[idx % bulbColors.length];
    const cy = by + 3.2;
    if (isFullLit) {
      // Layered opaque/translucent papercut halo rings (flat vectors only)
      lightsG.appendChild(el('circle', { cx: bx, cy, r: 9.8, fill: col, opacity: 0.28 }));
      lightsG.appendChild(el('circle', { cx: bx, cy, r: 6.8, fill: PAL.goldSoft, opacity: 0.65 }));
    }
    // Socket cap
    lightsG.appendChild(el('rect', { x: bx - 1.8, y: by - 2, width: 3.6, height: 3, fill: PAL.wallFrame }));
    // Bulb body (r >= 4.4 when lit, r = 3.5 muted when off)
    lightsG.appendChild(el('circle', {
      cx: bx,
      cy,
      r: isFullLit ? 4.6 : 3.5,
      fill: isFullLit ? col : '#C2B9AA',
      stroke: isFullLit ? PAL.ink : '#7A7268',
      'stroke-width': 1.1,
      opacity: isFullLit ? 1 : 0.72,
    }));
    if (isFullLit) {
      lightsG.appendChild(el('circle', { cx: bx - 1.3, cy: cy - 1.3, r: 1.3, fill: PAL.cream }));
    }
  });

  // Secondary festive lights along signboard top when 3/3 lit
  if (isFullLit) {
    const signBulbs = [82, 106, 130, 154, 206, 230, 254, 278];
    signBulbs.forEach((sx, idx) => {
      const col = bulbColors[(idx + 1) % bulbColors.length];
      lightsG.appendChild(el('circle', { cx: sx, cy: 14, r: 5.5, fill: col, opacity: 0.3 }));
      lightsG.appendChild(el('circle', { cx: sx, cy: 14, r: 2.8, fill: col, stroke: PAL.ink, 'stroke-width': 0.8 }));
    });
  }

  svg.appendChild(lightsG);
  return svg;
}

/**
 * Full Unclipped Sidewalk + Potted Christmas Trees + Dashed Yellow Asphalt Street
 * viewBox="0 0 360 54" — all trees strictly inside y=3..28 so ZERO clipping occurs!
 */
export function createClinicStreetSvg({ lightsUnlocked = false } = {}) {
  const svg = el('svg', {
    class: 'clinic-street-svg',
    viewBox: '0 0 360 54',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': 'ฟุตบาทและถนนหน้าคลินิก',
  });

  // Building plinth + Sidewalk + Curb (y=0..32)
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 360, height: 6, fill: '#4A5A58' }),
    el('rect', { x: 0, y: 6, width: 360, height: 22, fill: PAL.sidewalk }),
    el('rect', { x: 0, y: 6, width: 360, height: 2.5, fill: PAL.shadow, opacity: 0.16 }),
    el('path', { d: 'M48 6v22M108 6v22M168 6v22M228 6v22M288 6v22M336 6v22', stroke: PAL.sidewalkLine, 'stroke-width': 1.1 }),
    el('rect', { x: 0, y: 28, width: 360, height: 4, fill: PAL.curb, stroke: PAL.ink, 'stroke-width': 0.6 }),
  );

  // Asphalt road + yellow dashed centerline (y=32..54)
  append(
    svg,
    el('rect', { x: 0, y: 32, width: 360, height: 18, fill: PAL.asphalt }),
    el('path', {
      d: 'M10 41h340',
      fill: 'none',
      stroke: PAL.gold,
      'stroke-width': 2.6,
      'stroke-dasharray': '22 14',
      opacity: 0.9,
    }),
    el('rect', { x: 0, y: 50, width: 360, height: 4, fill: PAL.verge }),
  );

  // Two FULL unclipped potted Christmas trees sitting cleanly on the sidewalk (y=2..27)
  for (const tx of [24, 336]) {
    const tg = el('g', { class: 'street-xmas-tree' });
    // Shadow on sidewalk
    tg.appendChild(el('ellipse', { cx: tx + 1, cy: 26.5, rx: 10, ry: 2.2, fill: PAL.shadow, opacity: 0.22 }));
    // Terracotta pot (y=19.5..26.5)
    tg.appendChild(el('path', {
      d: `M${tx - 6} 19.5h12l-1.8 7h-8.4z`,
      fill: PAL.coral,
      stroke: PAL.ink,
      'stroke-width': 0.95,
    }));
    tg.appendChild(el('rect', {
      x: tx - 7,
      y: 18.5,
      width: 14,
      height: 2,
      rx: 0.6,
      fill: PAL.coralDark,
      stroke: PAL.ink,
      'stroke-width': 0.7,
    }));
    // Lower pine tier (y=11..19.5)
    tg.appendChild(el('path', {
      d: `M${tx} 10.5l9.5 9h-19z`,
      fill: PAL.leafDark,
      stroke: PAL.ink,
      'stroke-width': 0.9,
      'stroke-linejoin': 'round',
    }));
    // Upper pine tier (y=5..13.5)
    tg.appendChild(el('path', {
      d: `M${tx} 5l6.8 8.5h-13.6z`,
      fill: PAL.leafLight,
      stroke: PAL.ink,
      'stroke-width': 0.85,
      'stroke-linejoin': 'round',
    }));
    // Star topper (y=4.5 — well inside y=0..54!)
    if (lightsUnlocked) {
      tg.appendChild(el('circle', { cx: tx, cy: 4.5, r: 4.2, fill: PAL.goldBright, opacity: 0.4 }));
      tg.appendChild(sparkleStar(tx, 4.5, 3.2, PAL.goldBright));
      tg.appendChild(el('circle', { cx: tx - 3.5, cy: 16, r: 1.5, fill: PAL.coralBright }));
      tg.appendChild(el('circle', { cx: tx + 3.5, cy: 16.5, r: 1.5, fill: PAL.goldBright }));
      tg.appendChild(el('circle', { cx: tx, cy: 12.5, r: 1.4, fill: PAL.goldSoft }));
    } else {
      tg.appendChild(el('circle', { cx: tx, cy: 4.8, r: 1.8, fill: PAL.gold, stroke: PAL.ink, 'stroke-width': 0.6 }));
    }
    svg.appendChild(tg);
  }

  return svg;
}

/**
 * Full-Bleed Construction Room Slot SVG (viewBox="0 0 180 104")
 * Renders an unfinished room flush inside the architectural cutaway grid.
 */
export function createConstructionSlotSvg() {
  const svg = el('svg', {
    class: 'room-construction-svg',
    viewBox: '0 0 180 104',
    preserveAspectRatio: 'xMidYMax slice',
    'aria-hidden': 'true',
  });

  // Kraft blueprint wall
  svg.appendChild(el('rect', { x: 0, y: 0, width: 180, height: 104, fill: PAL.kraft }));

  // Subtle architectural blueprint grid lines
  let gridD = '';
  for (let gx = 18; gx < 180; gx += 18) gridD += `M${gx} 0v88`;
  for (let gy = 18; gy < 88; gy += 18) gridD += `M0 ${gy}h180`;
  svg.appendChild(el('path', { d: gridD, stroke: PAL.kraftLine, 'stroke-width': 0.9 }));

  // Recessed cavity top & side shadows
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 180, height: 7, fill: PAL.shadow, opacity: 0.1 }),
    el('rect', { x: 0, y: 0, width: 4, height: 88, fill: PAL.shadow, opacity: 0.08 }),
    el('rect', { x: 176, y: 0, width: 4, height: 88, fill: PAL.shadow, opacity: 0.08 }),
  );

  // Raw concrete subfloor strip (y=88..104)
  append(
    svg,
    el('rect', { x: 0, y: 88, width: 180, height: 16, fill: '#D5C7B0' }),
    el('line', { x1: 0, y1: 88, x2: 180, y2: 88, stroke: '#AE9D82', 'stroke-width': 1.4 }),
  );

  // Dashed architectural inset guide + corner masking tape tabs
  append(
    svg,
    el('rect', {
      x: 10,
      y: 10,
      width: 160,
      height: 70,
      fill: 'none',
      stroke: PAL.sage,
      'stroke-width': 1.5,
      'stroke-dasharray': '6 4',
      opacity: 0.72,
    }),
    // Corner timber/scaffold prop lines
    el('rect', { x: 14, y: 66, width: 6, height: 22, fill: PAL.woodLight, stroke: PAL.ink, 'stroke-width': 0.8 }),
    el('rect', { x: 160, y: 66, width: 6, height: 22, fill: PAL.woodLight, stroke: PAL.ink, 'stroke-width': 0.8 }),
    // Striped caution tape bar near floor
    el('rect', { x: 14, y: 74, width: 152, height: 5, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.7 }),
    el('path', {
      d: 'M22 74l5 5M36 74l5 5M50 74l5 5M64 74l5 5M78 74l5 5M92 74l5 5M106 74l5 5M120 74l5 5M134 74l5 5M148 74l5 5',
      stroke: PAL.coral,
      'stroke-width': 2.2,
    }),
  );

  return svg;
}

/**
 * Full-Bleed Architectural Room Interior SVG (viewBox="0 0 180 104")
 * Fills 100% of room cell with zero rounded card borders.
 * Distinct visual upgrades:
 * - Lv.1: Clean pastel wall + essential equipment
 * - Lv.2: Richer tone + wainscoting + window/monitor/shelf + thin gold picture rail
 * - Lv.3: VIP vertical wallpaper stripes + ornate gold cornice + chandelier/pro rig + plush rug & luxury plant
 */
export function createRoomInteriorSvg(roomType, level = 1, opts = {}) {
  const lv = Math.max(1, Math.min(3, Number(level) || 1));
  const svg = el('svg', {
    class: 'room-interior-svg',
    viewBox: '0 0 180 104',
    preserveAspectRatio: 'xMidYMax slice',
    'aria-hidden': 'true',
  });

  const wallTable = {
    counter: [PAL.wallWarm, PAL.wallWarmLv2, PAL.wallWarmLv3],
    inject_room: [PAL.wallMint, PAL.wallMintLv2, PAL.wallMintLv3],
    incision_room: [PAL.wallBlue, PAL.wallBlueLv2, PAL.wallBlueLv3],
    surgery_room: [PAL.wallSurg, PAL.wallSurgLv2, PAL.wallSurgLv3],
    pr_office: [PAL.wallLav, PAL.wallLavLv2, PAL.wallLavLv3],
    photo_studio: [PAL.wallStudio, PAL.wallStudioLv2, PAL.wallStudioLv3],
    stairs_f2: ['#F2E8D6', '#EADCC4', '#EADCC4'],
  };
  const walls = wallTable[roomType] || wallTable.counter;
  const wallColor = walls[lv - 1] || walls[0];
  const isClinicalFloor = roomType === 'incision_room' || roomType === 'surgery_room';

  // 1. Full-bleed back wall (0,0 -> 180,104, NO border-radius!)
  svg.appendChild(el('rect', { x: 0, y: 0, width: 180, height: 104, fill: wallColor }));

  // Lv.3 VIP vertical striped wallpaper
  if (lv >= 3 && roomType !== 'stairs_f2') {
    for (let sx = 0; sx < 180; sx += 16) {
      svg.appendChild(el('rect', { x: sx, y: 0, width: 8, height: 86, fill: PAL.goldSoft, opacity: 0.42 }));
    }
  }

  // Lv.2+ Lower wall wainscoting paneling & gold picture rail
  if (lv >= 2 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 0, y: 58, width: 180, height: 28, fill: PAL.cream, opacity: 0.42 }),
      el('line', { x1: 0, y1: 58, x2: 180, y2: 58, stroke: lv >= 3 ? PAL.goldDark : '#C9B596', 'stroke-width': lv >= 3 ? 1.8 : 1.2 }),
    );
  }

  // Lv.3 Ornate gold crown cornice along ceiling
  if (lv >= 3 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 0, y: 0, width: 180, height: 5, fill: PAL.gold }),
      el('line', { x1: 0, y1: 5.5, x2: 180, y2: 5.5, stroke: PAL.goldDark, 'stroke-width': 1.2 }),
    );
  }

  // 2. Floorboard / clinical tile floor strip (y=86..104, 18px thick)
  append(
    svg,
    el('rect', { x: 0, y: 86, width: 180, height: 18, fill: isClinicalFloor ? PAL.floorTile : PAL.floorWood }),
    el('rect', { x: 0, y: 84, width: 180, height: 3, fill: isClinicalFloor ? '#BAC6C4' : PAL.floorWoodDark }),
    el('line', { x1: 0, y1: 86, x2: 180, y2: 86, stroke: PAL.inkSoft, 'stroke-width': 0.9, opacity: 0.5 }),
  );
  // Subtle floor plank / tile joints
  let floorD = '';
  for (let fx = 30; fx < 180; fx += 30) floorD += `M${fx} 87v17`;
  svg.appendChild(el('path', { d: floorD, stroke: isClinicalFloor ? PAL.floorTileLine : PAL.floorWoodDark, 'stroke-width': 0.9 }));

  // Lv.3 Plush VIP accent rug on the floor
  if (lv >= 3 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 26, y: 92, width: 128, height: 8, rx: 3, fill: PAL.coralSoft, stroke: PAL.goldDark, 'stroke-width': 1.1 }),
      el('line', { x1: 34, y1: 96, x2: 146, y2: 96, stroke: PAL.gold, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }),
    );
  }

  // 3. Room-specific furniture & props (sitting flush on floor y=88..94)
  if (roomType === 'counter') {
    drawCounterInterior(svg, lv, opts);
  } else if (roomType === 'inject_room') {
    drawInjectRoomInterior(svg, lv);
  } else if (roomType === 'incision_room') {
    drawIncisionRoomInterior(svg, lv);
  } else if (roomType === 'surgery_room') {
    drawSurgeryRoomInterior(svg, lv);
  } else if (roomType === 'pr_office') {
    drawPrOfficeInterior(svg, lv);
  } else if (roomType === 'photo_studio') {
    drawPhotoStudioInterior(svg, lv);
  } else if (roomType === 'stairs_f2') {
    drawStairsInterior(svg);
  }

  // 4. Architectural shadowbox cavity shading around inner rim
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 180, height: 7, fill: PAL.shadow, opacity: 0.1 }),
    el('rect', { x: 0, y: 0, width: 4.5, height: 104, fill: PAL.shadow, opacity: 0.08 }),
    el('rect', { x: 175.5, y: 0, width: 4.5, height: 104, fill: PAL.shadow, opacity: 0.08 }),
  );

  return svg;
}

function drawMiniChandelier(svg, cx) {
  append(
    svg,
    el('line', { x1: cx, y1: 4, x2: cx, y2: 15, stroke: PAL.goldDark, 'stroke-width': 1.8 }),
    el('path', { d: `M${cx - 16} 18 Q${cx} 25 ${cx + 16} 18`, fill: 'none', stroke: PAL.goldDark, 'stroke-width': 1.6 }),
    el('circle', { cx: cx - 14, cy: 17, r: 3.5, fill: PAL.goldBright, opacity: 0.45 }),
    el('circle', { cx, cy: 20, r: 4, fill: PAL.goldBright, opacity: 0.5 }),
    el('circle', { cx: cx + 14, cy: 17, r: 3.5, fill: PAL.goldBright, opacity: 0.45 }),
    el('circle', { cx: cx - 14, cy: 17, r: 2, fill: PAL.cream, stroke: PAL.goldDark, 'stroke-width': 0.8 }),
    el('circle', { cx, cy: 20, r: 2.3, fill: PAL.cream, stroke: PAL.goldDark, 'stroke-width': 0.8 }),
    el('circle', { cx: cx + 14, cy: 17, r: 2, fill: PAL.cream, stroke: PAL.goldDark, 'stroke-width': 0.8 }),
  );
}

function drawTallLuxuryPlant(svg, px, baseY = 92) {
  append(
    svg,
    el('path', { d: `M${px - 7} ${baseY - 12}h14l-2 12h-10z`, fill: PAL.gold, stroke: PAL.ink, 'stroke-width': 1 }),
    el('path', { d: `M${px} ${baseY - 12} Q${px - 11} ${baseY - 22} ${px - 6} ${baseY - 32} Q${px} ${baseY - 24} ${px} ${baseY - 12}Z`, fill: PAL.leafDark, stroke: PAL.ink, 'stroke-width': 0.8 }),
    el('path', { d: `M${px} ${baseY - 12} Q${px + 11} ${baseY - 21} ${px + 7} ${baseY - 31} Q${px} ${baseY - 23} ${px} ${baseY - 12}Z`, fill: PAL.leafDark, stroke: PAL.ink, 'stroke-width': 0.8 }),
    el('path', { d: `M${px} ${baseY - 13} Q${px - 3} ${baseY - 28} ${px} ${baseY - 36} Q${px + 4} ${baseY - 27} ${px} ${baseY - 13}Z`, fill: PAL.leafLight, stroke: PAL.ink, 'stroke-width': 0.8 }),
  );
}

function drawCounterInterior(svg, lv, opts) {
  const hasQueue = opts.hasQueue !== false;

  // Back wall clinic plaque
  append(
    svg,
    paperRect(54, 24, 62, 19, PAL.cream, { rx: 2, strokeWidth: 1.1 }),
    el('circle', { cx: 66, cy: 33.5, r: 4.8, fill: PAL.coralSoft }),
    el('path', { d: 'M66 31v5M63.5 33.5h5', stroke: PAL.coralDark, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
    el('rect', { x: 75, y: 30, width: 32, height: 3.2, rx: 1.5, fill: PAL.sage }),
    el('rect', { x: 75, y: 35.5, width: 22, height: 2.5, rx: 1, fill: PAL.kraftDark }),
  );

  // Lv.2+ Wall framed window & warm sconce
  if (lv >= 2) {
    append(
      svg,
      paperRect(14, 24, 24, 26, '#D6ECF0', { rx: 2, strokeWidth: 1.1, shadow: false }),
      el('line', { x1: 26, y1: 24, x2: 26, y2: 50, stroke: PAL.cream, 'stroke-width': 2 }),
      el('line', { x1: 14, y1: 37, x2: 38, y2: 37, stroke: PAL.cream, 'stroke-width': 2 }),
      paperRect(124, 24, 18, 14, PAL.goldSoft, { rx: 1.5, strokeWidth: 0.9, shadow: false }),
      el('line', { x1: 128, y1: 30, x2: 138, y2: 30, stroke: PAL.goldDark, 'stroke-width': 1.3 }),
    );
  }
  if (lv >= 3) {
    drawMiniChandelier(svg, 90);
  }

  // Owner behind reception desk
  append(
    svg,
    el('circle', { cx: 84, cy: 55, r: 7.2, fill: '#F4C9A8', stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('path', { d: 'M76.8 54q1.2-7.5 7.2-7t7.2 7q-3.2-3.2-7.2-3.2t-7.2 3.2z', fill: PAL.ink }),
    el('path', { d: 'M73 70c0-5.5 4.8-8.5 11-8.5s11 3 11 8.5z', fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('path', { d: 'M82 62.5l2 5.5 2-5.5', fill: 'none', stroke: PAL.sage, 'stroke-width': 1.4 }),
  );

  // Reception desk sitting flush on floor (y=66..93)
  append(
    svg,
    paperRect(44, 67, 82, 26, lv >= 3 ? PAL.sageDark : PAL.sage, { rx: 2, strokeWidth: 1.3 }),
    el('rect', { x: 40, y: 64, width: 90, height: 5.5, rx: 1.5, fill: lv >= 3 ? PAL.gold : PAL.woodLight, stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('rect', { x: 54, y: 74, width: 62, height: 11, rx: 1.5, fill: PAL.sageSoft, opacity: 0.78 }),
    // Tablet & clipboard on desk
    el('path', { d: 'M98 64l3.5-10h11l-3.5 10z', fill: PAL.asphalt, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 50, y: 60.5, width: 13, height: 3.5, rx: 0.8, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
  );

  // Potted plant on left floor
  if (lv >= 3) {
    drawTallLuxuryPlant(svg, 21, 93);
  } else {
    append(
      svg,
      el('path', { d: 'M14 79h14l-2.2 13h-9.6z', fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1 }),
      el('circle', { cx: 16.5, cy: 73, r: 6, fill: PAL.leafDark }),
      el('circle', { cx: 25.5, cy: 74, r: 5.5, fill: PAL.leafDark }),
      el('circle', { cx: 21, cy: 68, r: 6.5, fill: PAL.leafLight }),
    );
  }

  // Waiting client silhouette on right floor
  if (hasQueue) {
    append(
      svg,
      el('circle', { cx: 152, cy: 56, r: 6.5, fill: '#F7D3B5', stroke: PAL.ink, 'stroke-width': 1.1 }),
      el('path', { d: 'M145.5 56q1-8 6.5-7.5t6.5 7.5v7h-2.2v-5.5q-4.3-2.2-8.6 0v5.5h-2.2z', fill: '#5B3E31' }),
      el('path', { d: 'M142 93v-19c0-5.5 4.2-8.5 10-8.5s10 3 10 8.5v19z', fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1.1 }),
      // Speech bubble
      el('rect', { x: 135, y: 38, width: 18, height: 11, rx: 4, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
      el('circle', { cx: 140.5, cy: 43.5, r: 1.3, fill: PAL.coralDark }),
      el('circle', { cx: 144, cy: 43.5, r: 1.3, fill: PAL.coralDark }),
      el('circle', { cx: 147.5, cy: 43.5, r: 1.3, fill: PAL.coralDark }),
    );
  }
}

function drawInjectRoomInterior(svg, lv) {
  // Ceiling lamp or Lv.3 chandelier
  if (lv >= 3) {
    drawMiniChandelier(svg, 78);
  } else {
    append(
      svg,
      el('line', { x1: 76, y1: 0, x2: 76, y2: 24, stroke: PAL.ink, 'stroke-width': 2 }),
      el('ellipse', { cx: 76, cy: 27, rx: 16, ry: 5.5, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.2 }),
      el('ellipse', { cx: 76, cy: 28, rx: 10, ry: 2.8, fill: '#FFF3C4' }),
    );
  }

  // Lv.2+ Wall skin monitor & cosmetic shelf
  if (lv >= 2) {
    append(
      svg,
      paperRect(116, 26, 40, 18, PAL.asphalt, { rx: 2, strokeWidth: 1.1 }),
      el('path', { d: 'M121 37l6-5 6 4 7-6 8 5', fill: 'none', stroke: PAL.mintBright, 'stroke-width': 1.6 }),
      el('rect', { x: 12, y: 34, width: 32, height: 4.5, rx: 1, fill: PAL.woodLight, stroke: PAL.ink, 'stroke-width': 0.9 }),
      el('rect', { x: 16, y: 26, width: 6, height: 8, fill: PAL.coralSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
      el('rect', { x: 25, y: 27, width: 7, height: 7, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
      el('rect', { x: 35, y: 28, width: 5, height: 6, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
    );
  }

  // Treatment recliner chair flush on floor (y=58..93)
  append(
    svg,
    el('rect', { x: 58, y: 80, width: 26, height: 13, rx: 1.5, fill: PAL.sageDark, stroke: PAL.ink, 'stroke-width': 1 }),
    paperRect(34, 62, 68, 17, lv >= 3 ? '#3A6B5E' : PAL.sage, { rx: 5, strokeWidth: 1.2 }),
    el('path', { d: 'M34 71l-12-17 10-5 13 18z', fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('rect', { x: 24, y: 50, width: 12, height: 7, rx: 3, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
  );

  // Vial trolley cart flush on floor
  append(
    svg,
    paperRect(114, 62, 34, 27, PAL.cream, { rx: 2, strokeWidth: 1.2 }),
    el('line', { x1: 114, y1: 75, x2: 148, y2: 75, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 119, y: 53, width: 5.5, height: 9, rx: 1, fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('rect', { x: 128, y: 51, width: 5.5, height: 11, rx: 1, fill: PAL.gold, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('rect', { x: 137, y: 54, width: 5.5, height: 8, rx: 1, fill: PAL.leafLight, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('circle', { cx: 121, cy: 91.5, r: 2.8, fill: PAL.ink }),
    el('circle', { cx: 141, cy: 91.5, r: 2.8, fill: PAL.ink }),
  );

  if (lv >= 3) {
    drawTallLuxuryPlant(svg, 163, 93);
  }
}

function drawIncisionRoomInterior(svg, lv) {
  // Curved procedure lamp
  append(
    svg,
    el('path', { d: 'M24 92V34Q24 22 48 26', fill: 'none', stroke: PAL.sageDark, 'stroke-width': 2.8 }),
    el('path', { d: 'M42 23h20l-3.5 9h-13z', fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('rect', { x: 46, y: 32, width: 12, height: 3, fill: lv >= 3 ? PAL.goldBright : PAL.gold }),
  );

  if (lv >= 2) {
    append(
      svg,
      paperRect(94, 24, 38, 20, PAL.cream, { rx: 2, strokeWidth: 1.1 }),
      el('path', { d: 'M101 34h24M107 29v10M119 29v10', stroke: PAL.sage, 'stroke-width': 1.4 }),
    );
  }
  if (lv >= 3) {
    drawMiniChandelier(svg, 90);
    drawTallLuxuryPlant(svg, 164, 93);
  }

  // Flat procedure bed flush on floor
  append(
    svg,
    el('rect', { x: 44, y: 74, width: 6, height: 19, fill: PAL.inkSoft }),
    el('rect', { x: 108, y: 74, width: 6, height: 19, fill: PAL.inkSoft }),
    paperRect(36, 62, 86, 13, PAL.cream, { rx: 2.5, strokeWidth: 1.2 }),
    el('rect', { x: 41, y: 56, width: 18, height: 7, rx: 3, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 68, y: 62, width: 48, height: 13, rx: 1.5, fill: PAL.sage, opacity: 0.88 }),
  );

  // Instrument tray stand flush on floor
  append(
    svg,
    el('line', { x1: 142, y1: 64, x2: 142, y2: 92, stroke: PAL.ink, 'stroke-width': 2.2 }),
    el('line', { x1: 132, y1: 92, x2: 152, y2: 92, stroke: PAL.ink, 'stroke-width': 2.2 }),
    paperRect(126, 57, 32, 8, PAL.kraft, { rx: 1.5, strokeWidth: 1.1 }),
    el('line', { x1: 131, y1: 60.5, x2: 142, y2: 60.5, stroke: PAL.ink, 'stroke-width': 1.3 }),
    el('line', { x1: 145, y1: 60.5, x2: 153, y2: 60.5, stroke: PAL.coralDark, 'stroke-width': 1.3 }),
  );
}

function drawSurgeryRoomInterior(svg, lv) {
  // Overhead circular surgical lamp
  append(
    svg,
    el('line', { x1: 84, y1: 0, x2: 84, y2: 20, stroke: PAL.ink, 'stroke-width': 2.4 }),
    el('ellipse', { cx: 84, cy: 25, rx: 24, ry: 7, fill: PAL.sageDark, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('ellipse', { cx: 84, cy: 26.5, rx: 17, ry: 4, fill: '#FFF6D6' }),
    el('circle', { cx: 76, cy: 26.5, r: 1.8, fill: PAL.gold }),
    el('circle', { cx: 84, cy: 26.5, r: 1.8, fill: PAL.gold }),
    el('circle', { cx: 92, cy: 26.5, r: 1.8, fill: PAL.gold }),
  );

  // Lv.2+ IV drip stand & wall display
  if (lv >= 2) {
    append(
      svg,
      el('line', { x1: 18, y1: 36, x2: 18, y2: 92, stroke: PAL.inkSoft, 'stroke-width': 2 }),
      el('line', { x1: 12, y1: 92, x2: 24, y2: 92, stroke: PAL.inkSoft, 'stroke-width': 2 }),
      el('rect', { x: 12, y: 38, width: 12, height: 15, rx: 3, fill: '#D5EEF6', stroke: PAL.ink, 'stroke-width': 1 }),
    );
  }
  if (lv >= 3) {
    append(
      svg,
      paperRect(118, 22, 34, 16, PAL.asphalt, { rx: 2, strokeWidth: 1 }),
      el('path', { d: 'M122 31h6l3-5 3 8 3-3h10', fill: 'none', stroke: PAL.goldBright, 'stroke-width': 1.4 }),
    );
  }

  // Operating table flush on floor
  append(
    svg,
    el('rect', { x: 68, y: 75, width: 30, height: 18, rx: 1.5, fill: PAL.sageDark, stroke: PAL.ink, 'stroke-width': 1 }),
    paperRect(32, 60, 100, 16, '#7BA594', { rx: 3.5, strokeWidth: 1.3 }),
    el('rect', { x: 37, y: 54, width: 20, height: 7, rx: 3, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 62, y: 63.5, width: 64, height: 9, rx: 1.5, fill: PAL.sageSoft }),
  );

  // Side medical monitor cabinet flush on floor
  append(
    svg,
    paperRect(140, 52, 28, 41, PAL.cream, { rx: 2, strokeWidth: 1.2 }),
    el('rect', { x: 144, y: 57, width: 20, height: 12, rx: 1.5, fill: PAL.asphalt }),
    el('path', { d: 'M146 64h4l2.5-4.5 2.5 6.5 2.5-2h4', fill: 'none', stroke: PAL.goldBright, 'stroke-width': 1.3 }),
    el('line', { x1: 140, y1: 74, x2: 168, y2: 74, stroke: PAL.ink, 'stroke-width': 1 }),
    el('circle', { cx: 154, cy: 83, r: 1.8, fill: PAL.sageDark }),
  );
}

function drawPrOfficeInterior(svg, lv) {
  // Post-it corkboard on wall
  append(
    svg,
    paperRect(14, 24, 52, 28, PAL.kraft, { rx: 2, strokeWidth: 1.1 }),
    el('rect', { x: 19, y: 29, width: 11, height: 9, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.75 }),
    el('rect', { x: 34, y: 29, width: 11, height: 9, fill: PAL.coralSoft, stroke: PAL.ink, 'stroke-width': 0.75 }),
    el('rect', { x: 49, y: 30, width: 11, height: 9, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 0.75 }),
    el('rect', { x: 26, y: 41, width: 14, height: 8, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 0.75 }),
  );

  if (lv >= 2) {
    append(
      svg,
      paperRect(78, 24, 34, 16, PAL.cream, { rx: 2, strokeWidth: 1, shadow: false }),
      el('path', { d: 'M83 36l6-6 6 3 10-7', fill: 'none', stroke: PAL.coralDark, 'stroke-width': 1.6 }),
    );
  }
  if (lv >= 3) {
    drawMiniChandelier(svg, 90);
  }

  // Desk & computer monitor flush on floor
  append(
    svg,
    paperRect(26, 68, 92, 25, PAL.woodLight, { rx: 2, strokeWidth: 1.2 }),
    paperRect(52, 47, 38, 21, PAL.asphalt, { rx: 2, strokeWidth: 1.2 }),
    el('rect', { x: 56, y: 51, width: 30, height: 12, rx: 1, fill: PAL.sageSoft }),
    el('rect', { x: 67, y: 68, width: 8, height: 3.5, fill: PAL.ink }),
  );

  // Ring light on tripod flush on floor
  append(
    svg,
    el('line', { x1: 148, y1: 52, x2: 148, y2: 92, stroke: PAL.ink, 'stroke-width': 2.2 }),
    el('line', { x1: 136, y1: 92, x2: 148, y2: 78, stroke: PAL.ink, 'stroke-width': 1.7 }),
    el('line', { x1: 160, y1: 92, x2: 148, y2: 78, stroke: PAL.ink, 'stroke-width': 1.7 }),
    el('circle', { cx: 148, cy: 40, r: 12, fill: 'none', stroke: PAL.ink, 'stroke-width': 4.4 }),
    el('circle', { cx: 148, cy: 40, r: 12, fill: 'none', stroke: lv >= 2 ? PAL.goldBright : PAL.cream, 'stroke-width': 2.4 }),
  );
}

function drawPhotoStudioInterior(svg, lv) {
  // Striped backdrop curtain reaching floor
  append(
    svg,
    paperRect(42, 22, 96, 64, PAL.cream, { rx: 1.5, strokeWidth: 1.1 }),
  );
  for (let x = 49; x < 134; x += 14) {
    svg.appendChild(el('rect', { x, y: 23, width: 6, height: 62, fill: lv >= 3 ? PAL.goldSoft : PAL.sageSoft, opacity: 0.85 }));
  }

  // Two studio softbox lights flush on floor
  for (const [lx, tilt] of [[20, 12], [160, -12]]) {
    append(
      svg,
      el('line', { x1: lx, y1: 42, x2: lx, y2: 92, stroke: PAL.ink, 'stroke-width': 2.2 }),
      el('line', { x1: lx - 8, y1: 92, x2: lx, y2: 80, stroke: PAL.ink, 'stroke-width': 1.6 }),
      el('line', { x1: lx + 8, y1: 92, x2: lx, y2: 80, stroke: PAL.ink, 'stroke-width': 1.6 }),
      el('rect', {
        x: lx - 8,
        y: 28,
        width: 16,
        height: 16,
        rx: 2,
        fill: lv >= 2 ? PAL.goldBright : PAL.cream,
        stroke: PAL.ink,
        'stroke-width': 1.2,
        transform: `rotate(${tilt} ${lx} 36)`,
      }),
    );
  }

  if (lv >= 3) {
    drawMiniChandelier(svg, 90);
  }

  // Camera on tripod in center flush on floor
  append(
    svg,
    el('line', { x1: 90, y1: 68, x2: 90, y2: 92, stroke: PAL.ink, 'stroke-width': 2.2 }),
    el('line', { x1: 79, y1: 92, x2: 90, y2: 74, stroke: PAL.ink, 'stroke-width': 1.7 }),
    el('line', { x1: 101, y1: 92, x2: 90, y2: 74, stroke: PAL.ink, 'stroke-width': 1.7 }),
    paperRect(78, 56, 24, 14, PAL.asphalt, { rx: 2.5, strokeWidth: 1.1 }),
    el('circle', { cx: 90, cy: 63, r: 4.5, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1 }),
  );
}

function drawStairsInterior(svg) {
  // Paper staircase leading up to F2
  for (let i = 0; i < 6; i += 1) {
    const sx = 24 + i * 22;
    const sy = 80 - i * 10;
    svg.appendChild(paperRect(sx, sy, 26, 92 - sy, i % 2 === 0 ? PAL.kraft : PAL.woodLight, { rx: 0, strokeWidth: 1, shadow: false }));
  }
  append(
    svg,
    el('line', { x1: 22, y1: 64, x2: 152, y2: 18, stroke: PAL.sageDark, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    paperRect(16, 24, 34, 18, PAL.sageDark, { rx: 2, strokeWidth: 1, shadow: false }),
    el('text', { x: 33, y: 37, 'text-anchor': 'middle', fill: PAL.cream, 'font-size': 11, 'font-weight': 800 }, 'F2'),
  );
}
