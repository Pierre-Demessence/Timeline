# Plan: Timeline MVP

Goal: a fully client-side TypeScript + Vite + React app to manage multiple
worlds, each with events and characters, plus custom timeline and family-tree
views. See [../design.md](../design.md) for the technical design.

## Decisions (locked)

- Dates: abstract numeric `TimePoint` for MVP; isolated formatting for a future
  per-world calendar.
- Multi-world: included in the MVP.
- Rendering: fully custom SVG/CSS (no charting/graph library).
- Relations: parent/child **and** partner.

## Subtasks

### Scaffolding

- [x] Initialize Vite + React + TypeScript project (strict, `erasableSyntaxOnly`).
- [x] Add `.gitignore`, base project config, and app shell.
- [x] Set up a minimal test runner for `src/domain/` (e.g. Vitest).

### Domain

- [x] `domain/types.ts` — `World`, `Character`, `WorldEvent`, `TimePoint`, `RelativeAnchor`, `PersistedState`.
- [x] `domain/time.ts` — `TimePoint` formatting + whole-world relative-date resolution with conflict/cycle/dangling diagnostics.
- [x] `domain/family.ts` — ancestor/descendant/partner generation graph derivation with cycle guards.
- [x] `domain/validation.ts` — extensible check registry returning `Diagnostic[]`; seed checks: date conflict, relative-date cycle, dangling anchor, death-before-birth, child-before-parent, ancestry cycle, self-relation.
- [x] Unit tests for `time.ts`, `family.ts`, and `validation.ts`.

### Store & persistence

- [x] `store/persistence.ts` — load/save to `localStorage`, schema version, export/import `.json`.
- [x] `store/store.ts` — app state + actions (CRUD for worlds, characters, events; keep `partnerIds` symmetric).

### Views

- [x] World management (create / switch / delete).
- [x] Event list + editor (with live absolute/relative conflict warning).
- [x] Character list + editor (relations picker for parents/partners).
- [x] Timeline view (custom SVG, ordered by resolved date, floating lane).
- [x] Family tree view (custom SVG for a selected character).
- [x] Issues panel (per-world validation diagnostics) + inline diagnostics on entities.
- [x] Export/import UI.

### Wrap-up

- [x] `npm run build` clean; domain unit tests pass.
- [x] Update `docs/features.md` statuses and `docs/codebase.md` if layout changed.
- [x] Peer review; address findings.
