# Enhancements v1

Post-MVP enhancements. UI library decision: **Mantine, no Tailwind** (searchable
selects, built-in dark mode, coexists with the existing CSS-variable system and
untouched custom SVG views).

## Goals

1. Dark theme support (light / dark / system, persisted).
2. Gender field on characters.
3. Characters sorted alphabetically in the Characters tab (+ search/filter).
4. Replace parent/partner checkbox lists with searchable pickers.
5. Introduce Mantine for generic UI (buttons, headers, dialogs, inputs, selects)
   while keeping the custom SVG timeline and family-tree rendering.

## Tasks

### 1. Add Mantine

- [x] Install `@mantine/core`, `@mantine/hooks`, `@mantine/core/styles.css`.
- [x] Wrap the app in `MantineProvider` in [main.tsx](../../src/main.tsx),
      importing Mantine styles before `styles.css`.
- [x] Map the existing CSS variables in [styles.css](../../src/styles.css) to
      Mantine's color scheme so hand-written CSS and SVG follow the theme.

### 2. Dark theme

- [x] Add a `theme: 'light' | 'dark' | 'auto'` field to `PersistedState`
      (default `'auto'`); bump `SCHEMA_VERSION` to 2; parse/migrate in
      [persistence.ts](../../src/store/persistence.ts).
- [x] Drive `MantineProvider` `colorScheme` from the stored value; add a
      light/dark `dark:` CSS-variable block so the custom SVG views adapt.
- [x] Add a theme toggle control in the app header ([App.tsx](../../src/App.tsx)).

### 3. Gender field

- [x] Add `gender?: 'male' | 'female' | 'other' | 'unknown'` to `Character`
      (string union — no TS enum, per tsconfig).
- [x] Parse it in `parseCharacter` (default `'unknown'` when absent so existing
      saves migrate cleanly).
- [x] Add a gender `Select` to the character editor.
- [x] Show gender in the character list row and (optional) color-code
      family-tree nodes by gender.

### 4. Character list: sort + search

- [x] Sort `data.characters` alphabetically by `name` (locale-aware) in
      [CharactersView.tsx](../../src/views/CharactersView.tsx).
- [x] Add a Mantine `TextInput` search box to filter the list by name.

### 5. Relation pickers

- [x] Replace the parent checkbox list with a searchable `MultiSelect` (no hard
      cap — keeps step-parent flexibility), options sorted alphabetically,
      self excluded.
- [x] Replace the partner checkbox list with a searchable `MultiSelect`
      (usually 1, occasionally 2–3), options sorted alphabetically.
- [x] Preserve existing store behaviour: `parentIds` authoritative,
      `partnerIds` symmetric (reconcileRelations already handles this).
- [x] Remove the now-unused `RelationPicker` / `checkbox-list` code + CSS.

### 6. Consistency pass (generic UI)

- [x] Swap the most-used custom buttons/headers/inputs for Mantine equivalents
      where it improves consistency, WITHOUT touching the SVG rendering in
      [TimelineView.tsx](../../src/views/TimelineView.tsx) and
      [FamilyTreeView.tsx](../../src/views/FamilyTreeView.tsx). Buttons, text
      inputs, textareas, checkboxes, and selects across App/Worlds/Events/
      Characters/FamilyTree are now Mantine; the tab nav stays native (custom
      CSS). Removed the conflicting global `button`/`input` element styles.

## Validation

- [x] `npm run typecheck`, `npm run test`, `npm run build` all green.
- [x] Existing localStorage saves load without loss (schema migration).
- [x] Manual/E2E: theme toggle, gender edit, alphabetical order, search,
      parent/partner pickers at scale.

## Docs

- [x] Update `docs/design.md` (data model: gender, theme), `docs/tech-stack.md`
      (Mantine), `docs/features.md`.
