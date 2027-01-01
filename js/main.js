import * as E from './engine.js';
import * as A from './audio.js';
import { load, save, newProfile, readBackup, progress, peek, byPlayed } from './store.js';
import { head, plant, butterfly, dragonfly } from './cartoon.js';
import { HABITAT, TIME, scene, map as drawMap, abroad } from './places.js';
import { MONTH, SPOT, calendar, spotScene } from './blooms.js';

const VERSION = '0.9.1', PLACES = ['flowers', 'herps', 'birds']; // in the order a new gardener sees them
const packs = {}; // place id -> its pack, with byId, photos and base
const app = document.getElementById('app'), live = document.getElementById('live');
let db = load(), me = null, back = null;
let pack, my; // the place being played, and this child's progress there
const now = () => Date.now();
const persist = () => { if (!save(db)) live.textContent = 'Progress could not be saved on this device.'; };

// ---- small helpers
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
}
const cap = s => s[0].toUpperCase() + s.slice(1);
const item = id => pack.byId[id];
const the = id => (item(id).article ?? (/^[aeiou]/.test(item(id).name) ? 'an ' : 'a ')) + item(id).name; // "article": "" for names like lavender
const F = id => E.fact(my, id);
const W = (k, n) => pack.words[k].replace('{n}', n);
const ui = k => A.has(pack.id + '.' + k) ? pack.id + '.' + k : 'ui.' + k; // a place can have its own line
const files = id => pack.photos[id].map(p => p.file);
const visitor = () => pack.id === 'flowers' ? butterfly : dragonfly;
function setPlace(id) { pack = packs[id]; my = progress(me, id); }
function played() { me.played[pack.id] = now(); persist(); } // starting a game moves the place to the top of the map
const img = (file, alt = '', cls) => h('img', { src: pack.base + file, alt, class: cls, draggable: 'false', decoding: 'async' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = a => a[Math.floor(Math.random() * a.length)];
const praise = () => 'ui.yes' + (1 + Math.floor(Math.random() * 6));
const ICON = {
  back: '<path d="M15 4L7 12l8 8"/>', speak: '<path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>',
  tick: '<path d="M5 13l4.5 4.5L19 7"/>', look: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', book: '<path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1ZM12 6v14"/>',
  tag: '<path d="M4 4h8l8 8-8 8-8-8Z"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/>', pair: '<rect x="3" y="5" width="8" height="12" rx="2"/><rect x="13" y="7" width="8" height="12" rx="2"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14"/>', warn: '<path d="M12 4L22 20H2ZM12 10v4.500M12 17.200v.1"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.800" fill="currentColor"/>',
  globe: '<path d="M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500" fill="currentColor"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><g fill="currentColor"><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/></g>',
  twins: '<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5"/>',
};
const icon = n => h('span', { class: 'ico', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>` });
const speaker = (keys, label = 'Hear it', cls = '') => h('button', { class: 'speak ' + cls, 'aria-label': label, onclick: e => { e.stopPropagation(); A.unlock(); A.say(typeof keys === 'function' ? keys() : keys, true); } }, icon('speak'));

let screenId = 0;
function show(cls, bar, ...body) {
  screenId++; A.stop(); if (!/quiz|results|twins/.test(cls)) document.getElementById('party').replaceChildren();
  document.body.dataset.place = /^(people|map|form|grown|about)/.test(cls) ? '' : pack.id;
  const s = h('section', { class: 'screen ' + cls }, bar, ...body);
  app.replaceChildren(s); s.scrollTop = 0; window.scrollTo(0, 0);
  const t = s.querySelector('h1,h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  return screenId;
}
const topbar = (title, onBack, right) => h('header', { class: 'bar' }, onBack ? h('button', { class: 'round', 'aria-label': 'Back', onclick: onBack }, icon('back')) : h('span', { class: 'round none' }), h('h1', null, title), right || h('span', { class: 'round none' }));

// Android back button and swipe-back return to the screen before.
history.replaceState({ app: 1 }, ''); history.pushState({ app: 2 }, '');
addEventListener('popstate', () => { if (back) { history.pushState({ app: 2 }, ''); back(); } else history.back(); });

function petals(n = 28) {
  if (calm()) return;
  const box = document.getElementById('party'), cols = ['#e8489a', '#ffc928', '#f58a1b', '#9a82dc', '#e23b4e', '#fff'];
  for (let i = 0; i < n; i++) {
    const p = h('i', { style: `left:${Math.random() * 100}%;background:${rand(cols)};animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.4}s;--x:${Math.random() * 120 - 60}px;--r:${Math.random() * 720}deg` });
    box.append(p); setTimeout(() => p.remove(), 3800);
  }
}

// ---- who's playing
const BADGES = ['sunflower', 'rose', 'daisy', 'pansy', 'tulip', 'zinnia', 'iris', 'daffodil', 'hibiscus', 'hydrangea', 'green-tree-frog', 'box-turtle', 'copperhead', 'red-eft', 'green-anole', 'cardinal', 'bluebird', 'barred-owl', 'ruby-throated-hummingbird', 'mallard'];
const nameOf = id => PLACES.map(k => packs[k].byId[id]).find(Boolean).name;
const count = (p, id) => `${E.blooms(peek(p, id))} ${packs[id].words.done}`;
function people() {
  me = null; back = null; document.body.classList.remove('quiet');
  show('people', null,
    h('div', { class: 'brand' }, h('h1', null, 'Nature Trainer'), h('p', null, 'Learn the real plants and animals around you.')),
    db.profiles.length ? h('h2', null, "Who's playing?") : h('h2', null, 'Who wants to play?'),
    h('div', { class: 'gardeners' }, db.profiles.map(p => h('button', { class: 'gardener', onclick: () => enter(p) }, h('span', { html: head(p.badge) }), h('b', null, p.name), h('small', null, PLACES.filter(id => id === 'flowers' || E.blooms(peek(p, id))).map(id => count(p, id)).join(', ')))),
      h('button', { class: 'gardener add', onclick: addPerson }, h('span', { class: 'plus' }, '+'), h('b', null, 'New player'))),
    h('p', { class: 'foot' }, 'Progress stays on this device. ', h('a', { href: 'credits.html' }, 'Photo and voice credits')), aboutLink(people));
}
const pickOne = (box, b) => [...box.children].forEach(x => x.setAttribute('aria-pressed', x === b));
function badgePicker(current, onpick) {
  const box = h('div', { class: 'badges' }, BADGES.map(b => h('button', { type: 'button', 'aria-label': cap(nameOf(b)), 'aria-pressed': String(b === current), html: head(b), onclick: e => { pickOne(box, e.currentTarget); onpick(b); } })));
  return box;
}
function addPerson() {
  back = people; let badge = BADGES[db.profiles.length % BADGES.length], reads = true;
  const name = h('input', { type: 'text', maxlength: 16, id: 'nm', autocomplete: 'off', placeholder: 'Name' });
  const go = h('button', { class: 'btn big', type: 'submit' }, 'Start');
  const bad = badgePicker(badge, b => { badge = b; });
  const rd = h('div', { class: 'seg' }, h('button', { type: 'button', 'aria-pressed': 'true', onclick: e => { reads = true; pickOne(rd, e.currentTarget); } }, 'Reads on their own'), h('button', { type: 'button', 'aria-pressed': 'false', onclick: e => { reads = false; pickOne(rd, e.currentTarget); } }, 'Not reading yet'));
  show('form', topbar('New player', people), h('form', { class: 'card', onsubmit: e => { e.preventDefault(); const n = name.value.trim(); if (!n) { name.focus(); return; } const p = newProfile(n, badge, reads); db.profiles.push(p); persist(); enter(p); } },
    h('label', { for: 'nm' }, 'Name'), name, h('span', { class: 'lab' }, 'Pick a badge'), bad, h('span', { class: 'lab' }, 'Reading'), rd, go));
}
const useVoice = () => Object.assign(A.on, { voice: me.voice, sounds: me.sounds, device: me.device, name: me.voiceName });
function enter(p) { me = p; A.unlock(); useVoice(); A.fx('tap'); map(true); }

// ---- the map: every place, last played on top
function map(hello) {
  back = people; const order = byPlayed(me, PLACES), say = ['ui.where', ...order.map(id => id + '.place')], note = h('p', { class: 'note', role: 'status' });
  const card = id => {
    const k = packs[id], p = peek(me, id), F = x => E.fact(p, x.id), any = k.items.some(x => F(x).met);
    const best = [...k.items].sort((a, b) => E.stage(F(b)) - E.stage(F(a)) || F(b).last - F(a).last).slice(0, 4), due = k.items.some(x => E.thirsty(F(x), now()));
    return h('button', { class: 'place', 'data-place': id, onclick: () => {
      // A place is saved for offline play the first time it is opened, so that first time needs the internet.
      if (!navigator.onLine && !opened(id)) { note.textContent = `Open the ${k.words.place.toLowerCase()} once with internet. After that it works anywhere.`; return; }
      A.fx('tap'); setPlace(id); persist(); saveOffline(); garden(true);
    } }, h('span', { class: 'sign' }, h('b', null, k.words.place), h('small', null, any ? count(me, id) : `${k.items.length} ${k.many} to find`), due ? h('span', { class: 'drop' }) : null),
      h('span', { class: 'ground' }, best.map(x => h('span', { html: plant(x.id, any ? E.stage(F(x)) : 2) }))));
  };
  show('map', h('header', { class: 'bar' }, h('button', { class: 'me', 'aria-label': 'Change player', onclick: people, html: head(me.badge) }), h('h1', null, `Where to, ${me.name}?`), speaker(say, 'Hear the places')), h('div', { class: 'places' }, order.map(card)), note);
  if (hello && !me.reads) A.say(say);
}

// ---- a place: the garden, the herp house, the aviary
function garden(hello) {
  back = () => map(); const t = now(), pc = E.pace(my, t), n = pack.items.length;
  const review = pack.items.filter(x => E.thirsty(F(x.id), t)).length;
  const mode = (id, ic, title, sub, fn) => h('button', { class: 'mode ' + id, onclick: () => { A.fx('tap'); fn(); } }, icon(ic), h('span', null, h('b', null, title), h('small', null, sub)));
  show('garden', h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Back to the map', onclick: () => map() }, icon('map')), h('h1', null, pack.words.title.replace('{name}', me.name)), h('button', { class: 'round', 'aria-label': 'Grown-ups: settings and progress', onclick: grownups }, icon('gear'))),
    h('div', { class: 'goal' }, h('div', { class: 'meter', role: 'img', 'aria-label': `${pc.have} of ${my.goal.n} ${pack.many} ${W('done')}` }, h('i', { style: `width:${Math.min(100, pc.have / my.goal.n * 100)}%` }), h('b', null, `${pc.have} of ${my.goal.n} ${W('done')}`)),
      h('p', null, pc.left ? (pc.days > 0 ? `${pc.perWeek} a week gets you there by ${niceDate(my.goal.by)}` : 'Keep going!') : 'Goal reached!')),
    h('div', { class: 'play' }, h('button', { class: 'btn huge', onclick: () => { A.fx('tap'); quiz('find'); } }, 'Find It'), speaker(ui('home'), 'Hear what to do', 'on')),
    review ? h('p', { class: 'note' }, h('span', { class: 'drop' }), review === 1 ? W('need1') : W('needN', review)) : null,
    h('div', { class: 'modes' }, mode('m-name', 'tag', 'Name It', 'See it, name it', () => quiz('name')), mode('m-match', 'pair', 'Match Up', 'Find the pairs', match), mode('m-twins', 'twins', 'Tricky Twins', 'Tell them apart', twins), pack.homes ? mode('m-home', 'globe', 'Who Lives Here?', 'Look at the map', whoLives) : null, pack.blooms ? mode('m-bloom', 'calendar', "What's Blooming?", 'Look at the month', whatsBlooming) : null, mode('m-book', 'book', 'Field Guide', 'Learn about each', guide)),
    h('div', { class: 'bed' }, pack.items.map(x => { const f = F(x.id), s = E.stage(f); return h('button', { class: 'plot s' + s, 'aria-label': `${cap(x.name)}, ${pack.words.aria[s]}`, onclick: () => page(x.id, () => garden()) }, h('span', { html: plant(x.id, s) }), f.kept ? h('span', { class: 'fly', html: visitor() }) : null, E.thirsty(f, t) ? h('span', { class: 'drop' }) : null, h('small', null, s ? cap(x.aka[0] === 'mum' ? 'mum' : x.name) : '')); })),
    h('p', { class: 'foot dark' }, W('foot', n)));
  if (hello && !me.reads) A.say(ui('home'));
}
const niceDate = s => new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

// ---- Find It and Name It
async function quiz(kind) {
  back = () => garden(); played();
  const r = E.chooseRound(my, pack, now(), me.reads ? 10 : 8), queue = r.queue.map(id => ({ id })), used = {}, grew = [], fresh = new Set(r.fresh);
  let i = 0, right = 0, streak = 0; const total = queue.length;
  if (!me.reads && !r.fresh.length) A.say('ui.' + kind);
  while (i < queue.length) {
    const q = queue[i];
    if (fresh.has(q.id)) { fresh.delete(q.id); if (!await meetCard(q.id)) return; }
    const res = await ask(kind, q, i, queue.length); if (!res) return;
    if (!q.again) {
      if (res.ok) { right++; streak++; } else { streak = 0; queue.splice(Math.min(queue.length, i + 3), 0, { id: q.id, again: true }); }
      if (res.grew || res.butterfly) grew.push(q.id);
    }
    i++;
  }
  results(kind, right, total, [...new Set(grew)]);

  function meetCard(id) {
    E.meet(my, id); persist(); const x = item(id);
    return new Promise(done => {
      back = () => { done(false); garden(); };
      show('meet', topbar(W('fresh'), back), h('div', { class: 'card center' }, img(files(id)[0], x.name, 'hero'), h('h2', null, cap(x.name)), x.aka.length ? h('p', { class: 'aka' }, 'Also called ' + x.aka.join(' or ')) : null,
        h('div', { class: 'thumbs' }, files(id).slice(1, 4).map(f => img(f)), h('span', { html: head(id) })), h('p', { class: 'tip' }, x.spot), warning(x), h('div', { class: 'row' }, speaker(meetKeys(x), 'Hear about it', 'on'), h('button', { class: 'btn big', onclick: () => { A.fx('tap'); done(true); } }, me.reads ? 'Got it' : icon('tick')))));
      A.say(meetKeys(x));
    });
  }

  function ask(kind, q, idx, len) {
    const id = q.id, x = item(id), f = F(id), opts = E.choices(my, pack, id), mine = E.choosePhoto(my, id, files(id), used[id] || []);
    (used[id] = used[id] || []).push(mine);
    const alt = kind === 'find' && x.aka.length && f.box >= 2 && Math.random() < .4 ? 1 : 0, called = alt ? x.aka[0] : x.name;
    const prompt = kind === 'find' ? `${id}.find${alt}` : ui('whatis');
    return new Promise(done => {
      let first = null, over = false; back = () => { done(null); garden(); };
      const dots = h('div', { class: 'dots', role: 'img', 'aria-label': `Question ${idx + 1} of ${len}` }, Array.from({ length: len }, (_, k) => h('i', { class: k < idx ? 'done' : k === idx ? 'here' : '' })));
      const foot = h('div', { class: 'after' }), pics = {};
      const btn = o => {
        const file = kind === 'find' ? (o === id ? mine : E.choosePhoto(my, o, files(o))) : null; pics[o] = file;
        const b = h('button', { class: kind === 'find' ? 'pic' : 'word', 'data-id': o, 'aria-label': kind === 'find' ? 'Picture ' + (opts.indexOf(o) + 1) : cap(item(o).name), onclick: () => choose(o) }, kind === 'find' ? img(file) : h('span', null, cap(item(o).name)));
        return kind === 'find' ? b : h('div', { class: 'wordrow' }, b, speaker(o + '.name0', 'Hear ' + item(o).name));
      };
      const grid = h('div', { class: (kind === 'find' ? 'pics n' : 'words n') + opts.length }, opts.map(btn));
      const sid = show('quiz ' + kind, h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Stop and go back', onclick: () => back() }, icon('back')), dots, h('span', { class: 'streak' }, streak > 1 ? streak + ' in a row' : '')),
        h('div', { class: 'prompt' }, speaker(prompt, 'Hear the question', 'on'), h('h2', null, kind === 'find' ? ['Find the ', h('em', null, called)] : W('whatis'))),
        kind === 'name' ? img(mine, 'Mystery ' + pack.one, 'mystery') : null, grid, foot);
      A.say(prompt);
      async function choose(o) {
        if (over) return; const b = grid.querySelector(`[data-id="${o}"]`); if (b.classList.contains('no')) return;
        A.unlock(); let res = null;
        if (first === null) { first = o; if (!q.again) { res = E.answer(my, id, o, mine, now()); persist(); } done.res = res || { ok: o === id }; }
        if (o !== id) {
          b.classList.add('no'); if (kind === 'find') b.append(h('span', { class: 'cap' }, cap(item(o).name)));
          A.fx('miss'); A.say(kind === 'find' ? [o + '.is', prompt] : 'ui.miss' + (1 + Math.floor(Math.random() * 3)));
          const tip = item(id).twins[o] ? id + '.vs.' + o : item(o).twins[id] ? o + '.vs.' + id : (kind === 'find' ? id : o) + '.spot';
          const twin = item(id).twins[o] || item(o).twins[id];
          foot.replaceChildren(h('p', { class: 'hint' }, speaker(tip, 'Hear the hint'), kind === 'name' && !twin ? h('span', { class: 'mini', html: head(o) }) : null,
            h('span', null, kind === 'find' ? [`That's ${the(o)}. `, twin || [h('b', null, cap(x.name) + ': '), x.spot]] : ['Not this time. ', twin || [h('b', null, cap(item(o).name) + ': '), item(o).spot]])));
          foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          live.textContent = kind === 'find' ? `That is ${the(o)}. Try again.` : 'Not this time. Try again.'; return;
        }
        over = true; b.classList.add('yes'); grid.classList.add('over'); if (kind === 'find') b.append(h('span', { class: 'cap' }, cap(x.name) + (x.aka.length ? ' · ' + cap(x.aka[0]) : '')));
        const r = done.res, big = r.bloomed || r.butterfly;
        A.fx(r.bloomed ? 'bloom' : r.butterfly ? 'flutter' : 'yes');
        if (big) petals();
        foot.replaceChildren(h('div', { class: 'grow' }, h('span', { class: big || r.grew ? 'pop' : '', html: plant(id, E.stage(F(id))) }), r.butterfly ? h('span', { class: 'fly', html: visitor() }) : null,
          h('p', null, r.bloomed ? W('won') : r.butterfly ? W('visitor') : r.grew ? W('grew') : 'Yes! ' + cap(x.name) + '.')), h('button', { class: 'btn', onclick: () => fin() }, me.reads ? 'Next' : icon('tick')));
        live.textContent = 'Correct. ' + x.name; foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        let gone = false; const fin = () => { if (!gone && sid === screenId) { gone = true; done(r); } };
        await Promise.all([A.say(r.bloomed ? [ui('bloom')] : r.butterfly ? [ui('butterfly')] : [praise(), id + '.name0']), wait(big ? 2600 : 1500)]);
        await wait(250); fin();
      }
    });
  }
}

