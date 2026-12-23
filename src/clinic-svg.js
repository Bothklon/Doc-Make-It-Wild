/**
 * Static 2D Papercut Clinic Building & Room Interior SVGs (v0.1.2)
 * Pure createElementNS + textContent flat vector layers (no filters, no animation loops, no emojis).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const PAL = Object.freeze({
  ink: '#2A231E',
  inkSoft: '#5A4D43',
  skyTop: '#CBE3E8',
  skyMid: '#E3EFF0',
  skyBot: '#F7EFE0',
  farA: '#B8CDD2',
  farB: '#A6BEC4',
  farWin: '#EEF6F7',
  cloud: '#FFFDF8',
  shadow: '#382F28',
  sage: '#4A7C6F',
  sageDark: '#2C5047',
  sageSoft: '#D5E6DE',
  coral: '#E07A5F',
  coralDark: '#A94B34',
  coralSoft: '#FBE6DF',
  gold: '#F2C14E',
  goldDark: '#B6841A',
  goldSoft: '#FDF3DA',
  cream: '#FFFDF8',
  wallWarm: '#FFF6E8',
  wallMint: '#EAF4EF',
  wallBlue: '#EAF2F6',
  wallLav: '#F3EDF6',
  kraft: '#E9D7BC',
  kraftDark: '#C9B393',
  wood: '#B86E4B',
  woodLight: '#D99B72',
  leafDark: '#3E8E7E',
  leafLight: '#72B59A',
  sidewalk: '#D9CFBA',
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

/**
 * Clinic Roof + Apgujeong Pastel Sky + Rival Skyline + Clouds + Signboard + Eaves Fairy Lights
 * viewBox="0 0 360 102"
 */
