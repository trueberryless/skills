---
title: Let people take their data and leave
track: release
skill: web-release
effort: medium
result: A door that opens both ways
summary: People stay more easily where they can leave.
fits: [new, existing]
sources:
  - { label: 'The release skill', url: 'https://skills.felixs.dev/skills/web-release' }
---

Add export, import and delete.

1. Export everything as one file that people can read, with a version number in it.
2. Import merges with what is there, or says clearly that it replaces it. Refuse files from other apps with a helpful message.
3. Delete names what will be removed and where: on this device, in the account, or both.
4. Deleting also empties the outbox, so nothing comes back with the next sync.
5. It works without an account too.

Test the round trip: export, delete everything, import, compare.
