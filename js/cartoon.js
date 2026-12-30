// Cartoon flowers, drawn in code. head(id) is the flower alone in a 100x100 box;
// plant(id, stage) is the whole plant for the garden in a 100x150 box.
const G = '#4c8c3f', GD = '#2f6b34', GL = '#7cb558';
const f = n => +n.toFixed(1);
const ring = (n, fn, off = 0) => Array.from({ length: n }, (_, i) => fn(off + i * 360 / n, i)).join('');
const g = (t, s) => `<g transform="${t}">${s}</g>`;
const at = (x, y, s, r = 0) => t => g(`translate(${x} ${y}) rotate(${r}) scale(${s})`, t);
const circ = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
// A petal pointing up from the origin: length l, half width w, tip 0 (round) to 1 (pointed).
const petal = (l, w, fill, tip = 0, edge = '') => path(tip
  ? `M0 0C${-w * 1.3} ${-l * .3} ${-w * 1.1} ${-l * .75} 0 ${-l}C${w * 1.1} ${-l * .75} ${w * 1.3} ${-l * .3} 0 0Z`
  : `M0 0C${-w * .8} ${-l * .3} ${-w * 1.5} ${-l} 0 ${-l}C${w * 1.5} ${-l} ${w * .8} ${-l * .3} 0 0Z`,
fill, edge ? `stroke="${edge}" stroke-width="1"` : '');
const rays = (n, l, w, fill, o = {}) => ring(n, a => g(`rotate(${f(a)})`, petal(l, w, fill, o.tip, o.edge)), o.off || 0);
const c = s => g('translate(50 50)', s); // draw around the middle
const five = (r, fill, edge, eye) => rays(5, r, r * .62, fill, { edge }) + circ(0, 0, r * .13, eye);
const ball = (pts, r, fills, edge, eye) => pts.map(([x, y], i) => at(x, y, 1, i * 23)(rays(5, r, r * .6, fills[i % fills.length], { edge }) + circ(0, 0, r * .17, eye))).join('');
const cluster = (R, step) => { const p = []; for (let y = -R; y <= R; y += step) for (let x = -R; x <= R; x += step) { const px = x + (Math.round(y / step) % 2 ? step / 2 : 0); if (Math.hypot(px, y) <= R) p.push([px, y * .95]); } return p; };
const dots = (n, r, size, fill) => ring(n, a => circ(Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r, size, fill));

