export function Tile({ label, value, note, tone }) {
  return (
    <div className="tile">
      <div className="tile-k">{label}</div>
      <div className="tile-v" style={tone ? { color: tone } : undefined}>{value}</div>
      {note && <div className="tile-n">{note}</div>}
    </div>
  );
}

export function Bars({ rows, max }) {
  const ceiling = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <span className="note" style={{ color: 'var(--text)' }}>{r.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(r.value / ceiling) * 100}%`, background: r.color }} />
          </span>
          <span className="bar-num">{r.value}</span>
        </div>
      ))}
    </div>
  );
}
