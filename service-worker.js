/* TOEIC All-in-One service worker.
   Caches only the app's own files (code, styles, icons, built-in lesson data) and Google Fonts.
   It never caches or reads your study data: that lives in IndexedDB and is untouched by updates. */
"use strict";
const VERSION = "1.8.0-curriculum1";
const APP_CACHE = "toeic-aio-app-" + VERSION;
const FONT_CACHE = "toeic-aio-fonts-v1";
const ASSETS = [
   "./",
   "assets/data/bank.json",
   "assets/data/grammar.json",
   "assets/data/ipa.json",
   "assets/data/listening.json",
   "assets/data/oxford.json",
   "assets/data/reading.json",
   "assets/data/vocab.json",
   "css/style.css",
   "icons/apple-touch-icon.png",
   "icons/favicon-32.png",
   "icons/icon-192.png",
   "icons/icon-512.png",
   "icons/icon-maskable-512.png",
   "index.html",
   "js/ai.js",
   "js/backup.js",
   "js/cards.js",
   "js/config.js",
   "js/core.js",
   "js/curriculum.js",
   "js/extra.js",
   "js/loop.js",
   "js/oxford.js",
   "js/pages.js",
   "js/script.js",
   "js/sync-ui.js",
   "js/sync.js",
   "js/test.js",
   "manifest.json",
   "offline.html"
  ];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" })))));
  /* no skipWaiting here: the new version waits until the person taps "อัปเดตเลย" */
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("toeic-aio-app-") && k !== APP_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  const d = event.data || {};
  if (d.type === "SKIP_WAITING") self.skipWaiting();
  if (d.type === "VERSION" && event.ports[0]) event.ports[0].postMessage({ version: VERSION });
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith((async () => {
      const cache = await caches.open(FONT_CACHE), hit = await cache.match(req);
      const net = fetch(req).then(res => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || new Response("", { status: 504 });
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    /* app shell: the cached index.html matches the cached scripts of the same version */
    event.respondWith((async () => {
      const cache = await caches.open(APP_CACHE);
      return (await cache.match("./")) || (await cache.match("index.html")) || fetch(req).catch(async () => (await cache.match("offline.html")) || Response.error());
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(APP_CACHE), hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch (e) { return new Response("", { status: 504, statusText: "offline" }); }
  })());
});