function results(kind, right, total, grew) {
  back = () => garden(); petals(18); A.fx('bloom');
  show('results', topbar('All done!', back), h('div', { class: 'card center' }, h('h2', null, `${right} of ${total} on the first try`),
    grew.length ? [h('p', null, W('these')), h('div', { class: 'grew' }, grew.map(id => h('figure', null, h('span', { html: plant(id, E.stage(F(id))) }), h('figcaption', null, cap(item(id).name)))))] : h('p', null, W('keep')),
    h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: () => quiz(kind) }, 'Play again'), h('button', { class: 'btn ghost', onclick: () => garden() }, W('mine')))));
  A.say(ui('done'));
}

// ---- Match Up: two different pictures of the same flower
function match() {
  back = () => garden(); played();
  const ids = E.chooseMatch(my, pack, me.reads ? 6 : 4);
  const cards = E.shuffle(ids.flatMap((id, k) => { const two = E.shuffle(files(id)); return [{ id, pic: img(two[0]) }, { id, pic: k % 2 ? h('span', { class: 'toon', html: head(id) }) : img(two[1]) }]; }));
  let open = [], left = ids.length, turns = 0, busy = false;
  const count = h('span', { class: 'streak' }, '');
  const grid = h('div', { class: 'cards n' + cards.length }, cards.map((c, i) => c.el = h('button', { class: 'flip', 'aria-label': 'Card ' + (i + 1), onclick: () => turn(c, i) }, h('span', { class: 'inner' }, h('span', { class: 'face down' }), h('span', { class: 'face up' }, c.pic, h('small', null, cap(item(c.id).name)))))));
  const sid = show('match', topbar('Match Up', back, count), h('p', { class: 'lead' }, speaker(ui('match'), 'Hear what to do'), W('match')), grid);
  if (!me.reads) A.say(ui('match'));
  async function turn(c, i) {
    if (busy || c.done || open.includes(c)) return;
    A.unlock(); A.fx('tap'); c.el.classList.add('open'); c.el.setAttribute('aria-label', cap(item(c.id).name)); open.push(c);
    if (open.length < 2) { A.say(c.id + '.name0'); return; }
    busy = true; turns++; count.textContent = turns + (turns === 1 ? ' turn' : ' turns'); const [a, b] = open; open = [];
    if (a.id === b.id) {
      a.done = b.done = true; left--; A.fx('yes'); [a, b].forEach(x => x.el.classList.add('done')); busy = false;
      await A.say([c.id + '.name0', ui('same')]); if (sid !== screenId) return;
      if (!left && !open.length) { petals(); A.fx('bloom'); await wait(700); if (sid !== screenId) return; back = () => garden();
        show('results', topbar('All matched!', back), h('div', { class: 'card center' }, h('h2', null, `${ids.length} pairs in ${turns} turns`), h('div', { class: 'grew' }, ids.map(id => h('figure', null, h('span', { html: head(id) }), h('figcaption', null, cap(item(id).name))))), h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: match }, 'Play again'), h('button', { class: 'btn ghost', onclick: () => garden() }, W('mine'))))); }
    } else {
      await Promise.all([A.say(c.id + '.name0'), wait(1100)]);
      [a, b].forEach(x => { x.el.classList.remove('open'); x.el.setAttribute('aria-label', 'Card ' + (cards.indexOf(x) + 1)); }); busy = false;
    }
  }
}

