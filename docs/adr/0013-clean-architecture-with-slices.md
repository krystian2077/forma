# 0013. Clean Architecture with vertical slices

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-13

## Context and problem

Rules such as records or progression must be testable without a phone.

## Considered options

1. Layers inside features, dependencies inwards, boundaries enforced in CI
2. Layers at the top level
3. No layers

## Decision

Option 1: layers inside features, dependencies inwards, boundaries enforced in CI.

## Consequences

- Good: Domain tests run in milliseconds. Every rule has a deliberately broken fixture, so it cannot silently stop matching.
- Bad: More files. Static screens are allowed to be presentation only.
