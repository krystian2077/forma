# 0055. Shortcuts through expo-app-intents: Swift intents that open the app and hand a name to JavaScript

- Status: accepted (working decision R-202)
- Date: 2026-12-09

## Context
Session 12 asks for three shortcuts: "Rozpocznij trening", "Zapisz serię głosem" and "Suplementy". They
should be available in the Shortcuts app, through Siri and on the Action Button, without the person
building a shortcut first. On iOS that means App Intents and an `AppShortcutsProvider`, compiled
into the app target. The app is Expo with Continuous Native Generation, and the owner works on
Windows with no Xcode: whatever is chosen must be written once and built by EAS.

Options:
- `@bacons/apple-targets`: meant for extensions (widgets, the watch). App Intents of the app itself
  live in the app target, not in an extension, so it does not fit.
- A local Expo module with Swift and a config plugin of our own: works, but every piece (podspec, the
  hand-over of an invocation to JavaScript while the app is still starting) would be ours to keep.
- `expo-app-intents` (Expo's own package, 0.5, alpha): Swift files in `app-intents/` are compiled into
  the app through inline modules. `AppIntentDispatcher` queues each invocation until JavaScript takes
  it (`useAppIntents`), which is what a shortcut that opens a cold app needs.

## Decision
- `expo-app-intents` ~0.5.20 (0.5.21 was younger than the one-day minimum age of packages).
- Three intents in `app-intents/FormaIntents.swift`, each `openAppWhenRun = true`, each only
  dispatching a name: `startWorkout`, `saveSetByVoice`, `openSupplements`. The names are a contract
  with JavaScript and with shortcuts people have already saved: never renamed.
- `FormaShortcuts: AppShortcutsProvider` with Polish and English phrases (each with
  `\(.applicationName)`, as iOS requires) and SF Symbols.
- What a name does is decided in JavaScript by a pure function, `composition/appIntents/intentAction.ts`,
  from what the app knows at that moment (a workout running, today's training, modules on). The
  bridge (`AppIntentsBridge`) is mounted next to the navigator only once the app is in, so a shortcut
  that opened a cold app waits in the queue until the plan and the workout are read.
- Each invocation is removed from the queue after it was handled. Delivery is at least once, so
  every action is safe to repeat: a second "start" finds the workout running and only opens it.
- EAS builds on the `latest` image: the package needs Xcode 27.

## Consequences
- The intents do no work in Swift: no data model of the app is duplicated there, and changing what
  a shortcut does is a JavaScript change with tests.
- The package is alpha. If its API changes, only two files depend on it (`AppIntentsBridge.tsx`
  and the Swift folder).
- It cannot be checked on Windows: after the next EAS build, on the iPhone (docs/16).
