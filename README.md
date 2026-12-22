# Inline images

Show a gallery below a finished Pi Roam assistant reply, above Copy and Quote. Click a
thumbnail for Pi Roam's full-screen image viewer. Use the arrow keys to browse,
zoom with the mouse or trackpad, or press Escape to return to the conversation.

## Install

Clone this repository and install its folder from Pi Roam's Plugins page or
run `pi-roam plugin install /path/to/pi-roam-inline-image`. The plugin provides
the transcript's AnswerFoot component; only one plugin can replace it at a time.

## Use

Ask the assistant to save the picture and include a Markdown image or a
backticked file path in its final reply:

```markdown
![Elevation profile](plots/elevation.png)
`plots/route.webp`
```

Paths are absolute or relative to the session's main working folder. The
plugin reads the current files using the viewer's Pi Roam file permissions.
It skips missing, inaccessible or undecodable files and files over 25 MiB.
Supported formats are PNG, JPEG, GIF, WebP, AVIF, BMP and ICO. External URLs
are not fetched. The original reply, including links, stays intact. Images
that exist only in tool output are not part of the reply.

## Development

Use Node.js 26.15.1 or later. Run `npm ci --ignore-scripts`, `npm run check`
and `CHROMIUM_BIN=/path/to/chromium npm test`. The integration test uses a
temporary Pi Roam server and a scripted model.
