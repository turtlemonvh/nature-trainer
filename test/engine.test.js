import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/engine.js';
import { newProfile, readBackup } from '../js/store.js';
import { hasCartoon } from '../js/cartoon.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const pack = read('packs/flowers/pack.json'); pack.byId = Object.fromEntries(pack.items.map(x => [x.id, x]));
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
test('Tricky Twins always has a pair to offer', () => {
  const p = newProfile('A', 'rose', true);
  for (let s = 1; s < 50; s++) { const [a, b] = E.choosePair(p, pack, rng(s)); assert.ok(pack.byId[a] && pack.byId[b] && a !== b); }
});
test('backups round-trip and junk is refused', () => {
  const p = newProfile('A', 'rose', false); learn(p, 'rose');
  assert.equal(E.blooms(readBackup(JSON.stringify({ app: 'nature-trainer', profile: p }))), 1);
  assert.throws(() => readBackup('{}'), /not a Nature Trainer/); assert.throws(() => readBackup('hello'), /not a Nature Trainer/);
});
test('pack: every flower has text, a cartoon, enough credited photos and every spoken line', () => {
  const photos = read('packs/flowers/photos.json'), audio = read('packs/flowers/audio/index.json'), phrases = read('audio/phrases.json'), pi = read('audio/index.json');
  const exists = f => fs.existsSync(new URL('../' + f, import.meta.url));
  for (const k in phrases) assert.ok(exists('audio/' + pi[k]?.[0]) && pi[k][1], k);
  for (const x of pack.items) {
    for (const k of ['name', 'sci', 'when', 'where', 'spot', 'fact']) assert.ok(x[k], x.id + ' ' + k);
    assert.ok(hasCartoon(x.id), x.id); assert.ok(photos[x.id]?.length >= 6, x.id + ' photos');
    for (const ph of photos[x.id]) assert.ok(ph.by && ph.license && ph.source && exists('packs/flowers/' + ph.file), ph.file);
    const keys = ['is', 'meet', 'spot', 'intro', 'fact', ...[x.name, ...x.aka].flatMap((_, i) => ['find' + i, 'name' + i]), ...Object.keys(x.twins).map(t => 'vs.' + t)];
    for (const k of keys) assert.ok(exists('packs/flowers/audio/' + audio[x.id + '.' + k]?.[0]), x.id + '.' + k);
    for (const t in x.twins) assert.ok(pack.byId[t], t);
  }
});
