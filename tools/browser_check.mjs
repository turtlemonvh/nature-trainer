// Plays the game in a real browser, on a local or live copy.
//
//   PLAYWRIGHT=/path/to/a/project/with/playwright node tools/browser_check.mjs [URL] [check ...] [--shots DIR]
//
// URL defaults to http://localhost:8080/ (npm start). With no names, every check runs.
// This is a separate step from `npm test`, so the game itself needs no packages.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), at = args.indexOf('--shots'), shots = at >= 0 ? args.splice(at, 2)[1] : null;
const url = /^https?:/.test(args[0] || '') ? args.shift().replace(/\/?$/, '/') : 'http://localhost:8080/';
if (shots) fs.mkdirSync(shots, { recursive: true });
let chromium;
try { ({ chromium } = createRequire(path.resolve(process.env.PLAYWRIGHT || '.', 'package.json'))('@playwright/test')); }
catch { console.error('Playwright not found. Set PLAYWRIGHT to a folder whose node_modules has @playwright/test.'); process.exit(2); }

const PHONE = { width: 390, height: 844 }, TABLET = { width: 1024, height: 768 }, SMALL = { width: 320, height: 568 };
const ok = (v, what) => { if (!v) throw new Error(what); };
const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('naturetrainer.v1')).profiles[0]);
const prog = async (p, place = 'flowers') => { const s = await saved(p); return place === 'flowers' ? s : s.places[place]; };
const answers = async (p, place) => Object.values((await prog(p, place)).facts).reduce((s, f) => s + (f.n || 0), 0);
async function fits(p, name) { // no sideways scrolling, plus a screenshot if asked for
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (shots) await p.screenshot({ path: path.join(shots, name + '.png') });
  ok(over <= 0, `${name} is ${over}px too wide`);
}
// Something the player needs next must be on the screen without them scrolling (the game may scroll to it).
const inView = (p, sel, what) => p.waitForFunction(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, sel, { timeout: 1200 }).catch(() => { throw new Error(what + ' is off the screen'); });
const PACKS = ['flowers', 'herps', 'birds'];
async function join(p, reads = true, place = 'flowers') {
  await p.click('.gardener.add'); await p.fill('#nm', 'Test'); if (!reads) await p.click('.seg button:last-child');
  await p.click('button[type=submit]'); await go(p, place);
}

const go = async (p, place) => { await p.click(`.place[data-place=${place}]`); await p.waitForSelector('.bed'); };

