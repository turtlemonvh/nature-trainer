import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/engine.js';
import { newProfile, readBackup, progress, peek, byPlayed } from '../js/store.js';
import { hasCartoon } from '../js/cartoon.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const open = id => { const p = read(`packs/${id}/pack.json`); p.byId = Object.fromEntries(p.items.map(x => [x.id, x])); return p; };
const PACKS = ['flowers', 'herps', 'birds'], pack = open('flowers');
const T0 = new Date(2027, 0, 5, 10).getTime();
const rng = (s = 1) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const learn = (p, id, t = T0) => { for (let i = 0; i < 4; i++) E.answer(p, id, id, 'photo' + i, t); };

test('a flower blooms after four right first tries on three different photos', () => {
  const p = newProfile('A', 'rose', true);
  for (let i = 0; i < 3; i++) assert.equal(E.answer(p, 'rose', 'rose', 'x' + i, T0).bloomed, false);
  assert.equal(E.answer(p, 'rose', 'rose', 'x0', T0).bloomed, true);
  assert.equal(E.stage(E.fact(p, 'rose')), 3);
});
test('the same photo over and over does not make a bloom', () => {
  const p = newProfile('A', 'rose', true);
  for (let i = 0; i < 9; i++) E.answer(p, 'rose', 'rose', 'same', T0);
  assert.equal(E.blooms(p), 0);
});
test('a miss never removes a bloom, but asks for review and records the mix-up', () => {
  const p = newProfile('A', 'rose', true); learn(p, 'rose');
  E.answer(p, 'rose', 'camellia', 'y', T0 + 1);
  assert.equal(E.blooms(p), 1); assert.ok(E.thirsty(E.fact(p, 'rose'), T0 + 1));
  assert.deepEqual(E.mixups(p)[0], { a: 'camellia', b: 'rose', w: 1 });
});
test('remembering on a later day earns one butterfly, and not on the same day', () => {
  const p = newProfile('A', 'rose', true); learn(p, 'rose');
  assert.equal(E.answer(p, 'rose', 'rose', 'z', T0 + 60e3).butterfly, false);
  assert.equal(E.answer(p, 'rose', 'rose', 'z', T0 + 2 * E.DAY).butterfly, true);
  assert.equal(E.answer(p, 'rose', 'rose', 'z', T0 + 9 * E.DAY).butterfly, false);
});
test('rounds: at most three new flowers, six growing, no repeats in a row', () => {
  for (let s = 1; s < 60; s++) {
    const p = newProfile('A', 'rose', true), r = rng(s);
    for (let k = 0; k < 6; k++) {
      const { queue, fresh } = E.chooseRound(p, pack, T0, 10, r);
      assert.equal(queue.length, 10); assert.ok(fresh.length <= 3);
      queue.forEach((id, i) => assert.ok(i === 0 || id !== queue[i - 1]));
      fresh.forEach(id => { assert.ok(queue.includes(id)); E.meet(p, id); });
      assert.ok(Object.values(p.facts).filter(f => f.met && !f.bloomed).length <= E.MAX_GROWING);
      queue.forEach((id, i) => E.answer(p, id, r() < .8 ? id : 'tulip', 'q' + k + i, T0));
    }
  }
});
test('a mixed-up pair comes back in the next round', () => {
  const p = newProfile('A', 'rose', true);
  for (const x of pack.items) learn(p, x.id);
  E.answer(p, 'vinca', 'impatiens', 'a', T0 + 1); E.answer(p, 'vinca', 'impatiens', 'b', T0 + 1);
  const { queue } = E.chooseRound(p, pack, T0 + 2, 10, rng());
  assert.ok(queue.includes('vinca') && queue.includes('impatiens'));
  let hits = 0; for (let s = 1; s <= 200; s++) hits += E.choices(p, pack, 'vinca', rng(s)).includes('impatiens');
  assert.ok(hits > 150, `mix-up offered ${hits}/200 times`);
});
test('choices hold the answer once, no duplicates, and start easy', () => {
  const p = newProfile('A', 'rose', true); let looks = 0;
  for (const x of pack.items) for (let s = 1; s < 20; s++) {
    const c = E.choices(p, pack, x.id, rng(s * 97));
    assert.equal(c.length, 3); assert.equal(new Set(c).size, 3); assert.ok(c.includes(x.id));
    looks += c.filter(y => E.lookalikes(pack, x.id).includes(y)).length;
  }
  assert.ok(looks < 40, `lookalikes too common for beginners: ${looks}`);
});
test('animals are asked for among their own kind, so the name never gives the answer away', () => {
  for (const place of ['birds', 'herps']) {
  const pack = open(place), kind = id => pack.byId[id].kind, size = k => pack.items.filter(x => x.kind === k).length;
  for (const x of pack.items) { assert.ok(x.kind, x.id); assert.ok(size(x.kind) >= 4, x.kind);
    for (const box of [0, 1, 2, 4]) for (let s = 1; s < 20; s++) {
      const p = newProfile('A', 'rose', true); p.facts[x.id] = { ...E.fact(p, x.id), met: true, box };
      const c = E.choices(p, pack, x.id, rng(s * 97)), same = c.filter(y => kind(y) === kind(x.id)).length;
      assert.equal(new Set(c).size, box ? 4 : 3); assert.ok(c.filter(y => kind(y) !== kind(x.id) && !x.twins[y] && !pack.byId[y].twins[x.id]).length <= 1, `${x.id}: ${c}`); assert.ok(same >= 2 || pack.near[x.id], `${x.id}: ${c}`); // the lizards with no legs belong among snakes
      for (const y of c) assert.ok(kind(y) === kind(x.id) || x.twins[y] || pack.byId[y].twins[x.id] || (pack.near[x.id] || pack.near[x.kind] || []).includes(kind(y)), `${x.id}: ${c}`);
    } }
  }
  const pack = open('herps'), kind = id => pack.byId[id].kind;
  const p = newProfile('A', 'rose', true); E.meet(p, 'bullfrog');
  for (let s = 1; s < 20; s++) assert.ok(E.chooseMatch(p, pack, 6, rng(s)).every(y => kind(y) === 'frog'));
  p.mix.bullfrog = { 'box-turtle': 2 }; p.facts.bullfrog.box = 2; let hits = 0; // a real mix-up still comes back, whatever its kind
  for (let s = 1; s <= 100; s++) hits += E.choices(p, pack, 'bullfrog', rng(s)).includes('box-turtle'); assert.ok(hits > 70, `${hits}`);
});
test('lookalikes are sure to come: one after the first right answer, then two', () => {
  for (const place of PACKS) { const pack = open(place);
    for (const x of pack.items) { const looks = pack.items.filter(y => (x.twins[y.id] || y.twins[x.id]) && !E.unfair(pack, x.id, y.id)).map(y => y.id);
      for (const box of [1, 2, 4]) for (let s = 1; s < 9; s++) {
        const p = newProfile('A', 'rose', true); p.facts[x.id] = { ...E.fact(p, x.id), met: true, box };
        const c = E.choices(p, pack, x.id, rng(s * 31)); assert.ok(c.filter(y => looks.includes(y)).length >= Math.min(box, 2, looks.length), `${x.id}: ${c}`);
      } } }
});
test('every animal has at least two lookalikes', () => {
  for (const place of ['herps', 'birds']) { const pack = open(place); for (const x of pack.items) assert.ok(pack.items.filter(y => x.twins[y.id] || y.twins[x.id]).length >= 2, x.id); }
});
test('Tricky Twins always has a pair to offer', () => {
  const p = newProfile('A', 'rose', true);
  for (let s = 1; s < 50; s++) { const [a, b] = E.choosePair(p, pack, rng(s)); assert.ok(pack.byId[a] && pack.byId[b] && a !== b); }
});
test('backups round-trip and junk is refused', () => {
  const p = newProfile('A', 'rose', false); learn(p, 'rose');
  assert.equal(E.blooms(readBackup(JSON.stringify({ app: 'nature-trainer', profile: p }))), 1);
  assert.throws(() => readBackup('{}'), /not a Nature Trainer/); assert.throws(() => readBackup('hello'), /not a Nature Trainer/);
});
test('each place keeps its own progress, and flower progress stays where it always was', () => {
  const p = newProfile('A', 'rose', true); learn(p, 'rose'); const h = progress(p, 'herps');
  learn(h, 'copperhead'); learn(h, 'box-turtle'); h.goal.n = 12;
  assert.equal(E.blooms(progress(p, 'flowers')), 1); assert.equal(E.blooms(progress(p, 'herps')), 2);
  assert.ok(p.facts.rose && !p.facts.copperhead); assert.equal(p.goal.n, 50); assert.equal(progress(p, 'herps'), h);
  const q = readBackup(JSON.stringify({ app: 'nature-trainer', profile: p }));
  assert.equal(E.blooms(peek(q, 'herps')), 2); assert.equal(peek(q, 'herps').goal.n, 12);
});
test('a profile or backup from before there were places still works', () => {
  const old = newProfile('A', 'rose', true); learn(old, 'rose'); delete old.places; delete old.played;
  const p = readBackup(JSON.stringify({ app: 'nature-trainer', version: '0.3.0', profile: old }));
  assert.equal(E.blooms(progress(p, 'flowers')), 1); assert.equal(E.blooms(peek(p, 'herps')), 0);
  assert.deepEqual(p.places, {}, 'looking at a place must not open it'); assert.deepEqual(byPlayed(p, PACKS), ['flowers', 'herps', 'birds']);
});
test('the place played last comes first on the map', () => {
  const p = newProfile('A', 'rose', true); p.played.herps = 5; assert.deepEqual(byPlayed(p, PACKS), ['herps', 'flowers', 'birds']);
  p.played.flowers = 9; assert.deepEqual(byPlayed(p, PACKS), ['flowers', 'herps', 'birds']);
});
test('ids are never shared between places', () => {
  const ids = PACKS.flatMap(k => open(k).items.map(x => x.id)); assert.equal(new Set(ids).size, ids.length);
});
test('venomous animals are marked, and no words call an animal safe to touch', () => {
  const p = open('herps'), marked = p.items.filter(x => x.venom).map(x => x.id).sort();
  assert.deepEqual(marked, ['copperhead', 'coral-snake', 'cottonmouth', 'diamondback-rattlesnake', 'green-vine-snake', 'pygmy-rattlesnake', 'timber-rattlesnake']);
  for (const x of p.items) assert.doesNotMatch([x.spot, x.fact, ...Object.values(x.twins)].join(' '), /harmless|safe to|friendly|pick (it|one) up|not venomous/i, x.id);
});
for (const place of PACKS) test(`${place}: every entry has text, a cartoon, enough credited photos and every spoken line`, () => {
  const pack = open(place), dir = `packs/${place}/`, photos = read(dir + 'photos.json'), audio = read(dir + 'audio/index.json'), phrases = read('audio/phrases.json'), pi = read('audio/index.json');
  const exists = f => fs.existsSync(new URL('../' + f, import.meta.url));
  assert.deepEqual(Object.keys(pack.words).filter(k => k !== 'venom').sort(), Object.keys(open('flowers').words).sort(), 'every place needs the same words');
  for (const k in phrases) assert.ok(exists('audio/' + pi[k]?.[0]) && pi[k][1], k);
  for (const k in pack.say) assert.ok(exists(dir + 'audio/' + audio[`${place}.${k}`]?.[0]), k);
  for (const x of pack.items) {
    for (const k of ['name', 'sci', 'when', 'where', 'spot', 'fact']) assert.ok(x[k], x.id + ' ' + k);
    assert.ok(hasCartoon(x.id), x.id); assert.ok(photos[x.id]?.length >= 6, x.id + ' photos');
    for (const ph of photos[x.id]) assert.ok(ph.by && ph.license && ph.source && exists(dir + ph.file), ph.file);
    const keys = ['is', 'meet', 'spot', 'intro', 'fact', ...[x.name, ...x.aka].flatMap((_, i) => ['find' + i, 'name' + i]), ...Object.keys(x.twins).map(t => 'vs.' + t)];
    for (const k of keys) assert.ok(exists(dir + 'audio/' + audio[x.id + '.' + k]?.[0]), x.id + '.' + k);
    for (const t in x.twins) assert.ok(pack.byId[t], t);
  }
});
for (const place of PACKS) test(`${place}: pairs point at real lookalikes, photos and spoken lines`, () => {
  const pack = open(place), photos = read(`packs/${place}/photos.json`), audio = read(`packs/${place}/audio/index.json`);
  for (const [key, p] of Object.entries(pack.pairs || {})) {
    const [a, b] = key.split('|'); assert.ok(pack.byId[a].twins[b], key);
    for (const [id, list] of Object.entries(p.show || {})) { assert.ok(list.length >= 3 && [a, b].includes(id), key); for (const n of list) assert.ok(photos[id].some(f => f.file.endsWith(`/${n}.webp`)), `${id} ${n}`); }
    if (p.close) assert.deepEqual(Object.keys(p.close), [a, b], key);
    if (p.more) assert.equal(audio[`${a}.more.${b}`]?.[1], p.more, key);
  }
});
test('pairs a picture cannot settle are never asked about', () => {
  const pack = open('herps'), p = newProfile('A', 'rose', true), pairs = Object.keys(pack.pairs).filter(k => pack.pairs[k].guideOnly).map(k => k.split('|'));
  assert.ok(pairs.length);
  for (const [a, b] of pairs) { p.mix[a] = { [b]: 9 }; p.facts[a] = { ...E.fact(p, a), met: true, box: 3 }; p.facts[b] = { ...E.fact(p, b), met: true, box: 3 }; }
  for (let s = 1; s < 80; s++) for (const [a, b] of pairs) {
    assert.ok(!E.choices(p, pack, a, rng(s)).includes(b)); assert.ok(!E.choices(p, pack, b, rng(s)).includes(a));
    assert.ok(!E.unfair(pack, ...E.choosePair(p, pack, rng(s))));
  }
});
test('rolling the dice shows every pair once before any comes back', () => {
  for (const place of PACKS) { const pack = open(place), p = newProfile('A', 'rose', true), seen = [], keys = new Set(), r = rng(7), id = ([a, b]) => [a, b].sort().join('|');
    const total = new Set(pack.items.flatMap(x => Object.keys(x.twins).filter(t => !E.unfair(pack, x.id, t)).map(t => id([x.id, t])))).size;
    for (let i = 0; i < total; i++) { const c = E.choosePair(p, pack, r, seen); seen.push(c); keys.add(id(c)); }
    assert.equal(keys.size, total, place); assert.notEqual(id(E.choosePair(p, pack, r, seen)), id(seen.at(-1)));
  }
});
// ---- where animals live
import { US, WORLD } from '../js/maps.js';
import { HABITAT, TIME, scene, map as drawMap } from '../js/places.js';
for (const place of ['herps', 'birds']) test(`${place}: every animal has a home on the map, a kind of place and a time of day`, () => {
  const pack = open(place), homes = read(`packs/${place}/homes.json`), said = read('audio/index.json'), audio = read(`packs/${place}/audio/index.json`);
  assert.deepEqual(Object.keys(homes).sort(), pack.items.map(x => x.id).sort());
  for (const [id, h] of Object.entries(homes)) {
    assert.ok(h.most.length || h.far?.length, id + ' lives nowhere'); assert.ok(h.in.length && h.in.every(k => HABITAT[k]) && TIME[h.time], id); assert.ok(audio[id + '.where'], id);
    for (const s of [...h.most, ...h.some]) assert.ok(US[s], `${id}: ${s}`); for (const c of h.far || []) assert.ok(WORLD[c], `${id}: ${c}`);
    for (const s of [...h.most, ...(h.far || []).slice(0, 5)]) assert.ok(said['at.' + s], `${s} has no spoken line`);
    assert.doesNotMatch(drawMap({ home: h, label: id }), /undefined|NaN/);
  }
  for (const k in HABITAT) for (const t of ['day', 'night']) { assert.ok(said[`scene.${k}.${t}`]); assert.doesNotMatch(scene(k, t === 'night'), /undefined|NaN/); }
});
test('Who Lives Here? has one right answer, and every other choice is clearly wrong', () => {
  for (const place of ['herps', 'birds']) { const homes = read(`packs/${place}/homes.json`);
    for (const id in homes) for (let s = 1; s < 25; s++) {
      const q = E.chooseHome(homes, id, 4, p => p in US, rng(s * 7)), h = homes[id]; assert.equal(new Set(q.options).size, 4, `${id}: ${q.options}`); assert.ok(q.options.includes(id));
      assert.ok(h.most.includes(q.place) || h.far?.includes(q.place), id); assert.ok(h.in.includes(q.kind)); if (h.time !== 'both') assert.equal(q.night, h.time === 'night');
      for (const o of q.options) if (o !== id) assert.ok(!E.livesIn(homes[o], q.place) || !homes[o].in.includes(q.kind), `${o} could be right for ${id} in ${q.place}, ${q.kind}`);
    } }
});

