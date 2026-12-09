# 0057. A plan from a photo: Vision on the phone, rows put together in TypeScript

- Status: accepted (working decision R-204)
- Date: 2026-12-09

## Context
OnbWlasnyStart offers "Zdjęcie kartki": a photo or a screenshot of a plan, read into Wklej. The
mock-up promises that the phone reads the text and nothing is sent. Expo has no text recognition of
its own; cloud OCR is out (privacy, offline).

## Decision
- An Expo inline module in Swift, `native/PlanOcrModule.swift` (`Name("PlanOcr")`), compiled into
  the app like the shortcuts (`experiments.inlineModules.watchedDirectories`). It runs
  `VNRecognizeTextRequest` (accurate, language correction, `pl-PL` when the phone has it) and
  returns pieces of text with their place, not finished lines.
- Plans on paper are often tables ("Przysiad    3 × 8"), and Vision returns the two cells as two
  pieces. Putting a row together is a pure function, `onboarding/domain/paperLines.ts`, with tests:
  pieces whose middles are closer than half a line form a row, left to right.
- The photo comes from the system camera or picker (`expo-image-picker`, already in the app); the
  source is chosen in the system menu of iOS (`ActionSheetIOS`). The text goes to Wklej as a route
  parameter, where the existing parser recognizes days and exercises, so the person sees and
  corrects everything before anything is saved.
- On a phone without the module (Expo Go, the browser preview) the row is not shown at all.
  No text, no camera access or a failed read: Wklej opens with one plain sentence instead of the lead.

## Consequences
- No new dependency; about 50 lines of Swift that can only be checked on the iPhone.
- If Vision ever returns rows in a different order, only `paperLines.ts` and its tests change.
