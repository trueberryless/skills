# Test sign-in and private spaces locally

A local PDS lets you test the real sign-in, the consent page and private spaces, with accounts that only exist on your machine.

## Start one

airspace has a PDS with spaces for its own tests:

```sh
git clone https://github.com/danielroe/airspace
cd airspace && pnpm install && pnpm dev:pds
```

It runs on `http://localhost:2583`, and prints two test accounts and the address of its PLC directory, which changes on every start.

## Point the app at it

The app has to look up handles and accounts there, not on the public network. Read both addresses from environment variables that are empty in production:

```ts
const oauth = await createBrowserOAuth({
  ...clientMetadataOptions(location.origin),
  allowHttp: true,
  handleResolver: 'http://localhost:2583',
  plcDirectoryUrl, // the PLC address it printed
})

const { aud } = await session.getTokenInfo()
const airspace = createAirspace({ identity: { did, service: aud }, collections, spaces, session })
```

`aud` is the PDS of the session. Passing it as `service` skips a lookup that can't work for a local account.

## Grant a private space

At first, the sign-in with a space fails with `invalid_scope`, because the lexicon of the space can't be looked up. That is the moment to test your fallback.

To test the space itself, the PDS needs to know which account holds the lexicons. Write a small script next to airspace's `test/pds-serve.mjs`:

1. Start `TestNetworkNoAppView` from `@atproto/dev-env` and create the test accounts.
2. Turn the lexicons into JSON with `toLexiconJson` from `airspace/lexicon`. Write each one into a test account as a `com.atproto.lexicon.schema` record, with its ID as the record key.
3. Set `network.pds.ctx.cfg.lexicon.didAuthority` to the DID of that account.

Do this before the first sign-in. A PDS remembers for a few minutes that a lexicon was missing, and that is true for real ones as well.

## What to test

With Playwright and two browser contexts as two devices:

- [ ] Without the space, the app says that data stays on the device, and it still works.
- [ ] What one device writes shows up on the other.
- [ ] One device edits offline while the other edits the same record. Both edits stay.
- [ ] After a reload, a second sync sends nothing.
- [ ] A deleted record stays deleted on both.
- [ ] `com.atproto.repo.listRecords` for the account shows no private record.
