export type Id = string;

/**
 * Abstract numeric position on a world's timeline. For the MVP this is a year;
 * `value` may be fractional to allow finer granularity later. All formatting is
 * centralized in `time.ts` so a future per-world calendar is a single change.
 */
export type TimePoint = { value: number };

export type World = {
  id: Id;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
};

export type Gender = 'male' | 'female' | 'other' | 'unknown';

export type Character = {
  id: Id;
  worldId: Id;
  name: string;
  description?: string;
  gender: Gender;
  birth?: TimePoint;
  death?: TimePoint;
  parentIds: Id[];
  partnerIds: Id[];
};

export type RelativeDirection = 'after' | 'before';

export type RelativeAnchor = {
  eventId: Id;
  offset: number;
  direction: RelativeDirection;
};

export type WorldEvent = {
  id: Id;
  worldId: Id;
  title: string;
  description?: string;
  location?: string;
  absoluteDate?: TimePoint;
  relativeTo?: RelativeAnchor;
};

export type ThemePreference = 'light' | 'dark' | 'auto';

export type PersistedState = {
  schemaVersion: number;
  worlds: World[];
  characters: Character[];
  events: WorldEvent[];
  activeWorldId?: Id;
  theme: ThemePreference;
};

/** All entities belonging to a single world, sliced from the full state. */
export type WorldData = {
  world: World;
  characters: Character[];
  events: WorldEvent[];
};
