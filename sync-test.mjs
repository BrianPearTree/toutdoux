import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const home = crypto.randomUUID(),
  base = process.env.BASE_URL || "http://127.0.0.1:4190/toutdoux/";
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
  for (const [device, uid] of [home, home, crypto.randomUUID()].entries()) {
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
      const expected = q.get("body->>_version");
      const matching = rows.filter(
        (t) =>
          (!t.personal || t.owner === uid) &&
          (!q.has("id") || q.get("id").includes(t.id)) &&
          (!expected ||
            (expected === "is.null"
              ? !t.body._version
              : expected === "eq." + t.body._version)),
      );
      if (method === "POST") {
        const row = req.postDataJSON();
        if (rows.some((t) => t.id === row.id))
          return r.fulfill({ status: 409, json: { code: "23505" } });
        rows.push(row);
      }
      if (req.headers().accept?.includes("object+json"))
        return r.fulfill({ json: matching[0] });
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
    if (device === 1) {
      await click("planning");
      await click("private");
      await p.getByText("Private week", { exact: true }).first().waitFor();
      await click("task");
      await click("private");
      assert.deepEqual(
        await p
          .locator("#rows article")
          .evaluateAll((rows) => rows.map((row) => row.dataset.id)),
        tables.td_tasks.find((t) => t.id === uid).body.order,
      );
      await p.close();
      continue;
    }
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
      await click("private");
      await p.locator(".lane").last().locator("[data-act=weekConfig]").click();
      await p.fill("[name=name]", "Private week");
      await p.click("dialog header .primary");
      await sync();
      const personal = tables.td_tasks.find((t) => t.id === uid);
      assert.equal(personal.personal, true);
      assert.equal(personal.owner, uid);
      assert.ok(!JSON.stringify(tables.td_ranks).includes("Private week"));
      await click("task");
      await click("private");
      for (const title of ["Private one", "Private two"]) {
        await click("add");
        await create(title);
      }
      const first = await p
        .locator("#rows article")
        .first()
        .getAttribute("data-id");
      await click("grip");
      await click("down");
      await sync();
      assert.equal(personal.body.order.length, 2);
      assert.equal(personal.body.order[1], first);
      await click("shared");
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
      const shared = tables.td_tasks.find(
        (t) => t.body.title === "Shared task",
      );
      await p
        .locator("article")
        .filter({ hasText: "Shared task" })
        .locator(".detail")
        .click();
      await click("edit");
      await p.fill("[name=title]", "Local edit");
      shared.body = {
        ...shared.body,
        title: "Remote edit",
        _version: crypto.randomUUID(),
      };
      await p.click("dialog header .primary");
      await p.locator("[name=choice]").waitFor();
      assert.equal(shared.body.title, "Remote edit");
      await p.selectOption("[name=choice]", "remote");
      await p.click("dialog header .primary");
      await sync();
      await p.getByText("Remote edit", { exact: true }).waitFor();
      await click("tour");
      await p.getByText("Step 1 of 3").waitFor();
      await click("close");
    } else {
      await p.getByText("Remote edit", { exact: true }).waitFor();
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
