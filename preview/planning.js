// All week keys use local calendar dates, with date arithmetic independent of DST.
const addDays = (date, n) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
const valid = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  addDays(d, 0) === d;
export const monday = (d) => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));
export const weekFor = (t) => (valid(t.body.sprint) ? t.body.sprint : "");
export function supplyDates(tasks, today, known = new Map()) {
  let changed = false;
  for (const t of tasks) {
    if (valid(t.body.createdDay)) continue;
    t.body.createdDay = known.get(t.id) || today;
    t.body.estimatedDay = true;
    changed = true;
  }
  return changed;
}
export function planning({
  date,
  esc,
  icon,
  button,
  show,
  modal,
  notify,
  rows,
  rank,
  config,
  saveConfig,
  commit,
  render,
  personal,
  waiting,
  undo,
}) {
  let offset = 0,
    drag = null;
  const start = () => addDays(monday(date()), offset * 7);
  const short = (d) =>
    new Date(d + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  const range = (d) => short(d) + " – " + short(addDays(d, 6));
  const title = (d) =>
    !d
      ? "Backlog"
      : config()[d]?.name ||
        (d === monday(date())
          ? "This week"
          : d === addDays(monday(date()), 7)
            ? "Next week"
            : new Date(d + "T12:00:00").toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              }));
  const label = (d) => (d ? title(d) + " · " + range(d) : "Backlog");
  const active = () => rows().filter((t) => !t.body.deleted && !t.body.done);
  const pos = (t) =>
    Number.isFinite(t.body.sprintOrder) ? t.body.sprintOrder : Infinity;
  const compare = (a, b) =>
    pos(a) - pos(b) || rank(a, b) || a.id.localeCompare(b.id);
  const inLane = (d) =>
    active()
      .filter((t) => weekFor(t) === d)
      .sort(compare);
  const used = () =>
    active().some((t) => weekFor(t) || Number.isFinite(t.body.sprintOrder));
  function group(list, renderRow) {
    const groups = Map.groupBy
      ? Map.groupBy(list, weekFor)
      : list.reduce((m, t) => {
          const key = weekFor(t);
          if (!m.has(key)) m.set(key, []);
          m.get(key).push(t);
          return m;
        }, new Map());
    return [...groups.keys()]
      .sort((a, b) => (a || "z").localeCompare(b || "z"))
      .map(
        (d) =>
          `<div class="sprint-label">${esc(label(d))}<span>${groups.get(d).length}</span></div>${groups
            .get(d)
            .sort(compare)
            .map((t) => renderRow(t, "task"))
            .join("")}`,
      )
      .join("");
  }
  function lane(d) {
    const list = inLane(d);
    const done = d
      ? rows().filter((t) => !t.body.deleted && t.body.done && weekFor(t) === d)
          .length
      : 0;
    const count = list.length + done;
    const cap = config()[d]?.capacity;
    const limited = d && Number.isInteger(cap);
    const over = limited && count > cap;
    return `<div class="lane ${d ? "" : "backlog"} ${over ? "over" : ""}" data-week="${d}">
 <div class="lane-head"><div><strong>${esc(title(d))}</strong><span>${d ? range(d) : "Not scheduled"}</span></div>
 ${d ? `<button data-act="weekConfig" aria-label="Edit ${esc(title(d))} capacity">${icon("pencil")}</button>` : icon("list-checks")}</div>
 <div class="load">${limited ? count + " / " + cap + " planned" : count + (count === 1 ? " task" : " tasks")}${done ? " · " + done + " done" : ""}${over ? " · " + (count - cap) + " over" : ""}</div>
 ${d ? `<div class="capacity"><div style="width:${limited ? Math.min(100, (100 * count) / Math.max(cap, 1)) : 0}%"></div></div>` : ""}
 <div class="deck">${list
   .map(
     (t) => `<div class="ticket" data-ticket="${t.id}">
 <button class="board-handle" type="button" aria-label="Move ${esc(t.body.title)}" data-act="schedule">${icon("grip-vertical")}</button>
 <button class="ticket-title" data-act="schedule">${esc(t.body.title)}<span>${esc([t.body.who, waiting(t.body) ? "Waiting" : "", valid(t.body.due) ? "Due " + short(t.body.due) : ""].filter(Boolean).join(" · "))}</span></button></div>`,
   )
   .join("")}</div>
 <button class="drop-hint" data-act="laneAdd">${icon("plus")} ${d ? "Plan a task" : "New task"}</button></div>`;
  }
  function board() {
    return `<div class="planner-tools"><div class="switch">${button("shared", "Household", "house", personal() ? "" : "active")}${button("private", "Personal", "lock", personal() ? "active" : "")}</div>
 <div class="paging"><button data-act="prevSprint" aria-label="Previous week">${icon("chevron-left")}</button>${button("weekNow", "This week")}<button data-act="nextSprint" aria-label="Next week">${icon("chevron-right")}</button></div></div>
 <p class="board-help">Drag between weeks or tap a task to schedule it. Use the pencil to set a weekly limit.</p>
 <div class="board">${lane("")}${lane(start())}${lane(addDays(start(), 7))}</div>
 ${
   active().filter(
     (t) =>
       weekFor(t) &&
       weekFor(t) !== start() &&
       weekFor(t) !== addDays(start(), 7),
   ).length
     ? `<div class="other-weeks"><small>Other weeks with open tasks</small>${[
         ...new Set(active().map(weekFor)),
       ]
         .filter((d) => d && d !== start() && d !== addDays(start(), 7))
         .sort()
         .map(
           (d) =>
             `<button data-act="jumpWeek" data-day="${d}">${esc(label(d))} · ${inLane(d).length}</button>`,
         )
         .join("")}</div>`
     : ""
 }`;
  }
  function configure(d) {
    const current = config()[d] || {};
    show(
      "Week settings",
      `<p>${range(d)} · ${personal() ? "Personal" : "Household"}</p><label>Week name<input maxlength="40" name="name" placeholder="Weekend projects" value="${esc(current.name)}"></label><label>Task limit<input name="capacity" type="number" min="0" max="999" placeholder="No limit" value="${esc(current.capacity)}"></label><p>Use 0 for a week off. Completed tasks count toward the limit. Going over shows a warning.</p>`,
      (values) => {
        saveConfig({
          ...config(),
          [d]: {
            name: values.name.trim(),
            capacity: values.capacity === "" ? null : +values.capacity,
          },
        });
        modal.close();
        commit();
      },
    );
  }
  function schedule(t, d, at) {
    const from = weekFor(t),
      old = inLane(from),
      before = old.indexOf(t);
    const list = inLane(d).filter((x) => x.id !== t.id);
    const index = Math.max(0, Math.min(at ?? list.length, list.length));
    if (from === d && before === index) return;
    const original = { sprint: t.body.sprint, sprintOrder: t.body.sprintOrder };
    // Assign stable order keys, including any previously unranked backlog cards.
    list.splice(index, 0, t);
    const changes = [];
    list.forEach((item, i) => {
      if (item.body.sprintOrder !== i || weekFor(item) !== d) {
        changes.push({
          id: item.id,
          prior:
            item === t
              ? original
              : {
                  sprint: item.body.sprint,
                  sprintOrder: item.body.sprintOrder,
                },
          index: i,
        });
        item.body.sprint = d;
        item.body.sprintOrder = i;
      }
    });
    const isPrivate = personal();
    commit(true);
    undo("Moved to " + title(d), () => {
      if (isPrivate !== personal())
        return notify("Switch back to the original list to undo.");
      const items = changes.map((c) => rows().find((x) => x.id === c.id));
      if (
        items.some(
          (x, i) =>
            !x || weekFor(x) !== d || x.body.sprintOrder !== changes[i].index,
        )
      )
        return notify("The plan has changed.");
      items.forEach((item, i) => Object.assign(item.body, changes[i].prior));
      commit(true);
    });
  }
  function choose(t) {
    const current = weekFor(t);
    const days = [
      ...new Set([
        current,
        start(),
        addDays(start(), 7),
        ...Array.from({ length: 12 }, (_, i) => addDays(monday(date()), i * 7)),
        ...active().map(weekFor),
      ]),
    ]
      .filter(Boolean)
      .sort();
    show(
      "Schedule task",
      `<strong>${esc(t.body.title)}</strong>
 <label>Sprint<select name="week"><option value="">Backlog</option>${days.map((d) => `<option value="${d}" ${d === current ? "selected" : ""}>${esc(label(d))}</option>`).join("")}<option value="custom">Choose another week…</option></select></label>
 <div id="custom-week" hidden><label>Any date in that week<input name="when" type="date" value="${date()}"></label></div>
 <label>Position<select name="place"></select></label>`,
      (data) => {
        const d = data.week === "custom" ? monday(data.when) : data.week;
        if (d && d !== start() && d !== addDays(start(), 7))
          offset = (Date.parse(d) - Date.parse(monday(date()))) / 604800000;
        modal.close();
        schedule(t, d, +data.place);
      },
      "Move",
    );
    const fields = modal.querySelector("form").elements;
    function positions() {
      const custom = fields.week.value === "custom";
      modal.querySelector("#custom-week").hidden = !custom;
      fields.when.required = custom;
      const d =
        custom && fields.when.value
          ? monday(fields.when.value)
          : fields.week.value;
      const list = inLane(d);
      const index = d === current ? list.indexOf(t) : list.length;
      fields.place.innerHTML =
        list
          .filter((x) => x !== t)
          .map(
            (x, i) =>
              `<option value="${i}">${i + 1} · Before ${esc(x.body.title)}</option>`,
          )
          .join("") +
        `<option value="${list.filter((x) => x !== t).length}">Last</option>`;
      fields.place.selectedIndex = index;
    }
    fields.week.onchange = fields.when.onchange = positions;
    positions();
  }
  function action(a, btn, add) {
    const d = btn.closest(".lane")?.dataset.week;
    const item = active().find(
      (x) => x.id === btn.closest(".ticket")?.dataset.ticket,
    );
    if (a === "weekConfig") configure(d);
    else if (a === "schedule" && item) choose(item);
    else if (a === "laneAdd") {
      const backlog = inLane("");
      if (!d || !backlog.length) add(d);
      else {
        show(
          "Plan a task",
          `<p>${esc(label(d))}</p><label>From backlog<select name="id">${backlog.map((t) => `<option value="${t.id}">${esc(t.body.title)}</option>`).join("")}</select></label>${button("newInWeek", "Create a new task", "plus")}`,
          (data) => {
            modal.close();
            schedule(
              backlog.find((x) => x.id === data.id),
              d,
            );
          },
          "Plan",
        );
        modal.querySelector("[data-act=newInWeek]").onclick = () => {
          modal.close();
          add(d);
        };
      }
    } else if (
      ["prevSprint", "nextSprint", "weekNow", "jumpWeek"].includes(a)
    ) {
      offset =
        a === "jumpWeek"
          ? (Date.parse(btn.dataset.day) - Date.parse(monday(date()))) /
            604800000
          : a === "weekNow"
            ? 0
            : offset + (a === "nextSprint" ? 1 : -1);
      render();
    } else return false;
    return true;
  }
  function reset() {
    if (!drag) return;
    cancelAnimationFrame(drag.frame);
    drag.ghost?.remove();
    drag.card.classList.remove("moving");
    document
      .querySelectorAll(".drop-target,.insert-before")
      .forEach((el) => el.classList.remove("drop-target", "insert-before"));
    drag = null;
  }
  function aim() {
    const { x, y, card, ghost } = drag;
    ghost.style.transform = `translate(${x - 25}px,${y - 23}px)`;
    const lane = document.elementFromPoint(x, y)?.closest(".lane");
    document
      .querySelectorAll(".drop-target,.insert-before")
      .forEach((el) => el.classList.remove("drop-target", "insert-before"));
    drag.lane = lane;
    if (!lane) return;
    lane.classList.add("drop-target");
    const tickets = [...lane.querySelectorAll(".ticket")].filter(
      (x) => x !== card,
    );
    const after = tickets.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return y < r.top + r.height / 2;
    });
    drag.index = after < 0 ? tickets.length : after;
    (tickets[after] || lane.querySelector(".drop-hint")).classList.add(
      "insert-before",
    );
  }
  function scroll() {
    if (!drag?.ghost) return;
    const bottom = innerHeight - document.querySelector("#dock").offsetHeight;
    if (drag.y < 65 || drag.y > bottom - 55) {
      window.scrollBy(0, drag.y < 65 ? -10 : 10);
      aim();
    }
    drag.frame = requestAnimationFrame(scroll);
  }
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".ticket");
    if (
      !card ||
      !e.isPrimary ||
      e.button !== 0 ||
      drag ||
      (e.pointerType === "touch" && !e.target.closest(".board-handle"))
    )
      return;
    const target = e.target.closest("button");
    target.setPointerCapture(e.pointerId);
    drag = { card, x: e.clientX, y: e.clientY, pointer: e.pointerId };
  });
  document.addEventListener("pointermove", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.ghost = drag.card.cloneNode(true);
      drag.ghost.classList.add("flying");
      drag.ghost.inert = true;
      drag.ghost.style.width = drag.card.offsetWidth + "px";
      document.body.append(drag.ghost);
      drag.card.classList.add("moving");
      drag.frame = requestAnimationFrame(scroll);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    aim();
  });
  document.addEventListener("pointerup", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (!drag.ghost) {
      reset();
      return;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    aim();
    const { lane, card, index } = drag;
    const t = active().find((x) => x.id === card.dataset.ticket);
    reset();
    const prevent = (event) => {
      if (card.contains(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    document.addEventListener("click", prevent, true);
    setTimeout(() => document.removeEventListener("click", prevent, true), 100);
    if (lane && t) schedule(t, lane.dataset.week, index);
  });
  document.addEventListener("pointercancel", reset);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") reset();
  });
  window.addEventListener("blur", reset);
  return {
    board,
    action,
    group,
    used,
    choose,
    label,
    busy: () => !!drag,
    reset,
  };
}
