// Cartoon birds, drawn in code, in the same way as herps.js. All of them face left.
import { p, line, dot, oval, g, eye, spots, leaf, bush, reeds, water } from './herps.js';

const INK = '#2a2622';
const BEAK = {
  cone: c => p('M-12 -4L-23 1L-12 6Z', c, 'stroke="#00000033"'), big: c => p('M-11 -7L-25 1L-11 8Z', c, 'stroke="#00000033"') + line('M-23 1.500L-12 1.500', '#00000055', 1),
  thin: c => p('M-12 -2L-25 1.500L-12 3.500Z', c), long: c => p('M-12 -3L-33 1L-12 4Z', c), curved: c => line('M-12 0C-19 -1 -23 1 -26 5', c, 2.600),
  hook: c => p('M-11 -5C-19 -6 -23 -2 -22 6C-19 2 -16 4 -11 4Z', c, 'stroke="#00000033"'), dagger: c => p('M-12 -5L-37 1L-12 6Z', c),
};
// head parts sit around (0, 0); the head has a radius of 14
const CAP = 'M-14 -1C-14 -20 14 -20 14 1C6 -3 -6 -4 -14 -1Z', HOOD = 'M-14 1C-14 -19 14 -19 14 1C14 12 8 16 0 16C-8 16 -14 10 -14 1Z', BIB = 'M-13 4C-10 7 2 8 6 9C6 20 -8 20 -13 4Z';
const crestShape = { point: 'M-10 -9C-4 -20 8 -26 16 -27C12 -18 13 -10 13 -2Z', shaggy: 'M-10 -9L-6 -22L-1 -17L5 -26L8 -17L17 -22L14 -12L20 -10L12 0Z', tall: 'M-13 -5C-8 -24 6 -30 22 -27C16 -18 16 -8 12 2Z' };

// One body for songbirds, woodpeckers, hawks and doves. tilt lifts the head and drops the tail.
function bird({ back, belly, head = back, wing = back, tail = wing, breast, side, beak = 'cone', beakc = '#8a8378', crest, crestc, face = '', bars, marks = '', over = '', eyec, legs = '#6b5a4a', tilt = 0, size = 1, tailLen = 1, tailShape, longWing, dx = 0 }) {
  const tl = 24 * tailLen, t = tailShape === 'fork' ? `M70 56L${76 + tl} ${64 + tl * .3}L${74 + tl * .4} 68L${72 + tl} ${76 + tl * .3}L62 70Z` : tailShape === 'point' ? `M70 54L${78 + tl} ${66 + tl * .3}L62 70Z` : `M70 54L${75 + tl} ${60 + tl * .3}L${72 + tl} ${70 + tl * .3}L62 70Z`;
  const body = p(t, tail, 'stroke="#00000022"') + p('M22 38C18 62 30 81 52 81C68 81 80 70 80 58C74 46 58 40 44 28Z', back) + p('M22 40C18 62 30 81 52 81C60 81 67 78 72 74C54 74 40 62 38 42Z', belly)
    + (breast ? p('M22 38C19 52 23 62 30 70C40 66 44 56 42 40Z', breast) : '') + (side ? p('M38 60C44 72 58 78 70 75C64 81 44 84 34 74Z', side) : '') + marks
    + p(longWing ? 'M40 46C54 42 74 52 98 74C74 74 48 70 40 46Z' : 'M40 46C54 42 74 50 84 66C66 72 46 68 40 46Z', wing, 'stroke="#00000033" stroke-width="1"') + (bars ? line('M49 50C50 55 49 60 47 63M57 52C59 57 58 63 56 67', bars, 2.600) : '') + over;
  const hd = (crest ? p(crestShape[crest], crestc || head) : '') + dot(0, 0, 14, head) + face + BEAK[beak](beakc) + eye(-5, -2, 2.500, eyec);
  const leg = x => line(`M${x} 78V90M${x - 5} 91H${x + 4}`, legs, 2.400);
  const s = (tilt > 30 ? '' : leg(46) + leg(57)) + g(`rotate(${tilt} 52 62)`, body + g(`translate(33 32) rotate(${-tilt})`, hd));
  return size === 1 && !dx ? s : g(`translate(${(50 - 50 * size + dx).toFixed(1)} ${(91 - 91 * size).toFixed(1)}) scale(${size})`, s);
}
const streaks = c => line('M28 52V58M34 58V64M30 65V70M39 67V72M46 72V77M54 75V79', c, 2), bandsAcross = c => line('M23 50H38M23 56H40M25 62H43M29 68H48M36 74H56', c, 1.800);
const ladder = c => line('M46 48L43 56M53 49L50 62M60 51L57 67M67 55L65 69M74 60L73 69', c, 3);
const browline = c => line('M-12 -6C-6 -9 4 -8 12 -3', c, 3), mask = c => p('M-14 -5C-6 -9 6 -6 13 -2C8 4 -6 5 -14 3Z', c), stache = c => line('M-6 2L-7 11', c, 3.400);
const redSpot = p('M6 -12C12 -10 15 -5 14 0L8 -2Z', '#e2302a'), ringEye = dot(-5, -2, 4.600, '#fff');

