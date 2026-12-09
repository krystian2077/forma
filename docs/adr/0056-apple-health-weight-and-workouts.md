# 0056. Apple Health: weights in, workouts out, nothing to the server

- Status: accepted (working decision R-203)
- Date: 2026-12-09

## Context
The module healthWeight ("Waga z Apple Zdrowie", docs/06) fills the weight chart from a bathroom
scale, and the settings mock-up (UstawieniaZegarek) also saves finished workouts to Health. Rule 7:
data from Apple Health never reaches the server. Apple adds its own rules: HealthKit data is not
used for ads and not sent to third parties, and the usage texts must say what is read and written.

## Decision
- Library: `@kingstinct/react-native-healthkit` 16 with `react-native-nitro-modules` 0.37. It is the
  maintained HealthKit binding for the New Architecture, with an Expo config plugin (usage texts,
  entitlement). Background delivery is off (`background: false`): nothing in Forma needs it.
- Port `AppleHealth` in `features/health` (`isAvailable`, `allow`, `weightsSince`, `saveWorkout`),
  adapter `platform/health/appleHealth.ts`, the only file importing the library. Every type read
  is asked for in the same `allow` call, because HealthKit ends the app on a query for a type it
  was never asked about.
- `HealthImport` reads the last 365 days on start, on every return to the app and right after the
  module is turned on. The permission sheet of iOS therefore answers the tap that turned the module
  on; it never appears on its own. One weight a day (the last weighing), in whole grams, 20–400 kg.
- The weights are kept in `body_measurements` with `source = 'health_local'`, written past
  `LocalDatabase.save`: no outbox entry, no account backup, no export. The outbox constraint
  `sync_outbox_no_health_data` refuses such rows anyway, a second lock. A day typed by hand wins
  over the scale. The chart shows the days of Health only while the module is on; their rows stay.
- A finished workout goes to Health as `traditionalStrengthTraining`, from its start to its end,
  when the module is on and "Treningi do Zdrowia" is on (default on). Calories are not invented:
  they come later with the watch.
- Steps for the Aktywność card are left to the watch module (stage 2), whose card it is.

## Consequences
- A new native dependency: a new EAS build, and the HealthKit capability on the App ID (EAS syncs it).
- Everything except the 40 lines of the adapter is tested with fakes on Windows.
- Deleting a weighing in Health removes it here at the next read (the last 365 days are replaced).
