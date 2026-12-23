# Contributing to Inline images

## Before you start

Small fixes and documentation improvements can go straight to a pull request.
For a significant feature, API change or redesign, open a
[GitHub issue](https://github.com/rolandkakonyi/pi-roam-inline-image/issues)
first to discuss the problem and approach. [Report vulnerabilities privately](SECURITY.md),
never in public issues or pull requests.

## Run the checks

From the repository root, follow the [development instructions](README.md#development)
to install dependencies with npm and run the checks. Use `nvm install` to
select the Node version in `.nvmrc`. Point `CHROMIUM_BIN` at your Chrome or
Chromium executable. The tests need neither model credentials nor a plugin
installation in a live Pi Roam instance.

For quick feedback on Markdown parsing, run `node --test test/images.test.ts`.
This skips the viewer. The required `check` job runs `npm run check` (TypeScript
and Pi Roam's plugin checker) and `npm test` (parser and browser tests).

## Make a focused change

Follow the surrounding code and avoid unrelated refactors. Explain why any
new dependency is needed and request only the permissions the feature needs.
Use synthetic images and paths in examples and tests. Never commit credentials,
private conversations or sensitive files.

Add a regression test for bug fixes where practical. Cover path parsing in
`test/images.test.ts` and file loading or viewer behavior in `test/viewer.test.ts`.
Update the [README](README.md) when user-visible behavior changes.

## AI-assisted contributions

AI assistance is welcome. Follow [AGENTS.md](AGENTS.md) and make sure you
understand, review and validate everything you submit. Leave out speculative
changes and unreviewed output.

## Submit a pull request

Keep each PR to one logical change. Use descriptive, imperative commit messages.
Explain the problem, the result and how you tested it, including any checks you
skipped and why. Include screenshots for visual changes, using sample data.
Call out compatibility risks, new dependencies or permission changes. Address
relevant review feedback and make sure the required CI check passes.

## Licensing

Contributions follow the project's [MIT license](LICENSE). Preserve third-party
licenses and attribution.
