// Cartoon reptiles and amphibians, drawn in code. Each is one drawing in a 100x100 box;
// home(id, stage) places it in its habitat in a 100x150 box: empty, clues, peeking out, moved in.
export const f = n => +n.toFixed(1);
export const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const dot = (x, y, r, c, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}" ${extra}/>`;
export const oval = (x, y, rx, ry, c, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${extra}/>`;
export const g = (t, s) => `<g transform="${t}">${s}</g>`;
export const eye = (x, y, r = 2.6, iris) => (iris ? dot(x, y, r * 1.45, iris) : '') + dot(x, y, r, '#1b1512') + dot(x - r * .3, y - r * .35, r * .35, '#fff');

// ---- snakes. The body is one thick line; markings are thinner dashed lines on top of it.
const POSE = {
  s: { d: 'M16 84C40 94 90 90 86 74C82 60 22 71 19 55C16 39 80 51 77 34C75 22 60 23 47 27', at: [47, 27], tail: [16, 84] },
  wave: { d: 'M95 74C91 58 81 56 75 67S61 88 51 74S39 45 25 50', at: [25, 50], tail: [95, 74] },
  climb: { d: 'M82 95C92 80 84 70 66 70S38 62 48 52S86 48 80 32S54 18 40 21', at: [40, 21], tail: [82, 95] },
};
const HEAD = { viper: 'M4 -7C-6 -15 -16 -11 -27 -3C-31 1 -30 6 -25 8C-14 12 -4 15 4 7Z', round: 'M4 -6C-6 -9 -18 -9 -24 -3C-27 2 -22 7 -14 7.500C-6 8 0 7 4 6Z' };
const tongue = line('M-26 2L-34 3M-34 3L-39 0M-34 3L-38 7', '#c4263a', 1.5);
// marks: [color, width, dash, offset, round?], or [color, width, 'front', percent] for the head end only. belly: a stripe of color along the underside. top: extra drawing on the head.
function snake({ pose = 's', w = 12, base, edge, marks = [], belly, head, kind = 'round', size = 1, top = '', eyes, tail = '' }) {
  const { d, at, tail: [tx, ty] } = POSE[pose];
  const run = ([c, k, dash = '', off = 0, round]) => dash === 'front' ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" pathLength="100" stroke-dasharray="0 ${100 - off} ${off} 0"/>` : `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" ${dash ? `stroke-dasharray="${dash}" stroke-dashoffset="${off}"` : ''} stroke-linecap="${round || !dash ? 'round' : 'butt'}"/>`;
  return (tail ? g(`translate(${tx} ${ty})`, tail) : '') + (belly ? g(`translate(0 ${f(w * .32)})`, run([belly, w])) : '') + run([edge, w + 1.6]) + run([base, w]) + marks.map(run).join('')
    + g(`translate(${at}) scale(${size})`, tongue + p(HEAD[kind], head || base, `stroke="${edge}" stroke-width="1.2"`) + top + eye(-14, -2.5, 2.4, eyes));
}
const rattle = [0, 1, 2, 3].map(i => oval(0, -i * 5, 4.6 - i * .5, 3, '#e2cf9a', 'stroke="#6b5a34" stroke-width="1"')).join('');
// A rattlesnake: coils stacked like a spring, tail up and buzzing.
function coiled({ base, edge, marks, head, top = '', size = 1, ends = '' }) {
  const ring = (y, rx, ry) => { const e = (c, w, dash = '') => `<ellipse cx="52" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}" ${dash && `stroke-dasharray="${dash}"`}/>`; return e(edge, 15.5) + e(base, 14) + marks.map(([c, w, dash]) => e(c, w, dash)).join(''); };
  const neck = 'M66 52C76 38 64 28 50 29', k = (c, w, dash = '') => `<path d="${neck}" fill="none" stroke="${c}" stroke-width="${w}" ${dash && `stroke-dasharray="${dash}"`}/>`;
  const s = g('translate(86 62) rotate(14)', line('M-4 14L0 2', ends || base, 6) + rattle) + ring(80, 36, 10) + ring(69, 28, 8) + ring(59, 18, 6) + k(edge, 12.5) + k(base, 11) + marks.map(([c, w, dash]) => k(c, w * .8, dash)).join('')
    + g('translate(50 29) scale(1.05)', tongue + p(HEAD.viper, head || base, `stroke="${edge}" stroke-width="1.2"`) + top + eye(-14, -3, 2.4, '#e8c04a'));
  return size === 1 ? s : g(`translate(${f(50 - 50 * size)} ${f(94 - 94 * size)}) scale(${size})`, s);
}
const mask = c => line('M-14 -2.500L2 3', c, 3.4);

// ---- frogs and toads, facing us
function frog({ skin, dark, belly, eyes = '#f0c43c', side = '', back = '', pads = '', sac = '', warts = '', face = '', size = 1 }) {
  const foot = x => pads ? dot(x - 5, 89, 3.4, pads) + dot(x, 91, 3.4, pads) + dot(x + 5, 89, 3.4, pads) : line(`M${x} 86L${x - 6} 91M${x} 86V92M${x} 86L${x + 6} 91`, dark, 3);
  const s = p('M27 84C8 84 6 60 24 53L40 76ZM73 84C92 84 94 60 76 53L60 76Z', dark) + p('M50 27C75 27 81 52 75 71C69 86 31 86 25 71C19 52 25 27 50 27Z', skin) + back + warts
    + p('M32 60C38 84 62 84 68 60C58 67 42 67 32 60Z', belly) + side + sac + [35, 65].map(x => line(`M${x} 76V87`, dark, 5.5) + foot(x)).join('')
    + [31, 69].map(x => dot(x, 31, 10.5, skin) + dot(x, 30, 7.2, eyes) + `<ellipse cx="${x}" cy="30" rx="4.800" ry="3.200" fill="#1b1512"/>` + dot(x - 1.6, 28.6, 1.3, '#fff')).join('') + line('M33 50Q50 60 67 50', '#2b3a1c', 2.2) + face;
  return size === 1 ? s : g(`translate(${f(50 - 50 * size)} ${f(92 - 92 * size)}) scale(${size})`, s);
}
export const spots = (pts, r, c, extra) => pts.map(([x, y, k = 1]) => dot(x, y, r * k, c, extra)).join('');

