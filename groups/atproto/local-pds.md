---
title: Test sign-in on your own machine
track: accounts
skill: atproto-sign-in
effort: medium
result: Real sign-in, made-up people
summary: You can try the whole flow, consent page included, without a real account.
fits: [new, existing]
sources:
  - { label: 'The airspace repository', url: 'https://github.com/danielroe/airspace' }
---

Test sign-in and private spaces against a PDS on this machine. Follow https://skills.felixs.dev/files/atproto-sign-in/references/local-pds.md.

1. Start the test PDS of airspace. Its accounts exist only on this machine.
2. Read the handle resolver and the PLC address from environment variables that are empty in production.
3. Test the refused space first, before its lexicon can be looked up.
4. Then make the lexicon known to the PDS and test the private space.
5. Use two browser contexts as two devices: write on one, read on the other, edit offline, delete.

Add these as end-to-end tests, and tell me what you couldn't cover.
