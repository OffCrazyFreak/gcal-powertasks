# Nightly moving with the computer off

`Code.js` moves unfinished tasks (up to 30 days late, not repeating ones) to today at about 3 a.m. It runs in your own Google account. It does not know about the extension's settings or Undo: edit `MAX_AGE_DAYS`, `SKIP_LISTS` and `MOVE_DEADLINE` at the top of the file. If it runs, leave "Move unfinished tasks every day" off in the extension.

1. In [Google Cloud](https://console.cloud.google.com/auth/clients), in your own project with the Tasks MCP API enabled, set the app's publishing status to "In production" (in "Testing" the sign-in stops working after 7 days), then create a "Web application" client and tick "Use this client for an AI-powered agent".
2. Create a project at [script.google.com](https://script.google.com/home/projects/create). Paste `Code.js` into `Code.gs`. In Project Settings, show the manifest file and paste `appsscript.json` over it, with `timeZone` changed to yours.
3. In Project Settings, add the script properties `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the client.
4. Run `setup` once. Add the redirect address it logs to the client, then open the sign-in address it logs and allow it.

Google emails you if a nightly run fails. To stop it, delete the trigger under Triggers.
