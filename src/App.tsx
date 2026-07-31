import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Button, Select, useMantineColorScheme } from '@mantine/core';
import { useStore } from './store/store';
import { selectWorldData } from './store/selectors';
import { exportStateToJson, importStateFromJson } from './store/persistence';
import { validateWorld } from './domain/validation';
import type { ThemePreference } from './domain/types';
import { WorldsView } from './views/WorldsView';
import { EventsView } from './views/EventsView';
import { CharactersView } from './views/CharactersView';
import { TimelineView } from './views/TimelineView';
import { FamilyTreeView } from './views/FamilyTreeView';
import { IssuesView } from './views/IssuesView';

type Tab = 'events' | 'characters' | 'timeline' | 'family' | 'issues';

const TABS: { id: Tab; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'characters', label: 'Characters' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'family', label: 'Family tree' },
  { id: 'issues', label: 'Issues' },
];

export function App() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('events');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setColorScheme } = useMantineColorScheme();

  useEffect(() => {
    setColorScheme(store.state.theme);
  }, [store.state.theme, setColorScheme]);

  const worldData = selectWorldData(store.state, store.state.activeWorldId);
  const diagnostics = useMemo(() => (worldData ? validateWorld(worldData) : []), [worldData]);

  function handleExport() {
    const blob = new Blob([exportStateToJson(store.state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'timeline-export.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = importStateFromJson(String(reader.result));
        store.replaceState(next);
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Import failed.');
      }
    };
    reader.readAsText(file);
  }

  if (!worldData) {
    return (
      <div className="app">
        <header className="app-header">
          <span className="brand">Timeline</span>
          <div className="spacer" />
          <ThemeToggle theme={store.state.theme} onChange={store.setTheme} />
          <ImportExport onExport={handleExport} onPickFile={() => fileInputRef.current?.click()} />
          <HiddenFileInput inputRef={fileInputRef} onFile={handleImportFile} />
        </header>
        <div className="content">
          <WorldsView />
        </div>
      </div>
    );
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Timeline</span>
        <Select
          aria-label="Active world"
          data={store.state.worlds.map((w) => ({ value: w.id, label: w.name }))}
          value={worldData.world.id}
          onChange={(value) => value && store.setActiveWorld(value)}
          allowDeselect={false}
          w={200}
        />
        <Button variant="subtle" onClick={() => store.setActiveWorld(undefined)}>
          Manage worlds
        </Button>
        <div className="spacer" />
        <ThemeToggle theme={store.state.theme} onChange={store.setTheme} />
        <ImportExport onExport={handleExport} onPickFile={() => fileInputRef.current?.click()} />
        <HiddenFileInput inputRef={fileInputRef} onFile={handleImportFile} />
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={t.id === tab ? 'active' : ''}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'issues' && errorCount + warningCount > 0 && (
              <span className={`badge ${errorCount > 0 ? 'error' : 'warning'}`} style={{ marginLeft: 6 }}>
                {errorCount + warningCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === 'events' && <EventsView data={worldData} diagnostics={diagnostics} />}
        {tab === 'characters' && <CharactersView data={worldData} diagnostics={diagnostics} />}
        {tab === 'timeline' && <TimelineView data={worldData} />}
        {tab === 'family' && <FamilyTreeView data={worldData} />}
        {tab === 'issues' && <IssuesView data={worldData} diagnostics={diagnostics} />}
      </main>
    </div>
  );
}

function ImportExport({ onExport, onPickFile }: { onExport: () => void; onPickFile: () => void }) {
  return (
    <div className="row">
      <Button variant="default" onClick={onExport}>
        Export
      </Button>
      <Button variant="default" onClick={onPickFile}>
        Import
      </Button>
    </div>
  );
}

const THEME_CYCLE: Record<ThemePreference, { next: ThemePreference; icon: string; label: string }> = {
  light: { next: 'dark', icon: '☀️', label: 'Light' },
  dark: { next: 'auto', icon: '🌙', label: 'Dark' },
  auto: { next: 'light', icon: '🌗', label: 'System' },
};

function ThemeToggle({ theme, onChange }: { theme: ThemePreference; onChange: (theme: ThemePreference) => void }) {
  const current = THEME_CYCLE[theme];
  return (
    <Button
      variant="subtle"
      onClick={() => onChange(current.next)}
      title={`Theme: ${current.label} (click to change)`}
      aria-label={`Theme: ${current.label}. Click to change.`}
    >
      {current.icon} {current.label}
    </Button>
  );
}

function HiddenFileInput({
  inputRef,
  onFile,
}: {
  inputRef: RefObject<HTMLInputElement>;
  onFile: (file: File) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="application/json"
      style={{ display: 'none' }}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onFile(file);
        e.target.value = '';
      }}
    />
  );
}
