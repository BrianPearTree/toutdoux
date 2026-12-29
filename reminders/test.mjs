import assert from "node:assert/strict";
import { deliver, allowed } from "./worker.mjs";
import { trends } from "../trends.js";
assert(!allowed("https://fcm.googleapis.com.invalid/"));
const rows = ["good", "expired"].map((key) => ({
  member_id: key,
  url: "https://fcm.googleapis.com/" + key,
  day_key: "2026-12-28",
}));
let removed, sent;
await deliver(
  {
    query: async (sql, args) => {
      if (args) removed = args;
      return { rows };
    },
  },
  async ({ endpoint }, payload) => {
    if (endpoint.endsWith("expired")) throw { statusCode: 410 };
    sent = JSON.parse(payload);
  },
);
assert.equal(removed[0], "expired");
assert.equal(sent.day, rows[0].day_key);
const done = {
  done: true,
  activity: [{ done: true, name: "A", at: Date.parse("2026-12-27") }],
};
const old = { sprint: "2026-12-21" };
const result = trends(
  [
    done,
    { ...done, deleted: true },
    old,
    { ...old, disposition: "declined" },
    { ...old, disposition: "deferred" },
  ].map((body) => ({ body })),
  "2026-12-28",
  (at) => new Date(at).toISOString().slice(0, 10),
);
assert.deepEqual(
  result.weeks.map((w) => w.count),
  [0, 0, 1, 0],
);
assert.equal(result.carry, 1);
console.log("Reminder delivery and completion trends passed");
