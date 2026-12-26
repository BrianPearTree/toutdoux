import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(3000);
  const action = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const fill = (field, v) => p.fill('[name="' + field + '"]', v);
  const submit = () => p.click("dialog header .primary");
  const shot = (name) => p.screenshot({ path: "/tmp/tdp-" + name + ".png" });
  const check = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          (!document.querySelector("dialog").open ||
            document.querySelector("dialog").scrollWidth <=
              document.querySelector("dialog").clientWidth),
      ),
    );
  await p.goto("http://127.0.0.1:4195/");
  await p.waitForSelector("article");
  await shot("tasks");
  await check();
  await p.setViewportSize({ width: 1280, height: 900 });
  await shot("desktop");
  await p.setViewportSize({ width: 375, height: 812 });
  await action("add");
  await shot("add");
  await check();
  await fill("title", "Paint cabinet");
  await p.click("dialog summary");
  await action("sub");
  await p.fill("[aria-label=Subtask]", "Prime");
  await submit();
  await p.getByText("Paint cabinet").click();
  await action("edit");
  await action("close");
  await action("meal");
  await shot("meal");
  await check();
  await action("set-meal");
  await p.check("[name=Breakfast]");
  await p.check("[name=remind]");
  await fill("time", "00:00");
  await submit();
  await p.waitForSelector("#reminder");
  await action("dismiss");
  await action("plan");
  await fill("title", "Muesli");
  await submit();
  await p.getByText("Muesli").waitFor();
  await action("shop");
  await shot("shop");
  await check();
  await action("add");
  await fill("title", "Peaches");
  await fill("price", "3.50");
  await fill("store", "Test store");
  await submit();
  await p.selectOption("#store", "Test store");
  await p.getByText("Peaches").waitFor();
  await action("done");
  await action("set-shop");
  await p.uncheck("[name=price]");
  await submit();
  await action("add");
  assert.equal(await p.locator("[name=price]").count(), 0);
  await action("close");
  await action("menu");
  await action("set-cats");
  await action("newCat");
  await p.locator("#cats input").last().fill("Testing");
  await submit();
  await action("task");
  await action("filters");
  await p.selectOption("[name=category]", "Testing");
  await submit();
  await action("reset");
  const data = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 3000;
    c.height = 1800;
    c.getContext("2d").fillRect(0, 0, 3000, 1800);
    return c.toDataURL().split(",")[1];
  });
  for (const dest of ["private", "shared"]) {
    await action(dest);
    await action("add");
    await fill("title", dest + " photo");
    await p.setInputFiles("#file", {
      name: "example.png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    });
    await p.waitForSelector("#picture img");
    assert.equal(
      await p.locator("#picture img").evaluate((img) => img.naturalWidth),
      1280,
    );
    await submit();
  }
  await p.reload();
  await p.waitForSelector(".thumb");
  await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("toutdoux-preview-v1");
        req.onsuccess = () => {
          const tx = req.result.transaction("preview", "readwrite"),
            store = tx.objectStore("preview"),
            r = store.get("home");
          r.onsuccess = () => {
            const s = r.result;
            for (const t of s.tasks) if (t.body.photo) t.body.photo.created = 0;
            store.put(s, "home");
          };
          tx.oncomplete = resolve;
          tx.onabort = reject;
        };
      }),
  );
  await p.reload();
  await p.waitForSelector(".thumb");
  await action("menu");
  await action("set-photos");
  await check();
  assert.equal(await p.isDisabled("[data-act=prune]"), true);
  await p.selectOption("[name=scope]", "all");
  p.once("dialog", (d) => d.accept());
  await action("prune");
  assert.equal(await p.locator(".thumb").count(), 0);
  await p.getByText("shared photo").waitFor();
  await action("private");
  await p.waitForSelector(".thumb");
  await action("shared");
  await p.selectOption("#sort", "My ranking");
  await action("grip");
  await action("down");
  const phone = await p.context().newPage();
  await phone.goto("http://127.0.0.1:4195/phone.html");
  const frame = phone.frameLocator("iframe");
  await frame.getByText("Paint cabinet").waitFor();
  await action("add");
  await fill("title", "Cross-window test");
  await submit();
  await frame.getByText("Cross-window test").waitFor({ timeout: 4000 });
  assert.equal(errors.length, 0);
  console.log("Preview tests passed");
} finally {
  await browser.close();
}
