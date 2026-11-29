# 0020. Headless tabs from expo-router/ui

- Status: accepted
- Date: 2026-11-29

## Context and problem

The floating glass bar and the dynamic fourth tab do not fit a system tab bar.

## Considered options

1. expo-router/ui with our TabBar
2. JavaScript Tabs with a tabBar prop
3. Native tabs

## Decision

Option 1: expo-router/ui with our TabBar.

## Consequences

- Good: Full control of look and motion. `TabBar` knows nothing about navigation.
- Bad: The API is experimental, so only `composition/AppTabs.tsx` may import it.
