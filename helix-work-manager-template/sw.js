const CACHE_NAME = "helix-core-v1";
const ASSETS = [
    "/",
    "/index.html",
    "/css/variables.css",
    "/css/styles.css",
    "/css/responsive.css",
    "/js/db.js",
    "/js/utils.js",
    "/js/router.js",
    "/js/app.js",
    "/manifest.json",
    "https://unpkg.com/lucide@latest"
];

self.addEventListener("install", (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
    );
});

self.addEventListener("fetch", (e) => {
    e.respondWith(
        caches.match(e.request).then(res => res || fetch(e.request))
    );
});