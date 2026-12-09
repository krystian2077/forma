# 0058. The app icon follows the accent, changed only after a tap

- Status: accepted (working decision R-201)
- Date: 2026-12-09

## Context
docs/06 §116 asks for 8 icons, one per accent. iOS shows its own alert ("You have changed the icon
for Forma") on every change of the icon, and no public API avoids it. Product rule 1: nothing pops up.

## Decision
- `expo-alternate-app-icons` 11: icons rendered by `apps/mobile/scripts/build_icons.py` (the glyph in
  the color that stands on the accent), blue is the main icon.
- The icon is changed only right after a tap of the person: choosing an accent with "Ikona w kolorze
  aplikacji" on, or turning that switch on. Never from an effect, a sync from another phone or the
  start of the app, so the alert of iOS is always the answer to a tap, not a surprise.
- The adapter does nothing when the phone cannot change icons or the icon is already right.

## Consequences
- A phone that got a new accent from another phone keeps its icon until the person taps something.
- A new EAS build (the icons are part of the app bundle).
