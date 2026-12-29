// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// "Service worker": un ayudante que guarda una copia de la app en el teléfono para
// que abra sin internet. No guarda tus comidas; de eso se encarga Firebase.
// GitHub cambia "dev" por un número nuevo en cada publicación (.github/workflows/web.yml).
// Así el teléfono sabe que hay otra versión y la app ofrece actualizarse.
// Si agregas un archivo a la app, ponlo también en FILES.
// ==============================================================================
const VERSION = "dev";
const CACHE = "gymnam-web-" + VERSION;
const FILES = ["./", "css/styles.css", "manifest.webmanifest", "data/foods.csv",
  "js/app.js", "js/backup.js", "js/calc.js", "js/cloud.js", "js/config.js", "js/foods.js", "js/i18n.js", "js/store.js",
  "vendor/firebase-app.js", "vendor/firebase-auth.js", "vendor/firebase-firestore.js",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))));
// Al activarse borra solo SUS copias viejas (otras páginas tuyas comparten la dirección github.io).
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("gymnam-web-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", (e) => { if (e.data === "update") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return; // Firebase va directo
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    return (await c.match(r.mode === "navigate" ? "./" : r, { ignoreSearch: true })) ?? fetch(r);
  })());
});
