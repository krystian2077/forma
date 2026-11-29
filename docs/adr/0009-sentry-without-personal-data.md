# 0009. Sentry without personal data

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-09

## Context and problem

Crashes must be visible, people must not.

## Considered options

1. Sentry with stack, version, model and an anonymous id; can be turned off
2. No crash reporting

## Decision

Option 1: Sentry with stack, version, model and an anonymous id; can be turned off.

## Consequences

- Good: Failures are noticed.
- Bad: Less context when reproducing a bug.
