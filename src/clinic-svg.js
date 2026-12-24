/**
 * Static 2D Borderless Layered Papercut SVG+ Clinic Building & Room Interiors (v0.1.4)
 * - Default stroke="none" on all furniture, clouds, skyline, plants, vials, and props
 * - Depth via 2-3 tone fills, lightweight <linearGradient>, and multi-step cast shadows
 * - Pure createElementNS + textContent (no SVG filters, no CSS blurs, no rAF, no emojis)
 */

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
  kraftTop: '#F1E6D2',
  kraftBot: '#E4D5BA',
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
export function createClinicRoofSvg({ floorNum = 1, lightsUnlocked = false, xmasCount = 0, clinicName = 'คลินิกความงาม' } = {}) {
  const sign = fitSignText(clinicName, floorNum);
  const isFullLit = Boolean(lightsUnlocked) || xmasCount >= 3;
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
    el('rect', { x: 88, y: 18.5, width: 214, height: 27, rx: 2.5, fill: isFullLit ? PAL.goldBright : PAL.gold, stroke: 'none' }),
    el('rect', { x: 90.5, y: 21, width: 209, height: 22, rx: 1.8, fill: PAL.cream, stroke: 'none' }),
    // Soft coral medical-beauty cross emblem
    el('circle', { cx: 106, cy: 32, r: 7.5, fill: PAL.coralSoft, stroke: 'none' }),
    el('rect', { x: 104.7, y: 27.5, width: 2.6, height: 9, rx: 1.2, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 101.5, y: 30.7, width: 9, height: 2.6, rx: 1.2, fill: PAL.coral, stroke: 'none' }),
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
      fill: isCoral ? PAL.coralDark : '#E2D6C3',
      stroke: 'none',
    }));
    // Main awning panel
    awning.appendChild(el('path', {
      d: `M${sx} 76h${stripeW}v14a12.2 6.2 0 0 1-${stripeW} 0z`,
      fill: isCoral ? PAL.coral : PAL.cream,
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
  return svg;
}

/**
 * Full-Bleed 390px Sidewalk + Sculpted Borderless Potted Trees + Dashed Yellow Asphalt Street
 * viewBox="0 0 390 56" — trees strictly inside y=3..29 (zero clipping!)
 */
export function createClinicStreetSvg({ lightsUnlocked = false, entrance = false } = {}) {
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
  svg.appendChild(el('path', { d: gridD, stroke: '#B9A484', 'stroke-width': 0.8, opacity: 0.3 }));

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
    el('rect', { x: 0, y: 90, width: 180, height: 18, fill: '#D4C5AE', stroke: 'none' }),
    el('rect', { x: 0, y: 89, width: 180, height: 2, fill: '#BCAE97', stroke: 'none' }),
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
      stroke: PAL.sage,
      'stroke-width': 1,
      'stroke-dasharray': '6 4',
      opacity: 0.35,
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
 * Full-Bleed Borderless Layered Papercut Room Interior SVG (viewBox="0 0 180 108")
 * Features:
 * - Soft top-to-bottom wall <linearGradient>
 * - Recessed ceiling & side cavity shadows
 * - Diagonal translucent sunbeam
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

  const wallStops = {
    counter: [
      ['#FFFBF2', '#F7EAD2'],
      ['#FFF8EB', '#F3E1C0'],
      ['#FFF9EC', '#F4E2BE'],
    ],
    inject_room: [
      ['#F4FBF8', '#DDF0E8'],
      ['#ECF8F3', '#CFE8DE'],
      ['#F0FAF5', '#D6ECDF'],
    ],
    incision_room: [
      ['#F3F9FC', '#DCECF4'],
      ['#EBF5FA', '#CEE4F0'],
      ['#EFF7FB', '#D4E8F2'],
    ],
    surgery_room: [
      ['#F0F7F9', '#D5E6EC'],
      ['#E8F3F6', '#C8DFE7'],
      ['#ECF5F8', '#CEE3EA'],
    ],
    pr_office: [
      ['#F9F4FC', '#EAE0F2'],
      ['#F4ECFA', '#E0D2EC'],
      ['#F6F0FA', '#E4D6EF'],
    ],
    photo_studio: [
      ['#FAF7F1', '#ECE4D6'],
      ['#F7F2E9', '#E6DBC9'],
      ['#F9F4EC', '#EAE0CE'],
    ],
    stairs_f2: [
      ['#F6EFE2', '#E5D8C1'],
      ['#F6EFE2', '#E5D8C1'],
      ['#F6EFE2', '#E5D8C1'],
    ],
  };

  const pair = (wallStops[roomType] || wallStops.counter)[lv - 1];
  const isClinicalFloor = roomType === 'incision_room' || roomType === 'surgery_room';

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
  if (lv >= 3 && roomType !== 'stairs_f2') {
    for (let sx = 0; sx < 180; sx += 16) {
      svg.appendChild(el('rect', { x: sx, y: 0, width: 7.5, height: 88, fill: PAL.goldSoft, opacity: 0.42, stroke: 'none' }));
    }
  }

  // Lv.2+ Wainscoting wall paneling + thin gold picture rail
  if (lv >= 2 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 0, y: 60, width: 180, height: 28, fill: PAL.cream, opacity: 0.45, stroke: 'none' }),
      el('rect', { x: 0, y: 59, width: 180, height: lv >= 3 ? 2 : 1.4, fill: lv >= 3 ? PAL.gold : '#D1BFA4', stroke: 'none' }),
    );
  }

  // Lv.3 Ornate gold crown molding along ceiling
  if (lv >= 3 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 0, y: 0, width: 180, height: 4.5, fill: PAL.gold, stroke: 'none' }),
      el('rect', { x: 0, y: 4.5, width: 180, height: 1.5, fill: PAL.goldDark, opacity: 0.45, stroke: 'none' }),
    );
  }

  // Diagonal translucent sunbeam across room wall (warm sunlit craft feel)
  svg.appendChild(el('polygon', {
    points: '22,0 74,0 124,88 76,88',
    fill: '#FFFCEB',
    opacity: 0.22,
    stroke: 'none',
  }));

  // 2. Floor & baseboard (y=88..108)
  append(
    svg,
    el('rect', { x: 0, y: 88, width: 180, height: 20, fill: isClinicalFloor ? PAL.floorTile : PAL.floorWood, stroke: 'none' }),
    el('rect', { x: 0, y: 85.5, width: 180, height: 3, fill: isClinicalFloor ? '#BECAC9' : PAL.floorWoodDark, stroke: 'none' }),
  );
  let floorD = '';
  for (let fx = 30; fx < 180; fx += 30) floorD += `M${fx} 89v19`;
  svg.appendChild(el('path', {
    d: floorD,
    stroke: isClinicalFloor ? PAL.floorTileLine : PAL.floorWoodDark,
    'stroke-width': 0.85,
    opacity: 0.35,
  }));

  // Lv.3 Plush VIP accent rug on the floor (borderless!)
  if (lv >= 3 && roomType !== 'stairs_f2') {
    append(
      svg,
      el('rect', { x: 26, y: 94.5, width: 128, height: 8.5, rx: 4, fill: PAL.coralSoft, stroke: 'none' }),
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
  } else if (roomType === 'pr_office') {
    drawPrOfficeInterior(svg, lv);
  } else if (roomType === 'photo_studio') {
    drawPhotoStudioInterior(svg, lv);
  } else if (roomType === 'stairs_f2') {
    drawStairsInterior(svg);
  }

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

function drawCounterInterior(svg, lv, opts) {
  const hasQueue = opts.hasQueue !== false;
  const hasEntrance = opts.entrance === true;

  // Street-level glass entrance door on the left wall (F1 opens straight onto the sidewalk)
  if (hasEntrance) {
    drawGlassEntrance(svg, lv);
  }

  // Frameless pastel clinic poster on back wall
  append(
    svg,
    softRect(54, 24, 62, 20, PAL.cream, { rx: 2.5, shadowOpacity: 0.1, rim: true }),
    el('circle', { cx: 66, cy: 34, r: 5, fill: PAL.coralSoft, stroke: 'none' }),
    el('rect', { x: 65.1, y: 31, width: 1.8, height: 6, rx: 0.9, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 63, y: 33.1, width: 6, height: 1.8, rx: 0.9, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 76, y: 30, width: 32, height: 3.4, rx: 1.5, fill: PAL.sageLight, stroke: 'none' }),
    el('rect', { x: 76, y: 36, width: 22, height: 2.6, rx: 1, fill: '#D8C7AF', stroke: 'none' }),
  );

  // Lv.2+ Soft slatted window & warm wall plaque (window skipped when the glass entrance owns the left wall)
  if (lv >= 2) {
    if (!hasEntrance) {
      append(
        svg,
        softRect(12, 24, 26, 28, '#D5ECF1', { rx: 2, shadowOpacity: 0.08 }),
        el('polygon', { points: '12,24 25,24 12,44', fill: '#FFFDF8', opacity: 0.45, stroke: 'none' }),
        el('rect', { x: 24, y: 24, width: 2, height: 28, fill: PAL.cream, stroke: 'none' }),
        el('rect', { x: 12, y: 37, width: 26, height: 2, fill: PAL.cream, stroke: 'none' }),
      );
    }
    append(
      svg,
      softRect(124, 24, 18, 14, PAL.goldSoft, { rx: 2, shadowOpacity: 0.08 }),
      el('rect', { x: 128, y: 29, width: 10, height: 2, rx: 1, fill: PAL.goldDark, opacity: 0.55, stroke: 'none' }),
    );
  }
  if (lv >= 3) {
    drawBorderlessChandelier(svg, 90);
  }

  // Owner behind reception desk — Paper Oracle white die-cut sticker edge (NO black outline!)
  const ownerG = el('g');
  append(
    ownerG,
    // White sticker backing silhouette
    el('circle', { cx: 84, cy: 55, r: 9.2, fill: PAL.cream, stroke: 'none' }),
    el('path', { d: 'M71 71c0-6.8 5.8-10.5 13-10.5s13 3.7 13 10.5z', fill: PAL.cream, stroke: 'none' }),
    // Actual character layers
    el('circle', { cx: 84, cy: 55, r: 7.2, fill: '#F5CCA9', stroke: 'none' }),
    el('path', { d: 'M76.8 54q1.2-7.5 7.2-7t7.2 7q-3.2-3.2-7.2-3.2t-7.2 3.2z', fill: '#3B2F2B', stroke: 'none' }),
    el('circle', { cx: 81.5, cy: 55.5, r: 0.9, fill: '#3B2F2B', stroke: 'none' }),
    el('circle', { cx: 86.5, cy: 55.5, r: 0.9, fill: '#3B2F2B', stroke: 'none' }),
    el('path', { d: 'M73 71c0-5.5 4.8-8.5 11-8.5s11 3 11 8.5z', fill: '#F7FBF9', stroke: 'none' }),
    el('path', { d: 'M81.5 63l2.5 6 2.5-6z', fill: PAL.sage, stroke: 'none' }),
  );
  svg.appendChild(ownerG);

  // Reception desk with vertical wood slats & hidden warm under-counter LED strip
  append(
    svg,
    // Floor contact shadow under counter
    el('ellipse', { cx: 85, cy: 96.5, rx: 46, ry: 3.2, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    softRect(42, 68, 86, 28, lv >= 3 ? PAL.sageDark : PAL.wood, { rx: 2.5, shadowOpacity: 0.14 }),
    // Vertical slatted paneling (low-opacity subtle lines)
    el('path', {
      d: 'M50 71v23M58 71v23M66 71v23M74 71v23M82 71v23M90 71v23M98 71v23M106 71v23M114 71v23M122 71v23',
      stroke: lv >= 3 ? '#1A3835' : PAL.woodDark,
      'stroke-width': 0.9,
      opacity: 0.3,
    }),
    // Warm hidden under-counter LED glow strip
    el('rect', { x: 46, y: 70.5, width: 78, height: 2.5, rx: 1, fill: '#FFE7A8', opacity: 0.9, stroke: 'none' }),
    // Counter tabletop overhang
    softRect(38, 65, 94, 5.5, lv >= 3 ? PAL.gold : PAL.creamWarm, { rx: 2, shadowOpacity: 0.12, rim: true }),
    // Sleek tablet & folder & mini flower vase on desk
    el('path', { d: 'M98 65l3.2-9.5h11l-3.2 9.5z', fill: PAL.frame, stroke: 'none' }),
    el('path', { d: 'M100 63.5l2.2-6.5h7l-2.2 6.5z', fill: PAL.sageSoft, stroke: 'none' }),
    el('rect', { x: 48, y: 61.5, width: 14, height: 3.5, rx: 1, fill: PAL.goldSoft, stroke: 'none' }),
    // Ceramic flower vase
    el('rect', { x: 66, y: 58.5, width: 6, height: 6.5, rx: 2, fill: PAL.coralSoft, stroke: 'none' }),
    el('circle', { cx: 69, cy: 56.5, r: 3.2, fill: PAL.coralLight, stroke: 'none' }),
    el('circle', { cx: 71.5, cy: 57.5, r: 2.2, fill: PAL.goldBright, stroke: 'none' }),
  );

  // Potted plant on left floor (only when the entrance door is not there)
  if (!hasEntrance) {
    if (lv >= 3) {
      drawTallLuxuryPlant(svg, 20, 96);
    } else {
      drawLayeredBushPot(svg, 20, 96, 0.95, false);
    }
  }

  // Waiting client with Paper Oracle white die-cut edge (NO black outline!)
  if (hasQueue) {
    const cliG = el('g');
    append(
      cliG,
      el('ellipse', { cx: 153, cy: 96.5, rx: 11, ry: 2.4, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
      // White die-cut backing
      el('circle', { cx: 152, cy: 56, r: 8.6, fill: PAL.cream, stroke: 'none' }),
      el('path', { d: 'M140 96v-20c0-6.8 5-10.5 12-10.5s12 3.7 12 10.5v20z', fill: PAL.cream, stroke: 'none' }),
      // Client body & hair
      el('circle', { cx: 152, cy: 56, r: 6.6, fill: '#F8D6B9', stroke: 'none' }),
      el('path', { d: 'M145.4 56q1-8 6.6-7.5t6.6 7.5v7.5h-2.2v-5.5q-4.4-2.2-8.8 0v5.5h-2.2z', fill: '#5B3E31', stroke: 'none' }),
      el('path', { d: 'M142.2 95.5v-19c0-5.4 4.2-8.5 9.8-8.5s9.8 3.1 9.8 8.5v19z', fill: PAL.coral, stroke: 'none' }),
      el('path', { d: 'M152 68c5.6 0 9.8 3.1 9.8 8.5v19h-5v-18c0-4.2-2-7-4.8-9.5z', fill: PAL.coralDark, opacity: 0.25, stroke: 'none' }),
      // Borderless mini speech bubble
      softRect(133, 38, 19, 11, PAL.cream, { rx: 5, shadowOpacity: 0.12 }),
      el('circle', { cx: 138.5, cy: 43.5, r: 1.4, fill: PAL.coral, stroke: 'none' }),
      el('circle', { cx: 142.5, cy: 43.5, r: 1.4, fill: PAL.coral, stroke: 'none' }),
      el('circle', { cx: 146.5, cy: 43.5, r: 1.4, fill: PAL.coral, stroke: 'none' }),
    );
    svg.appendChild(cliG);
  }
}

function drawInjectRoomInterior(svg, lv) {
  // Slatted window on left wall with light
  append(
    svg,
    softRect(12, 26, 28, 30, '#D7EEF2', { rx: 2, shadowOpacity: 0.08 }),
    el('path', { d: 'M12 32h28M12 38h28M12 44h28M12 50h28', stroke: '#FFFDF8', 'stroke-width': 1, opacity: 0.65 }),
  );

  // Round overhead pendant lamp + translucent light cone (or Lv.3 chandelier)
  if (lv >= 3) {
    drawBorderlessChandelier(svg, 78);
  } else {
    append(
      svg,
      el('polygon', { points: '64,28 92,28 112,88 44,88', fill: '#FFF7D6', opacity: 0.18, stroke: 'none' }),
      el('rect', { x: 77, y: 0, width: 2, height: 23, fill: PAL.steelDark, stroke: 'none' }),
      el('ellipse', { cx: 78, cy: 26, rx: 15, ry: 5.5, fill: PAL.cream, stroke: 'none' }),
      el('ellipse', { cx: 78, cy: 27.5, rx: 10, ry: 2.6, fill: PAL.goldSoft, stroke: 'none' }),
    );
  }

  // Lv.2+ Wall skin monitor (pulled left + down, well clear of the top-right Lv badge)
  if (lv >= 2) {
    append(
      svg,
      softRect(98, 38, 32, 15, PAL.frame, { rx: 2.5, shadowOpacity: 0.12 }),
      el('rect', { x: 100.5, y: 40.5, width: 27, height: 10, rx: 1.2, fill: '#1A2D3A', stroke: 'none' }),
      el('path', { d: 'M103 47l4-3.5 4 2.5 5-4 6 3', fill: 'none', stroke: PAL.mintBright, 'stroke-width': 1, opacity: 0.85 }),
    );
  }

  // Sculpted ergonomic curved treatment recliner (contoured backrest, headrest, armrest, 2-tone hydraulic base!)
  append(
    svg,
    el('ellipse', { cx: 72, cy: 96, rx: 34, ry: 3.2, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    // 2-tone brushed steel hydraulic pedestal base
    el('rect', { x: 54, y: 90.5, width: 34, height: 4.5, rx: 2, fill: PAL.steelDark, stroke: 'none' }),
    el('rect', { x: 56, y: 90.5, width: 30, height: 2, rx: 1, fill: PAL.steelLight, stroke: 'none' }),
    el('rect', { x: 66, y: 78, width: 10, height: 13, rx: 1.5, fill: PAL.steel, stroke: 'none' }),
    el('rect', { x: 66, y: 78, width: 4, height: 13, fill: PAL.steelLight, opacity: 0.65, stroke: 'none' }),
    // Contoured reclining cushion body (sage 2-tone)
    softPath('M34 52 Q38 48 45 55 L56 68 L98 68 Q106 68 106 74 Q106 80 96 80 L52 80 Q44 80 40 73 L30 58 Q28 54 34 52Z', PAL.sage, { shadowOpacity: 0.14 }),
    // Upper light cushion highlight
    el('path', { d: 'M36 53 L56 70 L98 70 Q103 70 103 73 L54 73 L34 56Z', fill: PAL.sageLight, opacity: 0.65, stroke: 'none' }),
    // Curved headrest pillow
    softRect(28, 46, 13, 6.5, PAL.cream, { rx: 3, shadowOpacity: 0.1 }),
    // Sleek padded armrest
    softRect(55, 64, 28, 5, PAL.sageSoft, { rx: 2.5, shadowOpacity: 0.1 }),
  );

  // 2-tier medical trolley with multi-colored ampoules & tiny caps/labels (borderless!)
  append(
    svg,
    el('ellipse', { cx: 134, cy: 96, rx: 18, ry: 2.4, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    // Frame legs & wheels
    el('rect', { x: 118, y: 63, width: 2.5, height: 30, fill: PAL.steel, stroke: 'none' }),
    el('rect', { x: 147.5, y: 63, width: 2.5, height: 30, fill: PAL.steel, stroke: 'none' }),
    el('circle', { cx: 119.5, cy: 94.5, r: 2.6, fill: PAL.frame, stroke: 'none' }),
    el('circle', { cx: 148.5, cy: 94.5, r: 2.6, fill: PAL.frame, stroke: 'none' }),
    // Shelves
    softRect(116, 62, 36, 4, PAL.cream, { rx: 1.5, shadowOpacity: 0.1 }),
    softRect(116, 77, 36, 4, PAL.cream, { rx: 1.5, shadowOpacity: 0.1 }),
    // Vials on top shelf with metallic caps & micro labels
    el('rect', { x: 121, y: 54, width: 5.5, height: 8, rx: 1.2, fill: PAL.coral, stroke: 'none' }),
    el('rect', { x: 122, y: 52.5, width: 3.5, height: 1.8, rx: 0.6, fill: PAL.steelLight, stroke: 'none' }),
    el('rect', { x: 122, y: 57, width: 3.5, height: 2.2, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
    el('rect', { x: 130, y: 52, width: 5.5, height: 10, rx: 1.2, fill: PAL.gold, stroke: 'none' }),
    el('rect', { x: 131, y: 50.5, width: 3.5, height: 1.8, rx: 0.6, fill: PAL.steelLight, stroke: 'none' }),
    el('rect', { x: 131, y: 56, width: 3.5, height: 2.5, fill: PAL.cream, opacity: 0.85, stroke: 'none' }),
    el('rect', { x: 139, y: 55, width: 5.5, height: 7, rx: 1.2, fill: PAL.leafMid, stroke: 'none' }),
    el('rect', { x: 140, y: 53.5, width: 3.5, height: 1.8, rx: 0.6, fill: PAL.steelLight, stroke: 'none' }),
    // Lower tray box
    el('rect', { x: 122, y: 71, width: 22, height: 6, rx: 1.2, fill: PAL.sageSoft, stroke: 'none' }),
  );

  if (lv >= 3) {
    drawTallLuxuryPlant(svg, 165, 96);
  }
}

function drawIncisionRoomInterior(svg, lv) {
  // Articulated boom lamp with translucent light cone
  append(
    svg,
    el('polygon', { points: '44,33 64,33 88,88 32,88', fill: '#FFF7D6', opacity: 0.2, stroke: 'none' }),
    el('path', { d: 'M22.7 94V36Q22.7 22.6 46 25.7L46.3 28.3Q25.3 25.4 25.3 36V94z', fill: PAL.sageDark, stroke: 'none' }),
    el('rect', { x: 19, y: 92, width: 10, height: 3.5, rx: 1.5, fill: PAL.steelDark, stroke: 'none' }),
    softPath('M42 24h22l-3.5 9h-15z', PAL.cream, { shadowOpacity: 0.12 }),
    el('rect', { x: 46, y: 32, width: 14, height: 2.5, rx: 1, fill: PAL.goldBright, stroke: 'none' }),
  );

  if (lv >= 2) {
    append(
      svg,
      softRect(94, 26, 36, 19, PAL.cream, { rx: 2, shadowOpacity: 0.1 }),
      el('path', { d: 'M100 35.5h24M106 31v9M118 31v9', stroke: PAL.sage, 'stroke-width': 1, opacity: 0.35 }),
    );
  }
  if (lv >= 3) {
    drawBorderlessChandelier(svg, 94);
    drawTallLuxuryPlant(svg, 165, 96);
  }

  // Procedure bed with contoured pillow & 2-layer folded drape
  append(
    svg,
    el('ellipse', { cx: 80, cy: 96, rx: 44, ry: 3, fill: PAL.shadow, opacity: 0.14, stroke: 'none' }),
    el('rect', { x: 44, y: 76, width: 5.5, height: 19, rx: 1, fill: PAL.steelDark, stroke: 'none' }),
    el('rect', { x: 110, y: 76, width: 5.5, height: 19, rx: 1, fill: PAL.steelDark, stroke: 'none' }),
    softRect(36, 65, 88, 12, PAL.cream, { rx: 3, shadowOpacity: 0.12, rim: true }),
    // Pillow
    softRect(40, 59, 18, 7, PAL.sageSoft, { rx: 3.5, shadowOpacity: 0.08 }),
    // 2-layer folded drape
    el('rect', { x: 64, y: 65, width: 54, height: 12, rx: 2, fill: PAL.sage, stroke: 'none' }),
    el('rect', { x: 64, y: 65, width: 12, height: 12, rx: 1.5, fill: PAL.sageLight, stroke: 'none' }),
  );

  // Brushed stainless steel Mayo instrument tray with subtle specular highlight
  append(
    svg,
    el('ellipse', { cx: 142, cy: 96, rx: 11, ry: 2, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    el('rect', { x: 140.5, y: 65, width: 3, height: 30, fill: PAL.steel, stroke: 'none' }),
    el('rect', { x: 132, y: 93, width: 20, height: 3, rx: 1.5, fill: PAL.steelDark, stroke: 'none' }),
    softRect(126, 59, 32, 7, PAL.steelLight, { rx: 2, shadowOpacity: 0.12, rim: true }),
    el('rect', { x: 130, y: 61, width: 12, height: 2, rx: 1, fill: PAL.steelDark, opacity: 0.55, stroke: 'none' }),
    el('rect', { x: 145, y: 61, width: 9, height: 2, rx: 1, fill: PAL.coral, opacity: 0.8, stroke: 'none' }),
  );
}

function drawSurgeryRoomInterior(svg, lv) {
  // Overhead circular 4-bulb surgical lamp + bright translucent cone
  append(
    svg,
    el('polygon', { points: '64,28 106,28 130,88 40,88', fill: '#FFF9DF', opacity: 0.22, stroke: 'none' }),
    el('rect', { x: 84, y: 0, width: 2.5, height: 20, fill: PAL.steelDark, stroke: 'none' }),
    softPath('M60 24a25 7.5 0 1 0 50 0a25 7.5 0 1 0 -50 0z', PAL.sageDark, { shadowOpacity: 0.14 }),
    el('ellipse', { cx: 85, cy: 25.5, rx: 19, ry: 4.5, fill: '#FFF6D8', stroke: 'none' }),
    // 4 glowing surgical lamp bulbs
    el('circle', { cx: 74, cy: 25.5, r: 2, fill: PAL.goldBright, stroke: 'none' }),
    el('circle', { cx: 81.5, cy: 26, r: 2, fill: PAL.goldBright, stroke: 'none' }),
    el('circle', { cx: 88.5, cy: 26, r: 2, fill: PAL.goldBright, stroke: 'none' }),
    el('circle', { cx: 96, cy: 25.5, r: 2, fill: PAL.goldBright, stroke: 'none' }),
  );

  // Wall medicine cabinet on left (clear of top-left room name tag)
  append(
    svg,
    softRect(10, 32, 24, 24, PAL.cream, { rx: 2, shadowOpacity: 0.1, rim: true }),
    el('line', { x1: 22, y1: 32, x2: 22, y2: 56, stroke: PAL.steelDark, 'stroke-width': 0.8, opacity: 0.3 }),
    el('circle', { cx: 19.5, cy: 44, r: 1.1, fill: PAL.steel, stroke: 'none' }),
    el('circle', { cx: 24.5, cy: 44, r: 1.1, fill: PAL.steel, stroke: 'none' }),
  );

  if (lv >= 2) {
    // Sleek IV drip stand
    append(
      svg,
      el('rect', { x: 18, y: 58, width: 2.2, height: 37, fill: PAL.steel, stroke: 'none' }),
      el('rect', { x: 12, y: 93, width: 14, height: 2.5, rx: 1, fill: PAL.steelDark, stroke: 'none' }),
      softRect(13, 60, 10, 13, '#D4EEF5', { rx: 3, shadowOpacity: 0.08 }),
    );
  }

  // Heavy hydraulic surgical operating bed
  append(
    svg,
    el('ellipse', { cx: 82, cy: 96, rx: 48, ry: 3.2, fill: PAL.shadow, opacity: 0.15, stroke: 'none' }),
    softRect(64, 78, 34, 17, PAL.frame, { rx: 2, shadowOpacity: 0.12 }),
    el('rect', { x: 68, y: 78, width: 10, height: 17, fill: PAL.frameLight, opacity: 0.45, stroke: 'none' }),
    softRect(34, 63, 96, 15, PAL.sageLight, { rx: 3.5, shadowOpacity: 0.14, rim: true }),
    softRect(38, 57, 20, 7, PAL.cream, { rx: 3.5, shadowOpacity: 0.08 }),
    el('rect', { x: 62, y: 66, width: 62, height: 9, rx: 2, fill: PAL.sageSoft, stroke: 'none' }),
  );

  // Vital-signs monitor cabinet on right (low y=56..95, far below the top-right Lv.x tag)
  append(
    svg,
    el('ellipse', { cx: 154, cy: 96, rx: 14, ry: 2.2, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    softRect(138, 58, 30, 37, PAL.cream, { rx: 2.5, shadowOpacity: 0.14, rim: true }),
    el('rect', { x: 142, y: 62, width: 22, height: 12, rx: 1.8, fill: PAL.frame, stroke: 'none' }),
    el('path', { d: 'M144 68.5h4.5l2.5-4.5 2.5 6.5 2.5-2h5', fill: 'none', stroke: lv >= 3 ? PAL.goldBright : PAL.mintBright, 'stroke-width': 1, opacity: 0.9 }),
    el('line', { x1: 138, y1: 79, x2: 168, y2: 79, stroke: PAL.steelDark, 'stroke-width': 0.8, opacity: 0.3 }),
    el('rect', { x: 148, y: 85, width: 10, height: 2.2, rx: 1, fill: PAL.steel, stroke: 'none' }),
  );
}

function drawPrOfficeInterior(svg, lv) {
  // Soft corkboard with layered pastel sticky notes (borderless)
  append(
    svg,
    softRect(12, 24, 52, 28, '#DFC49E', { rx: 2.5, shadowOpacity: 0.1 }),
    softRect(17, 29, 11, 9, PAL.goldSoft, { rx: 1, dx: 0.8, dy: 1, shadowOpacity: 0.1 }),
    softRect(32, 29, 11, 9, PAL.coralSoft, { rx: 1, dx: 0.8, dy: 1, shadowOpacity: 0.1 }),
    softRect(47, 30, 11, 9, PAL.sageSoft, { rx: 1, dx: 0.8, dy: 1, shadowOpacity: 0.1 }),
    softRect(24, 41, 15, 8, PAL.cream, { rx: 1, dx: 0.8, dy: 1, shadowOpacity: 0.1 }),
  );

  if (lv >= 2) {
    // Wall trend chart
    append(
      svg,
      softRect(74, 24, 34, 17, PAL.cream, { rx: 2, shadowOpacity: 0.1 }),
      el('path', { d: 'M79 36l6-6 6 3 11-7', fill: 'none', stroke: PAL.coral, 'stroke-width': 1, 'stroke-linecap': 'round' }),
    );
  }
  if (lv >= 3) {
    drawBorderlessChandelier(svg, 90);
  }

  // Ergonomic swivel chair behind/beside desk
  append(
    svg,
    el('rect', { x: 40, y: 80, width: 2.6, height: 15, fill: PAL.steelDark, stroke: 'none' }),
    el('rect', { x: 32, y: 93, width: 18, height: 2.5, rx: 1.2, fill: PAL.steelDark, stroke: 'none' }),
    softRect(31, 61, 18, 16, PAL.sage, { rx: 4, shadowOpacity: 0.1 }),
    softRect(30, 75, 22, 6, PAL.sageLight, { rx: 2.5, shadowOpacity: 0.1 }),
  );

  // Slender-legged studio desk + widescreen growth monitor
  append(
    svg,
    el('ellipse', { cx: 74, cy: 96, rx: 46, ry: 2.8, fill: PAL.shadow, opacity: 0.13, stroke: 'none' }),
    // Slender wooden legs
    el('rect', { x: 30, y: 74, width: 4.5, height: 22, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
    el('rect', { x: 112, y: 74, width: 4.5, height: 22, rx: 1, fill: PAL.woodDark, stroke: 'none' }),
    // Desk tabletop
    softRect(26, 70, 94, 6, PAL.woodLight, { rx: 2, shadowOpacity: 0.12, rim: true }),
    // Widescreen monitor showing rising growth curve
    el('rect', { x: 70, y: 66, width: 8, height: 4.5, fill: PAL.steel, stroke: 'none' }),
    softRect(54, 46, 40, 21, PAL.frame, { rx: 2.5, shadowOpacity: 0.14 }),
    el('rect', { x: 57, y: 49, width: 34, height: 15, rx: 1.2, fill: '#E8F4F0', stroke: 'none' }),
    el('path', { d: 'M61 60l7-6 6 2.5 11-6.5', fill: 'none', stroke: PAL.sage, 'stroke-width': 1, 'stroke-linecap': 'round' }),
  );

  // Tall studio ring light on slim tripod
  append(
    svg,
    el('ellipse', { cx: 148, cy: 96, rx: 13, ry: 2, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    el('rect', { x: 146.8, y: 60, width: 2.4, height: 34, fill: PAL.steelDark, stroke: 'none' }),
    el('path', { d: 'M148 80l-12 15h2.8l9.2-11.5z M148 80l12 15h-2.8l-9.2-11.5z', fill: PAL.steelDark, stroke: 'none' }),
    el('circle', { cx: 148, cy: 48, r: 14, fill: PAL.goldBright, opacity: lv >= 2 ? 0.2 : 0.1, stroke: 'none' }),
    // Ring light as filled borderless donuts (evenodd), no stroked outline
    el('path', { d: 'M134.5 48a13.5 13.5 0 1 0 27 0a13.5 13.5 0 1 0 -27 0z M138.5 48a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0z', fill: PAL.frame, 'fill-rule': 'evenodd', stroke: 'none' }),
    el('path', { d: 'M135.6 48a12.4 12.4 0 1 0 24.8 0a12.4 12.4 0 1 0 -24.8 0z M137.4 48a10.6 10.6 0 1 0 21.2 0a10.6 10.6 0 1 0 -21.2 0z', fill: lv >= 2 ? PAL.goldBright : PAL.cream, 'fill-rule': 'evenodd', stroke: 'none' }),
  );
}

function drawPhotoStudioInterior(svg, lv) {
  // Pleated seamless backdrop curtain with soft vertical fold shading
  append(
    svg,
    softRect(42, 20, 96, 68, PAL.cream, { rx: 1.5, shadowOpacity: 0.1 }),
  );
  for (let x = 48; x < 134; x += 14) {
    svg.appendChild(el('rect', {
      x,
      y: 20,
      width: 6.5,
      height: 68,
      fill: lv >= 3 ? PAL.goldSoft : PAL.sageSoft,
      opacity: 0.72,
      stroke: 'none',
    }));
  }

  // Dual angled studio softbox diffusers with translucent light beams
  for (const [lx, tilt, beam] of [
    [20, 14, '24,36 72,56 72,88 22,52'],
    [160, -14, '156,36 108,56 108,88 158,52'],
  ]) {
    append(
      svg,
      el('polygon', { points: beam, fill: '#FFF9DF', opacity: 0.18, stroke: 'none' }),
      el('rect', { x: lx - 1.2, y: 42, width: 2.4, height: 52, fill: PAL.steelDark, stroke: 'none' }),
      el('path', { d: `M${lx} 82l-8 13h2.4l5.6-9.5z M${lx} 82l8 13h-2.4l-5.6-9.5z`, fill: PAL.steelDark, stroke: 'none' }),
      append(
        el('g', { transform: `rotate(${tilt} ${lx} 36)` }),
        softRect(lx - 8, 28, 16, 16, PAL.frame, { rx: 2, shadowOpacity: 0.12 }),
        el('rect', { x: lx - 6, y: 30, width: 12, height: 12, rx: 1.2, fill: lv >= 2 ? PAL.goldBright : PAL.cream, stroke: 'none' }),
      ),
    );
  }

  if (lv >= 3) {
    drawBorderlessChandelier(svg, 90);
  }

  // Sleek DSLR camera on slim tripod
  append(
    svg,
    el('ellipse', { cx: 90, cy: 96, rx: 14, ry: 2.2, fill: PAL.shadow, opacity: 0.12, stroke: 'none' }),
    el('rect', { x: 88.8, y: 70, width: 2.4, height: 24, fill: PAL.steelDark, stroke: 'none' }),
    el('path', { d: 'M90 76l-11 19h2.6l8.4-14.5z M90 76l11 19h-2.6l-8.4-14.5z', fill: PAL.steelDark, stroke: 'none' }),
    softRect(78, 57, 24, 14, PAL.frame, { rx: 3, shadowOpacity: 0.14 }),
    el('rect', { x: 85, y: 54.5, width: 10, height: 3.5, rx: 1, fill: PAL.frameLight, stroke: 'none' }),
    el('circle', { cx: 90, cy: 64, r: 4.8, fill: PAL.steelLight, stroke: 'none' }),
    el('circle', { cx: 90, cy: 64, r: 2.8, fill: PAL.sage, stroke: 'none' }),
    el('circle', { cx: 88.8, cy: 62.8, r: 1, fill: PAL.cream, stroke: 'none' }),
  );
}

function drawStairsInterior(svg) {
  for (let i = 0; i < 6; i += 1) {
    const sx = 24 + i * 22;
    const sy = 80 - i * 10;
    svg.appendChild(el('rect', {
      x: sx,
      y: sy,
      width: 24,
      height: 92 - sy,
      fill: i % 2 === 0 ? PAL.woodLight : '#CE9066',
      stroke: 'none',
    }));
    svg.appendChild(el('rect', {
      x: sx,
      y: sy,
      width: 24,
      height: 2.6,
      fill: PAL.creamWarm,
      opacity: 0.75,
      stroke: 'none',
    }));
  }
  append(
    svg,
    el('polygon', { points: '21,63 151,17 153,19.6 23,65.6', fill: PAL.frame, stroke: 'none' }),
    softRect(16, 24, 34, 18, PAL.sageDark, { rx: 3, shadowOpacity: 0.12 }),
    el('text', { x: 33, y: 37, 'text-anchor': 'middle', fill: PAL.cream, 'font-size': 11, 'font-weight': 800 }, 'F2'),
  );
}
