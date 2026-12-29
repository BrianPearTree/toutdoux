const key = "toutdoux-87e513d104af",
  files = [
    "./",
    "index.html",
    "style.css?v=87e513d104af",
    "app.js?v=87e513d104af",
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

self.onpush = (event) => {
  const day = event.data?.json()?.day;
  event.waitUntil(
    self.registration.showNotification("Tout Doux", {
      body: "Time to check today’s meal plan.",
      tag: "meal-" + day,
      icon: "gaston.svg",
    }),
  );
};
self.onnotificationclick = (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({ type: "window" });
      const page = pages.find((p) => p.url.startsWith(self.registration.scope));
      return page
        ? page.focus()
        : self.clients.openWindow(self.registration.scope);
    })(),
  );
};
