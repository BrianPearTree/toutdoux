import { chromium } from "playwright";
import assert from "node:assert/strict";
import { inactiveView, changeDisposition } from "./preview/disposition.js";
import { weeklyCount, recentTasks } from "./preview/task-life.js";

const body = {
  title: "Test",
  notes: "Keep",
  subs: [
    ["Keep", true],
    ["Next", false],
  ],
  sprint: "2026-12-28",
  sprintOrder: 2,
};
const today = "2026-12-31";
const deferred = changeDisposition(body, "defer", today, "2027-01-01");
assert.equal(inactiveView(deferred, today), "Deferred");
assert.equal(inactiveView(deferred, "2027-01-01"), "");
assert.deepEqual(changeDisposition(deferred, "resume", today), body);
assert.equal(
  changeDisposition(body, "defer", today, "2027-01-04").sprint,
  undefined,
);
for (const action of ["defer", "decline"]) {
  const saved = JSON.parse(
    JSON.stringify(changeDisposition(body, action, today)),
  );
  assert.ok(inactiveView(saved, "2027-01-05"));
  assert.equal(
    changeDisposition(saved, "resume", "2027-01-05").sprint,
    undefined,
  );
  assert.equal(weeklyCount([{ body: saved }]), 0);
  assert.equal(recentTasks([{ body: saved }]).length, 0);
}
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    timezoneId: "America/Los_Angeles",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  const action = (a) =>
    page
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const row = (id) => page.locator('#rows article[data-id="' + id + '"]');
  const filter = async (view) => {
    await action("filters");
    await page.selectOption("select[name=view]", { label: view });
    await page.click("dialog header .primary");
  };
  await page.clock.setFixedTime(new Date("2027-01-01T07:55:00Z"));
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:4195/");
  await row(1).locator(".detail").click();
  await action("decline");
  assert.equal(await row(1).count(), 0);
  await action("undo");
  await row(1).locator(".gold").waitFor();
  await row(1).locator(".detail").click();
  await action("defer");
  await page.fill("input[name=until]", "2027-01-01");
  await page.click("dialog header .primary");
  await action("Today");
  assert.equal(await row(1).count(), 0);
  await filter("Deferred");
  assert.match(await row(1).innerText(), /Returns Jan 1, 2027/);
  await action("private");
  await row(7).locator(".detail").click();
  await action("decline");
  await filter("Won’t do");
  await row(7).waitFor();
  await action("shared");
  await filter("Won’t do");
  assert.equal(await row(7).count(), 0);
  await action("private");
  await filter("Won’t do");
  await action("resume");
  await action("All tasks");
  await row(7).waitFor();
  await page.reload();
  await row(2).waitFor();
  assert.equal(await row(1).count(), 0);
  await page.context().setOffline(true);
  await page.clock.setFixedTime(new Date("2027-01-01T08:00:00Z"));
  await action("All tasks");
  await row(1).waitFor();
  assert.match(await row(1).innerText(), /33%/);
  assert.deepEqual(errors, []);
  console.log("Task disposition checks passed");
} finally {
  await browser.close();
}