// ---- turtles, seen from the side, walking left
function turtle({ shell, rim, skin, dome = 24, top = '', face = '', legs = 'M30 72L26 90H40L43 74ZM66 74L68 90H82L80 72Z', eyes = '', tail = 'M88 74L98 80L88 80Z' }) {
  return p(tail, skin) + p(legs, skin) + p('M28 66C14 70 2 60 5 48C9 38 22 40 26 50C28 56 32 60 36 62Z', skin) + face + p(`M18 74C16 ${dome + 22} 34 ${dome} 55 ${dome}C78 ${dome} 94 ${dome + 22} 93 74Z`, shell) + top
    + p('M15 71H96C97 83 16 83 15 71Z', rim) + eye(12, 48, 2.6, eyes) + line('M5 55L13 56', '#2b2418', 1.3);
}
const scutes = (c, w = 1.6, y = 27) => line(`M36 ${y + 6}L40 48L32 70M55 ${y - 2}L56 46M74 ${y + 6}L70 48L78 70M40 48L56 46L70 48M22 58L36 60M56 46V70M88 58L74 60`, c, w);

// ---- lizards, seen from the side, head at the left
function lizard({ skin, edge, marks = '', under = '', tail = 'M66 60C84 66 96 58 95 44C94 34 86 32 82 37', tailc, legs = true, eyes = '' }) {
  const leg = d => line(d, edge, 7) + line(d, skin, 5);
  const toes = (x, y) => line(`M${x} ${y}L${x - 7} ${y + 2}M${x} ${y}L${x - 4} ${y + 5}M${x} ${y}L${x + 3} ${y + 5}`, edge, 2);
  return line(tail, edge, 8.5) + line(tail, tailc || skin, 7) + (legs ? leg('M40 60L48 72L44 82') + toes(44, 82) + leg('M62 60L74 70L70 82') + toes(70, 82) : '')
    + p('M5 42C10 32 24 30 32 38C44 40 60 46 70 56C70 66 60 68 50 66C38 64 32 58 26 54C16 54 6 50 5 42Z', skin, `stroke="${edge}" stroke-width="1.4"`) + under + marks
    + (legs ? leg('M33 56L28 68L33 78') + toes(33, 78) + leg('M58 62L56 74L60 84') + toes(60, 84) : '') + eye(17, 39, 2.6, eyes) + line('M6 45Q14 48 22 46', edge, 1.4);
}

// ---- alligators and their cousins: one body, different snouts
function croc({ skin = '#4d5b3e', dark = '#3f4a34', ridge = '#36422c', nose = 'M2 58C10 52 22 54 30 50', jaw = 'L4 66C0 64 0 60 2 58Z', extra = dot(5, 56, 2, '#36422c'), long }) {
  const s = p('M66 58C84 56 96 66 99 80C88 74 78 78 68 78Z', dark) + p(`${nose}C38 44 60 46 74 58C82 66 80 78 68 80H34C26 78 24 70 18 68${jaw}`, skin) + p('M4 66L20 68C26 74 28 78 36 80H64C50 76 36 72 26 66Z', '#dcd6a6') + p('M34 47L38 40L42 46L47 39L51 46L57 40L61 48L68 44L71 54L79 52L80 62L88 62L87 70Z', ridge) + p('M36 76L30 90H44L48 78ZM62 76L64 90H78L74 74Z', dark) + line('M3 62L26 63', '#26301e', 1.500) + p('M6 62.500L8 67L10 62.500L13 67L15 63L18 67.500L20 63Z', '#fff') + dot(28, 50, 5, skin) + eye(28, 49, 2.600, '#e2b93a') + extra;
  return long ? g('translate(16 14) scale(.84)', s) : s; // make room for a long snout
}

// ---- salamanders, seen from above, curving down to the right
function salamander({ skin, edge, marks = '', legs = edge }) {
  const L = (d) => line(d, legs, 5.4);
  return L('M30 36L42 24M23 47L12 60M60 60L74 50M54 70L46 86') + [[42, 24, -45], [12, 60, 135], [74, 50, -35], [46, 86, 120]].map(([x, y, r]) => g(`translate(${x} ${y}) rotate(${r})`, line('M0 0L5 -4M0 0H6.500M0 0L5 4', legs, 2.2))).join('')
    + p('M9 24C10 13 25 10 32 21C36 28 38 34 46 44C54 53 62 58 68 67C74 76 82 82 95 83C84 94 66 92 57 80C50 71 42 66 34 57C27 49 24 42 18 37C12 34 8 31 9 24Z', skin, `stroke="${edge}" stroke-width="1.4"`)
    + marks + eye(16, 19, 2.4) + eye(25, 17, 2.4);
}
const SPINE = [[22, 27], [28, 36], [34, 46], [43, 53], [51, 62], [58, 70], [66, 80], [77, 86]];

