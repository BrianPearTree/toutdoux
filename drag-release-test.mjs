import { chromium } from "playwright";
import assert from "node:assert/strict";
import { move } from "./preview/priority.js";
assert.deepEqual(move(["a", "hidden", "b", "c"], ["a", "b", "c"], "c", "a"), [
  "c",
  "hidden",
  "a",
  "b",
]);
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  await p.goto("http://127.0.0.1:4190/toutdoux/");
  const grips = p.locator(".grip");
  const ids = () =>
    p.locator("#rows article").evaluateAll((rows) => rows.map((r) => r.dataset.id));
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  await grips.first().waitFor();
  const original = await ids();
  await p.screenshot({ path: "/tmp/priority.png" });
  await grips.last().dragTo(grips.first());
  await p.waitForSelector("[data-act=undo]");
  await p.selectOption("#sort", "My ranking");
  assert.equal((await ids())[0], original.at(-1));
  await click("undo");
  assert.equal((await ids()).at(-1), original.at(-1));
  const session = await p.context().newCDPSession(p);
  const touch = async (type, box) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: box ? [{ x: box.x + 10, y: box.y + 20 }] : [],
    });
  await touch("touchStart", await grips.last().boundingBox());
  await p.waitForSelector(".lifted");
  await touch("touchMove", await grips.first().boundingBox());
  await touch("touchEnd");
  assert.equal((await ids())[0], original.at(-1));
  await click("undo");
  await grips.first().press("ArrowDown");
  assert.equal((await ids())[1], original[0]);
  await click("undo");
  await click("tour");
  await p.screenshot({ path: "/tmp/tour.png" });
  await click("nextStep");
  await click("previousStep");
  for (let i = 0; i < 5; i++) await click("nextStep");
  assert.equal(await p.locator("dialog").isVisible(), false);
  await click("meal");
  await click("plan");
  await p.fill("[name=title]", "Do not lose this edit");
  assert.deepEqual(errors, []);
  console.log("Touch, drag, Undo and tour passed");
} finally {
  await browser.close();
}
