import pg from "pg";
import { setVapidDetails, sendNotification } from "web-push";
import { pathToFileURL } from "node:url";

export function allowed(endpoint) {
  const u = new URL(endpoint);
  return (
    u.protocol === "https:" &&
    !u.username &&
    !u.password &&
    !u.port &&
    [
      "fcm.googleapis.com",
      "updates.push.services.mozilla.com",
      "web.push.apple.com",
    ].includes(u.hostname)
  );
}
export async function deliver(db, send = sendNotification) {
  const { rows } = await db.query("select * from public.td_claim_meals()");
  for (const { member_id, url, subscription_keys, day_key } of rows) {
    try {
      if (!allowed(url)) throw Error();
      await send(
        { endpoint: url, keys: subscription_keys },
        JSON.stringify({ day: day_key }),
        { TTL: 1800, timeout: 10000 },
      );
    } catch (e) {
      if ([404, 410].includes(e.statusCode))
        await db.query(
          "delete from public.td_push where member=$1 and endpoint=$2",
          [member_id, url],
        );
      else {
        console.error(
          "Meal reminder delivery failed",
          e.statusCode || "invalid or unavailable endpoint",
        );
        process.exitCode = 1;
      }
    }
  }
}
if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { DATABASE_URL, VAPID_CONTACT, VAPID_PUBLIC, VAPID_PRIVATE } =
    process.env;
  if (!DATABASE_URL) throw Error("Missing DATABASE_URL");
  setVapidDetails(VAPID_CONTACT, VAPID_PUBLIC, VAPID_PRIVATE);
  const db = new pg.Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    await deliver(db);
  } finally {
    await db.end();
  }
}
