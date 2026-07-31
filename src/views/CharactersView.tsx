import { useMemo, useRef, useState } from 'react';
import { Button, Modal, MultiSelect, Select, Textarea, TextInput } from '@mantine/core';
import type { Character, Gender, WorldData } from '../domain/types';
import type { Diagnostic } from '../domain/validation';
import { diagnosticsByEntity } from '../domain/validation';
import { formatTimePoint } from '../domain/time';
import { useStore } from '../store/store';
import { parseOptionalTimePoint, timePointToInput } from './helpers';

const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  unknown: 'Unknown',
};

const GENDER_OPTIONS = (Object.keys(GENDER_LABELS) as Gender[]).map((value) => ({
  value,
  label: GENDER_LABELS[value],
}));

function byName(a: Character, b: Character): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

export function CharactersView({ data, diagnostics }: { data: WorldData; diagnostics: Diagnostic[] }) {
  const store = useStore();
  const [editing, setEditing] = useState<Character | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const lastEditing = useRef<Character | 'new'>('new');
  if (editing !== null) lastEditing.current = editing;
  const modalEditing = editing ?? lastEditing.current;
  const byEntity = useMemo(() => diagnosticsByEntity(diagnostics), [diagnostics]);
  const nameOf = useMemo(
    () => new Map(data.characters.map((c) => [c.id, c.name])),
    [data.characters],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.characters
      .filter((c) => !query || c.name.toLowerCase().includes(query))
      .slice()
      .sort(byName);
  }, [data.characters, search]);

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Characters</h2>
        <div style={{ flex: 1 }} />
        <Button onClick={() => setEditing('new')}>Add character</Button>
      </div>

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={modalEditing === 'new' ? 'New character' : 'Edit character'}
        size="lg"
      >
        <CharacterEditor
          key={modalEditing === 'new' ? 'new' : modalEditing.id}
          data={data}
          character={modalEditing === 'new' ? null : modalEditing}
          onClose={() => setEditing(null)}
        />
      </Modal>

      {data.characters.length === 0 ? (
        <div className="empty">No characters yet.</div>
      ) : (
        <>
          <TextInput
            placeholder="Search characters by name…"
            aria-label="Search characters"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            mb="sm"
          />
          {visible.length === 0 ? (
            <div className="empty">No characters match “{search}”.</div>
          ) : (
            <ul className="list">
              {visible.map((character) => {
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
                      {character.gender !== 'unknown' && (
                        <span className="muted"> · {GENDER_LABELS[character.gender]}</span>
                      )}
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
                    <Button variant="default" onClick={() => setEditing(character)}>
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      color="red"
                      onClick={() => {
                        if (confirm(`Delete character "${character.name}"?`)) {
                          store.deleteCharacter(character.id);
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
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
  const [gender, setGender] = useState<Gender>(character?.gender ?? 'unknown');
  const [birth, setBirth] = useState(timePointToInput(character?.birth));
  const [death, setDeath] = useState(timePointToInput(character?.death));
  const [parentIds, setParentIds] = useState<string[]>(character?.parentIds ?? []);
  const [partnerIds, setPartnerIds] = useState<string[]>(character?.partnerIds ?? []);

  const options = useMemo(
    () =>
      data.characters
        .filter((c) => c.id !== character?.id)
        .slice()
        .sort(byName)
        .map((c) => ({ value: c.id, label: c.name })),
    [data.characters, character?.id],
  );

  function handleSave() {
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      gender,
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
    <>
      <TextInput
        label="Name (required)"
        value={name}
        onChange={(e) => setName(e.currentTarget.value)}
        mb="sm"
      />
      <Textarea
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.currentTarget.value)}
        autosize
        minRows={2}
        mb="sm"
      />
      <div className="field-grid">
        <Select
          label="Gender"
          data={GENDER_OPTIONS}
          value={gender}
          onChange={(value) => setGender((value as Gender) ?? 'unknown')}
          allowDeselect={false}
        />
        <TextInput
          label="Birth (year)"
          type="number"
          value={birth}
          onChange={(e) => setBirth(e.currentTarget.value)}
        />
        <TextInput
          label="Death (year)"
          type="number"
          value={death}
          onChange={(e) => setDeath(e.currentTarget.value)}
        />
      </div>

      <div className="field-grid">
        <MultiSelect
          label="Parents"
          data={options}
          value={parentIds}
          onChange={setParentIds}
          searchable
          clearable
          placeholder={options.length === 0 ? 'No other characters to link.' : 'Search characters…'}
          nothingFoundMessage="No match"
          disabled={options.length === 0}
        />
        <MultiSelect
          label="Partners"
          data={options}
          value={partnerIds}
          onChange={setPartnerIds}
          searchable
          clearable
          placeholder={options.length === 0 ? 'No other characters to link.' : 'Search characters…'}
          nothingFoundMessage="No match"
          disabled={options.length === 0}
        />
      </div>

      <div className="actions">
        <Button onClick={handleSave}>Save</Button>
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </>
  );
}
