import { ENTITY_TYPES } from './entities.js';

export function countByType(entities) {
  const out = Object.fromEntries(ENTITY_TYPES.map((t) => [t, 0]));
  for (const e of entities) out[e.type] = (out[e.type] || 0) + 1;
  return out;
}

export function countByOperator(spans) {
  const out = { keep: 0, mask: 0, redact: 0, replace: 0 };
  for (const s of spans) out[s.operator] = (out[s.operator] || 0) + 1;
  return out;
}

export function summarise({ entities, threshold, spans }) {
  const kept = entities.filter((e) => e.score >= threshold);
  const scores = kept.map((e) => e.score);
  return {
    total: entities.length,
    aboveThreshold: kept.length,
    belowThreshold: entities.length - kept.length,
    byType: countByType(kept),
    byOperator: spans ? countByOperator(spans) : { keep: 0, mask: 0, redact: 0, replace: 0 },
    avgScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
  };
}

export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);

export function relativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
