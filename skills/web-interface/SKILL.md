---
name: web-interface
description: Design and build calm, accessible and responsive web interfaces - layout, alignment, color, typography, loading and empty states, motion, forms, keyboard use and wording. Use when building, styling, polishing or reviewing any page or component, when something looks off, misaligned, crowded or generic, or for accessibility and small-screen problems.
license: MIT
metadata:
  title: Interface
  summary: Make it calm, aligned and usable for everyone, on every screen.
---

# Build an interface people enjoy

Aim for calm. Someone opens the page, sees what it is for, and does the thing they came for. Follow the design of an existing project. These are the defaults for a new one.

When two goals conflict, this order decides: easy to understand, accessible, works on every screen, consistent, fast, pretty.

## Start with the one thing

- Every page has one main action. It is visible without scrolling and looks like the main action.
- Show the product, not a description of it. An input that works beats a row of feature cards.
- Hide what can't be used right now, or say why it can't.
- Remove before you add. When a page feels crowded, take a control away instead of making it smaller.

## Look

- **Color:** white with neutral greys in light mode, black with neutral greys in dark mode, and one accent color. The accent marks the main action, focus and the active item. Follow the system setting, let people change it and remember that.
- **Define colors once** as variables such as `--bg`, `--text`, `--muted`, `--border` and `--accent`, with a value per theme. Components only use the variables.
- **Type:** one clear sans-serif, hosted with the app. Three or four sizes are enough. Body text is at least 16px and lines stay under about 75 characters.
- **Surfaces:** space and thin borders separate things. A card inside a card means the structure is wrong.
- **Icons:** one set, one stroke width. The same icon means the same thing everywhere, and an icon that isn't obvious has text next to it.
- **Character:** give the app one thing of its own, such as a drawing, a small reaction or a warm empty state, and make it well. Purple gradients, glowing shapes, sparkle icons and three identical cards are what everything generated looks like.

## Align everything

Misalignment is what people notice without knowing why.

- Header, content and footer share one container and one set of edges.
- In a list, text starts at the same x position in every row, whether or not the row has an icon.
- Controls next to each other have the same height. A button with only an icon is square.
- Icons are centered on the text next to them. Badges don't make their row taller.
- Use one spacing scale, and the same gap for the same relation everywhere.

Then measure. Read the bounding boxes in the browser, because a difference of 2px is easy to miss and easy to feel.

## Nothing jumps

- Reserve the final size of everything that loads late: images, fonts, lists, counts, banners.
- A skeleton has the shape and height of what replaces it. If the wait is usually short, show nothing for the first moments.
- The header has the same height and position on every page.
- Show the result of an action at once and correct it if it fails. Say why when something has to wait.
- Keep the scroll position when going back.

## Design every state

For each view: empty, loading, one item, many items, very long text, error, offline, signed out. An empty state says what belongs here and offers the first step. An error says what happened, whether anything was lost and what to do next.

Ask before something is deleted for good, and name what will be deleted. For small things, an undo is better than a question.

## Small screens

- Start at 320px. Nothing scrolls sideways except things that are meant to, and those show that they do.
- Put two to four main destinations in a bar at the bottom on phones. A menu button hides them.
- Targets are at least 24px in size and spaced apart, and about 44px for anything used often on a phone.
- Inputs have a font size of at least 16px, or iOS zooms in.
- Respect `env(safe-area-inset-*)` and use `dvh` for full-height layouts.
- Everything that appears on hover is also reachable by touch and keyboard.

## Accessible from the start

Use real elements: `button` for actions, `a` for places, `label` for fields, `dialog` for dialogs, and headings in order. That does most of the work. `references/accessibility.md` has the rest and how to test it.

## Motion

Motion explains where something came from or went. Animate `transform` and `opacity`, keep it under about 200ms, and let the next action interrupt it. With `prefers-reduced-motion`, things change without moving.

## Words

- Write like a friendly person to one reader. Short words, short sentences, sentence case.
- A button says what happens: "Delete list", not "OK".
- Use the same word for the same thing everywhere.
- Say what is true. "Saved on this device" is better than "Synced" when it isn't.
- Leave out praise for the product, exclamation marks and words like "seamless" or "powerful".
- Keep text in one message file from the first day, so translating later is possible. Let people know when a translation hasn't been checked by a speaker.

## Look at it

Reading the code doesn't show you the page. Before you call it done, open it and check 320px, 768px and a wide window, in both themes, with the keyboard only, at 200% zoom and with long text. Fix what you see, then look again. If you have no browser, say that you couldn't look.
