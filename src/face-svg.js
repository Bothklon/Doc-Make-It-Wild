/**
 * Layered 2D Papercut Character Bust & Before/After Renderer (Doc, Make It Wild! v0.1.5)
 * - Lineless layered cardstock craft inspired by shadowbox papercut busts (zero #000 heavy outlines)
 * - Layer order: soft backdrop -> 2-step cast shadow -> backHair -> neck/chin shadow -> shoulders/outfit
 *   -> ears -> face/cheek contour/sunlit rim/bangs shadow -> features/expressions -> frontHair/sheen
 *   -> accessories/festiveProps -> mode-matched Before/After overlays -> optional consult clue rings
 * - Pure createElementNS + textContent (no SVG filters, no CSS blurs, no emojis, no rAF, no blood)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
let faceUidSeq = 0;

function nextUid(prefix) {
  faceUidSeq += 1;
  return `${prefix}-${faceUidSeq}`;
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

function shadeHex(hex, factor = 0.85) {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#C9A489';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export const SKIN_TONES = Object.freeze({
  fair_pink: ['#FDE4D4', '#E8C2AC'],
  warm_fair: ['#F7D9C4', '#E2B79B'],
  golden: ['#EBC09D', '#D29C76'],
  honey: ['#DDA982', '#C18962'],
  warm_tan: ['#CFA07B', '#B27E5A'],
});

export const EXPRESSIONS = Object.freeze(['neutral', 'happy', 'suspicious', 'annoyed', 'awkward']);

const INK = '#2F2622';
const INK_SOFT = '#4A3D37';
const SHADOW = '#1A2636';
const CREAM = '#FFFDF8';
const GOLD = '#F0BC4A';
const GOLD_LIGHT = '#FFE084';
const CORAL = '#DF745C';
const CORAL_DARK = '#B34F3A';
const SAGE = '#3D7872';

const FACE_PATHS = Object.freeze({
  oval: (cx) => `M${102},${106} C${102},${72} ${122},${62} ${144},${62} C${166},${62} ${186},${72} ${186},${106} L${187 + cx},${126} C${186 + cx},${154} ${166},${173} ${144},${174} C${122},${173} ${102},${154} ${101},${126} Z`,
  soft_round: (cx) => `M${100},${110} C${100},${74} ${120},${63} ${144},${63} C${168},${63} ${188},${74} ${188},${110} L${189 + cx},${128} C${188 + cx},${156} ${169},${172} ${144},${173} C${119},${172} ${100},${156} ${99},${128} Z`,
  soft_square: (cx) => `M${102},${104} C${102},${72} ${122},${63} ${144},${63} C${166},${63} ${186},${72} ${186},${104} L${187 + cx},${142} C${185 + cx},${162} ${166},${173} ${144},${174} C${122},${173} ${103},${162} ${101},${142} Z`,
  slim_v: (cx) => `M${103},${105} C${103},${72} ${123},${62} ${144},${62} C${165},${62} ${185},${72} ${185},${105} L${184 + cx},${128} C${181 + cx},${154} ${161},${172} ${144},${175} C${127},${172} ${107},${154} ${104},${128} Z`,
});

const BACK_HAIR_PATHS = Object.freeze({
  bob: 'M94,102 C86,136 89,166 104,178 L184,178 C199,166 202,136 194,102 C190,66 170,54 144,54 C118,54 98,66 94,102 Z',
  long: 'M92,98 C81,142 80,192 94,220 L194,220 C208,192 207,142 196,98 C191,64 170,52 144,52 C118,52 97,64 92,98 Z',
  wave: 'M92,100 C80,130 88,156 82,182 C79,198 90,214 104,218 L184,218 C198,214 209,198 206,182 C200,156 208,130 196,100 C191,64 170,52 144,52 C118,52 97,64 92,100 Z',
  glam_wave: 'M88,98 C74,132 84,160 76,188 C72,206 86,222 104,224 L184,224 C202,222 216,206 212,188 C204,160 214,132 200,98 C194,60 172,48 144,48 C116,48 94,60 88,98 Z',
  ponytail: 'M96,98 C94,64 116,52 144,52 C172,52 194,64 192,98 L184,114 C196,108 214,126 212,162 C210,180 198,192 188,186 C192,166 190,144 178,130 L104,120 Z',
  bun: 'M122,58 C122,34 166,34 166,58 C160,68 128,68 122,58 Z M96,100 C95,66 116,54 144,54 C172,54 193,66 192,100 L182,126 L106,126 Z',
  fluffy_elder: 'M92,102 C86,120 90,144 102,150 L186,150 C198,144 202,120 196,102 C192,66 172,52 144,52 C116,52 96,66 92,102 Z',
  curly: 'M92,102 C84,114 88,134 98,144 L190,144 C200,134 204,114 196,102 C194,64 172,50 144,50 C116,50 94,64 92,102 Z',
  short_male: 'M98,104 C96,68 118,54 144,54 C170,54 192,68 190,104 L184,118 L104,118 Z',
  sidepart: 'M98,102 C96,68 118,54 144,54 C170,54 192,68 190,102 L184,118 L104,118 Z',
  slick_vip: 'M98,102 C96,66 118,50 144,50 C170,50 192,66 190,102 L184,118 L104,118 Z',
  messy: 'M96,104 C92,66 116,52 144,52 C172,52 196,66 192,104 L184,120 L104,120 Z',
});

const FRONT_HAIR_PATHS = Object.freeze({
  bob: 'M96,112 C94,70 116,52 144,52 C172,52 194,70 192,112 L185,96 C174,80 156,77 142,84 C126,77 110,84 102,98 Z',
  long: 'M96,114 C94,68 116,50 144,50 C172,50 194,68 192,114 L186,98 C176,80 162,74 148,84 C136,74 116,80 102,98 Z',
  wave: 'M94,114 C92,68 116,50 144,50 C172,50 196,68 194,114 L186,96 C175,82 162,76 152,70 C138,84 116,86 102,100 Z',
  glam_wave: 'M92,116 C90,66 116,48 144,48 C174,48 198,68 196,116 L186,96 C176,80 160,72 148,66 C134,84 112,88 100,104 Z',
  ponytail: 'M98,108 C96,66 118,52 144,52 C170,52 192,66 190,108 L184,94 C170,80 156,78 144,84 C130,78 114,82 104,96 Z',
  bun: 'M98,108 C96,66 118,52 144,52 C170,52 192,66 190,108 L184,94 C172,82 158,78 144,82 C130,78 116,82 104,94 Z',
  short_male: 'M98,108 L97,82 L106,62 L124,52 L146,50 L168,54 L184,66 L191,84 L190,108 L183,90 C168,76 144,74 118,86 L104,94 Z',
  sidepart: 'M98,108 C96,66 120,52 146,52 C172,52 192,66 190,108 L183,90 C168,82 156,70 150,64 C138,80 118,84 104,92 Z',
  slick_vip: 'M98,106 C96,64 118,48 148,48 C176,48 194,64 190,106 L184,88 C170,74 150,70 124,78 L104,90 Z',
  messy: 'M96,110 L94,82 L106,60 L122,54 L136,46 L152,54 L168,48 L182,62 L194,82 L190,110 L182,92 L170,98 L158,82 L144,96 L130,82 L116,96 L104,88 Z',
  curly: 'M96,108 C88,92 94,72 106,64 C112,50 130,46 144,52 C158,46 176,50 182,64 C194,72 200,92 192,108 L184,92 C176,84 166,86 158,80 C150,86 138,86 130,80 C122,86 112,84 104,92 Z',
  fluffy_elder: 'M96,108 C92,84 102,60 124,54 C136,48 152,48 164,54 C186,60 196,84 192,108 L184,92 C170,82 156,78 144,82 C132,78 118,82 104,92 Z',
});

/**
 * Resolves the active 1-2 star defect style so it ALWAYS matches the treatment mode:
 * - inject: 'one_cheek' or 'stiff_smile' (never crooked_nose or stitches)
 * - incision: 'uneven_brow' (uneven brows & eyelids + clear tape + star plaster)
 * - surgery: 'crooked_nose' (tilted nose bridge + kraft nose splint + clear tape)
 */
