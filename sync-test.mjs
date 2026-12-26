import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const home = crypto.randomUUID(),
  base = "http://127.0.0.1:4190/toutdoux/";
const tables = {
  td_tasks: [
    {
      id: crypto.randomUUID(),
      owner: home,
      home,
      personal: false,
      body: { title: "Legacy", cat: "Home" },
    },
  ],
  td_planner: [],
  td_ranks: [],
};
try {
  for (const uid of [home, crypto.randomUUID()]) {
    const p = await browser.newPage();
    p.setDefaultTimeout(4500);
    p.on("pageerror", console.error);
    await p.addInitScript(
      (uid) =>
        localStorage.setItem(
          "sb-cuijydfvrsymtrjnuejh-auth-token",
          JSON.stringify({
            access_token: "fake",
            refresh_token: "fake",
            expires_at: Date.now() / 1000 + 3000,
            user: { id: uid },
          }),
        ),
      uid,
    );
    await p.route("https://cuijydfvrsymtrjnuejh.supabase.co/**", async (r) => {
      const req = r.request(),
        url = new URL(req.url()),
        name = url.pathname.split("/").at(-1),
        method = req.method(),
        q = url.searchParams;
      if (name === "td_members")
        return r.fulfill({ json: [{ id: uid, home, name: "Member" }] });
      const rows = tables[name];
      const matching = rows.filter(
        (t) => !q.has("id") || q.get("id").includes(t.id),
      );
      if (method === "POST") rows.push(req.postDataJSON());
      if (method === "PATCH")
        for (const t of matching) Object.assign(t, req.postDataJSON());
      if (method === "DELETE")
        tables[name] = rows.filter((t) => !matching.includes(t));
      const json = q.get("select")?.includes("stamp:")
        ? matching.map((t) => ({ id: t.id, stamp: t.body._version }))
        : matching;
      await r.fulfill({ json });
    });
    await p.goto(base);
    const click = (a) =>
      p
        .locator('[data-act="' + a + '"]:visible')
        .first()
        .click();
    const sync = () =>
      p.locator("main [data-act=sync]").filter({ hasText: "Synced" }).waitFor();
    const create = async (title) => {
      await p.fill("[name=title]", title);
      await p.click("dialog header .primary");
      await sync();
    };
    await sync();
    await p.getByText("Legacy").waitFor();
    if (uid === home) {
      await click("add");
      await create("Shared task");
      await click("star");
      await sync();
      await click("planning");
      await p.locator(".lane").last().locator("[data-act=weekConfig]").click();
      await p.fill("[name=name]", "Long weekend");
      await p.fill("[name=capacity]", "1");
      await p.click("dialog header .primary");
      await sync();
      await p.getByText("Legacy", { exact: true }).click();
      await p.selectOption(
        "[name=week]",
        await p.locator(".lane").last().getAttribute("data-week"),
      );
      await p.click("dialog header .primary");
      await sync();
      assert.ok(tables.td_tasks[0].body.createdDay);
      assert.equal(tables.td_tasks[0].body.estimatedDay, true);
      await click("meal");
      await click("plan");
      await create("Family dinner");
      await click("shop");
      await click("add");
      await create("Bell peppers");
      await click("set-shop");
      await p.uncheck("[name=price]");
      await p.click("dialog header .primary");
      await sync();
      assert.equal(tables.td_planner.length, 3);
      assert.equal(tables.td_ranks.length, 1);
      await click("set-sections");
      await p.uncheck("[name=meal]");
      await p.uncheck("[name=shop]");
      await p.click("dialog header .primary");
      await sync();
      await p.getByRole("heading", { name: "Tasks" }).waitFor();
      await click("tour");
      await p.getByText("Step 1 of 3").waitFor();
      await click("close");
    } else {
      await p.getByText("Shared task").waitFor();
      await p
        .locator(".sprint-label")
        .filter({ hasText: "Long weekend" })
        .waitFor();
      await click("planning");
      await p.locator(".lane").last().getByText("Legacy").waitFor();
      await click("task");
      await p.setViewportSize({ width: 375, height: 812 });
      for (const name of ["shop", "meal", "set-shop", "set-meal"])
        assert.equal(await p.locator('[data-act="' + name + '"]').count(), 0);
      await click("menu");
      await click("set-sections");
      await p.check("[name=meal]");
      await p.click("dialog header .primary");
      await sync();
      assert.equal(await p.locator('[data-act="shop"]').count(), 0);
      await click("menu");
      await click("set-sections");
      await p.check("[name=shop]");
      await p.click("dialog header .primary");
      await sync();
      await click("meal");
      await p.getByText("Family dinner").waitFor();
      await click("shop");
      await p.getByText("Bell peppers").click();
      assert.equal(await p.locator("[name=price]").count(), 0);
      p.once("dialog", (d) => d.accept());
      await click("delete");
      await sync();
      assert.equal(tables.td_planner.length, 2);
    }
    await p.close();
  }
  console.log("Signed-in household test passed");
} finally {
  await browser.close();
}
