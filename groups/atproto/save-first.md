---
title: Save on the device first
track: sync
skill: offline-sync
effort: medium
result: Every tap answered at once
summary: The network is slow, missing or both. The device is right there.
fits: [new, existing]
sources:
  - { label: 'Dexie', url: 'https://dexie.org/docs/' }
  - { label: 'Storage that stays', url: 'https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist' }
---

Store everything on the device before it goes anywhere else.

1. Use IndexedDB, for example with Dexie. One table per kind of record, with the value and the last synced value in each row.
2. Write each change and its entry in an outbox in the same transaction. If the page closes in between, both are there or neither.
3. Update the interface at once, and show an error if saving fails.
4. Create record keys on the device, so a record has its final key while offline. `createTid` is at https://skills.felixs.dev/files/offline-sync/assets/tid.ts.
5. Ask for persistent storage once there is something worth keeping.
6. Tell other tabs about changes.

Test it by going offline, making a change and reloading.
