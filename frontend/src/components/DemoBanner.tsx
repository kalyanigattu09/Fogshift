export function DemoBanner() {
  return (
    <div className="demo-banner">
      <span className="legend" style={{ color: 'var(--amber)' }}>
        LOCAL MODE
      </span>
      <span className="bar-divider" aria-hidden="true" style={{ height: 12 }} />
      <span>
        Running without AWS credentials (<code>VITE_API_URL</code> unset). Solver executes locally.
      </span>
    </div>
  );
}
