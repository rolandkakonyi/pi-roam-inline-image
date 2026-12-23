# Inline images for Pi Roam

## Setup and checks

Run from the repository root with npm. Use `nvm install` to install and select
CI's Node version from `.nvmrc`, or check `node -v` against `engines.node`
in `package.json`.

```sh
npm ci --ignore-scripts
npm run check
CHROMIUM_BIN=/path/to/chromium npm test
```

`npm run check` runs TypeScript and Pi Roam's plugin checker. For the full
suite, replace `/path/to/chromium` with the Chrome or Chromium executable.
The browser test starts an isolated server with a scripted model. No plugin
installation in a live Pi Roam instance or model credentials are needed.

For fast feedback without a browser, run `node --test test/images.test.ts`.
This covers parsing only. Report any skipped checks and why.

## Change boundaries

- `plugin.json` declares the plugin ID and required Pi Roam plugins. Keep the
  ID in `plugin.ts` in sync. See `README.md` for user-visible behavior.
- `images.ts` extracts local raster paths from Markdown images and inline
  code in the answer. Decode image destinations before rejecting nonlocal
  sources. Preserve first-seen order and prefer Markdown alt text over a
  duplicate code span. Cover parsing changes in `test/images.test.ts`.
- `web.tsx` replaces `AnswerFoot`. Render the built-in footer even when no
  preview loads. Keep the viewer in the transcript without changing routes.
- Resolve relative paths against the session folder on the selected machine.
  Use Pi Roam's `Files` access and fetch only its one-use download URLs, never
  URLs from the answer. Skip non-files and files over 25 MiB before download.
  A missing or undecodable image must not hide valid neighbors.
- Keep gallery order independent of download completion. Abort pending loads
  on cleanup and revoke object URLs on decode failure, late completion after
  cancellation, and gallery teardown.

Exercise file loading and viewer changes in `test/viewer.test.ts`. It copies
an explicit list of plugin files into a temporary directory. Update that list
when adding or renaming runtime modules, or the test server won't have them.
