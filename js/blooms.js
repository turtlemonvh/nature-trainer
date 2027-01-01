// When and where flowers bloom: words, a calendar and little scenes for the Field Guide and What's Blooming?
// The months are for the Southeast US.
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const season = m => ['winter', 'spring', 'summer', 'fall'][Math.floor(m % 12 / 3)];
export const SPOT = {
  pot: 'in a pot on the porch',
  basket: 'in a hanging basket',
  bed: 'in a sunny garden bed',
  shade: 'in a shady garden',
  meadow: 'in a sunny meadow',
  bush: 'on a bush in the yard',
  tree: 'on a tree',
  fence: 'on a vine, climbing a fence',
  indoors: 'in a pot indoors',
};

// The year, with a flower's months colored in and one month marked.
export const calendar = ({ bloom, at, label }) => `<div class="year" role="img" aria-label="${label}">${MONTH.map((m, i) => `<span class="${bloom?.most.includes(i + 1) ? 'most' : bloom?.some.includes(i + 1) ? 'some' : ''}${at === i + 1 ? ' at' : ''}">${m.slice(0, 3)}</span>`).join('')}</div>`;

const LOOK = { // sky, grass, leaves
  winter: ['#d3dfe8', '#b7b48a', null], spring: ['#c4e9f7', '#8fcf6e', '#8ccf6b'], summer: ['#aee0fa', '#69b455', '#3f8f4f'], fall: ['#cfe3ee', '#b9b15d', '#dd8a3a'],
};
const pot = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 0H12L9 18H-9Z" fill="#b8633f"/><rect x="-14" y="-4" width="28" height="6" rx="2" fill="#cb7650"/><path d="M0 -4C-4 -14 -14 -13 -15 -9C-10 -5 -5 -4 0 -4C5 -4 10 -5 15 -9C14 -13 4 -14 0 -4C-3 -12 -2 -18 0 -20C3 -18 3 -12 0 -4Z" fill="#5d9f4e"/></g>`;
const tuft = (x, y, c = '#4f9648') => `<path d="M${x} ${y}c-2 -7 -8 -9 -11 -8c1 5 5 8 11 8c6 0 10 -3 11 -8c-3 -1 -9 1 -11 8c-2 -6 -1 -11 0 -13c2 2 2 7 0 13Z" fill="${c}"/>`;
const tree = (x, y, s, c) => `<path d="M${x - s * .08} ${y}V${y - s * .6}H${x + s * .08}V${y}Z" fill="#7a5638"/>` + (c ? `<circle cx="${x}" cy="${y - s * .85}" r="${s * .42}" fill="${c}"/><circle cx="${x - s * .3}" cy="${y - s * .68}" r="${s * .28}" fill="${c}"/><circle cx="${x + s * .3}" cy="${y - s * .68}" r="${s * .28}" fill="${c}"/>`
  : `<path d="M${x} ${y - s * .5}L${x - s * .3} ${y - s * 1.05}M${x} ${y - s * .5}L${x + s * .32} ${y - s}M${x} ${y - s * .5}V${y - s * 1.2}M${x - s * .16} ${y - s * .8}L${x - s * .4} ${y - s * .85}M${x + s * .18} ${y - s * .78}L${x + s * .42} ${y - s * .78}" stroke="#7a5638" stroke-width="${s * .06}" stroke-linecap="round"/>`);
