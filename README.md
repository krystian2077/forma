# Forma

A strength-training log for iPhone and Apple Watch: the fastest possible way to log a set during a workout, and a clear picture of progress after it. Free, offline-first, without ads or pop-ups.

> **Status:** Session 2 of 17. The foundation and the API are here: monorepo, design system, navigation shell, accounts, sync. Logging a workout comes in Session 5. See [CHANGELOG](CHANGELOG.md).

## Highlights

Built:

- **Clean Architecture with enforced boundaries.** ESLint and dependency-cruiser check every import, and every rule is tested against a deliberately broken fixture.
- **A domain without frameworks.** Weights are whole grams, dates have no time zones, expected failures are values. Written test-first.
- **A design system from one set of tokens.** Eight accents, three backgrounds, animated accent changes, native iOS controls, Dynamic Type, VoiceOver, Reduce Motion.
- **Typography matching the mockup.** Inter is built with the design's OpenType features baked in ([ADR 0018](docs/adr/0018-baked-inter.md)).

- **Sync that cannot skip or leak a record.** A per-user sequence under a lock, composite keys that make cross-user references impossible in the database, and an epoch that protects phones after a restored backup ([design](docs/design/001-sync.md), in Polish; [ADR 0025](docs/adr/0025-per-user-sync-sequence.md), [0026](docs/adr/0026-composite-keys-per-user.md)). Proven with two real connections and mutation checks.
- **A backend with rules for future routes too.** A route without an isolation test fails the build.

Planned: the app side of sync, modules as plug-ins, widgets and Live Activity, Apple Watch, on-device speech recognition.

## Architecture

```mermaid
flowchart LR
  P[presentation] --> A[application] --> D[domain]
  I[infrastructure] -. implements ports .-> A
  C[composition root] --> P & I
```

- [System context and containers (C4)](docs/architecture/README.md)
- [Architecture decision records](docs/adr/README.md)
- [Product and engineering documentation](docs/) (Polish)

## Stack

Expo SDK 58, React Native 0.88, TypeScript (strict), Expo Router, Reanimated 4, Skia, `@expo/ui`, i18next. Backend: Django 5.2, Django Ninja, PostgreSQL 16. Planned: Drizzle on SQLite, SwiftUI for the Watch.

## Run it

Needs Node 24 and pnpm 12.

```bash
pnpm install
pnpm dev:go        # preview in Expo Go on an iPhone
pnpm dev:mobile    # with a development build
pnpm check         # format, types, lint, architecture, tests
pnpm dev:api       # API (Docker, uv)
pnpm check:api     # the same checks for the API
```

Long-press any tab in a development run to open the component gallery.

## Repository

| Path                                           | What                                       |
| ---------------------------------------------- | ------------------------------------------ |
| [`apps/mobile`](apps/mobile/README.md)         | The iOS app                                |
| [`packages/design`](packages/design/README.md) | Design tokens, framework-free              |
| [`packages/api`](packages/api/README.md)       | Generated API client                       |
| [`backend`](backend/README.md)                 | Django API                                 |
| `content`                                      | Exercises and programs as JSON (Session 4) |
| `makieta`                                      | Reference images and HTML of every screen  |

## Po polsku

Forma to dziennik treningów siłowych na iPhone'a i Apple Watch: szybka w trakcie treningu, bogata w progres po nim. Instrukcja startowa: [docs/START_PL.md](docs/START_PL.md).

## License

Not decided yet; the proposal is in [ADR 0024](docs/adr/0024-license.md). Until then all rights are reserved. Inter is licensed under the [SIL Open Font License](apps/mobile/assets/fonts/OFL.txt).
