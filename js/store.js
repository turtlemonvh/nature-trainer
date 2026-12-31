// Profiles and progress live in this browser only. Nothing is sent anywhere.
const KEY = 'naturetrainer.v1';
const blank = () => ({ v: 1, profiles: [] });
export function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.profiles)) return { ...blank(), ...d, profiles: d.profiles.map(fill) }; } catch { /* blocked or corrupt: start fresh */ }
  return blank();
}
export function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } }
const defaults = () => ({ facts: {}, mix: {}, days: {}, voice: true, sounds: true, device: false, voiceName: '', reads: true, goal: { n: 50, by: '2027-03-31' }, places: {}, played: {} });
// Flower progress sits on the profile itself, where it has been since the first version. Every other place keeps
// its own beside it in places[id], in the same shape, so nothing old ever has to move.
const start = () => ({ facts: {}, mix: {}, days: {}, goal: { n: 50, by: '2027-06-30' } });
export const peek = (p, id) => id === 'flowers' ? p : { ...start(), ...p.places[id] };
export const progress = (p, id) => id === 'flowers' ? p : (p.places[id] = Object.assign(p.places[id] || {}, peek(p, id))); // opens the place
// Places in the order they were last played, newest first. Places never played keep their usual order, after those.
export const byPlayed = (p, ids) => ids.map((id, i) => [id, p.played[id] || 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
const fill = p => ({ ...defaults(), ...p, places: { ...p.places }, played: { ...p.played } });
export const newProfile = (name, badge, reads) => ({ ...defaults(), id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, badge, reads });
// A saved copy from another device. Throws with a plain message if it is not one.
export function readBackup(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('That file is not a Nature Trainer backup.'); }
  const p = d && d.app === 'nature-trainer' && d.profile;
  if (!p || typeof p.name !== 'string' || typeof p.facts !== 'object') throw new Error('That file is not a Nature Trainer backup.');
  return { ...fill(p), id: newProfile('', '', true).id };
}