export function resolveDefectType(procedureMode, defectHint = null) {
  if (procedureMode === 'inject') {
    if (defectHint === 'stiff_smile' || defectHint === 'one_cheek') return defectHint;
    return 'one_cheek';
  }
  if (procedureMode === 'incision') {
    return 'uneven_brow';
  }
  if (procedureMode === 'surgery') {
    return 'crooked_nose';
  }
  if (defectHint === 'stiff_smile' || defectHint === 'one_cheek' || defectHint === 'uneven_brow' || defectHint === 'crooked_nose') {
    return defectHint;
  }
  return 'one_cheek';
}

function resolveSkin(look) {
  if (look.skinTone && SKIN_TONES[look.skinTone]) return SKIN_TONES[look.skinTone];
  const base = look.skin || '#F7D9C4';
  return [base, shadeHex(base, 0.87)];
}

function resolveOutfit(look) {
  const isHex = typeof look.outfit === 'string' && look.outfit.startsWith('#');
  const style = isHex ? 'shirt' : (look.outfit || 'shirt');
  const color = look.outfitColor || (isHex ? look.outfit : '#5A857C');
  return { style, color };
}

function drawOutfit(parent, outfit, gender) {
  const { style, color } = outfit;
  const dark = shadeHex(color, 0.82);
  const light = shadeHex(color, 1.12);
  const torsoD = 'M82,256 L92,196 C104,182 124,178 144,178 C164,178 184,182 196,196 L206,256 Z';

  // Main garment body (lineless)
  append(
    parent,
    el('path', { d: torsoD, fill: color, stroke: 'none' }),
    // Soft right-side drape shadow
    el('path', { d: 'M166,181 C180,184 190,190 196,196 L206,256 L172,256 Z', fill: SHADOW, opacity: 0.13, stroke: 'none' }),
    // Soft left shoulder crease shadow
    el('path', { d: 'M92,196 L104,200 L98,256 L82,256 Z', fill: SHADOW, opacity: 0.08, stroke: 'none' }),
    // Sunlit top paper rim
    el('path', { d: 'M92,196 C104,182 124,178 144,178 C164,178 184,182 196,196', fill: 'none', stroke: '#FFF8EB', 'stroke-width': 0.9, opacity: 0.42 }),
  );

  if (style === 'suit' || style === 'suit_vip' || style === 'blazer' || style === 'blazer_vip') {
    const isVip = style === 'suit_vip' || style === 'blazer_vip';
    const lapelCol = isVip ? GOLD : dark;
    append(
      parent,
      // Crisp cream inner shirt V
      el('path', { d: 'M126,178 L144,218 L162,178 Z', fill: CREAM, stroke: 'none' }),
      // Left & right notched lapels
      el('path', { d: 'M124,178 L112,202 L124,206 L118,216 L144,226 L128,178 Z', fill: dark, stroke: 'none' }),
      el('path', { d: 'M164,178 L176,202 L164,206 L170,216 L144,226 L160,178 Z', fill: dark, stroke: 'none' }),
      // VIP gold lapel trim / pocket square
      isVip ? el('path', { d: 'M125,179 L144,222 L163,179', fill: 'none', stroke: lapelCol, 'stroke-width': 1.4, opacity: 0.85 }) : null,
      isVip ? el('polygon', { points: '164,212 177,208 179,216 165,217', fill: GOLD_LIGHT, stroke: 'none' }) : null,
      // Silk necktie for suits
      (style === 'suit' || style === 'suit_vip')
        ? append(
          el('g'),
          el('path', { d: 'M140,188 L148,188 L146,196 L149,224 L144,230 L139,224 L142,196 Z', fill: isVip ? CORAL : '#365266', stroke: 'none' }),
          el('path', { d: 'M140,188 L148,188 L146,195 L142,195 Z', fill: isVip ? CORAL_DARK : '#223544', stroke: 'none' }),
        )
        : null,
    );
  } else if (style === 'shirt') {
    append(
      parent,
      el('path', { d: 'M128,178 L144,200 L160,178 Z', fill: CREAM, stroke: 'none' }),
      // Folded shirt collar
      el('path', { d: 'M126,178 L138,196 L121,196 Z', fill: light, stroke: 'none' }),
      el('path', { d: 'M162,178 L150,196 L167,196 Z', fill: light, stroke: 'none' }),
      el('circle', { cx: 144, cy: 210, r: 2, fill: CREAM, opacity: 0.85, stroke: 'none' }),
      el('circle', { cx: 144, cy: 224, r: 2, fill: CREAM, opacity: 0.85, stroke: 'none' }),
    );
  } else if (style === 'turtleneck') {
    append(
      parent,
      el('rect', { x: 127, y: 170, width: 34, height: 18, rx: 6, fill: dark, stroke: 'none' }),
      el('rect', { x: 129, y: 171, width: 30, height: 4, rx: 2, fill: light, opacity: 0.35, stroke: 'none' }),
      el('path', { d: 'M134,173v13M140,173v13M148,173v13M154,173v13', stroke: SHADOW, 'stroke-width': 0.8, opacity: 0.2 }),
    );
  } else if (style === 'knit') {
    append(
      parent,
      el('path', { d: 'M124,178 Q144,198 164,178 L160,178 Q144,191 128,178 Z', fill: CREAM, opacity: 0.9, stroke: 'none' }),
      el('path', { d: 'M116,184 Q144,208 172,184', fill: 'none', stroke: light, 'stroke-width': 1.2, opacity: 0.5 }),
    );
  } else if (style === 'festive_sweater') {
    append(
      parent,
      el('path', { d: 'M124,178 Q144,195 164,178 L168,184 Q144,202 120,184 Z', fill: CREAM, stroke: 'none' }),
      // Festive Nordic zigzag band across chest
      el('path', {
        d: 'M100,208 L112,200 L124,208 L136,200 L148,208 L160,200 L172,208 L184,200',
        fill: 'none',
        stroke: GOLD_LIGHT,
        'stroke-width': 1.4,
        opacity: 0.85,
      }),
      el('circle', { cx: 124, cy: 218, r: 2.4, fill: CREAM, opacity: 0.8, stroke: 'none' }),
      el('circle', { cx: 144, cy: 218, r: 2.4, fill: GOLD_LIGHT, opacity: 0.9, stroke: 'none' }),
      el('circle', { cx: 164, cy: 218, r: 2.4, fill: CREAM, opacity: 0.8, stroke: 'none' }),
    );
  } else if (style === 'santa_coat') {
    append(
      parent,
      // Center white plush trim
      el('rect', { x: 138, y: 184, width: 12, height: 72, fill: CREAM, stroke: 'none' }),
      // Fluffy cream collar puffs
      el('ellipse', { cx: 124, cy: 185, rx: 14, ry: 7.5, fill: CREAM, stroke: 'none' }),
      el('ellipse', { cx: 164, cy: 185, rx: 14, ry: 7.5, fill: CREAM, stroke: 'none' }),
      el('ellipse', { cx: 144, cy: 188, rx: 16, ry: 7.5, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 144, cy: 208, r: 3.4, fill: GOLD, stroke: 'none' }),
      el('circle', { cx: 144, cy: 228, r: 3.4, fill: GOLD, stroke: 'none' }),
    );
  } else {
    // Clean modern crewneck
    append(
      parent,
      el('path', { d: 'M126,178 Q144,193 162,178 L159,178 Q144,188 129,178 Z', fill: CREAM, opacity: 0.85, stroke: 'none' }),
      gender === 'f' ? el('path', { d: 'M130,185 Q144,198 158,185', fill: 'none', stroke: GOLD, 'stroke-width': 1.1, opacity: 0.8 }) : null,
    );
  }
}

