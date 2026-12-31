/* NRV service worker — v178
   بيخزّن ملفات التطبيق الثابتة بس. أي طلب API أو Supabase أو أصل خارجي بيمشي على الشبكة ومش بيتخزن خالص. */
const C = 'nrv-v31-180';
const A = ['./','index.html','style.css?v=180','tokens.css?v=180','design.css?v=180','ds.css?v=180','theme.css','sb.js','i18n.js','foods.js','exlib-data.js','exlib-more.js','exlib-more2.js','shell.js','assets.js','energy.js','inbody_adjust.js','assets-manifest.json','manifest.webmanifest','icon-192.png','icon-512.png'];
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
