/* Beauty by Denize — paziņojumi admin panelim (jaunas rezervācijas).
   Tikai push paziņojumi un sarkanais skaitlis uz ikonas; lapas netiek kešotas. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || 'Jauna rezervācija', {
    body: d.body || '', icon: '/assets/app/icon-192.png', badge: '/assets/app/icon-192.png',
    tag: d.tag || 'rezervacija', renotify: true, data: { url: d.url || '/admin.html' }
  })];
  if (d.badge && self.navigator && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.badge).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data || {}).url || '/admin.html', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((x) => x.url.indexOf('/admin') >= 0);
    if (w) return w.focus().then((f) => (f && f.navigate ? f.navigate(url) : f));
    return self.clients.openWindow(url);
  }));
});
