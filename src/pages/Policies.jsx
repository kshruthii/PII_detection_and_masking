import { useState } from 'react';
import PolicyEditor from '../components/PolicyEditor.jsx';

export default function Policies({ app }) {
  const [showJson, setShowJson] = useState(null);

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>How a policy is applied</h2>
        </div>
        <div className="card-body">
          <p className="note" style={{ maxWidth: '68ch' }}>
            A policy binds one action to each entity type. When an identity reads a record, every
            detected entity above the confidence threshold is rewritten by its rule and everything
            else is left alone. Edits here take effect immediately and are kept in this browser.
          </p>
        </div>
      </section>

      {app.users.map((u) => (
        <section className="card" key={u.id}>
          <div className="card-head">
            <span
              className="avatar"
              style={{ background: `color-mix(in srgb, ${u.tint} 18%, transparent)`, color: u.tint }}
            >
              {u.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
            </span>
            <div>
              <h2>{u.name}</h2>
              <div className="note">{u.role} — {u.summary}</div>
            </div>
            <div className="right">
              {app.currentUserId === u.id
                ? <span className="pill pill-ok"><span className="dot" />Active identity</span>
                : <button className="btn btn-sm" onClick={() => app.setUser(u.id)}>Read as {u.name}</button>}
              <button className="btn btn-sm btn-ghost" onClick={() => setShowJson(showJson === u.id ? null : u.id)}>
                {showJson === u.id ? 'Hide JSON' : 'View JSON'}
              </button>
              <button className="btn btn-sm btn-ghost" onClick={() => app.resetPolicy(u.id)}>Reset</button>
            </div>
          </div>
          <div className="card-body flush">
            <PolicyEditor policy={u.policy} onChange={(policy) => app.updatePolicy(u.id, policy)} />
          </div>
          {showJson === u.id && (
            <div className="card-body" style={{ borderTop: '1px solid var(--line-soft)' }}>
              <pre className="mono" style={{ margin: 0, overflowX: 'auto', color: 'var(--muted)', fontSize: 12 }}>
{JSON.stringify(u.policy, null, 2)}
              </pre>
              <p className="note" style={{ marginTop: 10 }}>
                This is the exact document the anonymizer service consumes in Phase 2.
              </p>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
