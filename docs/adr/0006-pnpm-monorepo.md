# 0006. pnpm workspaces monorepo

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-06

## Context and problem

Mobile, web, tokens and the API client change together.

## Considered options

1. One repository with pnpm workspaces and isolated installs
2. Hoisted installs
3. Separate repositories

## Decision

Option 1: one repository with pnpm workspaces and isolated installs.

## Consequences

- Good: One change spans tokens and screens; undeclared dependencies fail early.
- Bad: Some React Native libraries assume hoisting. `nodeLinker: hoisted` stays the documented fallback.
