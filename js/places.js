// Where animals live: words, little scenes and maps for the Field Guide and Who Lives Here?
import { US, WORLD } from './maps.js';

export const HABITAT = {
  pond: 'by a pond or marsh', stream: 'by a rocky stream', river: 'by a big river', swamp: 'in a swamp', woods: 'in the woods', pines: 'in sandy pine woods',
  field: 'in an open field', yard: 'in a yard or garden', town: 'in a town', coast: 'by the sea', desert: 'in the desert', rainforest: 'in a rain forest',
};
export const TIME = { day: 'Out in the daytime', night: 'Out mostly at night', both: 'Out by day and by night' };

const tree = (x, y, s, c = '#3f8f4f') => `<rect x="${x - s * .1}" y="${y - s * .5}" width="${s * .2}" height="${s * .5}" fill="#7a5638"/><circle cx="${x}" cy="${y - s * .75}" r="${s * .38}" fill="${c}"/>`;
const pine = (x, y, s) => `<rect x="${x - s * .05}" y="${y - s}" width="${s * .1}" height="${s}" fill="#8a5f3d"/><path d="M${x} ${y - s * 1.35}l${s * .3} ${s * .5}h${-s * .6}ZM${x} ${y - s * 1.1}l${s * .36} ${s * .52}h${-s * .72}Z" fill="#2f7a4a"/>`;
const ground = c => `<path d="M0 44C40 38 80 42 160 40V70H0Z" fill="${c}"/>`;
const reed = (x, y) => `<path d="M${x} ${y}V${y - 20}M${x + 5} ${y}V${y - 15}" stroke="#4d7d3a" stroke-width="1.800"/><rect x="${x - 1.800}" y="${y - 23}" width="3.600" height="8" rx="1.800" fill="#7a4f2c"/>`;
const wave = (x, y) => `<path d="M${x} ${y}q5 -3 10 0t10 0" fill="none" stroke="#fff9" stroke-width="1.500"/>`;
const SCENE = {
  pond: ground('#7cb867') + '<ellipse cx="84" cy="56" rx="62" ry="11" fill="#4fa3cf"/>' + wave(60, 55) + wave(96, 59) + reed(24, 56) + reed(140, 57) + '<ellipse cx="78" cy="61" rx="8" ry="2.500" fill="#4d9a4a"/>',
  stream: ground('#6fae66') + tree(20, 44, 30) + tree(142, 43, 32) + '<path d="M66 40C90 46 56 54 84 70H122C96 56 112 48 84 40Z" fill="#6fc0e2"/><ellipse cx="66" cy="54" rx="9" ry="5" fill="#8d8f92"/><ellipse cx="112" cy="58" rx="11" ry="6" fill="#a3a5a8"/><ellipse cx="92" cy="49" rx="5" ry="3" fill="#8d8f92"/>',
  river: '<path d="M0 40C40 34 90 38 160 36V46H0Z" fill="#6fae66"/>' + tree(16, 40, 22) + tree(34, 40, 18) + tree(134, 39, 22) + '<path d="M0 44H160V70H0Z" fill="#3f8fbf"/>' + wave(20, 52) + wave(74, 58) + wave(120, 51) + '<path d="M0 64C30 58 50 64 62 70H0Z" fill="#e3cf9c"/>',
  swamp: '<path d="M0 46H160V70H0Z" fill="#5d8a72"/>' + [22, 62, 118, 146].map((x, i) => `<path d="M${x - 9} 56C${x - 4} 50 ${x - 4} 30 ${x - 3} 8H${x + 3}C${x + 4} 30 ${x + 4} 50 ${x + 9} 56Z" fill="${i % 2 ? '#7d6a58' : '#6d5b4b'}"/><path d="M${x - 16} 6q16 -12 32 0q-4 12 -6 4q-4 14 -8 3q-5 15 -9 2q-5 8 -9 -9Z" fill="#6f9a66"/>`).join('') + wave(80, 60) + wave(34, 64),
  woods: ground('#8a9a52') + tree(18, 46, 42) + tree(50, 44, 34, '#55a05a') + tree(112, 45, 40, '#4c9653') + tree(144, 46, 36) + '<rect x="66" y="54" width="34" height="8" rx="4" fill="#8a6442"/><circle cx="100" cy="58" r="4" fill="#c9a272"/>',
  pines: ground('#e0cf9f') + pine(20, 48, 32) + pine(48, 45, 26) + pine(114, 46, 30) + pine(142, 49, 34) + '<path d="M70 58l4 -10l3 10l4 -9l2 9Z" fill="#8fae54"/>',
  field: ground('#b9c95f') + '<path d="M0 42V34M28 41V33M56 41V33M0 36L56 35" stroke="#8a6442" stroke-width="2.500"/>' + [76, 90, 106, 124, 142].map((x, i) => `<path d="M${x} 58l3 -13l3 13l4 -10l1 10Z" fill="${i % 2 ? '#8fae44' : '#a0b04a'}"/>`).join(''),
  yard: ground('#86c46a') + '<path d="M86 44V24L108 10L130 24V44Z" fill="#f1e2c4"/><path d="M80 26L108 7L136 26L132 29L108 13L84 29Z" fill="#b5563f"/><rect x="103" y="29" width="11" height="15" fill="#7a5638"/>' + tree(34, 48, 34) + '<circle cx="66" cy="54" r="4" fill="#e36b8f"/><circle cx="76" cy="57" r="4" fill="#f2b632"/><circle cx="58" cy="59" r="4" fill="#9a6bd0"/>',
  town: ground('#a9adb3') + [[10, 20, 24], [38, 8, 20], [62, 24, 26], [94, 12, 22], [122, 22, 28]].map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="${46 - y}" fill="${['#c98b6b', '#8ba3bd', '#d9c08f', '#a88bb0', '#8fb0a0'][i]}"/>` + [0, 1, 2].map(r => y + 5 + r * 9 < 40 ? `<path d="M${x + 4} ${y + 6 + r * 9}h5m${w - 18} 0h5" stroke="#fff6c9" stroke-width="4"/>` : '').join('')).join('') + '<path d="M0 60H160" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/>',
  coast: '<path d="M0 36H160V56H0Z" fill="#3f9fd0"/>' + wave(20, 42) + wave(66, 46) + wave(116, 41) + '<path d="M0 54C40 48 100 58 160 50V70H0Z" fill="#f0dcaa"/><path d="M128 54l4 -13l3 13l5 -11l2 11Z" fill="#9ab463"/><path d="M40 61l3 -3l3 3Z" fill="#e58f7b"/>',
  desert: '<path d="M0 42L24 22H48L60 42Z" fill="#c9805a"/>' + ground('#eccb8d') + '<path d="M112 54V22M112 40H100V30M112 36H124V26" stroke="#4f9a5a" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="66" cy="57" rx="9" ry="4" fill="#b98a5c"/>',
  rainforest: '<rect y="30" width="160" height="40" fill="#2f7d48"/>' + [14, 48, 92, 138].map((x, i) => `<rect x="${x - 3}" y="10" width="7" height="50" fill="#6a5038"/><ellipse cx="${x}" cy="${10 + i % 2 * 4}" rx="27" ry="13" fill="${i % 2 ? '#3c9a55' : '#2f8a4a'}"/>`).join('') + '<path d="M30 14Q34 40 28 52M72 16Q66 36 74 48M118 14Q124 34 116 50" stroke="#7cc06a" stroke-width="2" fill="none"/><path d="M58 64Q62 46 78 44Q74 58 58 64ZM104 66Q100 50 86 50Q90 62 104 66Z" fill="#56b565"/>',
};
export function scene(kind, night) {
  const stars = [[14, 10], [40, 6], [66, 14], [92, 7], [122, 24], [112, 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.100" fill="#fff"/>`).join('');
  return `<svg viewBox="0 0 160 70" aria-hidden="true" preserveAspectRatio="xMidYMax slice"><rect width="160" height="70" fill="${night ? '#1d2b57' : '#bfe6f7'}"/>${night ? '' : '<circle cx="142" cy="13" r="8" fill="#ffd34d"/>'}<g${night ? ' style="filter:brightness(.68) saturate(.8)"' : ''}>${SCENE[kind]}</g>${night ? stars + '<path d="M143 4a9 9 0 1 0 8 13a7.500 7.500 0 0 1 -8 -13Z" fill="#fff3c0"/>' : ''}</svg>`;
}

export const abroad = place => !(place in US);
// A map of the US, or of the world when the animal (or the question) is from far away. pin marks a place.
export function map({ home, pin, world = pin ? abroad(pin) : !!home?.far, label }) {
  const shapes = world ? WORLD : US, lvl = {};
  if (home) { for (const s of home.some) lvl[s] = 1; for (const s of home.most) lvl[s] = 2; for (const s of home.far || []) lvl[s] = 2; if (world && home.most.length) lvl['United States of America'] = home.far ? 1 : 2; }
  const [, x, y] = pin ? shapes[pin] : [], k = world ? 1.300 : 1.150;
  return `<svg class="map" viewBox="${world ? '60 0 900 400' : '45 -45 985 660'}" role="img" aria-label="${label}">${Object.entries(shapes).map(([n, [d]]) => `<path d="${d}" class="l${lvl[n] || 0}${n === pin ? ' here' : ''}"/>`).join('')}${pin ? `<g transform="translate(${x} ${y}) scale(${k})"><path class="pin" d="M0 0C-8 -22 -26 -32 -26 -52A26 26 0 0 1 26 -52C26 -32 8 -22 0 0Z"/><circle cy="-52" r="10" fill="#fff"/></g>` : ''}</svg>`;
}
