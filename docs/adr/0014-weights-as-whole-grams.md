# 0014. Weights as whole grams

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-14

## Context and problem

0.1 + 0.2 is not 0.3, and SQLite has no decimal type.

## Considered options

1. Integer grams inside a value object
2. Floating point kilograms
3. Decimal strings

## Decision

Option 1: integer grams inside a value object.

## Consequences

- Good: Sums and record comparisons are exact.
- Bad: Conversion at the edges. Pounds are rounded to 0.01 for display.
