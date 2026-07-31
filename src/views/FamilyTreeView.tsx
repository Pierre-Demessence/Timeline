import { useMemo, useState } from 'react';
import { Select } from '@mantine/core';
import type { Gender, WorldData } from '../domain/types';
import { buildFamilyGraph, type FamilyNode } from '../domain/family';

const NODE_W = 150;
const NODE_H = 46;
const GAP_X = 40;
const GAP_Y = 70;
const MARGIN = 30;

const GENDER_COLOR: Record<Gender, string> = {
  male: '#4f7cff',
  female: '#e06bb0',
  other: '#8a63d2',
  unknown: 'var(--border)',
};

export function FamilyTreeView({ data }: { data: WorldData }) {
  const [selectedId, setSelectedId] = useState<string>('');

  const activeId = useMemo(() => {
    if (data.characters.some((c) => c.id === selectedId)) return selectedId;
    return data.characters[0]?.id ?? '';
  }, [selectedId, data.characters]);

  const graph = useMemo(
    () => (activeId ? buildFamilyGraph(data.characters, activeId) : null),
    [data.characters, activeId],
  );

  if (data.characters.length === 0) {
    return <div className="empty">No characters to show. Add some characters first.</div>;
  }

  const positions = new Map<string, { cx: number; top: number }>();
  let width = 400;
  let height = 200;

  if (graph) {
    const byGen = new Map<number, FamilyNode[]>();
    for (const node of graph.nodes) {
      const list = byGen.get(node.generation);
      if (list) list.push(node);
      else byGen.set(node.generation, [node]);
    }
    const generations = [...byGen.keys()].sort((a, b) => a - b);
    let maxRow = 1;
    generations.forEach((gen, rowIndex) => {
      const rowNodes = byGen.get(gen)!;
      maxRow = Math.max(maxRow, rowNodes.length);
      rowNodes.forEach((node, i) => {
        positions.set(node.character.id, {
          cx: MARGIN + NODE_W / 2 + i * (NODE_W + GAP_X),
          top: MARGIN + rowIndex * (NODE_H + GAP_Y),
        });
      });
    });
    width = MARGIN * 2 + maxRow * (NODE_W + GAP_X) - GAP_X;
    height = MARGIN * 2 + generations.length * (NODE_H + GAP_Y) - GAP_Y;
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Family tree</h2>
        <div style={{ flex: 1 }} />
        <label htmlFor="family-select" style={{ margin: 0 }}>
          Character:
        </label>
        <Select
          id="family-select"
          aria-label="Character"
          data={data.characters.map((c) => ({ value: c.id, label: c.name }))}
          value={activeId || null}
          onChange={(value) => value && setSelectedId(value)}
          allowDeselect={false}
          searchable
          w={220}
        />
      </div>

      <div className="diagram">
        <svg width={width} height={height} role="img" aria-label="Family tree">
          {graph?.parentEdges.map((edge, i) => {
            const parent = positions.get(edge.parentId);
            const child = positions.get(edge.childId);
            if (!parent || !child) return null;
            return (
              <line
                key={`p${i}`}
                x1={parent.cx}
                y1={parent.top + NODE_H}
                x2={child.cx}
                y2={child.top}
                stroke="var(--text-muted)"
                strokeWidth={1.5}
              />
            );
          })}
          {graph?.partnerEdges.map((edge, i) => {
            const a = positions.get(edge.aId);
            const b = positions.get(edge.bId);
            if (!a || !b) return null;
            return (
              <line
                key={`m${i}`}
                x1={a.cx}
                y1={a.top + NODE_H / 2}
                x2={b.cx}
                y2={b.top + NODE_H / 2}
                stroke="var(--primary)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            );
          })}
          {graph?.nodes.map((node) => {
            const pos = positions.get(node.character.id);
            if (!pos) return null;
            const isSelected = node.character.id === activeId;
            return (
              <g key={node.character.id} transform={`translate(${pos.cx - NODE_W / 2}, ${pos.top})`}>
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  fill={isSelected ? 'var(--primary)' : 'var(--surface)'}
                  stroke={isSelected ? 'var(--primary)' : GENDER_COLOR[node.character.gender]}
                  strokeWidth={isSelected ? 2 : 1.5}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedId(node.character.id)}
                />
                <text
                  x={NODE_W / 2}
                  y={NODE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={600}
                  className={isSelected ? 'node-label selected' : 'node-label'}
                  style={{ pointerEvents: 'none' }}
                >
                  {node.character.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="muted" style={{ marginTop: '0.5rem' }}>
        Solid lines are parent → child. Dashed lines are partners. Box colour shows gender
        (blue male, pink female, purple other). Click a box to focus that character.
      </p>
    </div>
  );
}
