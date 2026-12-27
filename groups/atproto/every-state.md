---
title: Design the empty, slow and broken moments
track: interface
skill: web-interface
effort: medium
result: No blank screens, no jumps
summary: The happy path is one of eight. People meet the others on a bad day.
fits: [new, existing]
sources:
  - { label: 'Layout shift', url: 'https://web.dev/articles/cls' }
---

Go through every view of this app in all its states: empty, loading, one item, many items, very long text, error, offline and signed out.

1. An empty view says what belongs there and offers the first step.
2. Loading keeps the final size, so nothing jumps when the content arrives.
3. An error says what happened, whether anything was lost, and what to do next.
4. Long words, long names and other scripts wrap or shorten without breaking the layout.
5. Ask before something is deleted for good, and name it. For small things, offer an undo.
6. Take screenshots of each state, look at them and fix what looks unfinished.

Show me the states that didn't exist before.
