/**
 * Paper character bust, before/after faces and small room people (Doc, Make It Wild!)
 * - Full House look: big head, round ink eyes, bold brows and mouth, chunky lineless paper shapes
 * - Layer order: backdrop -> cast shadow -> back hair -> body -> skull -> cheeks/marks -> features
 *   -> front hair and brows -> accessories -> before/after overlays -> consult clue rings
 * - Pure createElementNS + textContent (no filters, blurs, emojis, frame loops or blood)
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

const SHADOW = '#1A2636';
const CREAM = '#FFFDF8';
const GOLD = '#F0BC4A';
const GOLD_LIGHT = '#FFE084';
const CORAL = '#DF745C';

/*
 * Full House paper people. Head, hair and body shapes are drawn once in a 100-wide frame
 * (eyes on y=47.5, x=40/60) and shared by the close-up bust and the small people in the rooms.
 * Close-up placement keeps the eyes at (125,117) and (163,117), so treatment points still fit.
 */
const HEAD_AT = 'translate(49 31.5) scale(1.9 1.8)';
const BODY_AT = 'translate(49 34) scale(1.9)';
const PAPER_INK = '#14233C';

const HEAD_SHAPES = Object.freeze({
  oval: 'M27 34Q27 12 50 12T73 34L74.5 48Q72 75 50 76Q28 75 25.5 48Z',
  soft_round: 'M25 37Q25 13 50 13T75 37L76 50Q73 75 50 76Q27 75 24 50Z',
  soft_square: 'M27 33Q27 13 50 13T73 33L74.5 58Q73 74 50 76Q27 74 25.5 58Z',
  slim_v: 'M27 34Q27 12 50 12T73 34L74 47Q70 70 50 77Q30 70 26 47Z',
});

const FRONT_HAIR = Object.freeze({
  short: 'M25.5 44L24.5 28L30 15.5L40 8L53 6.2L64 9.5L71.5 18L75.5 30L74.5 44L69.5 31Q60 21 46 25L31 31Z',
  side: 'M24.5 48Q20 8 50 6Q80 8 75.5 48L70.5 31Q62 27 58 17Q48 29 30.5 31Z',
  slick: 'M25 44Q19 8 48 6Q80 5 75 44L71 28Q62 18 50 19Q38 18 29.5 29Z',
  fringe: 'M24.5 47Q20 7 50 6Q80 7 75.5 47L71 32L60 33L57 27.5L52 33L42 33L38 27.5L29.5 34Z',
  spiky: 'M25 43L19 27L29 22L28 11L41 13L47 5L55 11L66 6L68 16L80 20L75 43L69.5 30L58 26L50 31L40 26L30.5 32Z',
  parted: 'M24.5 48Q20 8 50 7Q80 8 75.5 48L70.5 32Q60 24 50 33Q40 24 29.5 32Z',
  tied: 'M25 45Q22 11 50 10.5Q78 11 75 45L70.5 31Q60 23 50 29Q40 23 29.5 31Z',
  curly: 'M25 44Q16 37 21.5 28Q17 17 30 15Q34 5 46 8Q57 3 64 10Q77 10 77 21Q84 30 75 44L70 32Q63 34 60 28Q54 34 49 28Q43 34 39 28Q36 34 30 33Z',
  puffy: 'M24 47Q12 40 17 29Q13 17 28 14Q34 4 49 7Q64 3 71 13Q87 16 82 29Q88 40 76 47L71 33Q61 24 50 27Q39 24 29 33Z',
});
const BACK_HAIR = Object.freeze({
  long: 'M23 38Q13 86 25 102H75Q87 86 77 38L72 24Q50 0 28 24Z',
  wave: 'M23 34Q12 47 17 59Q9 71 16 82Q12 95 26 103H74Q88 95 84 82Q91 71 83 59Q88 47 77 34L72 22Q50 0 28 22Z',
  glam: 'M22 34Q8 46 14 58Q4 71 12 83Q6 99 27 105H73Q94 99 88 83Q96 71 86 58Q92 46 78 34L72 20Q50 0 28 20Z',
  bob: 'M23 34Q14 66 26 77H74Q86 66 77 34L72 22Q50 0 28 22Z',
  puffy: 'M24 30Q10 40 15 54Q12 67 27 71H73Q88 67 85 54Q90 40 76 30Z',
  bun: 'M34 11Q33 3 50 2.8T66 11Q64 18 50 18T34 11Z',
  pony: 'M68 14Q90 8 93 30Q96 54 85 72Q77 62 77 46Q76 32 66 26Z',
});
const HAIR_STYLES = Object.freeze({
  bob: ['fringe', 'bob'],
  long: ['parted', 'long'],
  wave: ['side', 'wave'],
  glam_wave: ['side', 'glam'],
  ponytail: ['fringe', 'pony'],
  bun: ['tied', 'bun'],
  short_male: ['short'],
  sidepart: ['side'],
  slick_vip: ['slick'],
  messy: ['spiky'],
  curly: ['curly'],
  fluffy_elder: ['puffy', 'puffy'],
});