// ---- Tricky Twins: sort two lookalikes
const dealt = {}; // pairs shown in each place since the game was opened, so rolling the dice brings a new one
// Photos where the difference can be seen, best one first; any photo for pairs without a list.
const clear = (id, other) => { const s = E.pairOf(pack, id, other).show?.[id]; return s ? s.map(n => files(id).find(f => f.includes(`/${n}.`))) : files(id); };
// More help for the closest pairs: [text, line to say].
const extraHelp = (a, b) => { const t = E.pairOf(pack, a, b).more; return t ? [t, (pack.pairs[a + '|' + b] ? a + '.more.' + b : b + '.more.' + a)] : []; };
function twins(given, rolled) {
  back = () => garden(); const seen = dealt[pack.id] ||= [];
  const [a, b] = Array.isArray(given) ? given : E.choosePair(my, pack, Math.random, rolled ? seen : seen.slice(-1)), key = item(a).twins[b] ? [a, b] : item(b).twins[a] ? [b, a] : null;
  const tip = key ? item(key[0]).twins[key[1]] : `${cap(item(a).name)}: ${item(a).spot} ${cap(item(b).name)}: ${item(b).spot}`, tipKeys = key ? [key.join('.vs.')] : [a + '.name0', a + '.spot', b + '.name0', b + '.spot'], [extra, extraKey] = extraHelp(a, b);
  if (!rolled || !Array.isArray(given)) seen.push([a, b]);
  // Each ask for help brings the next clue: the difference, how to spot each one, then more help.
  const clues = [[tip, tipKeys], ...(key ? [[`${cap(item(a).name)}: ${item(a).spot} ${cap(item(b).name)}: ${item(b).spot}`, [a + '.name0', a + '.spot', b + '.name0', b + '.spot']]] : []), ...(extra ? [[extra, [extraKey]]] : [])];
  const look = (id, from) => h('button', { class: 'speak book-btn', 'aria-label': 'Field guide: ' + item(id).name, onclick: () => { A.fx('tap'); page(id, from); } }, icon('book'));
  const side = (id, other) => {
    const all = clear(id, other), zoom = E.pairOf(pack, a, b).close?.[id]; let k = 0;
    const pic = img(all[0], item(id).name), near = zoom ? h('span', { class: 'near', style: `background-image:url("${pack.base + all[0]}");background-size:${100 / zoom[2]}%;background-position:${zoom.slice(0, 2).map(c => Math.max(0, Math.min(100, (c - zoom[2] / 2) / (1 - zoom[2]) * 100)) + '%').join(' ')}` }) : null;
    return h('figure', null, h('button', { class: 'flick', 'aria-label': `Another photo: ${item(id).name}`, onclick: () => { A.fx('tap'); k = (k + 1) % all.length; pic.src = pack.base + all[k]; if (near) near.hidden = k > 0; } }, pic, near),
      h('figcaption', null, cap(item(id).name), h('small', null, item(id).where), h('div', { class: 'row tight' }, speaker(id + '.name0', 'Hear ' + item(id).name), look(id, () => twins([a, b], true)))));
  };
  show('twins', topbar('Tricky Twins', back), h('div', { class: 'card center' }, h('div', { class: 'versus' }, side(a, b), side(b, a)), h('p', { class: 'tip' }, tip), extra ? h('p', { class: 'extra' }, extra) : null, warning(item(a).venom ? item(a) : item(b), true), h('div', { class: 'row' }, speaker([...tipKeys, ...(extra ? [extraKey] : [])], 'Hear the difference', 'on'), h('button', { class: 'btn big', onclick: play }, me.reads ? 'Start sorting' : icon('tick'))),
    h('button', { class: 'btn ghost roll', 'aria-label': 'Different pair', onclick: () => { A.fx('tap'); twins(null, true); } }, icon('dice'), me.reads ? 'Different pair' : null)));
  A.say([...(me.reads || rolled ? [] : [ui('twins')]), ...tipKeys, ...(extra ? [extraKey] : [])]);
  function play() {
    played();
    const four = (id, other) => { const all = clear(id, other); return E.shuffle(all.length > 4 ? all.slice(1) : all).slice(0, 4).map(f => [id, f]); }; // the one just shown stays out if there are enough
    const deck = E.shuffle([...four(a, b), ...four(b, a)]); let i = 0, right = 0, clue = 0, helped = -1; const grew = [];
    E.meet(my, a); E.meet(my, b);
    (function step() {
      if (i >= deck.length) { persist(); return done(); }
      back = () => garden(); const [id, file] = deck[i]; let over = false, hinted = false;
      const hintB = h('button', { class: 'btn ghost', onclick: hint }, icon('look'), 'Hint'), msg = h('div', { class: 'after' }, hintB);
      const pic = img(file, W('whatis'), 'mystery');
      // The cartoons give the answer away, so they stay hidden until a hint or a miss.
      const bin = o => h('div', { class: 'binwrap' }, h('button', { class: 'bin', 'data-id': o, onclick: () => put(o) }, h('span', { class: 'toon', hidden: true, html: head(o) }), h('b', null, cap(item(o).name))), speaker(o + '.name0', 'Hear ' + item(o).name));
      const bins = h('div', { class: 'bins' }, bin(a), bin(b));
      const sid = show('twins sort', h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Back', onclick: () => back() }, icon('back')), h('div', { class: 'dots' }, deck.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'here' : '' }))), h('span', { class: 'round none' })), h('h2', { class: 'ask' }, 'Which one is it?'), pic, bins, msg);
      // A child who can't read hears both names every time, left then right.
      if (!me.reads) A.say([...(i ? [] : ['ui.which']), a + '.name0', b + '.name0']); else if (!i) A.say('ui.which');
      function reveal() { bins.querySelectorAll('.toon').forEach(t => { t.hidden = false; }); }
      function hint() {
        hinted = true; helped = i; reveal(); A.unlock(); const [text, keys] = clues[clue++ % clues.length]; A.say(keys, true);
        msg.replaceChildren(h('p', { class: 'hint' }, speaker(keys, 'Hear the hint again'), h('span', null, text)), helps());
        if (clues.length > 1) msg.lastChild.prepend(h('button', { class: 'btn ghost small', onclick: hint }, icon('look'), 'Another clue'));
      }
      // The Field Guide has the whole story. Coming back carries on where the child left off.
      function helps() { return h('div', { class: 'row tight' }, [a, b].map(o => h('button', { class: 'btn ghost small', 'aria-label': 'Field guide: ' + item(o).name, onclick: () => { A.fx('tap'); page(o, step); } }, icon('book'), cap(item(o).name)))); }
      if (helped === i) hint();
      async function put(o) {
        if (over) return; let missed; over = true; hintB.remove();
        // With a hint it is practice: it neither moves anything on nor counts as a mix-up.
        const r = hinted ? { ok: o === id } : E.answer(my, id, o, file, now()); persist(); if (r.grew || r.butterfly) grew.push(id);
        bins.querySelector(`[data-id="${id}"]`).classList.add('yes'); if (o !== id) bins.querySelector(`[data-id="${o}"]`).classList.add('no');
        if (r.ok) { right++; A.fx(r.bloomed ? 'bloom' : 'yes'); if (r.bloomed || r.butterfly) petals(); } else { A.fx('miss'); reveal(); missed = clues[clue++ % clues.length]; msg.replaceChildren(h('p', { class: 'hint' }, h('span', null, `This one is ${the(id)}. ${missed[0]}`)), helps()); }
        live.textContent = r.ok ? 'Correct' : 'This one is ' + item(id).name;
        i++;
        if (r.ok) { await Promise.all([A.say(r.bloomed ? ui('bloom') : id + '.name0'), wait(900)]); if (sid === screenId) step(); }
        else { A.say([id + '.is', ...missed[1]]); msg.append(h('button', { class: 'btn', onclick: step }, me.reads ? 'Next' : icon('tick'))); msg.scrollIntoView({ block: 'nearest' }); }
      }
    })();
    function done() {
      back = () => garden(); petals(18); A.fx('bloom');
      show('results', topbar('All sorted!', back), h('div', { class: 'card center' }, h('h2', null, `${right} of ${deck.length} in the right place`), h('div', { class: 'grew' }, [a, b].map(id => h('figure', null, h('span', { html: plant(id, E.stage(F(id))) }), h('figcaption', null, cap(item(id).name))))), h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: () => twins([a, b]) }, 'Sort again'), h('button', { class: 'btn ghost', onclick: () => twins(null, true) }, icon('dice'), 'Different pair'), h('button', { class: 'btn ghost', onclick: () => garden() }, W('mine')))));
      A.say(ui('done'));
    }
  }
}

