/* RP Management: keeps the app opening with no signal or a weak one. Network first, saved copy as the fallback. */
const CACHE = 'rp-mgmt-202612111900';
const SHELL = ['./', 'index.html', 'app.js', 'catalog.js', 'content.js', 'assets.js', 'jspdf.umd.min.js', 'supabase.umd.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'rp-badge').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* Fresh files when the signal is good, the saved copy when it is not. A weak signal can leave a request hanging for half a minute,
   so after 3 seconds the page opens from the saved copy instead of a blank screen, and the fresh file is still saved for next time.
   Once the page itself has come from the saved copy, its scripts do too, so one opening never mixes two versions. */
let NAV_SAVED = 0;
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const nav = r.mode === 'navigate';
  /* no-cache: always ask the server whether a file changed, so a new version shows up on the next open. */
  const fresh = nav ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' });
  const saved = () => caches.match(r, { ignoreSearch: true }).then(m => m || (nav ? caches.match('index.html') : undefined));
  const net = fetch(fresh).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  });
  let usedSaved = false;
  const fromSaved = m => { if (m) { usedSaved = true; if (nav) NAV_SAVED = Date.now(); } return m; };
  const orSaved = net.then(res => { if (nav && !usedSaved) NAV_SAVED = 0; return res; }).catch(() => saved().then(m => fromSaved(m) || Response.error()));
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  /* Scripts and pictures for a page that opened from the saved copy in the last minute: saved copy first. */
  const quick = !nav && Date.now() - NAV_SAVED < 60000;
  const slow = (quick ? saved() : wait(3000).then(saved)).then(m => fromSaved(m) || orSaved);
  e.respondWith(Promise.race([quick ? slow : orSaved, slow]));
  e.waitUntil(net.then(() => {}, () => {}));
});
/* The app icon number. The app sets the true count each time it opens; while it is closed, a new task or new request notification adds one. */
function bumpBadge(d) {
  const tag = String(d.tag || ''), fresh = tag.startsWith('req-') || (tag.startsWith('todo-') && /^New task/.test(d.title || ''));   // a new request or a new task, not reminders or summaries
  if (!self.navigator.setAppBadge || !fresh) return Promise.resolve();
  return caches.open('rp-badge').then(c => c.match('badge-count').then(r => (r ? r.text() : '0')).then(t => {
    const n = (parseInt(t, 10) || 0) + 1;
    return c.put('badge-count', new Response(String(n))).then(() => self.navigator.setAppBadge(n));
  })).catch(() => {});
}
/* Phone notifications sent by the notify function on Supabase. */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'RP Management', { body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || './index.html' } }),
    bumpBadge(d)
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './index.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) return w.focus().then(c => (c && c.navigate ? c.navigate(url) : c)).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
