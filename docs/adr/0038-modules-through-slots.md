# 0038. Modules fill slots and arrive through a context

- Status: accepted
- Date: 2026-11-29

## Context and problem

Nineteen modules add things to the core screens, and the core may not import any of them.

## Considered options

1. Screens import modules behind flags
2. Named slots; the registry is handed to them by a React context from the root
3. A global registry that modules add themselves to when imported

## Decision

Option 2. Only the root imports `modules/registry.ts`. A slot asks the context what active modules add. Option 3 hides the order of imports and makes tests share state.

## Consequences

- Good: A new module is a folder and one line. Tests use their own registry.
- Bad: What a slot will show cannot be found by following imports.
