import type { WorldData } from '../domain/types';
import type { Diagnostic } from '../domain/validation';

export function IssuesView({ data, diagnostics }: { data: WorldData; diagnostics: Diagnostic[] }) {
  const errors = diagnostics.filter((d) => d.severity === 'error');
  const warnings = diagnostics.filter((d) => d.severity === 'warning');
  const infos = diagnostics.filter((d) => d.severity === 'info');

  return (
    <div>
      <h2>Issues</h2>
      <p className="muted">
        Consistency checks for "{data.world.name}". These never block editing — they just flag likely
        mistakes.
      </p>

      {diagnostics.length === 0 ? (
        <div className="empty">No issues found. Everything looks consistent.</div>
      ) : (
        <>
          <IssueGroup title="Errors" severity="error" items={errors} />
          <IssueGroup title="Warnings" severity="warning" items={warnings} />
          <IssueGroup title="Info" severity="info" items={infos} />
        </>
      )}
    </div>
  );
}

function IssueGroup({
  title,
  severity,
  items,
}: {
  title: string;
  severity: 'error' | 'warning' | 'info';
  items: Diagnostic[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="panel">
      <h3>
        {title} <span className={`badge ${severity}`}>{items.length}</span>
      </h3>
      <ul className="list">
        {items.map((d, i) => (
          <li key={i} className="list-item">
            <span className={`severity-${d.severity}`}>{d.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
