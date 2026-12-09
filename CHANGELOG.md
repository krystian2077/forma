# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow semantic versioning.

## [Unreleased]

### Added

- pnpm monorepo with strict TypeScript, linting, git hooks and CI.
- Architecture boundaries enforced and tested.
- Domain value objects, Polish number and date formatting, haptics.
- Design tokens, UI components and a development-only component gallery.
- API: Sign in with Apple, account deletion, sync, content, shared plans.
- TypeScript client generated from OpenAPI.
- Opaque sync cursor; per-change results of a push.
- Production image, encrypted backups, runbooks, threat model.
- Workout, Plan and History tabs with empty states.
- Body module: the screen Ciało with the weight trend and photos of the figure (camera or library, pose, comparison), kept only on the phone (ADR 0053).
- Voice entry: say a set in Polish ("sześćdziesiąt na dziesięć"), recognized on the iPhone and always confirmed before it is saved; 60 test sentences and an accuracy screen for developers (ADR 0054).

### Security

- Server before a public release: a row quota per account, the admin under a secret path and only from listed addresses, no API docs on production, a restored backup deletes again the accounts deleted after it, a 30-second grace for refresh tokens and separate limits for signing in and refreshing (ADR 0052).

### Fixed

- Two phones: a workout ended on one phone stays ended; totals count sets from the other phone; a change refused for a missing parent is sent again when the parent arrives (ADR 0049).
