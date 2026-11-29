# 0040. react-native-svg for the map of muscles

- Status: accepted
- Date: 2026-11-29

## Context and problem

The map appears in every row of long lists. Charts already use Skia.

## Considered options

1. Skia
2. react-native-svg, one path per color
3. Images rendered in advance

## Decision

Option 2. Every Skia canvas is a separate GPU surface, too many for a list. Shapes of the same color are joined, so a thumbnail is five paths. Images would need a set per accent and background.

## Consequences

- Good: Sharp at any size, and the colors follow the theme.
- Bad: One more native module next to Skia. It is included in Expo Go.
