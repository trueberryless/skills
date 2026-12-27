---
title: Let people use the account they have
track: accounts
skill: atproto-sign-in
effort: medium
result: One field, no new password
summary: People type their handle, approve at home and come back. The app never sees a password.
fits: [new, existing]
sources:
  - { label: 'airspace, OAuth', url: 'https://getair.space/docs/oauth' }
  - { label: 'ATproto OAuth', url: 'https://atproto.com/specs/oauth' }
---

Add sign-in with an ATproto account.

1. Serve the client metadata at `/oauth-client-metadata.json`. Build its address from the request, so previews work too.
2. Create the OAuth client once, in the browser only, with the same options as the metadata.
3. Ask for exactly the collections the app uses. Don't use `transition:generic`.
4. Build a form with one field for the handle. Accept `@name`, extra spaces and invisible characters, and don't let the keyboard correct it.
5. Say what the app will be able to do before people leave for their PDS, and that a Bluesky account works.
6. Set the dev server to `127.0.0.1`. Sign-in doesn't work on `localhost`.

Everything that worked without an account has to keep working without one. Tell me how to try it.