const HEADS = {
  marigold: () => c(rays(16, 44, 9, '#e8750f', { edge: '#c95a05' }) + rays(13, 34, 9, '#f58a1b', { off: 11, edge: '#d96a0a' }) + rays(10, 24, 8, '#ff9f2e', { off: 5, edge: '#e07a12' }) + rays(7, 14, 6, '#ffb94a', { edge: '#e58a1c' })),
  petunia: () => c(rays(5, 45, 32, '#7c4fc4', { edge: '#6438a8' }) + ring(5, a => g(`rotate(${a})`, '<path d="M0 -8V-37" stroke="#4e2a8c" stroke-width="2.5" stroke-linecap="round"/>')) + circ(0, 0, 12, '#3d2070') + circ(0, 1, 5, '#e9e3a6')),
  mum: () => c(rays(26, 45, 4.5, '#a8325e', { edge: '#8a2249' }) + rays(22, 36, 4.5, '#c2456f', { off: 8, edge: '#a03058' }) + rays(17, 26, 4.5, '#d96389', { edge: '#b84570' }) + rays(12, 16, 4, '#ee8cab', { off: 9, edge: '#cc5f86' }) + circ(0, 0, 4, '#f4b3c8')),
  pansy: () => c(g('translate(0 -2)', g('rotate(-24)', petal(44, 27, '#5b3a9e')) + g('rotate(24)', petal(44, 27, '#6a47b0')) + g('rotate(-94)', petal(42, 25, '#f7c92e', 0, '#dba813')) + g('rotate(94)', petal(42, 25, '#f7c92e', 0, '#dba813')) + g('rotate(180)', petal(44, 34, '#fbd548', 0, '#dba813')) + g('rotate(-94)', petal(26, 14, '#3a1c4a')) + g('rotate(94)', petal(26, 14, '#3a1c4a')) + g('rotate(180)', petal(28, 19, '#3a1c4a'))) + circ(0, -1, 5, '#fff3c4') + circ(0, 1, 3, '#f0a020')),
  geranium: () => c(ball(cluster(30, 15), 12, ['#d92b3a', '#e63e4b', '#c81f31'], '#a81425', '#fff0e0')),
  impatiens: () => c('<path d="M4 6C22 24 38 30 42 46" fill="none" stroke="#d8658e" stroke-width="3" stroke-linecap="round"/>' + g('rotate(0)', petal(38, 24, '#f07aa5', 0, '#d8558a')) + g('rotate(-75)', petal(43, 25, '#f486ae', 0, '#d8558a')) + g('rotate(75)', petal(43, 25, '#f486ae', 0, '#d8558a')) + g('rotate(-150)', petal(45, 27, '#f994b8', 0, '#d8558a')) + g('rotate(150)', petal(45, 27, '#f994b8', 0, '#d8558a')) + circ(0, -3, 4.5, '#c2316d') + circ(0, 1, 3, '#fff')),
  vinca: () => c(ring(5, a => g(`rotate(${a})`, path('M0 0C-10 -14 -27 -26 -16 -42C-6 -46 18 -46 22 -34C24 -24 8 -10 0 0Z', '#fbe9f3', 'stroke="#dba9c7" stroke-width="1"'))) + circ(0, 0, 9, '#d0246e') + circ(0, 0, 3, '#ffe27a')),
  begonia: () => c(g('rotate(-90)', petal(30, 13, '#f3a3b5')) + g('rotate(90)', petal(30, 13, '#f3a3b5')) + petal(46, 31, '#f7b5c3', 0, '#df8398') + g('rotate(180)', petal(46, 31, '#f7b5c3', 0, '#df8398')) + dots(9, 9, 4, '#f5bd1f') + dots(5, 4, 4, '#ffd84a')),
  zinnia: () => c(rays(15, 46, 9.5, '#d6257f', { edge: '#b01463' }) + rays(13, 37, 9, '#e63f93', { off: 12, edge: '#bb1f6e' }) + rays(10, 27, 8, '#f25ba5', { edge: '#cc3280' }) + circ(0, 0, 12, '#7a1f33') + ring(9, a => g(`rotate(${a}) translate(0 -12)`, rays(5, 5, 2, '#ffd23b')))),
  sunflower: () => c(rays(20, 48, 6.5, '#f0a90c', { tip: 1 }) + rays(20, 45, 6.5, '#ffc928', { tip: 1, off: 9 }) + circ(0, 0, 25, '#5c3517') + dots(20, 21, 1.8, '#8a5a2a') + dots(15, 15, 1.8, '#9b6a35') + dots(9, 9, 1.8, '#8a5a2a') + circ(0, 0, 4, '#7a4a1f')),
  'black-eyed-susan': () => c(rays(13, 46, 8, '#ffbf1f', { edge: '#e09a08' }) + ring(13, a => g(`rotate(${f(a)})`, '<path d="M0 -14V-26" stroke="#e08a00" stroke-width="3" stroke-linecap="round"/>')) + circ(0, 0, 12, '#2f1a12') + circ(-3, -4, 4, '#5a3626')),
  coneflower: () => g('translate(50 40)', [-78, -56, -35, -14, 14, 35, 56, 78].map(a => g(`rotate(${180 + a}) translate(0 -8)`, petal(47, 8, Math.abs(a) > 40 ? '#d46bab' : '#e37dba', 0, '#b84c90'))).join('') + '<ellipse cx="0" cy="-2" rx="24" ry="20" fill="#b5521b"/>' + [-16, -9, -2, 5, 12].map((y, r) => [-2, -1, 0, 1, 2].map(x => { const px = x * 8.5 + (r % 2 ? 4 : 0); return Math.hypot(px / 23, (y + 2) / 19) < .95 ? path(`M${px - 2.5} ${y + 3}L${px} ${y - 5}L${px + 2.5} ${y + 3}Z`, '#f39a35') : ''; }).join('')).join('')),
  daisy: () => c(rays(18, 46, 6.5, '#fff', { edge: '#c9d3dc' }) + circ(0, 0, 13, '#f7bd1a') + dots(9, 8, 1.8, '#dc950a') + dots(4, 3, 1.6, '#dc950a')),
  daylily: () => c(rays(3, 47, 17, '#f0872b', { edge: '#cf6310', off: 60, tip: 1 }) + rays(3, 47, 19, '#f79a3e', { edge: '#cf6310', tip: 1 }) + rays(6, 24, 7, '#c4451a', { tip: 1 }) + circ(0, 0, 8, '#ffd95c') + ring(5, a => g(`rotate(${a - 60})`, '<path d="M0 0Q3 -14 0 -24" stroke="#ffe9a0" stroke-width="1.6" fill="none"/>' + circ(0, -25, 2.4, '#5c2a14')))),
  iris: () => g('translate(50 52)', g('rotate(-112)', petal(47, 22, '#5b3fa8', 0, '#452c88')) + g('rotate(112)', petal(47, 22, '#5b3fa8', 0, '#452c88')) + g('rotate(-20)', petal(48, 23, '#9a82dc', 0, '#7c62c4')) + g('rotate(20)', petal(48, 23, '#a992e6', 0, '#7c62c4')) + petal(44, 21, '#b8a4ee', 0, '#8a72d0') + g('rotate(180)', petal(46, 28, '#6a4cba', 0, '#452c88')) + '<path d="M0 3V24M-8 5L-26 13M8 5L26 13" stroke="#ffc832" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 5"/>'),
  hydrangea: () => c(cluster(38, 14).map(([x, y], i) => at(x, y, 1, i * 31)(ring(4, a => g(`rotate(${a})`, petal(10.5, 7.5, ['#6f9be8', '#86aef0', '#9a94e6', '#7c8fe4'][i % 4], 0, '#5577c8'))) + circ(0, 0, 1.7, '#eef4ff'))).join('')),
  azalea: () => c(rays(5, 46, 21, '#e8489a', { tip: 1, edge: '#c02b7a' }) + [[-4, -19], [4, -21], [0, -27], [-6, -27], [6, -29]].map(([x, y]) => circ(x, y, 1.7, '#8f1458')).join('') + [-34, -17, 0, 17, 34].map(a => g(`rotate(${180 + a})`, '<path d="M0 0Q4 -20 0 -36" stroke="#ffd3e8" stroke-width="1.8" fill="none"/>' + circ(0, -37, 2.4, '#6b1a45'))).join('')),
  camellia: () => g('translate(50 50)', [[-38, 24, -118], [38, 24, 118]].map(([, , r]) => g(`rotate(${r})`, petal(50, 14, GD, 1) + `<path d="M0 -20V-46" stroke="${GL}" stroke-width="1.5"/>`)).join('') + rays(7, 41, 22, '#d93a55', { edge: '#ae2039' }) + rays(6, 31, 19, '#e55069', { off: 25, edge: '#b92b45' }) + rays(5, 20, 14, '#ef6c81', { off: 5, edge: '#c53a53' }) + circ(0, 0, 7, '#f6c02c') + dots(7, 5, 1.8, '#ffe07a')),
  rose: () => g('translate(50 50)', [[-120], [120]].map(([r]) => g(`rotate(${r})`, petal(49, 11, G, 1))).join('') + rays(5, 42, 30, '#c9203a', { edge: '#9c1129' }) + rays(5, 32, 24, '#d8344b', { off: 36, edge: '#a5182f' }) + circ(0, 0, 18, '#e24a5e') + '<path d="M-13 3C-14 -12 6 -18 13 -6C18 6 4 15 -4 9C-11 3 -3 -8 4 -4C9 0 4 5 1 3" fill="none" stroke="#9c1129" stroke-width="2.6" stroke-linecap="round"/>'),
  gardenia: () => g('translate(50 50)', [-140, -100, 100, 140].map(r => g(`rotate(${r})`, petal(50, 12, GD, 1))).join('') + rays(6, 42, 17, '#fffdf0', { edge: '#d9d3b4', tip: 1 }) + rays(6, 31, 15, '#fffbe6', { off: 30, edge: '#d9d3b4', tip: 1 }) + rays(5, 20, 11, '#fff8d8', { off: 10, edge: '#d6cda2' }) + '<path d="M-5 1C-5 -7 6 -7 6 0C6 5 -1 5 -1 1" fill="none" stroke="#cfc48f" stroke-width="2"/>'),
  magnolia: () => g('translate(50 52)', [-128, -96, 96, 128].map((r, i) => g(`rotate(${r})`, petal(52, 15, i % 2 ? GD : '#3a7a3c', 1) + `<path d="M0 -14V-46" stroke="${GL}" stroke-width="1.6"/>`)).join('') + rays(5, 45, 29, '#fffef8', { edge: '#d3d4c0', off: 36 }) + g('translate(0 2)', rays(4, 31, 24, '#fffdf0', { edge: '#d6d5bd', off: 45 })) + '<ellipse cx="0" cy="-3" rx="6.5" ry="11" fill="#b9c24e"/>' + dots(8, 9, 2, '#e8b94a')),
  daffodil: () => c(rays(6, 47, 17, '#ffe14d', { tip: 1, edge: '#e2b91c' }) + ring(12, a => circ(Math.sin(a * Math.PI / 180) * 15, -Math.cos(a * Math.PI / 180) * 15, 5, '#f59a16')) + circ(0, 0, 16, '#f9a922') + circ(0, 0, 10, '#d97706') + dots(5, 4, 1.8, '#ffe89a')),
  tulip: () => g('translate(50 56)', path('M-30 -34C-40 6 -22 38 0 38C22 38 40 6 30 -34L14 -16L0 -42L-14 -16Z', '#e23b4e') + path('M0 -42C-24 -16 -22 26 0 38C22 26 24 -16 0 -42Z', '#f25a68') + '<path d="M0 -26V24" stroke="#d1344a" stroke-width="2" stroke-linecap="round"/>'),
  hibiscus: () => c(rays(5, 48, 34, '#ee3f4e', { edge: '#c42234' }) + rays(5, 20, 10, '#8c1024') + g('rotate(38)', '<path d="M0 0V-40" stroke="#ffd9a0" stroke-width="5" stroke-linecap="round"/>' + [[-5, -27], [5, -29], [-5, -34], [5, -36], [0, -32], [-4, -41], [4, -42]].map(([x, y]) => circ(x, y, 3, '#ffc928')).join(''))),
  lantana: () => c([[0, 0], ...ringPts(6, 13), ...ringPts(12, 27)].map(([x, y], i) => at(x, y, 1, i * 40)(ring(4, a => g(`rotate(${a})`, petal(9.5, 7, i < 7 ? '#ffd23b' : i % 2 ? '#f0609a' : '#f5822e', 0, i < 7 ? '#e0a90e' : '#c94a5e'))) + circ(0, 0, 1.6, '#b8420e'))).join('')),
  snapdragon: () => g('translate(50 0)', `<path d="M0 98V8" stroke="${G}" stroke-width="4"/>` + [[0, 10, .4], [-7, 22, .55], [8, 30, .65], [-12, 43, .8], [12, 54, .9], [-14, 69, 1], [14, 80, 1]].map(([x, y, s]) => at(x, y, s)(path('M-15 2C-18 -14 -4 -18 0 -9C4 -18 18 -14 15 2Z', '#f2799c', 'stroke="#cf4f77" stroke-width="1"') + path('M-15 1C-17 16 -6 18 0 12C6 18 17 16 15 1C6 6 -6 6 -15 1Z', '#f9a3bb', 'stroke="#cf4f77" stroke-width="1"') + '<ellipse cx="0" cy="3" rx="8" ry="4" fill="#ffd84a"/>')).join('')),
};
function ringPts(n, r) { return Array.from({ length: n }, (_, i) => [Math.sin(i * 2 * Math.PI / n) * r, -Math.cos(i * 2 * Math.PI / n) * r]); }

