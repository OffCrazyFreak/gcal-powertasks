# gCal PowerTasks

A personal Opera extension for Google Calendar tasks. Current stage: sign-in test.

## Set up

1. In Google Cloud, create a personal-mode "Web application" OAuth client with the redirect URI `https://nebfilcpfjgdgdbfljaggiecfanlpkbe.chromiumapp.org/` and enable the Google Tasks API.
2. Run `python3 -I scripts/make-config.py <downloaded client file>`.
3. In `opera://extensions`, turn on developer mode and load the `extension` folder unpacked.
4. Open the extension's options page and press "Connect Google Tasks".

## Checks

`npm test`
