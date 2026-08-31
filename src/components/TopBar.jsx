const TITLES = {
  dashboard: ['Dashboard', 'One stored object, seen through three policies'],
  detection: ['PII detection', 'Scan text, review every candidate, then apply a policy'],
  policies: ['Privacy policies', 'What each identity is allowed to see'],
  analytics: ['Results', 'Detection and protection counts for this session'],
};

export default function TopBar({ page, threshold, onThreshold, theme, onTheme }) {
  const [title, crumb] = TITLES[page];
  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        <div className="crumb">{crumb}</div>
      </div>
      <div className="topbar-right">
        <div className="thresh">
          <label htmlFor="thresh">Minimum confidence</label>
          <input
            id="thresh"
            type="range"
            min="0.3"
            max="1"
            step="0.05"
            value={threshold}
            onChange={(e) => onThreshold(Number(e.target.value))}
          />
          <span className="thresh-val">{threshold.toFixed(2)}</span>
        </div>
        <div className="toggle" role="group" aria-label="Colour theme">
          <button className={theme === 'dark' ? 'on' : ''} onClick={() => onTheme('dark')}>Dark</button>
          <button className={theme === 'light' ? 'on' : ''} onClick={() => onTheme('light')}>Light</button>
        </div>
      </div>
    </header>
  );
}
