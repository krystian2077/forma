# Forma for iOS

- `app/`: thin Expo Router routes
- `src/core`: value objects and shared ports, no frameworks
- `src/features/<x>`: vertical slices; import only from their `index.ts`
- `src/platform`: adapters (format, haptics, fonts, i18n)
- `src/ui`: design system components, no business logic
- `src/composition`: the only place that joins ports with adapters
- `architecture/`: boundary tests with broken fixtures
- `scripts/`: font and icon generation, production bundle check

Tests: `pnpm --filter mobile test`. Rules: [docs/17](../../docs/17_ZASADY_INZYNIERSKIE.md).
