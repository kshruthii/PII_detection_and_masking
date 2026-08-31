import { ENTITY_TYPES, ENTITY_LABEL } from '../lib/entities.js';
import { summarise } from '../lib/stats.js';
import { Tile, Bars } from '../components/Stats.jsx';
import HistoryTable from '../components/HistoryTable.jsx';

const PAST_TENSE = { mask: 'Masked', redact: 'Redacted', replace: 'Replaced', keep: 'Preserved' };

const OPERATOR_COLOR = {
  mask: 'var(--accent)',
  redact: 'var(--danger)',
  replace: 'var(--violet)',
  keep: 'var(--warn)',
};

export default function Analytics({ app }) {
  const { detection, protection, threshold, history, user } = app;

  if (!detection) {
    return (
      <section className="card">
        <div className="card-head"><h2>Results</h2></div>
        <div className="empty">
          Run a detection first.
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-sm" onClick={() => app.setPage('detection')}>Go to PII detection</button>
          </div>
        </div>
      </section>
    );
  }

  const stats = summarise({ entities: detection.entities, threshold, spans: protection?.spans });
  const sessionTotal = history.reduce((n, h) => n + h.aboveThreshold, 0);

  return (
    <>
      <div className="tiles">
        <Tile label="Total PII detected" value={stats.total} note="Every candidate, any confidence" />
        <Tile label="Above threshold" value={stats.aboveThreshold} note={`Confidence ≥ ${threshold.toFixed(2)}`} tone="var(--accent)" />
        <Tile label="Skipped" value={stats.belowThreshold} note="Left untouched by the policy" tone="var(--muted)" />
        <Tile label="Mean confidence" value={stats.avgScore ? stats.avgScore.toFixed(2) : '—'} note="Of the entities that qualified" />
      </div>

      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2>Entities by type</h2>
            <span className="hint">Above threshold</span>
          </div>
          <div className="card-body">
            <Bars
              rows={ENTITY_TYPES.map((t) => ({
                label: ENTITY_LABEL[t],
                value: stats.byType[t] || 0,
                color: `var(--e-${t})`,
              }))}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Actions applied</h2>
            <span className="hint">{protection ? `Policy for ${user.name}` : 'Not protected yet'}</span>
          </div>
          <div className="card-body">
            {protection ? (
              <Bars
                rows={['mask', 'redact', 'replace', 'keep'].map((op) => ({
                  label: PAST_TENSE[op],
                  value: stats.byOperator[op] || 0,
                  color: OPERATOR_COLOR[op],
                }))}
              />
            ) : (
              <div className="empty" style={{ padding: '20px 0' }}>
                Select Protect data on the detection page to fill this in.
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Detection history</h2>
          <span className="hint">{history.length} runs, {sessionTotal} entities protected in total</span>
          <div className="right">
            <button className="btn btn-sm btn-ghost" onClick={app.clearHistory} disabled={!history.length}>Clear history</button>
          </div>
        </div>
        <div className="card-body flush">
          <HistoryTable history={history} />
        </div>
      </section>
    </>
  );
}
