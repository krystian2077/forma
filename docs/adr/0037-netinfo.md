# 0037. NetInfo for connectivity

- Status: accepted
- Date: 2026-11-29

## Context and problem

Sync should start when the network returns, and the Offline pill must disappear by itself.

## Considered options

1. @react-native-community/netinfo
2. Polling the API

## Decision

Option 1. It is only a hint: a failed request is still handled as offline.

## Consequences

- Good: No polling, so no battery cost.
- Bad: One more native module.
