# Inline images

Preview local images directly in Pi Roam conversations. A gallery appears
below each finished assistant reply, above Copy and Quote. Click a thumbnail
to open the full-screen viewer without opening a side pane.

![Pi Roam reply with sunset and moonlight thumbnails below the file links](screenshots/inline.png)

## Install

In Pi Roam, open **Plugins** and add `git:github.com/rolandkakonyi/pi-roam-inline-image`
as a source. Or run this while Pi Roam is running:

```sh
pi-roam plugin install git:github.com/rolandkakonyi/pi-roam-inline-image
```

The plugin uses Pi Roam's 1.x API starting at 1.10.0. It replaces the
transcript's `AnswerFoot` component, so it cannot share that slot with
another plugin.

## Use

Ask the assistant to save the images and include their paths in its final
reply. Both Markdown images and backticked paths work:

```markdown
![Sunset](sunset.png)
`moonlight.png`
```

Click a thumbnail, then use the arrow keys to browse, zoom with the mouse
or trackpad, or download the original file. Press Escape to return to chat.

![Sunset open in the full-screen viewer with navigation, download and close controls](screenshots/viewer.png)

## Which images appear?

- PNG, JPEG, GIF, WebP, AVIF, BMP and ICO files up to 25 MiB each.
- Paths can be absolute or relative to the session's main working folder.
  The plugin automatically reads matching files with **your** Pi Roam file
  permissions. It shows the current files, not snapshots of earlier versions.
- Missing, inaccessible or undecodable files are skipped. External URLs are
  not fetched. Images only present in tool output are not part of the gallery.

## Development

Use Node.js 26.15.1 or later and a Chromium-based browser. The browser test
starts an isolated Pi Roam server with a scripted model.

```sh
npm ci --ignore-scripts
npm run check
CHROMIUM_BIN=/path/to/chromium npm test
```

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE) · [Changelog](CHANGELOG.md)
