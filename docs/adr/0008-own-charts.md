# 0008. Own chart components

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-08

## Context and problem

Charts must look like the rest of the app.

## Considered options

1. Own components on Skia and plain views
2. A chart library

## Decision

Option 1: own components on Skia and plain views.

## Consequences

- Good: Full control of look and motion.
- Bad: Geometry is ours to write and test (`chartGeometry`).
