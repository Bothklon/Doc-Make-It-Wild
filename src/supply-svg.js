/**
 * Borderless Layered Papercut SVG+ Supply & Grey-Trick Icons — Doc, Make It Wild! (v0.1.8)
 * Pure DOM SVG builder (no raw HTML injection, no SVG filters or blur, zero emojis, stroke="none" default, no heavy black outlines).
 * Shared module reusable across Cabinet Swap scene and future Cabinet Inventory tab.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

let svgUid = 0;
function nextUid(prefix) {
  svgUid += 1;
  return `${prefix}_${svgUid}`;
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

/**
 * Create a 64x56 Borderless Layered Papercut SVG+ icon for one of the 6 supply grades.
 * @param {string} gradeId - counterfeit | grey_import | economy_near_exp | clinic_std | premium_vip | secret_lab
 * @param {{ size?: number, locked?: boolean }} [opts]
 */
export function createSupplyBoxSvg(gradeId, opts = {}) {
  const size = Math.max(24, Number(opts.size) || 46);
  const locked = Boolean(opts.locked);
  const uid = nextUid(`sup_${gradeId || 'box'}`);

  const svg = el('svg', {
    class: `supply-box-svg supply-${gradeId || 'clinic_std'}`,
    viewBox: '0 0 64 56',
    width: size,
    height: Math.round((size * 56) / 64),
    role: 'img',
    'aria-hidden': 'true',
  });

  const defs = el('defs');
  svg.appendChild(defs);

  // Soft flat floor contact shadow (layered papercut depth)
  svg.appendChild(el('ellipse', {
    cx: 32,
    cy: 49,
    rx: 22,
    ry: 4.5,
    fill: 'rgba(20,32,48,0.12)',
    stroke: 'none',
  }));

  if (gradeId === 'counterfeit') {
    // 1. ของปลอมตลาดมืด — กล่องเบี้ยวเทปพันยุ่ง สีเทาตุ่น-ส้มเตือน
    defs.appendChild(linearGrad(`${uid}_front`, [
      ['0%', '#A9A29A'],
      ['100%', '#867E75'],
    ]));
    defs.appendChild(linearGrad(`${uid}_side`, [
      ['0%', '#7C746C'],
      ['100%', '#665E57'],
    ]));
    defs.appendChild(linearGrad(`${uid}_top`, [
      ['0%', '#C4BCB2'],
      ['100%', '#A89F95'],
    ]));
    defs.appendChild(linearGrad(`${uid}_tape`, [
      ['0%', '#F09D51'],
      ['100%', '#D46B3B'],
    ]));

    const box = el('g', { transform: 'rotate(-4 32 30)' }, [
      // Crooked box side & front
      el('polygon', { points: '44,16 55,21 53,44 43,47', fill: `url(#${uid}_side)`, stroke: 'none' }),
      el('polygon', { points: '11,18 44,16 43,47 13,45', fill: `url(#${uid}_front)`, stroke: 'none' }),
      // Uneven top flap
      el('polygon', { points: '11,18 24,10 55,21 44,16', fill: `url(#${uid}_top)`, stroke: 'none' }),
      el('polygon', { points: '23,11 45,14 42,19 18,17', fill: '#B6AEA4', stroke: 'none' }),
      // Messy warning orange tape strips
      el('polygon', { points: '10,27 45,21 46,27 11,33', fill: `url(#${uid}_tape)`, stroke: 'none' }),
      el('polygon', { points: '18,17 26,16 32,46 24,46', fill: '#E38445', opacity: '0.9', stroke: 'none' }),
      // Crinkled paper patch & red warning triangle
      el('polygon', { points: '30,30 41,30 35.5,39', fill: '#C84B31', stroke: 'none' }),
      el('rect', { x: 34.8, y: 31.6, width: 1.5, height: 3.6, rx: 0.7, fill: '#FFF7EC', stroke: 'none' }),
      el('circle', { cx: 35.55, cy: 36.8, r: 0.9, fill: '#FFF7EC', stroke: 'none' }),
      // Highlight sliver on left edge
      el('polygon', { points: '11,18 14,18 15,45 13,45', fill: 'rgba(255,250,242,0.22)', stroke: 'none' }),
    ]);
    svg.appendChild(box);
  } else if (gradeId === 'grey_import') {
    // 2. ของหิ้วไร้ อย. — กล่องหิ้วไม่มีซีล/มีป้ายต่างประเทศจางๆ
    defs.appendChild(linearGrad(`${uid}_front`, [
      ['0%', '#E9D9C3'],
      ['100%', '#D4BEA0'],
    ]));
    defs.appendChild(linearGrad(`${uid}_side`, [
      ['0%', '#C4AB8A'],
      ['100%', '#AE9472'],
    ]));
    defs.appendChild(linearGrad(`${uid}_top`, [
      ['0%', '#F5EAD8'],
      ['100%', '#E4D2B7'],
    ]));

    svg.appendChild(el('g', {}, [
      el('polygon', { points: '12,18 26,11 52,15 41,22', fill: `url(#${uid}_top)`, stroke: 'none' }),
      el('polygon', { points: '41,22 52,15 52,42 41,47', fill: `url(#${uid}_side)`, stroke: 'none' }),
      el('polygon', { points: '12,18 41,22 41,47 12,44', fill: `url(#${uid}_front)`, stroke: 'none' }),
      // Unsealed lifted corner flap
      el('polygon', { points: '12,18 25,13 28,19 15,22', fill: '#C9B191', stroke: 'none' }),
      // Faded foreign shipping sticker (white card + blue/red airmail stripes)
      el('polygon', { points: '16,25 36,27.5 36,40 16,38', fill: '#FBF7F0', stroke: 'none' }),
      el('polygon', { points: '16,25 36,27.5 36,30 16,27.5', fill: '#6D8EA8', opacity: '0.78', stroke: 'none' }),
      el('rect', { x: 18.5, y: 31, width: 11, height: 2, rx: 1, fill: '#9A8E80', opacity: '0.65', stroke: 'none' }),
      el('rect', { x: 18.5, y: 34.5, width: 14, height: 2, rx: 1, fill: '#B6A896', opacity: '0.6', stroke: 'none' }),
      // Small diagonal red-coral "NO SEAL" corner stamp
      el('circle', { cx: 46.5, cy: 31, r: 4.5, fill: '#D97B62', opacity: '0.82', stroke: 'none' }),
      el('rect', { x: 43.8, y: 30.2, width: 5.4, height: 1.6, rx: 0.8, fill: '#FFF7EC', stroke: 'none' }),
    ]));
  } else if (gradeId === 'economy_near_exp') {
    // 3. ของแท้ใกล้หมด — กล่องสะอาดมีสติกเกอร์เหลืองลดราคา
    defs.appendChild(linearGrad(`${uid}_front`, [
      ['0%', '#FCF8F0'],
      ['100%', '#EAE1D1'],
    ]));
    defs.appendChild(linearGrad(`${uid}_side`, [
      ['0%', '#D6CCB9'],
      ['100%', '#C1B59F'],
    ]));
    defs.appendChild(linearGrad(`${uid}_band`, [
      ['0%', '#78A397'],
      ['100%', '#5C887C'],
    ]));

    svg.appendChild(el('g', {}, [
      el('polygon', { points: '12,18 25,11 52,15 41,22', fill: '#FFFDF8', stroke: 'none' }),
      el('polygon', { points: '41,22 52,15 52,42 41,47', fill: `url(#${uid}_side)`, stroke: 'none' }),
      el('polygon', { points: '12,18 41,22 41,47 12,44', fill: `url(#${uid}_front)`, stroke: 'none' }),
      // Clean clinic mint band
      el('polygon', { points: '12,23 41,27 41,32 12,28', fill: `url(#${uid}_band)`, stroke: 'none' }),
      el('polygon', { points: '41,27 52,20 52,25 41,32', fill: '#4E766B', stroke: 'none' }),
      // Bright yellow discount / near-expiry sticker
      el('circle', { cx: 34, cy: 37, r: 8.5, fill: '#F3C04B', stroke: 'none' }),
      el('circle', { cx: 34, cy: 37, r: 6.8, fill: '#FCE28B', stroke: 'none' }),
      // Percent-like geometric mark on yellow tag
      el('circle', { cx: 31.6, cy: 35, r: 1.3, fill: '#A85C16', stroke: 'none' }),
      el('circle', { cx: 36.4, cy: 39, r: 1.3, fill: '#A85C16', stroke: 'none' }),
      el('polygon', { points: '36.2,33.6 37.5,34.6 31.8,40.4 30.5,39.4', fill: '#A85C16', stroke: 'none' }),
      // Subtle paper fold highlight
      el('polygon', { points: '12,18 14.5,18.4 14.5,44.3 12,44', fill: 'rgba(255,255,255,0.55)', stroke: 'none' }),
    ]));
  } else if (gradeId === 'clinic_std') {
    // 4. ของแท้มาตรฐาน — กล่องคลินิกขาว-เขียวเสจสะอาดมีตราติ๊ก
    defs.appendChild(linearGrad(`${uid}_front`, [
      ['0%', '#FFFFFF'],
      ['100%', '#EAF1ED'],
    ]));
    defs.appendChild(linearGrad(`${uid}_side`, [
      ['0%', '#C8DDD4'],
      ['100%', '#A9C6BA'],
    ]));
    defs.appendChild(linearGrad(`${uid}_sage`, [
      ['0%', '#558B7D'],
      ['100%', '#3B6B5F'],
    ]));

    svg.appendChild(el('g', {}, [
      el('polygon', { points: '12,18 25,11 52,15 41,22', fill: '#F7FBF9', stroke: 'none' }),
      el('polygon', { points: '41,22 52,15 52,42 41,47', fill: `url(#${uid}_side)`, stroke: 'none' }),
      el('polygon', { points: '12,18 41,22 41,47 12,44', fill: `url(#${uid}_front)`, stroke: 'none' }),
      // Crisp sage header stripe
      el('polygon', { points: '12,18 41,22 41,28 12,24', fill: `url(#${uid}_sage)`, stroke: 'none' }),
      el('polygon', { points: '41,22 52,15 52,21 41,28', fill: '#2F594F', stroke: 'none' }),
      // Certified checkmark medallion
      el('circle', { cx: 26.5, cy: 36, r: 7.5, fill: '#4A7C6F', stroke: 'none' }),
      el('circle', { cx: 26.5, cy: 36, r: 5.8, fill: '#649B8C', stroke: 'none' }),
      el('polygon', {
        points: '23.2,36 25.6,38.6 30.3,33.3 29.1,32.2 25.6,36.2 24.4,34.9',
        fill: '#FFFFFF',
        stroke: 'none',
      }),
      // Top paper reflection
      el('polygon', { points: '16,16 26,11.8 46,14.8 39,19.4', fill: 'rgba(255,255,255,0.6)', stroke: 'none' }),
    ]));
  } else if (gradeId === 'premium_vip') {
    // 5. ของแท้พรีเมียม — กล่องทอง-น้ำเงินเข้มแถบคาดหรูมีวิ้ง
    defs.appendChild(linearGrad(`${uid}_navy`, [
      ['0%', '#2E4361'],
      ['100%', '#1D2C44'],
    ]));
    defs.appendChild(linearGrad(`${uid}_navySide`, [
      ['0%', '#1B2A40'],
      ['100%', '#131E30'],
    ]));
    defs.appendChild(linearGrad(`${uid}_gold`, [
      ['0%', '#FBE08C'],
      ['50%', '#E5AD3D'],
      ['100%', '#C48A22'],
    ]));

    svg.appendChild(el('g', {}, [
      el('polygon', { points: '12,18 25,11 52,15 41,22', fill: '#3B5376', stroke: 'none' }),
      el('polygon', { points: '41,22 52,15 52,42 41,47', fill: `url(#${uid}_navySide)`, stroke: 'none' }),
      el('polygon', { points: '12,18 41,22 41,47 12,44', fill: `url(#${uid}_navy)`, stroke: 'none' }),
      // Luxury gold sash
      el('polygon', { points: '12,28 41,32 41,38 12,34', fill: `url(#${uid}_gold)`, stroke: 'none' }),
      el('polygon', { points: '41,32 52,25 52,31 41,38', fill: '#BD8621', stroke: 'none' }),
      // Gold vertical ribbon
      el('polygon', { points: '24,19.6 29.5,20.4 29.5,45.8 24,45.2', fill: `url(#${uid}_gold)`, opacity: '0.92', stroke: 'none' }),
      // Crown diamond emblem
      el('polygon', { points: '26.8,29.5 31.2,34 26.8,38.5 22.4,34', fill: '#FFF5D1', stroke: 'none' }),
      // 4-point sparkles (papercut stars)
      el('polygon', { points: '51,9 52.4,12.2 55.6,13.6 52.4,15 51,18.2 49.6,15 46.4,13.6 49.6,12.2', fill: '#F5C451', stroke: 'none' }),
      el('polygon', { points: '11,11 11.9,13.1 14,14 11.9,14.9 11,17 10.1,14.9 8,14 10.1,13.1', fill: '#FBE08C', stroke: 'none' }),
    ]));
  } else {
    // 6. สูตรลับเฉพาะร้าน — ขวดแล็บแก้วฟ้าอ่อนฝาทอง (โชว์แม่กุญแจ Lv.3 เมื่อล็อก)
    defs.appendChild(linearGrad(`${uid}_glass`, [
      ['0%', '#E5F7FC'],
      ['100%', '#B5E2F0'],
    ]));
    defs.appendChild(linearGrad(`${uid}_serum`, [
      ['0%', '#7BD3E8'],
      ['100%', '#41A3BD'],
    ]));
    defs.appendChild(linearGrad(`${uid}_cap`, [
      ['0%', '#FBE08C'],
      ['100%', '#D49A2A'],
    ]));

    svg.appendChild(el('g', {}, [
      // Vial shoulder & body
      el('rect', { x: 22, y: 19, width: 20, height: 28, rx: 6, fill: `url(#${uid}_glass)`, stroke: 'none' }),
      // Glowing cyan serum inside
      el('rect', { x: 24, y: 27, width: 16, height: 18, rx: 4, fill: `url(#${uid}_serum)`, stroke: 'none' }),
      // Top liquid meniscus
      el('ellipse', { cx: 32, cy: 27.5, rx: 8, ry: 2.2, fill: '#A8E7F5', stroke: 'none' }),
      // Vial neck & gold cap
      el('rect', { x: 27, y: 14, width: 10, height: 6, rx: 1.5, fill: '#D0EEF7', stroke: 'none' }),
      el('rect', { x: 25, y: 8, width: 14, height: 7, rx: 2.5, fill: `url(#${uid}_cap)`, stroke: 'none' }),
      el('rect', { x: 26.5, y: 9.2, width: 11, height: 2, rx: 1, fill: '#FFF4C8', opacity: '0.8', stroke: 'none' }),
      // Crisp white lab reflection bar
      el('rect', { x: 25, y: 22, width: 3, height: 20, rx: 1.5, fill: 'rgba(255,255,255,0.68)', stroke: 'none' }),
      // Mini sparkles
      el('polygon', { points: '48,14 49.1,16.5 51.6,17.6 49.1,18.7 48,21.2 46.9,18.7 44.4,17.6 46.9,16.5', fill: '#7BD3E8', stroke: 'none' }),
      el('circle', { cx: 17, cy: 24, r: 2, fill: '#F5C451', stroke: 'none' }),
    ]));

    if (locked) {
      // Compact Lv.3 padlock badge in corner (borderless layered cardstock)
      svg.appendChild(el('g', { 'data-lock-badge': 'true' }, [
        el('circle', { cx: 48, cy: 40, r: 11, fill: 'rgba(42,35,30,0.82)', stroke: 'none' }),
        el('path', {
          d: 'M44.5,38.5 V36.2 C44.5,34.2 46,32.8 48,32.8 C50,32.8 51.5,34.2 51.5,36.2 V38.5',
          fill: 'none',
          stroke: '#FBE08C',
          'stroke-width': 1.4,
          'stroke-linecap': 'round',
        }),
        el('rect', { x: 43, y: 38, width: 10, height: 7.5, rx: 2, fill: '#E8B04B', stroke: 'none' }),
        el('circle', { cx: 48, cy: 41.6, r: 1.2, fill: '#5E3D0C', stroke: 'none' }),
      ]));
    }
  }

  return svg;
}

