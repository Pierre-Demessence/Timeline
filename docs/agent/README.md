---
last-updated: 2026-07-31
applicable:
  - '**'
owner: Pierre
---

# Agent Operational Notes

Concise, machine-oriented notes for AI agents working in this repository.

## Purpose

Fully client-side TypeScript + Vite + React app for building timelines of events
and characters across multiple fictional/real worlds, with custom timeline and
family-tree views.

## Invariants

- **No backend, no network calls.** Everything is client-side.
- **Domain logic in `src/domain/` stays framework-free** (no React, no DOM, no
  `localStorage`). It must be unit-testable in isolation.
- **Only `src/store/persistence.ts` touches `localStorage`.**
- **Dates are abstract numeric `TimePoint`s.** Never assume Gregorian/real
  calendar semantics. All formatting/parsing goes through `src/domain/time.ts`.
- **`parentIds` is authoritative** for child links; **`partnerIds` is symmetric**
  and kept in sync by the store.
- TypeScript style: no enums, no namespaces, no constructor parameter properties;
  `import type` for type-only imports.

## Key paths

- Types: `src/domain/types.ts`
- Date/relative-time resolution: `src/domain/time.ts`
- Family-tree derivation: `src/domain/family.ts`
- Consistency checks (extensible registry): `src/domain/validation.ts`
- Persistence + export/import + schema version: `src/store/persistence.ts`
- Plans: `docs/plans/` (in progress) → `docs/plans/done/` (completed)

## Commands

```bash
npm install     # install deps
npm run dev     # start Vite dev server
npm run build   # type-check + production build
```

> Pierre may own the dev server / E2E. Confirm before starting `npm run dev` or
> browser-testing if he is iterating live.

## Validation

Run `npm run build` (type-check) before reporting a task complete. Prefer unit
tests for `src/domain/` logic (date resolution, family-tree derivation).