// ---- when flowers bloom
import { MONTH, SPOT, spotScene, calendar } from '../js/blooms.js';
test("What's Blooming? has one right answer, and opens with something in bloom now", () => {
  const pack = open('flowers'), blooms = read('packs/flowers/blooms.json'), said = read('audio/index.json'), p = newProfile('A', 'rose', true);
  assert.deepEqual(Object.keys(blooms).sort(), pack.items.map(x => x.id).sort());
  for (const [id, b] of Object.entries(blooms)) {
    assert.ok(b.most.length && [...b.most, ...b.some].every(m => MONTH[m - 1]) && !b.most.some(m => b.some.includes(m)), id); assert.ok(b.in.length && b.in.every(k => SPOT[k]), id);
    for (let s = 1; s < 40; s++) { const q = E.chooseBloom(blooms, id, 4, rng(s * 7));
      assert.equal(new Set(q.options).size, 4, `${id} in ${q.month}: ${q.options}`); assert.ok(q.options.includes(id) && b.most.includes(q.month) && b.in.includes(q.spot));
      for (const o of q.options) if (o !== id) assert.ok(![...blooms[o].most, ...blooms[o].some].includes(q.month) || !blooms[o].in.includes(q.spot), `${o} could be right for ${id}`); }
  }
  for (let m = 1; m <= 12; m++) { assert.ok(said['month.' + m]); const r = E.bloomRound(p, blooms, 8, m, rng(m)); assert.equal(new Set(r).size, 8); assert.ok(blooms[r[0]].most.includes(m), MONTH[m - 1]); assert.equal(E.chooseBloom(blooms, r[0], 4, rng(m), m).month, m); }
  for (const k in SPOT) { assert.ok(said['spot.' + k]); for (const m of [1, 4, 7, 10]) assert.doesNotMatch(spotScene(k, m) + calendar({ at: m, label: '' }), /undefined|NaN|null/); }
});
