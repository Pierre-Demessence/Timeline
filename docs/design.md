# Design

Technical design for the Timeline MVP. Covers the data model, date/relative-time
resolution, and the two custom visual views.

## Overview

The app is a fully client-side React SPA. A single JSON document holds every
world and its entities; it is loaded from `localStorage` on startup and saved on
change. Domain logic (date resolution, family-tree derivation) is pure
TypeScript in `src/domain/`, independent of React and storage.

```
┌─────────────┐   actions    ┌──────────┐   pure calls   ┌────────────┐
│  React views │ ───────────▶ │  store   │ ─────────────▶ │  domain/   │
│ (SVG + CSS)  │ ◀─────────── │ (state)  │ ◀───────────── │ (logic)    │
└─────────────┘   state       └────┬─────┘                └────────────┘
                                    │ save/load
                                    ▼
                             localStorage (JSON)
```

## Data model

All types live in `src/domain/types.ts`. IDs are opaque strings
(`crypto.randomUUID()`).

### TimePoint

A `TimePoint` is an **abstract numeric value** on a world's timeline. For the
MVP it is effectively a year; the `value` may be fractional to allow finer
granularity later. All display goes through `src/domain/time.ts` so a future
per-world calendar is a single-location change.

```ts
type TimePoint = { value: number };
```

### World

```ts
type World = {
  id: string;
  name: string;
  description?: string;
  createdAt: number; // wall-clock ms, for sorting the world list
  updatedAt: number;
};
```

### Character

Relations are stored **once** and reverse links are derived:

- `parentIds` is authoritative; a character's children are all characters that
  list it in their `parentIds`.
- `partnerIds` is symmetric; the store keeps both sides in sync on edit.

```ts
type Gender = 'male' | 'female' | 'other' | 'unknown';

type Character = {
  id: string;
  worldId: string;
  name: string;
  description?: string;
  gender: Gender;         // defaults to 'unknown' (migrated for pre-v2 saves)
  birth?: TimePoint;
  death?: TimePoint;
  parentIds: string[];   // 0..n (biological/step parents — no enforced max)
  partnerIds: string[];  // symmetric
};
```

### Event

An event may carry an absolute date, a relative anchor, or both.

```ts
type RelativeAnchor = {
  eventId: string;          // the event this one is measured from
  offset: number;           // magnitude in TimePoint units (>= 0)
  direction: 'after' | 'before';
};

type WorldEvent = {
  id: string;
  worldId: string;
  title: string;
  description?: string;
  location?: string;
  absoluteDate?: TimePoint;
  relativeTo?: RelativeAnchor;
};
```

### Persisted document

```ts
type PersistedState = {
  schemaVersion: number;      // bumped on any breaking shape change
  worlds: World[];
  characters: Character[];
  events: WorldEvent[];
  activeWorldId?: string;
  theme: 'light' | 'dark' | 'auto';  // UI colour scheme, defaults to 'auto'
};
```

## Date / relative-time resolution

`src/domain/time.ts` computes a **resolved absolute date** for every event.

For an event `E`:

1. Follow the `relativeTo` chain, accumulating signed offsets
   (`after` = +offset, `before` = −offset), until reaching an event that has an
   `absoluteDate`. The resolved date is that anchor's absolute value plus the
   accumulated offset.
2. If `E` (or any event reached) has its own `absoluteDate`, that value is used
   directly as the anchor for the remainder of the walk.
3. If the chain ends without any absolute date, `E` is **floating** — it has a
   position relative to its neighbours but no absolute date to display.

Resolution is done for the whole world in one pass (memoized per event) so the
timeline can order every event by its resolved date in one computation. The
date-specific diagnostics it produces (conflict, cycle, dangling anchor) feed
into the validation system below.

## Validation

Validation is a first-class, **non-blocking** feature: the user is never
prevented from saving, but the app surfaces likely mistakes so they can be
fixed. `src/domain/validation.ts` runs a set of independent **checks** over a
world and returns a flat list of diagnostics.

```ts
type Severity = 'error' | 'warning' | 'info';

type Diagnostic = {
  id: string;              // stable check id, e.g. 'character.death-before-birth'
  severity: Severity;
  message: string;         // human-readable summary
  entityRefs: Array<{ kind: 'world' | 'character' | 'event'; id: string }>;
};
```

Each check is a pure function `(worldData) => Diagnostic[]`, so new checks are
added by registering one more function — nothing else changes. Diagnostics are
surfaced two ways: **inline** on the offending entity (in its editor/card) and
aggregated in a global **Issues** panel per world.

### Seed checks (MVP)

Date/event checks (from the resolver):

- **Absolute/relative conflict** — an event has both an `absoluteDate` and a
  `relativeTo` that disagree beyond a small epsilon. The stored `absoluteDate`
  wins for display; the diagnostic reports the difference. (`warning`)
- **Relative-date cycle** — the `relativeTo` chain loops back on itself; the
  event is treated as floating. (`error`)
- **Dangling anchor** — `relativeTo.eventId` points to a missing event.
  (`error`)

Character/relation checks:

- **Death before birth** — a character's `death` is earlier than its `birth`.
  (`error`)
- **Child born before parent** — a character's `birth` is earlier than a
  parent's `birth`. (`warning`)
- **Ancestry cycle** — a character is its own ancestor via `parentIds` (also
  catches self-parenting). (`error`)
- **Self-relation** — a character lists itself as a parent or partner.
  (`error`)

Checks compare `TimePoint`s only when both operands are known (dates are
optional), so incomplete data never produces false positives.

### Future checks (design for extensibility)

Examples the registry is meant to accommodate later without structural change:
child born after a parent's death by more than a plausible margin, partners
whose lifespans never overlap, duplicate names, orphaned references, etc.

## Views

### Timeline

Custom SVG. Events are laid out along a horizontal axis ordered by resolved
date. Floating (unanchored) events are shown in a separate lane so they remain
visible without a fixed position. Hover/click reveals details; clicking opens
the event editor.

### Family tree

Custom SVG for a **selected character**. Renders:

- Ancestors upward (parents, grandparents, …) via `parentIds`.
- Descendants downward (children, grandchildren, …) via derived child links.
- Partners drawn beside the character on the same generation row.

Layout is generation-banded (each generation on its own horizontal row) with
connectors for parent→child and partner links. `src/domain/family.ts` derives
the generation graph (with cycle guards for malformed data); the view only
positions and draws it.

## Non-goals (MVP)

- No real-calendar date math, timezones, or localization of dates.
- No collaborative/multi-device sync; single browser, single machine.
- No undo/redo history beyond what export/import backups provide.
