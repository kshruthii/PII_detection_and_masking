const ICONS = {
  dashboard: 'M3 3h7v7H3zM14 3h7v4h-7zM14 10h7v11h-7zM3 13h7v8H3z',
  detect: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  policy: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  results: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
};

function NavIcon({ name }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="14" height="14" rx="3.5" fill="var(--e-PERSON)" opacity="0.85" />
      <rect x="9" y="9" width="14.5" height="14.5" rx="3.5" fill="none" stroke="var(--accent)" strokeWidth="1.8" />
    </svg>
  );
}

export default function Sidebar({ page, onPage, users, currentUserId, onUser, aboveCount }) {
  const nav = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'detection', label: 'PII detection', icon: 'detect', count: aboveCount },
    { id: 'policies', label: 'Privacy policies', icon: 'policy' },
    { id: 'analytics', label: 'Results', icon: 'results' },
  ];

  return (
    <aside className="side">
      <div className="mark">
        <BrandMark />
        <div>
          <div className="mark-name">Veil</div>
          <div className="mark-sub">PII detection and privacy protection</div>
        </div>
      </div>

      <nav className="nav">
        <div className="nav-label">Workspace</div>
        {nav.map((item) => (
          <button
            key={item.id}
            className={`nav-item${page === item.id ? ' on' : ''}`}
            onClick={() => onPage(item.id)}
            aria-current={page === item.id ? 'page' : undefined}
          >
            <NavIcon name={item.icon} />
            {item.label}
            {item.count > 0 && <span className="nav-count">{item.count}</span>}
          </button>
        ))}
      </nav>

      <div className="side-foot">
        <div className="ident">
          <div className="ident-head">Reading as</div>
          {users.map((u) => (
            <button
              key={u.id}
              className={`ident-opt${currentUserId === u.id ? ' on' : ''}`}
              onClick={() => onUser(u.id)}
            >
              <span
                className="avatar"
                style={{ background: `color-mix(in srgb, ${u.tint} 18%, transparent)`, color: u.tint }}
              >
                {u.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
              </span>
              <span>
                <span className="ident-name">{u.name}</span>
                <br />
                <span className="ident-role">{u.role}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="note" style={{ padding: '0 4px' }}>
          Phase 1 prototype. Detection and policy enforcement run entirely in this browser.
        </p>
      </div>
    </aside>
  );
}