function drawTorsoProps(parent, look) {
  const acc = look.accessory;
  const festive = look.festiveProp;
  if (festive === 'festive_scarf' || acc === 'scarf') {
    append(
      parent,
      el('path', { d: 'M118,176 Q144,192 170,176 L174,191 Q144,205 114,191 Z', fill: '#3B7053', stroke: 'none' }),
      el('path', { d: 'M152,186 L166,186 L170,224 L154,224 Z', fill: '#3B7053', stroke: 'none' }),
      el('path', { d: 'M153,200h14M154,210h14', stroke: GOLD_LIGHT, 'stroke-width': 1.3, opacity: 0.85 }),
      el('path', { d: 'M122,184 Q144,195 166,184', fill: 'none', stroke: '#C8444B', 'stroke-width': 1.4, opacity: 0.85 }),
    );
  } else if (acc === 'tie') {
    append(
      parent,
      el('path', { d: 'M140,184 L148,184 L146,192 L149,224 L144,230 L139,224 L142,192 Z', fill: CORAL, stroke: 'none' }),
    );
  } else if (acc === 'camera') {
    append(
      parent,
      el('path', { d: 'M124,180 L134,210 M164,180 L154,210', stroke: INK_SOFT, 'stroke-width': 1.4, opacity: 0.75 }),
      el('rect', { x: 130, y: 206, width: 28, height: 18, rx: 3.5, fill: '#2E3C4F', stroke: 'none' }),
      el('circle', { cx: 144, cy: 215, r: 5.5, fill: '#9FB0B8', stroke: 'none' }),
      el('circle', { cx: 144, cy: 215, r: 3.2, fill: '#1C2A38', stroke: 'none' }),
    );
  } else if (acc === 'badge_clip') {
    append(
      parent,
      el('path', { d: 'M154,180 L164,202', stroke: '#2A727E', 'stroke-width': 1.3, opacity: 0.85 }),
      el('rect', { x: 157, y: 200, width: 14, height: 18, rx: 2, fill: CREAM, stroke: 'none' }),
      el('rect', { x: 160, y: 204, width: 8, height: 4, rx: 1, fill: '#2A727E', stroke: 'none' }),
    );
  } else if (acc === 'watch') {
    append(
      parent,
      el('rect', { x: 94, y: 216, width: 14, height: 7, rx: 3, fill: GOLD, stroke: 'none' }),
      el('circle', { cx: 101, cy: 219.5, r: 3.2, fill: CREAM, stroke: 'none' }),
    );
  }
}

