/* NRV service worker — v180
   بيخزّن ملفات التطبيق الثابتة بس. أي طلب API أو Supabase أو أصل خارجي بيمشي على الشبكة ومش بيتخزن خالص. */
const C = 'nrv-v31-180';
const A = ['./','index.html','fonts/fonts.css?v=180','style.css?v=180','tokens.css?v=180','design.css?v=180','ds.css?v=180','sb.js?v=180','i18n.js?v=180','foods.js?v=180','exlib-data.js?v=180','exlib-more.js?v=180','exlib-more2.js?v=180','shell.js?v=180','assets.js?v=180','energy.js?v=180','inbody_adjust.js?v=180','assets-manifest.json','manifest.webmanifest','icon-192.png','icon-512.png'];
const STATIC_RE = /\.(?:css|js|json|webmanifest|png|svg|webp|woff2|html)$/i;
const allowed = u => {
  const url = new URL(u, self.location.origin);
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/api/')) return false;
  if (url.pathname === '/' || url.pathname === '/index.html') return true;
  return STATIC_RE.test(url.pathname);
};
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(A.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)));
    const c = await caches.open(C);
    const reqs = await c.keys();
    await Promise.all(reqs.filter(r => !allowed(r.url)).map(r => c.delete(r)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (!allowed(req.url)) return;
  e.respondWith(fetch(req).then(r => {
    if (r && r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)).catch(() => {}); }
    return r;
  }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
});
