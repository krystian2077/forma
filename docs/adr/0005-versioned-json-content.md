# 0005. Content as versioned JSON

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-05

## Context and problem

Exercises and programs need review, history and releases independent of the app.

## Considered options

1. JSON files in the repository, loaded by Django commands
2. Editing in an admin panel only

## Decision

Option 1: JSON files in the repository, loaded by Django commands.

## Consequences

- Good: Content is reviewed in pull requests and validated in CI.
- Bad: Non-developers cannot edit it directly.
