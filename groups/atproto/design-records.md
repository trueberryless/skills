---
title: Design records you can live with
track: data
skill: atproto-data
effort: medium
result: Data that other apps can read
summary: A lexicon is a promise. Limits and field types can never change once people have data.
fits: [new, existing]
sources:
  - { label: 'Your content model', url: 'https://getair.space/docs/model' }
  - { label: 'Lexicon rules', url: 'https://atproto.com/specs/lexicon' }
  - { label: 'Shared lexicons', url: 'https://github.com/lexicon-community/lexicon' }
---

Design the lexicons of this app with airspace.

1. Look for a shared schema first. Data in a common shape works in other apps.
2. Use a domain I own as the namespace, reversed. If I have none yet, use a placeholder and remind me before real people store data.
3. Define each kind of record in `shared/atproto/lexicons.ts`. Keep records flat, give each one `createdAt` and `updatedAt`, and describe fields whose meaning isn't obvious.
4. Choose generous length limits. They can't be added, raised or removed later.
5. Use the key `self` for something there is only one of, and keys made on the device for everything else.
6. Decide what happens when a record points to another one that is gone.

Show me the records with an example of each before you use them in the app.
