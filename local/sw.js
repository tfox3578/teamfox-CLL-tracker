/* Field Tracker local mode: serves uploaded files at /_blob/<id> from IndexedDB,
   the same address the Claude build uses, so the app code doesn't change. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const getBlob = id => new Promise((res, rej) => {
  const r = indexedDB.open('ft-local', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs') };
  r.onerror = () => rej(r.error);
  r.onsuccess = () => { const g = r.result.transaction('blobs').objectStore('blobs').get(id); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error) };
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const i = u.pathname.indexOf('/_blob/');
  if (u.origin !== location.origin || i < 0) return;
  const id = decodeURIComponent(u.pathname.slice(i + 7));
  e.respondWith(getBlob(id).then(b => b ? new Response(b, { headers: { 'Content-Type': b.type || 'application/octet-stream' } }) : new Response('Not found', { status: 404 })));
});
