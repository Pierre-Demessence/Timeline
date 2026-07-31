import { useState } from 'react';
import { Button, TextInput } from '@mantine/core';
import { useStore } from '../store/store';

export function WorldsView() {
  const store = useStore();
  const [name, setName] = useState('');

  function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    store.createWorld(trimmed);
    setName('');
  }

  return (
    <div>
      <div className="panel">
        <h2>Worlds</h2>
        <p className="muted">
          Each world is a separate universe or save with its own events and characters.
        </p>
        <div className="row">
          <TextInput
            aria-label="New world name"
            placeholder="New world name…"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            style={{ maxWidth: 320, flex: 1 }}
          />
          <Button onClick={handleCreate}>Create world</Button>
        </div>
      </div>

      {store.state.worlds.length === 0 ? (
        <div className="empty">No worlds yet. Create your first one above.</div>
      ) : (
        <ul className="list">
          {store.state.worlds.map((world) => {
            const characterCount = store.state.characters.filter((c) => c.worldId === world.id).length;
            const eventCount = store.state.events.filter((e) => e.worldId === world.id).length;
            return (
              <li key={world.id} className="list-item">
                <div className="grow">
                  <strong>{world.name}</strong>
                  <div className="muted">
                    {eventCount} event(s) · {characterCount} character(s)
                  </div>
                </div>
                <Button onClick={() => store.setActiveWorld(world.id)}>Open</Button>
                <Button
                  variant="default"
                  onClick={() => {
                    const next = prompt('Rename world', world.name);
                    if (next && next.trim()) store.updateWorld(world.id, { name: next.trim() });
                  }}
                >
                  Rename
                </Button>
                <Button
                  variant="outline"
                  color="red"
                  onClick={() => {
                    if (confirm(`Delete "${world.name}" and all its data? This cannot be undone.`)) {
                      store.deleteWorld(world.id);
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
    </div>
  );
}
