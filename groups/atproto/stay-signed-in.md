---
title: Stay signed in without a connection
track: accounts
skill: atproto-sign-in
effort: small
result: No surprise sign-outs on a train
summary: Being offline and being signed out are different things.
fits: [new, existing]
sources:
  - { label: 'OAuth in the browser', url: 'https://getair.space/docs/oauth' }
---

Make the session survive bad connections.

1. Remember who is signed in, and show the app that way from the first frame.
2. Restore the session in the background, and try again when the connection returns.
3. End the session only when the server says it is over: `TokenRefreshError`, `TokenRevokedError` or `TokenInvalidError`. Everything else is temporary.
4. When it really ends, keep the data on the device and offer to sign in again.
5. Test a reload while offline, and a revoked session.
