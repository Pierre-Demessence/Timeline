# Codebase Map

> This describes the intended layout for the MVP. Update as the structure evolves.

```
Timeline/
├── docs/               # Human + agent documentation
│   ├── plans/          # In-progress plans (checklists); done/ holds completed plans
│   └── agent/          # Agent operational notes
├── public/             # Static assets served as-is
├── src/
│   ├── main.tsx        # React entry point
│   ├── App.tsx         # Top-level app shell / routing between views
│   ├── domain/         # Pure domain types + logic (no React, no storage)
│   │   ├── types.ts    # World, Character, Event, TimePoint, relations
│   │   ├── time.ts     # TimePoint formatting + relative-date resolution
│   │   ├── family.ts   # Ancestor/descendant/partner graph derivation
│   │   └── validation.ts # Consistency checks -> Diagnostic[] (extensible registry)
│   ├── store/          # State management + persistence
│   │   ├── store.tsx    # App state (worlds, entities) + actions (React context)
│   │   ├── selectors.ts # Derive per-world data slices from state
│   │   └── persistence.ts  # localStorage load/save, export/import, schema version
│   ├── views/          # Screen-level React components
│   │   ├── WorldsView.tsx   # Create / switch / delete worlds
│   │   ├── EventsView.tsx   # Event list + editor
│   │   ├── CharactersView.tsx # Character list + editor
│   │   ├── TimelineView.tsx # Custom SVG timeline of events
│   │   ├── FamilyTreeView.tsx # Custom SVG family tree for a selected character
│   │   ├── IssuesView.tsx   # Per-world validation diagnostics panel
│   │   └── helpers.ts       # Small form/parse helpers for the views
└── index.html
```

## Conventions

- **Domain logic is framework-free.** Everything in `src/domain/` is pure TypeScript, unit-testable without React or the DOM. Date resolution and family-tree derivation live here.
- **Storage is isolated** in `src/store/persistence.ts`. The rest of the app never touches `localStorage` directly.
- **Dates are abstract.** A `TimePoint` is a numeric value on the world's timeline. All formatting goes through `src/domain/time.ts`, so a future per-world calendar/display format is a change in one place.
- **IDs** are stable string identifiers (e.g. `crypto.randomUUID()`), generated at creation time.
- Naming: `PascalCase` for components/types, `camelCase` for functions/variables, one component per file.
- Where to add things: new entity kinds → `domain/types.ts` + a `views/` folder; new persisted state → bump the schema version in `persistence.ts`.
