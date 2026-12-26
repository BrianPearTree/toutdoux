import { chromium } from "playwright";
import assert from "node:assert/strict";
import { supplyDates, monday } from "./preview/planning.js";
assert.equal(monday("2027-01-03"), "2026-12-28");
const tasks = [{ body: {} }, { body: { createdDay: "2025-01-01" } }];
assert.ok(supplyDates(tasks, "2026-12-26"));
assert.ok(!supplyDates(tasks, "2026-12-27"));
assert.equal(tasks[0].body.createdDay, "2026-12-26");
assert.equal(tasks[1].body.createdDay, "2025-01-01");
const b = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await b.newPage({
    hasTouch: true,
    viewport: { width: 1360, height: 900 },
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(3500);
  const action = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const lane = (i) => p.locator(".lane").nth(i);
  const cards = (i) => lane(i).locator(".ticket");
  const save = () => p.click("dialog header .primary");
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:4195/");
  await action("planning");
  await cards(0).first().waitFor();
  assert.equal(await cards(0).count(), 5);
  assert.equal(
    await p.locator(".planner-tools .active").innerText(),
    "Household",
  );
  const next = await lane(2).getAttribute("data-week");
  await lane(2).locator("[data-act=weekConfig]").click();
  await p.fill("[name=name]", "Time off");
  await p.fill("[name=capacity]", "1");
  await save();
  await cards(0).first().dragTo(lane(2).locator(".drop-hint"));
  assert.equal(await cards(2).count(), 1);
  await cards(0).first().dragTo(lane(2).locator(".drop-hint"));
  assert.equal(await cards(2).count(), 2);
  await p.waitForSelector(".over");
  const last = await cards(2).last().getAttribute("data-ticket");
  await cards(2)
    .last()
    .dragTo(cards(2).first(), { targetPosition: { x: 30, y: 4 } });
  assert.equal(await cards(2).first().getAttribute("data-ticket"), last);
  await cards(0).last().dragTo(lane(1).locator(".drop-hint"));
  const first = await cards(1).first().getAttribute("data-ticket");
  await p.screenshot({ path: "/tmp/sprint-desktop.png" });
  await action("task");
  assert.equal(await p.inputValue("#sort"), "sprint");
  assert.equal(
    await p.locator("#rows article").first().getAttribute("data-id"),
    first,
  );
  assert.equal(
    await p.locator("#rows article").nth(1).getAttribute("data-id"),
    last,
  );
  await p.screenshot({ path: "/tmp/sprint-list.png" });
  await p.reload();
  await p.waitForSelector(".sprint-label");
  await p.setViewportSize({ width: 375, height: 812 });
  await action("planning");
  await p.screenshot({ path: "/tmp/sprint-phone.png", fullPage: true });
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 375);
  await cards(1).first().locator(".ticket-title").click();
  await p.selectOption("[name=week]", next);
  await save();
  assert.equal(await cards(2).count(), 3);
  await action("undo");
  assert.equal(await cards(2).count(), 2);
  await action("nextSprint");
  assert.equal(await cards(1).count(), 2);
  await action("private");
  assert.equal(await p.locator(".ticket").count(), 1);
  assert.equal(
    await p.locator(".planner-tools .active").innerText(),
    "Personal",
  );
  await action("shared");
  await action("weekNow");
  await lane(1).locator(".drop-hint").click();
  await action("newInWeek");
  await p.fill("[name=title]", "Sprint task");
  await save();
  await lane(1).getByText("Sprint task").waitFor();
  await p.evaluate(() => window.scrollTo(0, 0));
  const touchSession = await p.context().newCDPSession(p);
  const touch = async (type, box) =>
    touchSession.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: box ? [{ x: box.x + 10, y: box.y + 12 }] : [],
    });
  const handle = cards(0).first().locator(".board-handle");
  const id = await cards(0).first().getAttribute("data-ticket");
  await touch("touchStart", await handle.boundingBox());
  await touch("touchMove", await lane(1).locator(".lane-head").boundingBox());
  await touch("touchEnd");
  await lane(1)
    .locator('[data-ticket="' + id + '"]')
    .waitFor();
  await action("task");
  await p.selectOption("#sort", "Household");
  await p.locator("#rows .grip").first().waitFor();
  await p.selectOption("#sort", "sprint");
  await p.locator("#rows .sprint-label").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("Planning checks passed");
} finally {
  await b.close();
}
