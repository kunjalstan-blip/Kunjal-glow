// Sends the morning / night reminder to every subscribed iPhone in push-subscriptions.json.
import webpush from "web-push";
import { readFileSync } from "node:fs";

const PUBLIC = "BMub49t1ynG7UHGeQl9Kghkxw39R1RQVBv07lm8IADpNKm5p7FHyKw0BqIxJw-j2zK7qS_Iu-tJmIihLIIqYZiw";
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
if (!PRIVATE) { console.log("VAPID_PRIVATE_KEY secret is not set yet. Skipping."); process.exit(0); }
webpush.setVapidDetails("mailto:noreply@example.com", PUBLIC, PRIVATE);

const subs = JSON.parse(readFileSync(new URL("../push-subscriptions.json", import.meta.url)));
if (!subs.length) { console.log("No subscriptions yet. Skipping."); process.exit(0); }

// Today's date in Brisbane (UTC+10, no daylight saving)
const b = new Date(Date.now() + 10 * 3600e3);
const today = b.toISOString().slice(0, 10);
const kind = process.env.KIND || (b.getUTCHours() < 12 ? "am" : "pm");
const days = (a, c) => Math.round((Date.parse(c) - Date.parse(a)) / 864e5);
const PAUSE = { from: "2026-12-06", to: "2027-01-17", essenceBack: "2026-12-21", trip: ["2027-01-03", "2027-01-14"] };
const inPause = today >= PAUSE.from && today <= PAUSE.to;
const onTrip = today >= PAUSE.trip[0] && today <= PAUSE.trip[1];
const cap = s => s[0].toUpperCase() + s.slice(1);

let title, body;
if (kind === "am") {
  title = "Morning routine";
  body = inPause ? "Cleanse, then sunscreen. About 2 minutes." : "Cleanse, Azclear, a little Torriden on your cheeks, then sunscreen.";
  if (onTrip) body += " UV is strong at altitude: reapply every 2 hours outside.";
} else if (inPause) {
  const dow = new Date(today + "T00:00:00Z").getUTCDay();
  const early = today <= "2026-12-20";
  const parts = ["Round Lab wash"];
  if (early || dow === 4 || dow === 0) parts.push("mud wash on beard area and T-zone");
  if (today >= PAUSE.essenceBack) parts.push("Kanebo essence (optional)");
  if (early || days("2026-12-06", today) % 2 === 0) parts.push("Azclear on the beard area");
  parts.push("lip balm");
  if (days("2026-12-02", today) % 3 === 0) parts.push("urea mix on elbows");
  parts.push("urea on heels, then wash your hands twice");
  title = "Night routine: clear-skin night";
  body = cap(parts.join(", ")) + ".";
} else {
  title = "Night routine";
  body = "Open My Skin to see tonight's steps and timers.";
}

const payload = JSON.stringify({ title, body, tag: "skin-" + kind, url: "./" });
for (const sub of subs) {
  try { await webpush.sendNotification(sub, payload, { TTL: 3 * 3600 }); console.log("Sent:", title); }
  catch (e) { console.log("Failed:", e.statusCode, e.body || e.message); }
}
