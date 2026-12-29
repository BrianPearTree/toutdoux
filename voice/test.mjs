import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const props = {
  VOICE_KEY: "fake",
  PUBLISHABLE_KEY: "public",
  PROJECT_URL: "https://test.supabase.co",
};
const calls = [];
let code = 200;
const task = (id, title, status = "needsAction") => ({ id, title, status });
const ctx = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props[k],
      setProperties: (v) => Object.assign(props, v),
      setProperty: (k, v) => (props[k] = v),
      getProperties: () => ({ ...props }),
    }),
  },
  Utilities: { getUuid: () => "account" },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  Tasks: {
    Tasklists: { get: () => ({ id: "list" }) },
    Tasks: {
      list: (id, q) =>
        q.pageToken
          ? {
              items: [
                task("2", "HOUSEHOLD TASK: Clean gutters"),
                task("3", "Household task buy milk", "completed"),
              ],
            }
          : {
              items: [
                task("0", "Household task old"),
                task("1", "Private reminder"),
              ],
              nextPageToken: q.updatedMin ? "p" : null,
            },
    },
  },
  UrlFetchApp: {
    fetch: (url, opts) => {
      calls.push(JSON.parse(opts.payload));
      return { getResponseCode: () => code, getContentText: () => '"Saved"' };
    },
  },
};
vm.runInNewContext(
  readFileSync(new URL("./Code.gs", import.meta.url), "utf8"),
  ctx,
);
ctx.initialize();
assert.throws(ctx.initialize);
assert.equal(calls.length, 0);
ctx.importTasks();
assert.deepEqual(calls, [
  {
    access_key: "fake",
    event_id: '["account","list","2"]',
    task_title: "Clean gutters",
  },
]);
assert.ok(props.LAST_IMPORT);
props.CURSOR = "test";
code = 401;
assert.throws(ctx.importTasks, /401/);
assert.equal(props.CURSOR, "test");
assert.deepEqual(calls[0], calls[1]);
console.log("Voice import checks passed");