function drawEarsAndEarrings(parent, skin, skinShade, look) {
  const earCol = shadeHex(skin, 0.94);
  append(
    parent,
    el('ellipse', { cx: 100, cy: 122, rx: 6.8, ry: 9.2, fill: earCol, stroke: 'none' }),
    el('ellipse', { cx: 100.5, cy: 123, rx: 3.2, ry: 5.2, fill: skinShade, opacity: 0.55, stroke: 'none' }),
    el('ellipse', { cx: 188, cy: 122, rx: 6.8, ry: 9.2, fill: earCol, stroke: 'none' }),
    el('ellipse', { cx: 187.5, cy: 123, rx: 3.2, ry: 5.2, fill: skinShade, opacity: 0.55, stroke: 'none' }),
  );
  const acc = look.accessory;
  if (acc === 'pearl') {
    append(
      parent,
      el('circle', { cx: 99, cy: 131, r: 3.2, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 98.2, cy: 130.2, r: 1, fill: '#FFFFFF', stroke: 'none' }),
      el('circle', { cx: 189, cy: 131, r: 3.2, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: 188.2, cy: 130.2, r: 1, fill: '#FFFFFF', stroke: 'none' }),
    );
  } else if (acc === 'gold_hoop' || acc === 'earring') {
    append(
      parent,
      el('circle', { cx: 99, cy: 133, r: 4.5, fill: 'none', stroke: GOLD, 'stroke-width': 1.4 }),
      el('circle', { cx: 189, cy: 133, r: 4.5, fill: 'none', stroke: GOLD, 'stroke-width': 1.4 }),
    );
  } else if (acc === 'vip_gold_earring') {
    append(
      parent,
      el('circle', { cx: 99, cy: 131, r: 2.5, fill: GOLD, stroke: 'none' }),
      el('polygon', { points: '99,134 102.5,140 99,145 95.5,140', fill: GOLD_LIGHT, stroke: 'none' }),
      el('circle', { cx: 189, cy: 131, r: 2.5, fill: GOLD, stroke: 'none' }),
      el('polygon', { points: '189,134 192.5,140 189,145 185.5,140', fill: GOLD_LIGHT, stroke: 'none' }),
    );
  }
}

function drawFacialMarks(parent, mark, hairColor, skinShade) {
  if (!mark || mark === 'none') return;
  if (mark === 'mole') {
    parent.appendChild(el('circle', { cx: 166, cy: 132, r: 1.5, fill: INK_SOFT, stroke: 'none' }));
  }
  if (mark === 'eyebags' || mark === 'beard_eyebags') {
    append(
      parent,
      el('path', { d: 'M116,125 Q125,131 134,125 Q125,128 116,125 Z', fill: '#9A8496', opacity: 0.42, stroke: 'none' }),
      el('path', { d: 'M154,125 Q163,131 172,125 Q163,128 154,125 Z', fill: '#9A8496', opacity: 0.42, stroke: 'none' }),
    );
  }
  if (mark === 'mustache') {
    parent.appendChild(el('path', {
      d: 'M130,145 Q137,139 144,142 Q151,139 158,145 Q151,147 144,145 Q137,147 130,145 Z',
      fill: shadeHex(hairColor, 0.92),
      stroke: 'none',
    }));
  }
  if (mark === 'beard' || mark === 'beard_eyebags') {
    append(
      parent,
      // Soft rounded Santa/elder beard (lineless cardstock)
      el('path', {
        d: 'M112,144 C112,168 128,179 144,180 C160,179 176,168 176,144 C166,154 156,156 144,156 C132,156 122,154 112,144 Z',
        fill: hairColor,
        stroke: 'none',
      }),
      el('path', {
        d: 'M126,144 Q135,138 144,142 Q153,138 162,144 Q153,149 144,146 Q135,149 126,144 Z',
        fill: shadeHex(hairColor, 0.96),
        stroke: 'none',
      }),
    );
  }
}

function drawStarPlaster(parent, cx, cy, rot = -14, scale = 1) {
  const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`, 'data-prop': 'star_plaster' });
  append(
    g,
    el('rect', { x: -13, y: -5.5, width: 26, height: 11, rx: 3.5, fill: SHADOW, opacity: 0.14, transform: 'translate(1 1.4)', stroke: 'none' }),
    el('rect', { x: -13, y: -5.5, width: 26, height: 11, rx: 3.5, fill: '#F4DFB8', stroke: 'none' }),
    el('rect', { x: -6, y: -4.2, width: 12, height: 8.4, rx: 1.8, fill: '#FFF7E8', stroke: 'none' }),
    el('polygon', {
      points: '0,-3.4 1,-1 3.6,-0.8 1.5,0.8 2.2,3.3 0,1.8 -2.2,3.3 -1.5,0.8 -3.6,-0.8 -1,-1',
      fill: CORAL,
      stroke: 'none',
    }),
  );
  parent.appendChild(g);
}

function drawClearTape(parent, cx, cy, rot = 14, width = 28) {
  const half = width / 2;
  const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${rot})`, 'data-prop': 'clear_tape' });
  append(
    g,
    el('rect', { x: -half, y: -4, width, height: 8, rx: 1.5, fill: '#FFFFFF', opacity: 0.56, stroke: 'none' }),
    el('line', { x1: -half + 3, y1: -1.5, x2: half - 3, y2: -1.5, stroke: '#E8E0D0', 'stroke-width': 0.8, opacity: 0.7 }),
  );
  parent.appendChild(g);
}

function drawNoseSplint(parent) {
  const g = el('g', { 'data-prop': 'nose_splint' });
  append(
    g,
    // Translucent clear tape strips holding the kraft splint
    el('rect', { x: 124, y: 120, width: 42, height: 6.5, rx: 1.5, fill: '#FFFFFF', opacity: 0.58, transform: 'rotate(7 145 123)', stroke: 'none' }),
    el('rect', { x: 126, y: 128, width: 38, height: 6, rx: 1.5, fill: '#FFFFFF', opacity: 0.54, transform: 'rotate(5 145 131)', stroke: 'none' }),
    // Kraft paper nose splint sitting visibly askew on bridge
    el('path', { d: 'M140,113 L152,114 L158,136 L142,137 Z', fill: SHADOW, opacity: 0.14, transform: 'translate(1.2 1.5)', stroke: 'none' }),
    el('path', { d: 'M140,113 L152,114 L158,136 L142,137 Z', fill: '#DFC39D', stroke: 'none' }),
    el('path', { d: 'M143,116 L150,117 L154,133 L145,134 Z', fill: '#EDD7B8', opacity: 0.7, stroke: 'none' }),
  );
  parent.appendChild(g);
}

