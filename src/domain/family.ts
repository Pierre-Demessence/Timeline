import type { Character, Id } from './types';

export type FamilyNode = {
  character: Character;
  /** 0 = selected character; negative = ancestors (drawn above); positive = descendants (below). */
  generation: number;
};

export type ParentEdge = { parentId: Id; childId: Id };
export type PartnerEdge = { aId: Id; bId: Id };

export type FamilyGraph = {
  nodes: FamilyNode[];
  parentEdges: ParentEdge[];
  partnerEdges: PartnerEdge[];
};

/**
 * Derive the family graph around a selected character: ancestors upward via
 * `parentIds`, descendants downward via derived child links, and partners on the
 * same generation row. Partners are attached but not recursively expanded.
 * Cycle guards (visited sets) keep malformed data from looping forever.
 */
export function buildFamilyGraph(characters: Character[], selectedId: Id): FamilyGraph {
  const byId = new Map<Id, Character>(characters.map((c) => [c.id, c]));
  if (!byId.has(selectedId)) {
    return { nodes: [], parentEdges: [], partnerEdges: [] };
  }

  const childrenOf = new Map<Id, Id[]>();
  for (const character of characters) {
    for (const parentId of character.parentIds) {
      const list = childrenOf.get(parentId);
      if (list) list.push(character.id);
      else childrenOf.set(parentId, [character.id]);
    }
  }

  const generation = new Map<Id, number>();
  generation.set(selectedId, 0);

  const walk = (startId: Id, step: 1 | -1, nextIds: (c: Character) => Id[]): void => {
    const queue: Id[] = [startId];
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const current = byId.get(currentId);
      if (!current) continue;
      const currentGen = generation.get(currentId)!;
      for (const nextId of nextIds(current)) {
        if (!byId.has(nextId) || generation.has(nextId)) continue;
        generation.set(nextId, currentGen + step);
        queue.push(nextId);
      }
    }
  };

  walk(selectedId, -1, (c) => c.parentIds);
  walk(selectedId, 1, (c) => childrenOf.get(c.id) ?? []);

  const partnerEdgeKeys = new Set<string>();
  const partnerEdges: PartnerEdge[] = [];
  const addPartnerEdge = (a: Id, b: Id): void => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (partnerEdgeKeys.has(key)) return;
    partnerEdgeKeys.add(key);
    partnerEdges.push({ aId: a, bId: b });
  };

  for (const id of [...generation.keys()]) {
    const character = byId.get(id);
    if (!character) continue;
    const baseGen = generation.get(id)!;
    for (const partnerId of character.partnerIds) {
      if (partnerId === id || !byId.has(partnerId)) continue;
      if (!generation.has(partnerId)) generation.set(partnerId, baseGen);
      addPartnerEdge(id, partnerId);
    }
  }

  const parentEdges: ParentEdge[] = [];
  for (const id of generation.keys()) {
    const character = byId.get(id);
    if (!character) continue;
    for (const parentId of character.parentIds) {
      if (generation.has(parentId)) parentEdges.push({ parentId, childId: id });
    }
  }

  const nodes: FamilyNode[] = [];
  for (const [id, gen] of generation) {
    const character = byId.get(id);
    if (character) nodes.push({ character, generation: gen });
  }
  nodes.sort((a, b) => a.generation - b.generation || a.character.name.localeCompare(b.character.name));

  return { nodes, parentEdges, partnerEdges };
}
