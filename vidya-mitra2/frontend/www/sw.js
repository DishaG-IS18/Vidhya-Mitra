// Service worker: app shell works offline; downloaded files are served from cache (with video seek support)
const V = 'vm-shell-v1';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'style.css', 'manifest.json', 'icon-192.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'files').map(k => caches.delete(k))))
    .then(() => clients.claim())));

async function ranged(req, res) {
  const b = await res.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range'));
  const s = +m[1], e = m[2] ? +m[2] : b.byteLength - 1;
  return new Response(b.slice(s, e + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
    'Content-Range': `bytes ${s}-${e}/${b.byteLength}`, 'Content-Length': e - s + 1 } });
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.pathname.startsWith('/uploads/')) {
    e.respondWith(caches.open('files').then(async c => {
      const hit = await c.match(r.url);
      if (!hit) return fetch(r);
      return r.headers.has('range') ? ranged(r, hit) : hit;
    }));
    return;
  }
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // cache-first (fast on slow networks) + background refresh
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit || caches.match('index.html'));
    return hit || net;
  }));
});
