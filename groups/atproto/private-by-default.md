---
title: Keep private things private
track: data
skill: atproto-data
effort: medium
result: Nobody publishes by accident
summary: Everything in a normal repo is public. A space keeps it between the person and the app.
ask: Private spaces are in public beta and can still change.
fits: [new, existing]
sources:
  - { label: 'airspace, spaces', url: 'https://getair.space/docs/spaces' }
  - { label: 'What spaces are', url: 'https://atproto.com/guides/spaces' }
---

Store personal data in a private space of the account.

1. Find out which records are written publicly today, and which of them shouldn't be.
2. Declare a space for the private ones and create it with `manage.ensure()` before the first write.
3. Ask the PDS of the account with `supported()`. Never decide by host name: `bsky.social` is only a sign-in host and always says no.
4. If there is no space, keep the data on the device and say so. Offer public records only as a choice, with a clear explanation. Never switch on your own.
5. Don't call it encrypted. A space controls who gets access, and the PDS can still read the records.
6. Check whether files in a space are still readable by everyone (https://github.com/bluesky-social/atproto/issues/5435) before you store any.

Prove it: sign in, write something, and show me that `com.atproto.repo.listRecords` returns no private record.
