// Offline support. Code is network first, so a new version shows as soon as the device is online.
// Photos and voice clips have names that change with their content, so they are cache first.
// Other games share this site: only ever touch caches that start with our own prefix.
const CODE = 'nature-trainer-code-v1', MEDIA = 'nature-trainer-media-v1';
const isMedia = u => /\.(webp|mp3|woff2)$/.test(u.pathname);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('nature-trainer-') && k !== CODE && k !== MEDIA).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(isMedia(u) ? media(e.request) : code(e.request));
});
async function media(req) {
  const c = await caches.open(MEDIA), hit = await c.match(req.url);
  if (hit) return hit;
  const res = await fetch(req.url); // whole file, even if the player asked for a range
  if (res.status === 200) c.put(req.url, res.clone());
  return res;
}
async function code(req) {
  const c = await caches.open(CODE);
  try { const res = await fetch(req, { cache: 'no-cache' }); if (res.ok) c.put(req, res.clone()); return res; }
  catch { return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && await c.match('./')) || Response.error(); }
}
