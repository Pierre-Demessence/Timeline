import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  Character,
  Id,
  PersistedState,
  ThemePreference,
  World,
  WorldEvent,
} from '../domain/types';
import { loadState, saveState } from './persistence';

export type CharacterInput = Omit<Character, 'id' | 'worldId'>;
export type EventInput = Omit<WorldEvent, 'id' | 'worldId'>;

export type Store = {
  state: PersistedState;
  createWorld: (name: string) => World;
  updateWorld: (id: Id, patch: Partial<Pick<World, 'name' | 'description'>>) => void;
  deleteWorld: (id: Id) => void;
  setActiveWorld: (id: Id | undefined) => void;
  addCharacter: (worldId: Id, input: CharacterInput) => Character;
  updateCharacter: (character: Character) => void;
  deleteCharacter: (id: Id) => void;
  addEvent: (worldId: Id, input: EventInput) => WorldEvent;
  updateEvent: (event: WorldEvent) => void;
  deleteEvent: (id: Id) => void;
  setTheme: (theme: ThemePreference) => void;
  replaceState: (state: PersistedState) => void;
};

function newId(): Id {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function unique(ids: Id[]): Id[] {
  return [...new Set(ids)];
}

/** Sanitize a character's relations and keep partner links symmetric across the world. */
function reconcileRelations(
  characters: Character[],
  changed: Character,
  previous?: Character,
): Character[] {
  const validIds = new Set(characters.map((c) => c.id));
  validIds.add(changed.id);

  const cleanChanged: Character = {
    ...changed,
    parentIds: unique(changed.parentIds.filter((id) => id !== changed.id && validIds.has(id))),
    partnerIds: unique(changed.partnerIds.filter((id) => id !== changed.id && validIds.has(id))),
  };

  const previousPartners = new Set(previous?.partnerIds ?? []);
  const nextPartners = new Set(cleanChanged.partnerIds);
  const added = [...nextPartners].filter((id) => !previousPartners.has(id));
  const removed = [...previousPartners].filter((id) => !nextPartners.has(id));

  return characters.map((c) => {
    if (c.id === cleanChanged.id) return cleanChanged;
    if (added.includes(c.id) && !c.partnerIds.includes(cleanChanged.id)) {
      return { ...c, partnerIds: [...c.partnerIds, cleanChanged.id] };
    }
    if (removed.includes(c.id) && c.partnerIds.includes(cleanChanged.id)) {
      return { ...c, partnerIds: c.partnerIds.filter((id) => id !== cleanChanged.id) };
    }
    return c;
  });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  const createWorld = useCallback((name: string): World => {
    const now = Date.now();
    const world: World = { id: newId(), name: name.trim() || 'Untitled world', createdAt: now, updatedAt: now };
    setState((prev) => ({ ...prev, worlds: [...prev.worlds, world], activeWorldId: world.id }));
    return world;
  }, []);

  const updateWorld = useCallback((id: Id, patch: Partial<Pick<World, 'name' | 'description'>>) => {
    setState((prev) => ({
      ...prev,
      worlds: prev.worlds.map((w) => (w.id === id ? { ...w, ...patch, updatedAt: Date.now() } : w)),
    }));
  }, []);

  const deleteWorld = useCallback((id: Id) => {
    setState((prev) => ({
      ...prev,
      worlds: prev.worlds.filter((w) => w.id !== id),
      characters: prev.characters.filter((c) => c.worldId !== id),
      events: prev.events.filter((e) => e.worldId !== id),
      activeWorldId: prev.activeWorldId === id ? undefined : prev.activeWorldId,
    }));
  }, []);

  const setActiveWorld = useCallback((id: Id | undefined) => {
    setState((prev) => ({ ...prev, activeWorldId: id }));
  }, []);

  const addCharacter = useCallback((worldId: Id, input: CharacterInput): Character => {
    const character: Character = { ...input, id: newId(), worldId };
    setState((prev) => ({
      ...prev,
      characters: reconcileRelations([...prev.characters, character], character),
    }));
    return character;
  }, []);

  const updateCharacter = useCallback((character: Character) => {
    setState((prev) => {
      const previous = prev.characters.find((c) => c.id === character.id);
      const merged = prev.characters.some((c) => c.id === character.id)
        ? prev.characters.map((c) => (c.id === character.id ? character : c))
        : [...prev.characters, character];
      return { ...prev, characters: reconcileRelations(merged, character, previous) };
    });
  }, []);

  const deleteCharacter = useCallback((id: Id) => {
    setState((prev) => ({
      ...prev,
      characters: prev.characters
        .filter((c) => c.id !== id)
        .map((c) => ({
          ...c,
          parentIds: c.parentIds.filter((pid) => pid !== id),
          partnerIds: c.partnerIds.filter((pid) => pid !== id),
        })),
    }));
  }, []);

  const addEvent = useCallback((worldId: Id, input: EventInput): WorldEvent => {
    const event: WorldEvent = { ...input, id: newId(), worldId };
    setState((prev) => ({ ...prev, events: [...prev.events, event] }));
    return event;
  }, []);

  const updateEvent = useCallback((event: WorldEvent) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === event.id ? event : e)),
    }));
  }, []);

  const deleteEvent = useCallback((id: Id) => {
    setState((prev) => ({
      ...prev,
      events: prev.events
        .filter((e) => e.id !== id)
        .map((e) => (e.relativeTo?.eventId === id ? { ...e, relativeTo: undefined } : e)),
    }));
  }, []);

  const replaceState = useCallback((next: PersistedState) => {
    setState(next);
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const store = useMemo<Store>(
    () => ({
      state,
      createWorld,
      updateWorld,
      deleteWorld,
      setActiveWorld,
      addCharacter,
      updateCharacter,
      deleteCharacter,
      addEvent,
      updateEvent,
      deleteEvent,
      setTheme,
      replaceState,
    }),
    [
      state,
      createWorld,
      updateWorld,
      deleteWorld,
      setActiveWorld,
      addCharacter,
      updateCharacter,
      deleteCharacter,
      addEvent,
      updateEvent,
      deleteEvent,
      setTheme,
      replaceState,
    ],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used within a StoreProvider');
  return store;
}