function drawSparkles(parent) {
  const pts = [
    [90, 80, 0.95],
    [198, 86, 0.88],
    [194, 154, 0.72],
  ];
  for (const [x, y, s] of pts) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, 'data-prop': 'sparkle' });
    append(
      g,
      el('circle', { cx: 0, cy: 0, r: 9.5, fill: GOLD_LIGHT, opacity: 0.28, stroke: 'none' }),
      el('path', { d: 'M0,-9 L2.4,-2.4 L9,0 L2.4,2.4 L0,9 L-2.4,2.4 L-9,0 L-2.4,-2.4 Z', fill: GOLD, stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 2, fill: CREAM, stroke: 'none' }),
    );
    parent.appendChild(g);
  }
}

function drawHeadAccessory(parent, look) {
  const acc = look.accessory;
  const festive = look.festiveProp;

  // Glasses / sunglasses (thin frames <= 1.4, no #000)
  if (acc === 'glasses') {
    append(
      parent,
      el('rect', { x: 112, y: 109, width: 25, height: 16, rx: 5, fill: '#FFFDF8', 'fill-opacity': 0.24, stroke: '#34525E', 'stroke-width': 1.3 }),
      el('rect', { x: 151, y: 109, width: 25, height: 16, rx: 5, fill: '#FFFDF8', 'fill-opacity': 0.24, stroke: '#34525E', 'stroke-width': 1.3 }),
      el('line', { x1: 137, y1: 116, x2: 151, y2: 116, stroke: '#34525E', 'stroke-width': 1.3 }),
      el('polygon', { points: '115,112 122,112 115,120', fill: '#FFFFFF', opacity: 0.4, stroke: 'none' }),
      el('polygon', { points: '154,112 161,112 154,120', fill: '#FFFFFF', opacity: 0.4, stroke: 'none' }),
    );
  } else if (acc === 'sunglasses') {
    append(
      parent,
      el('rect', { x: 111, y: 109, width: 27, height: 16, rx: 4.5, fill: '#24313D', stroke: 'none' }),
      el('rect', { x: 150, y: 109, width: 27, height: 16, rx: 4.5, fill: '#24313D', stroke: 'none' }),
      el('rect', { x: 137, y: 113.5, width: 14, height: 2.4, rx: 1, fill: '#3A4A58', stroke: 'none' }),
      el('polygon', { points: '114,111 124,111 116,123 113,123', fill: '#FFFFFF', opacity: 0.24, stroke: 'none' }),
      el('polygon', { points: '153,111 163,111 155,123 152,123', fill: '#FFFFFF', opacity: 0.24, stroke: 'none' }),
    );
  }

  // Hair clips & festive headgear (all borderless layered cardstock!)
  if (acc === 'hairclip') {
    append(
      parent,
      el('rect', { x: 164, y: 76, width: 16, height: 5.5, rx: 2.5, fill: GOLD, transform: 'rotate(18 172 79)', stroke: 'none' }),
      el('circle', { cx: 176, cy: 80, r: 2.2, fill: CREAM, stroke: 'none' }),
    );
  } else if (acc === 'star_clip') {
    const g = el('g', { transform: 'translate(172 78) rotate(10)' });
    g.appendChild(el('polygon', { points: '0,-9 2.6,-2.6 9.2,-2.2 4,1.8 5.6,8.2 0,4.5 -5.6,8.2 -4,1.8 -9.2,-2.2 -2.6,-2.6', fill: GOLD, stroke: 'none' }));
    parent.appendChild(g);
  } else if (acc === 'santa_ribbon') {
    const g = el('g', { transform: 'translate(168 70) rotate(18)' });
    append(
      g,
      el('path', { d: 'M0,0 L-13,-7 L-10,7 Z M0,0 L13,-7 L10,7 Z', fill: '#C8444B', stroke: 'none' }),
      el('circle', { cx: 0, cy: 0, r: 3.6, fill: GOLD, stroke: 'none' }),
    );
    parent.appendChild(g);
  }

  if (acc === 'santa_hat' || festive === 'santa_hat') {
    append(
      parent,
      el('path', { d: 'M98,78 C114,34 166,32 192,74 Z', fill: SHADOW, opacity: 0.15, transform: 'translate(2 2.5)', stroke: 'none' }),
      el('path', { d: 'M98,78 C114,34 166,32 192,74 Z', fill: '#C43D46', stroke: 'none' }),
      el('path', { d: 'M144,44 C166,46 180,58 192,74 L164,74 C158,60 150,52 144,44 Z', fill: '#A22E36', opacity: 0.45, stroke: 'none' }),
      el('rect', { x: 94, y: 71, width: 100, height: 14, rx: 7, fill: CREAM, stroke: 'none' }),
      el('rect', { x: 96, y: 81, width: 96, height: 3.5, rx: 1.5, fill: '#E5DCCB', opacity: 0.65, stroke: 'none' }),
      el('circle', { cx: 193, cy: 62, r: 8.5, fill: CREAM, stroke: 'none' }),
    );
  }

  if (acc === 'reindeer_headband' || festive === 'reindeer_headband') {
    append(
      parent,
      // Headband arc
      el('path', { d: 'M102,80 Q144,54 186,80', fill: 'none', stroke: '#B83E46', 'stroke-width': 4.2, 'stroke-linecap': 'round' }),
      // Left & right cute antlers (borderless filled paths)
      el('path', { d: 'M118,64 L112,42 L117,41 L120,52 L126,44 L129,47 L122,58 L123,64 Z', fill: '#8C5C3E', stroke: 'none' }),
      el('path', { d: 'M170,64 L176,42 L171,41 L168,52 L162,44 L159,47 L166,58 L165,64 Z', fill: '#8C5C3E', stroke: 'none' }),
      // Festive holly leaves + gold berry at center
      el('ellipse', { cx: 138, cy: 64, rx: 6, ry: 3, fill: '#3B7053', transform: 'rotate(-18 138 64)', stroke: 'none' }),
      el('ellipse', { cx: 150, cy: 64, rx: 6, ry: 3, fill: '#3B7053', transform: 'rotate(18 150 64)', stroke: 'none' }),
      el('circle', { cx: 144, cy: 64, r: 3.2, fill: '#E05A5A', stroke: 'none' }),
    );
  }
}

