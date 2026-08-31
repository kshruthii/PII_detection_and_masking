import { ENTITY_TYPES } from './entities.js';

// Policy documents use the same JSON shape the backend stores in the `policies` table:
//   { entity_type, operator_name, operator_params }
// Phase 2 can load these from Postgres instead of from here without touching the UI.

const keep = (entity_type) => ({ entity_type, operator_name: 'keep', operator_params: {} });

export const DEFAULT_MASK_PARAMS = {
  PERSON: { masking_char: '*', chars_to_mask: 100, from_end: false },
  EMAIL_ADDRESS: { masking_char: '*', chars_to_mask: 10, from_end: false },
  PHONE_NUMBER: { masking_char: '*', chars_to_mask: 6, from_end: false },
  CREDIT_CARD: { masking_char: '*', chars_to_mask: 12, from_end: false },
  US_SSN: { masking_char: '*', chars_to_mask: 7, from_end: false },
};

export const DEFAULT_REPLACEMENTS = {
  PERSON: 'PERSON',
  EMAIL_ADDRESS: '<EMAIL>',
  PHONE_NUMBER: '<PHONE>',
  CREDIT_CARD: '<CARD>',
  US_SSN: '<SSN>',
};

export const defaultParamsFor = (entityType, operator) => {
  if (operator === 'mask') return { ...DEFAULT_MASK_PARAMS[entityType] };
  if (operator === 'replace') return { new_value: DEFAULT_REPLACEMENTS[entityType] };
  if (operator === 'redact') return { marker: '[REDACTED]' };
  return {};
};

const rule = (entity_type, operator_name) => ({
  entity_type,
  operator_name,
  operator_params: defaultParamsFor(entity_type, operator_name),
});

export const DEFAULT_USERS = [
  {
    id: 'admin',
    name: 'Admin',
    role: 'Data steward',
    tint: 'var(--warn)',
    summary: 'Sees stored objects exactly as they were written.',
    policy: ENTITY_TYPES.map(keep),
  },
  {
    id: 'user-1',
    name: 'User 1',
    role: 'Support agent',
    tint: 'var(--accent)',
    summary: 'Names and numbers are removed; only the card tail survives.',
    policy: [
      rule('PERSON', 'replace'),
      rule('EMAIL_ADDRESS', 'mask'),
      rule('PHONE_NUMBER', 'redact'),
      rule('CREDIT_CARD', 'mask'),
      rule('US_SSN', 'redact'),
    ],
  },
  {
    id: 'user-2',
    name: 'User 2',
    role: 'Analyst',
    tint: 'var(--violet)',
    summary: 'Keeps names for attribution, drops the card entirely.',
    policy: [
      rule('PERSON', 'keep'),
      rule('EMAIL_ADDRESS', 'mask'),
      rule('PHONE_NUMBER', 'replace'),
      rule('CREDIT_CARD', 'redact'),
      rule('US_SSN', 'redact'),
    ],
  },
];

export const policyFor = (users, id) => (users.find((u) => u.id === id) || users[0]).policy;
export const userById = (users, id) => users.find((u) => u.id === id) || users[0];
export const ruleFor = (policy, entityType) =>
  policy.find((r) => r.entity_type === entityType) || { entity_type: entityType, operator_name: 'keep', operator_params: {} };