export function createClinicRoofSvg({ floorNum = 1, lightsUnlocked = false, xmasCount = 0 } = {}) {
  const svg = el('svg', {
    class: 'clinic-roof-svg',
    viewBox: '0 0 360 102',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': `หลังคาคลินิกอัพกูจอง ชั้น ${floorNum}`,
  });

  // 1. Pastel sky bands (flat papercut horizon, no gradient filter needed)
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 360, height: 102, fill: PAL.skyTop }),
    el('rect', { x: 0, y: 34, width: 360, height: 34, fill: PAL.skyMid }),
    el('rect', { x: 0, y: 64, width: 360, height: 38, fill: PAL.skyBot }),
  );

  // 2. Distant Apgujeong rival clinic silhouettes (two-tone .far style)
  const skyline = el('g', { class: 'clinic-far-skyline' });
  const towers = [
    { x: 4, w: 38, h: 60, c: PAL.farA },
    { x: 38, w: 34, h: 74, c: PAL.farB },
    { x: 76, w: 28, h: 52, c: PAL.farA },
    { x: 256, w: 30, h: 54, c: PAL.farA },
    { x: 284, w: 38, h: 76, c: PAL.farB },
    { x: 320, w: 38, h: 62, c: PAL.farA },
  ];
  let winPath = '';
  for (const t of towers) {
    const ty = 84 - t.h;
    skyline.appendChild(el('rect', { x: t.x, y: ty, width: t.w, height: t.h + 18, fill: t.c }));
    for (let ry = ty + 8; ry < 68; ry += 11) {
      for (let rx = t.x + 6; rx < t.x + t.w - 8; rx += 10) {
        winPath += `M${rx} ${ry}h5v6h-5z`;
      }
    }
  }
  skyline.appendChild(el('path', { d: winPath, fill: PAL.farWin, opacity: 0.72 }));
  svg.appendChild(skyline);

  // 3. Flat cut-paper clouds
  const clouds = [
    { x: 18, y: 24, s: 0.56 },
    { x: 286, y: 22, s: 0.62 },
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

  // 4. Rooftop parapet + compact potted plants on roof corners
  append(
    svg,
    paperRect(10, 56, 340, 12, PAL.sageDark, { rx: 3, strokeWidth: 1.4 }),
    el('rect', { x: 14, y: 58, width: 332, height: 2.5, fill: PAL.sageSoft, opacity: 0.4 }),
  );

  // Left & right mini rooftop planters
  for (const px of [28, 332]) {
    const pg = el('g');
    pg.appendChild(el('path', { d: `M${px - 6} 48h12l-2 8h-8z`, fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1 }));
    pg.appendChild(el('circle', { cx: px - 4, cy: 43, r: 5.5, fill: PAL.leafDark }));
    pg.appendChild(el('circle', { cx: px + 4, cy: 44, r: 5, fill: PAL.leafDark }));
    pg.appendChild(el('circle', { cx: px, cy: 39, r: 6, fill: PAL.leafLight }));
    svg.appendChild(pg);
  }

  // 5. Elevated Clinic Signboard: "คลินิกอัพกูจอง · ชั้น X"
  const signG = el('g', { class: 'clinic-signboard' });
  // Support poles
  append(
    signG,
    el('rect', { x: 102, y: 44, width: 4, height: 14, fill: PAL.sageDark }),
    el('rect', { x: 254, y: 44, width: 4, height: 14, fill: PAL.sageDark }),
    paperRect(66, 12, 228, 34, PAL.sageDark, { rx: 7, strokeWidth: 1.6 }),
    el('rect', { x: 71, y: 16, width: 218, height: 26, rx: 4, fill: PAL.cream, stroke: PAL.gold, 'stroke-width': 1.5 }),
    // Medical beauty cross mark on left of sign
    el('circle', { cx: 88, cy: 29, r: 8, fill: PAL.coralSoft, stroke: PAL.coralDark, 'stroke-width': 1 }),
    el('path', { d: 'M88 24.5v9M83.5 29h9', stroke: PAL.coralDark, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
    el('text', {
      x: 186,
      y: 33.5,
      'text-anchor': 'middle',
      fill: PAL.sageDark,
      'font-size': 13.5,
      'font-weight': 800,
    }, `คลินิกอัพกูจอง · ชั้น ${floorNum}`),
  );
  svg.appendChild(signG);

  // 6. Clinic Striped Awning (กันสาดคลินิก)
  const awning = el('g', { class: 'clinic-awning' });
  const stripeW = 22;
  for (let i = 0; i < 16; i += 1) {
    const sx = 4 + i * stripeW;
    const isCoral = i % 2 === 0;
    awning.appendChild(el('path', {
      d: `M${sx} 66h${stripeW}v14a11 7 0 0 1-${stripeW} 0z`,
      fill: isCoral ? PAL.coral : PAL.cream,
      stroke: PAL.ink,
      'stroke-width': 1.1,
    }));
  }
  // Upper awning trim
  awning.appendChild(el('rect', { x: 4, y: 64, width: 352, height: 4, rx: 1, fill: PAL.sageDark }));
  svg.appendChild(awning);

  // 7. Miniature Christmas Fairy Lights under the eaves
  const isFullLit = Boolean(lightsUnlocked) || xmasCount >= 3;
  const lightsG = el('g', {
    class: `clinic-eaves-lights ${isFullLit ? 'full-lit' : 'dim-lit'}`,
    'data-lights-lit': isFullLit ? 'true' : 'false',
  });
  // Swag wire
  lightsG.appendChild(el('path', {
    d: 'M12 85 Q60 95 108 85 Q180 96 252 85 Q300 95 348 85',
    fill: 'none',
    stroke: PAL.ink,
    'stroke-width': 1.4,
  }));

  const bulbColors = [PAL.coral, PAL.gold, PAL.leafLight, PAL.coral, PAL.gold, PAL.leafLight, PAL.coral, PAL.gold, PAL.leafLight, PAL.coral, PAL.gold];
  const bulbPts = [
    [24, 88], [56, 91], [88, 88], [122, 88], [152, 91], [180, 92],
    [208, 91], [238, 88], [272, 88], [304, 91], [336, 88],
  ];
  bulbPts.forEach(([bx, by], idx) => {
    const col = bulbColors[idx % bulbColors.length];
    if (isFullLit) {
      lightsG.appendChild(el('circle', {
        cx: bx,
        cy: by + 2,
        r: 6.5,
        fill: PAL.goldSoft,
        opacity: 0.85,
      }));
    }
    lightsG.appendChild(el('rect', { x: bx - 1.5, y: by - 2.5, width: 3, height: 2.5, fill: PAL.sageDark }));
    lightsG.appendChild(el('circle', {
      cx: bx,
      cy: by + 2,
      r: isFullLit ? 3.8 : 2.9,
      fill: isFullLit ? col : '#D8CEBC',
      stroke: PAL.ink,
      'stroke-width': 1,
      opacity: isFullLit ? 1 : 0.72,
    }));
    if (isFullLit) {
      lightsG.appendChild(el('circle', { cx: bx - 1, cy: by + 1, r: 1, fill: PAL.cream }));
    }
  });
  svg.appendChild(lightsG);

  return svg;
}

/**
 * Compact Sidewalk + Dashed Yellow Asphalt Street + 2 Potted Mini Christmas Trees
 * viewBox="0 0 360 44"
 */
export function createClinicStreetSvg({ lightsUnlocked = false } = {}) {
  const svg = el('svg', {
    class: 'clinic-street-svg',
    viewBox: '0 0 360 44',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': 'ฟุตบาทและถนนหน้าคลินิก',
  });

  // Sidewalk
  append(
    svg,
    el('rect', { x: 0, y: 0, width: 360, height: 18, fill: PAL.sidewalk }),
    el('rect', { x: 0, y: 0, width: 360, height: 2, fill: PAL.shadow, opacity: 0.18 }),
    el('path', { d: 'M45 0v16M105 0v16M165 0v16M225 0v16M285 0v16M335 0v16', stroke: PAL.sidewalkLine, 'stroke-width': 1 }),
    el('rect', { x: 0, y: 15, width: 360, height: 3, fill: PAL.curb }),
  );

  // Asphalt road + yellow dashed centerline (Full House DNA)
  append(
    svg,
    el('rect', { x: 0, y: 18, width: 360, height: 22, fill: PAL.asphalt }),
    el('path', {
      d: 'M8 29h344',
      fill: 'none',
      stroke: PAL.gold,
      'stroke-width': 2.5,
      'stroke-dasharray': '22 14',
      opacity: 0.85,
    }),
    el('rect', { x: 0, y: 40, width: 360, height: 4, fill: PAL.verge }),
  );

  // Two compact potted Christmas trees on the sidewalk
  for (const tx of [24, 336]) {
    const tg = el('g');
    // Ground shadow
    tg.appendChild(el('ellipse', { cx: tx + 1, cy: 15.5, rx: 9, ry: 2, fill: PAL.shadow, opacity: 0.2 }));
    // Terracotta pot
    tg.appendChild(el('path', {
      d: `M${tx - 5} 10h10l-1.5 5.5h-7z`,
      fill: PAL.coral,
      stroke: PAL.ink,
      'stroke-width': 0.9,
    }));
    // Layered flat Christmas tree triangles
    tg.appendChild(el('path', {
      d: `M${tx} 1.5l8 9h-16z`,
      fill: PAL.leafDark,
      stroke: PAL.ink,
      'stroke-width': 0.9,
      'stroke-linejoin': 'round',
    }));
    tg.appendChild(el('path', {
      d: `M${tx} 0.5l5.5 6h-11z`,
      fill: PAL.leafLight,
    }));
    // Star topper & tiny ornaments
    tg.appendChild(el('circle', {
      cx: tx,
      cy: 1.5,
      r: lightsUnlocked ? 2.1 : 1.5,
      fill: PAL.gold,
      stroke: PAL.ink,
      'stroke-width': 0.6,
    }));
    if (lightsUnlocked) {
      tg.appendChild(el('circle', { cx: tx - 2.5, cy: 7.5, r: 1.2, fill: PAL.coral }));
      tg.appendChild(el('circle', { cx: tx + 2.5, cy: 8, r: 1.2, fill: PAL.goldSoft }));
    }
    svg.appendChild(tg);
  }

  return svg;
}

/**
 * Room Interior Flat 2D Papercut Illustration (viewBox="0 0 160 72")
 * Covers: counter, inject_room, incision_room, surgery_room, pr_office, photo_studio, stairs_f2
 */
export function createRoomInteriorSvg(roomType, level = 1, opts = {}) {
  const lv = Math.max(1, Math.min(3, Number(level) || 1));
  const svg = el('svg', {
    class: 'room-interior-svg',
    viewBox: '0 0 160 72',
    'aria-hidden': 'true',
  });

  // Base wall & floor strip by room type
  const wallColor = {
    counter: PAL.wallWarm,
    inject_room: PAL.wallMint,
    incision_room: PAL.wallBlue,
    surgery_room: '#E5EFF2',
    pr_office: PAL.wallLav,
    photo_studio: '#F6F2EA',
    stairs_f2: '#F2E8D6',
  }[roomType] || PAL.wallWarm;

  append(
    svg,
    el('rect', { x: 0, y: 0, width: 160, height: 72, rx: 6, fill: wallColor }),
    // Soft upper wall shadow (cutout cavity feel)
    el('rect', { x: 0, y: 0, width: 160, height: 7, fill: PAL.shadow, opacity: 0.08 }),
    // Wainscoting / baseboard
    el('rect', { x: 0, y: 54, width: 160, height: 18, fill: '#E7DAC5' }),
    el('line', { x1: 0, y1: 54, x2: 160, y2: 54, stroke: '#C8B59B', 'stroke-width': 1.2 }),
  );

  // Lv.3 Gold VIP top trim accent
  if (lv >= 3) {
    append(
      svg,
      el('rect', { x: 3, y: 3, width: 154, height: 66, rx: 4, fill: 'none', stroke: PAL.gold, 'stroke-width': 2.2 }),
      el('circle', { cx: 148, cy: 11, r: 4, fill: PAL.gold, stroke: PAL.ink, 'stroke-width': 0.9 }),
    );
  }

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

  return svg;
}

function drawCounterInterior(svg, lv, opts) {
  const hasQueue = opts.hasQueue !== false;

  // Back wall clinic frame / logo plaque
  append(
    svg,
    paperRect(48, 10, 56, 18, PAL.cream, { rx: 3, strokeWidth: 1 }),
    el('circle', { cx: 60, cy: 19, r: 4.5, fill: PAL.coralSoft }),
    el('path', { d: 'M60 16.5v5M57.5 19h5', stroke: PAL.coralDark, 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
    el('rect', { x: 69, y: 16, width: 28, height: 3, rx: 1.5, fill: PAL.sage }),
    el('rect', { x: 69, y: 21, width: 20, height: 2.5, rx: 1, fill: PAL.kraftDark }),
  );

  // Owner silhouette behind counter
  append(
    svg,
    el('circle', { cx: 74, cy: 32, r: 6.5, fill: '#F4C9A8', stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('path', { d: 'M67.5 31q1-7 6.5-6.5t6.5 6.5q-3-3-6.5-3t-6.5 3z', fill: PAL.ink }),
    el('path', { d: 'M64 46c0-5 4.5-8 10-8s10 3 10 8z', fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('path', { d: 'M72 39l2 5 2-5', fill: 'none', stroke: PAL.sage, 'stroke-width': 1.3 }),
  );

  // Reception desk
  append(
    svg,
    paperRect(40, 42, 74, 22, PAL.sage, { rx: 3, strokeWidth: 1.3 }),
    el('rect', { x: 37, y: 39, width: 80, height: 5, rx: 2, fill: PAL.woodLight, stroke: PAL.ink, 'stroke-width': 1.1 }),
    el('rect', { x: 50, y: 49, width: 54, height: 8, rx: 2, fill: PAL.sageSoft, opacity: 0.7 }),
    // Tablet & clipboard on desk
    el('path', { d: 'M89 39l3-9h10l-3 9z', fill: PAL.asphalt, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 46, y: 35.5, width: 12, height: 3.5, rx: 1, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
  );

  // Mini potted plant on left
  append(
    svg,
    el('path', { d: 'M14 51h12l-2 11h-8z', fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1 }),
    el('circle', { cx: 16, cy: 46, r: 5.5, fill: PAL.leafDark }),
    el('circle', { cx: 24, cy: 47, r: 5, fill: PAL.leafDark }),
    el('circle', { cx: 20, cy: 41, r: 6, fill: PAL.leafLight }),
  );

  // Waiting client silhouette on right when queue exists
  if (hasQueue) {
    append(
      svg,
      el('circle', { cx: 136, cy: 31, r: 6, fill: '#F7D3B5', stroke: PAL.ink, 'stroke-width': 1.1 }),
      el('path', { d: 'M130 31q1-7.5 6-7t6 7v6h-2v-5q-4-2-8 0v5h-2z', fill: '#5B3E31' }),
      el('path', { d: 'M127 62v-15c0-5 4-8 9-8s9 3 9 8v15z', fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 1.1 }),
      // Speech bubble dot
      el('rect', { x: 119, y: 15, width: 16, height: 10, rx: 4, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
      el('circle', { cx: 124, cy: 20, r: 1.2, fill: PAL.coralDark }),
      el('circle', { cx: 127.5, cy: 20, r: 1.2, fill: PAL.coralDark }),
      el('circle', { cx: 131, cy: 20, r: 1.2, fill: PAL.coralDark }),
    );
  }

  if (lv >= 2) {
    // Wall certificate / warm sconce
    append(
      svg,
      paperRect(114, 12, 16, 12, PAL.goldSoft, { rx: 2, strokeWidth: 0.9, shadow: false }),
      el('line', { x1: 117, y1: 16, x2: 127, y2: 16, stroke: PAL.goldDark, 'stroke-width': 1.2 }),
    );
  }
}

function drawInjectRoomInterior(svg, lv) {
  // Overhead round clinic lamp
  append(
    svg,
    el('line', { x1: 68, y1: 0, x2: 68, y2: 14, stroke: PAL.ink, 'stroke-width': 2 }),
    el('ellipse', { cx: 68, cy: 17, rx: 14, ry: 5, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('ellipse', { cx: 68, cy: 18, rx: 9, ry: 2.5, fill: lv >= 3 ? PAL.gold : '#FFF3C4' }),
  );

  // Treatment recliner chair
  append(
    svg,
    el('rect', { x: 54, y: 54, width: 22, height: 8, rx: 2, fill: PAL.sageDark }),
    paperRect(32, 34, 62, 16, PAL.sage, { rx: 6, strokeWidth: 1.2 }),
    el('path', { d: 'M32 42l-10-14 9-5 12 16z', fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('rect', { x: 24, y: 24, width: 10, height: 6, rx: 3, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
  );

  // Vial trolley cart
  append(
    svg,
    paperRect(106, 36, 30, 24, PAL.cream, { rx: 3, strokeWidth: 1.2 }),
    el('line', { x1: 106, y1: 48, x2: 136, y2: 48, stroke: PAL.ink, 'stroke-width': 1 }),
    // Mini ampoules/vials on top
    el('rect', { x: 110, y: 29, width: 5, height: 7, rx: 1, fill: PAL.coral, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('rect', { x: 118, y: 27, width: 5, height: 9, rx: 1, fill: PAL.gold, stroke: PAL.ink, 'stroke-width': 0.9 }),
    el('rect', { x: 126, y: 30, width: 5, height: 6, rx: 1, fill: PAL.leafLight, stroke: PAL.ink, 'stroke-width': 0.9 }),
    // Wheels
    el('circle', { cx: 112, cy: 62, r: 2.5, fill: PAL.ink }),
    el('circle', { cx: 130, cy: 62, r: 2.5, fill: PAL.ink }),
  );

  // Lv.2+ Wall shelf & skin monitor
  if (lv >= 2) {
    append(
      svg,
      paperRect(108, 10, 34, 14, PAL.asphalt, { rx: 2.5, strokeWidth: 1 }),
      el('path', { d: 'M112 18l5-4 5 3 6-5 6 4', fill: 'none', stroke: PAL.leafLight, 'stroke-width': 1.4 }),
      el('rect', { x: 10, y: 16, width: 26, height: 4, rx: 1, fill: PAL.woodLight, stroke: PAL.ink, 'stroke-width': 0.9 }),
      el('rect', { x: 13, y: 10, width: 5, height: 6, fill: PAL.coralSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
      el('rect', { x: 21, y: 11, width: 6, height: 5, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.8 }),
    );
  }
}

function drawIncisionRoomInterior(svg, lv) {
  // Curved procedure lamp
  append(
    svg,
    el('path', { d: 'M24 58V18Q24 8 44 12', fill: 'none', stroke: PAL.sageDark, 'stroke-width': 2.5 }),
    el('path', { d: 'M38 10h18l-3 8h-12z', fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('rect', { x: 42, y: 18, width: 10, height: 2.5, fill: PAL.gold }),
  );

  // Flat procedure bed
  append(
    svg,
    el('rect', { x: 42, y: 46, width: 5, height: 16, fill: PAL.inkSoft }),
    el('rect', { x: 100, y: 46, width: 5, height: 16, fill: PAL.inkSoft }),
    paperRect(34, 36, 78, 12, PAL.cream, { rx: 3, strokeWidth: 1.2 }),
    el('rect', { x: 38, y: 31, width: 16, height: 6, rx: 3, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 64, y: 36, width: 42, height: 12, rx: 2, fill: PAL.sage, opacity: 0.85 }),
  );

  // Paper instrument tray on stand
  append(
    svg,
    el('line', { x1: 132, y1: 38, x2: 132, y2: 62, stroke: PAL.ink, 'stroke-width': 2 }),
    el('line', { x1: 124, y1: 62, x2: 140, y2: 62, stroke: PAL.ink, 'stroke-width': 2 }),
    paperRect(118, 32, 28, 7, PAL.kraft, { rx: 2, strokeWidth: 1.1 }),
    el('line', { x1: 122, y1: 34.5, x2: 132, y2: 34.5, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('line', { x1: 135, y1: 34.5, x2: 142, y2: 34.5, stroke: PAL.coralDark, 'stroke-width': 1.2 }),
  );

  if (lv >= 2) {
    append(
      svg,
      paperRect(84, 10, 32, 16, PAL.cream, { rx: 2.5, strokeWidth: 1 }),
      el('path', { d: 'M90 18h20M95 14v8M105 14v8', stroke: PAL.sage, 'stroke-width': 1.2 }),
    );
  }
}

function drawSurgeryRoomInterior(svg, lv) {
  // Overhead circular surgical light
  append(
    svg,
    el('line', { x1: 78, y1: 0, x2: 78, y2: 10, stroke: PAL.ink, 'stroke-width': 2.2 }),
    el('ellipse', { cx: 78, cy: 15, rx: 20, ry: 6, fill: PAL.sageDark, stroke: PAL.ink, 'stroke-width': 1.2 }),
    el('ellipse', { cx: 78, cy: 16, rx: 14, ry: 3.5, fill: '#FFF6D6' }),
    el('circle', { cx: 72, cy: 16, r: 1.5, fill: PAL.gold }),
    el('circle', { cx: 78, cy: 16, r: 1.5, fill: PAL.gold }),
    el('circle', { cx: 84, cy: 16, r: 1.5, fill: PAL.gold }),
  );

  // Large surgical operating bed
  append(
    svg,
    el('rect', { x: 64, y: 48, width: 26, height: 14, rx: 2, fill: PAL.sageDark }),
    paperRect(30, 35, 92, 14, '#7BA594', { rx: 4, strokeWidth: 1.3 }),
    el('rect', { x: 34, y: 30, width: 18, height: 6, rx: 3, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 1 }),
    el('rect', { x: 56, y: 38, width: 58, height: 8, rx: 2, fill: PAL.sageSoft }),
  );

  // Side medical cabinet
  append(
    svg,
    paperRect(128, 28, 24, 34, PAL.cream, { rx: 2.5, strokeWidth: 1.2 }),
    el('rect', { x: 132, y: 32, width: 16, height: 10, rx: 1.5, fill: PAL.asphalt }),
    el('path', { d: 'M134 38h4l2-4 2 6 2-2h2', fill: 'none', stroke: PAL.gold, 'stroke-width': 1.2 }),
    el('line', { x1: 128, y1: 47, x2: 152, y2: 47, stroke: PAL.ink, 'stroke-width': 1 }),
    el('circle', { cx: 140, cy: 54, r: 1.6, fill: PAL.sageDark }),
  );

  if (lv >= 2) {
    append(
      svg,
      el('line', { x1: 16, y1: 18, x2: 16, y2: 62, stroke: PAL.inkSoft, 'stroke-width': 1.8 }),
      el('rect', { x: 11, y: 20, width: 10, height: 12, rx: 3, fill: PAL.wallBlue, stroke: PAL.ink, 'stroke-width': 1 }),
    );
  }
}

function drawPrOfficeInterior(svg, lv) {
  // Post-it board on wall
  append(
    svg,
    paperRect(14, 10, 44, 24, PAL.kraft, { rx: 3, strokeWidth: 1.1 }),
    el('rect', { x: 18, y: 14, width: 9, height: 8, fill: PAL.goldSoft, stroke: PAL.ink, 'stroke-width': 0.7 }),
    el('rect', { x: 30, y: 14, width: 9, height: 8, fill: PAL.coralSoft, stroke: PAL.ink, 'stroke-width': 0.7 }),
    el('rect', { x: 42, y: 15, width: 10, height: 8, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 0.7 }),
    el('rect', { x: 23, y: 24, width: 11, height: 7, fill: PAL.cream, stroke: PAL.ink, 'stroke-width': 0.7 }),
  );

  // Desk & computer monitor
  append(
    svg,
    paperRect(26, 44, 82, 18, PAL.woodLight, { rx: 2.5, strokeWidth: 1.2 }),
    paperRect(48, 26, 32, 18, PAL.asphalt, { rx: 2.5, strokeWidth: 1.2 }),
    el('rect', { x: 52, y: 30, width: 24, height: 10, rx: 1, fill: PAL.sageSoft }),
    el('rect', { x: 61, y: 44, width: 6, height: 3, fill: PAL.ink }),
  );

  // Ring light on tripod
  append(
    svg,
    el('line', { x1: 132, y1: 32, x2: 132, y2: 62, stroke: PAL.ink, 'stroke-width': 2 }),
    el('line', { x1: 122, y1: 62, x2: 132, y2: 52, stroke: PAL.ink, 'stroke-width': 1.6 }),
    el('line', { x1: 142, y1: 62, x2: 132, y2: 52, stroke: PAL.ink, 'stroke-width': 1.6 }),
    el('circle', { cx: 132, cy: 22, r: 10, fill: 'none', stroke: PAL.ink, 'stroke-width': 4 }),
    el('circle', { cx: 132, cy: 22, r: 10, fill: 'none', stroke: lv >= 2 ? PAL.goldSoft : PAL.cream, 'stroke-width': 2.2 }),
  );
}

function drawPhotoStudioInterior(svg, lv) {
  // Striped backdrop curtain
  append(
    svg,
    paperRect(38, 8, 84, 46, PAL.cream, { rx: 2, strokeWidth: 1.1 }),
  );
  for (let x = 44; x < 118; x += 12) {
    svg.appendChild(el('rect', { x, y: 9, width: 5, height: 44, fill: PAL.sageSoft, opacity: 0.85 }));
  }

  // Two studio softbox lights (left & right)
  for (const [lx, tilt] of [[18, 12], [142, -12]]) {
    append(
      svg,
      el('line', { x1: lx, y1: 24, x2: lx, y2: 62, stroke: PAL.ink, 'stroke-width': 2 }),
      el('line', { x1: lx - 7, y1: 62, x2: lx, y2: 54, stroke: PAL.ink, 'stroke-width': 1.5 }),
      el('line', { x1: lx + 7, y1: 62, x2: lx, y2: 54, stroke: PAL.ink, 'stroke-width': 1.5 }),
      el('rect', {
        x: lx - 7,
        y: 12,
        width: 14,
        height: 14,
        rx: 2,
        fill: lv >= 2 ? PAL.goldSoft : PAL.cream,
        stroke: PAL.ink,
        'stroke-width': 1.2,
        transform: `rotate(${tilt} ${lx} 19)`,
      }),
    );
  }

  // Camera on tripod in center
  append(
    svg,
    el('line', { x1: 80, y1: 44, x2: 80, y2: 62, stroke: PAL.ink, 'stroke-width': 2 }),
    el('line', { x1: 71, y1: 62, x2: 80, y2: 48, stroke: PAL.ink, 'stroke-width': 1.6 }),
    el('line', { x1: 89, y1: 62, x2: 80, y2: 48, stroke: PAL.ink, 'stroke-width': 1.6 }),
    paperRect(70, 34, 20, 12, PAL.asphalt, { rx: 2.5, strokeWidth: 1.1 }),
    el('circle', { cx: 80, cy: 40, r: 4, fill: PAL.sageSoft, stroke: PAL.ink, 'stroke-width': 1 }),
  );
}

function drawStairsInterior(svg) {
  // Paper staircase leading to F2
  for (let i = 0; i < 6; i += 1) {
    const sx = 24 + i * 18;
    const sy = 56 - i * 8;
    svg.appendChild(paperRect(sx, sy, 22, 62 - sy, i % 2 === 0 ? PAL.kraft : PAL.woodLight, { rx: 1, strokeWidth: 1, shadow: false }));
  }
  append(
    svg,
    el('line', { x1: 22, y1: 42, x2: 132, y2: 8, stroke: PAL.sageDark, 'stroke-width': 2.5, 'stroke-linecap': 'round' }),
    paperRect(18, 12, 30, 16, PAL.sageDark, { rx: 3, strokeWidth: 1, shadow: false }),
    el('text', { x: 33, y: 23.5, 'text-anchor': 'middle', fill: PAL.cream, 'font-size': 10, 'font-weight': 800 }, 'F2'),
  );
}
