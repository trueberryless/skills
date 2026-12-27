---
title: Keep going when the answer is no
track: accounts
skill: atproto-sign-in
effort: small
result: A sign-in that never dead-ends
summary: Some servers refuse a permission. That shouldn't lock anyone out.
fits: [new, existing]
sources:
  - { label: 'Asking for part of the scopes', url: 'https://getair.space/docs/oauth' }
---

Make sign-in work when the PDS refuses a permission.

1. Remember the handle and the current page before leaving for the PDS.
2. If the sign-in fails because of a scope or a space, try once more with only the basic permissions. Store that you did, so it can't loop.
3. After every sign-in, read which permissions were really granted, and compare them with what the app needs.
4. Without the private space, keep data on the device, say so, and offer one button that asks again.
5. A cancelled sign-in or a network error ends with a clear message and the handle still filled in.

Test all three endings: everything granted, the space refused, and cancelled.