const porch = '<rect y="0" width="160" height="50" fill="#f0e3c8"/><path d="M0 10H160M0 20H160M0 30H160M0 40H160" stroke="#e0d0ae" stroke-width="1"/><rect x="104" y="6" width="28" height="44" fill="#8a4b3a"/><circle cx="127" cy="30" r="2" fill="#f2c94c"/><rect y="50" width="160" height="20" fill="#c29a6c"/><path d="M0 57H160M0 64H160" stroke="#a98253" stroke-width="1"/>';
const DRAW = {
  pot: () => porch + pot(38, 44, 1.200) + pot(78, 48),
  basket: () => porch + '<path d="M0 0H160V5H0Z" fill="#a98253"/><path d="M50 5L32 30M50 5L68 30M50 5V30" stroke="#6b5a4a" stroke-width="1.200"/><path d="M30 30H70C69 44 60 48 50 48C40 48 31 44 30 30Z" fill="#8a6442"/>' + tuft(38, 31) + tuft(50, 30) + tuft(62, 31),
  bed: g => g + '<ellipse cx="80" cy="55" rx="66" ry="11" fill="#7d5a3d"/>' + [34, 58, 82, 106, 128].map((x, i) => tuft(x, 54 + i % 2 * 5)).join(''),
  shade: (g, c) => g + '<path d="M0 46C50 40 110 42 160 46V70H0Z" fill="#00000033"/>' + tree(24, 48, 44, c || '#4d7f55') + tree(134, 48, 46, c || '#4d7f55') + '<ellipse cx="80" cy="58" rx="36" ry="7" fill="#6a4d36"/>' + tuft(62, 58, '#3c7a44') + tuft(82, 60, '#3c7a44') + tuft(100, 58, '#3c7a44'),
  meadow: g => g + Array.from({ length: 22 }, (_, i) => `<path d="M${6 + i * 7} ${64 - i % 3 * 6}l-2 -14M${6 + i * 7} ${64 - i % 3 * 6}l2 -17" stroke="${i % 2 ? '#5c9a4a' : '#7aa84c'}" stroke-width="1.800" stroke-linecap="round"/>`).join(''),
  bush: g => g + '<path d="M104 44V24L124 12L144 24V44Z" fill="#f1e2c4"/><path d="M98 26L124 9L150 26L146 29L124 15L102 29Z" fill="#b5563f"/><path d="M26 58C14 50 18 36 30 36C32 24 50 22 56 31C68 26 80 36 76 45C86 52 78 60 70 58Z" fill="#3f8450"/><path d="M34 46q5 -4 9 0M52 40q5 -4 9 0M54 52q5 -4 9 0" stroke="#66a869" stroke-width="2" fill="none"/>',
  tree: (g, c) => g + tree(80, 60, 46, c) + tree(142, 46, 20, c),
  fence: g => g + [10, 34, 58, 82, 106, 130, 152].map(x => `<path d="M${x - 8} 60V22L${x} 15L${x + 8} 22V60Z" fill="#f7f4ea" stroke="#d8d2bd"/>`).join('') + '<path d="M44 62C36 48 62 44 52 32C46 22 66 18 74 26C84 34 96 22 106 30" stroke="#3f8450" stroke-width="3" fill="none" stroke-linecap="round"/>' + [[42, 50], [58, 43], [50, 31], [64, 20], [80, 31], [98, 25]].map(([x, y]) => tuft(x, y, '#4f9648')).join(''),
  indoors: (g, c, sky) => `<rect width="160" height="70" fill="#f3dfc1"/><rect x="18" y="8" width="44" height="34" fill="${sky}" stroke="#fff" stroke-width="4"/><path d="M40 8V42M18 25H62" stroke="#fff" stroke-width="2.500"/><rect y="56" width="160" height="14" fill="#a9744a"/><path d="M78 50H146V56H78Z" fill="#8a5a38"/>` + pot(112, 32),
};
export function spotScene(kind, m) {
  const s = season(m), [sky, grass, leaf] = LOOK[s], ground = `<path d="M0 44C40 38 80 42 160 40V70H0Z" fill="${grass}"/>`;
  const fallen = s === 'fall' && !/pot|basket|indoors/.test(kind) ? [[14, 62], [48, 66], [92, 65], [122, 62], [148, 66]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="3.500" ry="2" fill="${i % 2 ? '#c8642c' : '#e0a33a'}"/>`).join('') : '';
  return `<svg viewBox="0 0 160 70" aria-hidden="true" preserveAspectRatio="xMidYMax slice"><rect width="160" height="70" fill="${sky}"/><circle cx="142" cy="11" r="7" fill="${s === 'winter' ? '#fff3c4' : '#ffd34d'}"/>${DRAW[kind](ground, leaf, sky)}${fallen}</svg>`;
}
