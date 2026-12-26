import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4500);
  const base = "http://127.0.0.1:4190/toutdoux/";
  const api = "https://cuijydfvrsymtrjnuejh.supabase.co/auth/v1/";
  let enabled = false;
  await p.route(api + "settings", (r) =>
    r.fulfill({ json: { external: { google: enabled } } }),
  );
  await p.route(api + "authorize**", (r) => r.fulfill({ body: "Mock Google" }));
  await p.goto(base + "?error=access_denied");
  await p.waitForSelector("article");
  assert.equal(p.url(), base);
  assert.equal(
    await p.evaluate(async () => (await navigator.serviceWorker.ready).scope),
    base,
  );
  assert.equal(
    await p.evaluate(
      async () => (await (await fetch("./manifest.json")).json()).name,
    ),
    "Tout Doux",
  );
  await p.locator(".mast [data-act=account]").click();
  const google = p.getByText("Continue with Google");
  await p.screenshot({ path: "/tmp/td-login.png" });
  await google.click();
  await p
    .getByText(/hasn’t been enabled/)
    .first()
    .waitFor();
  enabled = true;
  await google.click();
  await p.waitForURL(api + "authorize**");
  const params = new URL(p.url()).searchParams;
  assert.equal(params.get("provider"), "google");
  assert.equal(params.get("redirect_to"), base);
  assert.ok(params.get("code_challenge"));
  let exchanged = false;
  await p.route(api + "token**", (r) => {
    const d = r.request().postDataJSON();
    exchanged = d.auth_code === "test" && !!d.code_verifier;
    return r.fulfill({ status: 400, json: { error: "invalid_grant" } });
  });
  await p.goto(base + "?code=test");
  await p.waitForSelector("article");
  assert.ok(exchanged);
  assert.equal(p.url(), base);
  console.log("OAuth initiation, callback handling and Pages paths passed");
} finally {
  await browser.close();
}
