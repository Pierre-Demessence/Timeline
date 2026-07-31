import { useMemo, useState } from 'react';
import type { RelativeDirection, WorldData, WorldEvent } from '../domain/types';
import type { Diagnostic } from '../domain/validation';
import { diagnosticsByEntity } from '../domain/validation';
import { formatTimePoint, resolveEventDates } from '../domain/time';
import { useStore } from '../store/store';
import { parseOptionalTimePoint, timePointToInput } from './helpers';

export function EventsView({ data, diagnostics }: { data: WorldData; diagnostics: Diagnostic[] }) {
  const store = useStore();
  const [editing, setEditing] = useState<WorldEvent | 'new' | null>(null);
  const byEntity = useMemo(() => diagnosticsByEntity(diagnostics), [diagnostics]);
  const resolutions = useMemo(() => resolveEventDates(data.events), [data.events]);

  return (
    <div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Events</h2>
        <div className="spacer" style={{ flex: 1 }} />
        <button className="primary" onClick={() => setEditing('new')}>
          Add event
        </button>
      </div>

      {editing && (
        <EventEditor
          data={data}
          event={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}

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
                <button onClick={() => setEditing(event)}>Edit</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm(`Delete event "${event.title}"?`)) store.deleteEvent(event.id);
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
    <div className="panel">
      <h3>{event ? 'Edit event' : 'New event'}</h3>
      <div className="field">
        <label htmlFor="event-title">Title (required)</label>
        <input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="event-desc">Description</label>
        <textarea id="event-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field-grid">
        <div className="field">
          <label htmlFor="event-loc">Location</label>
          <input id="event-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="event-abs">Absolute date (year)</label>
          <input
            id="event-abs"
            type="number"
            value={absolute}
            onChange={(e) => setAbsolute(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label>
          <input
            type="checkbox"
            checked={hasRelative}
            onChange={(e) => setHasRelative(e.target.checked)}
            style={{ width: 'auto', marginRight: 6 }}
          />
          Date relative to another event
        </label>
      </div>

      {hasRelative && (
        <div className="field-grid">
          <div className="field">
            <label htmlFor="event-offset">Amount</label>
            <input
              id="event-offset"
              type="number"
              min={0}
              value={offset}
              onChange={(e) => setOffset(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="event-dir">Direction</label>
            <select
              id="event-dir"
              value={direction}
              onChange={(e) => setDirection(e.target.value as RelativeDirection)}
            >
              <option value="after">after</option>
              <option value="before">before</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="event-anchor">Anchor event</label>
            <select id="event-anchor" value={anchorId} onChange={(e) => setAnchorId(e.target.value)}>
              <option value="">— select —</option>
              {otherEvents.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {conflict && (
        <div className="inline-warning">
          ⚠ The absolute date ({conflict.absolute}) conflicts with the relative date (computed{' '}
          {conflict.computed}). The absolute date will be used.
        </div>
      )}

      <div className="actions">
        <button className="primary" onClick={handleSave}>
          Save
        </button>
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
