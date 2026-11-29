# 0017. ESLint 9 until the Expo preset supports 10

- Status: accepted
- Date: 2026-11-29

## Context and problem

ESLint 10 is current, but `eslint-config-expo` depends on `eslint-plugin-import`, whose peer range ends at 9.

## Considered options

1. ESLint 9
2. ESLint 10 with ignored peer ranges

## Decision

Option 1: ESLint 9.

## Consequences

- Good: Supported combination.
- Bad: An upgrade is due later.