function duck({ body, chest, head, belly = body, wing = body, back = wing, beakc = '#e8b52e', beak = 'M-12 -2C-20 -2 -26 1 -28 5C-20 8 -14 7 -10 6Z', face = '', crest = '', neck, eyec, patch, size = 1, long }) {
  const hx = long ? 24 : 27, hy = long ? 26 : 42;
  const s = p('M20 70C18 58 34 56 46 58C62 54 80 54 96 50C96 74 84 86 56 86C34 86 22 82 20 70Z', body) + p('M22 74C32 82 66 84 88 74C82 84 70 87 56 87C38 87 26 84 22 74Z', belly)
    + p(long ? 'M17 28C14 48 14 62 22 74C32 80 42 72 42 62C36 52 34 40 36 26Z' : 'M17 48C14 64 20 76 30 80C42 80 48 66 40 50Z', chest) + (neck ? line(long ? 'M18 52C24 56 32 56 37 52' : 'M18 56C26 60 34 60 40 56', neck, 3.400) : '')
    + p('M42 62C56 54 76 56 90 60C78 74 54 76 42 62Z', wing, 'stroke="#00000033" stroke-width="1"') + (patch ? p('M66 64L82 62L76 68L66 70Z', patch) : '') + g(`translate(${hx} ${hy})`, crest + dot(0, 0, 13, head) + face + p(beak, beakc, 'stroke="#00000033"') + eye(-3, -3, 2.400, eyec));
  return size === 1 ? s : g(`translate(${(50 - 50 * size).toFixed(1)} ${(87 - 87 * size).toFixed(1)}) scale(${size})`, s);
}
function wader({ body, neck = body, head = neck, beakc, beak = 'M-7 -3L-24 1L-7 4Z', legs, feet = legs, face = '', plume = '', wing = body, size = 1, tuft = '' }) {
  const s = line('M50 66V92M60 66V92', legs, 2.800) + line('M43 93H53M54 93H64', feet, 3.200) + tuft + p('M36 54C44 44 66 46 90 66C76 72 48 74 36 54Z', body, 'stroke="#00000022"') + line('M44 56C30 52 46 38 36 28C32 22 30 18 30 14', '#00000022', 9.500) + line('M44 56C30 52 46 38 36 28C32 22 30 18 30 14', neck, 8)
    + p('M46 52C58 46 74 54 90 66C72 68 54 66 46 52Z', wing, 'stroke="#00000022"') + g('translate(29 14)', plume + dot(0, 0, 7.500, head) + face + p(beak, beakc, 'stroke="#00000022"') + eye(-2, -1, 1.700, '#f0d23c'));
  return size === 1 ? s : g(`translate(${(50 - 50 * size).toFixed(1)} ${(93 - 93 * size).toFixed(1)}) scale(${size})`, s);
}
function owl({ body, belly, face, ring, eyes, tufts, marks = '', heart, size = 1 }) {
  const s = p('M20 46C16 78 32 91 50 91C68 91 84 78 80 46Z', body) + p('M30 54C28 80 40 88 50 88C60 88 72 80 70 54Z', belly) + marks + p('M20 50C12 66 20 82 30 86C28 72 28 60 30 52ZM80 50C88 66 80 82 70 86C72 72 72 60 70 52Z', ring) + line('M42 89V93M58 89V93', '#c9a24a', 5)
    + (tufts ? p('M22 28L18 6L40 18ZM78 28L82 6L60 18Z', tufts) : '') + oval(50, 34, 31, 24, body) + (heart ? p('M50 58C24 46 22 18 38 16C45 15 49 20 50 25C51 20 55 15 62 16C78 18 76 46 50 58Z', face, `stroke="${ring}" stroke-width="2"`) : [37, 63].map(x => dot(x, 35, 14, face, `stroke="${ring}" stroke-width="1.600"`)).join(''))
    + [38, 62].map(x => (eyes ? dot(x, 34, 7.400, eyes) : '') + dot(x, 34, eyes ? 4 : 5, '#1b1512') + dot(x - 1.600, 32, 1.500, '#fff')).join('') + p('M46 40L54 40L50 49Z', heart ? '#e8c9a0' : '#d9b84a');
  return size === 1 ? s : g(`translate(${50 - 50 * size} ${93 - 93 * size}) scale(${size})`, s);
}
const hummer = ({ back, belly, throat, head = back, edge = '' }) => p('M66 66L88 88L74 88L58 74Z', '#4a4f4a') + p('M50 44C58 18 76 8 92 6C88 26 76 44 58 54Z', '#a9b4b0', 'stroke="#6b7672" stroke-width="1"') + p('M28 34C26 54 40 72 64 74C70 66 62 46 44 34Z', back) + p('M28 38C28 56 42 72 62 74C52 64 44 54 42 42Z', belly)
  + dot(33, 31, 11, head) + p('M23 34C28 36 38 38 42 36C44 46 34 50 28 46Z', throat) + edge + line('M23 30L1 27', INK, 2.200) + eye(30, 28, 2.400) + p('M48 46C62 30 80 26 97 30C86 44 68 54 52 54Z', '#c3cdc9', 'stroke="#6b7672" stroke-width="1" opacity=".92"');

