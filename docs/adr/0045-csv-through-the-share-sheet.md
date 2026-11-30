# 0045. A CSV file through the share sheet

- Status: accepted (working decision R-71)
- Date: 2026-11-30

## Context
A person has to be able to take their data with them, also before deleting the account. A text
pasted from the share sheet is of no use to a spreadsheet; a file is.

## Decision
`expo-file-system` writes `forma.csv` into the cache and React Native's `Share` hands over its
address. Nothing is uploaded. The file is UTF-8 with a BOM and semicolons, which Excel in Polish
opens correctly. Texts that begin like a formula are made harmless.

## Considered
- `expo-sharing`: one more native module for what `Share` already does on iOS.
- Export on the server: it would not work offline and the phone is the source of truth.

## Consequences
One more native module, so a new development build is needed (Expo Go has it already).
