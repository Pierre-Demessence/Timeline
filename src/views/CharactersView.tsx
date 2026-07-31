import { useMemo, useState } from 'react';
import type { Character, WorldData } from '../domain/types';
import type { Diagnostic } from '../domain/validation';
import { diagnosticsByEntity } from '../domain/validation';
import { formatTimePoint } from '../domain/time';
import { useStore } from '../store/store';
import { parseOptionalTimePoint, timePointToInput } from './helpers';

export function CharactersView({ data, diagnostics }: { data: WorldData; diagnostics: Diagnostic[] }) {
  const store = useStore();
  const [editing, setEditing] = useState<Character | 'new' | null>(null);
  const byEntity = useMemo(() => diagnosticsByEntity(diagnostics), [diagnostics]);
  const nameOf = useMemo(
    () => new Map(data.characters.map((c) => [c.id, c.name])),
    [data.characters],
  );

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Characters</h2>
        <div style={{ flex: 1 }} />
        <button className="primary" onClick={() => setEditing('new')}>
          Add character
        </button>
      </div>

      {editing && (
        <CharacterEditor
          data={data}
          character={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}

      {data.characters.length === 0 ? (
        <div className="empty">No characters yet.</div>
      ) : (
        <ul className="list">
          {data.characters.map((character) => {
            const lifespan = [character.birth, character.death]
              .map((tp) => (tp ? formatTimePoint(tp) : '?'))
              .join(' – ');
            const parentNames = character.parentIds.map((id) => nameOf.get(id) ?? '?');
            const partnerNames = character.partnerIds.map((id) => nameOf.get(id) ?? '?');
            const charDiagnostics = byEntity.get(character.id) ?? [];
            return (
              <li key={character.id} className="list-item">
                <div className="grow">
                  <strong>{character.name}</strong>
                  {(character.birth || character.death) && (
                    <span className="muted"> · {lifespan}</span>
                  )}
                  {character.description && <div>{character.description}</div>}
                  {parentNames.length > 0 && (
                    <div className="muted">Parents: {parentNames.join(', ')}</div>
                  )}
                  {partnerNames.length > 0 && (
                    <div className="muted">Partners: {partnerNames.join(', ')}</div>
                  )}
                  {charDiagnostics.map((d, i) => (
                    <div key={i} className={`inline-warning severity-${d.severity}`}>
                      {d.message}
                    </div>
                  ))}
                </div>
                <button onClick={() => setEditing(character)}>Edit</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm(`Delete character "${character.name}"?`)) {
                      store.deleteCharacter(character.id);
                    }
                  }}
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function CharacterEditor({
  data,
  character,
  onClose,
}: {
  data: WorldData;
  character: Character | null;
  onClose: () => void;
}) {
  const store = useStore();
  const [name, setName] = useState(character?.name ?? '');
  const [description, setDescription] = useState(character?.description ?? '');
  const [birth, setBirth] = useState(timePointToInput(character?.birth));
  const [death, setDeath] = useState(timePointToInput(character?.death));
  const [parentIds, setParentIds] = useState<string[]>(character?.parentIds ?? []);
  const [partnerIds, setPartnerIds] = useState<string[]>(character?.partnerIds ?? []);

  const others = data.characters.filter((c) => c.id !== character?.id);

  function toggle(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function handleSave() {
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      birth: parseOptionalTimePoint(birth),
      death: parseOptionalTimePoint(death),
      parentIds,
      partnerIds,
    };
    if (character) {
      store.updateCharacter({ ...character, ...payload });
    } else {
      store.addCharacter(data.world.id, payload);
    }
    onClose();
  }

  return (
    <div className="panel">
      <h3>{character ? 'Edit character' : 'New character'}</h3>
      <div className="field">
        <label htmlFor="char-name">Name (required)</label>
        <input id="char-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="char-desc">Description</label>
        <textarea id="char-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field-grid">
        <div className="field">
          <label htmlFor="char-birth">Birth (year)</label>
          <input id="char-birth" type="number" value={birth} onChange={(e) => setBirth(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="char-death">Death (year)</label>
          <input id="char-death" type="number" value={death} onChange={(e) => setDeath(e.target.value)} />
        </div>
      </div>

      <div className="field-grid">
        <div className="field">
          <label>Parents</label>
          <RelationPicker
            others={others}
            selected={parentIds}
            onToggle={(id) => setParentIds((prev) => toggle(prev, id))}
            emptyLabel="No other characters to link."
          />
        </div>
        <div className="field">
          <label>Partners</label>
          <RelationPicker
            others={others}
            selected={partnerIds}
            onToggle={(id) => setPartnerIds((prev) => toggle(prev, id))}
            emptyLabel="No other characters to link."
          />
        </div>
      </div>

      <div className="actions">
        <button className="primary" onClick={handleSave}>
          Save
        </button>
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function RelationPicker({
  others,
  selected,
  onToggle,
  emptyLabel,
}: {
  others: Character[];
  selected: string[];
  onToggle: (id: string) => void;
  emptyLabel: string;
}) {
  if (others.length === 0) return <div className="muted">{emptyLabel}</div>;
  return (
    <div className="checkbox-list">
      {others.map((c) => (
        <label key={c.id}>
          <input
            type="checkbox"
            checked={selected.includes(c.id)}
            onChange={() => onToggle(c.id)}
          />
          {c.name}
        </label>
      ))}
    </div>
  );
}