const R = '#dc2b2b', W = '#fbf8ef';
const BIRDS = {
  cardinal: () => bird({ size: .96, dx: -3, back: R, belly: '#ea4038', wing: '#b81f22', beak: 'big', beakc: '#f08a2c', crest: 'point', face: p('M-14 -5C-8 -7 -4 0 -6 9C-10 11 -14 7 -14 -5Z', INK), tailLen: 1.15 }),
  'summer-tanager': () => bird({ back: '#dd4038', belly: '#ea5a4a', wing: '#c4342e', beak: 'big', beakc: '#e0c58e' }),
  'scarlet-tanager': () => bird({ back: '#e8221e', belly: '#f03a2e', wing: '#1c1a1a', beak: 'big', beakc: '#cfc4a4', tailLen: .9 }),
  'house-finch': () => bird({ size: .85, back: '#97795c', belly: '#eadfcb', breast: '#dd4a3c', head: '#dd4a3c', wing: '#7d6349', bars: '#d9c8ac', marks: streaks('#8a6a4c'), face: p('M-2 -14C8 -14 15 -7 14 1C8 0 2 -6 -2 -14Z', '#97795c') }),
  'purple-finch': () => bird({ size: .85, back: '#b8506a', belly: '#f2d9d6', breast: '#d0587a', head: '#c8426a', wing: '#94485a', bars: '#dba0ac', side: '#d78a9a' }),
  'blue-jay': () => bird({ size: .93, dx: -3, back: '#5f8fd6', belly: '#eceae6', head: '#5f8fd6', wing: '#3569c4', beak: 'thin', beakc: INK, crest: 'point', tailLen: 1.2, face: p('M-13 2C-8 0 6 2 10 6C6 15 -8 16 -13 2Z', W) + line('M13 -4C16 6 10 14 -4 15', INK, 2.800), over: spots([[54, 52], [62, 56], [70, 60]], 2.200, '#fff') + line('M58 60L62 66M68 63L71 68', INK, 1.800) }),
  bluebird: () => bird({ size: .92, back: '#3a72d8', belly: W, breast: '#d9763a', side: '#d9763a', wing: '#2c5cc0', beak: 'thin', beakc: INK, tailLen: .8, face: p('M-13 5C-6 8 0 10 5 13C-2 17 -11 14 -13 5Z', '#d9763a') }),
  'indigo-bunting': () => bird({ size: .82, back: '#2f56d8', belly: '#3f78ea', wing: '#24409c', head: '#2a44c4', beakc: '#a9b0ba' }),
  'blue-grosbeak': () => bird({ back: '#2c4aa8', belly: '#3a5cc0', wing: '#26336a', bars: '#b8662c', beak: 'big', beakc: '#9aa0a8', face: p('M-14 -4L-8 -5L-8 6L-13 6Z', INK) }),
  'painted-bunting': () => bird({ size: .85, back: '#8ccb3a', belly: '#e8382c', breast: '#e8382c', head: '#3658d0', wing: '#4f9a3a', tail: '#8a4038', face: line('M-9 -2A4.600 4.600 0 1 1 -8.900 -1.900', '#e8382c', 1.800) }),
  'barn-swallow': () => bird({ size: .92, back: '#253f8e', belly: '#f0c79a', breast: '#e0a878', wing: '#1e3070', longWing: 1, tail: '#1e3070', tailShape: 'fork', tailLen: 1.1, beak: 'thin', beakc: INK, face: p(BIB, '#a8431e') + p('M-14 -3C-12 -9 -6 -12 -4 -12L-8 -5Z', '#a8431e') }),
  'tree-swallow': () => bird({ size: .92, back: '#2a7f9e', belly: '#fdfdfb', wing: '#3a4650', longWing: 1, tailLen: .8, beak: 'thin', beakc: INK, face: p('M-13 3C-4 2 6 2 12 7C6 16 -8 16 -13 3Z', '#fdfdfb') }),
  kingfisher: () => bird({ size: .9, dx: 1, back: '#5b7fa4', belly: W, breast: W, wing: '#4a6c90', head: '#5b7fa4', beak: 'dagger', beakc: INK, crest: 'shaggy', tailLen: .8, marks: line('M23 54C28 58 36 58 42 54', '#5b7fa4', 6), face: line('M-9 12C0 16 10 12 14 5', W, 5) + dot(-11, -3, 1.500, '#fff') }),
  goldfinch: () => bird({ size: .82, back: '#ffdc2e', belly: '#ffe75a', wing: '#1f1d1c', bars: '#fff', head: '#ffdc2e', beakc: '#f0a054', face: p('M-14 -4C-13 -15 -4 -17 4 -13C0 -8 -6 -7 -14 -4Z', INK) }),
  'pine-warbler': () => bird({ size: .82, back: '#a3a03c', belly: W, breast: '#f2d93a', wing: '#7b7f74', bars: '#fff', head: '#b8b03a', beak: 'thin', beakc: INK, face: p(BIB, '#f2d93a') }),
  'yellow-warbler': () => bird({ size: .82, back: '#e6cf2c', belly: '#ffe838', wing: '#c9b02a', head: '#ffe22e', beak: 'thin', beakc: INK, marks: streaks('#c4502e') }),
  'prothonotary-warbler': () => bird({ size: .82, back: '#a9a83a', belly: '#ffd21f', wing: '#7f96a8', head: '#ffc91a', beak: 'thin', beakc: INK }),
  'common-yellowthroat': () => bird({ size: .8, back: '#8a8a48', belly: '#e9dfae', breast: '#ffe02e', wing: '#77773c', head: '#8a8a48', beak: 'thin', beakc: INK, face: p(BIB, '#ffe02e') + line('M-10 -9C-2 -11 8 -8 13 -1', '#dfe0da', 3) + mask(INK) }),
  'baltimore-oriole': () => bird({ back: '#ff8f1f', belly: '#ffa02e', head: '#1f1b1a', wing: '#1f1b1a', bars: '#fff', beak: 'thin', beakc: '#8f98a4', tail: '#1f1b1a' }),
  robin: () => bird({ back: '#6b6660', belly: '#dc6a2c', breast: '#dc6a2c', head: '#3a3634', wing: '#5e5852', beak: 'thin', beakc: '#f0b52a', face: ringEye }),
  towhee: () => bird({ size: .95, dx: -3, back: '#232020', belly: W, breast: '#232020', side: '#cf5f26', head: '#232020', wing: '#232020', beakc: '#55504c', eyec: '#d8402a', tailLen: 1.15, over: p('M60 60L70 62L68 67Z', '#fff') }),
  chickadee: () => bird({ size: .8, back: '#9a9c9c', belly: '#f1ead9', wing: '#7f8486', head: W, beakc: INK, beak: 'thin', face: p(CAP, INK) + p(BIB, INK) }),
  titmouse: () => bird({ size: .88, back: '#8f9aa6', belly: '#f3f0ea', side: '#e8a878', head: '#8f9aa6', wing: '#7d8894', crest: 'point', beakc: INK, face: p('M-13 2C-6 0 4 3 6 8C2 15 -8 14 -13 2Z', '#f3f0ea') + p('M-14 -4L-9 -10L-7 -4Z', INK) }),
  'white-breasted-nuthatch': () => bird({ size: .85, back: '#7d92ac', belly: W, wing: '#5f7288', head: W, beak: 'thin', beakc: '#4a5058', tailLen: .5, face: p('M-13 -7C-8 -19 14 -19 14 2C8 -6 -2 -8 -13 -7Z', INK) }),
  'brown-headed-nuthatch': () => bird({ size: .74, back: '#8596a8', belly: '#efe6d6', wing: '#6b7b8c', head: '#efe6d6', beak: 'thin', beakc: '#4a5058', tailLen: .45, face: p(CAP, '#8a5a34') }),
  'carolina-wren': () => bird({ size: .85, back: '#a8602c', belly: '#eebb7c', breast: '#f5e2c0', head: '#a8602c', wing: '#94521f', beak: 'curved', beakc: '#5a4a3a', tail: '#94521f', tailLen: .01, marks: p('M70 60L82 30L92 36L80 66Z', '#94521f') + line('M76 48L86 52M79 40L89 44', '#6b3a14', 1.600), face: p(BIB, '#fff6e2') + browline('#fff') }),
  'house-wren': () => bird({ size: .74, back: '#8a6a4c', belly: '#d9c6a8', head: '#8f7052', wing: '#7a5a3c', beak: 'curved', beakc: '#5a4a3a', tailLen: .01, marks: p('M70 60L80 34L89 40L80 66Z', '#7a5a3c') + line('M75 50L84 54M78 43L87 47', '#54391f', 1.600), over: line('M54 50L52 58M62 53L60 62M70 58L68 66', '#54391f', 1.600) }),
  'song-sparrow': () => bird({ size: .85, back: '#8f6a48', belly: '#f6f0e2', head: '#a8876a', wing: '#7a4f30', beakc: '#77706a', marks: streaks('#6b4226') + dot(28, 60, 3.400, '#5a3418'), face: line('M-11 -8C-4 -12 8 -9 13 -2M-8 3C0 3 8 4 12 6', '#6b4226', 2.600) + line('M-9 9L-6 14', '#6b4226', 2.400) }),
  'white-throated-sparrow': () => bird({ size: .88, back: '#8a6440', belly: '#e6e1d8', breast: '#c3bfb8', head: '#b9b4ac', wing: '#7f5228', bars: '#efe6d4', beakc: '#8b939c', face: p(BIB, '#fff') + line('M-9 -10C0 -14 9 -9 13 -2', INK, 3) + line('M-11 -6C-2 -10 8 -6 13 1', '#fff', 3) + dot(-10, -5, 2.300, '#ffd21f') }),
  mockingbird: () => bird({ size: .88, dx: -3, back: '#a3a6a8', belly: '#efeeea', wing: '#6f7478', beak: 'thin', beakc: INK, tailLen: 1.3, eyec: '#e0c040', over: p('M56 58L68 60L64 66Z', '#fff'), bars: '#f3f3f0' }),
  catbird: () => bird({ size: .92, dx: -3, back: '#767b82', belly: '#8b9097', wing: '#666b72', beak: 'thin', beakc: INK, tail: '#3a3d42', tailLen: 1.2, marks: p('M62 72L74 70L78 76L66 80Z', '#a8482a'), face: p('M-13 -6C-10 -17 10 -17 13 -4C4 -9 -6 -8 -13 -6Z', '#26282c') }),
  'brown-thrasher': () => bird({ size: .86, dx: -2, back: '#b5622a', belly: '#f7ead2', wing: '#a05220', bars: '#f3e4c8', beak: 'curved', beakc: '#4a4038', tailLen: 1.4, eyec: '#f3c62e', marks: streaks('#6b3516') }),
  'cedar-waxwing': () => bird({ size: .9, back: '#b58f66', belly: '#f0dd8c', breast: '#c49a6c', head: '#c49a6c', wing: '#8b8c90', beakc: INK, crest: 'point', tailLen: .8, tail: '#77787c', marks: p('M88 66L97 69L93 78L85 74Z', '#ffd92e'), face: mask(INK), over: dot(74, 64, 2.200, '#e2302a') }),
  'mourning-dove': () => bird({ size: .9, dx: -4, back: '#c0a180', belly: '#e3c5a6', wing: '#ad8f70', head: '#cfae8c', beak: 'thin', beakc: '#4a4038', tailShape: 'point', tailLen: 1.2, legs: '#c4483e', over: spots([[56, 54], [64, 60], [70, 65], [55, 62]], 2.200, INK), face: dot(1, 6, 1.700, '#54402e') }),
  'collared-dove': () => bird({ size: .95, dx: -3, back: '#d8cbb8', belly: '#e6dccd', wing: '#c4b6a2', beak: 'thin', beakc: INK, tailLen: 1.1, legs: '#b8483e', eyec: '#b8322a', over: '', face: line('M4 14C9 13 13 10 15 6', INK, 3.200) }),
  pigeon: () => bird({ back: '#8e98a8', belly: '#a5aebb', breast: '#4f9a7c', head: '#5b6474', wing: '#b4bcc8', bars: INK, beak: 'thin', beakc: '#54504c', eyec: '#f07a2c', legs: '#d8506a', face: line('M-8 12C0 16 10 13 14 6', '#8a5ab0', 4.500) + dot(-13, -2, 2.200, '#fff') }),
  'red-winged-blackbird': () => bird({ back: '#1f1d20', belly: '#2a282c', wing: '#19181a', beak: 'thin', beakc: INK, over: oval(48, 51, 7.500, 5, '#e8301e') + line('M42 57C46 60 52 60 56 56', '#ffc92e', 3) }),
  grackle: () => bird({ size: .88, dx: -1, back: '#5a4a34', belly: '#54466a', head: '#2f3f8e', breast: '#33508e', wing: '#40354e', beak: 'long', beakc: INK, tailLen: 1.4, tail: '#33304a', eyec: '#ffe02e' }),
  crow: () => bird({ size: 1, dx: -1, back: '#25262b', belly: '#1d1e22', wing: '#17181b', beak: 'big', beakc: '#121214', legs: '#121214', over: line('M50 54C60 56 70 60 78 65', '#454a58', 1.800) }),
  starling: () => bird({ size: .9, back: '#2c3040', belly: '#33284a', head: '#2a4a48', wing: '#4a3c34', beak: 'thin', beakc: '#f0c22e', tailLen: .55, legs: '#c46a4a', marks: spots([[28, 50], [34, 56], [28, 62], [36, 66], [44, 72], [52, 76]], 1.700, '#efe6cf'), over: spots([[50, 52], [58, 56], [66, 60], [56, 63]], 1.600, '#efe6cf') }),
  'downy-woodpecker': () => bird({ tilt: 42, size: .82, back: W, belly: W, wing: '#1f1d1c', tail: '#1f1d1c', head: W, beak: 'cone', beakc: '#54504c', over: spots([[52, 52], [60, 55], [68, 60], [56, 61], [64, 66]], 1.900, '#fff'), face: p('M-13 -6C-8 -18 12 -17 14 -3C6 -9 -4 -9 -13 -6Z', INK) + line('M-6 2C2 1 8 2 13 5', INK, 4.500) + redSpot }),
  'hairy-woodpecker': () => bird({ tilt: 42, back: W, belly: W, wing: '#1f1d1c', tail: '#1f1d1c', head: W, beak: 'long', beakc: '#54504c', over: spots([[52, 52], [60, 55], [68, 60], [56, 61], [64, 66]], 1.700, '#fff'), face: p('M-13 -6C-8 -18 12 -17 14 -3C6 -9 -4 -9 -13 -6Z', INK) + line('M-6 2C2 1 8 2 13 5', INK, 4.500) + redSpot }),
  'red-bellied-woodpecker': () => bird({ tilt: 42, back: '#efe9dc', belly: '#e2cfae', wing: '#f6f2e8', tail: '#2a2725', head: '#e2cfae', beak: 'long', beakc: INK, over: ladder(INK), face: p('M-13 -7C-8 -19 14 -19 14 4L9 8C10 -2 0 -8 -13 -7Z', '#e8331e') }),
  'red-headed-woodpecker': () => bird({ tilt: 42, back: '#1c1d26', belly: W, wing: '#1c1d26', tail: '#1c1d26', head: '#cf1f26', beak: 'long', beakc: '#a9b0ba', marks: p('M22 38C21 44 22 48 24 50C32 50 40 46 44 38L36 26Z', '#cf1f26'), over: p('M60 60L83 66C74 70 62 70 56 66Z', '#fff') }),
  'pileated-woodpecker': () => bird({ tilt: 42, size: .9, back: '#1f1c1c', belly: '#1f1c1c', wing: '#19171a', tail: '#19171a', head: '#1f1c1c', beak: 'long', beakc: '#77787c', crest: 'tall', crestc: '#e8281e', eyec: '#ffd92e', face: line('M-10 5C0 5 6 8 10 13', '#fff', 4.500) + line('M-11 -5L-2 -7', '#fff', 1.600) + line('M-9 9L-4 11', '#e8281e', 2.800) }),
  flicker: () => bird({ tilt: 42, back: '#b8966c', belly: '#f3e4c4', wing: '#ab875a', tail: '#33291f', head: '#c4a27c', beak: 'long', beakc: '#54504c', over: line('M50 50L48 57M57 52L55 62M64 55L62 66M71 60L70 68', '#4a3a26', 2), marks: spots([[30, 60], [36, 66], [44, 72], [32, 70], [52, 77]], 2, INK) + p('M23 46C28 54 36 54 42 46C36 48 28 48 23 46Z', INK), face: line('M-9 6L-3 10', INK, 3) + p('M7 -11L15 -5L10 -3Z', '#e2302a') }),

  'red-tailed-hawk': () => bird({ tilt: 24, back: '#7a5638', belly: '#f7ecd8', wing: '#6b4a2e', tail: '#c4532a', head: '#8a6240', beak: 'hook', beakc: '#54504c', legs: '#e8b83a', tailLen: .9, marks: line('M26 62L29 67M32 62L35 69M38 66L41 72M45 68L47 74M52 71L53 77', '#6b4226', 2.600), over: spots([[56, 54], [64, 58], [58, 62]], 2, '#c9a880') }),
  'red-shouldered-hawk': () => bird({ tilt: 24, size: .95, back: '#6b4a34', belly: '#f0d2b0', wing: '#4a3a30', tail: '#26211e', head: '#9a6440', beak: 'hook', beakc: '#54504c', legs: '#e8c23a', marks: bandsAcross('#d0662c') + line('M84 62L81 70M91 65L88 73', '#fff', 1.800), over: oval(48, 51, 7, 5, '#c4602c') + spots([[60, 56], [67, 61], [60, 64], [73, 65]], 1.800, '#f3e9d8') }),
  'coopers-hawk': () => bird({ tilt: 24, size: .92, back: '#66788c', belly: '#f7ece0', wing: '#5a6b7e', tail: '#66788c', tailLen: 1.35, head: '#e0b494', beak: 'hook', beakc: '#3a3a3e', legs: '#f0cf3a', eyec: '#e0402a', marks: bandsAcross('#d07a4a') + line('M82 61L79 70M90 64L87 73M98 67L95 75', '#3a4654', 2.600), face: p('M-13 -6C-8 -18 12 -18 14 -3C6 -9 -4 -9 -13 -6Z', '#4a5a6e') }),
  kestrel: () => bird({ tilt: 20, size: .8, back: '#c96a34', belly: '#f7e2c4', wing: '#6f8cb0', tail: '#c96a34', tailLen: 1.2, head: W, beak: 'hook', beakc: '#54606e', legs: '#f0c03a', marks: spots([[30, 58], [36, 64], [44, 70], [32, 66]], 1.900, INK) + line('M94 70L91 79', INK, 4), over: spots([[54, 54], [62, 58], [70, 63]], 2, INK), face: p('M-12 -8C-6 -18 12 -17 14 -4C6 -9 -4 -10 -12 -8Z', '#6f8cb0') + dot(1, -12, 4, '#c96a34') + stache(INK) + line('M6 0L6 9', INK, 3) }),
  'peregrine-falcon': () => bird({ tilt: 24, back: '#54657a', belly: '#f6f1e8', wing: '#465669', longWing: 1, tail: '#54657a', tailLen: .7, head: '#2c3542', beak: 'hook', beakc: '#54606e', legs: '#f0cf3a', marks: bandsAcross('#7a8088'), face: p('M2 2C8 2 12 5 13 8C8 15 2 16 -1 14Z', '#f6f1e8') + p('M-14 4L-9 5L-10 14Z', '#f6f1e8') + dot(-5, -2, 4.300, '#f0cf3a') }),
  osprey: () => bird({ tilt: 20, back: '#5a4030', belly: '#fdfbf5', wing: '#4a3426', longWing: 1, tail: '#77604c', tailLen: .7, head: '#fdfbf5', beak: 'hook', beakc: '#2c2c30', legs: '#b9c0c4', eyec: '#ffd21f', face: line('M-8 -2C0 -3 8 -1 14 5', '#4a3426', 5) }),
  'bald-eagle': () => bird({ tilt: 20, size: 1.06, back: '#4a3222', belly: '#54392a', wing: '#3d291c', tail: '#fbf9f2', head: '#fbf9f2', beak: 'hook', beakc: '#ffc21f', legs: '#ffc21f', eyec: '#ffe27a', marks: p('M22 38C21 42 22 46 24 48L30 44L36 48L42 42L38 28Z', '#fbf9f2') }),
  'turkey-vulture': () => bird({ tilt: 16, back: '#3f342c', belly: '#33291f', wing: '#4a3c30', longWing: 1, tail: '#33291f', head: '#d84a44', beak: 'hook', beakc: '#f3ead6', legs: '#e0b8a8', marks: p('M22 42C30 34 40 34 48 40C44 52 28 54 22 42Z', '#2a211a') }),
  'black-vulture': () => bird({ tilt: 16, size: .96, back: '#232222', belly: '#1c1b1b', wing: '#2a2929', tail: '#1c1b1b', tailLen: .5, head: '#6b6664', beak: 'hook', beakc: '#c9bda6', legs: '#d9d4cc', face: line('M0 -10C5 -8 8 -4 9 1M-3 7C2 9 6 9 10 7', '#4a4644', 1.600), marks: p('M22 42C30 34 40 34 48 40C44 52 28 54 22 42Z', '#141313'), over: p('M70 58L84 66L74 69Z', '#dcd8d0') }),

  mallard: () => duck({ body: '#c9c4ba', chest: '#7a4426', head: '#1f7a4c', neck: '#fff', wing: '#a89f92', patch: '#3f5fd0' }),
  'wood-duck': () => duck({ body: '#d9ae6a', belly: '#f3ead6', chest: '#8a2f34', head: '#1f6a4a', wing: '#2f3f6e', beakc: '#e0442e', eyec: '#e8301e', crest: p('M-8 -11C6 -18 20 -8 24 14C16 14 8 8 4 2Z', '#2a5a5a'), face: line('M-3 -9C8 -9 16 0 21 11', '#fff', 1.800) + p('M-11 5C-4 6 0 2 3 5C4 12 -4 15 -9 11Z', '#fff'), neck: '#fff' }),
  'hooded-merganser': () => duck({ body: '#b0642e', chest: W, belly: W, head: INK, wing: '#2a2622', beak: 'M-12 0L-29 3L-11 5Z', beakc: '#3a3634', eyec: '#ffd21f', crest: p('M-10 -9C-4 -26 24 -26 25 -2C24 12 12 14 4 10Z', INK) + p('M2 -4C4 -18 20 -18 20 -3C19 6 10 8 4 5Z', '#fff'), neck: INK }),
  bufflehead: () => duck({ size: .82, body: '#fdfdfb', chest: '#fdfdfb', head: '#2a2c48', wing: '#26242a', beakc: '#8f9caa', beak: 'M-12 0C-18 0 -22 2 -23 5C-18 7 -14 7 -10 6Z', crest: dot(3, -3, 15, '#2a3a4c'), face: p('M-1 2C-2 -14 16 -18 19 -2C18 10 6 10 -1 2Z', '#fff') }),
  goldeneye: () => duck({ size: .95, body: '#fdfdfb', chest: '#fdfdfb', head: '#1f5440', wing: '#26242a', beakc: '#2a2826', beak: 'M-11 -2C-18 0 -22 2 -23 5C-18 7 -14 7 -10 6Z', eyec: '#ffd21f', crest: p('M-10 -8C-2 -20 14 -18 13 0Z', '#1f5440'), face: dot(-7, 5, 3.600, '#fff') }),
  shoveler: () => duck({ size: .84, body: '#b8562a', chest: '#fdfbf5', head: '#1f7352', wing: '#8f9cb0', beakc: '#26241f', beak: 'M-10 -3C-20 -2 -30 0 -37 3C-39 9 -32 12 -26 10C-20 9 -14 8 -9 7Z', eyec: '#ffd21f', patch: '#3f9a5a' }),
  'canada-goose': () => duck({ size: .9, long: 1, body: '#a08a70', belly: '#efe9dc', chest: INK, head: INK, wing: '#8a745a', beakc: '#1a1817', face: p('M-6 5C-2 0 6 -4 9 -2C10 6 4 13 -4 12Z', '#fff') }),
  brant: () => duck({ long: 1, size: .88, body: '#6b6258', belly: '#d9d3c8', chest: '#1f1d1e', head: '#1f1d1e', wing: '#54493f', beakc: '#141313', beak: 'M-12 -1C-18 0 -22 2 -23 5C-18 7 -14 7 -10 6Z', neck: '#fff' }),
  'snow-goose': () => g('translate(5 9) scale(.9)', duck({ long: 1, body: '#fdfdfb', chest: '#fdfdfb', head: '#fdfdfb', wing: '#f3f3ef', beakc: '#ee8f96', patch: null, belly: '#e9ebe9' }) + p('M76 62L99 52L94 62L82 68Z', '#1f1d1e')),

  'great-blue-heron': () => wader({ body: '#7f95ac', neck: '#a9b0b8', head: W, wing: '#6b829c', beakc: '#e8b43a', beak: 'M-7 -3L-28 1L-7 4Z', legs: '#6b6458', plume: line('M2 -5C10 -7 16 -4 20 0', INK, 2.400), face: line('M-3 -5C2 -7 6 -5 8 -2', INK, 2.600) }),
  'great-egret': () => wader({ body: '#fdfdfb', beakc: '#ffc21f', beak: 'M-7 -3L-27 1L-7 4Z', legs: '#1f1d1c', wing: '#f3f4f1' }),
  'snowy-egret': () => wader({ size: .82, body: '#fdfdfb', beakc: '#1f1d1c', legs: '#1f1d1c', feet: '#ffcf1f', wing: '#f3f4f1', plume: line('M4 -5C10 -5 13 -1 14 4M5 -3C10 -1 11 3 11 7', '#fdfdfb', 1.800), face: dot(-6, 0, 2.200, '#ffcf1f') }),
  'white-ibis': () => wader({ size: .85, body: '#fdfdfb', beakc: '#e8563a', beak: 'M-6 -3C-18 -3 -26 6 -27 18C-22 8 -16 4 -6 4Z', legs: '#e8563a', wing: '#f3f4f1', face: p('M-8 -3L-2 -3L-3 4L-8 3Z', '#e8563a') }),
  'sandhill-crane': () => wader({ body: '#a5a49e', wing: '#94908a', beakc: '#54504a', beak: 'M-7 -2L-22 1L-7 3Z', legs: '#33302c', face: p('M-8 -2C-6 -9 4 -9 5 -4C0 -3 -4 -2 -8 -2Z', '#d8302a'), tuft: p('M70 56C84 54 94 64 96 80C90 76 88 80 84 74C82 78 76 74 74 70Z', '#8a867e') }),
  'green-heron': () => g('translate(4 0)', line('M46 76V90M56 76V90M41 91H50M51 91H60', '#f0b02e', 2.800) + p('M66 62L92 74L86 80L62 74Z', '#2f4a44') + p('M26 44C24 64 36 78 56 78C70 76 78 68 80 62C66 50 50 44 42 32Z', '#3f6a5a') + p('M22 40C20 58 30 72 44 76C40 64 42 50 40 36Z', '#94402e') + line('M27 44C27 54 31 64 38 70', '#f3e6cf', 2.400) + p('M42 48C56 46 72 54 82 66C64 72 46 68 42 48Z', '#35594e', 'stroke="#20382f"') + line('M52 54L66 66M60 53L74 65', '#7f9c8a', 1.300) + p('M22 28C28 16 42 18 50 26C44 30 42 34 40 38Z', '#26403a') + dot(31, 32, 10.500, '#94402e') + p('M20 30C24 20 38 20 42 30C34 27 28 28 20 30Z', '#26403a') + p('M22 29L-1 34L22 37Z', '#4a4a34') + eye(26, 31, 2.200, '#ffd21f')),

  'barred-owl': () => owl({ body: '#94806a', belly: '#f1e8d8', face: '#ded2be', ring: '#77634e', marks: line('M38 62V74M44 66V80M50 62V76M56 66V80M62 62V74', '#77583c', 3) }),
  'great-horned-owl': () => owl({ size: 1.02, body: '#8a6a48', belly: '#dcc09a', face: '#c98a54', ring: '#33261a', eyes: '#ffd21f', tufts: '#54402c', marks: p('M36 58C44 64 56 64 64 58C60 54 40 54 36 58Z', '#fff') + line('M34 68H66M35 74H65M38 80H62', '#6b4c2e', 2.200) }),
  'screech-owl': () => owl({ size: .72, body: '#a9583a', belly: '#f0dcc8', face: '#c97850', ring: '#6b2f1a', eyes: '#ffe02e', tufts: '#94452a', marks: line('M40 62V78M50 60V82M60 62V78M36 68H44M46 72H54M56 68H64', '#77351c', 1.800) }),
  'barn-owl': () => owl({ body: '#dcae6a', belly: '#fdf8ec', face: '#fffdf6', ring: '#b8864a', heart: 1, marks: spots([[40, 66], [48, 72], [57, 66], [52, 80], [62, 74]], 1.300, '#8a6a48') }),

  'ruby-throated-hummingbird': () => hummer({ back: '#3f9a5a', belly: '#f3f1ea', throat: '#dc1f3a' }),
  'rufous-hummingbird': () => hummer({ back: '#cf6f2c', belly: '#f0c89c', throat: '#f0481e' }),
  'annas-hummingbird': () => hummer({ back: '#4f8f62', belly: '#b9c4b4', throat: '#e8307c', head: '#e8307c' }),
  'black-chinned-hummingbird': () => hummer({ back: '#5a8f5c', belly: '#e9e7dc', throat: '#1c1a1f', edge: line('M29 46C34 49 40 46 42 42', '#7a3fc0', 3) }),
};
export const isBird = id => id in BIRDS;
export const birdArt = id => BIRDS[id]();

