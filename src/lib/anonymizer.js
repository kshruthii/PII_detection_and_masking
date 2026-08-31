// Anonymisation operators. The parameter names are the ones the Presidio
// AnonymizerEngine expects (masking_char / chars_to_mask / from_end / new_value), so a
// policy built in this UI can be sent to the existing anonymizer service unchanged.

export function maskValue(value, params = {}) {
  const char = params.masking_char || '*';
  const fromEnd = Boolean(params.from_end);
  const n = Math.min(Number(params.chars_to_mask ?? 10) || 0, value.length);
  if (n <= 0) return value;
  return fromEnd
    ? value.slice(0, value.length - n) + char.repeat(n)
    : char.repeat(n) + value.slice(n);
}

export function applyOperator(value, rule) {
  const params = rule.operator_params || {};
  switch (rule.operator_name) {
    case 'mask': return maskValue(value, params);
    case 'redact': return params.marker ?? '[REDACTED]';
    case 'replace': return params.new_value ?? `<${rule.entity_type}>`;
    case 'keep':
    default: return value;
  }
}

/**
 * Rewrite `text` according to `policy`, touching only the spans in `entities`.
 * Returns a new string plus the spans it wrote, so the protected pane can highlight
 * exactly what changed. The input string is never mutated.
 */
export function anonymize(text, entities, policy) {
  const rules = new Map(policy.map((r) => [r.entity_type, r]));
  const ordered = [...entities].sort((a, b) => a.start - b.start);

  let out = '';
  let cursor = 0;
  const spans = [];

  for (const entity of ordered) {
    if (entity.start < cursor) continue;
    const rule = rules.get(entity.type) || { entity_type: entity.type, operator_name: 'keep' };
    const original = text.slice(entity.start, entity.end);
    const replacement = applyOperator(original, rule);

    out += text.slice(cursor, entity.start);
    spans.push({
      start: out.length,
      end: out.length + replacement.length,
      type: entity.type,
      operator: rule.operator_name,
      original,
      replacement,
      score: entity.score,
    });
    out += replacement;
    cursor = entity.end;
  }
  out += text.slice(cursor);

  return { text: out, spans };
}
