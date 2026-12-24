/**
 * Papercraft SVG Icon Kit for Doc, Make It Wild! (Pure DOM SVG nodes)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function sEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  return n;
}

const ICONS = {
  clinic: (g) => {
    g.append(
      sEl('rect', { x: 4, y: 7, width: 16, height: 14, rx: 2, fill: '#FFF9EF', stroke: 'currentColor', 'stroke-width': 1.8 }),
      sEl('path', { d: 'M3 8 L12 3 L21 8', fill: '#E07A5F', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M12 10 V16 M9 13 H15', stroke: '#4A7C6F', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
    );
  },
  cabinet: (g) => {
    g.append(
      sEl('rect', { x: 4, y: 4, width: 16, height: 16, rx: 2.2, fill: '#F3E7D3', stroke: 'currentColor', 'stroke-width': 1.8 }),
      sEl('line', { x1: 12, y1: 4, x2: 12, y2: 20, stroke: 'currentColor', 'stroke-width': 1.6 }),
      sEl('circle', { cx: 9.5, cy: 12, r: 1.2, fill: 'currentColor' }),
      sEl('circle', { cx: 14.5, cy: 12, r: 1.2, fill: 'currentColor' })
    );
  },
  staff: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 8, r: 4, fill: '#F7D9C4', stroke: 'currentColor', 'stroke-width': 1.7 }),
      sEl('path', { d: 'M5 20 C5 15.5 8 13.5 12 13.5 C16 13.5 19 15.5 19 20', fill: '#7BA594', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' })
    );
  },
  review: (g) => {
    g.append(
      sEl('path', { d: 'M4 5.5 C4 4.4 4.9 3.5 6 3.5 H18 C19.1 3.5 20 4.4 20 5.5 V14.5 C20 15.6 19.1 16.5 18 16.5 H10 L5.5 20.5 V16.5 H6 C4.9 16.5 4 15.6 4 14.5 Z', fill: '#FFF9EF', stroke: 'currentColor', 'stroke-width': 1.7 }),
      sEl('polygon', { points: '12,6.4 13.1,9.2 16,9.4 13.8,11.2 14.5,14 12,12.4 9.5,14 10.2,11.2 8,9.4 10.9,9.2', fill: '#E8B04B' })
    );
  },
  star: (g) => {
    g.appendChild(sEl('polygon', {
      points: '12,3 14.6,8.8 21,9.4 16.2,13.6 17.6,20 12,16.6 6.4,20 7.8,13.6 3,9.4 9.4,8.8',
      fill: '#E8B04B',
      stroke: '#8A5B14',
      'stroke-width': 1.3,
      'stroke-linejoin': 'round',
    }));
  },
  // Round thin silver frame with orange-red lenses
  glasses: (g) => {
    const rim = (x) => `M${x} 7.6 C${x + 3.3} 7.6 ${x + 4.9} 9.6 ${x + 4.9} 12.2 C${x + 4.9} 15.4 ${x + 2.8} 17.6 ${x} 17.6 C${x - 2.8} 17.6 ${x - 4.9} 15.4 ${x - 4.9} 12.2 C${x - 4.9} 9.6 ${x - 3.3} 7.6 ${x} 7.6 Z`;
    const wire = 'M10.8 10.6 C11 8.9 13 8.9 13.2 10.6 M1.4 10.6 L0.8 8.2 M22.6 10.6 L23.2 8.2';
    g.append(sEl('path', { d: wire, fill: 'none', stroke: '#6E7B88', 'stroke-width': 1.3, 'stroke-linecap': 'round' }));
    for (const x of [6.2, 17.8]) {
      g.append(
        sEl('path', { d: rim(x), fill: '#EE624C', stroke: '#6E7B88', 'stroke-width': 1.5 }),
        sEl('path', { d: `M${x - 4} 13.4 C${x - 1.4} 12.2 ${x + 1.4} 14.6 ${x + 3.9} 13.4 C${x + 3.5} 15.6 ${x + 2} 16.8 ${x} 16.8 C${x - 2} 16.8 ${x - 3.6} 15.6 ${x - 4} 13.4 Z`, fill: '#F78A6E' }),
        sEl('path', { d: rim(x), fill: 'none', stroke: '#E3E8EC', 'stroke-width': 0.6 }),
        sEl('path', { d: `M${x - 2.7} 11.8 L${x - 0.7} 9.6`, stroke: '#FFF4EC', 'stroke-width': 1.1, 'stroke-linecap': 'round' })
      );
    }
  },
  coin: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 12, r: 8.5, fill: '#F2C14E', stroke: '#8A5B14', 'stroke-width': 1.7 }),
      sEl('circle', { cx: 12, cy: 12, r: 5.5, fill: 'none', stroke: '#B07B20', 'stroke-width': 1.2 })
    );
  },
  alert: (g) => {
    g.append(
      sEl('polygon', { points: '12,3.2 21,19.5 3,19.5', fill: '#E07A5F', stroke: '#5C261B', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      sEl('line', { x1: 12, y1: 9.2, x2: 12, y2: 14.2, stroke: '#FFF9EF', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 12, cy: 17, r: 1.2, fill: '#FFF9EF' })
    );
  },
  soundOn: (g) => {
    g.append(
      sEl('polygon', { points: '4,9 8.5,9 13.5,5 13.5,19 8.5,15 4,15', fill: 'currentColor' }),
      sEl('path', { d: 'M16.5 8.5 C18.2 10.2 18.2 13.8 16.5 15.5 M19 6.5 C21.8 9.4 21.8 14.6 19 17.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  soundOff: (g) => {
    g.append(
      sEl('polygon', { points: '4,9 8.5,9 13.5,5 13.5,19 8.5,15 4,15', fill: 'currentColor' }),
      sEl('path', { d: 'M16.5 9 L21 15 M21 9 L16.5 15', stroke: '#C85549', 'stroke-width': 2, 'stroke-linecap': 'round' })
    );
  },
  book: (g) => {
    g.append(
      sEl('path', { d: 'M4 5.5 C7 4.5 10 5 12 6.5 C14 5 17 4.5 20 5.5 V18.5 C17 17.5 14 18 12 19.5 C10 18 7 17.5 4 18.5 Z', fill: '#FFF9EF', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      sEl('line', { x1: 12, y1: 6.5, x2: 12, y2: 19.5, stroke: 'currentColor', 'stroke-width': 1.5 })
    );
  },
  settings: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 12, r: 8, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-dasharray': '3.2 2.2' }),
      sEl('circle', { cx: 12, cy: 12, r: 3.8, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 })
    );
  },
  account: (g) => {
    g.append(
      sEl('rect', { x: 4, y: 4, width: 16, height: 16, rx: 3, fill: '#FFF9EF', stroke: 'currentColor', 'stroke-width': 1.7 }),
      sEl('circle', { cx: 12, cy: 9.5, r: 2.8, fill: '#7BA594' }),
      sEl('path', { d: 'M7.5 17.5 C8.5 14.5 15.5 14.5 16.5 17.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  coffee: (g) => {
    g.append(
      sEl('path', { d: 'M16.5 10.5 H18 C21.2 10.5 21.2 16 18 16 H16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M4.5 9 H17 V15.5 C17 18 15.5 19.5 13 19.5 H8.5 C6 19.5 4.5 18 4.5 15.5 Z', fill: '#E8B04B', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M8.5 6.5 V4 M13 6.5 V4', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' })
    );
  },
  sparkle: (g) => {
    g.append(
      sEl('path', { d: 'M12 2.5 L14.4 9.6 L21.5 12 L14.4 14.4 L12 21.5 L9.6 14.4 L2.5 12 L9.6 9.6 Z', fill: '#E8B04B' }),
      sEl('circle', { cx: 12, cy: 12, r: 1.8, fill: '#FFF9EF' })
    );
  },
  tree: (g) => {
    g.append(
      sEl('polygon', { points: '12,3 19,13 15.5,13 20,19 4,19 8.5,13 5,13', fill: '#4A7C6F', stroke: '#23423A', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      sEl('rect', { x: 10.5, y: 19, width: 3, height: 2.8, fill: '#8B5E3C' }),
      sEl('circle', { cx: 12, cy: 4, r: 1.5, fill: '#F2C14E' }),
      sEl('circle', { cx: 10, cy: 11, r: 1.1, fill: '#E07A5F' }),
      sEl('circle', { cx: 14, cy: 15, r: 1.1, fill: '#F2C14E' })
    );
  },
  lock: (g) => {
    g.append(
      sEl('rect', { x: 6, y: 11, width: 12, height: 9, rx: 2, fill: '#D9CBB8', stroke: 'currentColor', 'stroke-width': 1.7 }),
      sEl('path', { d: 'M8.5 11 V8 C8.5 6 10 4.5 12 4.5 C14 4.5 15.5 6 15.5 8 V11', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 })
    );
  },
  check: (g) => {
    g.appendChild(sEl('path', { d: 'M5 12.5 L10 17.5 L19 7', fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  },
  back: (g) => {
    g.appendChild(sEl('path', { d: 'M15 5 L8 12 L15 19', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  },
  menu: (g) => {
    g.append(
      sEl('line', { x1: 4, y1: 6.5, x2: 20, y2: 6.5, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      sEl('line', { x1: 4, y1: 12, x2: 20, y2: 12, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
      sEl('line', { x1: 4, y1: 17.5, x2: 20, y2: 17.5, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' })
    );
  },
};

export function createIcon(name, size = 18) {
  const svg = sEl('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    'aria-hidden': 'true',
    class: 'ui-ico',
  });
  const g = sEl('g');
  const draw = ICONS[name] || ICONS.sparkle;
  draw(g);
  svg.appendChild(g);
  return svg;
}
