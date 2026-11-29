# 0029. Hetzner with Docker Compose

- Status: accepted
- Date: 2026-11-29

## Context and problem

ADR 0004 left the host open.

## Considered options

1. Railway, EU West
2. Hetzner, Germany or Finland, Docker Compose with Caddy

## Decision

Option 2, chosen by Krystian. The same image runs on Railway if that changes.

## Consequences

- Good: Fixed price, full control, operations practice.
- Bad: Updates, firewall, TLS and backups are ours. Backups must leave the server. The cheapest CX and CAX plans were listed as unavailable on 2026-11-29; 1 GB of memory is tight, so prefer 2 GB or more.