// ---- where animals live
const inThe = place => (/^(United|Dominican|Czech|Bahamas|Netherlands|Philippines)/.test(place) ? 'the ' : '') + place;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
// The field guide's map and scenes for one animal.
function homeCard(id) {
  const home = pack.homes?.[id]; if (!home) return null;
  const most = (home.far?.length ? home.far : home.most).slice(0, 4).map(inThe), nights = home.time === 'both' ? [false, true] : [home.time === 'night'];
  return [h('h2', null, 'Where it lives'), h('div', { class: 'homecard' }, h('div', { html: drawMap({ home, label: `Map: seen most in ${list(most)}` }) }),
    h('p', { class: 'legend' }, h('i', { class: 'most' }), 'Seen most', home.some.length || (home.far && home.most.length) ? [h('i', { class: 'some' }), 'Seen sometimes'] : null),
    h('div', { class: 'scenes' }, home.in.map((k, i) => h('figure', null, h('span', { html: scene(k, nights[i % nights.length]) }), h('figcaption', null, cap(HABITAT[k]))))), h('p', { class: 'small' }, TIME[home.time] + '.'))];
}
// The screen behind Who Lives Here? and What's Blooming?: a place or a time, a scene, and who or what fits.
// Both teach about places and seasons, so they never move anything on or back.
// make(id, n) gives { q, ask, panel(o), scene, caption, wrong(o): [words, line], right(o): [words, line] }.
async function fitGame({ ids, title, intro, make, doneText, doneKey, again }) {
  back = () => garden(); played(); persist(); let right = 0, i = 0; const opening = screenId;
  if (!me.reads) { await Promise.race([A.say(intro), wait(6000)]); if (opening !== screenId) return; }
  (function step() {
    if (i >= ids.length) return done();
    const { q, ask, panel, scene, caption, wrong, right: yes } = make(ids[i], me.reads ? 4 : 3, i); let first = true, over = false;
    const view = h('div', { class: 'homemap', html: panel() }), foot = h('div', { class: 'after' });
    const grid = h('div', { class: 'pics n' + q.options.length }, q.options.map(o => h('button', { class: 'pic', 'data-id': o, 'aria-label': cap(item(o).name), onclick: () => choose(o) }, img(files(o)[0]), h('span', { class: 'cap' }, cap(item(o).name)))));
    const sid = show('lives', h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Back', onclick: () => back() }, icon('back')), h('div', { class: 'dots' }, ids.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'here' : '' }))), h('span', { class: 'round none' })),
      h('div', { class: 'prompt' }, speaker(ask, 'Hear the question', 'on'), h('h2', null, title)), h('div', { class: 'spot' }, view, h('div', { class: 'scenebox', html: scene }), h('p', null, caption)), grid, foot);
    A.say(ask);
    function choose(o) {
      const b = grid.querySelector(`[data-id="${o}"]`); if (over || b.classList.contains('no')) return; A.unlock(); view.innerHTML = panel(o);
      if (o !== q.id) {
        const [text, line] = wrong(o); first = false; b.classList.add('no'); A.fx('miss'); A.say([o + '.is', line]);
        foot.replaceChildren(h('p', { class: 'hint' }, h('span', null, h('b', null, `That's ${the(o)}. `), text))); live.textContent = `${cap(item(o).name)} is not the one. Try again.`; return;
      }
      over = true; if (first) right++; i++; b.classList.add('yes'); grid.classList.add('over'); A.fx('yes'); A.say([praise(), o + '.name0', o + '.where']);
      foot.replaceChildren(h('p', { class: 'hint' }, h('span', null, h('b', null, `Yes! ${cap(item(o).name)}. `), yes(o))), h('button', { class: 'btn', onclick: step }, me.reads ? 'Next' : icon('tick')));
      live.textContent = 'Correct. ' + item(o).name; if (sid === screenId) foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  })();
  function done() {
    petals(18); A.fx('bloom'); A.say(doneKey);
    show('results', topbar('All done!', back), h('div', { class: 'card center' }, h('h2', null, `${right} of ${ids.length} on the first try`), h('p', null, doneText), h('div', { class: 'grew' }, ids.map(id => h('figure', null, h('span', { html: head(id) }), h('figcaption', null, cap(item(id).name))))),
      h('div', { class: 'row' }, h('button', { class: 'btn big', onclick: again }, 'Play again'), h('button', { class: 'btn ghost', onclick: () => garden() }, W('mine')))));
  }
}
// A pin on the map, a kind of place and a time of day: who might be there?
function whoLives() {
  const homes = pack.homes;
  return fitGame({ ids: E.homeRound(my, homes, me.reads ? 8 : 6), title: 'Who lives here?', intro: 'ui.lives', doneText: 'You know where to look!', doneKey: 'ui.livesdone', again: whoLives, make: (id, n) => {
    const q = E.chooseHome(homes, id, n, p => !abroad(p)), where = inThe(q.place);
    return { q, ask: ['ui.at.' + q.place, `ui.scene.${q.kind}.${q.night ? 'night' : 'day'}`], scene: scene(q.kind, q.night), caption: [h('b', null, cap(q.place)), `, ${HABITAT[q.kind]}, ${q.night ? 'at night' : 'in the daytime'}`],
      panel: o => drawMap({ home: o && homes[o], pin: q.place, label: o ? `Map of where the ${item(o).name} lives` : 'Map with a pin in ' + where }),
      wrong: o => E.wrongHome(homes, o, q.place, q.kind, !abroad(q.place)) === 'place' ? [`People don't usually see it in ${where}. The green on the map shows where it lives.`, 'ui.notplace'] : [`It lives in ${where}, but not ${HABITAT[q.kind]}. Look for it ${HABITAT[homes[o].in[0]]}.`, 'ui.notkind'],
      right: o => `${item(o).where}. ${TIME[homes[o].time]}.` };
  } });
}
// ---- when flowers bloom
// A month and a spot: what might be in bloom? The first one is about the month it really is.
function whatsBlooming() {
  const blooms = pack.blooms, month = new Date(now()).getMonth() + 1;
  return fitGame({ ids: E.bloomRound(my, blooms, me.reads ? 8 : 6, month), title: "What's blooming?", intro: 'ui.blooming', doneText: 'You know when to look! Can you find one outside?', doneKey: 'ui.bloomingdone', again: whatsBlooming, make: (id, n, i) => {
    const q = E.chooseBloom(blooms, id, n, Math.random, i ? 0 : month), name = MONTH[q.month - 1], today = !i && q.month === month;
    return { q, ask: ['ui.month.' + q.month, 'ui.spot.' + q.spot], scene: spotScene(q.spot, q.month), caption: [h('b', null, name), today ? ' (right now!)' : '', `, ${SPOT[q.spot]}`],
      panel: o => calendar({ bloom: o && blooms[o], at: q.month, label: o ? `Calendar of when it blooms: ${item(o).name}` : 'Calendar showing ' + name }),
      wrong: o => E.wrongBloom(blooms, o, q.month, q.spot) === 'month' ? [`It doesn't usually bloom in ${name}. The pink on the calendar shows when it does.`, 'ui.notmonth'] : [`It can bloom in ${name}, but not ${SPOT[q.spot]}. Look for it ${SPOT[blooms[o].in[0]]}.`, 'ui.notspot'],
      right: o => `When: ${item(o).when}. Where: ${item(o).where}.` };
  } });
}
function bloomCard(id) {
  const b = pack.blooms?.[id]; if (!b) return null; const mid = b.most[Math.floor(b.most.length / 2)];
  return [h('h2', null, 'When it blooms'), h('div', { class: 'homecard' }, h('div', { html: calendar({ bloom: b, label: 'Blooms most in ' + list(b.most.map(m => MONTH[m - 1])) }) }), h('p', { class: 'legend pink' }, h('i', { class: 'most' }), 'Blooms most', h('i', { class: 'some' }), 'Sometimes'),
    h('div', { class: 'scenes' }, b.in.map(k => h('figure', null, h('span', { html: spotScene(k, mid) }), h('figcaption', null, cap(SPOT[k]))))), h('p', { class: 'small' }, 'For gardens in the Southeast. Other places can be earlier or later.'))];
}

// ---- field guide
function guide() {
  back = () => garden();
  const list = [...pack.items].sort((a, b) => a.name.localeCompare(b.name));
  const grid = h('div', { class: 'book' }, list.map(x => h('button', { class: 'entry', 'data-q': [x.name, ...x.aka, x.sci].join(' ').toLowerCase(), onclick: () => page(x.id, guide) }, img(files(x.id)[0]), h('b', null, x.venom ? h('span', { class: 'mark', role: 'img', 'aria-label': 'Venomous' }, icon('warn')) : null, cap(x.name)), x.aka.length ? h('small', null, x.aka.join(', ')) : null)));
  show('guide', topbar('Field Guide', back, speaker(ui('guide'), 'Hear what to do')), me.reads ? h('input', { type: 'search', 'aria-label': 'Search ' + pack.many, placeholder: 'Search by any name', oninput: e => { const q = e.target.value.trim().toLowerCase(); [...grid.children].forEach(c => { c.hidden = q && !c.dataset.q.includes(q); }); } }) : null, grid, h('p', { class: 'foot dark' }, speaker(ui('safe'), 'Hear the safety rule'), h('span', null, W('safe'))));
  if (!me.reads) A.say(ui('guide'));
}
// Venomous animals carry a clear mark wherever a child learns about them.
function warning(x, pair) {
  if (!x.venom) return null;
  return h('p', { class: 'venom' }, icon('warn'), h('span', null, pair ? [h('b', null, `The ${x.name} is venomous.`), ' ' + W('safe')] : W('venom')), speaker(ui(pair ? 'safe' : 'venom'), 'Hear the warning'));
}
const meetKeys = x => [x.id + '.meet', ...(x.venom ? [ui('venom')] : []), x.id + '.spot'];
function page(id, from) {
  back = from; const x = item(id), f = F(id), all = files(id), readAll = [id + '.intro', ...(x.venom ? [ui('venom')] : []), id + '.spot', id + '.where', id + '.fact']; let k = 0;
  const main = h('div', { class: 'stagepic' }, img(all[0], x.name)), credit = h('small', { class: 'credit' });
  const set = i => { k = i; main.replaceChildren(i < all.length ? img(all[i], x.name) : h('span', { class: 'toon', html: head(id) })); credit.textContent = i < all.length ? `Photo: ${pack.photos[id][i].by}, ${pack.photos[id][i].license}` : 'Cartoon'; [...strip.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); };
  const strip = h('div', { class: 'strip' }, [...all, null].map((p, i) => h('button', { 'aria-label': p ? 'Photo ' + (i + 1) : 'Cartoon', onclick: () => { A.fx('tap'); set(i); } }, p ? img(p) : h('span', { html: head(id) }))));
  const tws = E.lookalikes(pack, id), order = [...pack.items].sort((a, b) => a.name.localeCompare(b.name)), at = order.indexOf(x);
  show('page', topbar(cap(x.name), from, speaker(readAll, 'Read this page to me', 'on')), h('div', { class: 'spread' }, h('div', null, main, credit, strip),
    h('div', { class: 'text' }, h('p', { class: 'aka' }, x.aka.length ? ['Also called ', h('b', null, x.aka.join(', ')), ' · '] : null, h('i', null, x.sci)), warning(x),
      h('h2', null, 'How to spot it'), h('p', { class: 'line' }, speaker(id + '.spot', 'Hear how to spot it'), h('span', null, x.spot)),
      h('div', { class: 'line' }, speaker(id + '.where', 'Hear where to look'), h('dl', null, h('dt', null, 'When'), h('dd', null, x.when), h('dt', null, 'Where'), h('dd', null, x.where))), homeCard(id), bloomCard(id), h('p', { class: 'fact line' }, speaker(id + '.fact', 'Hear a fact'), h('span', null, x.fact)),
      tws.length ? [h('h2', null, 'Looks a bit like'), tws.map(t => { const mine = x.twins[t], key = mine ? `${id}.vs.${t}` : `${t}.vs.${id}`; return h('div', { class: 'like' }, h('button', { class: 'likepic', 'aria-label': 'See ' + item(t).name, onclick: () => page(t, from) }, img(files(t)[0]), h('b', null, cap(item(t).name))), h('p', { class: 'line' }, speaker(key, 'Hear the difference'), h('span', null, mine || item(t).twins[id])), extraHelp(id, t)[0] ? h('p', { class: 'line extra' }, speaker(extraHelp(id, t)[1], 'Hear more'), h('span', null, extraHelp(id, t)[0])) : null, E.unfair(pack, id, t) ? null : h('button', { class: 'btn small', onclick: () => twins([id, t]) }, 'Sort them')); })] : null,
      h('p', { class: 'mine' }, h('span', { html: plant(id, E.stage(f)) }), f.n ? `${f.c} right out of ${f.n} first tries` : 'Not practiced yet'))),
    h('nav', { class: 'pager' }, h('button', { class: 'btn ghost', onclick: () => page(order[(at + order.length - 1) % order.length].id, from) }, 'Previous'), h('button', { class: 'btn ghost', onclick: () => page(order[(at + 1) % order.length].id, from) }, 'Next')));
  set(0); if (!me.reads) A.say(readAll);
}

// ---- grown-ups
function grownups() {
  back = () => garden(); const pc = E.pace(my, now()), mx = E.mixups(my).filter(m => item(m.a) && item(m.b) && !E.unfair(pack, m.a, m.b)).slice(0, 6);
  const toggle = (k, label, sub) => h('label', { class: 'toggle' }, h('span', null, h('b', null, label), h('small', null, sub)), h('input', { type: 'checkbox', role: 'switch', checked: me[k], onchange: e => { me[k] = e.target.checked; useVoice(); if (!me.voice) A.stop(); persist(); } }));
  const voicePick = h('div', { class: 'voicepick' }), drawVoices = () => {
    const vs = A.voices(), sel = h('select', { id: 'vsel', onchange: e => { me.device = e.target.value !== ''; me.voiceName = me.device ? e.target.value : ''; persist(); useVoice(); A.say(ui('home'), true); } },
      h('option', { value: '' }, 'Recorded voice'), vs.map(v => h('option', { value: v.voiceURI, selected: me.device && me.voiceName === v.voiceURI }, v.name + (v.localService ? '' : ' (needs internet)'))));
    voicePick.replaceChildren(h('label', { for: 'vsel' }, 'Whose voice'), h('div', { class: 'line' }, sel, speaker(ui('home'), 'Try this voice')),
      h('p', { class: 'small' }, vs.length ? "The recorded voice sounds the same everywhere. The others are this device's own." : 'This browser has no voices of its own to offer.'));
  };
  drawVoices(); A.onVoices(() => { if (voicePick.isConnected) drawVoices(); });
  const rows = [...pack.items].filter(x => F(x.id).n).sort((a, b) => F(a.id).c / F(a.id).n - F(b.id).c / F(b.id).n);
  const days = Object.values(my.days), answers = days.reduce((s, d) => s + d.n, 0), kept = Object.values(my.facts).filter(f => f.kept).length;
  const stat = (n, l) => h('div', null, h('b', null, n), h('span', null, l));
  const msg = h('p', { role: 'status', class: 'status' });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { try { const p = readBackup(await e.target.files[0].text()); db.profiles.push(p); persist(); msg.textContent = `Added ${p.name} from the backup.`; } catch (err) { msg.textContent = err.message; } e.target.value = ''; } });
  const del = h('input', { type: 'text', 'aria-label': 'Type the name to delete', placeholder: `Type ${me.name} to delete`, autocomplete: 'off', oninput: () => { delB.disabled = del.value.trim().toLowerCase() !== me.name.trim().toLowerCase(); } });
  const delB = h('button', { class: 'btn small danger', disabled: true, onclick: () => { db.profiles = db.profiles.filter(p => p !== me); persist(); people(); } }, 'Delete');
  const which = h('div', { class: 'seg' }, PLACES.map(id => h('button', { type: 'button', 'aria-pressed': String(id === pack.id), onclick: () => { setPlace(id); persist(); saveOffline(); grownups(); } }, packs[id].words.place)));
  show('grown', topbar('For grown-ups', back), which, h('div', { class: 'cols' },
    h('section', { class: 'card' }, h('h2', null, me.name + "'s settings"), h('span', { class: 'lab' }, 'Badge'), badgePicker(me.badge, b => { me.badge = b; persist(); A.fx('tap'); }), toggle('voice', 'Voice', 'Says each question. Speaker buttons still work when off.'), voicePick, toggle('sounds', 'Sound effects', 'Chimes for right answers'), toggle('reads', 'Reads on their own', 'Off: shorter rounds, every screen is read aloud'),
      h('div', { class: 'two' }, h('label', null, `Goal: ${pack.many}`, h('input', { type: 'number', min: 1, max: 200, value: my.goal.n, onchange: e => { my.goal.n = Math.max(1, Math.min(200, +e.target.value || 50)); e.target.value = my.goal.n; persist(); } })), h('label', null, 'By', h('input', { type: 'date', value: my.goal.by, onchange: e => { if (e.target.value) { my.goal.by = e.target.value; persist(); } } }))),
      my.goal.n > pack.items.length ? h('p', { class: 'small' }, `The ${W('place').toLowerCase()} has ${pack.items.length} ${pack.many} so far.`) : null),
    h('section', { class: 'card' }, h('h2', null, W('place') + ' progress'), h('div', { class: 'stats' }, stat(pc.have, W('done')), stat(kept, 'remembered later'), stat(answers, 'answers'), stat(days.length, days.length === 1 ? 'day played' : 'days played')),
      h('h3', null, 'Mixes up most'), mx.length ? h('ul', { class: 'mix' }, mx.map(m => h('li', null, h('span', null, `${cap(item(m.a).name)} and ${item(m.b).name}`), h('button', { class: 'btn small', onclick: () => twins([m.a, m.b]) }, 'Practice')))) : h('p', { class: 'small' }, 'No mix-ups yet.')),
    h('section', { class: 'card wide' }, h('h2', null, `Every ${pack.one}, hardest first`), rows.length ? h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, [cap(pack.one), 'Stage', 'First tries right', 'Next review'].map(t => h('th', null, t)))), h('tbody', null, rows.map(x => { const f = F(x.id); return h('tr', null, h('td', null, cap(x.name)), h('td', null, pack.words.stages[E.stage(f)]), h('td', null, `${f.c} of ${f.n}`), h('td', null, !f.bloomed || f.due <= now() ? 'Now' : new Date(f.due).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))); })))) : h('p', { class: 'small' }, 'Play a round and results show up here.')),
    h('section', { class: 'card wide' }, h('h2', null, 'Move or remove'), h('p', { class: 'small' }, 'Progress lives only in this browser. Save a backup to keep it safe or move it to another device.'), h('div', { class: 'row left' }, h('button', { class: 'btn small', onclick: () => { const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'nature-trainer', version: VERSION, saved: new Date().toISOString(), profile: me })], { type: 'application/json' })); h('a', { href: u, download: `nature-trainer-${me.name.replace(/\W+/g, '-').toLowerCase()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } }, 'Save a backup'), h('button', { class: 'btn small', onclick: () => file.click() }, 'Open a backup'), file), msg, h('div', { class: 'row left' }, del, delB),
      h('p', { class: 'small' }, h('span', { id: 'offline' }, offlineText), ` · Version ${VERSION} · `, h('a', { href: 'credits.html' }, 'Credits')))), aboutLink(grownups));
}

// ---- about, for families. Back returns to the link that opened it.
const aboutLink = from => h('button', { class: 'textlink', onclick: () => about(from) }, 'About this game');
function about(from) {
  back = () => { from(); const l = app.querySelector('.textlink'); l.focus(); l.scrollIntoView({ block: 'center' }); };
  const part = (title, ...body) => h('section', { class: 'card' }, h('h2', null, title), ...body), p = (...t) => h('p', null, ...t);
  show('about', topbar('About Nature Trainer', back),
    p('Nature Trainer helps kids learn to recognize the real plants and animals around them. It is free, with no ads and no accounts.'),
    part('What kids learn', p(`In the garden, ${packs.flowers.items.length} flowers, from popular garden plants to a few wildflowers. In the herp house, ${packs.herps.items.length} snakes, frogs, turtles, lizards, salamanders and crocodiles. (A herp is a reptile or an amphibian.) Most can be found in the Southeast US. A few from farther away are there because they look so much like ours. In the aviary, ${packs.birds.items.length} birds, from backyard songbirds to hawks, owls and ducks.`),
      p('Each one has many photos, so kids learn the real thing and not one picture. There are four games, and anything that gets mixed up comes back for more practice.'),
      p('Questions are read aloud, so kids who can\'t read yet can play too. The Field Guide tells how to spot each one and how it differs from its lookalikes.')),
    part('For grown-ups', p('Pick a player and a place, then tap the gear at the top. You can change the voice, sounds, reading level and goals, and see what your child knows well. Each place has its own goal.'),
      p('This is a game, not a safety guide. Please don\'t use it to decide which plants are safe to eat or which animals are safe to touch. Venomous snakes are marked in the Field Guide, but the rule for every snake is the same: stop, step back, and tell a grown-up.')),
    part('Privacy', p('Names and progress are saved only in this browser, on this device. They are never sent anywhere.')),
    part('The project', p('You can see how the game is made on GitHub, a website where people share computer code. The page there starts with a list of files; scroll down to read about the game. You don\'t need an account to look.'),
      h('a', { class: 'btn', href: 'https://github.com/turtlemonvh/nature-trainer', target: '_blank', rel: 'noopener' }, 'See the project on GitHub ↗'),
      p('The photos and voice come from people who share their work. ', h('a', { href: 'credits.html' }, 'See the credits'))));
}

// ---- offline copy, fetched quietly once the first screen is up. The garden is always saved; any other place
// is saved once somebody on this device has opened it.
let offlineText = 'Getting ready to work offline', saving = null, more = false;
const opened = id => id === 'flowers' || db.profiles.some(p => p.places[id]);
const kept = new Set();
function saveOffline() { if (saving) { more = true; return; } saving = goOffline().finally(() => { saving = null; if (more) { more = false; saveOffline(); } }); }
async function goOffline() {
  const set = t => { offlineText = t; const e = document.getElementById('offline'); if (e) e.textContent = t; };
  if (!('serviceWorker' in navigator)) return set('Offline play is not available in this browser');
  const places = PLACES.filter(id => opened(id) && !kept.has(id)); if (!places.length) return;
  set('Saving for offline: 0%');
  try {
    await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), wait(4000)]);
    const code = ['./', 'css/style.css', ...['main', 'engine', 'audio', 'store', 'cartoon', 'herps', 'birds', 'places', 'maps', 'blooms'].map(f => `js/${f}.js`), 'manifest.webmanifest', 'credits.html', 'audio/index.json', 'icons/icon.svg',
      ...PLACES.flatMap(id => ['pack.json', 'photos.json', 'audio/index.json', packs[id].homes ? 'homes.json' : 'blooms.json'].map(f => packs[id].base + f)), ...['Grandstander-700', 'AtkinsonHyperlegible-400', 'AtkinsonHyperlegible-700'].map(f => `fonts/${f}.woff2`), ...A.urls('ui')];
    const all = [...(kept.size ? [] : [...code, ...PLACES.map(id => A.url(id + '.place'))]), ...places.flatMap(id => [...A.urls(id), ...Object.values(packs[id].photos).flat().map(p => packs[id].base + p.file)])], total = all.length; let n = 0;
    // Four at a time. A file that fails goes round again, after a longer and longer wait: the site limits how much one
    // home can download at once (error 429), so when it says that, everything stops until the wait is over.
    let slow = false;
    const get = async u => { if (slow) return false; try { const r = await fetch(u); if (r.status === 429) slow = true; if (!r.ok) return false; await r.arrayBuffer(); return true; } catch { return false; } };
    let work = all;
    for (const pause of [0, 2, 5, 60, 120, 300, 600]) {
      if (!work.length || (pause > 5 && !slow)) break;
      if (pause > 5) set(`Saving for offline: ${Math.round(n / total * 100)}%. Taking a short break, then it carries on.`);
      await wait(pause * 1000); slow = false;
      const again = []; await Promise.all(Array.from({ length: 4 }, async () => { for (let u; (u = work.shift());) { if (!await get(u)) again.push(u); else if (++n % 20 === 0) set(`Saving for offline: ${Math.round(n / total * 100)}%`); } })); work = again;
    }
    if (!work.length) places.forEach(id => kept.add(id));
    set(work.length ? 'Some pictures are not saved for offline yet' : 'Ready to play offline');
    navigator.storage?.persist?.();
  } catch { set('Offline play could not be set up'); }
}

addEventListener('keydown', e => { if (/^[1-6]$/.test(e.key) && !/INPUT/.test(document.activeElement?.tagName)) app.querySelectorAll('.quiz .pic, .quiz .word, .sort .bin')[e.key - 1]?.click(); });
addEventListener('visibilitychange', () => { if (document.hidden) A.stop(); });

(async () => {
  try {
    const json = f => fetch(f).then(r => r.json());
    await Promise.all([A.loadIndex('ui.', 'audio/', 'ui'), ...PLACES.map(async id => {
      const base = `packs/${id}/`, [p, photos, extra] = await Promise.all([json(base + 'pack.json'), json(base + 'photos.json'), json(base + (id === 'flowers' ? 'blooms.json' : 'homes.json')), A.loadIndex('', base + 'audio/', id)]);
      packs[id] = { ...p, base, photos, [id === 'flowers' ? 'blooms' : 'homes']: extra, byId: Object.fromEntries(p.items.map(x => [x.id, x])) };
    })]);
    people(); setTimeout(saveOffline, 1500);
  } catch (e) { console.error(e); app.replaceChildren(h('div', { class: 'card center' }, h('h1', null, "The game didn't load"), h('p', null, 'Check the internet connection, then try again.'), h('button', { class: 'btn', onclick: () => location.reload() }, 'Try again'))); }
})();
