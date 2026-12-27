---
name: offline-sync
description: Store data on the device first and sync it without losing anything - IndexedDB with Dexie, an outbox, three-way merging per field, deletions, several tabs, retries and account switching. Use when building an offline-first or local-first web app, adding sync with a PDS or another backend, or when sync overwrites, duplicates, resurrects or loses data.
license: MIT
metadata:
  title: Offline sync
  summary: Save on the device first, then merge several devices without losing a word.
---

# Save first, then sync without losing anything

Losing what someone wrote is the worst bug an app can have. It rarely happens in one wrong line. It happens because two devices, two tabs or two moments each looked right alone. These rules make the order of events irrelevant.

`assets/merge.ts` and `assets/tid.ts` are small, tested and have no dependencies. Copy them into the project and adapt the types. The examples use airspace, but nothing here depends on it.

## Store

- One database per account, named after the DID, and one for people without an account. Never clear one because another is opened.
- One table per kind of record. A row is `{ rkey, value, base }`. `value` is what the person sees. `base` is the value that the device and the account agreed on after the last sync.
- One `outbox` table with an entry per changed record: `{ key, collection, rkey, op, queuedAt }`. A second change to the same record replaces its entry. For a deletion, keep the `base` and `value` of the deleted row in the entry, so an edit made elsewhere can be recognized.
- Write the row and its outbox entry in the same transaction. If the page closes in between, you have both or neither.
- Update the interface at once, and show an error if the write to the device fails.
- Ask for `navigator.storage.persist()` once there is something worth keeping. Browsers may clear storage otherwise.

## Sync

One run always has the same order: **read, merge, save, send, confirm.**

1. **Read** every record of the account. If any part of the read fails, stop. Half an answer looks like deletions.
2. **Merge** with `planSync`, inside one transaction that reads the rows and the outbox fresh. The person may have typed something while you were reading.
3. **Save** the merged rows in that transaction.
4. **Send** the operations it returns, in batches.
5. **Confirm** each batch: set `base` to what was sent, and remove an outbox entry only if its `queuedAt` is still the same. If it changed, there is a newer edit to send.

Run it on start, shortly after a change, when the connection returns and when the tab becomes visible. Allow one run at a time across tabs with `navigator.locks.request(name, run)`. If a change arrives during a run, run once more afterwards. After a failure, wait longer each time, up to a few minutes.

## Merge

Compare plain values of the same shape on both sides. Pass what comes from the account through one function that keeps the fields of the record and drops what the transport adds, such as `$type`. Otherwise two equal records look different and every sync writes them again.

`mergeRecord(base, mine, theirs)` compares both sides with `base`, field by field:

- Only one side changed a field: take that change.
- Both changed the same field: the newer `updatedAt` wins. With equal times, a fixed rule decides, so both devices pick the same value.
- There is no `base`: the newer record wins as a whole.

A record that is missing on one side is the hard part:

| On the device          | In the account                  | Meaning                             |
| ---------------------- | ------------------------------- | ----------------------------------- |
| new, never synced      | missing                         | create it there                     |
| synced, unchanged      | missing                         | it was deleted elsewhere, remove it |
| synced, changed since  | missing                         | keep the edit, create it again      |
| deleted, in the outbox | the same as before the deletion | delete it there                     |
| deleted, in the outbox | edited elsewhere                | keep the edit, bring it back        |

## An empty account is not a deletion

This mistake wipes real data. A new space, another PDS or a storage that was reset all answer with an empty list. With a `base` from earlier, every record then looks as if it was deleted elsewhere.

Give the storage an identity: write a random `storageId` into a settings record on the first sync, and remember it with the device's data. Pass `isSameStorage: false` to `planSync` when the account has no ID or a different one. Missing records are then uploaded and never removed.

The same applies when you change where data is stored, such as from public records to a private space. That is a new storage, so start without a `base`.

## Things people do

- **Delete a parent on one device while adding a child on the other.** Bring the parent back. A child without a parent is invisible, which is the same as lost.
- **Open an old version.** Keep fields you don't know when you write a record back.
- **Delete everything.** Ask first, name what will be deleted and where, and empty the outbox as well.
- **Import a backup.** Merge it, or say clearly that it replaces the current data.
- **Have a wrong clock.** `updatedAt` only decides when both sides changed the same field, so the damage stays small. Never use it to decide whether something changed at all.

## Tell the truth

Show one quiet status: saved on this device, syncing, saved to your account, offline, or a problem with a way to retry. Never show "saved" for something that is only in memory. If data stays on the device because the account has no private space, say that where the person can act on it.

## Test

Write these before the interface for sync exists. They run in milliseconds with two in-memory sides:

- [ ] Swap which device syncs first. The result is the same.
- [ ] Edit different fields on both devices. Both edits stay.
- [ ] Sync twice in a row. The second run sends nothing.
- [ ] Return an empty account to a device with data. Nothing is removed.
- [ ] Fail after sending and before confirming, then sync again. Nothing is duplicated.
- [ ] Edit a record while it is being sent. The edit is sent afterwards.
