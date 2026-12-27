---
name: atproto-data
description: Design and publish the records of an ATproto app with airspace - lexicons, collections, record keys, private spaces versus public records, schema changes and the _lexicon DNS record. Use when defining or changing a lexicon, choosing what is public or private, writing records in batches, seeing invalid_scope or "Could not resolve Lexicon", or publishing lexicons.
license: MIT
metadata:
  title: Data
  summary: Decide what your app stores, who can see it, and publish the schemas.
---

# Model data on ATproto

A lexicon is the schema of a record. Once people have records, its shape is a promise to them and to every other app that reads it. Design it slowly and change it rarely.

## Define the records

```ts
// shared/atproto/lexicons.ts
import { defineLexicons, field, record, space } from 'airspace/lexicon'

export default defineLexicons('com.example.garden', {
  plant: record(
    {
      name: field.text({ max: 300 }),
      note: field.text({ max: 3000 }).optional(),
      wateredAt: field.datetime().optional().describe('When the plant was last watered.'),
      createdAt: field.datetime(),
      updatedAt: field.datetime(),
    },
    { key: 'any', description: 'A plant someone takes care of.' },
  ),
  preferences: record(
    { accent: field.text({ max: 9 }).optional(), updatedAt: field.datetime() },
    { key: 'self', description: 'Settings that follow the account.' },
  ),
  vault: space(['plant', 'preferences'], {
    key: 'self',
    title: 'Garden',
    description: 'Private plants and settings.',
  }),
})
```

```ts
// shared/atproto/collections.ts
import { defineCollections, defineSpace, scopesFor } from 'airspace'

import lexicons from './lexicons.ts'

export const collections = defineCollections(lexicons)

export const spaces = { vault: defineSpace(lexicons.vault, { collections }) }

export const baseScopes = scopesFor({ collections })
export const scopes = scopesFor({ collections, spaces, manage: ['create', 'update', 'delete'] })
```

Rules that save you later:

- The namespace is a domain the person controls, reversed. `garden.example.com` becomes `com.example.garden`.
- Give every record `createdAt` and `updatedAt`. Sync needs `updatedAt` to decide between two edits.
- Keep records flat and small. Fields that change on their own should be fields of their own, because that is the level at which edits are merged.
- Point to another record by its record key or AT URI, and handle a pointer whose target is gone.
- Create record keys on the device as TIDs, so a record has its final key while offline. `offline-sync` has a function for it.
- Use the key `self` for something there is only one of.
- Look for a shared schema first, for example in <https://github.com/lexicon-community/lexicon>. Data in a common shape works in other apps.

## Private or public

Records in a repo are public. Anyone can read them without signing in, and deleting one doesn't remove copies that others made.

Private data belongs in a space, a permissioned area of the same account. Spaces are in public beta, and not every PDS has them.

- **Private by default.** Write to the space. If it isn't available, keep the data on the device and say so. Never fall back to public records on your own. Offer it as a choice with a clear explanation.
- **Ask the PDS, not the host name.** `await airspace.vault.supported()` answers for the account that is signed in. Before sign-in, `spacesSupported(service)` from `airspace/oauth` does the same. `service` has to be the PDS from the account's DID document. `https://bsky.social` is only the sign-in host of Bluesky's accounts and always reads as unsupported.
- **Create the space first.** Call `await airspace.vault.manage.ensure()` before the first write. Writing to a space that doesn't exist fails.
- **A space controls access. It doesn't encrypt.** The PDS can read the records. Don't call them encrypted in the interface or the privacy page.
- **No private files.** Blobs uploaded into a space can currently be read through a public endpoint ([atproto#5435](https://github.com/bluesky-social/atproto/issues/5435)). Check whether that is still open before you store images in a space.
- **App passwords don't work for spaces.** Use OAuth.

## Write records

```ts
await airspace.vault.batch((b) => {
  b.plant.create(plant, { rkey })
  b.plant.put(otherRkey, changedPlant)
  b.plant.delete(oldRkey)
})
```

- In a batch, `put` only changes a record that exists. A new one needs `create` with an explicit `rkey`. One wrong operation fails the whole batch.
- A batch holds at most 200 operations. Split larger ones and make each part safe to repeat.
- For a single public record, pass `ifMatch: record.cid` to `put` and `delete`, so an edit from elsewhere isn't overwritten. Spaces have no such option, so read and merge right before you write.
- airspace doesn't cache reads unless you pass `cache`. Leave it out for reads that a sync merges, because an old answer looks like a change.
- `list()` skips records that don't match the schema. Never read a missing record as "deleted" without checking for that, and show or log how many were skipped.
- On a rate limit, wait for as long as the response asks and tell the person why it takes longer.

## Change a schema

The [lexicon rules](https://atproto.com/specs/lexicon) keep old data valid in new apps and new data valid in old ones:

- A new field has to be optional.
- Never rename a field, change its type or remove a required one.
- Never add or change a length limit. Pick generous limits before the first release.
- For anything bigger, define a record with a new name and move the data over.

While the app has no users yet, you can still change everything. Say when that ends.

## Publish the schemas

Reading `references/publishing.md` is worth it before the first deploy. In short: a PDS only grants access to a space, or to a permission set, whose lexicon it can look up. Publish a lexicon right before you deploy the code that asks for it, or sign-in fails with `invalid_scope`. A PDS remembers a failed lookup for a few minutes, so publish before anyone tries.
