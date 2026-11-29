# 0021. expo-blur instead of Liquid Glass

- Status: accepted
- Date: 2026-11-29

## Context and problem

`GlassView` exists on iOS 26 and later; the mockup defines its own glass.

## Considered options

1. expo-blur with mockup tint
2. expo-glass-effect

## Decision

Option 1: expo-blur with mockup tint.

## Consequences

- Good: One look on every supported iOS.
- Bad: Not the newest system material. To be judged again on the phone.
