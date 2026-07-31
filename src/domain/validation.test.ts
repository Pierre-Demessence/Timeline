import { describe, expect, it } from 'vitest';
import type { Character, World, WorldData, WorldEvent } from './types';
import { validateWorld } from './validation';

const world: World = { id: 'w1', name: 'Test', createdAt: 0, updatedAt: 0 };

function makeCharacter(partial: Partial<Character> & Pick<Character, 'id'>): Character {
  return { worldId: 'w1', name: partial.id, gender: 'unknown', parentIds: [], partnerIds: [], ...partial };
}

function makeData(characters: Character[], events: WorldEvent[] = []): WorldData {
  return { world, characters, events };
}

function ids(data: WorldData): string[] {
  return validateWorld(data).map((d) => d.id);
}

describe('validateWorld', () => {
  it('reports no diagnostics for consistent data', () => {
    const data = makeData([
      makeCharacter({ id: 'parent', birth: { value: 10 } }),
      makeCharacter({ id: 'child', birth: { value: 40 }, parentIds: ['parent'] }),
    ]);
    expect(validateWorld(data)).toHaveLength(0);
  });

  it('flags death before birth', () => {
    const data = makeData([
      makeCharacter({ id: 'x', birth: { value: 50 }, death: { value: 20 } }),
    ]);
    expect(ids(data)).toContain('character.death-before-birth');
  });

  it('flags a child born before their parent', () => {
    const data = makeData([
      makeCharacter({ id: 'parent', birth: { value: 100 } }),
      makeCharacter({ id: 'child', birth: { value: 50 }, parentIds: ['parent'] }),
    ]);
    expect(ids(data)).toContain('relation.child-before-parent');
  });

  it('flags self-relations', () => {
    const data = makeData([makeCharacter({ id: 'x', parentIds: ['x'] })]);
    expect(ids(data)).toContain('relation.self-relation');
  });

  it('flags ancestry cycles', () => {
    const data = makeData([
      makeCharacter({ id: 'a', parentIds: ['b'] }),
      makeCharacter({ id: 'b', parentIds: ['a'] }),
    ]);
    expect(ids(data)).toContain('relation.ancestry-cycle');
  });

  it('flags date conflicts from the resolver', () => {
    const data = makeData(
      [],
      [
        { id: 'a', worldId: 'w1', title: 'A', absoluteDate: { value: 100 } },
        {
          id: 'b',
          worldId: 'w1',
          title: 'B',
          absoluteDate: { value: 200 },
          relativeTo: { eventId: 'a', offset: 10, direction: 'after' },
        },
      ],
    );
    expect(ids(data)).toContain('event.date-conflict');
  });
});
