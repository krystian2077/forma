# 0012. i18n from day one

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-12

## Context and problem

Polish first, English in Session 15.

## Considered options

1. i18next with typed keys
2. Texts in components, extracted later

## Decision

Option 1: i18next with typed keys.

## Consequences

- Good: A missing key is a compile error.
- Bad: Every text takes one more step.
