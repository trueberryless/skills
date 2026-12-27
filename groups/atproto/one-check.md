---
title: Check everything with one command
track: release
skill: web-release
effort: medium
result: Green means ready
summary: If checking is easy, it happens.
fits: [new, existing]
sources:
  - { label: 'Playwright', url: 'https://playwright.dev/docs/intro' }
  - { label: 'Hardening GitHub Actions', url: 'https://docs.github.com/en/actions/reference/security/secure-use' }
---

Give this project one command that checks everything.

1. Add `check:all` with formatting, lint, type check, unused code and unit tests, and `test:e2e` for the built app.
2. Test what can lose data or show something wrong: merging, dates, parsing and permissions.
3. End-to-end tests cover the main task, a reload, offline use and deleting something.
4. Run the same commands in CI. Give the workflow read access only, pin actions to a commit and install with a frozen lockfile.
5. Write both commands into `AGENTS.md`.
6. Break something on purpose and make sure the check fails. Then undo it.

Never lower a threshold or skip a test to get a green run.