/**
 * Renders a Layered 2D Papercut Bust SVG.
 * Compatible with all existing exports & options:
 * - mode: 'consult' | 'before' | 'after'
 * - mood: 'neutral' | 'glow' | 'ok' | 'wild_fail'
 * - procedureMode: 'inject' | 'incision' | 'surgery' (optional; clamps 1-2★ defect to match mode!)
 * - defectType / failStyle: 'one_cheek' | 'stiff_smile' | 'uneven_brow' | 'crooked_nose'
 * - expression: 'neutral' | 'happy' | 'suspicious' | 'annoyed' | 'awkward'
 */
export function createFaceSvg(look = {}, {
  mode = 'consult',
  mood = 'neutral',
  procedureMode = null,
  defectType = null,
  failStyle = null,
  expression = null,
  clues = [],
  inspectedClueIds = [],
  onClueTap = null,
  compact = false,
} = {}) {
  const vb = compact ? '72 44 144 152' : '44 36 200 218';
  const [skin, skinShade] = resolveSkin(look);
  const hairColor = look.hairColor || look.hair || '#3A2A24';
  const hairStyle = look.hairStyle || 'bob';
  const faceShape = FACE_PATHS[look.faceShape] ? look.faceShape : 'oval';
  const gender = look.gender || 'f';
  const outfit = resolveOutfit(look);
  const activeDefect = mood === 'wild_fail'
    ? resolveDefectType(procedureMode, defectType || failStyle)
    : null;

  const activeExpr = expression || (
    mood === 'glow' ? 'happy'
      : mood === 'ok' ? 'happy'
        : mood === 'wild_fail' ? 'awkward'
          : 'neutral'
  );

  const svg = el('svg', {
    viewBox: vb,
    class: `paper-face-svg mode-${mode} expr-${activeExpr}`,
    'data-expression': activeExpr,
    'data-defect': activeDefect || 'none',
    role: 'img',
    'aria-label': 'ภาพตัวละครกระดาษตัด',
  });

  // Soft papercut backdrop gradient (lightweight linearGradient, no SVG filters or CSS blurs)
  const defs = el('defs');
  const bgId = nextUid('fbg');
  const grad = el('linearGradient', { id: bgId, x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  const bgStops = mood === 'glow'
    ? [['0%', '#EFF8F1'], ['100%', '#DDF0E3']]
    : mood === 'wild_fail'
      ? [['0%', '#FDF1EE'], ['100%', '#F7DCD5']]
      : [['0%', '#FAF5EA'], ['100%', '#EFE4D0']];
  for (const [off, col] of bgStops) grad.appendChild(el('stop', { offset: off, 'stop-color': col }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  svg.appendChild(el('circle', {
    cx: 144,
    cy: compact ? 124 : 140,
    r: compact ? 66 : 86,
    fill: `url(#${bgId})`,
    stroke: 'none',
  }));

  const cheekRightExtra = activeDefect === 'one_cheek' ? 14 : 0;
  const headD = FACE_PATHS[faceShape](cheekRightExtra);
  const backD = BACK_HAIR_PATHS[hairStyle] || BACK_HAIR_PATHS.bob;
  const frontD = FRONT_HAIR_PATHS[hairStyle] || FRONT_HAIR_PATHS.bob;
  const torsoD = 'M82,256 L92,196 C104,182 124,178 144,178 C164,178 184,182 196,196 L206,256 Z';

  // Layer 1: 2-step soft cut-paper cast shadow behind silhouette
  for (const [dx, dy, op] of [[2.5, 3.2, 0.16], [5, 6.2, 0.07]]) {
    const sh = el('g', { fill: SHADOW, opacity: op, transform: `translate(${dx} ${dy})`, stroke: 'none' });
    sh.appendChild(el('path', { d: backD }));
    if (!compact) sh.appendChild(el('path', { d: torsoD }));
    sh.appendChild(el('path', { d: headD }));
    sh.appendChild(el('path', { d: frontD }));
    svg.appendChild(sh);
  }

  // Layer 2: Back Hair (shaded darker for papercut depth)
  svg.appendChild(el('path', { d: backD, fill: shadeHex(hairColor, 0.8), stroke: 'none' }));

  // Layer 3: Neck + curved chin cast shadow
  append(
    svg,
    el('path', { d: 'M131,164 h26 v16 q2,6 10,8 H121 q8,-2 10,-8 Z', fill: skin, stroke: 'none' }),
    el('path', { d: 'M131,165 h26 v10 c-7,4.5 -19,4.5 -26,0 Z', fill: SHADOW, opacity: 0.16, stroke: 'none' }),
  );

  // Layer 4: Shoulders & Outfit (also shown in compact crop at bottom edge for natural bust framing!)
  drawOutfit(svg, outfit, gender);
  if (!compact) drawTorsoProps(svg, look);

  // Layer 5: Ears + Earrings
  drawEarsAndEarrings(svg, skin, skinShade, look);

  // Layer 6: Head silhouette + cheek contour shadow + sunlit top-left rim + bangs forehead shadow
  append(
    svg,
    el('path', { d: headD, fill: skin, stroke: 'none' }),
    // Right cheek warm contour crescent (and puffed cheek shadow when one_cheek fail)
    el('path', {
      d: `M168,72 C180,82 184,96 185,112 L${186 + cheekRightExtra},128 C${184 + cheekRightExtra},152 167,169 148,173 C164,162 172,144 172,118 C172,96 171,82 168,72 Z`,
      fill: skinShade,
      opacity: activeDefect === 'one_cheek' ? 0.56 : 0.36,
      stroke: 'none',
    }),
    // Extra rounded puff highlight on right cheek for inject one_cheek fail
    activeDefect === 'one_cheek'
      ? el('ellipse', { cx: 179, cy: 137, rx: 11, ry: 9, fill: '#F7C2B6', opacity: 0.52, stroke: 'none' })
      : null,
    // Subtle sunlit paper rim
    el('path', { d: headD, fill: 'none', stroke: '#FFF8EB', 'stroke-width': 0.9, opacity: 0.45, transform: 'translate(-0.3 -0.3)' }),
  );

  // Layer 7: Blush & Facial Marks
  const blushCol = look.cheek || '#F09898';
  const blushOp = mood === 'glow' ? 0.56 : (gender === 'f' ? 0.42 : 0.28);
  append(
    svg,
    el('ellipse', { cx: 118, cy: 136, rx: 9.5, ry: 5.2, fill: blushCol, opacity: blushOp, stroke: 'none' }),
    el('ellipse', { cx: 170 + cheekRightExtra * 0.45, cy: 136, rx: 9.5 + cheekRightExtra * 0.35, ry: 5.2 + cheekRightExtra * 0.2, fill: blushCol, opacity: activeDefect === 'one_cheek' ? 0.62 : blushOp, stroke: 'none' }),
  );
  drawFacialMarks(svg, look.facialMark, hairColor, skinShade);

  // Layer 8: Brows (filled borderless papercut shapes — zero thick strokes!)
  const browFill = shadeHex(hairColor, 0.92);
  const browH = look.brows === 'thick' || look.brow === 'thick' ? 4.2 : 2.8;
  const drawBrow = (d) => el('path', { d, fill: browFill, stroke: 'none' });
  if (activeDefect === 'uneven_brow') {
    // High arched left brow vs low drooping right brow (incision fail!)
    append(
      svg,
      drawBrow(`M112,92 Q124,83 136,91 Q124,${83 + browH} 112,${92 + browH} Z`),
      drawBrow(`M152,107 Q164,104 176,111 Q164,${104 + browH} 152,${107 + browH} Z`),
    );
  } else if (activeDefect === 'stiff_smile') {
    // One frozen raised brow + one flat brow (inject stiff_smile fail!)
    append(
      svg,
      drawBrow(`M113,102 Q124,99 136,102 Q124,${99 + browH} 113,${102 + browH} Z`),
      drawBrow(`M152,93 Q164,86 176,94 Q164,${86 + browH} 152,${93 + browH} Z`),
    );
  } else if (activeExpr === 'annoyed') {
    append(
      svg,
      drawBrow(`M113,98 L136,104 L135,${104 + browH} L112,${98 + browH} Z`),
      drawBrow(`M175,98 L152,104 L153,${104 + browH} L176,${98 + browH} Z`),
    );
  } else if (activeExpr === 'suspicious') {
    append(
      svg,
      drawBrow(`M113,103 L136,102 L136,${102 + browH} L113,${103 + browH} Z`),
      drawBrow(`M152,97 Q164,91 176,97 Q164,${91 + browH} 152,${97 + browH} Z`),
    );
  } else if (activeExpr === 'awkward') {
    append(
      svg,
      drawBrow(`M113,104 Q124,98 136,96 Q124,${98 + browH} 113,${104 + browH} Z`),
      drawBrow(`M152,96 Q164,98 175,104 Q164,${98 + browH} 152,${96 + browH} Z`),
    );
  } else {
    const lift = look.brows === 'arch' || look.brow === 'arch' ? 5.5 : (look.brows === 'flat' ? 1.5 : 3.5);
    append(
      svg,
      drawBrow(`M113,102 Q124,${102 - lift} 136,101 Q124,${102 - lift + browH} 113,${102 + browH} Z`),
      drawBrow(`M152,101 Q164,${102 - lift} 175,102 Q164,${102 - lift + browH} 152,${101 + browH} Z`),
    );
  }

  // Layer 9: Eyes
  const drawOpenEye = (cx, cy, rx = 7.4, ry = 5.6, shiftX = 0, lidDrop = 0) => {
    const g = el('g');
    append(
      g,
      el('ellipse', { cx, cy, rx, ry, fill: CREAM, stroke: 'none' }),
      el('circle', { cx: cx + shiftX, cy: cy + 0.3, r: Math.min(4.2, ry * 0.78), fill: '#4E3C33', stroke: 'none' }),
      el('circle', { cx: cx + shiftX, cy: cy + 0.3, r: Math.min(2.7, ry * 0.52), fill: INK, stroke: 'none' }),
      el('circle', { cx: cx + shiftX + 1.4, cy: cy - 1.3, r: 1.3, fill: '#FFFFFF', stroke: 'none' }),
      // Soft upper lash arc (warm ink <= 1.4)
      el('path', {
        d: `M${cx - rx},${cy - 0.5} Q${cx},${cy - ry - 1.2 + lidDrop} ${cx + rx},${cy - 0.5}`,
        fill: 'none',
        stroke: INK,
        'stroke-width': 1.4,
        'stroke-linecap': 'round',
      }),
      gender === 'f'
        ? el('path', {
          d: cx < 144
            ? `M${cx - rx + 0.5},${cy - 1.2} L${cx - rx - 2.6},${cy - 3.2}`
            : `M${cx + rx - 0.5},${cy - 1.2} L${cx + rx + 2.6},${cy - 3.2}`,
          fill: 'none',
          stroke: INK,
          'stroke-width': 1.2,
          'stroke-linecap': 'round',
        })
        : null,
    );
    if (lidDrop > 0) {
      g.appendChild(el('path', {
        d: `M${cx - rx - 0.5},${cy - ry} h${rx * 2 + 1} v${lidDrop + 2} h${-(rx * 2 + 1)} Z`,
        fill: skin,
        stroke: 'none',
      }));
    }
    return g;
  };

  if (mood === 'glow' || activeExpr === 'happy') {
    // Sparkling happy eyes (curved smile-eyes on glow, bright sparkling eyes on ok/happy)
    if (mood === 'glow') {
      append(
        svg,
        el('path', { d: 'M116,118 Q125,110 134,118', fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
        el('path', { d: 'M154,118 Q163,110 172,118', fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
        el('circle', { cx: 120, cy: 113, r: 1.2, fill: GOLD, stroke: 'none' }),
        el('circle', { cx: 168, cy: 113, r: 1.2, fill: GOLD, stroke: 'none' }),
      );
    } else {
      append(svg, drawOpenEye(125, 117, 7.6, 5.8), drawOpenEye(163, 117, 7.6, 5.8));
    }
  } else if (activeDefect === 'uneven_brow') {
    // Incision fail: mismatched eye lid thickness & aperture (one wide, one puffy/narrow!)
    append(
      svg,
      drawOpenEye(125, 116, 7.8, 6.4, 0, 0),
      el('path', { d: 'M116,108 Q125,103 134,108', fill: 'none', stroke: skinShade, 'stroke-width': 1.2 }),
      drawOpenEye(163, 119, 7.2, 4.1, 0, 2.2),
      el('path', { d: 'M154,112 Q163,108 172,113', fill: 'none', stroke: '#C87E74', 'stroke-width': 1.4 }),
    );
  } else if (activeExpr === 'suspicious') {
    append(svg, drawOpenEye(125, 117, 7.4, 5.0, 2.1, 2.2), drawOpenEye(163, 117, 7.4, 5.0, 2.1, 2.2));
  } else if (activeExpr === 'annoyed') {
    append(svg, drawOpenEye(125, 117, 7.4, 5.0, 0, 1.8), drawOpenEye(163, 117, 7.4, 5.0, 0, 1.8));
  } else {
    append(svg, drawOpenEye(125, 117), drawOpenEye(163, 117));
  }

  // Layer 10: Nose (lineless warm shadow; visibly tilted on surgery crooked_nose!)
  if (activeDefect === 'crooked_nose') {
    append(
      svg,
      el('path', { d: 'M144,114 L158,132 Q151,136 144,133 Z', fill: skinShade, opacity: 0.9, stroke: 'none' }),
      el('path', { d: 'M145,115 L157,132 L147,134', fill: 'none', stroke: '#8E6248', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    );
  } else {
    append(
      svg,
      el('path', { d: 'M144,121 L147.8,131.5 Q144,133.5 140.2,131.5 Z', fill: skinShade, opacity: 0.72, stroke: 'none' }),
    );
  }

  // Layer 11: Mouth
  const lipColor = gender === 'f' ? '#D46E6A' : '#B56B62';
  if (activeDefect === 'stiff_smile') {
    // Frozen lopsided grin pulled up on one side (inject fail — zero stitches!)
    append(
      svg,
      el('path', { d: 'M130,150 Q145,151 160,141', fill: 'none', stroke: lipColor, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      el('path', { d: 'M156,138 Q161,141 159,146', fill: 'none', stroke: skinShade, 'stroke-width': 1.1, 'stroke-linecap': 'round' }),
    );
  } else if (mood === 'glow') {
    append(
      svg,
      el('path', { d: 'M131,145 Q144,149 157,145 Q157,157 144,157 Q131,157 131,145 Z', fill: CORAL, stroke: 'none' }),
      el('path', { d: 'M135,147 Q144,149 153,147 v2.4 Q144,151 135,149 Z', fill: CREAM, stroke: 'none' }),
    );
  } else if (activeExpr === 'happy') {
    svg.appendChild(el('path', { d: 'M133,146 Q144,154 155,146', fill: 'none', stroke: lipColor, 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
  } else if (activeExpr === 'annoyed') {
    svg.appendChild(el('path', { d: 'M134,152 Q144,146 154,152', fill: 'none', stroke: '#A84B4B', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  } else if (activeExpr === 'suspicious') {
    svg.appendChild(el('path', { d: 'M135,149 Q145,150 154,147', fill: 'none', stroke: lipColor, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  } else if (activeExpr === 'awkward') {
    svg.appendChild(el('path', { d: 'M133,150 q5.5,-3 11,0 t11,0', fill: 'none', stroke: '#A84B4B', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  } else {
    svg.appendChild(el('path', { d: 'M135,147 Q144,152 153,147', fill: 'none', stroke: lipColor, 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  }

  // Cute lineless sweat drop on awkward / wild_fail
  if (activeExpr === 'awkward' && mood !== 'glow') {
    append(
      svg,
      el('path', { d: 'M180,96 q5,8 0,13 q-5,-5 0,-13 Z', fill: '#6CC9E8', stroke: 'none' }),
      el('circle', { cx: 179.2, cy: 103.5, r: 1.3, fill: CREAM, stroke: 'none' }),
    );
  }

  // Layer 12: Front Hair + contour cast shadow directly under bangs + Soft Highlight Sheen
  append(
    svg,
    el('path', { d: frontD, fill: SHADOW, opacity: 0.1, transform: 'translate(0 3)', stroke: 'none' }),
    el('path', { d: frontD, fill: hairColor, stroke: 'none' }),
    el('path', { d: 'M118,68 Q144,58 170,68', fill: 'none', stroke: '#FFF8EB', 'stroke-width': 2.2, opacity: 0.22, 'stroke-linecap': 'round' }),
  );

  // Layer 13: Head Accessories & Festive Props
  drawHeadAccessory(svg, look);

  // Layer 14: Before / After Overlays (strictly mode-matched, zero blood!)
  if (mood === 'glow') {
    drawSparkles(svg);
  } else if (mood === 'ok') {
    drawStarPlaster(svg, 168, 142, -12, 0.78);
  } else if (mood === 'wild_fail') {
    if (activeDefect === 'one_cheek' || activeDefect === 'stiff_smile') {
      // Inject fail: 1 cute star plaster on cheek (no nose splint, no stitches!)
      drawStarPlaster(svg, 174, 144, -14, 0.9);
    } else if (activeDefect === 'uneven_brow') {
      // Incision fail: diagonal clear tape + star plaster near brow/temple
      drawClearTape(svg, 164, 102, 16, 26);
      drawStarPlaster(svg, 120, 100, -16, 0.85);
    } else if (activeDefect === 'crooked_nose') {
      // Surgery fail: kraft nose splint + clear tape + cute star plaster
      drawNoseSplint(svg);
      drawStarPlaster(svg, 172, 142, -12, 0.85);
    }
  }

  // Layer 15: Interactive dashed clue rings during consult
  if (mode === 'consult' && Array.isArray(clues) && clues.length > 0) {
    for (const c of clues) {
      const inspected = inspectedClueIds.includes(c.id);
      const g = el('g', {
        class: `clue-hotspot ${inspected ? 'inspected' : 'pending'}`,
        'data-clue-id': c.id,
        role: 'button',
        tabindex: '0',
        'aria-label': `ส่องพิรุธ: ${c.label}`,
      });
      append(
        g,
        el('circle', {
          cx: c.x,
          cy: c.y,
          r: 17,
          fill: inspected ? 'rgba(74, 124, 111, 0.22)' : 'rgba(224, 122, 95, 0.2)',
          stroke: inspected ? '#3E7A69' : '#C84B31',
          'stroke-width': 2.2,
          'stroke-dasharray': inspected ? 'none' : '5 4',
        }),
        el('circle', {
          cx: c.x,
          cy: c.y,
          r: 4.5,
          fill: inspected ? '#3E7A69' : '#C84B31',
          stroke: 'none',
        }),
      );
      if (typeof onClueTap === 'function') {
        g.addEventListener('click', () => onClueTap(c.id));
      }
      svg.appendChild(g);
    }
  }

  return svg;
}
