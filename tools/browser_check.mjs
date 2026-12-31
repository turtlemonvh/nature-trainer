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
const answers = async p => Object.values((await saved(p)).facts).reduce((s, f) => s + (f.n || 0), 0);
async function fits(p, name) { // no sideways scrolling, plus a screenshot if asked for
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (shots) await p.screenshot({ path: path.join(shots, name + '.png') });
  ok(over <= 0, `${name} is ${over}px too wide`);
}
async function join(p, reads = true) {
  await p.click('.gardener.add'); await p.fill('#nm', 'Test'); if (!reads) await p.click('.seg button:last-child');
  await p.click('button[type=submit]'); await p.waitForSelector('.bed');
}

// A whole round of Find It or Name It, missing the first question on purpose.
async function round(p, kind, pack) {
  const idOf = Object.fromEntries(pack.items.flatMap(x => [x.name, ...x.aka].map(n => [n, x.id])));
  await p.click(kind === 'find' ? '.btn.huge' : '.m-name');
  let asked = 0, met = 0;
  for (;;) {
    await p.waitForSelector('.meet .btn.big, .results, .quiz .pics:not(.over), .quiz .words:not(.over)');
    if (await p.$('.results')) break;
    if (await p.$('.meet')) { if (!met++) await fits(p, kind + '-meet'); await p.click('.meet .btn.big'); continue; }
    const id = kind === 'find' ? idOf[await p.textContent('.prompt em')] : (await p.getAttribute('.mystery', 'src')).match(/photos\/([^/]+)\//)[1];
    ok(id, 'could not tell which flower was asked for');
    if (!asked++) {
      await fits(p, kind + '-question');
      const wrong = await p.$$eval('.quiz [data-id]', (e, id) => e.map(x => x.dataset.id).find(x => x !== id), id);
      await p.click(`.quiz [data-id="${wrong}"]`); await p.waitForSelector('.after .hint'); await fits(p, kind + '-miss');
      ok((await saved(p)).mix[id]?.[wrong] === 1, 'the mix-up was not saved');
    }
    await p.click(`.quiz [data-id="${id}"]`); await p.waitForSelector('.after .grow'); if (asked === 1) await fits(p, kind + '-right');
    await p.click('.after .btn', { timeout: 3000 }).catch(() => {}); // it also moves on by itself
  }
  await fits(p, kind + '-results');
  ok(asked > (await answers(p)), 'the missed flower did not come back in the same round');
  return `${asked} questions, ${met} new flowers`;
}

const checks = {
  find: { view: PHONE, run: async (p, pack) => { await join(p); await fits(p, 'garden'); return round(p, 'find', pack); } },
  name: { view: TABLET, run: async (p, pack) => { await join(p, false); await fits(p, 'garden-tablet'); return round(p, 'name', pack); } },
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
    ok(await p.locator('.entry').count() === pack.items.length, 'some flowers are missing from the guide');
    await p.fill('input[type=search]', 'mum'); ok(await p.locator('.entry:visible').count() >= 1, 'search by a second name found nothing'); await p.fill('input[type=search]', '');
    await p.locator('.entry').first().click();
    for (let i = 0; i < pack.items.length; i++) { // "Next" walks through them all
      await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0); const title = await p.textContent('h1'); await fits(p, i ? 'guide-page-last' : 'guide-page');
      await p.click('.pager .btn:last-child'); await p.waitForFunction(t => document.querySelector('h1').textContent !== t, title);
    }
    return `${pack.items.length} pages`;
  } },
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
    await p.click('.gardener:not(.add)'); await p.click('.btn.huge'); await p.waitForFunction(() => window.spoken.length);
    const [who, text] = (await p.evaluate(() => window.spoken))[0]; ok(who === 'Google UK English Female', 'spoke with ' + who); return `${who}: "${text}"`;
  } },
  offline: { view: PHONE, worker: true, run: async (p, pack) => {
    await join(p); await p.click('[aria-label^="Grown-ups"]');
    await p.waitForFunction(() => /^(Ready|Some|Offline)/.test(document.getElementById('offline')?.textContent), null, { timeout: 100000 });
    const state = await p.textContent('#offline'); ok(state === 'Ready to play offline', state);
    await p.context().setOffline(true); await p.reload(); await p.click('.gardener:not(.add)'); await p.click('.m-book'); await p.locator('.entry').nth(7).click();
    await p.waitForFunction(() => document.querySelector('.stagepic img')?.naturalWidth > 0);
    const heard = await p.evaluate(async id => { const i = await (await fetch('packs/flowers/audio/index.json')).json(), a = new Audio('packs/flowers/audio/' + i[id + '.meet'][0]); return new Promise(r => { a.oncanplaythrough = () => r(true); a.onerror = () => r(false); a.load(); }); }, pack.items.at(-1).id);
    ok(heard, 'a voice clip would not load offline');
  } },
};

const names = args.length ? args : Object.keys(checks); for (const n of names) if (!checks[n]) { console.error(`No check called ${n}. Try: ${Object.keys(checks).join(', ')}`); process.exit(2); }
const res = await fetch(url + 'packs/flowers/pack.json').catch(e => ({ ok: false, status: e.message })); if (!res.ok) { console.error(`${url} is not answering (${res.status})`); process.exit(1); }
const pack = await res.json(), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let failed = 0; const todo = [...names];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let n; (n = todo.shift());) {
    const c = checks[n], t = Date.now(), errors = [], ctx = await browser.newContext({ viewport: c.view, hasTouch: true, serviceWorkers: c.worker ? 'allow' : 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
    // Offline saving retries brief server errors, and that check looks at the end result.
    p.on('pageerror', e => errors.push(e.message)); p.on('response', r => r.status() >= 400 && !(c.worker && r.status() >= 500) && errors.push(`${r.status()} ${r.url()}`));
    if (c.before) await p.addInitScript(c.before);
    let note = ''; try { await p.goto(url); note = await c.run(p, pack) || ''; } catch (e) { errors.unshift(e.message); if (shots) await p.screenshot({ path: path.join(shots, n + '-FAILED.png') }).catch(() => {}); }
    if (errors.length) failed++; console.log(`${errors.length ? 'FAIL' : 'ok  '} ${n} (${((Date.now() - t) / 1000).toFixed(0)}s) ${note}${errors.slice(0, 5).map(e => '\n     ' + e).join('')}`); await ctx.close();
  }
}));
await browser.close(); console.log(`${names.length - failed} of ${names.length} passed on ${url}`); process.exit(failed ? 1 : 0);
