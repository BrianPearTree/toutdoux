// Set only the public VAPID key after installing the delivery worker.
const key = "";
const setting = "td:meal-push";
export const hasPush = (id) => localStorage.getItem(setting) === id;
export function pushControl(id) {
  if (!key || id === "demo" || !window.PushManager || !navigator.serviceWorker)
    return "";
  return (
    '<button type="button" data-act="meal-push">' +
    (hasPush(id) ? "Disable" : "Enable") +
    " background alerts on this device</button>"
  );
}
export async function togglePush(db, id) {
  const enable = !hasPush(id);
  if (enable && (await Notification.requestPermission()) !== "granted")
    throw Error("Allow notifications in your browser first.");
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active)
    throw Error("Reload to activate background reminders.");
  const manager = registration.pushManager;
  let sub = await manager.getSubscription();
  if (!enable) {
    if (sub) {
      const { error } = await db
        .from("td_push")
        .delete()
        .eq("member", id)
        .eq("endpoint", sub.endpoint);
      if (error) throw error;
      await sub.unsubscribe();
    }
    localStorage.removeItem(setting);
    return;
  }
  if (sub && localStorage.getItem(setting) !== id) await sub.unsubscribe();
  sub = await manager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  const { endpoint, keys } = sub.toJSON();
  const { error } = await db
    .from("td_push")
    .upsert({
      member: id,
      endpoint,
      keys,
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
  localStorage.setItem(setting, id);
}
