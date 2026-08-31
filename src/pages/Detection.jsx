import { ENTITY_TYPES, ENTITY_SHORT, OPERATOR_LABEL, entityVar } from '../lib/entities.js';
import { ruleFor } from '../lib/policies.js';
import EntityTable from '../components/EntityTable.jsx';
import { HighlightedText, ProtectedText } from '../components/HighlightedText.jsx';

export const SAMPLE_TEXT = `Name: John Smith
Email: john.smith@example.com
Phone: 9876543210
Credit Card: 4111111111111111
Address: 123 Main Street`;

const READABLE = ['.txt', '.md', '.csv', '.log', '.json', '.yaml', '.yml'];

function PolicyStrip({ policy, user }) {
  return (
    <div className="ops" style={{ gap: 8 }}>
      {ENTITY_TYPES.map((t) => {
        const rule = ruleFor(policy, t);
        return (
          <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span className="chip" style={entityVar(t)}>{ENTITY_SHORT[t]}</span>
            <span className={`op op-${rule.operator_name}`}>{OPERATOR_LABEL[rule.operator_name]}</span>
          </span>
        );
      })}
      <span className="note" style={{ marginLeft: 4 }}>policy for {user.name}</span>
    </div>
  );
}

export default function Detection({ app }) {
  const { text, detection, protection, threshold, user, policy, stale, kept } = app;

  const onFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ok = READABLE.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!ok) {
      app.setFileNote(`${file.name} is not a plain text file. Upload ${READABLE.join(', ')}.`);
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      app.setText(String(reader.result).slice(0, 200000));
      app.setFileNote(`Loaded ${file.name}`);
    };
    reader.onerror = () => app.setFileNote(`Could not read ${file.name}.`);
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>Source text</h2>
          <span className="hint">Nothing here is uploaded or stored. The original string is never modified.</span>
          <div className="right">
            <button className="btn btn-sm" onClick={() => app.setText(SAMPLE_TEXT)}>Load sample record</button>
            <label className="btn btn-sm file-btn">
              Upload text file
              <input type="file" accept=".txt,.md,.csv,.log,.json,.yaml,.yml,text/plain" onChange={onFile} />
            </label>
          </div>
        </div>
        <div className="card-body">
          <textarea
            value={text}
            onChange={(e) => app.setText(e.target.value)}
            placeholder="Paste a customer record, support ticket, or any block of text."
            aria-label="Text to scan"
          />
          <div className="row" style={{ marginTop: 12, alignItems: 'center', gap: 12 }}>
            <button className="btn btn-solid" onClick={app.detect} disabled={!text.trim()}>Detect PII</button>
            <button className="btn btn-accent" onClick={app.protect} disabled={!detection}>Protect data</button>
            <span className="note">{text.length.toLocaleString()} characters</span>
            {app.fileNote && <span className="note">{app.fileNote}</span>}
            <span style={{ marginLeft: 'auto' }}>
              {!detection ? (
                <span className="pill">Not scanned</span>
              ) : stale ? (
                <span className="pill pill-warn"><span className="dot" />Text changed since the last scan</span>
              ) : protection ? (
                <span className="pill pill-ok"><span className="dot" />Protected for {user.name}</span>
              ) : (
                <span className="pill pill-warn"><span className="dot" />{kept.length} entities exposed</span>
              )}
            </span>
          </div>
        </div>
      </section>

      {detection && (
        <section className="card">
          <div className="card-head">
            <h2>Detected entities</h2>
            <span className="hint">
              {kept.length} of {detection.entities.length} candidates meet the {threshold.toFixed(2)} threshold
            </span>
          </div>
          <div className="card-body flush">
            <EntityTable entities={detection.entities} threshold={threshold} policy={policy} />
          </div>
        </section>
      )}

      {detection && (
        <section className="card">
          <div className="card-head">
            <h2>Original and protected output</h2>
            <div className="right"><PolicyStrip policy={policy} user={user} /></div>
          </div>
          <div className="card-body flush">
            <div className="split" style={{ gap: 0 }}>
              <div style={{ borderRight: '1px solid var(--line-soft)' }}>
                <div className="pane-head">
                  <span className="name">Original data</span>
                  <span className="note">as stored</span>
                </div>
                <HighlightedText text={detection.text} entities={detection.entities} threshold={threshold} />
              </div>
              <div>
                <div className="pane-head">
                  <span className="name">Protected data</span>
                  <span className="note">returned to {user.name}</span>
                </div>
                {protection
                  ? <ProtectedText text={protection.text} spans={protection.spans} />
                  : <div className="empty">Select Protect data to apply {user.name}’s policy.</div>}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