const paper = (d, fill, more = {}) => el('path', { d, fill, stroke: 'none', ...more });
const line = (d, stroke, width, more = {}) => el('path', {
  d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more,
});
const dot = (cx, cy, r, fill, more = {}) => el('circle', { cx, cy, r, fill, stroke: 'none', ...more });
const hairOf = (look) => HAIR_STYLES[look.hairStyle] || HAIR_STYLES.bob;
const hairColorOf = (look) => look.hairColor || look.hair || '#3A2A24';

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
  if (procedureMode === 'laser') {
    return 'shrimp_goggles';
  }
  if (procedureMode === 'mask') {
    return 'brow_off';
  }
  if (procedureMode === 'whiten') {
    return 'flash_teeth';
  }
  if (procedureMode === 'lift') {
    return 'over_tight';
  }
  if (procedureMode === 'hair') {
    return 'hair_patchy';
  }
  if (procedureMode === 'brow') {
    return 'brow_leech';
  }
  if (procedureMode === 'lip') {
    return 'lip_duck';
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

const TORSO = 'M33 81Q50 73 67 81L71 133H29Z';
const ARM_L = 'M33 81C24 85 19 98 18 115V134H28V104Q30 96 34 90Z';
const ARM_R = 'M67 81C76 85 81 98 82 115V134H72V104Q70 96 66 90Z';

/** Neck, sleeves, garment and chest props, in the shared 100-wide frame */
function drawBody(look, skin, arms = 'both') {
  const { style, color: top } = resolveOutfit(look);
  const coat = style === 'coat';
  const main = coat ? '#FBFAF4' : top;
  const g = el('g');
  append(
    g,
    paper('M42.5 64H57.5V74Q58.5 78 64 80H36Q41.5 78 42.5 74Z', skin),
    paper('M42.5 66H57.5V74.5C53 78 47 78 42.5 74.5Z', SHADOW, { opacity: 0.18 }),
    arms === 'none' ? null : paper(ARM_L, shadeHex(main, 0.86)),
    paper(TORSO, main),
    paper('M60 78.5L67 81L71 133H60Z', SHADOW, { opacity: 0.12 }),
  );
  if (coat) {
    append(
      g,
      paper('M41 78.5L50 100L59 78.5Q50 75 41 78.5Z', top),
      line('M41 79L50 100L59 79', '#C9D6D6', 2),
      line('M50 100V132', '#C9D6D6', 1.6),
      line('M43 80Q44 96 50 96T57 80', '#3A647A', 2.2),
      dot(50, 97, 2.8, GOLD),
      el('rect', { x: 56, y: 104, width: 9, height: 7, rx: 1.5, fill: CORAL, stroke: 'none' }),
    );
  } else if (style.startsWith('suit') || style.startsWith('blazer')) {
    const vip = style.endsWith('vip');
    append(
      g,
      paper('M41 77.5L50 103L59 77.5Q50 74.5 41 77.5Z', CREAM),
      paper('M41 77.5L34.5 86L39 89L36.5 92L50 106L43.5 78Z', shadeHex(top, 0.76)),
      paper('M59 77.5L65.5 86L61 89L63.5 92L50 106L56.5 78Z', shadeHex(top, 0.68)),
      style.startsWith('suit') ? paper('M47.5 81H52.5L51.5 85L54 98L50 103L46 98L48.5 85Z', vip ? GOLD : CORAL) : null,
      vip ? line('M41.5 78L50 105L58.5 78', GOLD, 1.3) : null,
      vip ? paper('M61.5 97L67.5 95L68 100L62 101Z', GOLD_LIGHT) : null,
    );
  } else if (style === 'santa_coat') {
    append(
      g,
      paper('M45.5 78H54.5V134H45.5Z', CREAM),
      paper('M33 77Q50 90 67 77L69 86Q50 98 31 86Z', CREAM),
      paper('M28 117H72V125H28Z', '#26242C'),
      dot(50, 101, 2.1, GOLD),
      dot(50, 110, 2.1, GOLD),
    );
  } else if (style === 'knit' || style === 'festive_sweater') {
    append(
      g,
      line('M40.5 79.5Q50 87.5 59.5 79.5', shadeHex(top, 0.74), 4),
      style === 'knit'
        ? line('M34 96H66M33 105H67', '#FFF5DC', 2.4, { opacity: 0.72 })
        : line('M31.5 93L37.5 98L43.5 93L50 98L56.5 93L62.5 98L68.5 93M31 103L37.5 108L43.5 103L50 108L56.5 103L62.5 108L69 103', '#FFF5DC', 2.4, { opacity: 0.85 }),
    );
  } else if (style === 'turtleneck') {
    append(
      g,
      paper('M41 70Q50 75 59 70L61 82Q50 87 39 82Z', shadeHex(top, 0.88)),
      line('M41.5 73.5Q50 78 58.5 73.5', shadeHex(top, 1.14), 1.4),
    );
  } else if (style === 'shirt') {
    append(
      g,
      paper('M42.5 77.5Q50 74.5 57.5 77.5L50 88Z', skin),
      line('M42 78.5L50 88L58 78.5', '#FFF5DC', 3),
      line('M50 91V133', shadeHex(top, 0.78), 1.5),
      dot(50, 97, 1.3, '#FFF5DC'),
      dot(50, 106, 1.3, '#FFF5DC'),
    );
  } else {
    append(
      g,
      paper('M42 77.5Q50 74.5 58 77.5Q50 88 42 77.5Z', skin),
      line('M41.5 78.5Q50 89 58.5 78.5', shadeHex(top, 0.76), 2.8),
    );
  }
  const acc = look.accessory;
  if (look.festiveProp === 'festive_scarf' || acc === 'scarf') {
    append(
      g,
      paper('M54 84H64L67 110H56Z', '#33634A'),
      line('M57.5 104H65', GOLD_LIGHT, 1.8),
      paper('M35 73Q50 84 65 73L67 83Q50 94 33 83Z', '#3B7053'),
      line('M38 80Q50 88.5 62 80', '#E8645A', 1.8),
    );
  } else if (acc === 'tie') {
    g.appendChild(paper('M47 80H53L51.5 85L55 103L50 109L45 103L48.5 85Z', CORAL));
  } else if (acc === 'camera') {
    append(
      g,
      line('M38 80L45 99M62 80L55 99', PAPER_INK, 2),
      el('rect', { x: 38.5, y: 96, width: 23, height: 15, rx: 2.5, fill: PAPER_INK, stroke: 'none' }),
      el('rect', { x: 42, y: 93.5, width: 7, height: 4, rx: 1, fill: PAPER_INK, stroke: 'none' }),
      dot(50, 103.5, 5, CREAM),
      dot(50, 103.5, 3.4, '#5FA9B0'),
    );
  } else if (acc === 'badge_clip') {
    append(
      g,
      el('rect', { x: 55, y: 90, width: 11, height: 9, rx: 1.2, fill: CREAM, stroke: 'none' }),
      paper('M57 92.5H64V94.5H57ZM57 96H61.5V97.2H57Z', CORAL),
    );
  } else if (acc === 'watch') {
    append(g, paper('M18 104.5L28 105.5V111H18Z', GOLD), dot(23, 108, 3.4, CREAM));
  }
  if (arms === 'both') g.appendChild(paper(ARM_R, shadeHex(main, 0.92)));
  return g;
}

/** Ears, skull and one-sided paper shade, in the shared frame */
function drawSkull(look, skin, dark) {
  const g = el('g');
  append(
    g,
    dot(25, 49, 5, shadeHex(skin, 0.93)),
    dot(75, 49, 5, shadeHex(skin, 0.93)),
    paper(HEAD_SHAPES[look.faceShape] || HEAD_SHAPES.oval, skin),
    paper(look.faceShape === 'slim_v' ? 'M62 14Q73 20 73 34L73.5 47Q69 65 54 74Q67 48 62 14Z' : 'M62 14Q73 20 73 34L74 47Q71 66 57 73.5Q67 48 62 14Z', dark, { opacity: 0.3 }),
  );
  return g;
}

function drawBackHair(look) {
  const back = hairOf(look)[1];
  return back ? paper(BACK_HAIR[back], shadeHex(hairColorOf(look), back === 'bun' ? 0.9 : 0.78)) : null;
}

function drawFrontHair(look) {
  const g = el('g');
  append(
    g,
    paper(FRONT_HAIR[hairOf(look)[0]], SHADOW, { opacity: 0.13, transform: 'translate(0 2.6)' }),
    paper(FRONT_HAIR[hairOf(look)[0]], hairColorOf(look)),
    line('M35 17Q48 10.5 61 14.5', '#FFF8EB', 1.8, { opacity: 0.34 }),
  );
  return g;
}

/**
 * Small Full House head for people inside the rooms (eyes at y=47.5 of a 100-wide frame).
 * Long back hair is left out: place createRoomBackHair() behind the body first.
 * mood: 'calm' | 'nervous' | 'closed' | 'happy'
 */
export function createRoomHead(look = {}, mood = 'calm', { back = true } = {}) {
  const [skin, dark] = resolveSkin(look);
  const g = el('g');
  append(
    g,
    !back || look.hairStyle === 'long' ? null : drawBackHair(look),
    drawSkull(look, skin, dark),
    el('ellipse', { cx: 34.5, cy: 58, rx: 5, ry: 3, fill: look.cheek || '#F08A8A', opacity: 0.6, stroke: 'none' }),
    el('ellipse', { cx: 65.5, cy: 58, rx: 5, ry: 3, fill: look.cheek || '#F08A8A', opacity: 0.6, stroke: 'none' }),
    paper('M50 52L52.4 57.2Q50 58.4 47.6 57.2Z', dark, { opacity: 0.8 }),
  );
  if (mood === 'closed' || mood === 'happy') {
    append(
      g,
      line('M35.5 40L44.5 39.2M55.5 39.2L64.5 40', PAPER_INK, 2.3),
      line(mood === 'happy' ? 'M36 49Q40 44 44 49M56 49Q60 44 64 49' : 'M36 47Q40 50.5 44 47M56 47Q60 50.5 64 47', PAPER_INK, 2.4),
    );
  } else {
    g.appendChild(line(mood === 'nervous' ? 'M35 41L44.5 38.4M55.5 38.4L65 41' : 'M36 39.5L45 38.5M55 38.5L64 39.5', PAPER_INK, 2.3));
    for (const x of [40, 60]) {
      append(
        g,
        el('ellipse', { cx: x, cy: 47.5, rx: 4.4, ry: 3.9, fill: CREAM, stroke: 'none' }),
        dot(x + 0.3, 47.8, 3, PAPER_INK),
        dot(x + 1.3, 46.5, 1, CREAM),
      );
    }
  }
  append(g, line(mood === 'nervous' ? 'M44 64Q47 61.5 50 64T56 64' : 'M45 62.5Q50 67 55 62.5', '#A84B4B', 2.2), drawFrontHair(look));
  return g;
}

/** Small Full House torso (neck at y=66) for people inside the rooms. arms: 'both' | 'left' | 'none' */
export function createRoomBody(look = {}, arms = 'both') {
  return drawBody(look, resolveSkin(look)[0], arms);
}

/** Back hair on its own, so long hair can go behind the body */
export function createRoomBackHair(look = {}) {
  return append(el('g'), drawBackHair(look));
}

function drawEarrings(parent, look) {
  const acc = look.accessory;
  for (const x of [95, 193]) {
    if (acc === 'pearl') append(parent, dot(x, 132, 4.6, CREAM), dot(x - 1.3, 130.6, 1.4, '#FFFFFF'));
    else if (acc === 'gold_hoop' || acc === 'earring') parent.appendChild(el('circle', { cx: x, cy: 136, r: 6, fill: 'none', stroke: GOLD, 'stroke-width': 2.8 }));
    else if (acc === 'vip_gold_earring') append(parent, dot(x, 130, 3.4, GOLD), paper(`M${x} 133L${x + 5.5} 141L${x} 149L${x - 5.5} 141Z`, GOLD_LIGHT));
  }
}

function drawFacialMarks(parent, mark, hairColor, skinShade) {
  if (!mark || mark === 'none') return;
  if (mark === 'mole') parent.appendChild(dot(164, 146, 2.3, '#5B3A2E'));
  if (mark === 'eyebags' || mark === 'beard_eyebags') {
    parent.appendChild(line('M117.5 128Q125 132.5 132.5 128M155.5 128Q163 132.5 170.5 128', shadeHex(skinShade, 0.82), 2.8, { opacity: 0.8 }));
  }
  if (mark === 'mustache') {
    parent.appendChild(paper('M144 134.5Q127 132 122.5 143Q134 146.5 144 140.5Q154 146.5 165.5 143Q161 132 144 134.5Z', hairColor));
  }
  if (mark === 'beard' || mark === 'beard_eyebags') {
    append(
      parent,
      paper('M98 122Q105 138 125 137Q144 131 163 137Q183 138 190 122Q195 168 144 180Q93 168 98 122Z', hairColor),
      paper('M190 122Q195 168 144 180Q178 164 178 134Q186 130 190 122Z', SHADOW, { opacity: 0.1 }),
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
  if (acc === 'glasses') {
    append(parent, line('M108 114L99 111M180 114L189 111', '#1D3C52', 3), line('M140 115Q144 111.5 148 115', '#1D3C52', 3));
    for (const x of [108.5, 147.5]) {
      append(
        parent,
        el('rect', { x, y: 103.5, width: 32, height: 27, rx: 12, fill: CREAM, 'fill-opacity': 0.2, stroke: '#1D3C52', 'stroke-width': 3.2 }),
        line(`M${x + 6} 115L${x + 12} 108.5`, '#FFFFFF', 2.4, { opacity: 0.7 }),
      );
    }
  } else if (acc === 'sunglasses') {
    append(
      parent,
      paper('M97 106H191V112H97Z', '#26242C'),
      paper('M105 105H141.5V116Q140 132 124 132T105 116ZM146.5 105H183V116Q180 132 164 132T146.5 116Z', '#26242C'),
      line('M112 111L118 111M153.5 111L159.5 111', CREAM, 3, { opacity: 0.6 }),
    );
  }
  if (acc === 'hairclip') {
    append(parent, paper('M165 60L189 71L182 83L160 71Z', GOLD), line('M168 66L181 73', GOLD_LIGHT, 2.6));
  } else if (acc === 'star_clip') {
    parent.appendChild(el('polygon', {
      points: '0,-13 3.8,-4 13,-3.2 5.8,2.6 8,12 0,6.6 -8,12 -5.8,2.6 -13,-3.2 -3.8,-4', fill: GOLD, stroke: 'none', transform: 'translate(174 70) rotate(10)',
    }));
  } else if (acc === 'santa_ribbon') {
    const g = el('g', { transform: 'translate(170 62) rotate(18)' });
    append(g, paper('M0 0L-22 -13V13ZM0 0L22 -13V13Z', '#D3404C'), paper('M-22 -13V13L-14 0ZM22 -13V13L14 0Z', '#A92F3B'), dot(0, 0, 6, GOLD));
    parent.appendChild(g);
  }
  if (acc === 'santa_hat' || festive === 'santa_hat') {
    append(
      parent,
      paper('M94 80Q108 38 150 39Q198 42 210 78Q198 66 190 82Z', '#C93A44'),
      paper('M150 39Q198 42 210 78Q198 66 190 82L168 76Q172 54 150 39Z', '#A22E36', { opacity: 0.6 }),
      paper('M92 78Q144 58 196 78Q202 92 193 95Q144 77 95 95Q86 92 92 78Z', CREAM),
      dot(209, 82, 11, CREAM),
      dot(212, 85, 6, '#E5DCCB', { opacity: 0.7 }),
    );
  }
  if (acc === 'reindeer_headband' || festive === 'reindeer_headband') {
    append(
      parent,
      line('M106 66Q90 60 88 42M94 55L79 54M182 66Q198 60 200 42M194 55L209 54', '#8A5A3A', 7),
      line('M98 82Q104 50 144 48T190 82', '#C93A44', 7),
      el('ellipse', { cx: 134, cy: 49, rx: 9, ry: 4.6, fill: '#3B7053', transform: 'rotate(-14 134 49)', stroke: 'none' }),
      el('ellipse', { cx: 154, cy: 49, rx: 9, ry: 4.6, fill: '#3B7053', transform: 'rotate(14 154 49)', stroke: 'none' }),
      dot(144, 49, 5, '#F2C14E'),
    );
  }
}

/** Round paper eye; lid 0..1 closes it from the top */
function drawEye(cx, cy, { lid = 0, shift = 0, lift = 0, size = 1, lidFill, lash = false } = {}) {
  const rx = 9.2 * size;
  const ry = 8.2 * size;
  const g = el('g');
  append(
    g,
    el('ellipse', { cx, cy, rx, ry, fill: CREAM, stroke: 'none' }),
    dot(cx + shift, cy + 0.6 - lift, 6.1 * size, PAPER_INK),
    dot(cx + shift + 2.1, cy - 1.9 - lift, 2.1 * size, CREAM),
  );
  if (lid > 0) {
    const y = cy - ry + ry * 2 * lid;
    const half = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    append(
      g,
      paper(`M${cx - half - 1} ${y}A${rx + 1} ${ry + 1} 0 0 1 ${cx + half + 1} ${y}Z`, lidFill),
      line(`M${cx - half - 1} ${y}H${cx + half + 1}`, PAPER_INK, 2.8),
    );
  }
  if (lash) {
    const s = cx < 144 ? -1 : 1;
    g.appendChild(line(`M${cx + s * (rx - 1.4)} ${cy - 3.6}L${cx + s * (rx + 3)} ${cy - 6.6}`, PAPER_INK, 2.6));
  }
  return g;
}

function drawBrows(svg, look, expr, defect) {
  const w = look.brows === 'thick' || look.brow === 'thick' ? 6 : look.brows === 'soft' ? 3.8 : 4.4;
  let d;
  if (defect === 'brow_off') {
    // Mask fail: the left brow jumps in surprise, the right one left a clean, shiny patch
    const [skin] = resolveSkin(look);
    d = 'M112 95.500Q122 84.500 135 92';
    append(
      svg,
      paper('M151.500 98.500Q162 88.500 175.500 95.500Q179 99 175.500 102.500Q164 96.500 155 103Q149.500 102.500 151.500 98.500Z', shadeHex(skin, 0.9)),
      paper('M153 98.500Q163 90.500 174.500 96.500Q177 99 174.500 101Q163.500 95.500 154.500 101.500Q151 101 153 98.500Z', '#FFF1E4'),
      paper('M166 84.500L167.600 89.400L172.500 91L167.600 92.600L166 97.500L164.400 92.600L159.500 91L164.400 89.400Z', GOLD_LIGHT),
    );
  } else if (defect === 'over_tight') d = 'M110 93Q121 82.500 135 92M178 93Q167 82.500 153 92'; // pulled up to the hairline
  else if (defect === 'uneven_brow') d = 'M112 91Q124 80 135 89M153 109Q164 106 176 113';
  else if (defect === 'stiff_smile') d = 'M114 103H135M153 94Q165 85 176 94';
  else if (expr === 'annoyed') d = 'M113 97L135 104.5M175 97L153 104.5';
  else if (expr === 'suspicious') d = 'M114 104.5L135 104M153 97Q165 89 176 97';
  else if (expr === 'awkward') d = 'M113 104.5Q123 99 134 96M175 104.5Q165 99 154 96';
  else if (expr === 'happy') d = 'M114 100Q124 93 135 97.5M174 100Q164 93 153 97.5';
  else if (look.brows === 'flat') d = 'M114 101H135M153 101H174';
  else if (look.brows === 'arch') d = 'M113 102Q126 92 135 99.5M175 102Q162 92 153 99.5';
  else if (look.brows === 'sharp') d = 'M113 98L135 102M175 98L153 102';
  else d = 'M114 101.5Q124 97 135 99.5M174 101.5Q164 97 153 99.5';
  svg.appendChild(line(d, PAPER_INK, w));
}

function drawEyes(svg, look, { expr, mood, defect, skin }) {
  const lash = look.gender !== 'm';
  const lidFill = shadeHex(skin, 0.92);
  if (mood === 'glow') {
    append(svg, line('M116 120Q125 108.5 134 120M154 120Q163 108.5 172 120', PAPER_INK, 4.4));
    if (lash) svg.appendChild(line('M116 119L111.5 116M172 119L176.5 116', PAPER_INK, 2.6));
  } else if (defect === 'brow_off') {
    // Both eyes look up at the spot where the brow used to be
    append(svg, drawEye(125, 117, { size: 1.04, shift: 2.6, lift: 1.2, lash }), drawEye(163, 117, { size: 1.16, shift: 1, lift: 2.4, lash }));
  } else if (defect === 'flash_teeth') {
    // Squinting at their own smile
    append(svg, drawEye(125, 117, { lid: 0.5, lidFill }), drawEye(163, 117, { lid: 0.5, lidFill }));
  } else if (defect === 'over_tight') {
    // Wide, startled eyes stretched sideways, both looking down at the smile
    append(
      svg,
      paper('M106 109.500Q112 102.500 123 102.500Q136.500 103.500 136.500 116Q134.500 127.500 124 127.500Q112 126.500 106 109.500Z', CREAM),
      paper('M182 109.500Q176 102.500 165 102.500Q151.500 103.500 151.500 116Q153.500 127.500 164 127.500Q176 126.500 182 109.500Z', CREAM),
      dot(126, 118.5, 5, PAPER_INK),
      dot(162, 118.5, 5, PAPER_INK),
      dot(127.8, 116.6, 1.7, CREAM),
      dot(163.8, 116.6, 1.7, CREAM),
      line('M104.500 109.500Q112 101.500 123 101.800Q131 102 134.500 106.500M183.500 109.500Q176 101.500 165 101.800Q157 102 153.500 106.500', PAPER_INK, 2.6),
    );
  } else if (defect === 'uneven_brow') {
    append(svg, drawEye(125, 116, { size: 1.14, lash }), drawEye(163, 119, { lid: 0.55, lidFill: '#EDA39A' }));
  } else if (defect === 'stiff_smile') {
    append(svg, drawEye(125, 117, { lid: 0.42, lidFill }), drawEye(163, 116, { size: 1.12, lash }));
  } else if (defect === 'one_cheek') {
    append(svg, drawEye(125, 117, { size: 1.06, shift: 2.4, lash }), drawEye(163, 117, { lid: 0.34, lidFill, shift: 2 }));
  } else if (expr === 'suspicious') {
    append(svg, drawEye(125, 117, { lid: 0.42, lidFill, shift: 2.8 }), drawEye(163, 117, { lid: 0.3, lidFill, shift: 2.8 }));
  } else if (expr === 'annoyed') {
    append(svg, drawEye(125, 117, { lid: 0.36, lidFill }), drawEye(163, 117, { lid: 0.36, lidFill }));
  } else if (expr === 'awkward') {
    append(svg, drawEye(125, 117, { size: 1.06, shift: -1.6, lash }), drawEye(163, 117, { size: 1.06, shift: -1.6, lash }));
  } else {
    const size = expr === 'happy' ? 1.08 : 1;
    append(svg, drawEye(125, 117, { size, lash }), drawEye(163, 117, { size, lash }));
  }
}

function drawMouth(svg, look, { expr, mood, defect }) {
  const lip = String(look.facialMark || '').startsWith('beard') ? '#C4504E' : '#A84B4B';
  if (defect === 'stiff_smile') {
    append(
      svg,
      paper('M129 151Q148 153 163 139Q163 155 146 158Q133 159 129 151Z', '#D95C66'),
      paper('M133 152Q149 153 161 143L160 147.5Q149 156 134 154.5Z', CREAM),
    );
  } else if (defect === 'over_tight') {
    // A smile that ends at the ears and will not come down, cheeks pushed up into two buns
    append(
      svg,
      dot(107, 130, 8.5, '#F08A8A'),
      dot(181, 130, 8.5, '#F08A8A'),
      paper('M99 127Q112 145 144 145T189 127Q185 166 144 167T99 127Z', '#D95C66'),
      paper('M105 135.500Q118 148 144 148T183 135.500Q176 162 144 162.500T105 135.500Z', CREAM),
      paper('M120 146H121.200V158H120ZM131.500 147.500H132.700V161.500H131.500ZM143.400 148H144.600V162.500H143.400ZM155.300 147.500H156.500V161.500H155.300ZM166.800 146H168V158H166.800Z', '#D9C9B8'),
    );
  } else if (defect === 'flash_teeth') {
    // Two-tone paper light fans out of the grin, below the squinting eyes and over the shoulders
    append(
      svg,
      paper('M128 150L58 120L52 144ZM160 150L230 120L236 144ZM128 157L60 168L74 192ZM160 157L228 168L214 192ZM138 160L112 212H136ZM150 160L176 212H152Z', GOLD_LIGHT),
      paper('M128 151L56 127L54 138ZM160 151L232 127L234 138ZM128 157L65 175L71 185ZM160 157L223 175L217 185ZM138 160L118 212H129ZM150 160L170 212H159Z', '#FFF9DC'),
      paper('M115 140.5Q144 147 173 140.5Q172 169 144 169T115 140.5Z', '#D95C66'),
      paper('M118.5 144Q144 149.5 169.5 144Q167.5 165 144 165T118.5 144Z', '#FFFFFF'),
      paper('M126.3 145.5H127.3V159H126.3ZM134.8 146.5H135.8V163H134.8ZM143.5 147H144.5V164.5H143.5ZM152.2 146.5H153.2V163H152.2ZM160.7 145.5H161.7V159H160.7Z', '#BDE6F3'),
      paper('M157 136L160 147L171 150L160 153L157 164L154 153L143 150L154 147Z', GOLD_LIGHT),
      paper('M157 140L159 148L167 150L159 152L157 160L155 152L147 150L155 148Z', '#FFFFFF'),
    );
  } else if (mood === 'glow') {
    append(
      svg,
      paper('M129 143.5Q144 148 159 143.5Q159 161 144 161T129 143.5Z', '#D95C66'),
      paper('M132 146Q144 149 156 146V149.5Q144 152.5 132 149.5Z', CREAM),
    );
  } else if (expr === 'happy') {
    append(
      svg,
      paper('M132 145Q144 148.5 156 145Q155 157 144 157T132 145Z', '#D95C66'),
      paper('M134.5 146.5Q144 149 153.5 146.5V149Q144 151.5 134.5 149Z', CREAM),
    );
  } else {
    const d = expr === 'annoyed' ? 'M134 152Q144 144.5 154 152'
      : expr === 'suspicious' ? 'M134 150Q146 151 155 145.5'
        : expr === 'awkward' ? 'M132 150Q138 144.5 144 150T156 150'
          : 'M134 146.5Q144 154.5 154 146.5';
    svg.appendChild(line(d, lip, 4));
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
  browOff = false, // mask minigame: the brow is gone, without the result overlays
} = {}) {
  const vb = compact ? '64 37 160 168.89' : '44 36 200 218';
  const [skin, skinShade] = resolveSkin(look);
  const hairColor = hairColorOf(look);
  const activeDefect = mood === 'wild_fail'
    ? resolveDefectType(procedureMode, defectType || failStyle)
    : browOff ? 'brow_off' : null;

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
    cy: compact ? 122 : 140,
    r: compact ? 76 : 88,
    fill: `url(#${bgId})`,
    stroke: 'none',
  }));

  const puffed = activeDefect === 'one_cheek';
  const place = (at, ...kids) => append(el('g', { transform: at }), ...kids);
  const [front, back] = hairOf(look);
  const headD = HEAD_SHAPES[look.faceShape] || HEAD_SHAPES.oval;

  // Layer 1: one cut-paper cast shadow behind the whole silhouette
  const cast = el('g', { fill: SHADOW, opacity: 0.15, transform: 'translate(4 4.5)', stroke: 'none' });
  append(
    cast,
    place(HEAD_AT, back ? el('path', { d: BACK_HAIR[back] }) : null, el('path', { d: headD }), el('path', { d: FRONT_HAIR[front] })),
    place(BODY_AT, el('path', { d: `${TORSO}${ARM_L}${ARM_R}` })),
  );
  svg.appendChild(cast);

  // Layer 2: back hair, body, skull
  append(
    svg,
    place(HEAD_AT, drawBackHair(look)),
    place(BODY_AT, drawBody(look, skin)),
    puffed ? el('ellipse', { cx: 181, cy: 141, rx: 21, ry: 20, fill: shadeHex(skin, 0.95), stroke: 'none' }) : null,
    place(HEAD_AT, drawSkull(look, skin, skinShade)),
  );
  drawEarrings(svg, look);
  if (puffed) {
    append(
      svg,
      el('ellipse', { cx: 179, cy: 141, rx: 19, ry: 18, fill: skin, stroke: 'none' }),
      line('M168 157Q180 164 193 153', skinShade, 3, { opacity: 0.8 }),
    );
  }

  // Layer 3: cheeks (the laser result looks up the first ellipse by these numbers), marks, nose
  const blushCol = look.cheek || '#F08A8A';
  const blushOp = mood === 'glow' ? 0.72 : (look.gender === 'm' ? 0.42 : 0.58);
  append(
    svg,
    el('ellipse', { cx: 118, cy: 136, rx: 9.5, ry: 5.6, fill: blushCol, opacity: blushOp, stroke: 'none' }),
    el('ellipse', { cx: puffed ? 180 : 170, cy: puffed ? 138 : 136, rx: puffed ? 14 : 9.5, ry: puffed ? 9.5 : 5.6, fill: blushCol, opacity: puffed ? 0.75 : blushOp, stroke: 'none' }),
  );
  drawFacialMarks(svg, look.facialMark, hairColor, skinShade);

  // Layer 4: features
  drawEyes(svg, look, { expr: activeExpr, mood, defect: activeDefect, skin });
  svg.appendChild(activeDefect === 'crooked_nose'
    ? append(el('g'), paper('M143 117L161 133Q152 139 143 134Z', shadeHex(skinShade, 0.92)), line('M144 117L160 133L149 136', '#8E6248', 2.8))
    : paper('M144 123.5L149 133.5Q144 136 139 133.5Z', shadeHex(skinShade, 0.95), { opacity: 0.85 }));
  drawMouth(svg, look, { expr: activeExpr, mood, defect: activeDefect });

  // Layer 5: front hair, then brows on top so the mood always reads
  svg.appendChild(place(HEAD_AT, drawFrontHair(look)));
  drawBrows(svg, look, activeExpr, activeDefect);
  if (activeExpr === 'awkward' && mood !== 'glow') {
    append(svg, paper('M184 88Q194 102 184 106Q174 102 184 88Z', '#6CC9E8'), dot(181.5, 100.5, 1.8, CREAM));
  }

  // Layer 6: glasses, clips and hats
  drawHeadAccessory(svg, look);

  // Layer 7: Before / After Overlays (strictly mode-matched, zero blood!)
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
    } else if (activeDefect === 'over_tight') {
      // Lift fail: two tapes still hold the corners of the smile up
      for (const at of ['translate(101 129) rotate(-112)', 'translate(187 129) scale(-1 1) rotate(-112)']) {
        append(
          svg,
          append(
            el('g', { transform: at, 'data-prop': 'lift_tape' }),
            paper('M-4 -4H36V7.500H-4Z', SHADOW, { opacity: 0.14 }),
            paper('M-3 -5.500L-6.500 -3.500L-4 -1.500L-6.500 0.500L-4 2.500L-6.500 4.500L-3 5.500H34V-5.500Z', '#FBE3D0'),
            paper('M-2 -3.800H32V-1.600H-2Z', CREAM),
            paper('M32 -7H41Q44 -7 44 -4V4Q44 7 41 7H32Z', '#4FA9C4'),
            paper('M35.500 -3.500L40 0L35.500 3.500Z', CREAM),
          ),
        );
      }
    } else if (activeDefect === 'crooked_nose') {
      // Surgery fail: kraft nose splint + clear tape + cute star plaster
      drawNoseSplint(svg);
      drawStarPlaster(svg, 172, 142, -12, 0.85);
    }
  }

  // Layer 8: Interactive dashed clue rings during consult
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
