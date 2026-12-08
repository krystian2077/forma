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

### Fixed

- Two phones: a workout ended on one phone stays ended; totals count sets from the other phone; a change refused for a missing parent is sent again when the parent arrives (ADR 0049).
