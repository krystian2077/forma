# Forma

A strength-training log for iPhone and Apple Watch: the fastest possible way to log a set during a workout, and a clear picture of progress after it. Free, offline-first, without ads or pop-ups.

> **Status:** Session 1 of 17. The foundation is here: monorepo, design system, navigation shell. Logging a workout comes in Session 5. See [CHANGELOG](CHANGELOG.md).

## Highlights

Built:

- **Clean Architecture with enforced boundaries.** ESLint and dependency-cruiser check every import, and every rule is tested against a deliberately broken fixture.
- **A domain without frameworks.** Weights are whole grams, dates have no time zones, expected failures are values. Written test-first.
- **A design system from one set of tokens.** Eight accents, three backgrounds, animated accent changes, native iOS controls, Dynamic Type, VoiceOver, Reduce Motion.
- **Typography matching the mockup.** Inter is built with the design's OpenType features baked in ([ADR 0018](docs/adr/0018-baked-inter.md)).

Planned: offline-first sync, modules as plug-ins, widgets and Live Activity, Apple Watch, on-device speech recognition.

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

Expo SDK 58, React Native 0.88, TypeScript (strict), Expo Router, Reanimated 4, Skia, `@expo/ui`, i18next. Planned: Drizzle on SQLite, Django 5 with Django Ninja, PostgreSQL, SwiftUI for the Watch.

## Run it

Needs Node 24 and pnpm 12.

```bash
pnpm install
pnpm dev:go        # preview in Expo Go on an iPhone
pnpm dev:mobile    # with a development build
pnpm check         # format, types, lint, architecture, tests
```

Long-press any tab in a development run to open the component gallery.

## Repository

| Path                                           | What                                       |
| ---------------------------------------------- | ------------------------------------------ |
| [`apps/mobile`](apps/mobile/README.md)         | The iOS app                                |
| [`packages/design`](packages/design/README.md) | Design tokens, framework-free              |
| `packages/api`                                 | Generated API client (Session 2)           |
| `backend`                                      | Django API (Session 2)                     |
| `content`                                      | Exercises and programs as JSON (Session 4) |
| `makieta`                                      | Reference images and HTML of every screen  |

## Po polsku

Forma to dziennik treningów siłowych na iPhone'a i Apple Watch: szybka w trakcie treningu, bogata w progres po nim. Instrukcja startowa: [docs/START_PL.md](docs/START_PL.md).

## License

Not decided yet; the proposal is in [ADR 0024](docs/adr/0024-license.md). Until then all rights are reserved. Inter is licensed under the [SIL Open Font License](apps/mobile/assets/fonts/OFL.txt).
