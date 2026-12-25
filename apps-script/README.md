# Nightly moving with the computer off

`Code.js` moves unfinished tasks (up to 30 days late) to today at about 3 a.m. It runs in your own Google account. It does not know about the extension's settings or Undo: edit `MAX_AGE_DAYS`, `SKIP_LISTS`, `MOVE_DEADLINE` and `REPEATING` at the top of the file. If it runs, leave "Move unfinished tasks every day" off in the extension.

It is free and provided "as is", with no warranty. It changes your tasks with no preview and no Undo, and you run it at your own risk, as far as the law allows ([terms](https://powertasks.app/terms-of-use)).

1. Open [Personal mode onboarding](https://console.cloud.google.com/auth/overview/personal), let it create a project, choose "Web application" and keep "Use this client for an AI-powered agent" ticked. Such a client works only for your own account, needs no review and does not expire after 7 days. Enable the Google Tasks API and the Google Tasks MCP API in that project.
2. Create a project at [script.google.com](https://script.google.com/home/projects/create). Paste `Code.js` into `Code.gs`. In Project Settings, show the manifest file and paste `appsscript.json` over it, with `timeZone` changed to yours.
3. In Project Settings, add the script properties `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the client.
4. Run `setup` once. Add the redirect address it logs to the client, then open the sign-in address it logs and allow it.

Google emails you if a nightly run fails. To stop it, delete the trigger under Triggers.
