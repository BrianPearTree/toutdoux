import { monday, weekFor } from "./planning.js";

// Compare local calendar keys at read time, including on offline devices.
// No midnight write or background job is needed for a task to return.
export function inactiveView(body, today) {
  if (body.deleted || body.done) return "";
  if (body.disposition === "declined") return "Won’t do";
  if (
    body.disposition === "deferred" &&
    (!body.deferUntil || body.deferUntil > today)
  )
    return "Deferred";
  return "";
}

export function changeDisposition(body, action, today, until = "") {
  const next = { ...body };
  delete next.deferUntil;
  delete next.disposition;
  if (action === "defer") {
    next.disposition = "deferred";
    next.deferUntil = until;
  } else if (action === "decline") next.disposition = "declined";

  // Release an expired slot on restore, or when the chosen return date
  // already rules out the scheduled week.
  const week = weekFor({ body });
  if (week && week < monday(until || today)) {
    delete next.sprint;
    delete next.sprintOrder;
  }
  return next;
}
