---
title: Set up the project once, properly
track: plan
skill: atproto-app
effort: medium
result: A running app with checks from day one
summary: Most of the setup is routine. A few files are easy to get wrong, and those are written down.
fits: [new]
sources:
  - { label: 'airspace, getting started', url: 'https://getair.space/docs' }
  - { label: 'Nuxt installation', url: 'https://nuxt.com/docs/getting-started/installation' }
---

Set up a new project for this app.

1. Use the stack I name. Without a preference, use Nuxt, Nuxt UI, Tailwind and airspace, and follow https://skills.felixs.dev/files/atproto-app/references/nuxt.md for the files that are easy to get wrong.
2. Install the newest stable versions, but check the peer range of airspace first. `@atproto/oauth-client-browser` can be too new for it.
3. With airspace 0.2.0, override `@atproto/lex-schema` to `^0.4.0`. Otherwise every call to a private space fails with `Invalid lexicon`.
4. Add formatting, lint, type check, unit tests and end-to-end tests, and one command that runs them all.
5. Put every text of the interface into one message file.
6. Build one page that works, open it, and run all checks.

Tell me which versions you installed and which checks pass.
