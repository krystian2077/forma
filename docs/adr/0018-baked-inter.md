# 0018. Inter with design features baked in

- Status: accepted
- Date: 2026-11-29

## Context and problem

The mockup uses cv11 (single-storey a), ss01, tabular digits and automatic optical size. React Native `fontVariant` cannot enable cv11.

## Considered options

1. Generate static fonts from InterVariable with those glyphs as defaults, in Text and Display cuts
2. Stock Inter
3. San Francisco

## Decision

Option 1: generate static fonts from InterVariable with those glyphs as defaults, in Text and Display cuts.

## Consequences

- Good: Text matches the mockup. The source is byte-identical to the rsms.me file the mockup loads. The build is scripted (`scripts/build_fonts.py`) and the OFL text ships with the fonts.
- Bad: Seven files (about 350 KB). A font update means running the script again. No Cyrillic: such names fall back to the system font.
