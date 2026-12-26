/**
 * Static 2D Layered Paper-Cut SVG Art for "สายลับย่านคลินิก" (v0.7.0)
 * - Pure Vanilla JS ES module using document.createElementNS + textContent only
 * - Matte stacked cardstock with crisp offset shadows (no filters, no blur, no emojis)
 * - All stroked paths use stroke-width >= 1.5 to stay crisp on mobile 390x844
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const PAL = Object.freeze({
  cream: '#FFFDF8',
  creamWarm: '#FAF2E3',
  creamShade: '#EAE1D0',
  sage: '#3D7872',
  sageLight: '#5E9B92',
  sageDark: '#26534F',
  sageSoft: '#D8ECE6',
  mintBright: '#4AD69B',
  coral: '#DF745C',
  coralLight: '#EE957F',
  coralDark: '#B34F3A',
  coralBright: '#F25C43',
  coralSoft: '#FBE5DD',
  gold: '#F0BC4A',
  goldBright: '#FFD662',
  goldDark: '#BC881E',
  goldSoft: '#FDF3D8',
  navy: '#223544',
  navyMid: '#314A5E',
  navyLight: '#47657C',
  navyDark: '#162430',
  shadow: '#142030',
  skin: '#F5CCA8',
  skinShade: '#E2B089',
  skinBlush: '#F0A490',
  kraft: '#C9A077',
  kraftLight: '#DDB892',
  kraftDark: '#9D744E',
  steel: '#9FB0B8',
  steelLight: '#CFDCE2',
  steelDark: '#6A7D87',
  shiba: '#E59A4B',
  shibaDark: '#C67B31',
});

const FONT_STACK = "'Kanit', 'Noto Sans Thai', system-ui, -apple-system, sans-serif";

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

function createSvgRoot(viewBox, attrs = {}) {
  return el('svg', {
    xmlns: SVG_NS,
    viewBox,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    ...attrs,
  });
}

function starPath(cx, cy, rOuter, rInner, points = 5) {
  const step = Math.PI / points;
  let d = '';
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = -Math.PI / 2 + i * step;
    const x = (cx + Math.cos(angle) * r).toFixed(2);
    const y = (cy + Math.sin(angle) * r).toFixed(2);
    d += `${i === 0 ? 'M' : 'L'}${x} ${y} `;
  }
  return `${d}Z`;
}

function sparklePath(cx, cy, r) {
  const inner = r * 0.28;
  return [
    `M${cx} ${cy - r}`,
    `L${cx + inner} ${cy - inner}`,
    `L${cx + r} ${cy}`,
    `L${cx + inner} ${cy + inner}`,
    `L${cx} ${cy + r}`,
    `L${cx - inner} ${cy + inner}`,
    `L${cx - r} ${cy}`,
    `L${cx - inner} ${cy - inner}Z`,
  ].join(' ');
}

function truncateText(str, maxLen) {
  const clean = String(str || '').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

/**
 * Shared disguised character bust (centered in an 80x80 local coordinate box)
 * Used in both createDisguiseBadgeSvg and createPolaroidEvidenceSvg
 */
