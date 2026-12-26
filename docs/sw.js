const key = "toutdoux-5",
  files = [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "gaston.svg",
    "manifest.json",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll(
          files.map(
            (f) => new Request(new URL(f, self.location), { cache: "reload" }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (files.some((f) => new URL(f, self.location).href === e.request.url))
    e.respondWith(
      caches
        .open(key)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
};
