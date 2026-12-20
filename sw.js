"use strict";

const scope = self.registration.scope;
const cachePrefix = `kaimono-shell:${scope}:`;
const cacheName = `${cachePrefix}1`;
const home = new URL("./", scope).href;
const index = new URL("index.html", scope).href;
const files = new Set([
  "index.html",
  "app.js",
  "style.css",
  "manifest.webmanifest",
  "assets/zen-maru-gothic.woff",
  "assets/icon-192.png",
  "assets/icon-512.png",
].map((path) => new URL(path, scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...files].map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  url.search = "";
  const isHome = request.mode === "navigate" && (url.href === home || url.href === index);
  if (!isHome && !files.has(request.url)) return;

  event.respondWith((async () => {
    const key = isHome ? index : request.url;
    const cache = await caches.open(cacheName);
    let response;
    try {
      response = await fetch(request);
    } catch {
      return (await cache.match(key)) || Response.error();
    }

    if (response.ok && !response.redirected) {
      try {
        await cache.put(key, response.clone());
      } catch {
        // A full cache should not prevent online use.
      }
    }
    return response;
  })());
});
