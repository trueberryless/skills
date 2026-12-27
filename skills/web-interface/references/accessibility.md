# Accessibility

Aim for WCAG 2.2 AA. Automated tests find a part of the problems. The keyboard and a screen reader find the rest.

## Structure

- `lang` on `html`, and on text in another language. `dir="rtl"` where the language needs it, with logical properties such as `margin-inline-start` in CSS.
- One `h1` per page, headings without gaps, and a page title that starts with what is special about the page.
- `header`, `nav`, `main` and `footer`. If there are several `nav` elements, each has a name.
- The first focusable element is a link that skips to the content.
- `aria-current="page"` on the link to the current page.

## Controls

- Every control has a name. A button with only an icon gets an `aria-label`, and the icon `aria-hidden="true"`.
- The accessible name contains the visible text.
- In a list of similar buttons, the name says which item: "Delete Milk".
- Fields have a visible label. A placeholder is not a label.
- Link an error to its field with `aria-describedby`, set `aria-invalid`, and move focus to the first field with an error after submitting.
- Changing a setting doesn't move people to another page or steal focus.

## Focus

- `:focus-visible` shows a clear ring, at least 2px wide with a contrast of 3:1 to what is around it.
- The focus order follows the visual order. No positive `tabindex`.
- Sticky headers and bars never cover the focused element. `scroll-padding` helps.
- A dialog takes the focus, keeps it, closes with Escape and gives it back. `dialog` with `showModal()` does this.
- After deleting an item, focus goes to the next one or to the heading of the list.
- In an app that changes pages without loading, move focus to the new `h1` or announce the new title.

## Color and motion

- Text has a contrast of 4.5:1, large text 3:1, and icons and borders that carry meaning 3:1. Check both themes, muted text and every accent people can choose.
- Color is never the only sign. Add text, a shape or an icon.
- `prefers-reduced-motion` removes movement. Nothing flashes, and anything that moves by itself for more than five seconds can be paused.
- Test with forced colors. Borders and focus rings made only of shadows vanish there.

## Updates

- A short status such as "Copied" or "Saved" goes into an element with `role="status"` that is in the page from the start.
- Errors that need attention use `role="alert"`. Use it rarely.
- Don't announce counters or timers on every tick.

## Gestures and shortcuts

- Dragging has an alternative, such as buttons for moving an item.
- Shortcuts with a single letter can be turned off and don't fire while someone types.

## Test

1. Run axe in the end-to-end tests on every page, in both themes, with dialogs and menus open. Fail on serious and critical problems.
2. Do the main task with the keyboard only.
3. Do it again with a screen reader, such as VoiceOver or NVDA.
4. Zoom to 200% and 400%. The page reflows and nothing is cut off.
