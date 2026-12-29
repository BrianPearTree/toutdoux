# Voice capture

This optional integration needs setup outside the web app. Google Home writes to Google Tasks, then a private Apps Script checks for marked reminders. Siri sends dictated text directly. Both create a General backlog task. Only the title transfers. Editing or completing a task in either product does not update the other.

## Prepare the database

1. In your Supabase SQL Editor, run [install.sql](install.sql) once after the main schema. Run [test.sql](test.sql) to verify privacy and retry behavior in a rolled-back transaction. For local Google import tests run `node voice/test.mjs`.
2. Find the intended member with `select id,name from public.td_members;`. Verify their UUID against Authentication if names overlap.
3. Run one statement at a time and save each returned token separately, as a password. Use a different token per person and device. Keep the ID for revocation. These examples create **private** tasks. To explicitly share all imports from that key with the member's household, change false to true when issuing it. Adjust the time zone if needed.

```sql
select * from td_private.issue_voice_key('MEMBER_UUID','google',false,'America/Los_Angeles');
select * from td_private.issue_voice_key('MEMBER_UUID','siri',false,'America/Los_Angeles');
```

Use your Supabase project URL and **publishable** key from Connect. Never use a secret or service-role key. The voice token only allows task creation, but someone with a copy can add unwanted tasks. Keep scripts and Shortcuts private and remove credentials before sharing. Never paste tokens in the repository or chat.

## Google Home

1. For each speaker user, enable personal results and Voice Match. Say “Hey Google, remind me to household task replace the porch light.” Check which signed-in Google account and list received it. Verify that the title starts with “household task”. If the assistant changes those words, adjust the prefix in `markedTitle` before continuing. Use a distinctive marker that won't occur in unrelated reminders.
2. Using that account, create a private standalone project at [Apps Script](https://script.google.com/). Copy [Code.gs](Code.gs) into the editor. In Project Settings enable the manifest file, then replace appsscript.json with [this manifest](appsscript.json). It requests read-only Tasks access plus permission for outbound requests. If using a custom Cloud project, also enable the Google Tasks API there.
3. Add Script Properties named `PROJECT_URL` (https://PROJECTREF.supabase.co without a final slash), `PUBLISHABLE_KEY` and `VOICE_KEY` (the Google token). The default task list is used unless you set `LIST_ID` to another Google Tasks list ID before initialization.
4. Run `initialize` once and authorize it. It records existing task IDs locally, so pre-existing reminders including the test above stay out of Tout Doux. If storage limits are exceeded, stop and use a smaller list in a fresh project.
5. Say a **new** marked reminder and an unrelated reminder. Run `importTasks` manually twice. Sync Tout Doux and check that only the marked task appears once in the intended destination. Check Script Properties for LAST_CHECK, LAST_IMPORT and TOO_LONG (titles exceeding 180 characters skipped on the last poll).
6. Under Triggers add a time-driven trigger for `importTasks` every five minutes. Check Executions for errors. Google Tasks exposes modification time, so adding the marker to a new reminder on a later edit also imports it. Tasks completed before the poll are skipped. Keep the same project and ACCOUNT identifier when rotating keys so retries remain idempotent.

[Google speaker setup](https://support.google.com/googlepixeltablet/answer/9387035?hl=en-GB) · [Tasks list API](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks/list) · [Apps Script Tasks service](https://developers.google.com/apps-script/advanced/tasks)

## Siri

1. In Shortcuts create “Add to Tout Doux”. Add Ask for Input (Text) with “What needs doing?” and save the result as Title. Add Generate UUID for the request ID. If unavailable, use a formatted current timestamp with milliseconds plus a random number. Generate the ID once per dictation and reuse it for any retry.
2. Add Get Contents of URL with `https://PROJECTREF.supabase.co/rest/v1/rpc/td_voice_capture`. Choose POST, header `apikey` set to the publishable key and request body JSON. Add three Text fields. Set `access_key` to the Siri token, `event_id` to the generated ID and `task_title` to Title.
3. If the response equals “Saved” or “Already saved”, speak “Saved to Tout Doux”. Otherwise report that saving could not be confirmed. Test once on the unlocked phone, grant access to your project domain, then say “Siri, Add to Tout Doux”. Confirm the task in the app.

[Run a shortcut with Siri](https://support.apple.com/guide/shortcuts/run-shortcuts-with-siri-apd07c25bb38/ios)

## Status and disconnect

In the SQL Editor, check successful inserts and revoke by key ID. This preserves saved tasks and duplicate protection.

```sql
select id,member,source,personal,last_import from td_private.voice_keys;
delete from td_private.voice_keys where id='KEY_UUID';
```

Remove the Shortcut or delete the Apps Script trigger and project, then revoke the script's Google account access. Updating your Google password or signing out of Tout Doux alone does not revoke a voice token.
