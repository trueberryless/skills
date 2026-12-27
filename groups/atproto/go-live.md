---
title: Go live without holding your breath
track: release
skill: web-release
effort: small
result: You press the button, calmly
summary: The last look around before real people arrive.
ask: After this, other people depend on it.
fits: [new, existing]
sources:
  - { label: 'The release skill', url: 'https://skills.felixs.dev/skills/web-release' }
  - { label: 'Content security policy', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP' }
---

Get this app ready for its first real people. Change nothing online yourself.

1. Try the main task on the preview address, signed out and signed in, on a phone and on a computer.
2. Check that `/oauth-client-metadata.json` answers with status 200, and that its `client_id` is its own address.
3. Check that the lexicons are published if the app asks for a private space.
4. Set the security headers. An ATproto app has to allow `connect-src https:`, because people can use any PDS.
5. Try export and delete with real data.
6. Explain every line in the browser console.

Then give me the exact commands to deploy, a way to go back, and the list of things only I can check.
