# @forma/api

The API client for the app and, later, the web panel. `openapi.json` comes from Django, `src/schema.ts` from `openapi.json`; `src/index.ts` adds the access token and shortcuts for types. See [ADR 0028](../../docs/adr/0028-typescript-client.md).

After changing the backend, run in the root of the repository:

```bash
pnpm api:generate
```

A backend test fails when `openapi.json` is out of date, and CI fails when `schema.ts` is.

Tests: `pnpm --filter @forma/api test`.
