# 0039. Sentry with an allowlist and no native reports

- Status: accepted
- Date: 2026-11-29

## Context and problem

Crashes must be visible to us without a single personal detail leaving the phone. Error messages quote data: Drizzle puts the written values into them.

## Considered options

1. Sentry with a list of fields to remove
2. Sentry with a list of fields that may leave
3. No crash reports

## Decision

Option 2, on by default and switchable (D-26). Messages, breadcrumbs, device names and addresses never leave. Native crash handling is off, because native reports do not pass through `beforeSend`. The SDK is loaded after the first frame and only with a DSN.

## Consequences

- Good: A field added by a new SDK version cannot slip through.
- Bad: Without messages some errors are harder to understand, and native crashes are visible only in App Store Connect.
- Bad: The SDK adds 1.5 MB of JavaScript to the bundle even when unused.
