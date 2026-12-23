# Reporting a vulnerability

[Report a vulnerability privately on GitHub](https://github.com/rolandkakonyi/pi-roam-inline-image/security/advisories/new).
You can also open **Security and quality → Report a vulnerability** in this
repository. Do not post vulnerability details in a public issue or pull request.

Include the plugin version or commit, the Pi Roam version, the impact and
minimal steps to reproduce the problem. Use sample images and redact private
paths, conversation text, download URLs, credentials and personal information.

## Image previews and file access

Assistant replies can trigger previews without a click. Treat paths in replies
as untrusted input. The plugin must use the viewer's Pi Roam file permissions
on the selected machine and fetch only single-use download URLs issued by
Pi Roam. It must not fetch external URLs from a reply. Report unexpected
network requests or previews that expose files outside those permissions.
