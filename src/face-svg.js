/**
 * Papercut 2D Character & Before/After Face Renderer (Doc, Make It Wild!)
 * - Distinct paper-craft silhouette (angled cheekbones, layered paper shadow, kraft tape & star plasters)
 * - Zero blood, zero graphic wounds, zero scary needles, pure DOM SVG nodes
 * - Supports full-body consult view with dashed clue hotspots & Before/After (glow 4-5★ vs wild_fail 1-2★)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  if (text !== null) n.textContent = String(text);
  return n;
}

function drawStarPlaster(parent, cx, cy, rot = -14) {
  const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${rot})` });
  g.append(
    el('rect', { x: -16, y: -7, width: 32, height: 14, rx: 4, fill: '#F4DFB8', stroke: '#9E7848', 'stroke-width': 1.4 }),
    el('rect', { x: -7, y: -5.5, width: 14, height: 11, rx: 2, fill: '#FFF7E8' }),
    el('polygon', {
      points: '0,-4.2 1.2,-1.2 4.4,-1 1.9,1 2.7,4.1 0,2.3 -2.7,4.1 -1.9,1 -4.4,-1 -1.2,-1.2',
      fill: '#E07A5F',
    })
  );
  parent.appendChild(g);
}

function drawKraftTape(parent, cx, cy, rot = 12) {
  const g = el('g', { transform: `translate(${cx} ${cy}) rotate(${rot})` });
  g.append(
    el('polygon', {
      points: '-18,-5 18,-5 16,5 -16,5',
      fill: '#DFC39D',
      stroke: '#8F6F47',
      'stroke-width': 1.2,
      opacity: '0.92',
    }),
    el('line', { x1: -10, y1: -2, x2: 10, y2: -2, stroke: '#B9986E', 'stroke-width': 1, 'stroke-dasharray': '3 3' })
  );
  parent.appendChild(g);
}

function drawSparkles(parent) {
  const pts = [
    [76, 76, 1],
    [214, 84, 0.85],
    [206, 152, 0.72],
    [80, 148, 0.68],
  ];
  for (const [x, y, s] of pts) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` });
    g.appendChild(el('path', {
      d: 'M0,-10 L2.6,-2.6 L10,0 L2.6,2.6 L0,10 L-2.6,2.6 L-10,0 L-2.6,-2.6 Z',
      fill: '#F2C14E',
      stroke: '#B27C18',
      'stroke-width': 1,
    }));
    parent.appendChild(g);
  }
}

function drawHairBack(parent, look) {
  const fill = look.hair || '#2E2522';
  const style = look.hairStyle || 'bob';
  if (style === 'long' || style === 'wave') {
    parent.appendChild(el('path', {
      d: 'M94,92 C84,132 82,175 94,205 L194,205 C206,175 204,132 194,92 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
    }));
  } else if (style === 'ponytail') {
    parent.appendChild(el('path', {
      d: 'M176,80 C208,82 216,125 202,162 C192,146 184,126 176,112 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
    }));
  } else if (style === 'bob' || style === 'fluffy') {
    parent.appendChild(el('path', {
      d: 'M94,96 C88,128 90,156 104,172 L184,172 C198,156 200,128 194,96 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
    }));
  }
}

function drawHairFront(parent, look) {
  const fill = look.hair || '#2E2522';
  const style = look.hairStyle || 'bob';
  if (style === 'slick' || style === 'sidepart') {
    parent.appendChild(el('path', {
      d: 'M100,104 C102,68 134,58 164,64 C184,68 190,86 188,104 C174,88 148,84 120,94 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
    }));
  } else if (style === 'messy') {
    parent.appendChild(el('path', {
      d: 'M98,104 C98,66 130,54 166,62 C188,68 192,88 189,104 L176,90 L164,102 L148,86 L132,102 L116,88 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
      'stroke-linejoin': 'round',
    }));
  } else {
    parent.appendChild(el('path', {
      d: 'M98,106 C100,66 128,56 154,58 C180,60 192,78 190,106 C176,88 158,82 144,86 C126,82 110,92 98,106 Z',
      fill,
      stroke: '#1F1B18',
      'stroke-width': 2,
    }));
  }
}

function drawAccessory(parent, look) {
  const acc = look.accessory;
  if (acc === 'glasses' || acc === 'sunglasses') {
    const lensFill = acc === 'sunglasses' ? '#2A333C' : 'rgba(255,255,255,0.32)';
    parent.append(
      el('rect', { x: 112, y: 106, width: 26, height: 17, rx: 4, fill: lensFill, stroke: '#1F1B18', 'stroke-width': 2 }),
      el('rect', { x: 150, y: 106, width: 26, height: 17, rx: 4, fill: lensFill, stroke: '#1F1B18', 'stroke-width': 2 }),
      el('line', { x1: 138, y1: 113, x2: 150, y2: 113, stroke: '#1F1B18', 'stroke-width': 2 })
    );
  } else if (acc === 'santa_hat') {
    parent.append(
      el('path', { d: 'M100,82 C118,40 166,36 188,78 Z', fill: '#C8444B', stroke: '#1F1B18', 'stroke-width': 2 }),
      el('rect', { x: 96, y: 74, width: 96, height: 14, rx: 7, fill: '#FFF9EF', stroke: '#1F1B18', 'stroke-width': 1.8 }),
      el('circle', { cx: 190, cy: 64, r: 8, fill: '#FFF9EF', stroke: '#1F1B18', 'stroke-width': 1.8 })
    );
  } else if (acc === 'santa_ribbon' || acc === 'star_clip') {
    parent.appendChild(el('polygon', {
      points: '170,66 174,74 183,75 176,81 178,90 170,85 162,90 164,81 157,75 166,74',
      fill: acc === 'santa_ribbon' ? '#C8444B' : '#F2C14E',
      stroke: '#1F1B18',
      'stroke-width': 1.5,
    }));
  }
}

/**
 * Renders a papercut face/bust SVG.
 * mode: 'consult' (full bust + optional dashed clue hotspots) | 'before' | 'after'
 * mood: 'neutral' | 'glow' | 'ok' | 'wild_fail'
 */
