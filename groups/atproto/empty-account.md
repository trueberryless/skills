---
title: Don't trust an empty account
track: sync
skill: offline-sync
effort: small
result: A reset that can't wipe a year of notes
summary: An empty answer can mean "all deleted" or "brand new". Guessing wrong erases everything.
fits: [new, existing]
sources:
  - { label: 'Validation in airspace', url: 'https://getair.space/docs/validation' }
---

Protect the data on the device from an empty or reset account.

1. Write a random `storageId` into a settings record on the first sync, and remember it on the device.
2. If the account has no ID or a different one, treat it as new. Upload what is missing there, and delete nothing here.
3. Do the same when the place of storage changes, such as from public records to a private space.
4. Don't count records that failed validation as deleted. `list()` skips them.
5. If a parent was deleted on one device while another one added something to it, bring the parent back.

Add a test that returns an empty account to a device full of data. Nothing may disappear.