// A whole round of Find It or Name It, missing the first question on purpose.
async function round(p, kind, pack) {
  const pre = pack.id === 'flowers' ? '' : pack.id + '-';
  const idOf = Object.fromEntries(pack.items.flatMap(x => [x.name, ...x.aka].map(n => [n, x.id])));
  await p.click(kind === 'find' ? '.btn.huge' : '.m-name');
  let asked = 0, met = 0;
  for (;;) {
    await p.waitForSelector('.meet .btn.big, .results, .quiz .pics:not(.over), .quiz .words:not(.over)');
    if (await p.$('.results')) break;
    if (await p.$('.meet')) { if (!met++) await fits(p, pre + kind + '-meet'); await p.click('.meet .btn.big'); continue; }
    const id = kind === 'find' ? idOf[await p.textContent('.prompt em')] : (await p.getAttribute('.mystery', 'src')).match(/photos\/([^/]+)\//)[1];
    ok(id, 'could not tell what was asked for');
    if (!asked++) {
      await fits(p, pre + kind + '-question');
      const wrong = await p.$$eval('.quiz [data-id]', (e, id) => e.map(x => x.dataset.id).find(x => x !== id), id);
      await p.click(`.quiz [data-id="${wrong}"]`); await p.waitForSelector('.after .hint'); await inView(p, '.after .hint', 'the hint'); await fits(p, pre + kind + '-miss');
      ok((await prog(p, pack.id)).mix[id]?.[wrong] === 1, 'the mix-up was not saved');
    }
    await p.click(`.quiz [data-id="${id}"]`); await p.waitForSelector('.after .grow'); if (asked === 1) { await inView(p, '.after .btn', 'the Next button'); await fits(p, pre + kind + '-right'); }
    await p.click('.after .btn', { timeout: 3000 }).catch(() => {}); // it also moves on by itself
  }
  await fits(p, pre + kind + '-results');
  ok(asked > (await answers(p, pack.id)), 'the missed one did not come back in the same round');
  return `${asked} questions, ${met} new`;
}

const checks = {
  find: { view: PHONE, run: async (p, pack) => { await join(p); await fits(p, 'garden'); return round(p, 'find', pack); } },
  name: { view: TABLET, run: async (p, pack) => { await join(p, false); await fits(p, 'garden-tablet'); return round(p, 'name', pack); } },
  ...Object.fromEntries([['tall', { width: 412, height: 843 }], ['phone', { width: 390, height: 700 }], ['small', SMALL]].map(([n, view]) => ['herps-name-' + n, { view, run: async (p, _, packs) => { await join(p, true, 'herps'); return round(p, 'name', packs.herps); } }])),
  'find-small': { view: SMALL, run: async (p, pack) => { await join(p); return round(p, 'find', pack); } },
  match: { view: PHONE, run: async p => {
    await join(p, false); await p.click('.m-match'); await p.waitForSelector('.flip');
    const spots = {}; (await p.$$eval('.flip .up small', e => e.map(x => x.textContent))).forEach((n, i) => (spots[n] ||= []).push(i));
    const cards = await p.$$('.flip'), pairs = Object.values(spots);
    await cards[pairs[0][0]].click(); await cards[pairs[1][0]].click(); await fits(p, 'match');
    await p.waitForFunction(() => !document.querySelector('.flip.open'));
    for (const [a, b] of pairs) { await cards[a].click(); await cards[b].click(); }
    await p.waitForSelector('.results'); await fits(p, 'match-results'); return `${pairs.length} pairs`;
  } },
  twins: { view: PHONE, run: async p => {
    await join(p); await p.click('.m-twins'); await p.click('.twins .btn.big'); await p.waitForSelector('.sort');
    const shown = () => p.$$eval('.bin .toon', e => e.filter(x => !x.hidden).length);
    const answer = async () => (await p.getAttribute('.mystery', 'src')).match(/photos\/([^/]+)\//)[1];
    const next = src => p.waitForFunction(s => document.querySelector('.mystery')?.getAttribute('src') !== s, src);
    let src = await p.getAttribute('.mystery', 'src');
    ok(await shown() === 0, 'the pictures should start hidden'); await fits(p, 'twins');
    await p.click('text=Hint'); ok(await shown() === 2, 'Hint should show both pictures'); await fits(p, 'twins-hint');
    await p.click(`.bin[data-id="${await answer()}"]`); await next(src); ok(await answers(p) === 0, 'an answer after a hint should not count');
    ok(await shown() === 0, 'the pictures should hide again'); src = await p.getAttribute('.mystery', 'src');
    await p.click(`.bin[data-id="${await answer()}"]`); await next(src); ok(await answers(p) === 1, 'a plain answer should count');
    await p.click(`.bin:not([data-id="${await answer()}"])`); ok(await shown() === 2, 'a miss should show both pictures'); await fits(p, 'twins-miss');
  } },
  guide: { view: PHONE, run: async (p, pack) => {
    await join(p); await p.click('.m-book'); await p.waitForSelector('.entry'); await fits(p, 'guide');
    ok(await p.locator('.entry').count() === pack.items.length, 'some entries are missing from the guide');
    await p.fill('input[type=search]', 'mum'); ok(await p.locator('.entry:visible').count() >= 1, 'search by a second name found nothing'); await p.fill('input[type=search]', '');
    await p.locator('.entry').first().click();
    for (let i = 0; i < pack.items.length; i++) { // "Next" walks through them all
      await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0); const title = await p.textContent('h1'); await fits(p, i ? 'guide-page-last' : 'guide-page');
      await p.click('.pager .btn:last-child'); await p.waitForFunction(t => document.querySelector('h1').textContent !== t, title);
    }
    return `${pack.items.length} pages`;
  } },
  herps: { view: PHONE, run: async (p, _, packs) => { await join(p, true, 'herps'); await fits(p, 'herps'); return round(p, 'find', packs.herps); } },
  'herps-name': { view: TABLET, run: async (p, _, packs) => { await join(p, false, 'herps'); await fits(p, 'herps-tablet'); return round(p, 'name', packs.herps); } },
  birds: { view: PHONE, run: async (p, _, packs) => { await join(p, true, 'birds'); await fits(p, 'birds'); return round(p, 'find', packs.birds); } },
  'birds-name': { view: TABLET, run: async (p, _, packs) => { await join(p, false, 'birds'); await fits(p, 'birds-tablet'); return round(p, 'name', packs.birds); } },
  'birds-guide': { view: PHONE, run: async (p, _, packs) => {
    await join(p, true, 'birds'); await p.click('.m-book'); await p.waitForSelector('.entry'); await fits(p, 'birds-guide'); await p.locator('.entry').first().click();
    for (let i = 0; i < packs.birds.items.length; i++) {
      await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0); const title = await p.textContent('h1'); await fits(p, 'birds-page');
      await p.click('.pager .btn:last-child'); await p.waitForFunction(t => document.querySelector('h1').textContent !== t, title);
    }
    return `${packs.birds.items.length} pages`;
  } },
  'herps-guide': { view: PHONE, run: async (p, _, packs) => { // the warning shows on venomous animals only
    await join(p, true, 'herps'); await p.click('.m-book'); await p.waitForSelector('.entry'); await fits(p, 'herps-guide');
    const n = packs.herps.items.length, venom = new Set(packs.herps.items.filter(x => x.venom).map(x => x.name.toLowerCase())); ok(await p.locator('.entry').count() === n, 'some animals are missing'); ok(await p.locator('.entry .mark').count() === venom.size, 'wrong number of venom marks');
    await p.locator('.entry').first().click();
    for (let i = 0; i < n; i++) {
      await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0); const title = await p.textContent('h1'), warned = await p.locator('.venom').count() > 0;
      ok(warned === venom.has(title.toLowerCase()), `${title}: warning ${warned ? 'should not' : 'should'} show`); await fits(p, warned ? 'herps-page-venom' : 'herps-page');
      await p.click('.pager .btn:last-child'); await p.waitForFunction(t => document.querySelector('h1').textContent !== t, title);
    }
    return `${n} pages`;
  } },
  map: { view: PHONE, run: async p => { // progress from before the map survives; the last place played comes first
    await p.evaluate(() => { const now = Date.now(), f = { box: 4, n: 4, c: 4, met: true, bloomed: now, kept: false, due: now + 864e5, last: now, photos: [] };
      localStorage.setItem('naturetrainer.v1', JSON.stringify({ v: 1, profiles: [{ id: 'old', name: 'Old', badge: 'rose', reads: true, voice: true, sounds: true, device: false, voiceName: '', facts: { rose: f, tulip: f }, mix: { rose: { tulip: 1 } }, days: { '2027-01-01': { n: 8, c: 8 } }, goal: { n: 40, by: '2027-02-01' } }] })); });
    const before = await saved(p), order = () => p.$$eval('.place', e => e.map(x => x.dataset.place).join());
    await p.reload(); await p.click('.gardener:not(.add)'); await p.waitForSelector('.place'); await fits(p, 'map');
    ok(await order() === 'flowers,herps,birds', 'a new map should start with the garden'); ok(/2 in bloom/.test(await p.textContent('.place[data-place=flowers]')), 'the old blooms are gone');
    await go(p, 'herps'); await p.click('[aria-label="Back to the map"]'); ok(await order() === 'flowers,herps,birds', 'only looking should not reorder the map');
    await go(p, 'herps'); await p.click('.m-match'); await p.waitForSelector('.flip'); await p.click('[aria-label=Back]'); await p.waitForSelector('.bed'); await p.goBack(); await p.waitForSelector('.place');
    ok(await order() === 'herps,flowers,birds', 'the place just played should come first'); await go(p, 'flowers'); ok(/2 of 40 in bloom/.test(await p.textContent('.meter')), 'the old goal is gone');
    const after = await saved(p); for (const k of ['facts', 'mix', 'days', 'goal']) ok(JSON.stringify(after[k]) === JSON.stringify(before[k]), `flower ${k} changed`);
    await p.click('[aria-label^="Grown-ups"]'); const [down] = await Promise.all([p.waitForEvent('download'), p.click('button:text-is("Save a backup")')]); await p.click('.seg button:text-is("Herp house")'); await fits(p, 'herps-grown-ups');
    await p.setInputFiles('input[type=file]', await down.path()); await p.waitForSelector('text=Added Old'); await p.setInputFiles('input[type=file]', { name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'nature-trainer', version: '0.3.0', profile: before })) });
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('naturetrainer.v1')).profiles.length === 3); await p.reload(); await p.waitForSelector('.gardener'); await fits(p, 'people-three');
    await p.locator('.gardener:not(.add)').last().click(); await p.setViewportSize(TABLET); await fits(p, 'map-tablet'); await p.setViewportSize(SMALL); await fits(p, 'map-small'); ok(/2 in bloom/.test(await p.textContent('.place[data-place=flowers]')), 'the old backup lost its blooms');
  } },
  'herps-twins': { view: PHONE, run: async p => {
    await join(p, true, 'herps'); await p.click('.m-twins'); await p.waitForSelector('.versus'); await fits(p, 'herps-twins');
    const pair = () => p.$$eval('.versus figcaption', e => e.map(x => x.firstChild.textContent).sort().join(' + ')), seen = [await pair()];
    for (let i = 0; i < 12; i++) { await p.click('.roll'); seen.push(await pair()); } ok(new Set(seen).size === seen.length, 'the dice brought a pair back: ' + seen.join(', '));
    const src = () => p.getAttribute('.flick img', 'src'), first = await src(); await p.click('.flick'); ok(await src() !== first, 'tapping a picture should show another');
    await p.click('[aria-label=Back]'); await p.click('.m-book'); await p.fill('input[type=search]', 'american toad'); await p.locator('.entry:visible').first().click(); await p.locator('.like', { hasText: "Fowler's toad" }).locator('.btn').click(); await p.waitForSelector('.near'); await p.waitForFunction(() => [...document.querySelectorAll('.versus img')].every(i => i.naturalWidth)); await fits(p, 'herps-twins-toads');
    await p.click('.twins .btn.big'); await p.waitForSelector('.sort'); await fits(p, 'herps-twins-sort');
    const clue = () => p.textContent('.after .hint'), pic = () => p.getAttribute('.mystery', 'src'), was = await pic(); await p.click('text=Hint'); const one = await clue(); await p.click('text=Another clue'); ok(await clue() !== one, 'another clue should say something else'); await fits(p, 'herps-twins-clue');
    await p.click('.after [aria-label^="Field guide"]'); await p.waitForSelector('.stagepic'); await p.click('[aria-label=Back]'); await p.waitForSelector('.sort'); ok(await pic() === was, 'the guide should lead back to the same picture');
    ok(await p.locator('.after .hint').count() === 1, 'the clue should still be there'); await p.click('[aria-label=Back]'); await p.waitForSelector('.bed');
  } },
  ...Object.fromEntries([['herps', PHONE, true], ['birds', TABLET, false]].map(([place, view, reads]) => [place + '-lives', { view, run: async p => { // a whole round of Who Lives Here?, getting the first one wrong
    await join(p, reads, place); const before = JSON.stringify((await prog(p, place)).facts || {}), homes = await p.evaluate(async k => (await fetch(`packs/${k}/homes.json`)).json(), place); await fits(p, place + '-menu'); await p.click('.m-home'); let n = 0;
    for (;;) {
      await p.waitForSelector('.results, .lives .pics:not(.over)'); if (await p.$('.results')) break;
      const at = (await p.textContent('.spot p b')).trim(), ids = await p.$$eval('.lives [data-id]', e => e.map(x => x.dataset.id)); ok(await p.locator('.map .pin').count() === 1, 'no pin on the map');
      await p.waitForFunction(() => [...document.querySelectorAll('.lives .pic img')].every(i => i.naturalWidth)); if (!n) await fits(p, place + '-lives');
      const right = ids.filter(i => [...homes[i].most, ...(homes[i].far || [])].includes(at)); ok(right.length, `nobody lives in ${at}`);
      for (const i of [...(n ? [] : ids.filter(i => !right.includes(i))), ...right]) { await p.click(`.lives [data-id="${i}"]`); await p.waitForSelector('.after .hint'); if (!n && !(await p.$('.pics.over'))) await fits(p, place + '-lives-miss'); if (await p.$('.pics.over')) break; }
      if (!(await p.$('.pics.over'))) for (const i of ids) { if (await p.$('.pics.over')) break; await p.click(`.lives [data-id="${i}"]`); }
      if (!n++) await fits(p, place + '-lives-right'); await inView(p, '.after .btn', 'the Next button'); await p.click('.after .btn');
    }
    await fits(p, place + '-lives-results'); ok(JSON.stringify((await prog(p, place)).facts || {}) === before, 'this game should not change what an animal has learned'); return `${n} questions`;
  } }])),
  ...Object.fromEntries([['blooming', PHONE, true], ['blooming-tablet', TABLET, false]].map(([name, view, reads]) => [name, { view, run: async p => { // a whole round of What's Blooming?, getting the first one wrong
    await join(p, reads); const facts = async () => JSON.stringify((await saved(p)).facts), before = await facts(), blooms = await p.evaluate(async () => (await fetch('packs/flowers/blooms.json')).json()); await fits(p, name + '-menu'); await p.click('.m-bloom'); let n = 0;
    for (;;) {
      await p.waitForSelector('.results, .lives .pics:not(.over)'); if (await p.$('.results')) break;
      const month = await p.$$eval('.year span', e => e.findIndex(x => x.classList.contains('at')) + 1), ids = await p.$$eval('.lives [data-id]', e => e.map(x => x.dataset.id)); if (!n) { ok(month === new Date().getMonth() + 1, 'the first question should be about this month'); ok(/right now/.test(await p.textContent('.spot p')), 'it should say so'); }
      await p.waitForFunction(() => [...document.querySelectorAll('.lives .pic img')].every(i => i.naturalWidth)); await fits(p, name + (n ? '-' + n : ''));
      const wrong = ids.filter(i => !blooms[i].most.includes(month)); if (!n) { await p.click(`.lives [data-id="${wrong[0]}"]`); await p.waitForSelector('.after .hint'); ok(await p.locator('.year .most').count() === blooms[wrong[0]].most.length, 'the calendar should show when the wrong one blooms'); await fits(p, name + '-miss'); }
      for (const i of [...ids.filter(i => !wrong.includes(i)), ...wrong]) { if (await p.$('.pics.over')) break; await p.click(`.lives [data-id="${i}"]`); }
      if (!n++) await fits(p, name + '-right'); await inView(p, '.after .btn', 'the Next button'); await p.click('.after .btn');
    }
    await fits(p, name + '-results'); ok(await facts() === before, 'this game should not change what a flower has learned'); return `${n} questions`;
  } }])),
  badge: { view: SMALL, run: async p => {
    await join(p); await fits(p, 'garden-small'); const before = (await saved(p)).badge;
    await p.click('[aria-label^="Grown-ups"]'); await fits(p, 'grown-ups'); await p.click('.badges [aria-label=Iris]');
    await p.reload(); await p.waitForSelector('.gardener'); const after = (await saved(p)).badge; ok(before !== 'iris' && after === 'iris', `badge went from ${before} to ${after}`);
  } },
  about: { view: SMALL, run: async p => { // both links open it, and Back returns to the link
    const there = async (name, home) => {
      await p.click('.textlink'); await p.waitForSelector('.about'); await fits(p, name);
      ok(await p.getAttribute('.about a.btn', 'href') === 'https://github.com/turtlemonvh/nature-trainer', 'the project link is wrong');
      await p.click('[aria-label=Back]'); await p.waitForSelector(home);
      ok(await p.evaluate(() => { const l = document.querySelector('.textlink'), r = l.getBoundingClientRect(); return document.activeElement === l && r.top >= 0 && r.bottom <= innerHeight; }), `Back from ${name} lost its place`);
    };
    await fits(p, 'people'); await there('about', '.people'); await join(p); await p.click('[aria-label^="Grown-ups"]'); await there('about-grown-ups', '.grown');
    await p.click('.textlink'); await p.setViewportSize(TABLET); await fits(p, 'about-tablet'); await p.goBack(); await p.waitForSelector('.grown'); // the device's own back button
  } },
  voices: { view: PHONE, before: () => { // a stand-in for the device's own voices
    window.spoken = []; const list = [['Google US English', 'en-US'], ['Google UK English Female', 'en-GB']].map(([name, lang]) => ({ name, lang, voiceURI: name, localService: false }));
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => list, addEventListener() {}, cancel() {}, speak(u) { window.spoken.push([u.voice?.name, u.text]); setTimeout(() => u.onend?.(), 20); } } });
  }, run: async p => {
    await join(p); await p.click('[aria-label^="Grown-ups"]'); await p.selectOption('#vsel', 'Google UK English Female'); await p.reload();
    await p.click('.gardener:not(.add)'); await go(p, 'flowers'); await p.click('.btn.huge'); await p.waitForFunction(() => window.spoken.length);
    const [who, text] = (await p.evaluate(() => window.spoken))[0]; ok(who === 'Google UK English Female', 'spoke with ' + who); return `${who}: "${text}"`;
  } },
  'herps-offline': { view: PHONE, worker: true, run: async p => { // saved only once the place has been opened
    const photos = () => p.evaluate(async () => (await (await caches.open('nature-trainer-media-v1')).keys()).filter(r => /herps\/photos/.test(r.url)).length), total = await p.evaluate(async () => Object.values(await (await fetch('packs/herps/photos.json')).json()).flat().length);
    const ready = () => p.waitForFunction(() => /^(Ready|Some|Offline)/.test(document.getElementById('offline')?.textContent), null, { timeout: 100000 });
    await join(p); await p.click('[aria-label^="Grown-ups"]'); await ready(); ok(await photos() === 0, 'the herp house was saved before anybody opened it');
    await p.click('[aria-label=Back]'); await p.click('[aria-label="Back to the map"]'); await go(p, 'herps'); await p.click('[aria-label^="Grown-ups"]');
    await ready(); ok(await photos() === total, `only ${await photos()} of ${total} photos were saved`);
    await p.context().setOffline(true); await p.reload(); await p.click('.gardener:not(.add)'); await go(p, 'herps'); await p.click('.m-book'); await p.locator('.entry').nth(7).click(); await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0);
    return `${total} photos`;
  } },
  offline: { view: PHONE, worker: true, run: async (p, pack) => {
    await join(p); await p.click('[aria-label^="Grown-ups"]');
    await p.waitForFunction(() => /^(Ready|Some|Offline)/.test(document.getElementById('offline')?.textContent), null, { timeout: 100000 });
    const state = await p.textContent('#offline'); ok(state === 'Ready to play offline', state);
    await p.context().setOffline(true); await p.reload(); await p.click('.gardener:not(.add)'); await go(p, 'flowers'); await p.click('.m-book'); await p.locator('.entry').nth(7).click();
    await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0);
    const heard = await p.evaluate(async id => { const i = await (await fetch('packs/flowers/audio/index.json')).json(), a = new Audio('packs/flowers/audio/' + i[id + '.meet'][0]); return new Promise(r => { a.oncanplaythrough = () => r(true); a.onerror = () => r(false); a.load(); }); }, pack.items.at(-1).id);
    ok(heard, 'a voice clip would not load offline');
  } },
};

