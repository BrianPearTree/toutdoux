import { chromium } from "playwright";
import assert from "node:assert/strict";
import {
  age,
  ageBar,
  isArchived,
  weeklyCount,
  recentTasks,
} from "./preview/task-life.js";
const now = new Date(2026, 11, 26, 12).getTime();
const sample = {
  done: true,
  activity: [{ name: "Person", done: true, at: now - 30 * 86400000 }],
};
for (const [days, tone] of [
  [0, "green"],
  [6, "green"],
  [7, "amber"],
  [13, "amber"],
  [14, "orange"],
  [29, "orange"],
  [30, "red"],
  [90, "red"],
]) {
  const createdDay = new Date(Date.UTC(2026, 11, 26 - days))
    .toISOString()
    .slice(0, 10);
  const bar = ageBar({ createdDay }, now);
  assert.ok(bar.includes("age-bar " + tone));
  assert.ok(bar.includes("width:" + Math.min(100, 10 + days * 3) + "%"));
  assert.equal(ageBar({ createdDay, done: true }, now), "");
  assert.equal(ageBar({ createdDay, deleted: true }, now), "");
}
assert.equal(ageBar({}, now), "");
assert.equal(age({}, now), "Age unknown");
assert.equal(age({ createdDay: "2026-12-25" }, now), "1 day old");
assert.ok(isArchived(sample, 30, now));
assert.ok(!isArchived(sample, 60, now));
assert.ok(!isArchived(sample, 0, now));
assert.ok(!isArchived({ done: true }, 30, now));
assert.equal(weeklyCount([{ body: sample }], now), 0);
assert.equal(recentTasks([{ body: sample }], now).length, 0);
const b = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  p.setDefaultTimeout(3500);
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const row = (id) => p.locator('article[data-id="' + id + '"]');
  const complete = (id) => row(id).locator(".circle").click();
  const expand = (id) => row(id).locator(".detail").click();
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:4195/");
  await row(4).waitFor();
  assert.equal(await p.locator("#rows .age-bar").count(), 5);
  await p.screenshot({ path: "/tmp/life.png" });
  await expand(4);
  assert.match(await row(4).innerText(), /garage/);
  await p.screenshot({ path: "/tmp/life-open.png" });
  await click("edit");
  await p.fill("textarea", "Note <b>demo</b>");
  await p.click("dialog header .primary");
  assert.equal(await p.locator(".task-note").textContent(), "Note <b>demo</b>");
  await complete(1);
  await click("undo");
  await row(1).locator(".gold").waitFor();
  assert.match(await row(1).innerText(), /33%/);
  await complete(1);
  await p.click("#recent > summary");
  await expand(1);
  await row(1).locator("summary").click();
  await row(1)
    .getByText(/Brian completed/)
    .waitFor();
  await complete(1);
  await expand(1);
  await row(1).locator("summary").click();
  await row(1)
    .getByText(/Brian reopened/)
    .waitFor();
  await click("private");
  await complete(7);
  await click("shared");
  assert.match(
    await p.locator("#recent > summary").innerText(),
    /Household completed 1 task/,
  );
  await click("set-task");
  await p.selectOption("[name=archiveDays]", "30");
  await p.click("dialog header .primary");
  await click("add");
  await p.fill("[name=title]", "New task test");
  await p.click("dialog header .primary");
  await p.reload();
  await p.getByText("New task test").waitFor();
  await p.getByText("Added today", { exact: true }).first().waitFor();
  await click("set-task");
  assert.equal(await p.inputValue("[name=archiveDays]"), "30");
  await click("close");
  await expand(4);
  await click("edit");
  for (const el of await p.locator(".sub input[type=checkbox]").all())
    await el.check();
  await p.click("dialog header .primary");
  await p.locator("output").getByText("Undo").click();
  await row(4).waitFor();
  assert.match(await row(4).innerText(), /50%/);
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 375);
  assert.deepEqual(errors, []);
  console.log(
    "Completion, notes, history, summary, Undo, creation dates and archive tests passed",
  );
} finally {
  await b.close();
}