function buildDisguiseCharacter(disguiseId, { caught = false } = {}) {
  const g = el('g');
  const id = ['consult_guest', 'delivery_rep', 'secret_reviewer'].includes(disguiseId)
    ? disguiseId
    : 'consult_guest';

  if (id === 'consult_guest') {
    // Tote bag peeking behind right shoulder
    append(g,
      el('path', {
        d: 'M53 45 C53 38 63 38 63 45',
        fill: 'none',
        stroke: PAL.kraftDark,
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
      el('rect', {
        x: 50.5, y: 46.5, width: 17, height: 19, rx: 3,
        fill: PAL.shadow, opacity: 0.16,
      }),
      el('rect', {
        x: 49, y: 45, width: 17, height: 19, rx: 3,
        fill: PAL.kraftLight,
      }),
      el('rect', {
        x: 49, y: 45, width: 17, height: 5, rx: 2,
        fill: PAL.kraft,
      }),
      el('circle', { cx: 57.5, cy: 55.5, r: 3, fill: PAL.creamWarm })
    );

    // Casual pastel cardigan shoulders
    append(g,
      el('path', {
        d: 'M17 70 C18 54 27 49 40 49 C53 49 62 54 63 70 Z',
        fill: PAL.shadow, opacity: 0.14, transform: 'translate(1.5, 2)',
      }),
      el('path', {
        d: 'M17 70 C18 54 27 49 40 49 C53 49 62 54 63 70 Z',
        fill: PAL.sageSoft,
      }),
      el('path', {
        d: 'M31 49 L40 60 L49 49 Z',
        fill: PAL.cream,
      }),
      // Tote strap across chest
      el('path', {
        d: 'M46 50 L54 68',
        fill: 'none',
        stroke: PAL.kraftDark,
        'stroke-width': 3,
        'stroke-linecap': 'round',
      })
    );

    // Neck & head (paper-cut oval with soft neck shadow)
    append(g,
      el('rect', { x: 36, y: 43, width: 8, height: 8, rx: 3, fill: PAL.skinShade }),
      el('ellipse', { cx: 41.2, cy: 35.5, rx: 13.5, ry: 14, fill: PAL.shadow, opacity: 0.14 }),
      el('ellipse', { cx: 40, cy: 34, rx: 13.5, ry: 14, fill: PAL.skin }),
      el('circle', { cx: 26.5, cy: 35, r: 2.8, fill: PAL.skinShade }),
      el('circle', { cx: 53.5, cy: 35, r: 2.8, fill: PAL.skinShade }),
      // Side hair tufts so cap reads clearly as a cap
      el('path', { d: 'M27 28 C25 32 26 36 28 38 L29 29 Z', fill: PAL.navyDark }),
      el('path', { d: 'M53 28 C55 32 54 36 52 38 L51 29 Z', fill: PAL.navyDark })
    );

    // Baseball cap (layered sage + cream highlight + brim)
    append(g,
      el('path', {
        d: 'M25 27 C26 15 33 11 40 11 C47 11 54 15 55 27 Z',
        fill: PAL.sage,
      }),
      el('path', {
        d: 'M32 13 C36 12 41 12 45 14 C42 18 35 18 32 13 Z',
        fill: PAL.sageLight,
      }),
      el('circle', { cx: 40, cy: 11, r: 2.2, fill: PAL.gold }),
      // Cap visor shadow + visor
      el('path', {
        d: 'M24 27 C34 23 48 23 60 28 C57 31 44 29 24 27 Z',
        fill: PAL.shadow, opacity: 0.18, transform: 'translate(0, 1.8)',
      }),
      el('path', {
        d: 'M23 26.5 C34 22 49 22 61 27.5 C57 30.5 43 28.5 23 26.5 Z',
        fill: PAL.sageDark,
      }),
      el('path', {
        d: 'M29 24.8 C38 23 47 23.2 54 25.5',
        fill: 'none',
        stroke: PAL.cream,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        opacity: 0.7,
      })
    );

    // Sunglasses (navy lenses + cream glint)
    append(g,
      el('rect', { x: 28.5, y: 31.5, width: 10, height: 7, rx: 3, fill: PAL.navyDark }),
      el('rect', { x: 41.5, y: 31.5, width: 10, height: 7, rx: 3, fill: PAL.navyDark }),
      el('line', { x1: 38.2, y1: 34.5, x2: 41.8, y2: 34.5, stroke: PAL.navyDark, 'stroke-width': 2 }),
      el('line', { x1: 30.5, y1: 36.2, x2: 33.8, y2: 33, stroke: PAL.cream, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.75 }),
      el('line', { x1: 43.5, y1: 36.2, x2: 46.8, y2: 33, stroke: PAL.cream, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.75 })
    );

    // Mouth (smirk when stealth, surprised O when caught)
    if (caught) {
      g.appendChild(el('circle', { cx: 40, cy: 42.5, r: 2.3, fill: PAL.coralDark }));
    } else {
      g.appendChild(el('path', {
        d: 'M36.5 41.5 Q40.5 44 44 41',
        fill: 'none',
        stroke: PAL.coralDark,
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
      }));
    }
  } else if (id === 'delivery_rep') {
    // Delivery jacket shoulders (coral + cream racing stripe)
    append(g,
      el('path', {
        d: 'M16 70 C17 54 26 49 38 49 C50 49 58 54 60 70 Z',
        fill: PAL.shadow, opacity: 0.14, transform: 'translate(1.5, 2)',
      }),
      el('path', {
        d: 'M16 70 C17 54 26 49 38 49 C50 49 58 54 60 70 Z',
        fill: PAL.coral,
      }),
      el('path', {
        d: 'M31 49 L38 59 L45 49 Z',
        fill: PAL.cream,
      }),
      el('rect', { x: 24, y: 55, width: 6, height: 15, rx: 1.5, fill: PAL.goldBright })
    );

    // Neck & head
    append(g,
      el('rect', { x: 34, y: 42.5, width: 8, height: 8, rx: 3, fill: PAL.skinShade }),
      el('ellipse', { cx: 39.2, cy: 35, rx: 12.8, ry: 13.2, fill: PAL.shadow, opacity: 0.14 }),
      el('ellipse', { cx: 38, cy: 33.8, rx: 12.8, ry: 13.2, fill: PAL.skin }),
      el('circle', { cx: 25.5, cy: 35, r: 2.5, fill: PAL.skinShade }),
      el('circle', { cx: 50.5, cy: 35, r: 2.5, fill: PAL.skinShade })
    );

    // Rider helmet (coral shell + cream stripe + sage visor)
    append(g,
      el('path', {
        d: 'M23 32 C22 17 29 11 38 11 C47 11 54 17 53 32 C50 26 45 24 38 24 C31 24 26 26 23 32 Z',
        fill: PAL.coralDark,
      }),
      el('path', {
        d: 'M24 30 C24 18 30 12 38 12 C46 12 52 18 52 30 C49 25 44 23.5 38 23.5 C32 23.5 27 25 24 30 Z',
        fill: PAL.coral,
      }),
      el('rect', { x: 35.8, y: 12.5, width: 4.4, height: 11, rx: 2, fill: PAL.cream }),
      // Tinted helmet visor flipped half-up
      el('path', {
        d: 'M26 24 C32 21 44 21 50 24 L49 29 C43 27 33 27 27 29 Z',
        fill: PAL.navy,
      }),
      el('path', {
        d: 'M29 25.5 L35 23.5',
        fill: 'none',
        stroke: PAL.cream,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        opacity: 0.75,
      })
    );

    // Eyes & expression
    append(g,
      el('circle', { cx: 33.5, cy: 35, r: 1.9, fill: PAL.navyDark }),
      el('circle', { cx: 42.5, cy: 35, r: 1.9, fill: PAL.navyDark }),
      el('circle', { cx: 30, cy: 38.5, r: 2.2, fill: PAL.skinBlush, opacity: 0.55 }),
      el('circle', { cx: 46, cy: 38.5, r: 2.2, fill: PAL.skinBlush, opacity: 0.55 })
    );
    if (caught) {
      g.appendChild(el('circle', { cx: 38, cy: 41.5, r: 2.2, fill: PAL.coralDark }));
    } else {
      g.appendChild(el('path', {
        d: 'M34.5 40.5 Q38 43.2 41.5 40.5',
        fill: 'none',
        stroke: PAL.coralDark,
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
      }));
    }

    // Parcel box held in front-right (kraft cardstock + cream tape)
    append(g,
      el('rect', {
        x: 45.5, y: 47.5, width: 22, height: 19, rx: 2.5,
        fill: PAL.shadow, opacity: 0.18,
      }),
      el('rect', {
        x: 44, y: 46, width: 22, height: 19, rx: 2.5,
        fill: PAL.kraft,
      }),
      el('rect', {
        x: 44, y: 46, width: 22, height: 5.5, rx: 2,
        fill: PAL.kraftLight,
      }),
      el('rect', {
        x: 52.5, y: 46, width: 5, height: 19,
        fill: PAL.creamWarm, opacity: 0.9,
      }),
      el('rect', {
        x: 46.5, y: 55.5, width: 5, height: 3.5, rx: 0.8,
        fill: PAL.cream,
      })
    );
  } else {
    // secret_reviewer: Spy trench coat + notebook + compact camera
    append(g,
      el('path', {
        d: 'M15 70 C16 53 26 48 40 48 C54 48 64 53 65 70 Z',
        fill: PAL.shadow, opacity: 0.16, transform: 'translate(1.5, 2)',
      }),
      el('path', {
        d: 'M15 70 C16 53 26 48 40 48 C54 48 64 53 65 70 Z',
        fill: PAL.navyMid,
      }),
      // Upturned trench coat lapels
      el('path', { d: 'M27 45 L39 58 L32 61 L23 50 Z', fill: PAL.navy }),
      el('path', { d: 'M53 45 L41 58 L48 61 L57 50 Z', fill: PAL.navy }),
      el('path', { d: 'M34 49 L40 57 L46 49 Z', fill: PAL.creamWarm }),
      // Gold coat buttons
      el('circle', { cx: 35, cy: 63, r: 1.7, fill: PAL.gold }),
      el('circle', { cx: 45, cy: 63, r: 1.7, fill: PAL.gold })
    );

    // Neck & head
    append(g,
      el('rect', { x: 36, y: 42, width: 8, height: 8, rx: 3, fill: PAL.skinShade }),
      el('ellipse', { cx: 41.2, cy: 34.5, rx: 13, ry: 13.5, fill: PAL.shadow, opacity: 0.14 }),
      el('ellipse', { cx: 40, cy: 33.2, rx: 13, ry: 13.5, fill: PAL.skin }),
      // Hair strands under spy fedora
      el('path', { d: 'M27 27 C26 31 26.5 34 28.5 36 L29 27 Z', fill: PAL.navyDark }),
      el('path', { d: 'M53 27 C54 31 53.5 34 51.5 36 L51 27 Z', fill: PAL.navyDark })
    );

    // Spy fedora hat (navy + gold band)
    append(g,
      el('path', {
        d: 'M26 24 L29 12 C34 10 46 10 51 12 L54 24 Z',
        fill: PAL.navy,
      }),
      el('rect', { x: 27, y: 19.5, width: 26, height: 3.8, rx: 1.2, fill: PAL.gold }),
      el('ellipse', { cx: 40, cy: 24.5, rx: 20, ry: 4.2, fill: PAL.navyDark }),
      el('path', {
        d: 'M25 23.8 C34 22.2 46 22.2 55 23.8',
        fill: 'none',
        stroke: PAL.navyLight,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
      })
    );

    // Keen reviewer eyes + brows
    append(g,
      el('path', { d: 'M31 30.5 L37 31.8', stroke: PAL.navyDark, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      el('path', { d: 'M49 30.5 L43 31.8', stroke: PAL.navyDark, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      el('circle', { cx: 34.5, cy: 34.5, r: 1.9, fill: PAL.navyDark }),
      el('circle', { cx: 45.5, cy: 34.5, r: 1.9, fill: PAL.navyDark })
    );
    if (caught) {
      g.appendChild(el('circle', { cx: 40, cy: 41.2, r: 2.2, fill: PAL.coralDark }));
    } else {
      g.appendChild(el('path', {
        d: 'M36.5 40.5 L43.5 39.8',
        fill: 'none',
        stroke: PAL.coralDark,
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
      }));
    }

    // Small ruled notebook (bottom-left)
    append(g,
      el('rect', { x: 14.5, y: 50.5, width: 15, height: 18, rx: 2, fill: PAL.shadow, opacity: 0.18 }),
      el('rect', { x: 13, y: 49, width: 15, height: 18, rx: 2, fill: PAL.cream }),
      el('rect', { x: 13, y: 49, width: 3.5, height: 18, rx: 1, fill: PAL.coral }),
      el('line', { x1: 18.5, y1: 54, x2: 25.5, y2: 54, stroke: PAL.steel, 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      el('line', { x1: 18.5, y1: 58.5, x2: 25.5, y2: 58.5, stroke: PAL.steel, 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      el('line', { x1: 18.5, y1: 63, x2: 23.5, y2: 63, stroke: PAL.steel, 'stroke-width': 1.5, 'stroke-linecap': 'round' })
    );

    // Compact spy camera (bottom-right)
    append(g,
      el('rect', { x: 50.5, y: 53.5, width: 17, height: 12.5, rx: 2.5, fill: PAL.shadow, opacity: 0.2 }),
      el('rect', { x: 54, y: 50, width: 6, height: 3.5, rx: 1, fill: PAL.navyDark }),
      el('rect', { x: 49, y: 52, width: 17, height: 12.5, rx: 2.5, fill: PAL.navyDark }),
      el('circle', { cx: 57.5, cy: 58.3, r: 4.2, fill: PAL.steelLight }),
      el('circle', { cx: 57.5, cy: 58.3, r: 2.6, fill: PAL.sage }),
      el('circle', { cx: 63, cy: 54.6, r: 1.3, fill: PAL.goldBright })
    );
  }

  // Star-shaped plaster on cheek if caught (no blood/violence)
  if (caught) {
    const px = id === 'delivery_rep' ? 44.5 : 46.5;
    const py = 38.5;
    const plaster = el('g', { transform: `rotate(-14 ${px} ${py})` });
    append(plaster,
      el('rect', { x: px - 5.2, y: py - 2.6, width: 10.4, height: 5.2, rx: 2.2, fill: PAL.shadow, opacity: 0.16, transform: 'translate(0.7, 0.9)' }),
      el('rect', { x: px - 5.2, y: py - 2.6, width: 10.4, height: 5.2, rx: 2.2, fill: PAL.creamWarm, stroke: PAL.goldDark, 'stroke-width': 1.5 }),
      el('path', { d: starPath(px, py, 2.3, 1.0, 5), fill: PAL.coral })
    );
    g.appendChild(plaster);
  }

  return g;
}

/**
 * 1. Disguise Badge SVG (80x80)
 * @param {'consult_guest'|'delivery_rep'|'secret_reviewer'} disguiseId
 * @param {{ size?: number }} [opts]
 */
export function createDisguiseBadgeSvg(disguiseId, { size = 72 } = {}) {
  const id = ['consult_guest', 'delivery_rep', 'secret_reviewer'].includes(disguiseId)
    ? disguiseId
    : 'consult_guest';

  const bgMap = {
    consult_guest: { outer: PAL.sageSoft, inner: PAL.creamWarm, ring: PAL.sage },
    delivery_rep: { outer: PAL.coralSoft, inner: PAL.creamWarm, ring: PAL.coral },
    secret_reviewer: { outer: PAL.goldSoft, inner: PAL.creamWarm, ring: PAL.navy },
  };
  const theme = bgMap[id];

  const svg = createSvgRoot('0 0 80 80', {
    width: size,
    height: size,
    'aria-label': `disguise-${id}`,
  });

  // Layered circular cardstock badge
  append(svg,
    el('circle', { cx: 41.5, cy: 42, r: 35, fill: PAL.shadow, opacity: 0.14 }),
    el('circle', { cx: 40, cy: 40, r: 35, fill: theme.outer }),
    el('circle', { cx: 40, cy: 40, r: 30.5, fill: theme.inner }),
    el('circle', {
      cx: 40, cy: 40, r: 33.2,
      fill: 'none',
      stroke: theme.ring,
      'stroke-width': 2,
      'stroke-dasharray': '5 3',
    })
  );

  // Character bust positioned neatly inside the badge
  const charWrap = el('g', { transform: 'translate(0, 2)' });
  charWrap.appendChild(buildDisguiseCharacter(id));
  svg.appendChild(charWrap);

  return svg;
}

/**
 * 2. Prank Overlay SVG (80x60)
 * @param {'promo_sticker'|'flyer_pile'|'sign_switch'|'vip_whisper'|'troll_review'} prankId
 * @param {{ size?: number }} [opts]
 */
export function createPrankOverlaySvg(prankId, { size = 56 } = {}) {
  const id = ['promo_sticker', 'flyer_pile', 'sign_switch', 'vip_whisper', 'troll_review'].includes(prankId)
    ? prankId
    : 'promo_sticker';

  const svg = createSvgRoot('0 0 80 60', {
    width: size,
    height: size,
    'aria-label': `prank-${id}`,
  });

  if (id === 'promo_sticker') {
    const sticker = el('g', { transform: 'rotate(-8 40 30)' });
    append(sticker,
      // Cast shadow
      el('rect', { x: 12, y: 12, width: 58, height: 38, rx: 8, fill: PAL.shadow, opacity: 0.18 }),
      // Main coral sticker body
      el('rect', { x: 10, y: 10, width: 58, height: 38, rx: 8, fill: PAL.coralBright }),
      // Inner gold dashed trim
      el('rect', {
        x: 13.5, y: 13.5, width: 51, height: 31, rx: 5.5,
        fill: PAL.coral,
        stroke: PAL.goldBright,
        'stroke-width': 1.8,
        'stroke-dasharray': '4 2.5',
      }),
      // Peeled top-right corner
      el('path', { d: 'M56 10 L68 22 L56 22 Z', fill: PAL.creamWarm }),
      el('path', { d: 'M56 10 L68 22 L68 10 Z', fill: PAL.creamShade, opacity: 0.01 }),
      // Bold promo text
      el('text', {
        x: 37, y: 31,
        'text-anchor': 'middle',
        fill: PAL.cream,
        'font-family': FONT_STACK,
        'font-size': 15,
        'font-weight': 800,
      }, '-50%'),
      el('text', {
        x: 37, y: 42,
        'text-anchor': 'middle',
        fill: PAL.goldSoft,
        'font-family': FONT_STACK,
        'font-size': 8.5,
        'font-weight': 700,
      }, 'โปรลดแรง')
    );
    svg.appendChild(sticker);
  } else if (id === 'flyer_pile') {
    // 3 overlapping fluttering paper flyers
    const drawFlyer = (x, y, rot, headerColor) => {
      const f = el('g', { transform: `translate(${x}, ${y}) rotate(${rot})` });
      append(f,
        el('rect', { x: 1.8, y: 2.2, width: 32, height: 24, rx: 2.5, fill: PAL.shadow, opacity: 0.16 }),
        el('rect', { x: 0, y: 0, width: 32, height: 24, rx: 2.5, fill: PAL.cream }),
        el('rect', { x: 0, y: 0, width: 32, height: 7, rx: 2, fill: headerColor }),
        el('line', { x1: 5, y1: 12, x2: 26, y2: 12, stroke: PAL.navyLight, 'stroke-width': 2, 'stroke-linecap': 'round' }),
        el('line', { x1: 5, y1: 17, x2: 20, y2: 17, stroke: PAL.steel, 'stroke-width': 1.8, 'stroke-linecap': 'round' })
      );
      return f;
    };
    append(svg,
      drawFlyer(10, 22, -14, PAL.sage),
      drawFlyer(36, 18, 13, PAL.gold),
      drawFlyer(23, 28, -4, PAL.coral),
      // Little wind motion lines
      el('path', { d: 'M8 14 Q18 10 26 14', fill: 'none', stroke: PAL.sageLight, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      el('path', { d: 'M55 11 Q64 9 71 13', fill: 'none', stroke: PAL.coralLight, 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  } else if (id === 'sign_switch') {
    // Wall switch plate flipped OFF + kraft masking tape across it
    append(svg,
      el('rect', { x: 19.5, y: 7.5, width: 44, height: 48, rx: 6, fill: PAL.shadow, opacity: 0.16 }),
      el('rect', { x: 18, y: 6, width: 44, height: 48, rx: 6, fill: PAL.creamWarm, stroke: PAL.steelDark, 'stroke-width': 1.8 }),
      // Mounting screws
      el('circle', { cx: 40, cy: 11.5, r: 1.8, fill: PAL.steelDark }),
      el('circle', { cx: 40, cy: 48.5, r: 1.8, fill: PAL.steelDark }),
      // Switch recess
      el('rect', { x: 29, y: 17, width: 22, height: 26, rx: 3, fill: PAL.navyDark }),
      // Rocker flipped down to OFF
      el('rect', { x: 31, y: 29, width: 18, height: 12, rx: 2, fill: PAL.coral }),
      el('text', {
        x: 40, y: 26,
        'text-anchor': 'middle',
        fill: PAL.creamShade,
        'font-family': FONT_STACK,
        'font-size': 8.5,
        'font-weight': 800,
      }, 'OFF'),
      // Diagonal kraft masking tape holding switch down
      append(el('g', { transform: 'rotate(-16 42 35)' }),
        el('rect', { x: 15, y: 31, width: 52, height: 10, rx: 1.5, fill: PAL.shadow, opacity: 0.16, transform: 'translate(1, 1.5)' }),
        el('rect', { x: 14, y: 30, width: 52, height: 10, rx: 1.5, fill: PAL.kraftLight, opacity: 0.92 })
      )
    );
  } else if (id === 'vip_whisper') {
    // Secret VIP invitation card (navy + gold foil band + star)
    const card = el('g', { transform: 'rotate(-7 40 30)' });
    append(card,
      el('rect', { x: 12, y: 13, width: 58, height: 36, rx: 5, fill: PAL.shadow, opacity: 0.2 }),
      el('rect', { x: 10, y: 11, width: 58, height: 36, rx: 5, fill: PAL.navy }),
      el('rect', { x: 10, y: 11, width: 58, height: 9, rx: 4, fill: PAL.gold }),
      el('rect', {
        x: 13.5, y: 14.5, width: 51, height: 29, rx: 3,
        fill: 'none',
        stroke: PAL.goldBright,
        'stroke-width': 1.5,
      }),
      el('path', { d: starPath(24, 32, 6.2, 2.7, 5), fill: PAL.goldBright }),
      el('text', {
        x: 47, y: 35.5,
        'text-anchor': 'middle',
        fill: PAL.cream,
        'font-family': FONT_STACK,
        'font-size': 13,
        'font-weight': 800,
      }, 'VIP'),
      el('text', {
        x: 47, y: 43,
        'text-anchor': 'middle',
        fill: PAL.goldSoft,
        'font-family': FONT_STACK,
        'font-size': 7,
        'font-weight': 700,
      }, 'โปรลับ')
    );
    svg.appendChild(card);
  } else {
    // troll_review: 1-star review card with coral exclamation tag
    const card = el('g', { transform: 'rotate(4 40 30)' });
    append(card,
      el('rect', { x: 10, y: 12, width: 60, height: 38, rx: 6, fill: PAL.shadow, opacity: 0.16 }),
      el('rect', { x: 8, y: 10, width: 60, height: 38, rx: 6, fill: PAL.cream, stroke: PAL.coral, 'stroke-width': 2 })
    );
    // 5 stars: 1 gold, 4 empty grey
    for (let i = 0; i < 5; i += 1) {
      card.appendChild(el('path', {
        d: starPath(18 + i * 10, 23, 4.4, 2.0, 5),
        fill: i === 0 ? PAL.gold : PAL.creamShade,
      }));
    }
    // Review text lines + coral alert dot
    append(card,
      el('line', { x1: 15, y1: 34, x2: 47, y2: 34, stroke: PAL.navyLight, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      el('line', { x1: 15, y1: 40.5, x2: 38, y2: 40.5, stroke: PAL.steel, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      el('circle', { cx: 64, cy: 13, r: 8.5, fill: PAL.coralBright }),
      el('text', {
        x: 64, y: 17,
        'text-anchor': 'middle',
        fill: PAL.cream,
        'font-family': FONT_STACK,
        'font-size': 12,
        'font-weight': 800,
      }, '!')
    );
    svg.appendChild(card);
  }

  return svg;
}

/**
 * 3. Defense Prop SVG (64x64)
 * @param {'cctv_cam'|'guard_sunglass'|'watchdog_shiba'} defenseId
 * @param {{ size?: number }} [opts]
 */
export function createDefensePropSvg(defenseId, { size = 48 } = {}) {
  const id = ['cctv_cam', 'guard_sunglass', 'watchdog_shiba'].includes(defenseId)
    ? defenseId
    : 'cctv_cam';

  const svg = createSvgRoot('0 0 64 64', {
    width: size,
    height: size,
    'aria-label': `defense-${id}`,
  });

  // Subtle circular cardstock base
  append(svg,
    el('circle', { cx: 33.2, cy: 33.6, r: 27, fill: PAL.shadow, opacity: 0.12 }),
    el('circle', { cx: 32, cy: 32, r: 27, fill: PAL.creamWarm })
  );

  if (id === 'cctv_cam') {
    // Ceiling/wall mount bracket
    append(svg,
      el('rect', { x: 10, y: 12, width: 8, height: 20, rx: 2, fill: PAL.navy }),
      el('path', {
        d: 'M16 22 L28 22 L28 29',
        fill: 'none',
        stroke: PAL.steelDark,
        'stroke-width': 4,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );
    // Angled camera body
    const cam = el('g', { transform: 'rotate(20 34 32)' });
    append(cam,
      el('rect', { x: 21, y: 24, width: 31, height: 17, rx: 4, fill: PAL.shadow, opacity: 0.16, transform: 'translate(1.2, 1.8)' }),
      el('rect', { x: 20, y: 23, width: 31, height: 17, rx: 4, fill: PAL.cream, stroke: PAL.navy, 'stroke-width': 2 }),
      // Top hood overhang
      el('path', { d: 'M19 24 L54 24 L51 20 L22 20 Z', fill: PAL.navyMid }),
      // Lens barrel
      el('rect', { x: 48, y: 26, width: 6, height: 11, rx: 2, fill: PAL.navyDark }),
      el('circle', { cx: 52.5, cy: 31.5, r: 3.2, fill: PAL.sage }),
      // Red REC indicator dot
      el('circle', { cx: 26.5, cy: 31.5, r: 2.8, fill: PAL.coralBright }),
      el('circle', { cx: 25.8, cy: 30.8, r: 1, fill: PAL.cream })
    );
    svg.appendChild(cam);
  } else if (id === 'guard_sunglass') {
    // Security guard shoulders + uniform
    append(svg,
      el('path', { d: 'M13 56 C14 43 22 39 32 39 C42 39 50 43 51 56 Z', fill: PAL.navy }),
      el('path', { d: 'M26 39 L32 47 L38 39 Z', fill: PAL.cream }),
      // Tie & gold badge
      el('path', { d: 'M30.5 43 L33.5 43 L32.8 53 L31.2 53 Z', fill: PAL.coral }),
      el('path', { d: starPath(42, 47, 4.2, 1.9, 5), fill: PAL.goldBright }),
      // Gold epaulettes
      el('rect', { x: 17, y: 41.5, width: 7, height: 3, rx: 1.2, fill: PAL.gold }),
      el('rect', { x: 40, y: 41.5, width: 7, height: 3, rx: 1.2, fill: PAL.gold })
    );
    // Head
    append(svg,
      el('rect', { x: 28.5, y: 34.5, width: 7, height: 6, rx: 2, fill: PAL.skinShade }),
      el('ellipse', { cx: 32, cy: 28, rx: 10.5, ry: 10.8, fill: PAL.skin })
    );
    // Peaked guard cap with gold crest
    append(svg,
      el('path', { d: 'M19 22 C20 13 26 10 32 10 C38 10 44 13 45 22 Z', fill: PAL.navyMid }),
      el('rect', { x: 20, y: 19.5, width: 24, height: 3.4, rx: 1.2, fill: PAL.gold }),
      el('ellipse', { cx: 32, cy: 23, rx: 13.5, ry: 2.8, fill: PAL.navyDark }),
      el('circle', { cx: 32, cy: 15.5, r: 2.6, fill: PAL.goldBright })
    );
    // Dark sunglasses + stern mouth
    append(svg,
      el('rect', { x: 22.5, y: 25.8, width: 8.5, height: 5.5, rx: 2.2, fill: PAL.navyDark }),
      el('rect', { x: 33, y: 25.8, width: 8.5, height: 5.5, rx: 2.2, fill: PAL.navyDark }),
      el('line', { x1: 30.8, y1: 28.2, x2: 33.2, y2: 28.2, stroke: PAL.navyDark, 'stroke-width': 2 }),
      el('line', { x1: 24.5, y1: 29.5, x2: 27, y2: 27, stroke: PAL.cream, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.75 }),
      el('line', { x1: 35, y1: 29.5, x2: 37.5, y2: 27, stroke: PAL.cream, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.75 }),
      el('line', { x1: 29, y1: 34.5, x2: 35, y2: 34.5, stroke: PAL.navyDark, 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  } else {
    // watchdog_shiba: Alert paper-cut Shiba Inu
    append(svg,
      // Body + cream chest
      el('path', { d: 'M17 55 C18 42 24 38 32 38 C40 38 46 42 47 55 Z', fill: PAL.shiba }),
      el('path', { d: 'M24 55 C25 45 28 41 32 41 C36 41 39 45 40 55 Z', fill: PAL.cream }),
      // Perked ears (outer + inner coral-soft)
      el('path', { d: 'M18 26 L16 11 L28 19 Z', fill: PAL.shibaDark }),
      el('path', { d: 'M19.5 23 L18.5 15 L25 20 Z', fill: PAL.coralSoft }),
      el('path', { d: 'M46 26 L48 11 L36 19 Z', fill: PAL.shibaDark }),
      el('path', { d: 'M44.5 23 L45.5 15 L39 20 Z', fill: PAL.coralSoft }),
      // Head
      el('ellipse', { cx: 32, cy: 29, rx: 14, ry: 12.5, fill: PAL.shiba }),
      // Classic Shiba cream cheeks & snout mask
      el('path', {
        d: 'M19 31 C21 26 27 27 32 30 C37 27 43 26 45 31 C45 37 39 41 32 41 C25 41 19 37 19 31 Z',
        fill: PAL.cream,
      }),
      // Cute eyebrow dots
      el('circle', { cx: 26.5, cy: 23.5, r: 1.7, fill: PAL.creamWarm }),
      el('circle', { cx: 37.5, cy: 23.5, r: 1.7, fill: PAL.creamWarm }),
      // Eyes & nose
      el('circle', { cx: 26.5, cy: 28, r: 2, fill: PAL.navyDark }),
      el('circle', { cx: 37.5, cy: 28, r: 2, fill: PAL.navyDark }),
      el('ellipse', { cx: 32, cy: 32.5, rx: 2.8, ry: 2, fill: PAL.navyDark }),
      el('path', {
        d: 'M29 35.8 Q32 38 35 35.8',
        fill: 'none',
        stroke: PAL.navyDark,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
      }),
      // Sage collar + gold tag
      el('rect', { x: 22, y: 39.5, width: 20, height: 4.2, rx: 2, fill: PAL.sage }),
      el('circle', { cx: 32, cy: 45.2, r: 3, fill: PAL.goldBright, stroke: PAL.goldDark, 'stroke-width': 1.5 })
    );
  }

  return svg;
}

/**
 * 4. Polaroid Evidence Card SVG (240x156, responsive width="100%")
 * @param {{ disguiseId?: string, caught?: boolean, clinicName?: string, stampText?: string }} [opts]
 */
export function createPolaroidEvidenceSvg({
  disguiseId = 'consult_guest',
  caught = false,
  clinicName = '',
  stampText = '',
} = {}) {
  const id = ['consult_guest', 'delivery_rep', 'secret_reviewer'].includes(disguiseId)
    ? disguiseId
    : 'consult_guest';
  const isCaught = Boolean(caught);
  const labelClinic = truncateText(clinicName, 26) || 'คลินิกคู่แข่ง';
  const labelStamp = truncateText(stampText, 14) || (isCaught ? 'โป๊ะแตก!' : 'เนียนกริบ!');

  const svg = createSvgRoot('0 0 240 156', {
    width: '100%',
    'aria-label': isCaught ? 'evidence-caught' : 'evidence-clean',
  });

  // Outer Polaroid cast shadow + warm cardstock frame
  append(svg,
    el('rect', { x: 10, y: 10, width: 224, height: 142, rx: 6, fill: PAL.shadow, opacity: 0.18 }),
    el('rect', { x: 7, y: 7, width: 224, height: 142, rx: 6, fill: PAL.cream, stroke: PAL.creamShade, 'stroke-width': 1.5 })
  );

  // Top center masking tape strip
  append(svg,
    append(el('g', { transform: 'rotate(-2 119 9)' }),
      el('rect', { x: 93, y: 2, width: 52, height: 11, rx: 1.5, fill: PAL.kraftLight, opacity: 0.9 })
    )
  );

  // Inner CCTV night-clinic viewport (18..220 x 16..114)
  const photoBg = isCaught ? '#2A2B3C' : PAL.navy;
  append(svg,
    el('rect', { x: 18, y: 16, width: 202, height: 98, rx: 3, fill: photoBg }),
    // Subtle paper-cut clinic doorway & wall panels in background
    el('rect', { x: 18, y: 84, width: 202, height: 30, fill: PAL.navyDark, opacity: 0.48 }),
    el('rect', { x: 30, y: 28, width: 42, height: 56, rx: 2, fill: PAL.navyMid, opacity: 0.65 }),
    el('rect', { x: 36, y: 34, width: 30, height: 24, rx: 1.5, fill: PAL.sageDark, opacity: 0.55 }),
    el('rect', { x: 168, y: 32, width: 40, height: 52, rx: 2, fill: PAL.navyMid, opacity: 0.55 }),
    // Subtle scanline stripes (opaque low-opacity rects, no filters)
    el('rect', { x: 18, y: 36, width: 202, height: 2, fill: PAL.cream, opacity: 0.05 }),
    el('rect', { x: 18, y: 60, width: 202, height: 2, fill: PAL.cream, opacity: 0.05 }),
    el('rect', { x: 18, y: 84, width: 202, height: 2, fill: PAL.cream, opacity: 0.05 })
  );

  // Disguised character portrait centered-left inside CCTV frame
  const charGroup = el('g', { transform: 'translate(70, 24) scale(1.22)' });
  charGroup.appendChild(buildDisguiseCharacter(id, { caught: isCaught }));
  svg.appendChild(charGroup);

  // Sparkles when stealth succeeded; sweat/shock accent lines when caught
  if (isCaught) {
    append(svg,
      el('line', { x1: 86, y1: 35, x2: 79, y2: 29, stroke: PAL.goldBright, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      el('line', { x1: 83, y1: 43, x2: 75, y2: 42, stroke: PAL.goldBright, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      el('line', { x1: 152, y1: 35, x2: 159, y2: 29, stroke: PAL.goldBright, 'stroke-width': 2.2, 'stroke-linecap': 'round' })
    );
  } else {
    append(svg,
      el('path', { d: sparklePath(74, 40, 6.5), fill: PAL.goldBright }),
      el('path', { d: sparklePath(162, 46, 5), fill: PAL.mintBright })
    );
  }

  // Crisp CCTV L-corner brackets (4 corners, stroke-width = 2)
  const bracketAttrs = {
    fill: 'none',
    stroke: PAL.cream,
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    opacity: 0.85,
  };
  append(svg,
    el('path', { d: 'M24 31 L24 22 L33 22', ...bracketAttrs }),
    el('path', { d: 'M205 22 L214 22 L214 31', ...bracketAttrs }),
    el('path', { d: 'M24 99 L24 108 L33 108', ...bracketAttrs }),
    el('path', { d: 'M205 108 L214 108 L214 99', ...bracketAttrs })
  );

  // Top-left REC indicator dot + label
  append(svg,
    el('circle', { cx: 34, cy: 29, r: 3.4, fill: PAL.coralBright }),
    el('text', {
      x: 41, y: 32.5,
      fill: PAL.cream,
      'font-family': FONT_STACK,
      'font-size': 9.5,
      'font-weight': 800,
      'letter-spacing': 0.8,
    }, 'REC')
  );

  // Top-right CCTV cam label
  svg.appendChild(el('text', {
    x: 207, y: 32.5,
    'text-anchor': 'end',
    fill: PAL.creamWarm,
    opacity: 0.85,
    'font-family': FONT_STACK,
    'font-size': 8.5,
    'font-weight': 700,
  }, 'CAM-01'));

  // Rubber stamp badge (red if caught, green if clean)
  const stampColor = isCaught ? PAL.coralBright : PAL.sage;
  const stampFill = isCaught ? PAL.coralSoft : PAL.sageSoft;
  const stamp = el('g', { transform: 'translate(168, 86) rotate(-11)' });
  append(stamp,
    el('rect', { x: -37, y: -12, width: 76, height: 26, rx: 4, fill: PAL.shadow, opacity: 0.22 }),
    el('rect', {
      x: -39, y: -14, width: 76, height: 26, rx: 4,
      fill: stampFill,
      stroke: stampColor,
      'stroke-width': 2.2,
    }),
    el('text', {
      x: -1, y: 3.5,
      'text-anchor': 'middle',
      fill: stampColor,
      'font-family': FONT_STACK,
      'font-size': 12.5,
      'font-weight': 800,
    }, labelStamp)
  );
  svg.appendChild(stamp);

  // Bottom Polaroid caption strip with clinicName via textContent
  append(svg,
    el('rect', { x: 18, y: 120, width: 202, height: 22, rx: 3, fill: PAL.creamWarm }),
    el('circle', { cx: 28, cy: 131, r: 3, fill: isCaught ? PAL.coral : PAL.sage }),
    el('text', {
      x: 36, y: 135,
      fill: PAL.navy,
      'font-family': FONT_STACK,
      'font-size': 11.5,
      'font-weight': 700,
    }, labelClinic)
  );

  return svg;
}
