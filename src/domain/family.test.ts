import { describe, expect, it } from 'vitest';
import type { Character } from './types';
import { buildFamilyGraph } from './family';

function makeCharacter(
  partial: Partial<Character> & Pick<Character, 'id'>,
): Character {
  return {
    worldId: 'w1',
    name: partial.id,
    gender: 'unknown',
    parentIds: [],
    partnerIds: [],
    ...partial,
  };
}

describe('buildFamilyGraph', () => {
  it('returns an empty graph for an unknown character', () => {
    const graph = buildFamilyGraph([], 'missing');
    expect(graph.nodes).toHaveLength(0);
  });

  it('includes ancestors above and descendants below the selected character', () => {
    const characters = [
      makeCharacter({ id: 'grandparent' }),
      makeCharacter({ id: 'parent', parentIds: ['grandparent'] }),
      makeCharacter({ id: 'self', parentIds: ['parent'] }),
      makeCharacter({ id: 'child', parentIds: ['self'] }),
    ];
    const graph = buildFamilyGraph(characters, 'self');
    const gen = new Map(graph.nodes.map((n) => [n.character.id, n.generation]));
    expect(gen.get('self')).toBe(0);
    expect(gen.get('parent')).toBe(-1);
    expect(gen.get('grandparent')).toBe(-2);
    expect(gen.get('child')).toBe(1);
  });

  it('attaches partners on the same generation row', () => {
    const characters = [
      makeCharacter({ id: 'self', partnerIds: ['spouse'] }),
      makeCharacter({ id: 'spouse', partnerIds: ['self'] }),
    ];
    const graph = buildFamilyGraph(characters, 'self');
    const gen = new Map(graph.nodes.map((n) => [n.character.id, n.generation]));
    expect(gen.get('spouse')).toBe(0);
    expect(graph.partnerEdges).toHaveLength(1);
  });

  it('produces parent edges only between nodes in the graph', () => {
    const characters = [
      makeCharacter({ id: 'parent' }),
      makeCharacter({ id: 'self', parentIds: ['parent'] }),
    ];
    const graph = buildFamilyGraph(characters, 'self');
    expect(graph.parentEdges).toContainEqual({ parentId: 'parent', childId: 'self' });
  });

  it('does not loop on malformed cyclic parentage', () => {
    const characters = [
      makeCharacter({ id: 'a', parentIds: ['b'] }),
      makeCharacter({ id: 'b', parentIds: ['a'] }),
    ];
    expect(() => buildFamilyGraph(characters, 'a')).not.toThrow();
  });
});
