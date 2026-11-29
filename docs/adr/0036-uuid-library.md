# 0036. uuid for identifiers

- Status: accepted
- Date: 2026-11-29

## Context and problem

Records need UUID v7, and rows with a natural key need UUID v5 equal to the server's.

## Considered options

1. uuid
2. Own implementation

## Decision

Option 1: no dependencies, synchronous, both versions.

## Consequences

- Good: Well tested; identifiers match Python's uuid5.
- Bad: expo-crypto has to provide secure random numbers.