export function createFaceSvg(look = {}, {
  mode = 'consult',
  mood = 'neutral',
  failStyle = null,
  clues = [],
  inspectedClueIds = [],
  onClueTap = null,
  compact = false,
} = {}) {
  const vb = compact ? '72 48 144 148' : '44 36 200 218';
  const svg = el('svg', {
    viewBox: vb,
    class: `paper-face-svg mode-${mode}`,
    role: 'img',
    'aria-label': 'ภาพตัวละครกระดาษตัด',
  });

  // Soft papercut backdrop circle
  const bgColor = mood === 'glow' ? '#E9F4EC' : mood === 'wild_fail' ? '#FCEAE6' : '#F6EFE2';
  svg.appendChild(el('circle', { cx: 144, cy: 138, r: compact ? 64 : 84, fill: bgColor, stroke: '#DFD2BC', 'stroke-width': 2 }));

  // Layered cast paper shadow
  const shadowGroup = el('g', { transform: 'translate(4 5)', opacity: '0.16' });
  shadowGroup.appendChild(el('path', {
    d: 'M102,102 L106,144 L126,168 L144,174 L162,168 L182,144 L186,102 C186,74 166,64 144,64 C122,64 102,74 102,102 Z',
    fill: '#1F1B18',
  }));
  svg.appendChild(shadowGroup);

  // Outfit / torso for consult full view
  if (!compact) {
    svg.append(
      el('path', {
        d: 'M86,246 L96,192 C108,180 128,176 144,176 C160,176 180,180 192,192 L202,246 Z',
        fill: look.outfit || '#6A9385',
        stroke: '#1F1B18',
        'stroke-width': 2.2,
        'stroke-linejoin': 'round',
      }),
      el('path', {
        d: 'M128,176 L144,198 L160,176',
        fill: '#FFF9EF',
        stroke: '#1F1B18',
        'stroke-width': 1.8,
      })
    );
  }

  // Hair back layer
  drawHairBack(svg, look);

  // Neck
  svg.appendChild(el('rect', {
    x: 133,
    y: 162,
    width: 22,
    height: 22,
    rx: 6,
    fill: look.skin || '#F4D4BC',
    stroke: '#1F1B18',
    'stroke-width': 2,
  }));

  // Ears
  svg.append(
    el('circle', { cx: 100, cy: 124, r: 8, fill: look.skin || '#F4D4BC', stroke: '#1F1B18', 'stroke-width': 2 }),
    el('circle', { cx: 188, cy: 124, r: 8, fill: look.skin || '#F4D4BC', stroke: '#1F1B18', 'stroke-width': 2 })
  );

  // Distinct faceted papercut head silhouette (not a plain oval)
  const cheekRightExtra = mood === 'wild_fail' && failStyle === 'one_cheek' ? 12 : 0;
  svg.appendChild(el('path', {
    d: `M102,102 L106,144 L126,168 L144,174 L162,168 L${182 + cheekRightExtra},144 L186,102 C186,74 166,64 144,64 C122,64 102,74 102,102 Z`,
    fill: look.skin || '#F4D4BC',
    stroke: '#1F1B18',
    'stroke-width': 2.2,
    'stroke-linejoin': 'round',
  }));

  // Cheeks
  svg.append(
    el('ellipse', { cx: 118, cy: 136, rx: 9, ry: 5, fill: look.cheek || '#F09B9B', opacity: mood === 'glow' ? '0.68' : '0.45' }),
    el('ellipse', { cx: 170 + cheekRightExtra * 0.4, cy: 136, rx: 9 + cheekRightExtra * 0.35, ry: 5 + cheekRightExtra * 0.2, fill: look.cheek || '#F09B9B', opacity: mood === 'glow' ? '0.68' : '0.45' })
  );

  // Brows
  const leftBrowY = mood === 'wild_fail' && failStyle === 'uneven_brow' ? 92 : 102;
  const rightBrowY = mood === 'wild_fail' && failStyle === 'uneven_brow' ? 109 : 102;
  svg.append(
    el('path', { d: `M114,${leftBrowY} Q125,${leftBrowY - 6} 135,${leftBrowY}`, fill: 'none', stroke: '#2A211C', 'stroke-width': look.brow === 'thick' ? 3.2 : 2.2, 'stroke-linecap': 'round' }),
    el('path', { d: `M153,${rightBrowY} Q163,${rightBrowY - 6} 174,${rightBrowY}`, fill: 'none', stroke: '#2A211C', 'stroke-width': look.brow === 'thick' ? 3.2 : 2.2, 'stroke-linecap': 'round' })
  );

  // Eyes (layered papercut almond eyes)
  if (mood === 'glow') {
    svg.append(
      el('path', { d: 'M116,118 Q125,109 134,118', fill: 'none', stroke: '#1F1B18', 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
      el('path', { d: 'M154,118 Q163,109 172,118', fill: 'none', stroke: '#1F1B18', 'stroke-width': 2.6, 'stroke-linecap': 'round' })
    );
  } else {
    svg.append(
      el('ellipse', { cx: 125, cy: 116, rx: 7, ry: 5.2, fill: '#FFFDF9', stroke: '#1F1B18', 'stroke-width': 1.8 }),
      el('circle', { cx: 126, cy: 116, r: 3.1, fill: '#1F1B18' }),
      el('circle', { cx: 127.2, cy: 114.6, r: 1.1, fill: '#FFFFFF' }),
      el('ellipse', { cx: 163, cy: 116, rx: 7, ry: 5.2, fill: '#FFFDF9', stroke: '#1F1B18', 'stroke-width': 1.8 }),
      el('circle', { cx: 162, cy: 116, r: 3.1, fill: '#1F1B18' }),
      el('circle', { cx: 163.2, cy: 114.6, r: 1.1, fill: '#FFFFFF' })
    );
  }

  // Nose (crooked on crooked_nose fail!)
  if (mood === 'wild_fail' && failStyle === 'crooked_nose') {
    svg.appendChild(el('path', { d: 'M144,116 L156,133 L142,135', fill: 'none', stroke: '#7A523B', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  } else {
    svg.appendChild(el('path', { d: 'M144,117 L141,131 L147,132', fill: 'none', stroke: '#8C624A', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  }

  // Mouth
  if (mood === 'glow') {
    svg.appendChild(el('path', { d: 'M131,146 Q144,158 157,146', fill: '#E38882', stroke: '#1F1B18', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  } else if (mood === 'wild_fail' && failStyle === 'stiff_smile') {
    svg.appendChild(el('path', { d: 'M126,148 L162,145 M132,143 L132,152 M156,142 L156,150', fill: 'none', stroke: '#1F1B18', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
  } else if (mood === 'wild_fail') {
    svg.appendChild(el('path', { d: 'M132,152 Q144,143 156,153', fill: 'none', stroke: '#1F1B18', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
  } else {
    svg.appendChild(el('path', { d: 'M133,147 Q144,153 155,147', fill: 'none', stroke: '#1F1B18', 'stroke-width': 2, 'stroke-linecap': 'round' }));
  }

  // Hair front & accessories
  drawHairFront(svg, look);
  drawAccessory(svg, look);

  // Papercut sparkles or cute star plasters (zero blood!)
  if (mood === 'glow') {
    drawSparkles(svg);
  } else if (mood === 'wild_fail') {
    drawStarPlaster(svg, 166, 134, -14);
    drawKraftTape(svg, 122, 102, 16);
  }

  // Interactive dashed clue rings during consult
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
      g.append(
        el('circle', {
          cx: c.x,
          cy: c.y,
          r: 17,
          fill: inspected ? 'rgba(74, 124, 111, 0.22)' : 'rgba(224, 122, 95, 0.2)',
          stroke: inspected ? '#3E7A69' : '#C84B31',
          'stroke-width': 2.4,
          'stroke-dasharray': inspected ? 'none' : '5 4',
        }),
        el('circle', {
          cx: c.x,
          cy: c.y,
          r: 4.5,
          fill: inspected ? '#3E7A69' : '#C84B31',
        })
      );
      if (typeof onClueTap === 'function') {
        g.addEventListener('click', () => onClueTap(c.id));
      }
      svg.appendChild(g);
    }
  }

  return svg;
}
