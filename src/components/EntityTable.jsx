import { ENTITY_SHORT, OPERATOR_LABEL, entityVar } from '../lib/entities.js';
import { ruleFor } from '../lib/policies.js';

function Confidence({ score, threshold }) {
  const under = score < threshold;
  return (
    <span className="score">
      <span className="score-bar">
        <span
          className="score-fill"
          style={{ width: `${Math.round(score * 100)}%`, background: under ? 'var(--muted)' : 'var(--accent)' }}
        />
      </span>
      <span className="score-num" style={under ? { color: 'var(--muted)' } : undefined}>{score.toFixed(2)}</span>
    </span>
  );
}

export default function EntityTable({ entities, threshold, policy }) {
  if (!entities.length) {
    return <div className="empty">No PII candidates in this text. Try the sample record, or paste your own.</div>;
  }
  return (
    <table>
      <thead>
        <tr>
          <th>Entity</th>
          <th>Value</th>
          <th>Confidence</th>
          <th>Detection method</th>
          <th>Offset</th>
          <th>Action for this identity</th>
        </tr>
      </thead>
      <tbody>
        {entities.map((e) => {
          const under = e.score < threshold;
          const rule = ruleFor(policy, e.type);
          return (
            <tr key={e.id} className={under ? 'dim' : ''}>
              <td>
                <span className="chip" style={entityVar(e.type)}>{ENTITY_SHORT[e.type]}</span>
              </td>
              <td className="mono"><span className="val" title={e.value}>{e.value}</span></td>
              <td>
                <Confidence score={e.score} threshold={threshold} />
                {e.contextWord && (
                  <div className="note" style={{ fontSize: 11 }}>
                    {e.baseScore.toFixed(2)} raised by context word “{e.contextWord}”
                  </div>
                )}
              </td>
              <td style={{ fontSize: 12.5 }}>{e.method}</td>
              <td className="mono" style={{ color: 'var(--muted)' }}>{e.start}–{e.end}</td>
              <td>
                {under ? (
                  <span className="note">Skipped, below threshold</span>
                ) : (
                  <span className={`op op-${rule.operator_name}`}>{OPERATOR_LABEL[rule.operator_name]}</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
