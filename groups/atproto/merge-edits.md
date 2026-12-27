---
title: Merge two devices, field by field
track: sync
skill: offline-sync
effort: large
result: Both edits survive
summary: The phone changed the title, the laptop the note. Nobody should lose.
fits: [new, existing]
sources:
  - { label: 'Concurrent writes in airspace', url: 'https://getair.space/docs/reading-and-writing' }
  - { label: 'Web Locks', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API' }
---

Sync this app without overwriting anyone's work.

1. Copy https://skills.felixs.dev/files/offline-sync/assets/merge.ts and adapt the types. It is small, tested and has no dependencies.
2. Always read, merge, save, send, confirm, in that order. If reading fails halfway, stop. Half an answer looks like deletions.
3. Merge inside one transaction that reads the rows and the outbox again. Someone may have typed in the meantime.
4. Remove an outbox entry only if it hasn't changed since you sent it.
5. In an airspace batch, use `create` with a key for new records. `put` only changes records that exist.
6. Run one sync at a time across tabs with `navigator.locks`, and wait longer after each failure.

Write the tests first: swap which device syncs first, edit different fields, sync twice, and fail between sending and confirming.
