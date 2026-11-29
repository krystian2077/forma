# 0042. expo-keep-awake on the set screen

- Status: accepted
- Date: 2026-11-29

## Context and problem

Between sets the phone lies on a bench for minutes. A dimmed screen means unlocking it before every set.

## Considered options

1. Nothing: the system decides
2. `expo-keep-awake`

## Decision

Option 2, only while the set screen is open and the setting is on (default). React Native has no API of its own for this.

## Consequences

- Good: Small, maintained with the SDK and available in Expo Go.
- Bad: Uses the battery; folding the workout or the setting ends it.
