// Network-only: never cache accounts, listings, messages or authentication responses.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
 if(event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
 event.respondWith(fetch(event.request).catch(() => new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MERK offline</title><body style="background:#101820;color:white;font:18px Arial,Helvetica,sans-serif;padding:32px"><h1>MERK.</h1><p>You are offline. Reconnect to browse or message sellers.</p><button onclick="location.reload()">Try again</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'},status:503})));
});
