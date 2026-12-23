# Contributing to PowerTasks

Bug reports, ideas and code are welcome. For anything larger than a small fix, open an issue first so we can agree on the direction.

## Work on the code

1. Fork the repository and create a branch from `main`, named like `fix/short-description`.
2. Load the `extension` folder unpacked (see the [readme](../README.md#install)). There is no build step.
3. Run `npm test`. Keep the project free of dependencies.
4. If you change how Calendar is read, keep it in `extension/shared/calendar-format.js`.
5. If you change what is saved in the browser, keep earlier saves loading, or add a migration. See [maintaining](../docs/MAINTAINING.md).
6. Open a pull request into `main`. Add screenshots for visible changes, with made-up tasks only.

Never include task titles, email addresses, client secrets or `config.local.json`.

## Rights to your contribution

PowerTasks is source-available under the Business Source License 1.1, and its author also licenses it commercially. By contributing you keep your copyright, and you grant Jakov Jakovac a perpetual, worldwide, irrevocable, royalty-free licence to use, copy, modify, sublicense and relicense your contribution under any terms, including commercial ones, together with a licence to any patent claims it needs. You confirm that you wrote it or otherwise have the right to grant this. The pull request template asks you to tick that you agree.