// ---- homes: a branch, or the edge of a pond
const POND = new Set(['mallard', 'wood-duck', 'hooded-merganser', 'bufflehead', 'goldeneye', 'shoveler', 'canada-goose', 'brant', 'snow-goose', 'great-blue-heron', 'great-egret', 'snowy-egret', 'white-ibis', 'sandhill-crane', 'green-heron']);
const branch = line('M2 134C30 126 66 136 98 128', '#54371f', 9) + line('M2 133C30 125 66 135 98 127', '#7f5836', 6) + line('M74 131C82 124 88 118 92 112', '#7f5836', 3.600) + leaf(90, 116, -30, .5, '#5aa548') + leaf(92, 114, 40, .55, '#3f8a3a') + leaf(12, 132, -50, .5, '#4c9740') + leaf(16, 136, 160, .5, '#5aa548');
const feather = g('translate(50 104) rotate(38)', p('M0 -26C11 -18 11 6 0 18C-11 6 -11 -18 0 -26Z', '#8fb4d8', 'stroke="#4f7ea8" stroke-width="1.400"') + line('M0 -22V27', '#4f7ea8', 1.800) + line('M0 -8L7 -13M0 0L8 -5M0 8L6 3M0 -4L-7 -9M0 4L-8 -1', '#4f7ea8', 1.200));
export function birdHome(id, stage) {
  const pond = POND.has(id), on = up => g(`translate(4 ${up}) scale(.92)`, birdArt(id));
  return (pond ? reeds + water : branch) + (stage === 1 ? feather : stage === 2 ? on(43) + bush(32, 145, 1.750, '#3f8a3a', '#5aa548') + bush(68, 145, 1.650, '#4c9740', '#377b34') : stage === 3 ? on(pond ? 47 : 44) : '');
}
