# Tech Stack

## Primary

- **Language:** TypeScript (strict).
- **Build tool / dev server:** Vite.
- **UI framework:** React.
- **Component library:** Mantine (`@mantine/core`, `@mantine/hooks`) for generic UI (inputs, selects, buttons) and light/dark theming. The timeline and family-tree views remain custom SVG + CSS.
- **Rendering:** Custom SVG + CSS for the timeline and family-tree views (no charting/graph library).
- **Persistence:** Browser `localStorage`, storing a single versioned JSON document. Export/import to a `.json` file is a first-class feature. IndexedDB is a possible future migration if the dataset outgrows `localStorage`.

## Package manager

- npm.

## Minimum supported versions

- Node.js: 20 LTS or newer.
- Modern evergreen browsers (Chromium, Firefox, Safari) with ES2020 support.

## Conventions

- Prefer TypeScript for all new code.
- `erasableSyntaxOnly`-friendly style: no enums, no namespaces, no constructor parameter properties; use `import type` for type-only imports.
- No backend, no network calls. Everything runs in the browser.