const HERPS = {
  copperhead: () => snake({ w: 13, base: '#dca97b', edge: '#8d4a24', kind: 'viper', head: '#c4804f', size: 1.05, eyes: '#e8b04a', marks: [['#8d4a24', 13, '10 7', 2], ['#8d4a24', 13, '1.500 15.500', 13], ['#b9713f', 6, '7 10', 0]] }),
  cottonmouth: () => snake({ w: 15, base: '#4b4838', edge: '#1f1e18', kind: 'viper', marks: [['#2c2a21', 15, '9 9']], size: .01 }) + g('translate(47 27)', p('M8 2C-4 14 -14 17 -26 13L-22 0L4 -6Z', '#fff', 'stroke="#c9c2b4"') + p('M8 -5C-4 -21 -16 -21 -30 -15C-30 -7 -20 -2 -8 1L8 5Z', '#3a382c', 'stroke="#1f1e18"') + p('M-28 -13C-20 -5 -10 0 0 3L-18 3Z', '#fff') + line('M-24 13C-14 17 -4 14 6 4', '#3a382c', 4) + eye(-13, -12, 2.4, '#b79a4a')),
  'timber-rattlesnake': () => coiled({ base: '#cbb98c', edge: '#5d5033', marks: [['#2c241a', 14, '5 9'], ['#b8763c', 3]], ends: '#1f1a14', head: '#c4b184' }),
  'diamondback-rattlesnake': () => coiled({ base: '#a99a6c', edge: '#4e4628', marks: [['#f3e6b4', 12, '12 4'], ['#33291a', 10, '9 7'], ['#8a7748', 4, '4 12']], top: line('M-22 -6L-4 5M-26 2L-8 9', '#f3e6b4', 1.6) + mask('#33291a') }),
  'pygmy-rattlesnake': () => coiled({ size: .78, base: '#b3b0a8', edge: '#57544c', marks: [['#2b2824', 8, '6 8'], ['#c96a35', 2.6, '4 3']], top: mask('#2b2824') }),
  'coral-snake': () => snake({ w: 11, base: '#17130f', edge: '#17130f', marks: [['#f6cf2e', 11, '19 9'], ['#d3262b', 11, '13 15', -3]], top: p('M-5 -8.200L3 -6V6L-5 7.800Z', '#f6cf2e') + p('M-11 -8.800L-5 -8.200V7.800L-11 7.800Z', '#f6cf2e') }),
  'scarlet-kingsnake': () => snake({ w: 11, base: '#17130f', edge: '#17130f', marks: [['#d3262b', 11, '15 13', 0], ['#f6cf2e', 11, '4 24', -19.500]], head: '#d3262b', top: p('M-4 -8L4 -6V6L-4 7.800Z', '#17130f') }),
  'scarlet-snake': () => snake({ w: 11, base: '#efe6cf', edge: '#8d2a20', marks: [['#17130f', 9, '19 6', 0], ['#d3262b', 8, '14 11', -2.500]], head: '#d3262b', top: line('M-3 -7V7', '#17130f', 3) + p('M-24 -3C-28 0 -26 4 -22 5Z', '#f0a080') }),
  'corn-snake': () => snake({ w: 12, base: '#e39a52', edge: '#8a4a20', marks: [['#4a1c10', 10, '.1 14', 0, 1], ['#c23a1e', 7.6, '.1 14', 0, 1]], head: '#dd8a44', top: line('M-18 -7L-8 -3L4 -6M-14 1L2 5', '#a5341c', 2.2) }),
  'rat-snake': () => snake({ pose: 'climb', w: 11, base: '#23231f', edge: '#0d0d0b', belly: '#e9e6da', top: p('M-24 2C-20 7 -8 8 4 6L-4 3Z', '#e9e6da') }),
  kingsnake: () => snake({ w: 13, base: '#1c1b19', edge: '#0c0b0a', marks: [['#f2e9b8', 13, '2.600 11.400']], top: line('M-20 1L-20 6M-14 2V7M-8 3V8M-2 2V7', '#f2e9b8', 1.8) }),
  'garter-snake': () => snake({ w: 11, base: '#e3d25a', edge: '#4a4a24', marks: [['#43502a', 8.6], ['#1f2616', 8.6, '4 4'], ['#f0df66', 2.8]], head: '#55612f' }),
  'ribbon-snake': () => snake({ pose: 'climb', w: 7.500, base: '#f5e27a', edge: '#5a4a24', marks: [['#4a3020', 5.600], ['#f8e88a', 2]], head: '#5a3a26', size: .8, top: dot(-20, 1, 1.600, '#fff') + line('M-10 -5V-1', '#fff', 1.6) }),
  'water-snake': () => snake({ w: 15, base: '#b99868', edge: '#4a2c18', marks: [['#6b3a20', 15, '10 5'], ['#8a4d2a', 7, '6 9', -2]], head: '#7d5030', top: line('M-24 4L-6 7M-13 0L2 4', '#3a2010', 1.4) }),
  'hognose-snake': () => snake({ w: 12, base: '#d8b46a', edge: '#6b4a22', marks: [['#4a3018', 9, '8 7']], size: .01 }) + g('translate(47 27)', p('M10 -9C0 -18 -12 -14 -14 -4C-20 -6 -26 -8 -31 -11C-30 -3 -26 5 -18 6C-8 10 4 16 12 8Z', '#d8b46a', 'stroke="#6b4a22" stroke-width="1.2"') + oval(1, -6, 3.4, 4.600, '#3a2410') + oval(2, 7, 3, 3.600, '#3a2410') + line('M-12 -2L-6 4', '#3a2410', 2.4) + eye(-17, -2, 2.300)),
  'ringneck-snake': () => snake({ pose: 'wave', w: 8, base: '#4c5560', edge: '#262c33', belly: '#f39a2b', size: .82, top: p('M-3 -8.500L3 -7V7L-3 8.500Z', '#ffc23a') }),
  'rough-green-snake': () => snake({ pose: 'climb', w: 7.500, base: '#7ed148', edge: '#3f8a2a', belly: '#f4f0a8', size: .85, top: p('M-24 2C-20 7 -8 8 4 6L-6 3Z', '#f4f0a8') }),
  'black-racer': () => snake({ pose: 'climb', w: 9, base: '#2c2f36', edge: '#0e1013', marks: [['#4b515c', 2]], top: p('M-25 1C-22 7 -14 8 -8 7L-12 2Z', '#fff') }),
  coachwhip: () => snake({ pose: 'climb', w: 8.500, base: '#d6b287', edge: '#7a5634', marks: [['#a37c56', 8.500, 'front', 62], ['#6b4a32', 8.500, 'front', 46], ['#2a1d15', 8.500, 'front', 32]], head: '#2a1d15' }),
  'brown-snake': () => snake({ pose: 'wave', w: 8.500, base: '#a98560', edge: '#5e4630', marks: [['#cdb08a', 3], ['#46321f', 1.600, '1.600 6', 0, 1]], size: .82, head: '#8a6a4a', top: line('M-4 -6V0', '#46321f', 2.6) }),
  'red-bellied-snake': () => snake({ pose: 'wave', w: 8, base: '#8a6248', edge: '#4e3424', belly: '#ee4a35', size: .8, top: dot(-1, -5, 2.4, '#efc79a') + dot(0, 4, 2, '#efc79a') }),
  'worm-snake': () => snake({ pose: 'wave', w: 7, base: '#7a5a50', edge: '#4a322c', belly: '#f5a9a0', size: .62, top: '' }),
  'pine-snake': () => snake({ w: 13, base: '#efe8d8', edge: '#6b6458', marks: [['#2b2622', 11, '9 9', 0], ['#6b5a4c', 5, '4 14', -2.500]], head: '#e6dcc8', top: line('M-22 -3L-14 -8M-8 -8L-6 -3', '#2b2622', 1.8) }),
  'indigo-snake': () => snake({ w: 16, base: '#1f2740', edge: '#0b0f1c', marks: [['#46588c', 3.600]], size: 1.15, top: p('M-25 0C-22 7 -14 8 -8 7L-12 1Z', '#c2452f') }),
  'mud-snake': () => snake({ w: 13, base: '#1b1c24', edge: '#0b0b10', belly: '#e23a3a', marks: [['#363a4c', 3]], top: p('M-24 2C-20 7 -8 8 4 6L-6 3Z', '#f0a24a') }) + POSEBARS('#e23a3a'),

  'box-turtle': () => turtle({ shell: '#5a4020', rim: '#c79a45', skin: '#b98a3a', dome: 20, face: spots([[22, 58], [16, 60], [24, 50]], 1.800, '#f2b43a'), eyes: '#d8402a', top: [[36, 56], [55, 36], [75, 56], [55, 60]].map(([x, y]) => [0, 60, 120].map(r => line(`M${x - 8} ${y}H${x + 8}`, '#f0b13a', 2.800, `transform="rotate(${r} ${x} ${y})"`)).join('')).join('') }),
  'painted-turtle': () => turtle({ shell: '#33402e', rim: '#2a3526', skin: '#3a4630', dome: 36, top: scutes('#c9b85a', 1.800, 41) + line('M22 77L27 75M36 79L39 75M52 80V75M68 79L66 75M84 77L80 75', '#e23b2a', 3), face: line('M8 42L22 48M7 60L24 60', '#f4d83a', 2.200) + line('M30 80L36 88M72 80L76 88', '#e23b2a', 2.200) }),
  slider: () => turtle({ shell: '#56683a', rim: '#7d8a4a', skin: '#4c6a38', dome: 32, top: scutes('#e0cf5a', 2, 37), face: p('M15 44C22 42 28 48 28 54C22 54 16 50 15 44Z', '#e0301e') + line('M6 57L24 61M9 42L16 40', '#f1e36a', 1.800) + line('M31 80L35 88M73 80L76 88', '#f1e36a', 2) }),
  cooter: () => turtle({ shell: '#5e5a34', rim: '#8a7f42', skin: '#2f3a28', dome: 28, top: scutes('#8a8248', 1.600, 33) + line('M44 40C52 46 40 54 48 62M64 40C72 48 60 54 68 64M28 56C34 60 28 64 32 68', '#e2b84a', 2), face: line('M7 43L26 52M5 52L28 62M9 60L26 65', '#f1df6a', 1.600) + line('M31 78L34 89M35 78L38 89M72 78L74 89', '#f1df6a', 1.600) }),
  'snapping-turtle': () => turtle({ shell: '#5c4c32', rim: '#46391f', skin: '#7a6a48', dome: 34, tail: 'M84 70L99 62L97 68L100 72L95 73L96 79L88 80Z', top: p('M30 46L38 34L46 40L55 30L64 40L74 34L82 48L70 52L55 46L42 52Z', '#6f5d3e') + line('M34 60L40 52M55 62V48M76 60L70 52', '#3b2f19', 2), face: p('M4 46L-1 52L6 56Z', '#5c4c32') + spots([[20, 60], [26, 58], [22, 54]], 1.300, '#5c4c32'), eyes: '#d9b04a' }),
  'musk-turtle': () => g('translate(11 20) scale(.78)', turtle({ shell: '#4a4030', rim: '#3a3224', skin: '#3b3a34', dome: 18, top: line('M55 20C44 34 40 56 42 70M55 20C66 34 72 56 70 70', '#655842', 2), face: line('M9 42L27 50M6 54L28 60', '#f2e7a4', 2.200) })),
  'softshell-turtle': () => p('M86 72L98 76L86 80Z', '#8a7b52') + p('M26 74L14 88H34L42 78ZM68 78L74 90H90L84 74Z', '#9a8b5e') + p('M30 66C20 58 14 50 10 46L-1 42L1 37L14 38C26 40 32 52 42 62Z', '#9a8b5e') + p('M20 72C22 54 40 46 58 46C80 46 96 58 97 72C96 82 24 82 20 72Z', '#a89a68', 'stroke="#6e6240" stroke-width="1.500"') + p('M24 75C40 81 78 81 94 75C90 84 30 84 24 75Z', '#e8dfb4') + spots([[40, 60], [54, 54], [68, 58], [82, 64], [58, 66], [74, 70], [44, 70]], 2.600, 'none', 'stroke="#4a4028" stroke-width="1.500"') + line('M10 42L26 48', '#f0e08a', 1.800) + eye(13, 41, 2.400, '#e0c060'),
  'gopher-tortoise': () => turtle({ shell: '#8a7452', rim: '#a08a62', skin: '#6f6350', dome: 22, legs: 'M22 68L16 92H36L44 74ZM66 74L68 92H86L84 70Z', tail: 'M90 76L95 80L89 80Z', top: line('M36 34L46 40L44 54L32 56L28 46ZM55 26L66 34L64 48L50 48L48 34ZM76 36L84 48L80 58L68 56L68 42ZM56 54L64 60L62 70H50L48 60Z', '#5f4e34', 1.800), face: line('M18 91L17 95M24 91V95M30 91V95M72 91V95M80 91V95', '#4a4234', 2.400) }),

  'green-anole': () => lizard({ skin: '#6ec24a', edge: '#3c7f2a', under: p('M16 51C12 64 24 70 32 57Z', '#ea4f7c') }),
  'brown-anole': () => lizard({ skin: '#a07a52', edge: '#5a4028', under: p('M16 51C12 64 24 70 32 57Z', '#ee6a26') + line('M16 53C14 62 22 66 28 60', '#f6d04a', 1.800), marks: line('M34 42C46 44 60 50 68 58', '#e6cf9f', 2.400) + spots([[38, 48], [46, 51], [54, 55], [61, 60]], 1.800, '#4a321e') }),
  'five-lined-skink': () => lizard({ skin: '#1f1d22', edge: '#0d0c10', tailc: '#2f7fe8', marks: line('M10 36C28 32 52 42 68 56M12 46C30 48 48 58 66 62M20 34C40 36 56 44 69 55', '#f3dc7a', 1.700) }),
  'fence-lizard': () => lizard({ skin: '#8f8778', edge: '#4c463c', under: p('M26 53C34 60 48 67 60 66C50 62 40 58 32 52Z', '#2f7fd0'), marks: line('M34 40L38 46L42 42M44 43L48 50L52 46M54 47L57 54L62 51', '#3b352c', 2.200) + line('M78 60L80 54M88 57L87 50', '#3b352c', 2) }),
  'glass-lizard': () => snake({ pose: 's', w: 11, base: '#c9a86a', edge: '#6a5228', marks: [['#4a3a1e', 1.800], ['#e6d29a', 11, '1 5'], ['#6a5228', 4, '1 5', -2]], size: .95, top: line('M-8 -4V2', '#4a3a1e', 2.200) }),
  alligator: () => croc({}),
  'american-crocodile': () => croc({ long: 1, skin: '#9da088', dark: '#74775f', ridge: '#5c5f4c', nose: 'M-9 60C-2 57 2 60 8 59C18 58 24 54 30 50', jaw: 'L-6 67.500C-13 67 -13 62 -9 60Z', extra: line('M-10 63.500L6 63', '#26301e', 1.500) + p('M-6 63L-4 67L-2 63Z', '#fff') + p('M0 68L2.500 55L5.500 68Z', '#fff', 'stroke="#5c5f4c" stroke-width=".8"') }),
  'spectacled-caiman': () => croc({ skin: '#7d8a4a', dark: '#5c6836', ridge: '#4a552b', extra: line('M22 48C24 43 32 43 34 47', '#4a552b', 3.4) + line('M58 56V68M66 58V70M50 54V66', '#4a552b', 3) }),
  gharial: () => croc({ long: 1, skin: '#8a8a5c', dark: '#6b6b44', ridge: '#585838', nose: 'M-15 61.500L16 60.500C22 58 26 53 30 50', jaw: 'L-15 66.500C-18 66 -18 62 -15 61.500Z', extra: line('M-16 64L10 63.500', '#26301e', 1.300) + p('M-12 64L-11 67L-9.500 64L-7 67L-5.500 64L-3 67L-1.500 64L1 67L2.500 64L5 67L7 64Z', '#fff') + dot(-14.500, 60.500, 4, '#6b6b44') }),

  'green-tree-frog': () => frog({ skin: '#6cc13c', dark: '#4e9a2c', belly: '#eef6cf', pads: '#8bd45c', side: line('M22 50C27 60 28 70 27 80M78 50C73 60 72 70 73 80', '#fbf7d8', 3.600) }),
  'gray-tree-frog': () => frog({ skin: '#a5aa9c', dark: '#7c8274', belly: '#f1efe4', pads: '#c3c7ba', back: p('M40 34L50 40L60 34L64 44L56 50L50 46L42 51L36 44Z', '#6d7365'), side: p('M24 70L32 78L24 82ZM76 70L68 78L76 82Z', '#f2a32a'), face: dot(31, 41, 2.600, '#f4f4ee') + dot(69, 41, 2.600, '#f4f4ee') }),
  'spring-peeper': () => frog({ size: .74, skin: '#c99a68', dark: '#a0744a', belly: '#f3e6cc', pads: '#dcb486', back: line('M40 34L60 48M60 34L40 48', '#7a5230', 3), sac: dot(50, 66, 14, '#f5dcae', 'stroke="#c99a68" stroke-width="1.200"') }),
  bullfrog: () => frog({ skin: '#6f8a3a', dark: '#50662a', belly: '#f0e9b4', eyes: '#d9a83a', back: spots([[42, 36], [58, 38], [50, 44]], 2.400, '#4d6126'), face: spots([[20, 44], [80, 44]], 6.500, '#8a6a34', 'stroke="#3f5020" stroke-width="1.500"') }),
  'green-frog': () => frog({ size: .9, skin: '#5fae4c', dark: '#6f7a3a', belly: '#f6f1d6', eyes: '#d9a83a', side: line('M26 42C30 56 30 66 30 78M74 42C70 56 70 66 70 78', '#3a7a2e', 3), face: spots([[21, 45], [79, 45]], 4.600, '#9a7a3e', 'stroke="#3a7a2e" stroke-width="1.400"') }),
  'leopard-frog': () => frog({ skin: '#8fae52', dark: '#6e8a3c', belly: '#faf6e4', eyes: '#d8b04a', back: spots([[42, 36, .9], [58, 36, .9], [50, 43], [30, 56], [70, 56], [27, 68, .8], [73, 68, .8]], 4, '#43301c') + spots([[13, 66], [87, 66], [19, 76], [81, 76]], 3, '#43301c'), side: line('M27 44C31 54 30 66 29 76M73 44C69 54 70 66 71 76', '#e8d98a', 2.200) }),
  'american-toad': () => frog({ skin: '#a5744a', dark: '#83583a', belly: '#ead9b8', eyes: '#e0b23a', warts: spots([[42, 36], [58, 36], [50, 42], [28, 56], [72, 56], [27, 68], [73, 68], [36, 44, .8], [64, 44, .8], [14, 68], [86, 68], [20, 78, .8], [80, 78, .8]], 3, '#c9925f', 'stroke="#6b4428" stroke-width="1.200"') }),

  'red-eft': () => salamander({ skin: '#f47c28', edge: '#c2521a', marks: SPINE.slice(1, 7).map(([x, y], i) => dot(x + (i % 2 ? 3 : -3), y, 2.500, '#d3262b', 'stroke="#2b1a12" stroke-width="1.200"')).join('') }),
  'spotted-salamander': () => salamander({ skin: '#2f3540', edge: '#171a20', marks: SPINE.map(([x, y], i) => dot(x + (i % 2 ? 4 : -4), y + (i % 2 ? -3 : 2), i ? 3.600 : 3, '#ffd21f')).join('') }),
  'red-salamander': () => salamander({ skin: '#e2452e', edge: '#9a2a1c', marks: SPINE.flatMap(([x, y], i) => [[x - 3, y - 2], [x + 4, y + 1], [x, y + 4]]).map(([x, y], i) => dot(x, y, i % 2 ? 1.200 : .9, '#3b120c')).join('') }),
  'marbled-salamander': () => salamander({ skin: '#25262c', edge: '#0f1014', marks: SPINE.slice(1).map(([x, y], i) => line(`M${x - 6} ${y + 4}Q${x} ${y - 3} ${x + 6} ${y - 5}`, '#e8ebee', 4)).join('') }),
  'smooth-green-snake': () => snake({ pose: 'wave', w: 8.500, base: '#8ddc5a', edge: '#3f8a2a', belly: '#fbfae0', size: .82, marks: [['#a9ea7c', 2.400]] }),
  'green-vine-snake': () => snake({ pose: 'climb', w: 6.500, base: '#58b83a', edge: '#2c6e20', belly: '#f3f0b0', size: .01 }) + g('translate(40 21)', line('M-32 4L-40 4', '#5aa53a', 1.6) + p('M6 -5C-6 -8 -16 -4 -34 3C-22 7 -8 8 6 5Z', '#58b83a', 'stroke="#2c6e20" stroke-width="1.2"') + line('M-30 4L4 3', '#f3f0b0', 1.800) + eye(-9, -1.500, 2.200, '#f0c43c')),
  'green-tree-python': () => snake({ w: 15, base: '#4fb648', edge: '#1f6e34', kind: 'viper', eyes: '#e8e4b0', belly: '#d9e87a', marks: [['#fdfdf0', 3.400, '.1 13', 0, 1]] }),
  bullsnake: () => snake({ w: 13, base: '#e6c46a', edge: '#7a5a24', marks: [['#5c3a1c', 11, '8 7', 0], ['#7d5628', 5, '3 12', -2]], head: '#dcb75c', top: line('M-14 -2L-8 7M-19 -5L-9 -8', '#4a2e16', 2.200) }),
  'queen-snake': () => snake({ pose: 'wave', w: 8.500, base: '#6e5a40', edge: '#42341f', belly: '#efdc8c', size: .82, top: line('M-22 3L4 5', '#efdc8c', 2) }),

  'alligator-snapping-turtle': () => turtle({ shell: '#4d4433', rim: '#372f22', skin: '#665a44', dome: 40, tail: 'M84 72L100 68L88 79Z', top: p('M20 60L26 42L36 50L42 30L52 42L60 28L68 42L78 33L82 50L92 48L92 66L18 70Z', '#5f5440', 'stroke="#2f281c" stroke-width="1.400"') + line('M36 50L40 66M52 42L54 66M68 42L68 66M82 50L80 66', '#2f281c', 1.600), face: p('M5 42L-4 48L-2 57L4 53L8 58Z', '#665a44') + spots([[20, 60], [26, 58]], 1.500, '#372f22') }),
  'mud-turtle': () => g('translate(9 16) scale(.82)', turtle({ shell: '#7a5c36', rim: '#c29a52', skin: '#4a3e30', dome: 30, top: scutes('#5a4226', 1.500, 35), face: spots([[20, 50], [23, 56], [16, 58], [21, 44], [27, 62]], 1.700, '#e6c95a') })),
  'spotted-turtle': () => turtle({ shell: '#23262b', rim: '#14161a', skin: '#2e3034', dome: 34, face: spots([[21, 50], [17, 42], [24, 58]], 2, '#f7a833'), top: spots([[30, 58], [40, 46], [46, 62], [55, 40], [60, 55], [70, 45], [75, 62], [84, 57], [35, 68], [67, 68]], 2.600, '#ffd92e') }),
  'smooth-softshell': () => p('M86 72L98 76L86 80Z', '#a48a66') + p('M26 74L14 88H34L42 78ZM68 78L74 90H90L84 74Z', '#b59a74') + p('M30 66C20 58 14 50 10 46L-1 42L1 37L14 38C26 40 32 52 42 62Z', '#b59a74') + p('M20 72C22 58 40 52 58 52C80 52 96 60 97 72C96 82 24 82 20 72Z', '#c9a87c', 'stroke="#8a6c48" stroke-width="1.500"') + p('M24 75C40 81 78 81 94 75C90 84 30 84 24 75Z', '#f3e6cc') + line('M40 62L46 60M62 60H68M78 66L84 68M52 68H58', '#a5835a', 2) + line('M10 42L26 48', '#5c4630', 1.800) + eye(13, 41, 2.400, '#e0c060'),
  'pig-nosed-turtle': () => turtle({ shell: '#7f8a7c', rim: '#5f6b5e', skin: '#8f9a8c', dome: 34, legs: 'M34 70C24 78 12 88 4 92C18 96 36 92 46 76ZM70 74C74 84 84 90 94 90C92 82 88 76 84 72Z', face: p('M6 42L-4 43C-6 47 -6 51 -3 53L6 52Z', '#a9b3a2') + dot(-3, 46.500, 1.200, '#3a4238') + dot(-3, 50, 1.200, '#3a4238') + line('M16 40L24 45', '#dfe5d6', 2.400), top: line('M34 50C46 42 66 42 78 50', '#6b776a', 2) }),
  'desert-tortoise': () => turtle({ shell: '#a07d48', rim: '#b8935a', skin: '#8a7458', dome: 14, legs: 'M22 68L16 92H36L44 74ZM66 74L68 92H86L84 70Z', tail: 'M90 76L95 80L89 80Z', top: [[36, 52], [55, 34], [75, 52], [55, 60]].map(([x, y]) => oval(x, y, 9, 8, '#8a6636') + oval(x, y, 5.500, 5, '#b5925a') + oval(x, y, 2.400, 2, '#7a5830')).join('') + line('M18 91L17 95M24 91V95M30 91V95M72 91V95M80 91V95', '#5a4a36', 2.400) }),
  'red-footed-tortoise': () => turtle({ shell: '#2e2822', rim: '#1f1a16', skin: '#4a4038', dome: 20, legs: 'M22 68L16 92H36L44 74ZM66 74L68 92H86L84 70Z', tail: 'M90 76L95 80L89 80Z', top: [[34, 54], [55, 34], [76, 54], [55, 60]].map(([x, y]) => oval(x, y, 5.500, 4.500, '#e0b04a')).join('') + spots([[23, 76], [28, 82], [21, 85], [33, 78], [73, 78], [79, 83], [74, 88], [82, 76]], 2.300, '#e8412a'), face: spots([[17, 42], [22, 46]], 2.200, '#f0982e') }),

  'squirrel-tree-frog': () => frog({ size: .84, skin: '#a9b94e', dark: '#7f9038', belly: '#f3efd4', pads: '#c4d06e', back: spots([[43, 38], [58, 36], [51, 45]], 2.200, '#7a6a34'), side: line('M23 54C27 62 28 68 28 74M77 54C73 62 72 68 72 74', '#d9dc9a', 3) }),
  'fowlers-toad': () => frog({ skin: '#b5a07a', dark: '#8f7c5a', belly: '#f1e8d2', eyes: '#d9b04a', back: line('M50 28V56', '#f0e6c4', 3) + [[39, 41], [61, 41], [27, 60], [73, 60]].map(([x, y]) => oval(x, y, 6.500, 5, '#54452e') + spots([[x - 3, y], [x + 3, y - 1], [x, y + 2.500]], 1.300, '#c9b48a')).join('') }),
  'spadefoot-toad': () => frog({ size: .92, skin: '#6e5a3c', dark: '#54432c', belly: '#efe9da', eyes: '#f0d23c', back: line('M40 30C46 40 34 50 30 66M60 30C54 40 66 50 70 66', '#e6d25a', 3.200), face: [31, 69].map(x => dot(x, 30, 6, '#f0d23c') + oval(x, 30, 1.700, 5, '#1b1512')).join('') }),

  'green-iguana': () => p('M22 34L20 24L27 31L28 21L34 32L38 24L42 36L48 29L51 41L58 36L60 47L66 44L68 54Z', '#4a7a34') + lizard({ skin: '#7fae4e', edge: '#41662a', under: p('M12 51C10 68 26 74 34 57Z', '#8fbb5e', 'stroke="#41662a" stroke-width="1"') + dot(22, 48, 3.600, '#d4e0a8', 'stroke="#41662a" stroke-width="1"'), marks: line('M80 62L79 55M88 60L85 53M94 54L88 49M97 44L90 43', '#33451f', 2.600) }),
  'knight-anole': () => lizard({ skin: '#58b03a', edge: '#2c6a22', under: p('M14 51C8 70 28 76 34 57Z', '#f3a6b4'), marks: line('M14 44.500L27 46', '#f6ee9a', 2.600) + line('M34 47L46 54', '#f6ee9a', 4) }),
  'house-gecko': () => lizard({ skin: '#e6c9b0', edge: '#a07c62', eyes: '#d8b45a', marks: spots([[30, 42], [37, 46], [43, 45], [48, 52], [55, 52], [60, 58], [40, 53], [26, 45]], 1.900, '#8a6248') + line('M76 62L77 55M85 61L83 54M93 56L88 50M97 46L90 45', '#8a6248', 3) }) + dot(17, 39, 5, '#e0b85a') + oval(17, 39, 1.500, 4.400, '#1b1512') + [[33, 79], [60, 85], [44, 83], [70, 83]].map(([x, y]) => dot(x - 5, y + 2, 2.200, '#e6c9b0', 'stroke="#a07c62" stroke-width="1"') + dot(x + 2, y + 3, 2.200, '#e6c9b0', 'stroke="#a07c62" stroke-width="1"')).join(''),
  'broad-headed-skink': () => lizard({ skin: '#a5814e', edge: '#5c4424', marks: p('M3 43C7 28 26 26 33 38C32 50 28 56 20 57C10 57 3 51 3 43Z', '#ee6f2c', 'stroke="#a54414" stroke-width="1.400"') + line('M40 45C50 48 60 54 68 60', '#c9a670', 2) + eye(16, 38, 2.600) + line('M4 46Q13 50 22 47', '#a54414', 1.400) }),
  racerunner: () => lizard({ skin: '#5e5136', edge: '#33290f', tailc: '#8a7a58', marks: p('M9 42C14 35 24 34 31 40C36 42 42 44 46 47L40 54C32 52 28 50 24 50C16 50 10 48 9 42Z', '#7cc24a') + line('M26 37C44 40 58 48 68 57M24 43C42 45 56 53 67 61M26 49C38 51 50 58 60 64', '#f6eeb0', 1.700) + eye(17, 39, 2.600) }),
  'slow-worm': () => snake({ pose: 'wave', w: 10, base: '#b98a4e', edge: '#6b4a24', size: .8, marks: [['#e2be82', 3], ['#7a5630', 1, '', 0]] }),

  'cave-salamander': () => salamander({ skin: '#f08a34', edge: '#b0541a', marks: SPINE.flatMap(([x, y], i) => [[x - 4, y - 1], [x + 4, y + 2]]).map(([x, y]) => dot(x, y, 1.900, '#24150e')).join('') }),
  'california-newt': () => salamander({ skin: '#7a4e30', edge: '#ee8a2c', legs: '#d9782a', marks: line('M26 30C34 42 46 54 64 74', '#8f6242', 3) }),
  'tiger-salamander': () => salamander({ skin: '#4a4434', edge: '#27231a', marks: SPINE.map(([x, y], i) => oval(x + (i % 2 ? 3 : -3), y, i % 3 ? 5 : 3.400, i % 2 ? 3 : 4.400, '#d9b83e', `transform="rotate(${i * 47} ${x} ${y})"`)).join('') }),
  'fire-salamander': () => salamander({ skin: '#1c1b20', edge: '#0a0a0c', marks: dot(12, 26, 2.800, '#ffd21f') + dot(28, 22, 2.800, '#ffd21f') + line('M26 32L30 40M36 45L46 58M52 58L58 68M62 75L74 84', '#ffd21f', 5) + line('M42 47L48 52M60 66L66 74', '#ffd21f', 3.400) }),
};
// The mud snake's red belly climbs its sides in bars.
function POSEBARS(c) { return `<path d="${POSE.s.d}" transform="translate(0 4.500)" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="4 5"/>`; }

