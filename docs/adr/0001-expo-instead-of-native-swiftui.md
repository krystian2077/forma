# 0001. Expo (React Native) instead of native SwiftUI

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-01

## Context and problem

The app must feel like one made by Apple, but the only developer works on Windows, without Xcode or a simulator, and knows TypeScript.

## Considered options

1. Expo with TypeScript; SwiftUI only for targets that require it
2. Native SwiftUI everywhere
3. Flutter

## Decision

Option 1: Expo with TypeScript; SwiftUI only for targets that require it.

## Consequences

- Good: Daily work happens on Windows, iOS is built by EAS, native controls come through `@expo/ui`.
- Bad: Fidelity needs deliberate work. Swift code (widgets, Watch) cannot be debugged locally, and every look must be checked on a real phone.
