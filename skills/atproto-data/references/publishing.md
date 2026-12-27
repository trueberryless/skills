# Publish lexicons

Plain `repo:` permissions work without published lexicons. Spaces and permission sets don't.

## What you need

- The domain of the namespace, with access to its DNS.
- An ATproto account that holds the schemas. Using the domain as its handle is the clearest setup, and then airspace works out the namespace by itself. With another handle, pass `--authority`.
- An app password of that account, for the person to enter. Never ask for it in the chat and never write it into a file.

## Scripts

```json
{
  "scripts": {
    "lexicons:plan": "airspace lexicons publish --lexicons shared/atproto/lexicons.ts --identity \"$AUTHORITY_IDENTITY\" --authority com.example.garden --dry-run",
    "lexicons:publish": "airspace lexicons publish --lexicons shared/atproto/lexicons.ts --identity \"$AUTHORITY_IDENTITY\" --authority com.example.garden"
  }
}
```

If you write the JSON to a folder first and publish from there, empty that folder before each build. A schema you deleted from the code stays behind as a file otherwise, and gets published again.

## Steps for the person

Give these to the person as commands they run themselves:

1. `AUTHORITY_IDENTITY=example.com pnpm lexicons:plan` shows what would change. It needs no password.
2. Add the DNS record it prints. For `com.example.garden.plant` that is a `TXT` record named `_lexicon.garden.example.com` with the value `did=<the DID of the account>`. It isn't inherited, so every level of the namespace that holds schemas needs its own record.
3. `AIRSPACE_APP_PASSWORD=... AUTHORITY_IDENTITY=example.com pnpm lexicons:publish` writes them.
4. Deploy the code that needs them.

Check the DNS record with `dig +short TXT _lexicon.garden.example.com`.

## Removing a schema

`--prune` deletes published schemas that the code no longer defines. Only use it when no records of that type are left, because other apps lose the description of data that still exists.
