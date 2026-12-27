---
title: Keep accounts apart
track: accounts
skill: atproto-sign-in
effort: small
result: Two people, one laptop, no mix-ups
summary: Handles change and laptops are shared. Data has to stay with its owner.
fits: [new, existing]
sources:
  - { label: 'Accounts and DIDs', url: 'https://atproto.com/specs/did' }
---

Make sure data of different accounts never mixes.

1. Identify people by their DID. Handles can change, so only show them.
2. Give every account its own database on the device, and one more to people without an account.
3. After the first sign-in, ask whether to bring over what was made before. Copy it, and delete the original only once the copy is saved.
4. Signing out keeps the data by default. Offer to remove it for shared computers, and warn if something isn't synced yet.
5. Only return to a stored page if it belongs to the app: it starts with `/` and not with `//`.

Test it with two accounts, signed in one after the other.
