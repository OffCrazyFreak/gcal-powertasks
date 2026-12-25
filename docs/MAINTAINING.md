# Maintaining PowerTasks

## Release

1. Raise `version` in `extension/manifest.json` and add the changes to `CHANGELOG.md`, in a pull request.
2. After merging, tag that commit `v<version>` and push the tag. The release workflow tests, builds both zips and publishes a GitHub release.
3. The same workflow then submits to each store whose keys are repository secrets, and skips the rest: `EDGE_CLIENT_ID` and `EDGE_API_KEY` (Partner Center, Publish API; the key expires, so renew it there), `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (addons.mozilla.org, Developer Hub, API keys), `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` and `CWS_REFRESH_TOKEN` (a Google OAuth client with the Chrome Web Store API, scope `chromewebstore`). A skipped store gets the zip by hand. Listing text and pictures are always edited in the stores' dashboards, and stores review each upload, which takes from hours to weeks.

Each store runs independently. After a refusal, check the dashboard first. To retry the latest published package, choose Actions, Release, Run workflow on main and select one store, or run `gh workflow run release.yml --ref main -f store=Edge` (also accepts Chrome or Firefox). Check the latest release version first. Avoid rerunning the whole workflow because it resubmits accepted versions. Older runs still use the original workflow.

`python3 -I scripts/package.py` builds the same zips locally, from the last commit.

## Before changing these

- **Permissions** (`manifest.json`): a new one can switch the extension off in Chrome until the user accepts, and Firefox does not ask about new site access. The sign-in server is deliberately not listed, so it can move without asking users.
- **Saved data**: settings and task copies outlive updates. A changed shape needs a migration in the `onInstalled` handler; `test/settings.test.mjs` holds an old save that must keep loading.
- **Minimum browser versions**: raising them leaves people on older browsers without updates.

## A new store or extension id
Check the public listing before adding its installed id to `extension/pages/settings/review.js`. For Firefox, verify the rating link after approval. Check both stores in Edge because it can install from either one.

Each store assigns its own id, and sign-in works only for registered addresses. Add `https://<id>.chromiumapp.org/` (or Firefox's loopback address shown under Advanced) to `ALLOWED_REDIRECTS` on the sign-in server, then deploy the server again. Chrome and Edge sign in through `https://powertasks.app/oauth/callback`, which must be both in `ALLOWED_REDIRECTS` and on the Google client; it hands the answer only to listed ids. Versions before 0.5.0 also need their own address on the Google client.

## Sign-in server

Build it with `python3 -I server/bundle.py <name> <contact address> <folder>/_worker.js` and deploy that folder to the Cloudflare Pages project `powertasks`. The repository does not show which version is live, so deploy after every merged change to `server/`.
The home page, privacy policy and terms share the fonts, logo and base styles in `server/brand.js` and `server/base.css`. The two reading pages use `server/legal.css`. Styling alone leaves the policy dates unchanged.

When you change the terms or the privacy policy, raise `UPDATED` in `server/legal.js`. If the change to the terms matters to users, raise `TERMS` in `extension/shared/terms.js` to the same day too and release: everyone signed in sees a note once.

When Mozilla approves the Firefox listing, set `FIREFOX_IS_LIVE` in `server/home/stores.js`: the button and the Firefox logo on the home page then link to it. The oldest browser versions in `server/home/store-button.js` follow `extension/manifest.json`. The line on the home page about Google Tasks and Drive stays visible, because Google's review asks for it. The browser logos keep their own colours, as their makers ask; their source's licence is beside them in `server/home/logos`. The home page's fonts are cut to Latin letters; their licences are beside them in `server/home/fonts`.

## Look now and then

- Google Calendar's page is not a public interface. After Google redesigns it, check colouring; selectors are in `extension/shared/calendar-format.js`.
- The nightly script repeats the moving rules of `extension/shared/move-plan.js` and `repeat-plan.js`, `extension/background/move-read.js`, `move-checks.js` and `mover.js`; change both sides.
- Read store policy emails. Keep two-step sign-in and recovery codes for the Google, Mozilla and Microsoft accounts.
- Moving, and giving dated tasks another day, use Google's Tasks MCP server, which has a daily request limit for the whole app. Check its use in Google Cloud as the number of users grows.

## Search and sharing

Keep the public pages in the sitemap and keep old policy links redirecting directly to the new addresses. Check the deployed sitemap, robots file, page titles, descriptions, canonical addresses and share image after a site change. The uninstall page stays out of search. Use Google Search Console and Bing Webmaster Tools to inspect the live addresses.

For a feature change, compare the shipped version in each store with the tour, settings, listing copy, screenshots, project and profile descriptions. Check public pages after publishing. A package upload does not update dashboard copy or images.

The policy pages run the home page task backdrop through `server/reading.js`. Keep the text readable without scripts and the backdrop still when reduced motion is on.
