import { ENTITY_SHORT, entityVar } from '../lib/entities.js';

function segment(text, spans) {
  const out = [];
  let cursor = 0;
  for (const span of [...spans].sort((a, b) => a.start - b.start)) {
    if (span.start < cursor) continue;
    if (span.start > cursor) out.push({ plain: text.slice(cursor, span.start) });
    out.push({ span, body: text.slice(span.start, span.end) });
    cursor = span.end;
  }
  out.push({ plain: text.slice(cursor) });
  return out;
}

/** Original text: every candidate underlined in its entity colour. */
export function HighlightedText({ text, entities, threshold }) {
  if (!text) return <div className="empty">Nothing to scan yet.</div>;
  return (
    <div className="pane">
      {segment(text, entities).map((part, i) =>
        part.plain !== undefined ? (
          <span key={i}>{part.plain}</span>
        ) : (
          <mark
            key={i}
            className={`hit${part.span.score < threshold ? ' below' : ''}`}
            style={entityVar(part.span.type)}
            title={`${part.span.type} · confidence ${part.span.score.toFixed(2)}${part.span.score < threshold ? ' · below threshold' : ''}`}
          >
            {part.body}
            <sup>{ENTITY_SHORT[part.span.type]}</sup>
          </mark>
        ),
      )}
    </div>
  );
}

/** Protected text: every rewritten span marked in the protected colour. */
export function ProtectedText({ text, spans, compact }) {
  if (text === null || text === undefined) return <div className="empty">Run Protect data to see this.</div>;
  return (
    <div className="pane" style={compact ? { minHeight: 0, fontSize: '12.5px', lineHeight: 1.8 } : undefined}>
      {segment(text, spans).map((part, i) =>
        part.plain !== undefined ? (
          <span key={i}>{part.plain}</span>
        ) : part.span.operator === 'keep' ? (
          <mark key={i} className="hit" style={entityVar(part.span.type)} title={`${part.span.type} preserved by policy`}>
            {part.body}
            <sup>kept</sup>
          </mark>
        ) : (
          <mark key={i} className="safe" title={`${part.span.type} · ${part.span.operator}`}>
            {part.body}
            <sup>{part.span.operator}</sup>
          </mark>
        ),
      )}
    </div>
  );
}
