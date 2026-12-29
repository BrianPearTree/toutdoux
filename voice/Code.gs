// One private Apps Script project per person. Install the timer in the editor.
function markedTitle(task) {
  if (task.status !== "needsAction" || task.deleted || task.hidden) return "";
  const title = (task.title || "")
    .trim()
    .replace(/^household task[\s,:-]+/i, "")
    .trim();
  return title !== (task.title || "").trim() ? title : "";
}

function eachPage(list, since, visit) {
  let pageToken;
  do {
    const opts = { maxResults: 100, showCompleted: true, showHidden: true };
    if (since) opts.updatedMin = since;
    if (pageToken) opts.pageToken = pageToken;
    const page = Tasks.Tasks.list(list, opts);
    (page.items || []).forEach(visit);
    pageToken = page.nextPageToken;
  } while (pageToken);
}

function initialize() {
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty("CURSOR")) throw Error("Already initialized");
  const since = new Date().toISOString();
  const list = Tasks.Tasklists.get(p.getProperty("LIST_ID") || "@default").id;
  const baseline = [];
  eachPage(list, null, (t) => baseline.push(t.id));
  // Keep only IDs in the user's own project to exclude edits of old reminders.
  const entries = { LIST: list, ACCOUNT: Utilities.getUuid() };
  for (let i = 0; i < baseline.length; i += 50)
    entries["OLD_" + i] = JSON.stringify(baseline.slice(i, i + 50));
  p.setProperties(entries);
  p.setProperty("CURSOR", since);
}

function importTasks() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const store = PropertiesService.getScriptProperties();
    const p = store.getProperties();
    if (
      !p.CURSOR ||
      !p.LIST ||
      !p.ACCOUNT ||
      !p.VOICE_KEY ||
      !p.PROJECT_URL ||
      !p.PUBLISHABLE_KEY
    )
      throw Error("Complete setup and initialize first");
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(p.PROJECT_URL))
      throw Error("Use the project URL without a trailing slash");
    const old = new Set();
    for (const k in p)
      if (k.startsWith("OLD_")) JSON.parse(p[k]).forEach((id) => old.add(id));
    const next = new Date(Date.now() - 120000).toISOString();
    let invalid = 0;
    eachPage(p.LIST, p.CURSOR, (task) => {
      const title = markedTitle(task);
      if (!title || old.has(task.id)) return;
      if (Array.from(title).length > 180) {
        invalid++;
        return;
      }
      const response = UrlFetchApp.fetch(
        p.PROJECT_URL + "/rest/v1/rpc/td_voice_capture",
        {
          method: "post",
          contentType: "application/json",
          followRedirects: false,
          headers: { apikey: p.PUBLISHABLE_KEY },
          payload: JSON.stringify({
            access_key: p.VOICE_KEY,
            event_id: JSON.stringify([p.ACCOUNT, p.LIST, task.id]),
            task_title: title,
          }),
          muteHttpExceptions: true,
        },
      );
      if (response.getResponseCode() !== 200)
        throw Error("Capture failed, HTTP " + response.getResponseCode());
      const result = JSON.parse(response.getContentText());
      if (result === "Saved")
        store.setProperty("LAST_IMPORT", new Date().toISOString());
      else if (result !== "Already saved") throw Error("Capture unconfirmed");
    });
    store.setProperties({
      CURSOR: next,
      LAST_CHECK: new Date().toISOString(),
      TOO_LONG: String(invalid),
    });
  } finally {
    lock.releaseLock();
  }
}
