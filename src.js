import { hasPush, pushControl, togglePush } from "./reminders/client.js";
import { trendPanel } from "./trends.js";
import { inactiveView, changeDisposition } from "./preview/disposition.js";
import { planning, supplyDates, weekFor } from "./preview/planning.js";
import {
  age,
  ageBar,
  completedText,
  taskDetails,
  isArchived,
  logChange,
  weeklyCount,
  recentTasks,
  newest,
  toggleBody,
  animateDone,
} from "./preview/task-life.js";
import { createClient } from "@supabase/supabase-js";
const invitationPage = location.pathname.endsWith("/invitations.html");
if (invitationPage) sessionStorage.setItem("td:open-panel", "yes");
const returnUrl = new URL("./", location.href).href;
const callback = new URLSearchParams(location.search);
const db = createClient(
  "https://cuijydfvrsymtrjnuejh.supabase.co",
  "sb_publishable_tmxYiR2aND9S6QSDBP1joA_cbyVh_4t",
  { auth: { flowType: "pkce", detectSessionInUrl: false } },
);
import { attachDrag, move } from "./preview/priority.js";
import {
  createIcons,
  House,
  UserRound,
  Plus,
  Check,
  Clock,
  Sun,
  Star,
  ListOrdered,
  Archive,
  Search,
  GripVertical,
  Menu,
  ArrowUp,
  ArrowDown,
  X,
  Users,
  Trash2,
  Calendar,
  CheckCircle,
  Cloud,
  ChevronRight,
  RefreshCw,
  Leaf,
  CookingPot,
  ShoppingBasket,
  Settings,
  Tags,
  Camera,
  SlidersHorizontal,
  ChevronLeft,
  Bell,
  Lock,
  ImagePlus,
  Pencil,
  ListChecks,
  Columns3,
  Minus,
  CircleHelp,
} from "lucide";
const icons = {
  House,
  UserRound,
  Plus,
  Check,
  Clock,
  Sun,
  Star,
  ListOrdered,
  Archive,
  Search,
  GripVertical,
  Menu,
  ArrowUp,
  ArrowDown,
  X,
  Users,
  Trash2,
  Calendar,
  CheckCircle,
  Cloud,
  ChevronRight,
  RefreshCw,
  Leaf,
  CookingPot,
  ShoppingBasket,
  Settings,
  Tags,
  Camera,
  SlidersHorizontal,
  ChevronLeft,
  Bell,
  Lock,
  ImagePlus,
  Pencil,
  ListChecks,
  Columns3,
  Minus,
  CircleHelp,
};
const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  icon = (n) => `<i data-lucide="${n}"></i>`,
  paint = () => createIcons({ icons });
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const date = (n = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const demo = () => ({
  members: [
    { id: "demo", name: "Brian" },
    { id: "j", name: "Jessica" },
  ],
  ranks: {
    demo: { order: ["1", "2", "3", "4"], stars: ["1"] },
    j: { order: ["2", "1", "4", "3"], stars: ["3"] },
  },
  tasks: [
    [
      "Plan meals for the week",
      "Kitchen",
      {
        subs: [
          ["Choose recipes", true],
          ["Check the pantry", false],
          ["Make grocery list", false],
        ],
        today: date(),
        who: "Together",
      },
    ],
    ["Pick up fresh groceries", "Errands", { due: date(), who: "Brian" }],
    ["Repot the basil plants", "Garden", { who: "Jessica" }],
    [
      "Finish ceiling repair",
      "Home care",
      {
        ready: date(2),
        subs: [
          ["Patch holes", true],
          ["Paint over putty", false],
        ],
        who: "Brian",
      },
    ],
    ["Sort the hallway closet", "Home care", { progress: 25 }],
    ["Water the herbs", "Garden", { done: true }],
    ["Research MIDI equipment", "Music", { personal: true }],
  ].map(([title, cat, extra], i) => ({
    id: String(i + 1),
    owner: "demo",
    personal: false,
    body: {
      title,
      cat,
      createdDay: date(-[2, 0, 9, 16, 32, 3, 1][i]),
      ...(i === 3
        ? {
            notes:
              "The putty needs two days to dry. Use the leftover ceiling paint from the garage.",
          }
        : {}),
      ...(i === 0
        ? { notes: "Check the freezer before making the shopping list." }
        : {}),
      ...(extra.done
        ? {
            activity: [
              { name: "Jessica", id: "j", done: true, at: Date.now() },
            ],
          }
        : {}),
      ...extra,
    },
    ...(extra.personal && { personal: true }),
  })),
});
let uid,
  state,
  view = "All tasks",
  personal = false,
  query = "",
  sort = "Household",
  category = "",
  timer;
function notify(s) {
  clearTimeout(timer);
  $("output").textContent = s;
  $("output").hidden = false;
  timer = setTimeout(() => ($("output").hidden = true), 4000);
}
const me = () => state.members.find((m) => m.id === uid),
  mine = () => state.ranks[uid],
  task = (id) => state.tasks.find((t) => t.id === id);
const percent = (b) =>
  b.done
    ? 100
    : b.subs?.length
      ? Math.round((100 * b.subs.filter((a) => a[1]).length) / b.subs.length)
      : +b.progress || 0;
const score = (id) =>
  Object.values(state.ranks).reduce((sum, r) => {
    let i = r.order.indexOf(id);
    return sum + (i < 0 ? 0 : 1 / (i + 1)) + (r.stars.includes(id) ? 1 : 0);
  }, 0);
const views = {
  "All tasks": "list-ordered",
  Today: "calendar",
  "Ready now": "sun",
  Waiting: "clock",
  Deferred: "clock",
  "Won’t do": "archive",
  Completed: "check-circle",
  Archived: "archive",
  Trash: "trash-2",
};
function matches(b, v) {
  if (b.deleted) return v === "Trash";
  const hidden = inactiveView(b, date());
  if (hidden) return v === hidden;
  if (b.done)
    return (
      v === (isArchived(b, prefs().archiveDays) ? "Archived" : "Completed")
    );
  return (
    v === "All tasks" ||
    (v === "Today" && (b.today === date() || b.due === date())) ||
    (v === "Waiting" && waiting(b)) ||
    (v === "Ready now" && !waiting(b))
  );
}
function button(act, label, i = "", cls = "") {
  return `<button type="button" data-act="${act}" class="${cls}">${i ? icon(i) : ""}${label}</button>`;
}
function color(c) {
  return ["#dc835a", "#68977a", "#7294bc", "#c59a44", "#a386ac"][
    (c?.charCodeAt(0) || 0) % 5
  ];
}
function sub([title = "", done = false] = []) {
  return `<div class="sub"><input aria-label="Subtask done" type="checkbox" ${done ? "checked" : ""}><input aria-label="Subtask" value="${esc(title)}" placeholder="Next step"><button type="button" data-act="remove" aria-label="Remove subtask">×</button></div>`;
}
const drag = attachDrag(reorder, moveOptions);
function moveOptions(el) {
  const id = el.dataset.id;
  show(
    "Change priority",
    `<strong>${esc(task(id).body.title)}</strong>
 <p>Drag the six dots or use the arrow keys. On a phone, press and hold the dots first.</p>
 ${!personal ? "<p>Moves update your ranking. Combined rank also includes household votes and stars.</p>" : ""}
 <div class="grid">${button("up", "Move up", "arrow-up")}${button("down", "Move down", "arrow-down")}</div>`,
  );
  for (const [dir, target] of [
    ["up", el.previousElementSibling],
    ["down", el.nextElementSibling],
  ]) {
    const btn = modal.querySelector('[data-act="' + dir + '"]');
    btn.disabled = !target;
    btn.onclick = (e) => {
      e.stopPropagation();
      modal.close();
      reorder(id, target.dataset.id);
    };
  }
}
function reorder(id, target) {
  if (!target || target === id) return;
  const visible = [...document.querySelectorAll("#rows article")].map(
    (el) => el.dataset.id,
  );
  if (!visible.includes(id) || !visible.includes(target)) return;
  const privateList = personal;
  const read = () => (privateList ? state.privateOrder : mine().order);
  const set = (value) => {
    if (privateList) state.privateOrder = value;
    else mine().order = value;
  };
  const previous = read().slice();
  const updated = move(previous, visible, id, target);
  if (updated.join() === previous.join()) {
    notify(
      "Already at that position in My ranking. Stars and other votes affect Combined rank.",
    );
    return;
  }
  set(updated);
  commit();
  const combined = !privateList && sort === "Household";
  const position =
    [...document.querySelectorAll("#rows article")].findIndex(
      (el) => el.dataset.id === id,
    ) + 1;
  const message = combined
    ? "My ranking updated · Combined #" + position
    : "Priority updated";
  const toast = $("output");
  clearTimeout(timer);
  toast.innerHTML = message + button("undo", "Undo");
  toast.hidden = false;
  toast.querySelector("button").onclick = () => {
    if (read().join() !== updated.join())
      return notify("Ranking changed again. Undo unavailable.");
    set(previous);
    commit();
    notify("Move undone");
  };
  timer = setTimeout(() => {
    toast.hidden = true;
    toast.textContent = "";
  }, 8000);
}
const waiting = (b) => b.blocked || b.ready > date() || b.start > date();
const fieldGroups = {
  task: {
    cat: "Category",
    who: "Assignee",
    due: "Due date",
    project: "Project",
    progress: "Manual progress",
    subs: "Subtasks",
    dates: "Start & ready dates",
    notes: "Notes",
    photo: "Photo",
  },
  meal: { who: "Cook", notes: "Notes", photo: "Photo" },
  shop: {
    qty: "Quantity",
    store: "Store",
    price: "Price",
    notes: "Notes",
    photo: "Photo",
  },
};
const titles = {
  task: "Tasks",
  planning: "Planning",
  meal: "Meal plan",
  shop: "Shopping list",
};
const symbols = {
  task: "list-checks",
  planning: "columns-3",
  meal: "cooking-pot",
  shop: "shopping-basket",
};
const slots = ["Breakfast", "Lunch", "Dinner"];
const sectionVisible = (k) =>
  prefs().sections?.[k] !== false || !["planning", "meal", "shop"].includes(k);
const settings = {
  sections: "Menu sections",
  task: "Task settings",
  meal: "Meal settings",
  shop: "Shopping settings",
  cats: "Categories",
  photos: "Photo storage",
};
function seed() {
  const s = demo();
  return {
    ...s,
    privateOrder: [],
    prefs: {
      fields: Object.fromEntries(
        Object.keys(fieldGroups).map((k) => [k, Object.keys(fieldGroups[k])]),
      ),
      slots: ["Dinner"],
      remind: false,
      time: "16:00",
      days: 90,
      scope: "closed",
      cats: ["General", "Home care", "Garden", "Kitchen", "Errands", "Music"],
    },
    meal: [
      "Lemon chicken & roasted potatoes",
      "Black bean tacos",
      "Pesto pasta",
    ].map((title, i) => ({
      id: crypto.randomUUID(),
      day: date(i),
      slot: "Dinner",
      body: { title, who: ["Brian", "Jessica", "Together"][i] },
    })),
    shop: ["Fresh basil", "Lemons", "Pasta", "Olive oil"].map((title, i) => ({
      id: crypto.randomUUID(),
      body: {
        title,
        qty: ["1 bunch", "3", "1 box", ""][i],
        price: ["", "1.50", "2.49", ""][i],
        store: i < 2 ? "Farmers market" : "Market",
        done: i === 3,
      },
    })),
  };
}
let page = "task",
  week = 0,
  storeFilter = "",
  searching = false;
const prefs = () => state.prefs,
  enabled = (k, f) => prefs().fields[k].includes(f);
const records = (k) =>
  k === "task" || k === "planning" ? state.tasks : state[k];
const allRecords = () =>
  Object.keys(fieldGroups).filter(sectionVisible).flatMap(records);
const dayName = (
  d,
  opts = { weekday: "short", month: "short", day: "numeric" },
) => new Date(d + "T12:00:00").toLocaleDateString("en-US", opts);
const money = (n) =>
  Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
const img = (b) =>
  b.photo
    ? `<img class="thumb" alt="Attached photo" src="${b.photo.src}">`
    : "";
const safeButton = (a, text, i) =>
  `<button type="button" data-act="${a}" title="${text}" aria-label="${text}">${icon(i)}</button>`;
const options = (values, chosen) =>
  values
    .map((x) => `<option ${x === chosen ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
const boxChecked = (v) => (v ? "checked" : "");
const box = (name, label, value) =>
  `<label class="box"><input type="checkbox" name="${name}" ${boxChecked(value)}>${label}</label>`;
const cacheReady = new Promise((resolve, reject) => {
  const req = indexedDB.open("toutdoux-households", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("accounts");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
let cache,
  writing = 0,
  saveFailed = false,
  syncing = false,
  status = "",
  baseline = new Map(),
  loading = 0;

function readCache(id) {
  return new Promise((resolve, reject) => {
    const r = cache.transaction("accounts").objectStore("accounts").get(id);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
function entries() {
  const rows = new Map([
    ["prefs", state.prefs],
    ["rank", mine()],
    [
      "personal",
      {
        kind: "personal-settings",
        order: state.privateOrder,
        weeks: state.privateWeeks || {},
      },
    ],
  ]);
  for (const t of state.tasks) rows.set(t.id, t.body);
  for (const t of state.meal) rows.set("meal:" + t.day + ":" + t.slot, t.body);
  for (const t of state.shop) rows.set("shop:" + t.id, t.body);
  return rows;
}
const snapshot = () =>
  new Map([...entries()].map(([id, body]) => [id, JSON.stringify(body)]));
async function load(id) {
  const generation = ++loading;
  cache = await cacheReady;
  const cached = await readCache(id);
  if (generation !== loading) return;
  uid = id;
  const defaults = seed();
  const legacy =
    !cached && JSON.parse(localStorage.getItem("td:" + id) || "null");
  state = cached || {
    ...(id === "demo"
      ? defaults
      : {
          members: [],
          tasks: [],
          ranks: {},
          privateOrder: [],
          meal: [],
          shop: [],
          prefs: defaults.prefs,
        }),
    ...legacy,
  };
  state.ranks[uid] ??= { order: [], stars: [] };
  state.dirty ??= {};
  state.privateOrder ??= [];
  state.taskVersions ??= Object.fromEntries(
    state.tasks.map((t) => [t.id, t.body._version]),
  );
  if (
    uid !== "demo" &&
    !state.taskVersions.personal &&
    (state.privateOrder.length || Object.keys(state.privateWeeks || {}).length)
  )
    state.dirty.personal ??= crypto.randomUUID();
  baseline = snapshot();
  status = id === "demo" ? "Demo" : "Connecting…";
  page = "task";
  personal = false;
  view = "All tasks";
  category = query = storeFilter = "";
  week = 0;
  searching = false;
  const restore = sessionStorage.getItem("td:resume");
  if (restore) {
    sessionStorage.removeItem("td:resume");
    const v = JSON.parse(restore);
    if (v.uid === uid) {
      page = v.page;
      personal = v.personal;
      view = v.view;
      sort = v.sort;
      week = v.week;
      storeFilter = v.storeFilter;
      category = v.category;
      query = v.query;
      searching = v.searching;
      requestAnimationFrame(() => window.scrollTo(0, v.scroll));
      notify("Tout Doux updated");
    }
  }
  if (supplyDates(state.tasks, date()) || !cached) {
    baseline = snapshot();
    save();
  }
  render();
  checkReminder();
  sync();
}
function save() {
  const id = uid,
    tx = cache.transaction("accounts", "readwrite");
  writing++;
  tx.onabort = () => {
    writing--;
    saveFailed = true;
    notify("Couldn’t save on this device. Check storage space.");
  };
  tx.oncomplete = () => {
    writing--;
    saveFailed = false;
  };
  tx.objectStore("accounts").put(state, id);
}
function commit() {
  if (uid !== "demo") {
    const now = snapshot();
    for (const id of new Set([...baseline.keys(), ...now.keys()]))
      if (now.get(id) !== baseline.get(id))
        state.dirty[id] = crypto.randomUUID();
    baseline = now;
    if (Object.keys(state.dirty).length) status = "Saving…";
  }
  save();
  render();
  sync();
}
function validatePrefs(p) {
  return (
    p &&
    Array.isArray(p.cats) &&
    p.cats.every((c) => typeof c === "string") &&
    p.cats[0] === "General" &&
    Array.isArray(p.slots) &&
    p.slots.length &&
    p.slots.every((s) => slots.includes(s)) &&
    Object.keys(fieldGroups).every((k) => Array.isArray(p.fields?.[k])) &&
    /^\d\d:\d\d$/.test(p.time) &&
    Number.isInteger(p.days)
  );
}
function validBody(b) {
  return (
    typeof b?.title === "string" &&
    (!b.subs || (Array.isArray(b.subs) && b.subs.every(Array.isArray))) &&
    (!b.photo ||
      (typeof b.photo.src === "string" &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.photo.src)))
  );
}
function personalSettings(row, user) {
  return (
    row?.personal &&
    row.owner === user &&
    row.id === user &&
    row.body?.kind === "personal-settings" &&
    Array.isArray(row.body.order) &&
    row.body.order.every((id) => typeof id === "string") &&
    row.body.weeks &&
    typeof row.body.weeks === "object" &&
    !Array.isArray(row.body.weeks)
  );
}

function applySettings(s, body) {
  s.privateOrder = body.order;
  s.privateWeeks = body.weeks;
}

// Compare and write in one request. A rejected stale update must never fall
// through to the unconditional upsert used for planner and rank records.
async function uploadTask(s, id, row, version) {
  const expected = s.taskVersions[id];
  let update = db
    .from("td_tasks")
    .update({ body: row.body })
    .eq("id", row.id)
    .eq("home", row.home)
    .eq("owner", row.owner)
    .eq("personal", row.personal);
  update = expected
    ? update.eq("body->>_version", expected)
    : update.is("body->>_version", null);
  if (!(await checked(update.select("id"))).length) {
    const { error } = await db.from("td_tasks").insert(row);
    if (error && error.code !== "23505") throw error;
    if (error) {
      const remote = await checked(
        db
          .from("td_tasks")
          .select()
          .eq("id", row.id)
          .eq("home", row.home)
          .single(),
      );
      if (
        remote.owner !== row.owner ||
        remote.personal !== row.personal ||
        (id === "personal"
          ? !personalSettings(remote, row.owner)
          : !validBody(remote.body) || typeof remote.body.cat !== "string")
      )
        throw Error("Unable to verify the saved record.");
      // A previous response may have been lost after the write succeeded.
      if (remote.body._version !== version) return remote.body;
    }
  }
  s.taskVersions[id] = version;
  return null;
}

function reviewConflict(s, id, remote) {
  const local = entries().get(id);
  const changed = [
    ...new Set([...Object.keys(local), ...Object.keys(remote)]),
  ].filter(
    (key) =>
      key !== "_version" &&
      (key === "title" ||
        JSON.stringify(local[key]) !== JSON.stringify(remote[key])),
  );
  const summarize = (body) => {
    const describe = (key, value) => {
      if (value == null || value === "") return "—";
      if (key === "photo")
        return (
          '<img alt="Attached photo" style="max-width:100%" src="' +
          esc(value.src) +
          '">'
        );
      if (key === "order" && id === "personal")
        return value.map((id) => esc(task(id)?.body.title || id)).join(" → ");
      if (key === "weeks" && id === "personal")
        return Object.entries(value)
          .map(
            ([day, w]) =>
              esc(day) +
              " · " +
              esc(w?.name || "Unnamed week") +
              " · Limit " +
              esc(w?.capacity || "None"),
          )
          .join("<br>");
      if (key === "subs")
        return value
          .map(([name, done]) => (done ? "✓ " : "○ ") + esc(name))
          .join("<br>");
      if (typeof value === "boolean") return value ? "Yes" : "No";
      return esc(typeof value === "object" ? JSON.stringify(value) : value);
    };
    return (
      changed
        .map((key) => {
          const label = key
            .replace(/([A-Z])/g, " $1")
            .replace(/^./, (c) => c.toUpperCase());
          return (
            '<p style="overflow-wrap:anywhere"><strong>' +
            esc(label) +
            "</strong><br>" +
            describe(key, body[key]) +
            "</p>"
          );
        })
        .join("") || "<p>Both versions match.</p>"
    );
  };
  show(
    "Review changes",
    "<p>Another device saved changes. Choose which version to keep, or close to decide later.</p>" +
      "<h3>On this device</h3>" +
      summarize(local) +
      "<h3>Already synced</h3>" +
      summarize(remote) +
      '<label>Keep<select name="choice" required><option value="">Choose a version</option><option value="local">On this device</option><option value="remote">Already synced</option></select></label>',
    ({ choice }) => {
      if (s !== state || !choice) return;
      s.taskVersions[id] = remote._version;
      if (choice === "remote") {
        if (id === "personal") applySettings(s, remote);
        else task(id).body = remote;
        delete s.dirty[id];
        baseline = snapshot();
      }
      modal.close();
      save();
      sync();
    },
    "Confirm",
  );
}

async function upload(id, version, home) {
  const rank = id === "rank",
    planner = id === "prefs" || id.includes(":");
  const table = planner ? "td_planner" : rank ? "td_ranks" : "td_tasks";
  const rowId = rank || id === "personal" ? uid : id;
  const body = entries().get(id);
  if (planner && !body) {
    await checked(db.from(table).delete().eq("home", home).eq("id", id));
    return;
  }
  const value = { ...body, _version: version };
  const row = { home, id: rowId, body: value };
  if (!rank && !planner) {
    const { owner, personal } =
      id === "personal" ? { owner: uid, personal: true } : task(id);
    return uploadTask(state, id, { ...row, owner, personal }, version);
  }
  const updated = await checked(
    db
      .from(table)
      .update({ body: value })
      .eq("id", rowId)
      .eq("home", home)
      .select("id"),
  );
  if (!updated.length) {
    const { error } = await db.from(table).insert(row);
    if (error?.code === "23505")
      await checked(
        db
          .from(table)
          .update({ body: value })
          .eq("id", rowId)
          .eq("home", home)
          .select("id")
          .single(),
      );
    else if (error) throw error;
  }
}
async function fetchRows(table, local) {
  const rows = [];
  const prior = new Map(local.map((r) => [r.id, r]));
  for (;;) {
    const slice = await checked(
      db
        .from(table)
        .select("id,stamp:body->>_version")
        .order("id")
        .range(rows.length, rows.length + 499),
    );
    rows.push(...slice);
    if (slice.length < 500) break;
  }
  const changed = rows.filter(
    (r) => !r.stamp || r.stamp !== prior.get(r.id)?.body?._version,
  );
  for (let i = 0; i < changed.length; i += 20) {
    const result = await checked(
      db
        .from(table)
        .select()
        .in(
          "id",
          changed.slice(i, i + 20).map((r) => r.id),
        ),
    );
    for (const row of result) prior.set(row.id, row);
  }
  return rows.map((r) => prior.get(r.id)).filter(Boolean);
}
async function sync(manual = false) {
  if (!uid || uid === "demo" || syncing) return;
  const s = state,
    u = uid;
  syncing = true;
  try {
    if (!navigator.onLine) throw Error("Offline");
    const members = await checked(db.from("td_members").select());
    if (s !== state) return;
    s.members = members;
    if (!me()) {
      status = "Set up household";
      if (!modal.open) enroll();
      return;
    }
    if (pendingCode()) existingHousehold();
    if (sessionStorage.getItem("td:open-panel") && !modal.open) {
      sessionStorage.removeItem("td:open-panel");
      account();
    }
    const home = me().home;
    let conflict;
    for (const [id, version] of Object.entries(s.dirty)) {
      if (s !== state) return;
      if (s.dirty[id] !== version) continue;
      const remote = await upload(id, version, home);
      if (s !== state) return;
      if (s.dirty[id] !== version) continue;
      if (remote) {
        conflict ??= { id, remote };
        continue;
      }
      delete s.dirty[id];
    }
    if (s !== state) return;
    if (conflict) {
      const prompt = manual || status !== "Review changes";
      status = "Review changes";
      save();
      if (prompt && !modal.open && !planner.busy() && !drag.busy())
        reviewConflict(s, conflict.id, conflict.remote);
      else if (manual) notify("Close the current view and tap Review changes.");
      return;
    }
    const plannerRows = [...entries()]
      .filter(([k]) => k.includes(":") || k === "prefs")
      .map(([id, body]) => ({ id, body }));
    const [tasks, plans, ranks] = await Promise.all([
      fetchRows("td_tasks", s.tasks),
      fetchRows("td_planner", plannerRows),
      checked(db.from("td_ranks").select()),
    ]);
    if (s !== state || Object.keys(s.dirty).length) return;
    if (modal.open || planner.busy() || drag.busy()) {
      status = "Synced";
      save();
      return;
    }
    const estimates = new Map(
      s.tasks
        .filter((t) => t.body.estimatedDay)
        .map((t) => [t.id, t.body.createdDay]),
    );
    s.tasks = tasks.filter(
      (t) => validBody(t.body) && typeof t.body.cat === "string",
    );
    const settings = tasks.find((row) => personalSettings(row, u));
    if (settings) applySettings(s, settings.body);
    s.taskVersions = Object.fromEntries(
      s.tasks.map((t) => [t.id, t.body._version]),
    );
    s.taskVersions.personal = settings?.body._version;
    supplyDates(s.tasks, date(), estimates);
    s.meal = [];
    s.shop = [];
    for (const { id, body } of plans) {
      if (id === "prefs" && validatePrefs(body)) s.prefs = body;
      else if (validBody(body)) {
        const [kind, key, slot] = id.split(":");
        if (kind === "meal") s.meal.push({ id, day: key, slot, body });
        if (kind === "shop") s.shop.push({ id: key, body });
      }
    }
    for (const t of s.tasks)
      if (!t.personal && !s.prefs.cats.includes(t.body.cat))
        s.prefs.cats.push(t.body.cat);
    for (const r of ranks)
      if (Array.isArray(r.body?.order) && Array.isArray(r.body?.stars))
        s.ranks[r.id] = r.body;
    const stars = mine().stars.filter(
      (id) => task(id) && matches(task(id).body, "All tasks"),
    );
    if (stars.length !== mine().stars.length) {
      mine().stars = stars;
      s.dirty.rank = crypto.randomUUID();
    }
    baseline = snapshot();
    status = "Synced";
    save();
    checkReminder();
  } catch (e) {
    if (s === state) {
      status = navigator.onLine ? "Sync paused" : "Offline";
      if (manual) notify(e.message);
    }
  } finally {
    syncing = false;
    if (s !== state) sync();
    else {
      if (
        Object.keys(s.dirty).length &&
        ![
          "Review changes",
          "Offline",
          "Sync paused",
          "Set up household",
        ].includes(status)
      ) {
        status = "Saving…";
        setTimeout(sync, 300);
      }
      if (!modal.open && !planner.busy() && !drag.busy() && !$("input:focus"))
        render();
    }
  }
}
async function checked(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
const invitationKey = "td:pending-invitation";
const pendingCode = () => sessionStorage.getItem(invitationKey);
function captureInvite() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("invite")) return false;
  const token = params.get("invite");
  history.replaceState(null, "", returnUrl);
  sessionStorage.removeItem(invitationKey);
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) {
    notify("Invalid invitation link. Ask for a new link.");
    return false;
  }
  sessionStorage.setItem(invitationKey, token);
  return true;
}
function existingHousehold() {
  sessionStorage.removeItem(invitationKey);
  notify(
    "This account already belongs to a household. The invitation wasn't used.",
  );
}
addEventListener("hashchange", () => {
  if (!captureInvite()) return;
  if (uid === "demo") account();
  else if (me()) existingHousehold();
  else enroll();
});
function inviteCard({ token, expires }) {
  const url = returnUrl + "#invite=" + token;
  const text =
    me().name + " invited you to join their household on Tout Doux. 🐌";
  const body =
    text +
    "\r\n\r\nJoin household: " +
    url +
    "\r\n\r\nThis single-use link expires " +
    new Date(expires).toLocaleString() +
    ".";
  const email =
    "mailto:?subject=" +
    encodeURIComponent("You're invited to Tout Doux!") +
    "&body=" +
    encodeURIComponent(body);
  return `<div class="invite" data-token="${esc(token)}">
 <strong>Expires ${esc(new Date(expires).toLocaleString())}</strong>
 <input aria-label="Invitation link" readonly value="${esc(url)}">
 <div class="actions">
 <button type="button" data-act="copy-link">Copy link</button>
 <a href="${esc(email)}">Send via email</a>
 ${navigator.share ? '<button type="button" data-act="share">Share</button>' : ""}
 <button type="button" data-act="copy-code">Copy code</button>
 <button type="button" data-act="revoke">Revoke</button>
 </div><div role="status"></div></div>`;
}
let inviteRequest = 0;
async function refreshInvites() {
  const target = $("#invites"),
    request = ++inviteRequest;
  try {
    const rows = await checked(
      db
        .from("td_invites")
        .select("token,expires")
        .gt("expires", new Date().toISOString())
        .order("expires", { ascending: false }),
    );
    if (request === inviteRequest)
      target.innerHTML =
        rows.map(inviteCard).join("") || "No pending invitations.";
  } catch (e) {
    target.textContent = "Couldn't load invitations. " + e.message;
  }
}
async function invitationAction(btn, act) {
  const card = btn.closest(".invite"),
    token = card?.dataset.token;
  btn.disabled = true;
  try {
    if (act === "invite") {
      await checked(db.from("td_invites").insert({}).select().single());
      await refreshInvites();
      return;
    }
    const feedback = card.querySelector("[role=status]"),
      input = card.querySelector("input");
    const url = returnUrl + "#invite=" + token;
    if (act === "revoke") {
      if (
        !confirm("Revoke this invitation? Its link and code will stop working.")
      )
        return;
      await checked(db.from("td_invites").delete().eq("token", token));
      card.remove();
      await refreshInvites();
      return;
    }
    if (act === "share") {
      try {
        await navigator.share({
          title: "Tout Doux",
          text:
            me().name + " invited you to join their household on Tout Doux. 🐌",
          url,
        });
      } catch (e) {
        if (e.name !== "AbortError")
          feedback.textContent = "Sharing unavailable. Copy the link instead.";
      }
      return;
    }
    const value = act === "copy-code" ? token : url;
    try {
      await navigator.clipboard.writeText(value);
      feedback.textContent =
        act === "copy-code" ? "Code copied." : "Link copied.";
    } catch {
      input.value = value;
      input.select();
      feedback.textContent = "Copy the selected text manually.";
    }
  } finally {
    btn.disabled = false;
  }
}

function enroll() {
  const invited = pendingCode();
  show(
    invited ? "Join household" : "Your household",
    `<label>Your name<input name="nickname" maxlength="50" required></label><label>Invitation code<input name="invitation" value="${esc(invited)}" ${invited ? "required" : ""} placeholder="Leave blank to create a household"></label><p>Joining someone? Enter their code now. Each account belongs to one household.</p><footer><button data-act="logout" type="button">Sign out</button><button class="primary">${invited ? "Join household" : "Continue"}</button></footer>`,
    async (d) => {
      if (invited && !d.invitation.trim())
        throw Error("Enter your invitation code.");
      await checked(
        db.rpc("td_join", {
          nickname: d.nickname,
          invitation: d.invitation.trim() || null,
        }),
      );
      sessionStorage.removeItem(invitationKey);
      modal.close();
      sync(true);
    },
  );
}
function account() {
  if (uid === "demo")
    return show(
      "Tout Doux",
      `<div class="welcome"><img src="gaston.svg" alt="Gaston"><em>Get things done, gently.</em></div><p>${pendingCode() ? "You’re invited! Sign in to join a household. Your invitation code will be filled in for you." : "The demo stays on this device. Sign in for private tasks and household sync."}</p><button class="google" type="button" data-act="google">Continue with Google</button><div class="divider">or sign in with email</div><label>Email<input type="email" required name="email"></label><label>Password<input type="password" minlength="8" required name="password"></label><footer><button class="primary">Sign in</button><button value="signup">Create account</button></footer>`,
      async (d, v) => {
        const data = await checked(
          v === "signup"
            ? db.auth.signUp({
                ...d,
                options: { emailRedirectTo: returnUrl },
              })
            : db.auth.signInWithPassword(d),
        );
        if (!data.session) {
          modal.querySelector("[role=alert]").textContent =
            "Check your email to confirm your account.";
          return;
        }
        modal.close();
        if (uid !== data.user.id) load(data.user.id);
      },
    );
  if (!me()) {
    if (status === "Set up household") return enroll();
    return sync(true);
  }
  show(
    me().home === uid ? "Invitations" : "Household",
    `<p>${state.members.map((m) => esc(m.name)).join(" · ")}</p>${me().home === uid ? '<button data-act="invite" type="button" class="primary">Invite someone</button><p>Each link works once for seven days. Only share it with someone you trust.</p><h3>Pending invitations</h3><div id="invites">Loading…</div>' : "<p>Only the household creator can manage invitations.</p>"}<p>${status} · ${Object.keys(state.dirty).length} pending changes · v7</p><button type="button" data-act="logout">Sign out</button>`,
  );
  if ($("#invites")) refreshInvites();
}
function show(title, html, submit, label = "Save") {
  modal.innerHTML = `<form><header>${safeButton("close", "Close", "x")}<h2>${title}</h2>${submit && !html.includes("<footer>") ? `<button class="primary">${label}</button>` : ""}</header><div class="content">${html}</div><p role="alert"></p></form>`;
  const form = $("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!submit) return;
    try {
      await submit(Object.fromEntries(new FormData(form)));
    } catch (err) {
      $("[role=alert]").textContent = err.message;
    }
  };
  paint();
  modal.showModal();
  modal.scrollTop = 0;
}
function checkReminder() {
  if (!state || !sectionVisible("meal") || !prefs().remind) return;
  const now = new Date(),
    time =
      String(now.getHours()).padStart(2, "0") +
      ":" +
      String(now.getMinutes()).padStart(2, "0");
  if (time < prefs().time || state.dismissed === date()) return;
  const text = mealSummary();
  if (!$("#reminder")) render();
  if (
    !hasPush(uid) &&
    state.notified !== date() &&
    window.Notification?.permission === "granted"
  ) {
    try {
      new Notification("Today’s meal plan", { body: text, icon: "gaston.svg" });
      state.notified = date();
      save();
    } catch {}
  }
}
function mealSummary() {
  return prefs()
    .slots.map(
      (slot) =>
        slot + " · " + (mealOn(date(), slot)?.body.title || "Not planned"),
    )
    .join("  /  ");
}
const mealOn = (day, slot) =>
  state.meal.find((m) => m.day === day && m.slot === slot);
let lastDay = date();
setInterval(() => {
  if (!state) return;
  if (lastDay !== date()) {
    lastDay = date();
    render();
  }
  checkReminder();
}, 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state) {
    if (lastDay !== date()) {
      lastDay = date();
      render();
    }
    checkReminder();
  }
});
function render() {
  if (!sectionVisible(page)) page = "task";
  const accountLabel =
    uid === "demo"
      ? "Sign in"
      : me()?.home === uid
        ? "Invitations"
        : "Household";
  drag.cancel();
  planner.reset();
  document.body.classList.toggle("planning-page", page === "planning");
  const brand = `<div class="brand"><img src="gaston.svg" alt="Gaston"><span>Tout <i>Doux</i></span></div>`;
  const destinations = Object.keys(titles)
    .filter(sectionVisible)
    .map((k) => button(k, titles[k], symbols[k], page === k ? "selected" : ""))
    .join("");
  $("aside").innerHTML = `${brand}<small>My home</small>${destinations}
 <small>Household settings</small>${Object.entries(settings)
   .filter(([k]) => sectionVisible(k))
   .map(([k, v]) =>
     button(
       "set-" + k,
       v,
       {
         sections: "settings",
         task: "sliders-horizontal",
         meal: "cooking-pot",
         shop: "shopping-basket",
         cats: "tags",
         photos: "camera",
       }[k],
     ),
   )
   .join("")}
 <div class="bottom">${button("tour", "Quick tour", "circle-help")}${button("account", accountLabel, "users")}<div class="profile"><span>${esc(me()?.name?.slice(0, 1) || "T")}</span><div>${esc(me()?.name || "Account")}<br><small>${status}</small></div></div></div>`;
  $("#dock").innerHTML = destinations + button("menu", "Menu", "menu");
  const add =
    page === "task" || page === "planning"
      ? "Add task"
      : page === "meal"
        ? "Plan meal"
        : "Add item";
  const currentTime = new Date().toTimeString().slice(0, 5);
  const remind =
    sectionVisible("meal") &&
    prefs().remind &&
    currentTime >= prefs().time &&
    state.dismissed !== date();
  $("main").innerHTML =
    `<div class="mast">${brand}${button("account", accountLabel, "users")}</div>
 ${remind ? `<div id="reminder">${icon("bell")}<span>${esc(mealSummary())}</span>${safeButton("dismiss", "Dismiss", "x")}</div>` : ""}
 <header class="top"><div><small>${page === "planning" ? (personal ? "Private to me" : "Shared with household") : page === "task" ? dayName(date(), { weekday: "long", month: "long", day: "numeric" }) : "Shared with household"}</small><h1>${titles[page]}</h1></div>
 ${page === "planning" ? "" : safeButton("set-" + page, "Settings", "settings")}${button("add", add, "plus", "primary")}</header>
 ${page === "planning" ? planner.board() : page === "task" ? taskList() : page === "meal" ? mealPlan() : shopping()}
 <div class="footnote">${button("tour", "Quick tour", "circle-help")}${uid === "demo" ? button("account", "Demo · Sign in to sync", "cloud") : button("sync", status, "refresh-cw")}</div>`;
  paint();
  if ($("#recent"))
    $("#recent").ontoggle = (e) => {
      if (e.target.isConnected) recentOpen = e.target.open;
    };
  if ($("#sort"))
    $("#sort").value = sprintMode() ? "sprint" : personal ? "My ranking" : sort;
  if ($("#sort"))
    $("#sort").onchange = (e) => {
      listMode = e.target.value === "sprint" ? "auto" : "rank";
      if (listMode === "rank") sort = e.target.value;
      render();
    };
  if ($("#search"))
    $("#search").oninput = (e) => {
      query = e.target.value;
      const pos = e.target.selectionStart;
      render();
      $("#search").focus();
      $("#search").setSelectionRange(pos, pos);
    };
  if ($("#store"))
    $("#store").onchange = (e) => {
      storeFilter = e.target.value;
      render();
    };
}
let openTask = null,
  recentOpen = false;
function recentSection(all) {
  if (
    !["Today", "All tasks", "Ready now", "Waiting"].includes(view) ||
    query ||
    category
  )
    return "";
  const recent = recentTasks(all),
    count = weeklyCount(all);
  const summary = personal ? "You completed" : "Household completed";
  return `<details id="recent" ${recentOpen ? "open" : ""}><summary>Recently completed · ${recent.length}<span>${summary} ${count} ${count === 1 ? "task" : "tasks"} this week</span></summary>
 ${trendPanel(all, date(), dayName)}
 <div class="recent-cards">${recent.map((t) => row(t, "task")).join("") || '<p class="empty">Nothing completed in the last seven days.</p>'}</div>
 <div class="history-links">${button("Completed", "All completed", "check-circle")}${button("Archived", "Archived", "archive")}</div></details>`;
}
function setDisposition(t, action, until = "") {
  const next = changeDisposition(t.body, action, date(), until);
  const message = {
    defer: "Deferred · Filters → Deferred",
    decline: "Moved to Won’t do",
    resume: "Task restored",
  }[action];
  markTask(t, next, t.body, null, message);
}
function markTask(t, next, old, el, message = "") {
  const wasStarred = mine().stars.includes(t.id);
  const original = structuredClone(old);
  const previousUser = uid;
  if (next.done) animateDone(el);
  if (next.done || inactiveView(next, date())) {
    mine().stars = mine().stars.filter((id) => id !== t.id);
  }
  if (!message) {
    delete next.disposition;
    delete next.deferUntil;
    logChange(next, me());
  }
  t.body = next;
  openTask = null;
  commit();
  const fingerprint = (body) =>
    JSON.stringify(body, (key, value) => {
      if (key === "_version") return undefined;
      if (value && typeof value === "object" && !Array.isArray(value))
        return Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
        );
      return value;
    });
  const expected = fingerprint(next);
  const toast = $("output");
  clearTimeout(timer);
  toast.innerHTML =
    (message || (next.done ? "Task completed" : "Task reopened")) +
    button("undo", "Undo");
  toast.hidden = false;
  toast.querySelector("button").onclick = () => {
    const current = task(t.id);
    if (
      uid !== previousUser ||
      !current ||
      fingerprint(current.body) !== expected
    )
      return notify("Task changed again. Undo unavailable.");
    current.body = original;
    if (wasStarred && !mine().stars.includes(t.id) && mine().stars.length < 3)
      mine().stars.push(t.id);
    commit();
    notify("Change undone");
  };
  timer = setTimeout(() => {
    toast.hidden = true;
    toast.textContent = "";
  }, 8000);
}

const historyViews = ["Archived", "Completed", "Trash", "Deferred", "Won’t do"];
let listMode = "auto";
const sprintMode = () =>
  sectionVisible("planning") &&
  listMode !== "rank" &&
  planner.used() &&
  !historyViews.includes(view);
const planner = planning({
  date,
  esc,
  icon,
  button,
  show,
  modal,
  notify,
  render,
  waiting,
  personal: () => personal,
  rows: () =>
    state.tasks.filter(
      (t) => t.personal === personal && !inactiveView(t.body, date()),
    ),
  rank: (a, b) => {
    if (!personal) return score(b.id) - score(a.id);
    const order = state.privateOrder;
    return (
      (order.includes(a.id) ? order.indexOf(a.id) : Infinity) -
      (order.includes(b.id) ? order.indexOf(b.id) : Infinity)
    );
  },
  config: () => (personal ? state.privateWeeks : prefs().weeks) || {},
  saveConfig: (weeks) => {
    if (personal) state.privateWeeks = weeks;
    else prefs().weeks = weeks;
  },
  commit: (changed) => {
    if (changed) {
      listMode = "auto";
      view = "All tasks";
      query = category = "";
      searching = false;
      openTask = null;
    }
    commit();
  },
  undo: (message, undo) => {
    const owner = uid;
    const toast = $("output");
    clearTimeout(timer);
    toast.innerHTML = esc(message) + button("undo", "Undo");
    toast.hidden = false;
    toast.querySelector("button").onclick = () => {
      toast.hidden = true;
      if (owner === uid) undo();
    };
    timer = setTimeout(() => {
      toast.hidden = true;
      toast.textContent = "";
    }, 8000);
  },
});
function orderPicker() {
  const planned =
    sectionVisible("planning") &&
    planner.used() &&
    !historyViews.includes(view);
  if (personal && !planned) return "";
  return `<select aria-label="Task order" id="sort">${planned ? '<option value="sprint">Sprint order</option>' : ""}${personal ? "" : '<option value="Household">Combined rank</option>'}<option>My ranking</option></select>`;
}

function taskList() {
  const all = state.tasks.filter((t) => t.personal === personal);
  const order = personal ? state.privateOrder : mine().order;
  const rank = (id) => (order.includes(id) ? order.indexOf(id) : Infinity);
  const list = all.filter(
    ({ body: b }) =>
      matches(b, view) &&
      (!category || b.cat === category) &&
      [b.title, b.cat, b.notes, b.project, b.who]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  list.sort((a, b) =>
    personal || sort === "My ranking"
      ? rank(a.id) - rank(b.id)
      : score(b.id) - score(a.id),
  );
  if (["Completed", "Archived"].includes(view)) list.sort(newest);
  const tabs = ["Today", "All tasks", "Waiting"];
  return `<div class="spaces"><div class="switch">${button("shared", "Household", "house", personal ? "" : "active")}${button("private", "Personal", "lock", personal ? "active" : "")}</div>
 ${orderPicker()}</div>
 <div class="tabs">${tabs.map((v) => button(v, v, "", v === view ? "current" : "")).join("")}${safeButton("search", "Search", "search")}${safeButton("filters", "Filters", "sliders-horizontal")}</div>
 ${searching ? `<input aria-label="Search tasks" id="search" placeholder="Search tasks" value="${esc(query)}">` : ""}
 ${category || !tabs.includes(view) ? button("reset", esc([view, category].filter(Boolean).join(" · ")), "x", "chip") : ""}
 <div id="rows">${(sprintMode() ? planner.group(list, row) : list.map((t) => row(t, "task")).join("")) || '<p class="empty">No tasks in this view.</p>'}</div>
 ${recentSection(all)}
 ${!sprintMode() && sort === "My ranking" && !personal ? `<p class="hint">Drag or tap the dots to reorder · ${mine().stars.length} of 3 stars used</p>` : ""}`;
}
function row(t, k) {
  const b = t.body,
    hidden = k === "task" && inactiveView(b, date()),
    manual = k === "task" && !hidden && !b.done && !b.deleted && !sprintMode();
  let subline = [];
  if (hidden)
    subline.push(
      b.deferUntil
        ? "Returns " +
            dayName(b.deferUntil, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
        : hidden,
    );
  if (k === "task" && b.done) subline.push(completedText(b));
  else if (k === "task") {
    if (enabled(k, "cat")) subline.push(b.cat);
    if (enabled(k, "who")) subline.push(b.who);
    if (!sprintMode() && sectionVisible("planning") && weekFor(t))
      subline.push(planner.label(weekFor(t)));
    if (waiting(b))
      subline.push(
        b.blocked
          ? "Blocked"
          : "Ready " +
              dayName([b.ready, b.start].filter(Boolean).sort().at(-1)),
      );
    if (b.due)
      subline.push(b.due === date() ? "Due today" : "Due " + dayName(b.due));
    if (percent(b) && !b.done) subline.push(percent(b) + "%");
  } else {
    if (enabled(k, "qty")) subline.push(b.qty);
    if (enabled(k, "store")) subline.push(b.store);
  }
  const card = k === "task",
    expanded = card && openTask === t.id;
  const note = card && !expanded && enabled(k, "notes") && b.notes;
  return `<article data-id="${t.id}" class="${card ? "task-card" : ""}" >${card ? '<div class="task-line">' : ""}
 ${manual ? `<button class="grip" type="button" data-act="grip" aria-label="Change priority for ${esc(b.title)}" title="Drag to rank or tap for options">${icon("grip-vertical")}</button>` : ""}
 ${hidden ? "" : `<button aria-label="Toggle completion" class="circle ${b.done ? "done" : ""}" data-act="done">${b.done ? icon("check") : ""}</button>`}
 <button type="button" class="detail" data-act="${card ? "expand" : "edit"}" ${card ? 'aria-expanded="' + expanded + '"' : ""}><strong>${esc(b.title)}</strong>${card ? '<span class="age">' + esc(age(b)) + "</span>" : ""}<span>${k === "task" && enabled(k, "cat") ? `<b style="background:${color(b.cat)}"></b>` : ""}${esc(subline.filter(Boolean).join(" · "))}</span>${note ? `<span class="note-line">${esc(b.notes)}</span>` : ""}</button>
 ${enabled(k, "photo") && b.photo ? `<button class="photo-btn" aria-label="View photo" data-act="viewPhoto">${img(b)}</button>` : ""}
 ${k === "shop" ? (enabled(k, "price") && b.price ? money(b.price) : "") : hidden ? button("resume", "Restore") : b.deleted ? button("restore", "Restore") : !personal && !b.done ? `<button aria-label="Star priority" class="${mine().stars.includes(t.id) ? "gold" : "star"}" data-act="star">${icon("star")}</button>` : ""}${card ? "</div>" : ""}${expanded ? taskDetails(b, esc, (f) => enabled("task", f), button) : ""}${expanded && !b.done && !b.deleted && !hidden ? `<div class="task-actions">${button("defer", "Defer", "clock")}${button("decline", "Won’t do", "x")}</div>` : ""}${expanded && !b.done && !b.deleted && !hidden && sectionVisible("planning") ? button("assignSprint", "Schedule · " + esc(planner.label(weekFor(t))), "calendar", "assign-sprint") : ""}${card && !hidden ? ageBar(b) : ""}</article>`;
}
function mealPlan() {
  const start = week * 7;
  return `<div class="week">${safeButton("prev", "Previous week", "chevron-left")}<strong>${dayName(date(start), { month: "short", day: "numeric" })} – ${dayName(date(start + 6), { month: "short", day: "numeric" })}</strong>${safeButton("next", "Next week", "chevron-right")}${week ? button("now", "Today") : ""}</div>
 <div id="rows">${Array.from({ length: 7 }, (_, i) => {
   const day = date(start + i);
   return `<div class="day"><div><small>${day === date() ? "Today" : dayName(day, { weekday: "short" })}</small><h2>${+day.slice(-2)}</h2></div><div>${prefs()
     .slots.map((slot) => {
       const b = mealOn(day, slot)?.body;
       return `<button class="meal" data-act="plan" data-day="${day}" data-slot="${slot}"><span><small>${slot}${enabled("meal", "who") && b?.who ? " · " + esc(b.who) : ""}</small><br>${esc(b?.title || "Plan " + slot.toLowerCase())}</span>${enabled("meal", "photo") && b?.photo ? img(b) : icon(b ? "chevron-right" : "plus")}</button>`;
     })
     .join("")}</div></div>`;
 }).join(
   "",
 )}</div>${button("set-meal", prefs().remind ? "Daily reminder · " + prefs().time : "Set a meal reminder", "bell", "hint")}`;
}
function shopping() {
  const stores = [
    ...new Set(state.shop.map((t) => t.body.store).filter(Boolean)),
  ];
  if (!stores.includes(storeFilter) || !enabled("shop", "store"))
    storeFilter = "";
  const items = state.shop.filter(
    (t) => !storeFilter || t.body.store === storeFilter,
  );
  const active = items.filter((t) => !t.body.done),
    done = items.filter((t) => t.body.done);
  return `<div class="spaces"><strong>${active.length} to buy</strong>${enabled("shop", "store") ? `<select id="store" aria-label="Filter by store"><option value="">All stores</option>${options(stores, storeFilter)}</select>` : ""}</div>
 <div id="rows">${active.map((t) => row(t, "shop")).join("") || '<p class="empty">All caught up.</p>'}</div>
 ${done.length ? `<details open><summary>In the cart · ${done.length}</summary><div class="cart">${done.map((t) => row(t, "shop")).join("")}</div></details>` : ""}
 ${enabled("shop", "price") ? `<p class="total">Priced items · ${items.filter((t) => t.body.price).length} of ${items.length}<strong>${money(items.reduce((n, t) => n + Number(t.body.price || 0), 0))}</strong></p>` : ""}`;
}
async function compress(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    let scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height)),
      blob;
    do {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.76),
      );
      scale *= 0.78;
    } while (blob.size > 350000);
    const src = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    return {
      src,
      bytes: blob.size,
      created: Date.now(),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    bitmap.close();
  }
}
function photoEditor(initial) {
  let photo = initial;
  const file = $("#file"),
    target = $("#picture"),
    form = $("form");
  if (!file) return () => photo;
  function draw() {
    target.innerHTML = photo
      ? `<a href="#" id="zoom">${img({ photo })}</a><span>${esc(photo.width)} × ${esc(photo.height)} · ${Math.ceil(photo.bytes / 1024)} KB</span><button type="button" id="discard">Remove</button>`
      : "";
    if (photo) {
      $("#discard").onclick = () => {
        photo = null;
        file.value = "";
        draw();
      };
      $("#zoom").onclick = (e) => {
        e.preventDefault();
        target.classList.toggle("large");
      };
    }
  }
  draw();
  file.onchange = async () => {
    if (!file.files.length) return;
    const submit = form.querySelector(".primary");
    submit.disabled = true;
    file.disabled = true;
    target.textContent = "Resizing photo…";
    form.querySelector("[role=alert]").textContent = "";
    try {
      photo = await compress(file.files[0]);
    } catch {
      form.querySelector("[role=alert]").textContent =
        "Couldn’t read this photo. Try a JPEG or PNG.";
    } finally {
      if (form.isConnected) draw();
      submit.disabled = false;
      file.disabled = false;
    }
  };
  return () => photo;
}
function edit(t, day, slot) {
  const k = page === "planning" ? "task" : page,
    isTask = k === "task",
    isMeal = k === "meal";
  const b =
    t?.body ||
    (isTask
      ? { cat: category || "General", today: view === "Today" ? date() : "" }
      : isMeal
        ? {}
        : { store: storeFilter });
  const field = (name, label, type = "text", attr = "") =>
    name !== "title" && !enabled(k, name)
      ? ""
      : `<label>${label}<input type="${type}" name="${name}" value="${esc(b[name])}" ${attr}></label>`;
  const title = field(
    "title",
    isTask
      ? "What needs doing?"
      : isMeal
        ? "What’s on the menu?"
        : "What do you need?",
    "text",
    "required autofocus maxlength=180",
  );
  const who =
    field("who", isMeal ? "Cook" : "Assigned to", "text", 'list="people"') +
    `<datalist id="people">${options([...state.members.map((m) => m.name), "Together"])}</datalist>`;
  const notes = enabled(k, "notes")
    ? `<label>Notes<textarea name="notes">${esc(b.notes)}</textarea></label>`
    : "";
  const photo = enabled(k, "photo")
    ? `<div id="picture"></div><label class="pick">${icon("image-plus")} ${b.photo ? "Change photo" : "Add photo"}<input id="file" type="file" accept="image/*"></label>`
    : "";
  const del = t
    ? button(
        "delete",
        isTask ? "Move to trash" : "Remove " + (isMeal ? "meal" : "item"),
        "trash-2",
      )
    : "";
  const cat = enabled(k, "cat")
    ? `<label>Category<select name="cat">${options([...new Set([...prefs().cats, b.cat])], b.cat)}</select></label>`
    : "";
  const subs = enabled(k, "subs")
    ? `<label>Subtasks</label><div id="subs">${(b.subs || []).map(sub).join("")}</div>${button("sub", "Add subtask", "plus")}`
    : "";
  const dates = enabled(k, "dates")
    ? `<div class="grid">${["start", "ready"].map((name, i) => `<label>${i ? "Ready again" : "Start"}<input type="date" name="${name}" value="${esc(b[name])}"></label>`).join("")}</div>`
    : "";
  const basic = isTask
    ? `<div class="grid">${t?.personal || (!t && personal) ? "" : who}${field("due", "Due date", "date")}</div>${box("today", "Add to Today", b.today === date())}${photo}
 <details ${t ? "open" : ""}><summary>More details</summary><div class="grid">${cat}${field("project", "Project")}${field("progress", "Progress %", "number", "min=0 max=100")}</div>${subs}${dates}${t && (!b.createdDay || b.estimatedDay) ? `<label>Created (estimated · correct if known)<input name="createdDay" value="${esc(b.createdDay)}" type="date" max="${date()}"></label>` : ""}${box("blocked", "Blocked", b.blocked)}${notes}</details>`
    : isMeal
      ? who + notes + photo
      : `<div class="grid">${field("qty", "Quantity")}${field("price", "Price · total ($)", "number", 'min=0 step=0.01 inputmode="decimal"')}</div>${field("store", "Store", "text", 'list="stores"')}<datalist id="stores">${options([...new Set(state.shop.map((t) => t.body.store).filter(Boolean))])}</datalist>${photo}${notes}`;
  const dest = isTask
    ? personal
      ? "Private to me"
      : "Shared with household"
    : isMeal
      ? slot + " · " + dayName(day)
      : "Shared with household";
  const noun = isTask ? "task" : isMeal ? "meal" : "item";
  show(
    (t ? "Edit " : "New ") + noun,
    `<div class="dest">${icon(isTask && personal ? "lock" : "house")}${dest}</div>${title}${basic}${del}`,
    (d) => {
      d.title = d.title.trim();
      if (!d.title) throw Error("Enter a name.");
      const body = { ...b, ...d, photo: getPhoto() };
      if (isTask && !t) {
        body.createdDay = date();
        if (page === "planning" && day) {
          body.sprint = day;
          listMode = "auto";
        }
      }
      if (isTask && t && b.estimatedDay) {
        body.createdDay = d.createdDay || b.createdDay;
        if (body.createdDay !== b.createdDay) delete body.estimatedDay;
      }
      const existingTask = !!t;
      if (isTask) {
        body.today = d.today ? date() : "";
        body.blocked = !!d.blocked;
        if ($("#subs"))
          body.subs = [...document.querySelectorAll(".sub")]
            .map((el) => [el.children[1].value.trim(), el.children[0].checked])
            .filter((a) => a[0]);
        body.done = body.subs?.length
          ? body.subs.every((a) => a[1])
          : +body.progress === 100 ||
            (!!b.done && body.progress === b.progress);
      }
      if (!t) {
        t = { id: crypto.randomUUID() };
        if (isTask) {
          Object.assign(t, { personal, owner: uid });
          view = view === "Today" && body.today ? "Today" : "All tasks";
          query = category = "";
          searching = false;
        }
        if (isMeal) Object.assign(t, { day, slot });
        records(k).push(t);
      }
      if (isTask && !!body.done !== !!b.done) {
        modal.close();
        const prior = toggleBody(body);
        if (existingTask) {
          prior.done = !!b.done;
          if (b.subs?.length === body.subs?.length)
            prior.subs = body.subs?.map(([label], i) => [label, b.subs[i][1]]);
          if (!b.done && prior.subs?.length && prior.subs.every((x) => x[1]))
            prior.subs.at(-1)[1] = false;
          if (!body.subs?.length) prior.progress = b.progress;
        }
        return markTask(
          t,
          body,
          prior,
          document.querySelector('article[data-id="' + t.id + '"]'),
        );
      }
      t.body = body;
      if (k === "shop" && storeFilter && body.store !== storeFilter)
        storeFilter = "";
      modal.close();
      commit();
    },
    t ? "Save" : "Add",
  );
  const getPhoto = photoEditor(b.photo);
  if (t)
    $('[data-act="delete"]').onclick = () => {
      if (isTask) {
        t.body.deleted = true;
        mine().stars = mine().stars.filter((id) => id !== t.id);
      } else if (confirm("Remove this " + noun + "?"))
        state[k] = state[k].filter((x) => x !== t);
      else return;
      modal.close();
      commit();
    };
}
function plan(day, slot) {
  edit(mealOn(day, slot), day, slot);
}
function pickDay() {
  const day = date(week * 7);
  show(
    "Plan a meal",
    `<label>Day<input type="date" name="day" required value="${day}"></label><label>Meal<select name="slot">${options(prefs().slots)}</select></label>`,
    (d) => {
      const delta = Math.round(
        (Date.parse(d.day) - Date.parse(date())) / 86400000,
      );
      week = Math.floor(delta / 7);
      render();
      plan(d.day, d.slot);
    },
    "Next",
  );
}
function settingsPanel(k) {
  if (k === "sections")
    return show(
      "Menu sections",
      `<p>Choose what everyone in this household sees. The Tasks section is always visible.</p>
 ${box("planning", "Planning", sectionVisible("planning"))}${box("meal", "Meal plan", sectionVisible("meal"))}
 ${box("shop", "Shopping list", sectionVisible("shop"))}
 <p>Hidden sections keep their data. Hiding Meal plan also pauses its reminders.</p>`,
      (d) => {
        prefs().sections = {
          planning: !!d.planning,
          meal: !!d.meal,
          shop: !!d.shop,
        };
        modal.close();
        commit();
        checkReminder();
      },
    );
  const p = prefs();
  if (k === "cats") return categories();
  if (k === "photos") return storagePanel();
  const fields = Object.entries(fieldGroups[k])
    .map(([key, label]) => box(key, label, enabled(k, key)))
    .join("");
  const extra =
    k === "meal"
      ? `<h3>Meals to plan</h3><div class="grid">${slots.map((slot) => box(slot, slot, p.slots.includes(slot))).join("")}</div>
 <h3>Daily meal reminder</h3>${box("remind", "Show today’s menu", p.remind)}
 <label>Local time<input type="time" name="time" required value="${esc(p.time)}"></label>
 <p>Show today’s menu while Tout Doux is open. Missed reminders appear when you return that day.</p>
 ${pushControl(uid)}
 ${window.Notification?.permission === "default" ? button("permission", "Enable browser alerts", "bell") : ""}`
      : "";
  show(
    titles[k] + " settings",
    `${k === "task" ? `<label>Archive completed tasks<select name="archiveDays">${[0, 30, 60, 90].map((n) => '<option value="' + n + '" ' + ((p.archiveDays || 0) === n ? "selected" : "") + ">" + (n ? "After " + n + " days" : "Never") + "</option>").join("")}</select></label><p>Archived tasks stay available under Filters. Changing this setting also updates past completions with a recorded date.</p>` : ""}${extra}<h3>Visible fields</h3><p>Hidden fields keep their saved values.</p><div class="grid">${fields}</div>`,
    (d) => {
      if (k === "meal") {
        const selected = slots.filter((v) => d[v]);
        if (!selected.length) throw Error("Choose at least one meal.");
        if (p.time !== d.time || p.remind !== !!d.remind) {
          state.notified = state.dismissed = "";
        }
        Object.assign(p, { slots: selected, remind: !!d.remind, time: d.time });
      }
      if (k === "task") p.archiveDays = Number(d.archiveDays);
      p.fields[k] = Object.keys(fieldGroups[k]).filter((f) => d[f]);
      modal.close();
      commit();
      checkReminder();
    },
  );
}
function categories() {
  const existing = prefs().cats;
  const line = (c, i) =>
    `<div class="sub" data-old="${i}"><input aria-label="Category name" required maxlength="40" value="${esc(c)}" ${i === 0 ? "readonly" : ""}>${i === 0 ? "" : safeButton("remove", "Remove category", "x")}</div>`;
  show(
    "Categories",
    `<p>Rename a category to update its tasks. Removing one moves its tasks to General.</p><div id="cats">${existing.map(line).join("")}</div>${button("newCat", "Add category", "plus")}`,
    () => {
      const rows = [...document.querySelectorAll("#cats .sub")];
      const names = rows.map((r) => r.querySelector("input").value.trim());
      if (
        names.some((n) => !n) ||
        new Set(names.map((n) => n.toLowerCase())).size !== names.length
      )
        throw Error("Use a different name for each category.");
      const changes = new Map(
        rows.map((r, i) => [existing[+r.dataset.old], names[i]]),
      );
      for (const t of state.tasks)
        t.body.cat =
          changes.get(t.body.cat) ||
          (existing.includes(t.body.cat) ? "General" : t.body.cat);
      prefs().cats = names;
      category = "";
      modal.close();
      commit();
    },
  );
  $('[data-act="newCat"]').onclick = () => {
    $("#cats").insertAdjacentHTML("beforeend", line("", -1));
    $("#cats").lastElementChild.firstElementChild.focus();
  };
}
function storagePanel() {
  const p = prefs(),
    photos = allRecords().filter((t) => !t.personal && t.body.photo);
  const stats = (items) =>
    items.length +
    " photo" +
    (items.length === 1 ? "" : "s") +
    " · " +
    (items.reduce((n, t) => n + t.body.photo.bytes, 0) / 1048576).toFixed(2) +
    " MB";
  show(
    "Photo storage",
    `<p>Household · ${stats(photos)}</p><p>Pictures are resized to at most 1,280 pixels and compressed to 350 KB or less. Personal photos and hidden sections are excluded from cleanup.</p>
 <label>Only photos older than (days)<input type="number" name="days" min="1" max="3650" required value="${esc(p.days)}"></label>
 <label>Include<select name="scope"><option value="closed">Completed tasks, bought items & past meals</option><option value="all" ${p.scope === "all" ? "selected" : ""}>All household photos</option></select></label>
 <p id="count"></p>${button("prune", "Delete eligible photos", "trash-2")}<p>Tasks, meals and shopping items will remain.</p>`,
    (d) => {
      p.days = +d.days;
      p.scope = d.scope;
      modal.close();
      commit();
    },
  );
  const form = $("form"),
    prune = $('[data-act="prune"]');
  function eligible() {
    return photos.filter(
      (t) =>
        t.body.photo.created <
          Date.now() - form.elements.days.valueAsNumber * 86400000 &&
        (form.elements.scope.value === "all" ||
          t.body.done ||
          (t.day && t.day < date())),
    );
  }
  function update() {
    const matches = eligible();
    $("#count").textContent = stats(matches) + " eligible";
    prune.disabled = !matches.length || !form.checkValidity();
  }
  form.oninput = update;
  update();
  prune.onclick = () => {
    const matches = eligible();
    if (
      !matches.length ||
      !form.reportValidity() ||
      !confirm("Permanently remove " + stats(matches) + " from the household?")
    )
      return;
    matches.forEach((t) => delete t.body.photo);
    form.requestSubmit();
  };
}
document.onclick = async (e) => {
  const btn = e.target.closest("button"),
    a = btn?.dataset.act;
  if (a === "menu") return document.body.classList.toggle("expanded");
  document.body.classList.remove("expanded");
  if (!a) {
    const line = e.target.closest(".task-line");
    if (line && !btn) line.querySelector(".detail").click();
    return;
  }
  const el = btn.closest("article"),
    id = el?.dataset.id,
    t = records(page).find((i) => i.id === id),
    b = t?.body;
  if (a === "tour") return tour(0);
  if (a === "previousStep") return tour(step - 1);
  if (a === "nextStep")
    return step === steps.length - 1 ? modal.close() : tour(step + 1);
  if (a === "close") return modal.close();
  if (a === "account") return account();
  if (
    [
      "google",
      "sync",
      "invite",
      "copy-link",
      "copy-code",
      "share",
      "revoke",
      "logout",
    ].includes(a)
  ) {
    const act = a;
    try {
      if (act === "google") {
        btn.disabled = true;
        try {
          const settings = await fetch(db.supabaseUrl + "/auth/v1/settings", {
            headers: { apikey: db.supabaseKey },
            cache: "no-store",
          });
          if (!settings.ok)
            throw Error("Could not check Google sign-in. Try again shortly.");
          if (!(await settings.json()).external?.google)
            throw Error(
              "Google sign-in hasn’t been enabled yet. You can still use email.",
            );
          await checked(
            db.auth.signInWithOAuth({
              provider: "google",
              options: { redirectTo: returnUrl },
            }),
          );
        } finally {
          btn.disabled = false;
        }
      } else if (act === "sync") sync(true);
      else if (
        ["invite", "copy-link", "copy-code", "share", "revoke"].includes(act)
      )
        await invitationAction(btn, act);
      else if (act === "logout") {
        if (Object.keys(state.dirty).length)
          throw Error("Sync your changes before signing out.");
        const previous = uid;
        if (hasPush(previous)) {
          try {
            await togglePush(db, previous);
          } catch {
            localStorage.removeItem("td:meal-push");
          }
        }
        await checked(db.auth.signOut({ scope: "local" }));
        localStorage.removeItem("td:" + previous);
        modal.close();
        cache
          .transaction("accounts", "readwrite")
          .objectStore("accounts")
          .delete(previous);
        if (uid !== "demo") await load("demo");
      }
    } catch (e) {
      notify(e.message);
      if (modal.open) $("[role=alert]").textContent = e.message;
    }
    return;
  }
  if (uid !== "demo" && !me() && !modal.open) {
    if (status === "Set up household") return enroll();
    notify("Connecting to your household…");
    return sync(true);
  }
  if (a === "dismiss") {
    state.dismissed = date();
    return commit();
  }
  if (a === "meal-push") {
    btn.disabled = true;
    try {
      await togglePush(db, uid);
      btn.textContent = hasPush(uid)
        ? "Disable background alerts on this device"
        : "Enable background alerts on this device";
    } catch (e) {
      $("[role=alert]").textContent = e.message;
    } finally {
      btn.disabled = false;
    }
    return;
  }
  if (a === "permission") {
    try {
      btn.textContent =
        (await Notification.requestPermission()) === "granted"
          ? "Alerts enabled"
          : "Using in-app reminders";
    } catch {
      btn.textContent = "Using in-app reminders";
    }
    return;
  }
  if (a === "defer") {
    const owner = uid;
    return show(
      "Defer task",
      `<strong>${esc(b.title)}</strong><label>Return on<input type="date" min="${date(1)}" name="until"></label><p>Leave blank to defer indefinitely. Find it under Filters → Deferred.</p>`,
      ({ until }) => {
        if (until && until <= date()) throw Error("Choose a future day.");
        const current = task(id);
        if (uid !== owner || !current || !matches(current.body, "All tasks"))
          throw Error("Task changed. Close this dialog and try again.");
        modal.close();
        setDisposition(current, a, until);
      },
      "Defer",
    );
  }
  if (a === "decline" || a === "resume") return setDisposition(t, a);
  if (a === "assignSprint") return planner.choose(t);
  if (page === "planning" && planner.action(a, btn, (d) => edit(null, d)))
    return;
  if (a.startsWith("set-")) return settingsPanel(a.slice(4));
  if (a === "remove") return btn.parentElement.remove();
  if (a === "sub") {
    $("#subs").insertAdjacentHTML("beforeend", sub());
    $("#subs").lastElementChild.children[1].focus();
    return;
  }
  if (a === "add") return page === "meal" ? pickDay() : edit();
  if (a === "expand") {
    openTask = openTask === id ? null : id;
    render();
    document
      .querySelector('article[data-id="' + id + '"] .detail')
      ?.focus({ preventScroll: true });
    if (openTask) {
      const card = document.querySelector('article[data-id="' + id + '"]');
      const rect = card.getBoundingClientRect();
      const gap = rect.bottom + $("#dock").offsetHeight + 12 - innerHeight;
      if (gap > 0)
        window.scrollBy(0, Math.min(gap, Math.max(0, rect.top - 12)));
    }
    return;
  }
  if (a === "done" && page === "task") return markTask(t, toggleBody(b), b, el);
  if (a === "edit") return edit(t);
  if (a === "viewPhoto")
    return show(
      esc(b.title),
      `<img class="full" alt="Attached photo" src="${b.photo.src}">`,
    );
  if (a === "plan") return plan(btn.dataset.day, btn.dataset.slot);
  if (a === "filters")
    return show(
      "Filter tasks",
      `<label>Show<select name="view">${options(Object.keys(views), view)}</select></label><label>Category<select name="category"><option value="">All categories</option>${options(prefs().cats, category)}</select></label>`,
      (d) => {
        view = d.view;
        category = d.category;
        modal.close();
        render();
      },
      "Apply",
    );
  if (a === "grip" && e.detail === 0) return moveOptions(el);
  if (a === "search") {
    searching = !searching;
    query = "";
    render();
    $("#search")?.focus();
    return;
  }
  if (a === "star") {
    const r = mine();
    if (r.stars.includes(id)) r.stars = r.stars.filter((x) => x !== id);
    else if (r.stars.length < 3) r.stars.push(id);
    else return notify("Remove a star before adding another.");
    return commit();
  }
  if (a === "done" || a === "restore") {
    if (a === "restore") b.deleted = false;
    else {
      b.done = !b.done;
      if (b.subs?.length) {
        if (b.done) b.subs.forEach((pair) => (pair[1] = true));
        else b.subs.at(-1)[1] = false;
      } else if (!b.done && +b.progress === 100) b.progress = 0;
      if (b.done) mine().stars = mine().stars.filter((x) => x !== id);
    }
    return commit();
  }
  if (a in titles) {
    openTask = null;
    if (page === "planning" && a === "task") {
      listMode = "auto";
      view = "All tasks";
      query = category = "";
      searching = false;
    }
    page = a;
    window.scrollTo(0, 0);
  } else if (["prev", "next", "now"].includes(a))
    week = a === "now" ? 0 : week + (a === "next" ? 1 : -1);
  else if (a in views || ["shared", "private", "reset"].includes(a)) {
    if (a === "shared" || a === "private") {
      personal = a === "private";
      listMode = "auto";
    }
    view = a in views ? a : "All tasks";
    query = category = "";
    searching = false;
  } else return;
  render();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.body.classList.remove("expanded");
});
let step = 0;
let steps = [];
const tourSteps = [
  [
    "Start with your list",
    "house",
    "Household · Personal",
    "Switch to Personal for private tasks. Pick Today for a short list or Waiting to see what’s blocked. The line under a task grows with age, reaching full width at 30 days. Tap a task for notes and activity. Check the circle to finish it. Find past work under Recently completed.",
  ],
  [
    "Set priorities",
    "grip-vertical",
    "Press, hold and drag",
    "Use Planning to move tasks between weeks and set weekly limits. In rank views, move a task by its six dots. Tap them for buttons, or focus them and press ↑ or ↓. Combined rank blends your order with stars and other votes. Undo reverses your last move.",
  ],
  [
    "Plan your meals",
    "cooking-pot",
    "Dinner · 7 days",
    "Tap an empty dinner to plan it. Use the gear to include breakfast or lunch and set a daily reminder while Tout Doux is open.",
  ],
  [
    "Shop together",
    "shopping-basket",
    "To buy · In the cart",
    "Add an item with optional quantity, store and price. Filter by store, then check off what’s in your cart. The total includes all priced items in the current list.",
  ],
  [
    "Make it yours",
    "settings",
    "Menu · Household settings",
    "Use Menu sections to choose what appears for your household. Customize fields and categories, or clean up old photos. Personal photos stay out of household cleanup.",
  ],
];
function tour(index) {
  if (index === 0)
    steps = tourSteps.filter(
      ([, symbol]) =>
        (symbol !== symbols.meal && symbol !== symbols.shop) ||
        sectionVisible(symbol === symbols.meal ? "meal" : "shop"),
    );
  step = index;
  const [title, symbol, caption, body] = steps[index];
  show(
    "Quick tour",
    `<div class="tour">
 <div class="illustration">${icon(symbol)}<strong>${caption}</strong><img src="gaston.svg" alt=""></div>
 <small>Step ${index + 1} of ${steps.length}</small><h2>${title}</h2><p>${body}</p>
 <div class="tour-nav">${index ? button("previousStep", "Back", "chevron-left") : button("close", "Skip")}<div aria-hidden="true">${steps.map((_, i) => '<b class="' + (i === index ? "here" : "") + '"></b>').join("")}</div>
 ${button("nextStep", index === steps.length - 1 ? "Done" : "Next", "", "primary")}</div></div>`,
  );
  modal.querySelector('[data-act="nextStep"]').focus();
}
let ready = false,
  checking = false;
function applyRelease() {
  if (
    !ready ||
    !state ||
    document.hidden ||
    modal.open ||
    planner.busy() ||
    drag.busy() ||
    writing ||
    saveFailed ||
    $("input:focus") ||
    $("output:not([hidden])") ||
    document.body.classList.contains("expanded")
  )
    return;
  ready = false;
  sessionStorage.setItem(
    "td:resume",
    JSON.stringify({
      uid,
      page,
      personal,
      view,
      sort,
      week,
      storeFilter,
      category,
      query,
      searching,
      scroll: scrollY,
    }),
  );
  location.reload();
}
async function checkRelease() {
  if (document.hidden || checking) return;
  checking = true;
  try {
    const res = await fetch("./version.json", { cache: "no-store" });
    if (!res.ok) return;
    const { version } = await res.json();
    if (
      version &&
      version !== document.querySelector("meta[name=release]").content &&
      navigator.serviceWorker?.controller
    ) {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
      if (
        !(await caches.has("toutdoux-" + version)) ||
        reg?.installing ||
        reg?.waiting
      )
        return;
    }
    ready =
      !!version &&
      version !== document.querySelector("meta[name=release]").content;
    applyRelease();
  } catch {
  } finally {
    checking = false;
  }
}
window.addEventListener("focus", checkRelease);
document.addEventListener("visibilitychange", checkRelease);
setInterval(checkRelease, 30000);
setInterval(applyRelease, 1000);

addEventListener("online", () => sync());
addEventListener("offline", () => sync());
setInterval(() => {
  if (!document.hidden && !modal.open) sync();
}, 20000);
if ("serviceWorker" in navigator) {
  const worker = navigator.serviceWorker;
  const controlled = !!worker.controller;
  worker.addEventListener("controllerchange", () => {
    if (controlled) checkRelease();
  });
  worker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && navigator.onLine) reg.update().catch(() => {});
      });
    })
    .catch(() => notify("Offline access is unavailable in this browser."));
}
async function start() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  captureInvite();
  const code = callback.get("code");
  const failed = callback.has("error") || fragment.has("error");
  if (code || failed) history.replaceState(null, "", returnUrl);
  let warning = "";
  if (failed) warning = "Sign-in was cancelled or declined. Please try again.";
  else if (code) {
    try {
      await checked(db.auth.exchangeCodeForSession(code));
    } catch {
      warning = "Sign-in could not finish. Try again in the same browser.";
    }
  }
  const { data } = await db.auth.getSession();
  await load(data.session?.user.id || "demo");
  if (uid === "demo" && (pendingCode() || invitationPage)) account();
  if (warning) notify(warning);
}
start();
db.auth.onAuthStateChange((event, session) => {
  if (uid && session && session.user.id !== uid)
    setTimeout(() => {
      if (uid !== session.user.id) {
        modal.close();
        load(session.user.id);
      }
    }, 0);
  if (event === "SIGNED_OUT" && uid && uid !== "demo") {
    modal.close();
    load("demo");
  }
});
