---
title: Publish your lexicons
track: data
skill: atproto-data
effort: small
result: Sign-in that accepts your space
summary: A PDS only grants a private space if it can look up its lexicon.
ask: Published schemas are public, and others may rely on them.
fits: [new, existing]
sources:
  - { label: 'Publishing lexicons', url: 'https://getair.space/docs/publishing-lexicons' }
---

Prepare publishing the lexicons of this app. Follow https://skills.felixs.dev/files/atproto-data/references/publishing.md.

1. Add the scripts `lexicons:plan` and `lexicons:publish`.
2. Run the plan and show me what would change. It needs no password.
3. Give me the exact DNS record, with its name and value.
4. Give me the command to publish. I run it myself, with an app password that I never paste here.
5. Remind me to publish before the first person signs in to the new version. A PDS remembers a missing lexicon for a few minutes.

Don't publish anything yourself.
