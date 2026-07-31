# Features

Legend — Status: ✅ done · 🚧 in progress · 📋 planned (MVP) · 💡 future idea.

## MVP

| Feature | Status | Description |
| --- | --- | --- |
| Multi-world management | ✅ | Create, switch between, and delete separate worlds/universes/saves. All data is scoped to a world. |
| Events | ✅ | Create events with a title (required) and optional description, absolute date, relative date, and location. |
| Absolute + relative dates | ✅ | An event can have an absolute date and/or a relative offset ("X units after/before another event"). Relative-only chains resolve to absolute dates when any event in the chain is anchored. |
| Validation / consistency checks | ✅ | Non-blocking checks surface likely mistakes both inline on the entity and in a per-world Issues panel. Seed checks: absolute/relative date conflict, relative-date cycle, dangling anchor, death before birth, child born before parent, ancestry cycle, self-relation. Extensible registry for adding more checks later. |
| Characters | ✅ | Create characters with a name (required) and optional description, gender, birth date, and death date. |
| Character relations | ✅ | Parent/child and partner relations, edited via searchable pickers (scales to large casts). |
| Character list sort + search | ✅ | Characters are listed alphabetically and can be filtered by name. |
| Timeline view | ✅ | Custom visual timeline of a world's events, ordered by resolved date. |
| Family tree view | ✅ | Custom family tree for a selected character (ancestors, descendants, partners); node colour shows gender. |
| Export / import | ✅ | Export all data to a `.json` file and import it back, for backup and portability. |
| Local persistence | ✅ | All data stored in `localStorage`, surviving reloads. |
| Theme | ✅ | Light / dark / system theme, toggled from the header and persisted with the document. |

## Future ideas

| Feature | Status | Description |
| --- | --- | --- |
| Flexible/per-world calendars | 💡 | Let each world choose a display format (plain year vs. Gregorian-like calendar) over the abstract numeric model. |
| More entity metadata | 💡 | Richer fields for events/characters (tags, images, arbitrary attributes). |
| Locations as first-class entities | 💡 | Manage locations separately and link events/characters to them. |
| IndexedDB storage | 💡 | Migrate from `localStorage` if datasets grow large. |
| Additional relation types | 💡 | Siblings, mentors, rivalries, etc. |
