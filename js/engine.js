// Learning rules. Pure functions: no DOM, no clock of their own (now is passed in), random is injectable.
export const DAY = 864e5;
export const BLOOM_BOX = 4, BLOOM_PHOTOS = 3, MAX_GROWING = 6;
const WAIT = [0, 0, 0, 0, 1, 3, 7, 21]; // days until review, by box

export const fact = (p, id) => p.facts[id] || { box: 0, n: 0, c: 0, met: false, bloomed: 0, kept: false, due: 0, last: 0, photos: [] };
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

// 0 seed, 1 sprout, 2 bud, 3 bloom. A bloom is never taken away.
export const stage = f => f.bloomed ? 3 : f.box >= 2 ? 2 : f.met || f.n ? 1 : 0;
export const thirsty = (f, now) => !!f.bloomed && f.due <= now;
export const blooms = p => Object.values(p.facts).filter(f => f.bloomed).length;

export function meet(p, id) { p.facts[id] = { ...fact(p, id), met: true }; }

// Record a first try. chosen is the id the child picked. Returns what changed, for celebrating.
export function answer(p, id, chosen, photo, now) {
  const f = p.facts[id] = { ...fact(p, id) }, ok = chosen === id, before = stage(f), day = dayKey(now);
  f.photos = [...f.photos]; f.met = true; f.n++;
  const d = p.days[day] = { n: 0, c: 0, ...p.days[day] };
  d.n++;
  const out = { ok, bloomed: false, butterfly: false };
  if (ok) {
    f.c++; d.c++;
    if (photo && !f.photos.includes(photo)) f.photos.push(photo);
    // Remembering counts more once time has passed: past the bloom box, only a due review moves it on.
    if (f.bloomed ? f.due <= now : true) {
      if (f.bloomed && !f.kept && dayKey(f.bloomed) !== day) { f.kept = true; out.butterfly = true; }
      f.box = f.bloomed ? Math.min(Math.max(f.box, BLOOM_BOX) + 1, WAIT.length - 1) : Math.min(f.box + 1, BLOOM_BOX);
      if (!f.bloomed && f.box >= BLOOM_BOX && f.photos.length >= BLOOM_PHOTOS) { f.bloomed = now; out.bloomed = true; }
      f.due = now + WAIT[f.box] * DAY;
    }
    // Getting it right slowly clears old mix-ups.
    const m = p.mix[id]; if (m) for (const k in m) { m[k] = m[k] - .25; if (m[k] <= 0) delete m[k]; }
  } else {
    f.box = Math.max(f.bloomed ? 2 : 0, f.box - 1); f.due = now;
    if (chosen) (p.mix[id] = p.mix[id] || {})[chosen] = (p.mix[id][chosen] || 0) + 1;
  }
  f.last = now;
  out.grew = stage(f) > before;
  return out;
}

export const lookalikes = (pack, id) => pack.items.filter(x => x.id !== id && (x.twins[id] || pack.byId[id].twins[x.id])).map(x => x.id);

// What a pack says about a pair, either way round: photos that show the difference, a close-up, more help.
export const pairOf = (pack, a, b) => pack.pairs?.[a + '|' + b] || pack.pairs?.[b + '|' + a] || {};
// A picture can't settle these, so they are compared in the Field Guide and never asked about.
export const unfair = (pack, a, b) => !!pairOf(pack, a, b).guideOnly;

// Mix-ups in either direction, worst first: [{a, b, w}]
export function mixups(p) {
  const w = {};
  for (const a in p.mix) for (const b in p.mix[a]) { const k = [a, b].sort().join('|'); w[k] = (w[k] || 0) + p.mix[a][b]; }
  return Object.entries(w).map(([k, v]) => { const [a, b] = k.split('|'); return { a, b, w: v }; }).sort((x, y) => y.w - x.w);
}

// Which flowers to practice this round.
export function chooseRound(p, pack, now, size = 10, rnd = Math.random) {
  const ids = pack.items.map(x => x.id), F = id => fact(p, id);
  const due = shuffle(ids.filter(id => thirsty(F(id), now)), rnd).sort((a, b) => F(a).due - F(b).due);
  const mixed = mixups(p).slice(0, 2).flatMap(m => [m.a, m.b]).filter(id => pack.byId[id] && F(id).met);
  const growing = shuffle(ids.filter(id => F(id).met && !F(id).bloomed), rnd);
  const room = Math.max(0, MAX_GROWING - growing.length);
  const fresh = ids.filter(id => !F(id).met).slice(0, Math.min(3, room));
  const set = [...new Set([...mixed.slice(0, 4), ...due.slice(0, 3), ...fresh, ...growing])].slice(0, 7);
  if (set.length < 4) set.push(...shuffle(ids.filter(id => F(id).bloomed && !set.includes(id)), rnd).slice(0, 4 - set.length));
  // Flowers still growing are asked again before well-known ones; the same flower never comes twice in a row.
  const count = Object.fromEntries(set.map(id => [id, 0])), out = [];
  while (out.length < size) {
    const c = shuffle(set.filter(id => set.length === 1 || id !== out[out.length - 1]), rnd)
      .sort((a, b) => (count[a] + (F(a).bloomed ? .5 : 0)) - (count[b] + (F(b).bloomed ? .5 : 0)));
    out.push(c[0]); count[c[0]]++;
  }
  return { queue: out, fresh };
}

