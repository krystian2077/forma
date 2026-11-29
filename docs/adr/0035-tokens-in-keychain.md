# 0035. Tokens in the Keychain with an installation marker

- Status: accepted
- Date: 2026-11-29

## Context and problem

Sign-in must survive restarts, but Keychain items can also survive removing the app.

## Considered options

1. expo-secure-store alone
2. expo-secure-store with a marker in the app's files

## Decision

Option 2, with expo-apple-authentication for the native button and expo-crypto for the nonce.

## Consequences

- Good: A reinstalled app starts at the welcome screen.
- Bad: One more file to read at start.
