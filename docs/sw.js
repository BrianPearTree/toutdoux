const key = "toutdoux-4",
  files = [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "gaston.svg",
    "manifest.json",
  ];
self.oninstall = (e) =>
  e.waitUntil(caches.open(key).then((c) => c.addAll(files)));
self.onfetch = (e) => {
  if (files.some((f) => new URL(f, self.location).href === e.request.url))
    e.respondWith(
      caches
        .open(key)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
};
