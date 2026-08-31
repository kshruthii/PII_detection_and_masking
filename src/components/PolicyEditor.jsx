import { ENTITY_TYPES, ENTITY_LABEL, ENTITY_SHORT, OPERATORS, entityVar } from '../lib/entities.js';
import { ruleFor, defaultParamsFor } from '../lib/policies.js';

export default function PolicyEditor({ policy, onChange }) {
  const setRule = (entityType, next) => {
    const rest = policy.filter((r) => r.entity_type !== entityType);
    onChange([...rest, next].sort(
      (a, b) => ENTITY_TYPES.indexOf(a.entity_type) - ENTITY_TYPES.indexOf(b.entity_type),
    ));
  };

  const setOperator = (entityType, operator_name) =>
    setRule(entityType, { entity_type: entityType, operator_name, operator_params: defaultParamsFor(entityType, operator_name) });

  const setParam = (rule, key, value) =>
    setRule(rule.entity_type, { ...rule, operator_params: { ...rule.operator_params, [key]: value } });

  return (
    <div>
      {ENTITY_TYPES.map((type) => {
        const rule = ruleFor(policy, type);
        const params = rule.operator_params || {};
        return (
          <div className="prow" key={type}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span className="chip" style={entityVar(type)}>{ENTITY_SHORT[type]}</span>
              <span className="note">{ENTITY_LABEL[type]}</span>
            </div>
            <div className="ops">
              {OPERATORS.map((op) => (
                <button
                  key={op.id}
                  className={`op-btn${rule.operator_name === op.id ? ' on' : ''}`}
                  onClick={() => setOperator(type, op.id)}
                  title={op.blurb}
                >
                  {op.label}
                </button>
              ))}

              {rule.operator_name === 'replace' && (
                <span className="op-args">
                  <span>with</span>
                  <input
                    type="text"
                    value={params.new_value ?? ''}
                    onChange={(e) => setParam(rule, 'new_value', e.target.value)}
                    aria-label={`Replacement value for ${type}`}
                  />
                </span>
              )}

              {rule.operator_name === 'redact' && (
                <span className="op-args">
                  <span>marker</span>
                  <input
                    type="text"
                    value={params.marker ?? ''}
                    onChange={(e) => setParam(rule, 'marker', e.target.value)}
                    aria-label={`Redaction marker for ${type}`}
                  />
                </span>
              )}

              {rule.operator_name === 'mask' && (
                <span className="op-args">
                  <input
                    className="narrow"
                    type="text"
                    maxLength={1}
                    value={params.masking_char ?? '*'}
                    onChange={(e) => setParam(rule, 'masking_char', e.target.value || '*')}
                    aria-label={`Masking character for ${type}`}
                  />
                  <span>×</span>
                  <input
                    className="narrow"
                    type="number"
                    min="1"
                    max="200"
                    value={params.chars_to_mask ?? 10}
                    onChange={(e) => setParam(rule, 'chars_to_mask', Number(e.target.value))}
                    aria-label={`Characters to mask for ${type}`}
                  />
                  <span>from</span>
                  <button className="op-btn" onClick={() => setParam(rule, 'from_end', !params.from_end)}>
                    {params.from_end ? 'the end' : 'the start'}
                  </button>
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
