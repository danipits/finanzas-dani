/* Service worker: la app abre sin conexión.
   - Archivos de la app: primero la red (para recibir actualizaciones) y, sin conexión, la copia guardada.
   - Las peticiones a Supabase no se guardan nunca: tus datos no se quedan en esta caché. */
const CACHE = 'finanzas-v3';
const SHELL = ['./', 'index.html', 'styles.css', 'extras.js', 'plus.js', 'privacidad.html', 'app.js', 'config.js', 'vendor/supabase.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'assets/fonts/plus-jakarta-sans-latin-500-normal.woff2', 'assets/fonts/plus-jakarta-sans-latin-600-normal.woff2',
  'assets/fonts/plus-jakarta-sans-latin-700-normal.woff2', 'assets/fonts/plus-jakarta-sans-latin-800-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
/* avisos en el móvil: el mensaje llega cifrado y no lleva importes */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { }
  e.waitUntil(self.registration.showNotification(d.t || 'Finanzas', { body: d.b || 'Tienes un aviso nuevo', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'finanzas' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
