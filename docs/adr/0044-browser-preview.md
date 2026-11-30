# 0044. A browser preview of the screens

- Status: accepted
- Date: 2026-11-30

## Context and problem

There is no Mac, so no iOS simulator. Tests do not draw pixels, and every look at a screen needs the owner's phone. Session 5 and 6 showed what slips through: rows under the keypad, a red screen, a dimmed button that is not dimmed.

## Considered options

1. Only the phone
2. An iOS simulator in the cloud
3. Storybook with every component apart
4. The whole app in a browser, with the composition root replaced

## Decision

Option 4. `pnpm preview` starts Metro for the web with `FORMA_PREVIEW=1`. Only then does `metro.config.cjs` replace the composition root (`preview/createApp.ts`) and the modules that exist only on iOS. Screens, use cases and SQL are the real ones; SQLite is `sql.js` in memory, so it is synchronous like on the phone. The preview has no server, no Apple and nobody's account. New development dependencies: `react-native-web`, `react-dom`, `sql.js`, `@expo/metro-runtime`.

`window.driver` touches, types and drags the way a finger does, and collects what the console complained about. The address chooses a scenario: `?reset`, `?now=`, `?weeks=`, `?plan=no`, `?motion=full`, `?offline`.

## Consequences

- Good: A screen is seen before the owner sees it. The first walk found three bugs that 1,559 tests had let through.
- Good: No screen knows about the preview; `bundle:check` proves that nothing of it reaches the phone.
- Bad: It is not an iPhone. Sheets, blur, symbols, haptics, VoiceOver, safe areas, speed and expo-sqlite are stand-ins or missing. The phone still decides.
- Bad: A new native module needs a stand-in in `preview/ios`.
