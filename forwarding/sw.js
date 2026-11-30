// Word Castle moved to learningfolk.com/reading/word-castle/. This replaces the old offline worker:
// it clears only this app's old caches, removes itself, and reloads open pages so they reach the move page.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.includes('/wordcastle/')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