const names = args.length ? args : Object.keys(checks); for (const n of names) if (!checks[n]) { console.error(`No check called ${n}. Try: ${Object.keys(checks).join(', ')}`); process.exit(2); }
const res = await fetch(url + 'packs/flowers/pack.json').catch(e => ({ ok: false, status: e.message })); if (!res.ok) { console.error(`${url} is not answering (${res.status})`); process.exit(1); }
const packs = Object.fromEntries(await Promise.all(PACKS.map(async k => [k, await (await fetch(`${url}packs/${k}/pack.json`)).json()]))), pack = packs.flowers, browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let failed = 0; const todo = [...names];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let n; (n = todo.shift());) {
    const c = checks[n], t = Date.now(), errors = [], ctx = await browser.newContext({ viewport: c.view, hasTouch: true, serviceWorkers: c.worker ? 'allow' : 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
    // Offline saving retries brief server errors, and that check looks at the end result.
    p.on('pageerror', e => errors.push(e.message)); p.on('response', r => r.status() >= 400 && !(c.worker && r.status() >= 500) && errors.push(`${r.status()} ${r.url()}`));
    if (c.before) await p.addInitScript(c.before);
    let note = ''; try { await p.goto(url); note = await c.run(p, pack, packs) || ''; } catch (e) { errors.unshift(e.message); if (shots) await p.screenshot({ path: path.join(shots, n + '-FAILED.png') }).catch(() => {}); }
    if (errors.length) failed++; console.log(`${errors.length ? 'FAIL' : 'ok  '} ${n} (${((Date.now() - t) / 1000).toFixed(0)}s) ${note}${errors.slice(0, 5).map(e => '\n     ' + e).join('')}`); await ctx.close();
  }
}));
await browser.close(); console.log(`${names.length - failed} of ${names.length} passed on ${url}`); process.exit(failed ? 1 : 0);
