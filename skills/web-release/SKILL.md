---
name: web-release
description: Get a web app ready for real people - tests, CI, offline support and updates, security headers, privacy page, link previews, llms.txt and a deploy checklist. Use when preparing a launch or deploy, setting up checks and CI for a web app, adding a PWA or service worker, fixing stale versions after a deploy, or asking what is still missing before going live.
license: MIT
metadata:
  title: Release
  summary: Tests, updates, privacy and the last checks before real people arrive.
---

# Release a web app

Do this in small steps, each with its own commit. Ask before anything that reaches the outside: pushing, deploying, publishing, changing DNS. Give the person the exact commands for those.

## Checks

One command runs everything that CI runs, for example `check:all`: formatting, lint, type check, unused code, and unit tests. A second one builds the app and runs the end-to-end tests. Put both into `AGENTS.md`, so every agent and person finds them.

- **Unit tests** cover rules that can lose data or show something wrong: merging, dates, parsing, permissions.
- **End-to-end tests** run against the production build. Cover the main task, a reload, offline use, and deleting something.
- **Accessibility:** axe on every page, in both themes.
- **Small screens:** every page at 320px, asserting that `document.documentElement.scrollWidth` isn't larger than `window.innerWidth`.
- A fixed bug gets a test that fails without the fix. Never lower a threshold or skip a test to get a green run.

In CI, give the workflow only `contents: read`, pin actions to a commit, install with a frozen lockfile and run the jobs in parallel.

## Offline and updates

A service worker makes the app open without a network. It can also keep people on an old version for weeks, so decide how updates arrive before adding one:

- Pages come from the network first, with the cached shell after a few seconds or when offline. Files with a hash in their name come from the cache.
- Never cache API answers, sign-in redirects or the OAuth metadata in the shell.
- Install a new version in the background. Switch at the next page change or while the tab is hidden, and never while someone is typing or has a dialog open.
- A normal reload always shows the latest version. Test that with two builds.
- Database changes on the device need an upgrade step, and a tab with the old version has to close its connection. Dexie does this on `versionchange`.

## Security and privacy

- Set a content security policy, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `frame-ancestors 'none'`. An ATproto app has to allow `connect-src https:`, because people can use any PDS.
- Never render text from a record as HTML. Allow only `https:` links from data.
- Host fonts and scripts yourself, so no third party learns who visits.
- Write a privacy page in plain words: what is stored, where, who can read it, which services see something, how to export and delete. Check every sentence against the code.

## Link previews and discovery

- Each page has its own title, description and canonical address.
- A preview image has 1200 × 630px, an absolute address and an alt text. Large text, one idea.
- An icon as SVG, plus a PNG for phones. A web manifest if people should install the app.
- `robots.txt`, a sitemap for public pages, and `llms.txt` if there is text that an agent could use.
- A 404 page with a way back, sent with status 404.

## Before going live

- [ ] The main task works on a real phone, signed out and signed in.
- [ ] It works on the preview address, including sign-in.
- [ ] Lexicons are published, if the app asks for spaces or permission sets. See `atproto-data`.
- [ ] `/oauth-client-metadata.json` answers with status 200 as JSON, and its `client_id` is exactly its own address.
- [ ] Export and delete work with real data.
- [ ] The first page has no layout shift, and you can explain every line in the browser console.
- [ ] Someone who hasn't seen the app before has tried it while you watched.

Tell the person which points you checked and which are left for them.