const fallback = () => c(rays(8, 44, 14, '#f5a81c', { edge: '#c97f08' }) + circ(0, 0, 11, '#7a4a1f'));
export const hasCartoon = id => id in HEADS;
const inner = id => (HEADS[id] || fallback)();
export const head = (id, cls = 'cartoon') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner(id)}</svg>`;

const leaf = (x, y, r, s = 1) => g(`translate(${x} ${y}) rotate(${r}) scale(${s})`, petal(26, 9, G, 1));
const blade = (x, r, l) => g(`translate(${x} 146) rotate(${r})`, petal(l, 5, G, 1));
const BLADES = new Set(['daylily', 'iris', 'daffodil', 'tulip']), BUSH = new Set(['hydrangea', 'azalea', 'camellia', 'rose', 'gardenia', 'magnolia', 'lantana']);
// Garden plant by stage: 0 seed, 1 sprout, 2 bud, 3 bloom.
export function plant(id, stage) {
  const stem = (top, w = 4) => `<path d="M50 146C48 ${f((146 + top) / 2)} 52 ${f((146 + top) / 2)} 50 ${top}" stroke="${G}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  let s;
  if (stage === 0) s = '<ellipse cx="50" cy="142" rx="13" ry="5" fill="#7c3218"/><ellipse cx="50" cy="138" rx="4.5" ry="6" fill="#e9cf9a" transform="rotate(28 50 138)"/>';
  else if (stage === 1) s = stem(118) + leaf(50, 121, -52, .9) + leaf(50, 121, 52, .9);
  else {
    const leaves = BLADES.has(id) ? blade(47, -22, 58) + blade(53, 20, 54) + blade(50, -8, 66)
      : BUSH.has(id) ? [-70, -42, -14, 14, 42, 70].map(r => leaf(50, 144, r, 1.8)).join('') : leaf(50, 122, -58, 1.1) + leaf(50, 128, 58, 1.1);
    s = stem(stage === 2 ? 84 : 70) + leaves + (stage === 2
      ? g('translate(50 86)', petal(20, 9, GL, 1)) + `<svg x="38" y="46" width="24" height="24" viewBox="0 0 100 100">${inner(id)}</svg>` + g('translate(50 86)', g('rotate(-28)', petal(17, 6, G, 1)) + g('rotate(28)', petal(17, 6, G, 1)))
      : `<svg x="8" y="4" width="84" height="84" viewBox="0 0 100 100">${inner(id)}</svg>`);
  }
  return `<svg class="plant" viewBox="0 0 100 150" aria-hidden="true">${s}</svg>`;
}
export const butterfly = '<svg class="butterfly" viewBox="0 0 40 32" aria-hidden="true"><path d="M20 16C12 0 0 2 3 12C5 18 14 18 20 16C14 19 6 22 10 28C14 32 19 24 20 16Z" fill="#f08a24"/><path d="M20 16C28 0 40 2 37 12C35 18 26 18 20 16C26 19 34 22 30 28C26 32 21 24 20 16Z" fill="#f7a63c"/><path d="M20 10V24" stroke="#3b2416" stroke-width="2.4" stroke-linecap="round"/></svg>';
