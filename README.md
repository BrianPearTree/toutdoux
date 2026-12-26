# Tout Doux

Run from this directory with Python 3.

    python3 -m http.server 4188 --bind 127.0.0.1 --directory docs

Open http://127.0.0.1:4188/ and try the local sample household. Edits stay in that browser. Use the sidebar to sign in with email. If confirmation redirects elsewhere, return here and sign in after confirming. Choose a name and leave the code empty to create a household. The creator can select Invite someone from the account panel. Each link works once for seven days. Share it privately by email draft, copy, or the device share menu. Unused invitations can be revoked. Opening a link fills the invitation code after sign-in in the same tab. Alternatively enter the code manually on first sign-in. Membership is fixed after onboarding.

## Household tools

Open Quick tour below the list or in the menu. Use the gear to configure each section. Dinner is enabled by default. Daily reminders run while the app is open. Shopping prices are line totals in USD. Shared photos are resized before syncing. Review eligible photos under Photo storage before confirming deletion.

Use Household settings → Menu sections to hide Meal plan or Shopping list for everyone. Hiding a section keeps its data and pauses its reminders.

## Weekly planning

Drag a task from the backlog to a Monday–Sunday sprint, or tap it to choose a week and position. Edit a week's name and task limit with its pencil. Completed tasks count toward capacity. Sprint order groups planned tasks chronologically, followed by the backlog. Switch back to either ranking view without losing your plan. Personal week labels and limits stay on this device.

## Task cards

Tap a card to expand notes, subtasks, dates and activity. The line under an active task grows with age, changing color at 7, 14 and 30 days. Older tasks with unknown creation dates use the current date as an editable estimate. Recently completed covers the last seven calendar days. Weekly totals start Monday. Task settings offers automatic archiving after 30, 60 or 90 days. It defaults to Never. Find archived tasks in Filters.

## Design

Household members can edit shared tasks. Personal tasks are private. Drag the six dots in either ranking view, or tap for arrows. On mobile hold the dots briefly before dragging. Undo is available for eight seconds. Household scores sum each member's reciprocal rank plus one point per star. Unranked tasks get no rank points. Category filters preserve the same ordering. Personal ordering stays local. Today includes due dates and today's picks. Ready now excludes blocked tasks and future start or ready dates. Trash retains tasks until restored.

The app caches its shell on localhost or HTTPS. Signed-in tasks and pending writes are cached per account in browser storage. Keep the same browser profile and reconnect before clearing data. Open tabs poll every 20 seconds and refresh on reconnect. Concurrent edits to a task use last write wins. Use one tab for offline changes. Data is unencrypted on the device. Sign out on shared devices after syncing.

## Development

The built app is included. To rebuild with Node 24 run npm ci and npm run release. The build generates a cache version. With the server running, run npx playwright install chromium and node release-test.mjs against the staged /toutdoux/ path on port 4190. The database is already provisioned on cuijydfvrsymtrjnuejh. schema.sql records the initial setup and planner.sql adds the household planner. test.sql uses temporary identities in a rolled-back transaction.

## GitHub Pages

Run `npm run release` to generate versioned assets. Commit the generated docs directory to main in BrianPearTree/toutdoux. In Settings → Pages select Deploy from a branch, main, /docs. The target URL is https://brianpeartree.github.io/toutdoux/. Only publish the generated app files and .nojekyll in docs. Do not put secrets in the repository. All Pages projects under the same hostname share a browser origin, so only use this host alongside trusted sites.

## Google sign-in

1. Set the Google Auth Platform app name to Tout Doux. Create a Web application client with origin `https://brianpeartree.github.io`. Use `https://cuijydfvrsymtrjnuejh.supabase.co/auth/v1/callback` as the authorized redirect URI. Add household members as test users if using Google testing mode.
2. Enable Google in Supabase Authentication → Providers using the client ID and secret directly in the dashboard.
3. In Supabase Authentication → URL Configuration set the Site URL to `https://brianpeartree.github.io/toutdoux/` and allow this exact URL and `http://127.0.0.1:4188/` as redirect URLs. Preserve the trailing slash. Return to the same browser for PKCE, including for email confirmation.
4. Test sign-in on Pages, sign out and sign back in. Verify that an existing account returns to its own household.

To simulate Pages locally, copy docs into a temporary server root as toutdoux/ and serve that root on 127.0.0.1 port 4190. Run `BASE_URL=http://127.0.0.1:4190/toutdoux/ node smoke.mjs` and `node oauth-test.mjs`. The OAuth test simulates provider responses without account credentials.
