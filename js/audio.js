// The voice: either recorded clips, played one after another through a single element (phones allow
// that once a tap has started it), or the browser's own speech. Sound effects use Web Audio.
const el = new Audio(), synth = window.speechSynthesis; let queue = [], ctx, onIdle, token = 0, utter, guard;
export const on = { voice: true, sounds: true, device: false, name: '' }; // device: use browser speech
const clips = {}; // key -> { url, text, set }
export async function loadIndex(prefix, base, set) { const r = await fetch(base + 'index.json'); for (const [k, [f, text]] of Object.entries(await r.json())) clips[prefix + k] = { url: base + f, text, set }; }
export const urls = set => Object.values(clips).filter(c => c.set === set).map(c => c.url);
export const has = key => key in clips;
export const url = key => clips[key].url;

export const canSpeak = () => !!synth && typeof SpeechSynthesisUtterance === 'function';
// English voices, those stored on the device first: they also work offline.
export const voices = () => canSpeak() ? synth.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => (b.localService - a.localService) || (/US/i.test(b.lang) - /US/i.test(a.lang)) || a.name.localeCompare(b.name)) : [];
export const onVoices = f => { if (canSpeak()) synth.addEventListener?.('voiceschanged', f); };

function next(t) {
  if (t !== token) return;
  clearTimeout(guard);
  const c = queue.shift();
  if (!c) { const f = onIdle; onIdle = null; document.body.classList.remove('speaking'); f && f(); return; }
  document.body.classList.add('speaking');
  if (on.device && canSpeak()) speak(c, t); else playClip(c, t);
}
function playClip(c, t) {
  let failed = false; const fail = () => { if (failed) return; failed = true; canSpeak() ? speak(c, t) : next(t); };
  el.onended = () => next(t); el.onerror = fail; el.src = c.url;
  const p = el.play(); if (p) p.catch(e => { if (e.name !== 'AbortError' && t === token) fail(); });
}
function speak(c, t) {
  if (t !== token) return;
  utter = new SpeechSynthesisUtterance(c.text); // kept in a variable: some browsers drop it mid-sentence otherwise
  const v = voices().find(v => v.voiceURI === on.name) || voices()[0]; if (v) utter.voice = v;
  utter.lang = v ? v.lang : 'en-US'; utter.rate = .9;
  let over = false; const end = () => { if (!over) { over = true; next(t); } };
  utter.onend = utter.onerror = end; guard = setTimeout(end, 2500 + c.text.length * 110); // some browsers never report the end
  synth.speak(utter);
}
// say('ui.find', 'rose.name0'): replaces anything still being said. Resolves when finished.
// force: a speaker button was tapped, so speak even if the voice is off.
export function say(keys, force = false) {
  stop(); const t = token;
  if (!on.voice && !force) return Promise.resolve();
  queue = [keys].flat().map(k => clips[k]).filter(Boolean);
  return new Promise(res => { onIdle = res; next(t); });
}
export function stop() { token++; queue = []; clearTimeout(guard); el.pause(); if (canSpeak() && (synth.speaking || synth.pending)) synth.cancel(); document.body.classList.remove('speaking'); const f = onIdle; onIdle = null; f && f(); }

export function unlock() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no effects */ }
}
function tone(freq, at, len, type = 'triangle', vol = .14, to) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
}
const FX = {
  yes: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .28)),
  miss: () => { tone(330, 0, .2, 'sine', .12, 262); },
  tap: () => tone(700, 0, .06, 'sine', .07),
  bloom: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * .09, .5, 'triangle', .12)),
  flutter: () => [1568, 1760, 1568, 2093].forEach((f, i) => tone(f, i * .08, .2, 'sine', .09)),
};
export function fx(name) { if (on.sounds && ctx) try { FX[name](); } catch { /* ignore */ } }
