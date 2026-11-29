# 0023. Development-only routes

- Status: accepted
- Date: 2026-11-29

## Context and problem

The component gallery must not reach users. Expo Router does not document excluding a route from a build.

## Considered options

1. `__DEV__` require, `Stack.Protected` and a CI check of the exported bundle
2. A hidden route

## Decision

Option 1: `__DEV__` require, `Stack.Protected` and a CI check of the exported bundle.

## Consequences

- Good: Metro drops the code. CI exports the production bundle and searches it; the check was proven by leaking the gallery on purpose.
- Bad: The CI job exports the app on every run.
