import type {
  Character,
  Gender,
  Id,
  PersistedState,
  RelativeAnchor,
  ThemePreference,
  TimePoint,
  World,
  WorldEvent,
} from '../domain/types';

export const SCHEMA_VERSION = 2;
const STORAGE_KEY = 'timeline.state';

export function emptyState(): PersistedState {
  return { schemaVersion: SCHEMA_VERSION, worlds: [], characters: [], events: [], theme: 'auto' };
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = parseState(JSON.parse(raw));
    return parsed ?? emptyState();
  } catch {
    return emptyState();
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable or full; ignore for the MVP.
  }
}

export function exportStateToJson(state: PersistedState): string {
  return JSON.stringify(state, null, 2);
}

/** Parse an imported JSON string. Returns the state or throws with a message. */
export function importStateFromJson(json: string): PersistedState {
  const parsed = parseState(JSON.parse(json));
  if (!parsed) throw new Error('The file does not contain a valid Timeline export.');
  return parsed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function asTimePoint(value: unknown): TimePoint | undefined {
  if (isRecord(value) && typeof value.value === 'number') return { value: value.value };
  return undefined;
}

function asStringArray(value: unknown): Id[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function parseWorld(value: unknown): World | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id);
  const name = asString(value.name);
  if (!id || name === undefined) return null;
  return {
    id,
    name,
    description: asString(value.description),
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : Date.now(),
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : Date.now(),
  };
}

function asGender(value: unknown): Gender {
  return value === 'male' || value === 'female' || value === 'other' ? value : 'unknown';
}

function asTheme(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'auto';
}

function parseCharacter(value: unknown): Character | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id);
  const worldId = asString(value.worldId);
  const name = asString(value.name);
  if (!id || !worldId || name === undefined) return null;
  return {
    id,
    worldId,
    name,
    description: asString(value.description),
    gender: asGender(value.gender),
    birth: asTimePoint(value.birth),
    death: asTimePoint(value.death),
    parentIds: asStringArray(value.parentIds),
    partnerIds: asStringArray(value.partnerIds),
  };
}

function parseRelativeAnchor(value: unknown): RelativeAnchor | undefined {
  if (!isRecord(value)) return undefined;
  const eventId = asString(value.eventId);
  const direction = value.direction === 'before' ? 'before' : 'after';
  if (!eventId || typeof value.offset !== 'number') return undefined;
  return { eventId, offset: value.offset, direction };
}

function parseEvent(value: unknown): WorldEvent | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id);
  const worldId = asString(value.worldId);
  const title = asString(value.title);
  if (!id || !worldId || title === undefined) return null;
  return {
    id,
    worldId,
    title,
    description: asString(value.description),
    location: asString(value.location),
    absoluteDate: asTimePoint(value.absoluteDate),
    relativeTo: parseRelativeAnchor(value.relativeTo),
  };
}

function parseState(data: unknown): PersistedState | null {
  if (!isRecord(data)) return null;
  const worlds = Array.isArray(data.worlds)
    ? data.worlds.map(parseWorld).filter((w): w is World => w !== null)
    : [];
  const characters = Array.isArray(data.characters)
    ? data.characters.map(parseCharacter).filter((c): c is Character => c !== null)
    : [];
  const events = Array.isArray(data.events)
    ? data.events.map(parseEvent).filter((e): e is WorldEvent => e !== null)
    : [];
  const activeWorldId = asString(data.activeWorldId);
  return { schemaVersion: SCHEMA_VERSION, worlds, characters, events, activeWorldId, theme: asTheme(data.theme) };
}