/**
 * Create a compact 32x32 Borderless Layered Papercut SVG+ icon for one of the 3 grey tricks.
 * @param {string} trickId - dilute_saline | reuse_blade | box_swap
 * @param {{ size?: number }} [opts]
 */
export function createTrickIconSvg(trickId, opts = {}) {
  const size = Math.max(20, Number(opts.size) || 26);
  const uid = nextUid(`trk_${trickId || 't'}`);

  const svg = el('svg', {
    class: `trick-icon-svg trick-${trickId || 'default'}`,
    viewBox: '0 0 32 32',
    width: size,
    height: size,
    role: 'img',
    'aria-hidden': 'true',
  });

  const defs = el('defs');
  svg.appendChild(defs);

  if (trickId === 'dilute_saline') {
    // แบ่งขวด / ผสมน้ำเกลือ — หยดน้ำเกลือฟ้าใส + ขวดแบ่ง
    defs.appendChild(linearGrad(`${uid}_drop`, [
      ['0%', '#9CE0F2'],
      ['100%', '#4BA5C2'],
    ]));
    svg.appendChild(el('g', {}, [
      el('rect', { x: 5, y: 12, width: 12, height: 15, rx: 3, fill: '#E7EFEA', stroke: 'none' }),
      el('rect', { x: 6.5, y: 18, width: 9, height: 7.5, rx: 2, fill: '#7EC8DC', stroke: 'none' }),
      el('rect', { x: 8, y: 8, width: 6, height: 4.5, rx: 1.2, fill: '#4A7C6F', stroke: 'none' }),
      // Saline droplet
      el('path', {
        d: 'M23,6 C23,6 28.5,13 28.5,17.2 C28.5,20.4 26,23 23,23 C20,23 17.5,20.4 17.5,17.2 C17.5,13 23,6 23,6 Z',
        fill: `url(#${uid}_drop)`,
        stroke: 'none',
      }),
      el('ellipse', { cx: 21.4, cy: 16.5, rx: 1.2, ry: 2.3, fill: 'rgba(255,255,255,0.65)', stroke: 'none' }),
    ]));
  } else if (trickId === 'reuse_blade') {
    // ใช้หัวมีด/เข็มซ้ำ — แท่งอุปกรณ์กระดาษตัดสะอาด + สัญลักษณ์วนซ้ำส้ม
    defs.appendChild(linearGrad(`${uid}_tool`, [
      ['0%', '#F2DFC6'],
      ['100%', '#D4B692'],
    ]));
    svg.appendChild(el('g', {}, [
      el('circle', { cx: 16, cy: 16, r: 12, fill: '#FBE6DF', stroke: 'none' }),
      // Stylized clean papercut stylus
      el('polygon', { points: '8,22 19,11 23,15 12,26', fill: `url(#${uid}_tool)`, stroke: 'none' }),
      el('polygon', { points: '19,11 24.5,7.5 23,15', fill: '#8AA2B2', stroke: 'none' }),
      // Reuse circular badge
      el('circle', { cx: 22.5, cy: 22.5, r: 6.5, fill: '#E07A5F', stroke: 'none' }),
      el('path', {
        d: 'M19.8,22.2 A3,3 0 1,1 24.8,24.2',
        fill: 'none',
        stroke: '#FFFDF8',
        'stroke-width': 1.35,
        'stroke-linecap': 'round',
      }),
      el('polygon', { points: '19.5,20 21.6,22.4 18.4,22.8', fill: '#FFFDF8', stroke: 'none' }),
    ]));
  } else {
    // สับขาหลอก (กล่องแท้ ไส้ของปลอม) — กล่องทองหน้า + กล่องเทาซ้อนหลัง
    defs.appendChild(linearGrad(`${uid}_goldBox`, [
      ['0%', '#F5C451'],
      ['100%', '#D49A2A'],
    ]));
    svg.appendChild(el('g', {}, [
      // Back counterfeit grey box peeking out
      el('rect', { x: 13, y: 6, width: 14, height: 14, rx: 3, fill: '#9A9289', stroke: 'none' }),
      el('polygon', { points: '13,11 27,8.5 27,11.5 13,14', fill: '#DF7F47', stroke: 'none' }),
      // Front shiny genuine box
      el('rect', { x: 5, y: 12, width: 15, height: 14, rx: 3, fill: `url(#${uid}_goldBox)`, stroke: 'none' }),
      el('rect', { x: 5, y: 16, width: 15, height: 3.5, fill: '#2B405D', stroke: 'none' }),
      // Swap arrow pill
      el('circle', { cx: 24, cy: 23, r: 5.5, fill: '#4A7C6F', stroke: 'none' }),
      el('polygon', { points: '21.2,22 25.5,22 25.5,20.5 27.6,22.8 25.5,25.1 25.5,23.6 21.2,23.6', fill: '#FFFDF8', stroke: 'none' }),
    ]));
  }

  return svg;
}
