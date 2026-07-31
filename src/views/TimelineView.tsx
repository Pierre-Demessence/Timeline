import { useMemo } from 'react';
import type { WorldData } from '../domain/types';
import { buildTimeline, formatTimePoint } from '../domain/time';

const HEIGHT = 260;
const PADDING = 60;
const AXIS_Y = HEIGHT / 2;

export function TimelineView({ data }: { data: WorldData }) {
  const { dated, floating } = useMemo(() => buildTimeline(data.events), [data.events]);

  if (data.events.length === 0) {
    return <div className="empty">No events to show. Add some events first.</div>;
  }

  const values = dated.map((d) => (d.resolution.date.status === 'absolute' ? d.resolution.date.value : 0));
  const min = values.length > 0 ? Math.min(...values) : 0;
  const max = values.length > 0 ? Math.max(...values) : 0;
  const width = Math.max(800, dated.length * 150);
  const innerWidth = width - PADDING * 2;

  function xFor(value: number): number {
    if (max === min) return width / 2;
    return PADDING + ((value - min) / (max - min)) * innerWidth;
  }

  return (
    <div>
      <h2>Timeline</h2>
      {dated.length === 0 ? (
        <div className="empty">No events have a resolved date yet.</div>
      ) : (
        <div className="diagram">
          <svg width={width} height={HEIGHT} role="img" aria-label="Timeline of events">
            <line x1={PADDING} y1={AXIS_Y} x2={width - PADDING} y2={AXIS_Y} stroke="var(--border)" strokeWidth={2} />
            {dated.map((entry, index) => {
              const value = entry.resolution.date.status === 'absolute' ? entry.resolution.date.value : 0;
              const x = xFor(value);
              const above = index % 2 === 0;
              const labelY = above ? AXIS_Y - 24 : AXIS_Y + 24;
              const tickY = above ? AXIS_Y - 12 : AXIS_Y + 12;
              return (
                <g key={entry.event.id}>
                  <line x1={x} y1={AXIS_Y} x2={x} y2={tickY} stroke="var(--primary)" strokeWidth={2} />
                  <circle cx={x} cy={AXIS_Y} r={5} fill="var(--primary)" />
                  <text x={x} y={labelY} textAnchor="middle" fontSize={13} fontWeight={600}>
                    {entry.event.title}
                  </text>
                  <text x={x} y={above ? labelY - 15 : labelY + 15} textAnchor="middle" fontSize={11} fill="var(--text-muted)">
                    {formatTimePoint({ value })}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {floating.length > 0 && (
        <div className="panel" style={{ marginTop: '1rem' }}>
          <h3>Unplaced (floating) events</h3>
          <p className="muted">
            These events are only dated relative to events that have no absolute date, so they cannot be
            placed on the timeline yet.
          </p>
          <div className="row">
            {floating.map((entry) => (
              <span key={entry.event.id} className="badge">
                {entry.event.title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
