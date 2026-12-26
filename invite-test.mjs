import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const base = "http://127.0.0.1:4190/toutdoux/",
  token = crypto.randomUUID(),
  url = base + "#invite=" + token;
let invites = [],
  joined = false;
try {
  for (const owner of [true, false]) {
    const p = await browser.newPage({ viewport: { width: 375, height: 800 } });
    p.setDefaultTimeout(5000);
    p.on("pageerror", console.error);
    await p.addInitScript((owner) => {
      Object.defineProperty(navigator, "share", {
        value: async (d) => (window.shared = d),
      });
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (d) => (window.copied = d) },
      });
      if (owner || location.search.includes("code="))
        localStorage.setItem(
          "sb-cuijydfvrsymtrjnuejh-auth-token",
          JSON.stringify({
            access_token: "fake",
            refresh_token: "fake",
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: { id: owner ? "host" : "guest" },
          }),
        );
    }, owner);
    await p.route("https://cuijydfvrsymtrjnuejh.supabase.co/**", async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname,
        method = req.method();
      let json = [];
      if (path.endsWith("td_members"))
        json =
          owner || joined
            ? [{ id: owner ? "host" : "guest", home: "host", name: "Brian" }]
            : [];
      if (path.endsWith("td_invites")) {
        if (method === "POST")
          invites = [
            { token, expires: new Date(Date.now() + 604800000).toISOString() },
          ];
        if (method === "DELETE") invites = [];
        json = method === "POST" ? invites[0] : invites;
      }
      if (path.endsWith("td_join")) {
        assert.equal(req.postDataJSON().invitation, token);
        joined = true;
      }
      if (path.endsWith("settings")) json = { external: { google: true } };
      if (path.endsWith("authorize")) return r.fulfill({ body: "Google" });
      if (path.endsWith("token"))
        json = {
          access_token: "fake",
          refresh_token: "fake",
          expires_in: 3600,
          user: { id: "guest" },
        };
      await r.fulfill({ json });
    });
    const click = (a) =>
      p
        .locator('[data-act="' + a + '"]:visible')
        .first()
        .click();
    await p.goto(owner ? base : url);
    if (owner) {
      await p.getByText("Synced", { exact: true }).last().waitFor();
      await p.getByRole("button", { name: "Invitations", exact: true }).click();
      await click("invite");
      await p.locator(".invite").waitFor();
      assert.equal(
        await p.evaluate(
          () =>
            document.querySelector("dialog").scrollWidth <=
            document.querySelector("dialog").clientWidth,
        ),
        true,
      );
      await p.goto(base+"invitations.html")
      await p.locator("dialog .invite").waitFor()
      await click("copy-link");
      assert.equal(await p.evaluate(() => window.copied), url);
      assert.ok(
        new URL(await p.locator(".invite a").getAttribute("href")).searchParams
          .get("body")
          .includes(url),
      );
      await click("copy-code");
      assert.equal(await p.evaluate(() => window.copied), token);
      await click("share");
      assert.equal(await p.evaluate(() => window.shared.url), url);
      await click("close");
      await click("menu");
      await click("account");
      p.once("dialog", (d) => d.accept());
      await click("revoke");
      await p.getByText("No pending invitations.").waitFor();
    } else {
      await click("google");
      await p.waitForURL("**/authorize**");
      assert.ok(!p.url().includes(token));
      await p.goto(base + "?code=mock");
      const input = p.locator("[name=invitation]");
      await input.waitFor();
      assert.equal(await input.inputValue(), token);
      await p.fill("[name=nickname]", "Guest");
      await p.locator("footer .primary").click();
      await p.waitForFunction(
        () => !sessionStorage.getItem("td:pending-invitation"),
      );
      assert.ok(joined);
    }
  }
  console.log("Invitation workflows passed");
} finally {
  await browser.close();
}
