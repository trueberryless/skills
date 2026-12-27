---
title: Change a schema without breaking anyone
track: data
skill: atproto-data
effort: small
result: Old data that still opens
summary: People don't update on the same day, and their records never do.
fits: [existing]
sources:
  - { label: 'How lexicons may change', url: 'https://atproto.com/specs/lexicon' }
  - { label: 'Validation and migrations', url: 'https://getair.space/docs/validation' }
---

Check a change to the lexicons of this app before it ships.

1. Compare the lexicons with the published version, or with the last release.
2. Allow only what the rules allow: new optional fields. No renames, no new types, no changed limits, no removed required fields.
3. For anything bigger, define a record with a new name. Read both, write the new one, and move old records over in small steps that can be repeated.
4. Keep fields you don't know when you write a record back. A newer version may have added them.
5. Add a test that reads a record of the old shape.

List every change and say whether it is safe, and why.
