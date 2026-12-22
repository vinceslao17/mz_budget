// MZ Budget: payment notifications. Loaded by the generated service worker.
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'MZ Budget', {
      body: data.body,
      tag: data.tag,
      icon: '/android-chrome-192x192.png',
      data: { url: data.url || '/pending' },
    }),
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async windows => {
        const open = windows[0];
        if (!open) return self.clients.openWindow(url);
        await open.focus();
        return open.navigate(url);
      }),
  );
});
