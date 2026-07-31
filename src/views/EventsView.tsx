import { useMemo, useRef, useState } from 'react';
import { Button, Checkbox, Modal, Select, Textarea, TextInput } from '@mantine/core';
import type { RelativeDirection, WorldData, WorldEvent } from '../domain/types';
import type { Diagnostic } from '../domain/validation';
import { diagnosticsByEntity } from '../domain/validation';
import { formatTimePoint, resolveEventDates } from '../domain/time';
import { useStore } from '../store/store';
import { parseOptionalTimePoint, timePointToInput } from './helpers';

export function EventsView({ data, diagnostics }: { data: WorldData; diagnostics: Diagnostic[] }) {
  const store = useStore();
  const [editing, setEditing] = useState<WorldEvent | 'new' | null>(null);
  const lastEditing = useRef<WorldEvent | 'new'>('new');
  if (editing !== null) lastEditing.current = editing;
  const modalEditing = editing ?? lastEditing.current;
  const byEntity = useMemo(() => diagnosticsByEntity(diagnostics), [diagnostics]);
  const resolutions = useMemo(() => resolveEventDates(data.events), [data.events]);

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Events</h2>
        <div className="spacer" style={{ flex: 1 }} />
        <Button onClick={() => setEditing('new')}>Add event</Button>
      </div>

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={modalEditing === 'new' ? 'New event' : 'Edit event'}
        size="lg"
      >
        <EventEditor
          key={modalEditing === 'new' ? 'new' : modalEditing.id}
          data={data}
          event={modalEditing === 'new' ? null : modalEditing}
          onClose={() => setEditing(null)}
        />
      </Modal>

      {data.events.length === 0 ? (
        <div className="empty">No events yet.</div>
      ) : (
        <ul className="list">
          {data.events.map((event) => {
            const resolution = resolutions.get(event.id);
            const date =
              resolution?.date.status === 'absolute'
                ? formatTimePoint({ value: resolution.date.value })
                : 'No date';
            const eventDiagnostics = byEntity.get(event.id) ?? [];
            return (
              <li key={event.id} className="list-item">
                <div className="grow">
                  <strong>{event.title}</strong>{' '}
                  <span className="muted">· {date}</span>
                  {event.location && <div className="muted">📍 {event.location}</div>}
                  {event.description && <div>{event.description}</div>}
                  {eventDiagnostics.map((d, i) => (
                    <div key={i} className={`inline-warning severity-${d.severity}`}>
                      {d.message}
                    </div>
                  ))}
                </div>
                <Button variant="default" onClick={() => setEditing(event)}>
                  Edit
                </Button>
                <Button
                  variant="outline"
                  color="red"
                  onClick={() => {
                    if (confirm(`Delete event "${event.title}"?`)) store.deleteEvent(event.id);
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

function EventEditor({
  data,
  event,
  onClose,
}: {
  data: WorldData;
  event: WorldEvent | null;
  onClose: () => void;
}) {
  const store = useStore();
  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [absolute, setAbsolute] = useState(timePointToInput(event?.absoluteDate));
  const [hasRelative, setHasRelative] = useState(Boolean(event?.relativeTo));
  const [anchorId, setAnchorId] = useState(event?.relativeTo?.eventId ?? '');
  const [offset, setOffset] = useState(event ? String(event.relativeTo?.offset ?? '') : '');
  const [direction, setDirection] = useState<RelativeDirection>(event?.relativeTo?.direction ?? 'after');

  const draftId = event?.id ?? '__draft__';
  const otherEvents = data.events.filter((e) => e.id !== event?.id);

  const preview = useMemo(() => {
    const others = data.events.filter((e) => e.id !== draftId);
    return resolveEventDates([...others, buildDraft()]).get(draftId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.events, draftId, title, description, location, absolute, hasRelative, anchorId, offset, direction]);

  function buildDraft(): WorldEvent {
    const absoluteDate = parseOptionalTimePoint(absolute);
    const offsetValue = Number(offset);
    const relativeTo =
      hasRelative && anchorId && Number.isFinite(offsetValue)
        ? { eventId: anchorId, offset: Math.abs(offsetValue), direction }
        : undefined;
    return {
      id: draftId,
      worldId: data.world.id,
      title: title.trim() || 'Untitled event',
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      absoluteDate,
      relativeTo,
    };
  }

  function handleSave() {
    if (!title.trim()) return;
    const built = buildDraft();
    if (event) {
      store.updateEvent({ ...built, id: event.id });
    } else {
      store.addEvent(data.world.id, {
        title: built.title,
        description: built.description,
        location: built.location,
        absoluteDate: built.absoluteDate,
        relativeTo: built.relativeTo,
      });
    }
    onClose();
  }

  const conflict = preview?.issues.find((i) => i.kind === 'conflict');

  return (
    <>
      <TextInput
        label="Title (required)"
        value={title}
        onChange={(e) => setTitle(e.currentTarget.value)}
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
        <TextInput
          label="Location"
          value={location}
          onChange={(e) => setLocation(e.currentTarget.value)}
        />
        <TextInput
          label="Absolute date (year)"
          type="number"
          value={absolute}
          onChange={(e) => setAbsolute(e.currentTarget.value)}
        />
      </div>

      <Checkbox
        mt="sm"
        label="Date relative to another event"
        checked={hasRelative}
        onChange={(e) => setHasRelative(e.currentTarget.checked)}
      />

      {hasRelative && (
        <div className="field-grid" style={{ marginTop: '0.75rem' }}>
          <TextInput
            label="Amount"
            type="number"
            min={0}
            value={offset}
            onChange={(e) => setOffset(e.currentTarget.value)}
          />
          <Select
            label="Direction"
            data={[
              { value: 'after', label: 'after' },
              { value: 'before', label: 'before' },
            ]}
            value={direction}
            onChange={(value) => setDirection((value as RelativeDirection) ?? 'after')}
            allowDeselect={false}
          />
          <Select
            label="Anchor event"
            data={otherEvents.map((e) => ({ value: e.id, label: e.title }))}
            value={anchorId || null}
            onChange={(value) => setAnchorId(value ?? '')}
            placeholder="— select —"
            searchable
            clearable
            nothingFoundMessage="No match"
          />
        </div>
      )}

      {conflict && (
        <div className="inline-warning">
          ⚠ The absolute date ({conflict.absolute}) conflicts with the relative date (computed{' '}
          {conflict.computed}). The absolute date will be used.
        </div>
      )}

      <div className="actions">
        <Button onClick={handleSave}>Save</Button>
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </>
  );
}
