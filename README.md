# gCal PowerTasks

A personal Opera extension that colours Google Calendar tasks by their Google Tasks list.

## What it does

- Colours task chips by list. Each list has its own colour and can be hidden, and one switch (or Alt+Shift+C) turns all colouring off.
- Draws tasks solid, faded or outlined, fades and strikes through finished ones, and puts a red ring around tasks whose deadline has passed.
- Lets you give a single task its own colour from its details popup in Calendar.
- Warns on the page, on the toolbar button and in the toolbar menu when task chips stay without a colour, or when tasks are planned for the viewed day but none are on the page. "Copy diagnostics" gives counts and ids, without task titles.
- Moves unfinished tasks to today, from the toolbar menu (with a preview and Undo), with Alt+Shift+M, or once a day while the browser is running. Lists can opt out, old tasks (30 days by default) and repeating tasks stay, and moved tasks say since which day.
- Exports and imports settings as a file.

## Set up

1. In Google Cloud, create a personal-mode "Web application" OAuth client with the redirect URI `https://nebfilcpfjgdgdbfljaggiecfanlpkbe.chromiumapp.org/` and enable the Google Tasks API and the Google Tasks MCP API.
2. Run `python3 -I scripts/make-config.py <downloaded client file>`.
3. In `opera://extensions`, turn on developer mode and load the `extension` folder unpacked.
4. Open the toolbar menu and press "Connect Google Tasks".
5. Reload any Calendar tab that was already open.

## How it works

The background worker reads Google Tasks (changes only, everything once a day) and keeps them in `chrome.storage.local`, which page scripts cannot read. The content script gets task ids, lists, dates and finished state by message, never titles, and writes one style block for the chips on the page. Chips whose id matches no task are matched by title and day in the background. Google hands out only one copy of a repeating task, so its other copies take the list and colour of a task with the same title, when one list owns that title.

Moving uses Google's Tasks MCP server (`tasksmcp.googleapis.com`), because the Tasks API cannot change a task's day without dropping its time. It has its own task and list ids, so tasks are tied to the stored ones by their web link. Daily moving is off until switched on in settings.

| Folder | Content |
|---|---|
| `extension/background` | sign-in, reading tasks, storage, messages |
| `extension/content` | everything that runs on the Calendar page |
| `extension/shared` | logic without browser state, covered by tests |
| `extension/ui`, `extension/pages` | toolbar menu, settings page and their parts |

Everything that depends on how Calendar labels its page is in `extension/shared/calendar-format.js`, apart from the `[data-eventchip]` and `[role="dialog"]` checks in `extension/content/details-popup.js`.

## Checks

`npm test`
