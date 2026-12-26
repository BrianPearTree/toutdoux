// Rank only the item being moved. Hidden tasks retain their slots.
export function move(order, visible, id, target) {
  const full = [...new Set([...order, ...visible])];
  const shown = full.filter((item) => visible.includes(item));
  shown.splice(shown.indexOf(id), 1);
  shown.splice(visible.indexOf(target), 0, id);
  let i = 0;
  return full.map((item) => (visible.includes(item) ? shown[i++] : item));
}

export function attachDrag(reorder, openOptions) {
  let drag;
  const stop = (cancel = false) => {
    const d = drag;
    if (!d) return;
    drag = null;
    clearTimeout(d.timer);
    cancelAnimationFrame(d.frame);
    for (const row of d.rows) {
      row.el.classList.remove("lifted", "shifting");
      row.el.style.transform = "";
    }
    if (!cancel && d.active && d.index !== d.start)
      reorder(d.el.dataset.id, d.rows[d.index].el.dataset.id);
    else if (!cancel && !d.active && Math.abs(d.y - d.origin) < 6)
      openOptions(d.el);
  };
  function paint() {
    const d = drag;
    if (!d?.active) return;
    const edge =
      innerHeight - (document.querySelector("#dock").offsetHeight || 0);
    const velocity =
      d.y < 60
        ? -Math.min(15, (60 - d.y) / 3)
        : d.y > edge - 60
          ? Math.min(15, (d.y - edge + 60) / 3)
          : 0;
    if (velocity) window.scrollBy(0, velocity);
    const dy = d.y - d.origin + scrollY - d.scroll;
    d.el.style.transform = "translateY(" + dy + "px)";
    const center = d.rows[d.start].center + dy;
    let next = d.start;
    d.rows.forEach(({ center: mid }, i) => {
      if (i < d.start && center <= mid + 5) next = Math.min(next, i);
      if (i > d.start && center >= mid - 5) next = i;
    });
    if (next !== d.index) {
      d.index = next;
      d.rows.forEach(({ el }, i) => {
        if (i === d.start) return;
        const dir =
          i >= next && i < d.start ? 1 : i <= next && i > d.start ? -1 : 0;
        el.style.transform = "translateY(" + dir * d.height + "px)";
      });
    }
    d.frame = requestAnimationFrame(paint);
  }
  function lift() {
    if (!drag) return;
    drag.active = true;
    drag.el.classList.add("lifted");
    for (const row of drag.rows)
      if (row.el !== drag.el) row.el.classList.add("shifting");
    paint();
  }
  document.addEventListener("pointerdown", (e) => {
    const grip = e.target.closest(".grip");
    if (!grip || !e.isPrimary || e.button !== 0 || drag) return;
    const el = grip.closest("article");
    const rows = [...document.querySelectorAll("#rows article")].map((el) => {
      const r = el.getBoundingClientRect();
      return { el, center: r.top + r.height / 2 };
    });
    const start = rows.findIndex((r) => r.el === el);
    grip.setPointerCapture(e.pointerId);
    drag = {
      el,
      rows,
      origin: e.clientY,
      y: e.clientY,
      scroll: scrollY,
      height: el.offsetHeight,
      start,
      index: start,
      pointer: e.pointerId,
    };
    if (e.pointerType === "touch") drag.timer = setTimeout(lift, 280);
  });
  document.addEventListener("pointermove", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    drag.y = e.clientY;
    if (
      !drag.active &&
      e.pointerType !== "touch" &&
      Math.abs(drag.y - drag.origin) > 4
    )
      lift();
  });
  document.addEventListener("pointerup", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (drag.active) {
      drag.y = e.clientY;
      cancelAnimationFrame(drag.frame);
      paint();
    }
    stop();
  });
  for (const name of ["pointercancel", "lostpointercapture"])
    document.addEventListener(name, (e) => {
      if (drag?.pointer === e.pointerId) stop(true);
    });
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".grip")) e.preventDefault();
  });
  window.addEventListener("blur", () => stop(true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") stop(true);
    if (!e.target.closest(".grip") || !["ArrowUp", "ArrowDown"].includes(e.key))
      return;
    e.preventDefault();
    const el = e.target.closest("article");
    reorder(
      el.dataset.id,
      (e.key === "ArrowUp" ? el.previousElementSibling : el.nextElementSibling)
        ?.dataset.id,
    );
    document
      .querySelector('article[data-id="' + el.dataset.id + '"] .grip')
      ?.focus();
  });
  return { busy: () => !!drag, cancel: () => stop(true) };
}
