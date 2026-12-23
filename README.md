# PowerTasks

A browser extension that colours Google Calendar tasks by their Google Tasks list.

## What it does

- Colours task chips by list. Each list has its own colour and can be hidden, and one switch (or Alt+Shift+C) turns all colouring off.
- Draws tasks solid, faded or outlined, fades and strikes through finished ones, and puts a red ring around tasks whose deadline has passed.
- Lets you give a single task its own colour from its details popup in Calendar.
- Warns on the page, on the toolbar button and in the toolbar menu when task chips stay without a colour, or when tasks are planned for the viewed day but none are on the page. "Copy diagnostics" gives counts and ids, without task titles.
- Moves unfinished tasks to today, from the toolbar menu (with a preview and Undo), with Alt+Shift+M, or once a day while the browser is running. Lists can opt out, old tasks (30 days by default) and repeating tasks stay, and moved tasks say since which day.
- Exports and imports settings as a file.

## Set up

1. Load the extension. Chrome, Edge, Brave, Vivaldi and Opera 140-based or newer: turn on developer mode on the extensions page and load the `extension` folder unpacked. Firefox and Zen 142 or newer: open `about:debugging`, "This Firefox", "Load Temporary Add-on", and pick `extension/manifest.json`.
2. Press "Connect Google Tasks", then reload any Calendar tab that was already open. Until Google has verified the app, sign-in shows a "Google hasn't verified this app" screen and only 100 people can use it.

To use your own Google client instead: in Google Cloud, create a personal-mode "Web application" OAuth client with the redirect address shown under Advanced in the extension settings, enable the Google Tasks API and the Google Tasks MCP API, put the client ID and secret under Advanced, and press Save. Saving both fields empty goes back to one-click sign-in.

A developer can instead run `python3 -I scripts/make-config.py <downloaded client file>`.

`python3 -I scripts/package.py` writes the store zips to `dist/`, without the local client. `python3 -I design/icon.py` redraws the icons (needs Pillow).

## Licence

Business Source License 1.1, see `LICENSE`: you may use it to organise your own tasks; other production use, such as selling it, needs a commercial licence. Each version turns into GPL-3.0-or-later after four years.

## Sign-in server

`server/worker.js` is a Cloudflare Pages worker at `powertasks.pages.dev`. It serves the terms of use and privacy policy and adds the app's Google secret to token requests, for people without their own client. It reads `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ALLOWED_REDIRECTS` (comma separated redirect addresses) and stores nothing. `python3 -I server/bundle.py <name> <contact address> <output folder>/_worker.js` builds the single file to deploy. Anyone can start their own Google sign-in through it under the PowerTasks name, and the user still has to allow it on Google's screen; a flood of requests can use up Cloudflare's free daily limit. `extension/shared/broker.js` points the extension at it, and the manifest's `host_permissions` lists it. A client of your own takes precedence.

## How it works

The background worker reads Google Tasks (changes only, everything once a day) and keeps them in `chrome.storage.local`, which page scripts cannot read. The content script gets task ids, lists, dates and finished state by message, never titles, and writes one style block for the chips on the page. Chips whose id matches no task are matched by title and day in the background. Google hands out only one copy of a repeating task, so its other copies take the list and colour of a task with the same title, when one list owns that title.

Moving uses Google's Tasks MCP server (`tasksmcp.googleapis.com`), because the Tasks API cannot change a task's day without dropping its time. It has its own task and list ids, so tasks are tied to the stored ones by their web link. Daily moving is off until switched on in settings.

| Folder | Content |
|---|---|
| `extension/background` | sign-in, reading tasks, storage, messages |
| `extension/content` | everything that runs on the Calendar page |
| `extension/shared` | logic without browser state, covered by tests |
| `extension/ui`, `extension/pages` | toolbar menu, settings page and their parts |
| `server` | the sign-in server and privacy policy |
| `apps-script` | the optional Google script that moves tasks nightly with the computer off |

Everything that depends on how Calendar labels its page is in `extension/shared/calendar-format.js`, apart from the `[data-eventchip]` and `[role="dialog"]` checks in `extension/content/details-popup.js`.

## Checks

`npm test`
