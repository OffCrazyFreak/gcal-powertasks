<p align="center">
  <a href="https://powertasks.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/demo/powertasks-dark.svg">
      <img src="docs/demo/powertasks-light.svg" alt="PowerTasks in Google Calendar: tasks take the colour of their list, unfinished ones move to today, priorities and late flags appear, and a task is added from a web page" width="100%">
    </picture>
  </a>
</p>

# PowerTasks

**Colour Google Tasks by list in Google Calendar. Set priorities, search across lists and move unfinished tasks to today with a preview and Undo.**

[Get the free browser extension](https://powertasks.app/)

[![CI](https://github.com/OffCrazyFreak/gcal-powertasks/actions/workflows/ci.yml/badge.svg)](https://github.com/OffCrazyFreak/gcal-powertasks/actions/workflows/ci.yml) [![License: BUSL 1.1](https://img.shields.io/badge/License-BUSL%201.1-blue.svg)](LICENSE) ![Chrome 140+](https://img.shields.io/badge/Chrome%20%26%20Edge-140%2B-4285f4) ![Firefox 142+](https://img.shields.io/badge/Firefox%20%26%20Zen-142%2B-ff7139)

## Description

PowerTasks automatically colours tasks by list so you can tell work, studies and hobbies apart. Use the toolbar or side panel to find tasks, check deadlines and edit several tasks at once.

It is a browser extension with no dependencies and no build step, plus a small sign-in server. The code is source-available under BUSL-1.1. PowerTasks is not made or endorsed by Google.

## Features

### List colours

Each Google Tasks list gets its own colour, so work, studies and home are told apart at a glance. A list can also be hidden from Calendar.

<img src="docs/screenshots/1-list-colours.png" alt="A week of tasks, each in the colour of its list: Work, Studies, Home and Hobbies" width="100%">

### Move to today

Unfinished tasks move to today from the toolbar menu, with a preview and Undo, or with Alt+Shift+M. A moved task can show the day it came from. Check its time after moving it because Google can drop the time.

<img src="docs/screenshots/2-move-to-today.png" alt="Five unfinished tasks moved to today, with an Undo button" width="100%">
<img src="docs/screenshots/move-to-today.gif" alt="A week before and after unfinished tasks move to today" width="100%">

- **Daily move**: does it once a day while the browser is running, optionally not on weekends or before an hour you pick. Lists can opt out, and tasks older than 30 days (your choice) stay.
- **Repeating tasks**: the overdue copy moves and the repeat keeps its days. You can instead restart the repeat from today, which deletes its earlier copies in Google Tasks for good (Undo cannot bring them back), or leave repeating tasks alone.

### Deadline flags

A task past its deadline is flagged, by default with how many days late it is, and Calendar's "Due:" entry takes the list colour.

<img src="docs/screenshots/4-deadlines.png" alt="Two tasks with red tags saying they are three days and one day past their deadline" width="100%">

### Today, search and several at once

The toolbar menu opens on **Today**: late and due tasks from every list, search, and a button to add one. **Select** marks several tasks done, gives them another day or list, or deletes them, with Undo for all but deleting. **Side panel** keeps the same view beside any website.

Click a task name to open it in Google Tasks when a link is available. With single-task colours enabled, click the coloured dot to choose a colour, type a hex code or return to the list colour. In **Lists**, use the dot to recolour a list, the eye to show or hide it, and the list name to change whether unfinished tasks move.

<img src="docs/screenshots/5-today-and-search.png" alt="The toolbar menu finding two tasks for the word plan" width="100%">
<img src="docs/screenshots/7-side-panel.png" alt="The side panel listing today's tasks beside a recipe" width="100%">

Right-click a page, a link or selected text and choose **Add to Google Tasks**.

<img src="docs/screenshots/6-add-from-any-page.png" alt="Selected text on a page added as a task for today" width="100%">

### Priorities and deadlines

Open a task in Calendar to give it a priority (Low, Medium, High, Urgent, shown as bars) or a deadline. Google Tasks has no priorities, so they are kept by PowerTasks and do not show in Google's own apps. A repeating task cannot have a deadline.

**Priority mark** in settings shows a priority as bars, as a coloured left edge or not at all. A task with bars leaves out the "↩" day it started unless you ask for both.

<img src="docs/screenshots/3-priorities.png" alt="Today's tasks sorted from Urgent to Low, each with its priority bars" width="100%">

### Long names

A name that does not fit scrolls under the pointer (or always, or never), and a label shows it in full.

<img src="docs/screenshots/long-names.gif" alt="A long task name scrolling inside its day column">

### Make it yours

<img src="docs/screenshots/8-task-looks.png" alt="The task style setting on Outline, beside outlined tasks" width="100%">

- **Task style**: solid, faded or outlined, with finished tasks faded and struck through.
- **Task colour**: give a single task its own colour from its details in Calendar.
- **Hiding**: hide finished tasks or past events.
- **Progress**: finished tasks counted over 12 weeks, with an optional daily goal.
- **Sync and backup**: settings synced through a hidden folder in your Google Drive if you switch it on, or exported to a file.
- **Move button**: when something is late, Calendar's top bar offers to move it to today.
- **Only what you use**: the move button, the priority and deadline fields on a task, right-click add and the side panel button can each be switched off, and the toolbar menu can open on Lists instead of Today.
- **Shortcuts**: Alt+Shift+C turns the colours off and on.
- If switched on, a moved task's deadline shifts by the same days, and an event keeps its end when you change its start.

PowerTasks warns you when tasks stay without a colour, and "Disconnect" takes back its Google access and clears the local task copies. Your tasks stay in Google Tasks.

## Install

- **Chrome, Brave, Vivaldi, Opera**: [Chrome Web Store](https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod).
- **Edge**: [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hnebejfhdmbknnllnhlhfikfhncopilj).
- **Firefox and Zen** (142 or newer): the listing is in review. Until then, open `about:debugging`, "This Firefox", "Load Temporary Add-on", and pick `extension/manifest.json` from a clone of this repository. It stays until the browser closes.

Then press "Connect Google Tasks" in the toolbar menu and reload any open Calendar tab. Until Google has verified the app, sign-in shows a "Google hasn't verified this app" screen and only 100 people can use it.

Under **More**, use **Help** to write a review in the store you installed PowerTasks from. The link appears for Chrome Web Store and Microsoft Edge Add-ons installs.

### Your own Google client (optional)

To use your own Google client instead: in Google Cloud, create a personal-mode "Web application" OAuth client with the redirect address shown under Advanced in the extension settings, enable the Google Tasks API and the Google Tasks MCP API (and the Google Drive API for settings sync), put the client ID and secret under Advanced, and press Save. Saving both fields empty goes back to one-click sign-in.

A developer can instead run `python3 -I scripts/make-config.py <downloaded client file>`.

### Moving with the computer off (optional)

[apps-script](apps-script/README.md) has a small script for your own Google account that moves unfinished tasks every night.

## Privacy

Your tasks stay in your browser's extension storage and travel only between your browser and Google. Calendar's page scripts never receive task titles. With one-click sign-in, sign-in requests pass through our server, which adds the app's secret and stores nothing. The extension has no analytics or ads; the website counts visits without cookies, outside the EEA, the UK and Switzerland. See the [privacy policy](https://powertasks.app/privacy-policy) and [terms](https://powertasks.app/terms-of-use).

## How it works

The background worker reads Google Tasks (changes only, everything once a day) and keeps them in `chrome.storage.local`, which page scripts cannot read. The content script gets task ids, lists, dates and finished state by message, never titles, and writes one style block for the chips on the page. Chips whose id matches no task are matched by title and day in the background. Google hands out only one copy of a repeating task, so its other copies take the list and colour of a task with the same title, when one list owns that title.

Moving uses Google's Tasks MCP server (`tasksmcp.googleapis.com`), because the Tasks API cannot change a task's day without dropping its time. It has its own task and list ids, so tasks are tied to the stored ones by their web link. Daily moving is off until switched on in settings.

| Folder | Content |
|---|---|
| `extension/background` | sign-in, reading tasks, storage, messages |
| `extension/content` | everything that runs on the Calendar page |
| `extension/shared` | logic without browser state, covered by tests |
| `extension/ui`, `extension/pages` | toolbar menu, settings page and their parts |
| `server` | the sign-in server, home page and privacy policy |
| `apps-script` | the optional Google script that moves tasks nightly with the computer off |

Everything that depends on how Calendar labels its page is in `extension/shared/calendar-format.js`, apart from the `[role="dialog"]` checks in `extension/content/details-popup.js`, and the `/agenda` address and watched attribute in `extension/content/main.js`.

## Sign-in server

`server/worker.js` is a Cloudflare Pages worker at `powertasks.app`. It serves the home page with its fonts, the terms of use, the privacy policy and the page shown after removal, forwards those pages from `powertasks.pages.dev`, hands Chrome's and Edge's sign-in answer back to the extension (`/oauth/callback`) and adds the app's Google secret to token requests, for people without their own client. It reads `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ALLOWED_REDIRECTS` (comma separated redirect addresses) and stores nothing. `python3 -I server/bundle.py <name> <contact address> <output folder>/_worker.js` builds the single file to deploy; the home page's animated tour is in `server/home`, one file per scene, and needs no build of its own. Anyone can start their own Google sign-in through it under the PowerTasks name, and the user still has to allow it on Google's screen; a flood of requests can use up Cloudflare's free daily limit. `extension/shared/broker.js` points the extension at it; it answers any origin, so the manifest needs no permission for it. A client of your own takes precedence.

## Development

```sh
npm test                                  # all tests
npx web-ext lint --source-dir extension   # Firefox checks
python3 -I scripts/package.py             # store zips in dist/, from the last commit
python3 -I design/icon.py                 # redraw the icons (needs Pillow)
python3 design/demo.py                    # redraw the animation above (needs fonttools and brotli)
```

A local Google client can also be set with `python3 -I scripts/make-config.py <downloaded client file>`. Releases and upkeep are in [docs/MAINTAINING.md](docs/MAINTAINING.md), changes in [CHANGELOG.md](CHANGELOG.md).

## Contributing

Issues and pull requests are welcome; read [contributing](.github/CONTRIBUTING.md) first. Report security problems [privately](.github/SECURITY.md). For anything else, write to contact@powertasks.app.

## Attribution

**Created by: Jakov Jakovac**

## Licence

Business Source License 1.1, see [LICENSE](LICENSE): you may use it to organise your own tasks; the licence does not allow selling it or other production use. Each version turns into GPL-3.0-or-later after four years.

## Disclaimer

PowerTasks is a free hobby project, provided "as is", without warranty. It can change and delete your tasks. As far as the law allows, the author is not liable for loss from using it or its source code; this does not cover intent, gross negligence or anything else the law does not let us exclude. See the [terms](https://powertasks.app/terms-of-use).
