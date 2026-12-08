# 0048. Widget and Live Activity with expo-widgets

- Status: accepted (working decision R-171; settles O-03 for widgets)
- Date: 2026-12-02

## Context
Session 12 wants a home-screen widget and a Live Activity of the workout. The owner works on Windows,
so Swift written by hand could not be compiled or seen before an EAS build.

## Decision
`expo-widgets` (SDK 58), pinned to 58.0.30: both are written as React components with `@expo/ui`
(SwiftUI underneath), and the config plugin creates the widget target and the App Group
`group.pl.krystianpotaczek.forma`. The app sends finished texts and the colours of the person's theme
(`platform/widgets/surfaces`); the widget runs without the app and knows nothing else. The widget
"Forma: dziś" (small and medium) shows Today; the Live Activity (lock screen and Dynamic Island) shows
the exercise, the set and the rest counted down by the system, only with the setting "Trening na ekranie
blokady" on (product rule 1).

## Considered
- `@bacons/apple-targets` with SwiftUI: more control, but nothing of it can be checked on Windows.
- Waiting for a Mac: the next build would come without widgets.

## Consequences
- A new native module: the next development build must be made with EAS; Expo Go cannot show it.
- 58.0.31 was released on the day of this decision; `pnpm` wanted an exception from the minimum release
  age, which was refused. Raised to 58.0.31 on 2026-12-08 (stage 7), once it was old enough.
- The App Group must exist on the Apple Developer account; EAS creates it with the credentials.
- Not seen on a device. A Watch app (Session 14) still needs a Mac.
