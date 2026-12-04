self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL('/#planejar', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients => {
    const page = clients.find(client => new URL(client.url).origin === self.location.origin);
    if (page) {
      await page.navigate(url);
      return page.focus();
    }
    return self.clients.openWindow(url);
  }));
});
