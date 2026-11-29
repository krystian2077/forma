# 0019. React Native CSS gradients and shadows

- Status: accepted
- Date: 2026-11-29

## Context and problem

The mockup is CSS: gradients, inset highlights, shadows with spread. React Native 0.88 supports these natively.

## Considered options

1. `backgroundImage` and `boxShadow`
2. expo-linear-gradient and nested views
3. Skia for everything

## Decision

Option 1: `backgroundImage` and `boxShadow`.

## Consequences

- Good: Mockup values are copied one to one, one dependency fewer. Skia is used only for Ring, MiniChart and the empty history drawing.
- Bad: Glows are radial gradients, an approximation of the 60 pt blur. Needs a check on the phone.
