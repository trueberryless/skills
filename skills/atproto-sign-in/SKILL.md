---
name: atproto-sign-in
description: Add ATproto OAuth sign-in to a browser app with airspace - client metadata, scopes, private-space permission with a fallback, restoring sessions offline, switching accounts and signing out. Use when building or debugging login with a Bluesky or Atmosphere account, handles, redirect loops, invalid_scope, sessions that vanish, or sign-in on localhost and deploy previews.
license: MIT
metadata:
  title: Sign-in
  summary: Let people use the account they already have, and handle a no kindly.
---

# Sign in with an Atmosphere account

People sign in at their own PDS and give the app a list of permissions. The app never sees a password, so never build a password field for it.

`airspace/oauth/browser` handles the protocol. What is left to you is everything around it: when to ask, what to do when the answer is no, and how it feels when the network is gone.

## The pieces

```ts
// shared/atproto/oauth.ts
import { baseScopes, scopes } from './collections.ts'

export function clientMetadataOptions(baseUrl: string) {
  return {
    baseUrl,
    metadataPath: '/oauth-client-metadata.json',
    name: 'Garden',
    redirectPath: '/',
    scopes,
  }
}

export const fallbackScopes = baseScopes
```

1. **Metadata route.** Serve `clientMetadata(clientMetadataOptions(origin))` from `airspace/oauth/metadata` at `/oauth-client-metadata.json`. Build `origin` from the request, so previews work under their own address. The PDS fetches this file, so it can't sit behind a password or a login.
2. **Client.** Call `createBrowserOAuth({ ...clientMetadataOptions(location.origin), allowHttp: location.protocol === 'http:' })` once, in the browser only.
3. **Start.** Call `oauth.init()` on load. It handles the redirect back, restores a stored session, or returns `null`.
4. **Client for data.** Pass the result on: `createAirspace({ identity: result.did, collections, spaces, session: result.session })`.
5. **Sign in** with `oauth.signIn(handle)` and **sign out** with `oauth.revoke(did)`.

Use the same options for the route and the client. If they differ, the PDS refuses the request.

## Ask for little, and survive a no

`scopesFor` lists exactly the collections of the app. Don't use `transition:generic`, which grants access to the whole account.

A `space:` permission can fail the entire sign-in: when the PDS has no spaces, or when the lexicon of the space isn't published. Handle it like this:

1. Remember the handle and the current page in `sessionStorage`, then call `signIn(handle)` with all scopes.
2. If starting it or returning from it fails with a message about a scope or a space, sign in once more with `{ scopes: fallbackScopes }`. Store that you did, so it can't loop.
3. After any sign-in, read what was really granted. `(await session.getTokenInfo()).scope` is the list. Compare it with what you need instead of assuming.
4. Without the space permission, keep private data on the device, say so, and offer a button that asks again.

Only treat scope errors this way. A cancelled sign-in or a network error should end with a clear message and the handle still filled in.

## Being offline is not being signed out

Keep the DID and handle in `localStorage`, and show the app as signed in from the first frame. Connect in the background and try again when the connection returns.

End the session only when the server says that it is over, which is a `TokenRefreshError`, `TokenRevokedError` or `TokenInvalidError` from `@atproto/oauth-client-browser`. Any other failure is temporary. When it does end, keep the data on the device and offer to sign in again.

## Accounts

- Identify people by DID. Handles change, so only show them.
- Give every account its own database on the device, plus one for people without an account. See `offline-sync`.
- After the first sign-in, ask whether to bring over what was created before. Copy it, and remove the original only once the copy is saved.
- Signing out keeps the data on the device by default. Offer to remove it, for shared computers, and warn when some of it hasn't been synced.
- Only follow a stored redirect that is a path of the app: it starts with `/` and not with `//`.

## Local development

- Open the app at `http://127.0.0.1:<port>`, not `localhost`. The OAuth profile only allows loopback IP addresses as a redirect. Set the dev server's host to `127.0.0.1` so nobody has to remember it.
- On a loopback address, airspace encodes the metadata into the client ID, so nothing has to be public.
- Restart the sign-in after changing scopes. An old session keeps its old permissions, and airspace throws a `ScopeError` for a collection it doesn't cover.

`references/local-pds.md` shows how to test the whole flow, including private spaces, against a PDS on your machine.

## The sign-in form

- One field for the handle, with a visible label and `autocomplete="username"`. Turn off autocorrect and capitalization. Accept `@name.example`, extra spaces and an invisible character from a copied handle.
- Say what the app will be able to do before the person leaves for their PDS.
- Explain in one sentence that a Bluesky account works, and where to get an account.
- By default, a handle is looked up through `https://bsky.social`, which then sees it. Name that in the privacy page or set `handleResolver` to another service.
