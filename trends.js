import { completion } from "./preview/task-life.js";
import { monday, weekFor } from "./preview/planning.js";
import { inactiveView } from "./preview/disposition.js";

export function trends(tasks, today, localDay) {
  const start = monday(today);
  const weeks = Array.from({ length: 4 }, (_, i) => ({
    day: new Date(Date.parse(start) - (3 - i) * 604800000)
      .toISOString()
      .slice(0, 10),
    count: 0,
  }));
  let carry = 0;
  for (const t of tasks) {
    const b = t.body;
    if (b.deleted || inactiveView(b, today)) continue;
    const event = completion(b);
    if (event) {
      const day = localDay(event.at);
      const week = weeks.find((w) => w.day === monday(day));
      if (week && day <= today) week.count++;
    } else if (!b.done && weekFor(t) && weekFor(t) < start) carry++;
  }
  return { weeks, carry };
}
export function trendPanel(tasks, today, label) {
  const { weeks, carry } = trends(tasks, today, (at) => {
    const d = new Date(at);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
      .toISOString()
      .slice(0, 10);
  });
  const peak = Math.max(1, ...weeks.map((w) => w.count));
  return `<section class="td-trends"><strong>Completed by week</strong>
    ${weeks.map(({ day, count }, i) => `<div><span>${i === 3 ? "This week" : label(day, { month: "short", day: "numeric" })}</span><span aria-hidden="true"><i style="width:${(100 * count) / peak}%"></i></span><b>${count}</b></div>`).join("")}
    <small>${carry} unfinished from earlier sprints</small></section>`;
}
