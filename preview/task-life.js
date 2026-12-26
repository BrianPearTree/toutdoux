const dayMs = 86400000;
const dateOnly = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value));
const validTime = (value) =>
  typeof value === "number" && Number.isFinite(new Date(value).getTime());
const createdDay = (b) => (dateOnly(b.createdDay) ? b.createdDay : null);
const calendarDay = (time) => {
  const d = new Date(time);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs;
};
const events = (b) =>
  Array.isArray(b.activity)
    ? b.activity.filter(
        (e) =>
          validTime(e?.at) &&
          typeof e.name === "string" &&
          typeof e.done === "boolean",
      )
    : [];
export function completion(b) {
  if (!b.done) return null;
  const last = events(b).at(-1);
  return last?.done ? last : null;
}
export function isArchived(b, days, now = Date.now()) {
  const event = completion(b);
  return (
    !!event &&
    [30, 60, 90].includes(days) &&
    calendarDay(now) - calendarDay(event.at) >= days
  );
}
function elapsedDays(start, end) {
  return Math.max(0, calendarDay(end) - Date.parse(start) / dayMs);
}
export function ageBar(b, now = Date.now()) {
  const start = createdDay(b);
  if (!start || b.done || b.deleted) return "";
  const days = elapsedDays(start, now);
  const tone =
    days >= 30 ? "red" : days >= 14 ? "orange" : days >= 7 ? "amber" : "green";
  const width = Math.min(100, 10 + days * 3);
  return (
    '<div aria-hidden="true" class="age-bar ' +
    tone +
    '" style="width:' +
    width +
    '%"></div>'
  );
}
export function age(b, now = Date.now()) {
  const start = createdDay(b);
  if (!start) return "Age unknown";
  const end = completion(b)?.at;
  if (b.done && !end)
    return "Created " + new Date(start + "T12:00:00").toLocaleDateString();
  const n = elapsedDays(start, end ?? now);
  if (b.done)
    return n === 0 ? "Same day" : "Took " + n + (n === 1 ? " day" : " days");
  return n === 0 ? "Added today" : n + (n === 1 ? " day old" : " days old");
}
export function recentTasks(tasks, now = Date.now()) {
  const day = calendarDay(now);
  return tasks
    .filter(({ body }) => {
      const event = completion(body);
      return (
        !body.deleted &&
        event &&
        calendarDay(event.at) >= day - 6 &&
        event.at <= now
      );
    })
    .sort(newest);
}
export const newest = (a, b) =>
  (completion(b.body)?.at || 0) - (completion(a.body)?.at || 0);
export function weeklyCount(tasks, now = Date.now()) {
  const monday = calendarDay(now) - ((new Date(now).getDay() + 6) % 7);
  return recentTasks(tasks, now).filter(
    (t) => calendarDay(completion(t.body).at) >= monday,
  ).length;
}
export function logChange(body, member, now = Date.now()) {
  const event = {
    at: now,
    name: member.name,
    id: member.id,
    done: !!body.done,
  };
  body.activity = [...events(body), event];
}
export function toggleBody(b) {
  const body = { ...b, done: !b.done };
  if (b.subs?.length)
    body.subs = b.subs.map(([label], i) => [
      label,
      body.done || i !== b.subs.length - 1,
    ]);
  else if (!body.done && +body.progress === 100) body.progress = 0;
  return body;
}
export function completedText(b) {
  const event = completion(b);
  return event
    ? event.name +
        " · " +
        new Date(event.at).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
    : "Completion date unknown";
}
export function taskDetails(b, esc, enabled, button) {
  const field = (label, value) =>
    value ? "<div><dt>" + label + "</dt><dd>" + esc(value) + "</dd></div>" : "";
  const dates = enabled("dates")
    ? field("Start", b.start) + field("Ready again", b.ready)
    : "";
  const details =
    field(
      "Created",
      (createdDay(b) || "Unknown") + (b.estimatedDay ? " (estimated)" : ""),
    ) +
    dates +
    (enabled("due") ? field("Due", b.due) : "") +
    (enabled("project") ? field("Project", b.project) : "") +
    (b.blocked ? field("Status", "Blocked") : "");
  const notes =
    enabled("notes") && b.notes
      ? '<p class="task-note">' + esc(b.notes) + "</p>"
      : "";
  const subs =
    enabled("subs") && b.subs?.length
      ? '<ul class="steps">' +
        b.subs
          .map(
            ([name, done]) =>
              "<li>" + (done ? "✓ " : "○ ") + esc(name) + "</li>",
          )
          .join("") +
        "</ul>"
      : "";
  const history = events(b)
    .reverse()
    .map(
      (event) =>
        "<li>" +
        esc(event.name) +
        (event.done ? " completed" : " reopened") +
        " · " +
        esc(
          new Date(event.at).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        ) +
        "</li>",
    )
    .join("");
  return (
    '<div class="expanded-task">' +
    notes +
    subs +
    "<dl>" +
    details +
    "</dl>" +
    (history
      ? "<details><summary>Activity · " +
        events(b).length +
        "</summary><ol>" +
        history +
        "</ol></details>"
      : "") +
    button("edit", "Edit task", "pencil", "edit-task") +
    "</div>"
  );
}
export function animateDone(el) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { top, left, width, height } = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.inert = true;
  ghost.removeAttribute("data-id");
  ghost.className = "task-card completion-ghost";
  Object.assign(ghost.style, {
    top: top + "px",
    left: left + "px",
    width: width + "px",
    height: height + "px",
  });
  ghost.querySelector(".circle").textContent = "✓";
  document.body.append(ghost);
  const motion = ghost.animate(
    [
      { opacity: 1 },
      { opacity: 1, offset: 0.42 },
      { opacity: 0, transform: "translateY(-8px)" },
    ],
    { duration: 480, easing: "ease-out" },
  );
  motion.finished.finally(() => ghost.remove());
}
