# 0010. Native SwiftUI watch app

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-10

## Context and problem

React Native does not run on watchOS.

## Considered options

1. SwiftUI through @bacons/apple-targets
2. No watch app

## Decision

Option 1: SwiftUI through @bacons/apple-targets.

## Consequences

- Good: A real watch app with HKWorkoutSession.
- Bad: Comfortable debugging needs a Mac.
