---
title: Open without a connection
track: release
skill: web-release
effort: large
result: An app that is always there
summary: A service worker opens the app in a tunnel. A bad one keeps people on last month's version.
ask: A service worker stays in people's browsers, also when it is wrong.
fits: [new, existing]
sources:
  - { label: 'Service worker lifecycle', url: 'https://web.dev/articles/service-worker-lifecycle' }
---

Make this app open and work offline.

1. Tell me first how updates will reach people, and how a broken version can be replaced.
2. Pages come from the network first, and from the cache after a few seconds or when offline. Files with a hash in their name come from the cache.
3. Never cache API answers, sign-in redirects or the OAuth metadata.
4. Install a new version in the background. Switch on the next page change or while the tab is hidden, never while someone is typing.
5. A normal reload always shows the latest version.
6. When the database on the device changes, add an upgrade step and close old tabs' connections.

Test it with two builds: open the first, deploy the second, reload.
