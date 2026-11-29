# 0028. openapi-typescript for the API client

- Status: accepted
- Date: 2026-11-29

## Context and problem

The app and the web panel need types that follow the API.

## Considered options

1. openapi-typescript with openapi-fetch
2. orval
3. Handwritten types

## Decision

Option 1. Types plus a tiny fetch wrapper; the sync worker has its own retry logic, so generated hooks would not be used.

## Consequences

- Good: Little code in the bundle; CI fails when the generated file is out of date.
- Bad: openapi-typescript 7 supports TypeScript 5 only, so `packages/api` keeps its own copy.