export const isHerp = id => id in HERPS;
export const herp = id => HERPS[id]();

// ---- homes
const POND = new Set(['cottonmouth', 'water-snake', 'mud-snake', 'ribbon-snake', 'alligator', 'painted-turtle', 'slider', 'cooter', 'snapping-turtle', 'musk-turtle', 'softshell-turtle', 'bullfrog', 'green-frog', 'leopard-frog', 'green-tree-frog', 'spring-peeper',
  'american-crocodile', 'spectacled-caiman', 'gharial', 'queen-snake', 'alligator-snapping-turtle', 'mud-turtle', 'spotted-turtle', 'smooth-softshell', 'pig-nosed-turtle', 'california-newt']);
const SNAKY = new Set(Object.keys(HERPS).filter(id => /snake|copperhead|cottonmouth|black-racer|coachwhip|glass|python|slow-worm/.test(id)));
export const leaf = (x, y, r, s, c) => p('M0 0C-12 -8 -10 -26 0 -34C10 -26 12 -8 0 0Z', c, `transform="translate(${x} ${y}) rotate(${r}) scale(${s})"`);
export const bush = (x, y, s, a, b) => [-70, -40, -12, 16, 44, 72].map((r, i) => leaf(x, y, r, s, i % 2 ? a : b)).join('');
export const reeds = [[8, -6], [14, 4], [90, 5]].map(([x, r]) => g(`translate(${x} 138) rotate(${r})`, line('M0 0V-44', '#5c8f3a', 3) + `<rect x="-3" y="-50" width="6" height="15" rx="3" fill="#7a4a26"/>`)).join('');
export const water = oval(50, 138, 48, 11, '#4f9fc4') + line('M14 136H30M62 141H84', '#bfe3f0', 1.800) + oval(50, 136, 30, 6.500, '#4f9a45') + p('M50 136L66 130L70 134Z', '#4f9fc4');
const log = oval(50, 141, 48, 8, '#b98f52') + p('M10 129H88C95 129 95 142 88 142H10Z', '#7a5433') + line('M22 134H52M60 138H80', '#5f3f24', 1.600) + oval(10, 135.500, 5, 6.500, '#d6b07c') + oval(10, 135.500, 2.300, 3, 'none', 'stroke="#a37a48" stroke-width="1.200"');
const trail = line('M8 116C18 102 26 102 34 114S52 124 60 112S80 102 92 114', '#8a6a3c', 6), ripples = [[50, 122, 20], [50, 122, 11]].map(([x, y, r]) => oval(x, y, r, r * .32, 'none', 'stroke="#3f8fb8" stroke-width="2.600"')).join('') + spots([[38, 108], [46, 98], [57, 106]], 3.600, '#d8eff7', 'stroke="#3f8fb8" stroke-width="1.600"');
const steps = [[22, 118], [40, 110], [58, 118], [76, 110]].map(([x, y]) => dot(x, y, 4, '#6d4f2a') + dot(x - 5.500, y - 5, 1.800, '#6d4f2a') + dot(x, y - 8, 1.800, '#6d4f2a') + dot(x + 5.500, y - 5, 1.800, '#6d4f2a')).join('');
export function home(id, stage) {
  const pond = POND.has(id), on = up => g(`translate(4 ${up}) scale(.92)`, herp(id));
  return (pond ? reeds + water : log) + (stage === 1 ? (SNAKY.has(id) ? trail : pond ? ripples : steps) : stage === 2 ? on(43) + bush(32, 145, 1.750, '#3f8a3a', '#5aa548') + bush(68, 145, 1.650, '#4c9740', '#377b34') : stage === 3 ? on(pond ? 45 : 43) : '');
}
