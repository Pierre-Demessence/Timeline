import type { PersistedState, WorldData } from '../domain/types';

export function selectWorldData(state: PersistedState, worldId: string | undefined): WorldData | null {
  if (!worldId) return null;
  const world = state.worlds.find((w) => w.id === worldId);
  if (!world) return null;
  return {
    world,
    characters: state.characters.filter((c) => c.worldId === worldId),
    events: state.events.filter((e) => e.worldId === worldId),
  };
}
