import { ENTITY_TYPES, ENTITY_LABEL, ENTITY_SHORT, OPERATOR_LABEL, entityVar } from '../lib/entities.js';
import { ruleFor } from '../lib/policies.js';
import { anonymize } from '../lib/anonymizer.js';
import { ProtectedText } from '../components/HighlightedText.jsx';
import HistoryTable from '../components/HistoryTable.jsx';
import { Tile } from '../components/Stats.jsx';

export default function Dashboard({ app }) {
  const { text, users, threshold, liveKept, history, currentUserId } = app;

  return (
    <>
      <div className="tiles">
        <Tile label="Candidates in current text" value={app.live.length} note={`${liveKept.length} above ${threshold.toFixed(2)}`} />
        <Tile label="Highest confidence" value={app.live.length ? Math.max(...app.live.map((e) => e.score)).toFixed(2) : '—'} note="Across all recognisers" />
        <Tile label="Identities configured" value={users.length} note="Each with its own policy" />
        <Tile label="Runs this session" value={history.length} note="Stored in this browser" />
      </div>

      <section className="card">
        <div className="card-head">
          <h2>The same object, three identities</h2>
          <span className="hint">Live preview of the text in PII detection, rewritten by each identity’s policy</span>
        </div>
        <div className="card-body flush">
          {!text.trim() ? (
            <div className="empty">Open PII detection and load the sample record to see this fill in.</div>
          ) : (
            <div className="lens">
              {users.map((u) => {
                const result = anonymize(text, liveKept, u.policy);
                return (
                  <div key={u.id}>
                    <div className="pane-head">
                      <span className="avatar" style={{ background: `color-mix(in srgb, ${u.tint} 18%, transparent)`, color: u.tint, width: 20, height: 20, fontSize: 10 }}>
                        {u.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
                      </span>
                      <span className="name">{u.name}</span>
                      {currentUserId === u.id && <span className="pill pill-ok" style={{ marginLeft: 'auto' }}>Active</span>}
                    </div>
                    <ProtectedText text={result.text} spans={result.spans} compact />
                    <div className="note" style={{ padding: '0 16px 14px' }}>{u.summary}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2>Policy matrix</h2>
            <span className="hint">Who sees what</span>
          </div>
          <div className="card-body flush">
            <table>
              <thead>
                <tr>
                  <th>Entity</th>
                  {users.map((u) => <th key={u.id}>{u.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {ENTITY_TYPES.map((t) => (
                  <tr key={t}>
                    <td>
                      <span className="chip" style={entityVar(t)}>{ENTITY_SHORT[t]}</span>
                      <span className="note" style={{ marginLeft: 8 }}>{ENTITY_LABEL[t]}</span>
                    </td>
                    {users.map((u) => {
                      const rule = ruleFor(u.policy, t);
                      return (
                        <td key={u.id}>
                          <span className={`op op-${rule.operator_name}`}>{OPERATOR_LABEL[rule.operator_name]}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Walk through the flow</h2>
            <span className="hint">Phase 1 scope</span>
          </div>
          <div className="card-body">
            <ol className="seq">
              {[
                ['Load text', text.trim().length > 0],
                ['Detect PII and read the confidence scores', Boolean(app.detection)],
                ['Set the confidence threshold', true],
                ['Pick an identity in the sidebar', true],
                ['Protect data and compare the two panes', Boolean(app.protection)],
                ['Switch identity and watch the output change', history.length > 1],
                ['Check the counts on the Results page', history.length > 0],
              ].map(([label, done], i) => (
                <li key={label} className={done ? 'done' : ''}>
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  {label}
                </li>
              ))}
            </ol>
            <p className="note" style={{ marginTop: 14 }}>
              Kafka, Redis, S3 and the anonymizer service arrive in Phase 2. Detection and policy
              enforcement already speak the same entity and operator format those services use.
            </p>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Recent activity</h2>
          <span className="hint">History keeps protected previews only, never the original text</span>
          <div className="right">
            <button className="btn btn-sm btn-ghost" onClick={() => app.setPage('analytics')}>See all</button>
          </div>
        </div>
        <div className="card-body flush">
          <HistoryTable history={history} limit={5} />
        </div>
      </section>
    </>
  );
}