// How well x fits beside id: 1 the same kind (both frogs), .2 a kind people confuse with it, 0 neither.
// Names like "green tree frog" say the kind out loud, so other kinds would give the answer away.
const fits = (pack, id, x) => {
  const a = pack.byId[id].kind, b = pack.byId[x].kind; // flowers have no kinds: they all fit
  return a === b ? 1 : (pack.near?.[id] || pack.near?.[a] || []).includes(b) ? .2 : 0;
};

// Wrong choices: the same kind from the start, then lookalikes and this child's own mix-ups.
export function choices(p, pack, id, rnd = Math.random) {
  const box = fact(p, id).box, n = box === 0 ? 3 : 4, looks = lookalikes(pack, id).filter(x => !unfair(pack, id, x)), mix = p.mix[id] || {};
  const others = pack.items.map(x => x.id).filter(x => x !== id && !unfair(pack, id, x)), fit = x => mix[x] || looks.includes(x) ? 1 : fits(pack, id, x);
  const pool = others.filter(fit), rest = shuffle(others.filter(x => !fit(x)), rnd);
  const k = pool.length / 25; // keep lookalikes and mix-ups as likely in a big pool as in a small one
  const weight = x => fit(x) * ((looks.includes(x) ? k * [.05, 2, 5, 8][Math.min(box, 3)] : 1) + (box ? k * 12 * (mix[x] || 0) : 0) + (fact(p, x).met ? .8 : 0));
  const scored = pool.map(x => [Math.pow(rnd(), 1 / weight(x)), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const extra = scored.filter(x => fit(x) < 1).slice(1), first = scored.filter(x => !extra.includes(x)); // one of another kind at most, if there are enough
  const hard = first.filter(x => looks.includes(x) || mix[x]).slice(0, Math.min(box, 2)); // sure to be there: one after the first right answer, then two
  return shuffle([id, ...[...new Set([...hard, ...first, ...extra, ...rest])].slice(0, n - 1)], rnd);
}

// Match Up: things of one kind where there are enough, so the pairs take a closer look. Met ones first.
export function chooseMatch(p, pack, size, rnd = Math.random) {
  const ids = shuffle(pack.items.map(x => x.id), rnd), met = x => fact(p, x).met ? 1 : 0, seed = ids.find(met) || ids[0];
  return ids.sort((a, b) => (b === seed) - (a === seed) || fits(pack, seed, b) - fits(pack, seed, a) || met(b) - met(a)).slice(0, size);
}

// Prefer photos this child has not yet got right, so she learns the flower and not the picture.
export function choosePhoto(p, id, photos, avoid = [], rnd = Math.random) {
  const f = fact(p, id), free = photos.filter(x => !avoid.includes(x)), all = free.length ? free : photos;
  if (!f.box) return pick(all.slice(0, 4), rnd);
  const unseen = all.filter(x => !f.photos.includes(x));
  return pick(unseen.length && rnd() < .8 ? unseen : all, rnd);
}

// The pair to sort in Tricky Twins: this child's worst mix-up, or a lookalike pair she has met.
// seen: pairs to skip. When every pair has been seen, they all come round again, all but the last one.
export function choosePair(p, pack, rnd = Math.random, seen = []) {
  const same = ([a, b]) => ([c, d]) => (a === c && b === d) || (a === d && b === c);
  const every = pack.items.flatMap(x => Object.keys(x.twins).map(t => [x.id, t])).filter(([a, b]) => !unfair(pack, a, b));
  const left = every.filter(t => !seen.some(same(t))), tips = left.length ? left : every.filter(t => !seen.slice(-1).some(same(t)));
  const mine = mixups(p).filter(m => m.w >= 1 && pack.byId[m.a] && pack.byId[m.b] && !unfair(pack, m.a, m.b) && !seen.some(same([m.a, m.b])));
  if (mine.length && rnd() < .75) { const m = mine[Math.floor(rnd() * Math.min(3, mine.length))]; return [m.a, m.b]; }
  const met = tips.filter(([a, b]) => fact(p, a).met && fact(p, b).met);
  return pick(met.length ? met : tips.slice(0, 6), rnd);
}

export function pace(p, now) {
  const have = blooms(p), left = Math.max(0, p.goal.n - have), days = Math.ceil((new Date(p.goal.by + 'T23:59:59') - now) / DAY);
  return { have, left, days, perWeek: left && days > 0 ? Math.max(1, Math.ceil(left / Math.max(1, days / 7))) : left };
}

// ---- Who Lives Here?
// Kinds of places close enough that an animal from one may well turn up in the other: never used as a wrong answer.
const NEAR = { pond: ['swamp', 'river', 'stream'], swamp: ['pond', 'river', 'stream', 'rainforest'], river: ['pond', 'swamp', 'stream', 'coast'], stream: ['pond', 'river', 'swamp', 'woods'], woods: ['pines', 'yard', 'swamp', 'rainforest', 'stream'],
  pines: ['woods', 'field'], field: ['yard', 'pines', 'pond', 'desert', 'coast'], yard: ['woods', 'field', 'town'], town: ['yard'], coast: ['river', 'field', 'town'], desert: ['field'], rainforest: ['woods', 'swamp', 'yard'] };
export const SOUTHEAST = ['Georgia', 'Florida', 'Alabama', 'South Carolina', 'North Carolina', 'Tennessee', 'Mississippi', 'Louisiana', 'Virginia', 'Arkansas'];
// Brought to other countries by people, or at home in several: not a fair wrong answer outside the US.
const TRAVELS = ['bullfrog', 'slider', 'house-gecko', 'american-crocodile', 'box-turtle', 'green-anole', 'brown-anole', 'leopard-frog', 'snapping-turtle', 'indigo-snake', 'coachwhip', 'tiger-salamander'];
export const livesIn = (home, place) => home.most.includes(place) || home.some.includes(place) || !!home.far?.includes(place);
const suits = (home, kind) => home.in.some(k => k === kind || NEAR[kind].includes(k) || NEAR[k].includes(kind));
// Why x would be a wrong answer: 'place' (not seen there), 'kind' (seen there, but in other kinds of places), or null if it might be right.
export function wrongHome(homes, x, place, kind, us = true) {
  if (!livesIn(homes[x], place)) return us || !TRAVELS.includes(x) ? 'place' : null;
  return suits(homes[x], kind) ? null : 'kind';
}
export function chooseHome(homes, id, n, isUS, rnd = Math.random) {
  const home = homes[id], near = home.most.filter(s => SOUTHEAST.includes(s)), far = home.far || [];
  const place = far.length && (!home.most.length || rnd() < .75) ? pick(far.slice(0, 5), rnd) : pick(near.length && rnd() < .6 ? near : home.most, rnd);
  const kind = pick(home.in, rnd), night = home.time === 'night' || (home.time === 'both' && rnd() < .5);
  const why = x => wrongHome(homes, x, place, kind, isUS(place)), others = shuffle(Object.keys(homes).filter(x => x !== id && why(x)), rnd);
  const away = others.filter(x => why(x) === 'place').sort((a, b) => suits(homes[b], kind) - suits(homes[a], kind)), local = others.filter(x => why(x) === 'kind');
  const mixed = [away[0], local[0], away[1], local[1], ...away.slice(2), ...local.slice(2)].filter(Boolean); // some live elsewhere, some live there but not in a place like this
  return { id, place, kind, night, options: shuffle([id, ...mixed.slice(0, n - 1)], rnd) };
}
// Animals this child has met come first.
export const homeRound = (p, homes, n, rnd = Math.random) => shuffle(Object.keys(homes), rnd).sort((a, b) => (fact(p, b).met ? 1 : 0) - (fact(p, a).met ? 1 : 0)).slice(0, n);

// ---- What's Blooming?
// Spots close enough that a flower from one may well grow in the other.
const BESIDE = { pot: ['basket', 'bed', 'shade', 'indoors'], basket: ['pot'], bed: ['pot', 'meadow', 'shade', 'bush'], shade: ['bed', 'pot', 'bush'], meadow: ['bed'], bush: ['bed', 'shade', 'tree'], tree: ['bush', 'fence'], fence: ['tree'], indoors: ['pot'] };
const blooming = (b, month) => b.most.includes(month) || b.some.includes(month);
// Why x would be a wrong answer: 'month', 'spot', or null if it might be right.
export const wrongBloom = (blooms, x, month, spot) => !blooming(blooms[x], month) ? 'month' : blooms[x].in.some(k => k === spot || BESIDE[spot].includes(k)) ? null : 'spot';
export function chooseBloom(blooms, id, n, rnd = Math.random, now) {
  const b = blooms[id], month = b.most.includes(now) ? now : pick(b.most, rnd), spot = pick(b.in, rnd), why = x => wrongBloom(blooms, x, month, spot);
  const others = shuffle(Object.keys(blooms).filter(x => x !== id && why(x)), rnd), late = others.filter(x => why(x) === 'month'), away = others.filter(x => why(x) === 'spot');
  return { id, month, spot, options: shuffle([id, ...[late[0], away[0], ...late.slice(1), ...away.slice(1)].filter(Boolean).slice(0, n - 1)], rnd) };
}
// Flowers this child has met come first, but the round opens with one that is in bloom right now.
export function bloomRound(p, blooms, n, now, rnd = Math.random) {
  const order = homeRound(p, blooms, Infinity, rnd), first = order.find(x => blooms[x].most.includes(now));
  return (first ? [first, ...order.filter(x => x !== first)] : order).slice(0, n);
}
