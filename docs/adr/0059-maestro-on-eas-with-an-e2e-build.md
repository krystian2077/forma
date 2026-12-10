# 0059. Maestro on EAS with a build that enters without Apple

- Status: accepted (working decision R-207)
- Date: 2026-12-10

## Context
docs/15 asks for end-to-end flows on the real app. Krystian works on Windows: no simulator, no Xcode.
EAS Workflows run Maestro on an iOS simulator in the cloud. But the first screen of the app is Sign in
with Apple, which a simulator in CI cannot complete, and the app talks to a server that CI does not
have.

## Decision
- A build profile `e2e-test` (simulator, without credentials) sets `FORMA_E2E=1`. Metro then replaces
  only the composition root (`@/composition/createApp`) with `apps/mobile/e2e/app/createApp.ts`, which
  calls the same `composeApp` with a sign-in that returns a local person and an address that never
  answers. Everything else is the real app: SQLite, screens, native modules.
- Without a server the app behaves as offline: a new person goes straight inside and the onboarding
  questions wait (`Arrival`: offline nobody waits), so the "onboarding" flow checks the first launch and choosing a ready plan.
- Five flows in `apps/mobile/.maestro/` (onboarding, workout, plan, history, settings) use the English
  texts, because a simulator starts in English.
- The workflow `apps/mobile/.eas/workflows/e2e-ios.yml` runs by hand (`eas workflow:run`), not on every
  pull request: each run costs EAS build minutes. Run it before a TestFlight build.
- `pnpm bundle:check` fails if the e2e entrance (`e2e.invalid`) is in the production bundle.

## Consequences
- The flows were written against the browser preview (the same screens, in Polish) and have not run on
  a simulator yet; the first run may need text fixes.
- Sync and Apple sign-in stay covered by the Jest e2e tests against the real server (`pnpm e2e:mobile`).
