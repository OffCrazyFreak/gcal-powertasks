# AGENTS.md

PowerTasks is a browser extension (Chrome, Edge, Firefox) with no dependencies and no build step, a small Cloudflare Pages sign-in server and an optional Google Apps Script. The readme explains how it works; `docs/MAINTAINING.md` covers releases and upkeep.

## Checks

- `npm test`
- `npx web-ext lint --source-dir extension`
- The undefined-name check in `.github/workflows/ci.yml`

## Rules

- Add no dependencies.
- Put new code that depends on Google Calendar's page in `extension/shared/calendar-format.js`; the readme lists the existing exceptions.
- Settings and task copies outlive updates: keep old saves loading, or add a migration.
- A new permission or host can switch the extension off for users; treat it as a release decision.
- Change the moving rules in the extension and in `apps-script/Code.js` together.
- The licence is source-available (BUSL 1.1), never call it open source.
- Never commit `extension/config.local.json`, client secrets or keys, and never put real task titles or email addresses in code, tests or screenshots.
- When a user-facing feature, claim, image or public URL changes, search the whole site, search descriptions, share images, screenshots, extension UI and manifest, store listings, project README and public profile README. Update affected copies together and report any separate publication still pending.
- Test browser-specific changes in the affected browser package. For Calendar changes check the affected views, and for background changes repeat the flow after the worker restarts. Record which browsers and flows you checked and what remains untested.
