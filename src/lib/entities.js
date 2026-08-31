// Entity types recognised in Phase 1. Names match the Presidio entity types used by
// the existing analyser service so metadata stays compatible in Phase 2.

export const ENTITY_TYPES = [
  'PERSON',
  'EMAIL_ADDRESS',
  'PHONE_NUMBER',
  'CREDIT_CARD',
  'US_SSN',
];

export const ENTITY_LABEL = {
  PERSON: 'Person name',
  EMAIL_ADDRESS: 'Email address',
  PHONE_NUMBER: 'Phone number',
  CREDIT_CARD: 'Credit card',
  US_SSN: 'Social security',
};

// Short form used inside the highlighted text panes.
export const ENTITY_SHORT = {
  PERSON: 'PERSON',
  EMAIL_ADDRESS: 'EMAIL',
  PHONE_NUMBER: 'PHONE',
  CREDIT_CARD: 'CARD',
  US_SSN: 'SSN',
};

export const entityVar = (type) => ({ '--c': `var(--e-${type}, var(--muted))` });

export const OPERATORS = [
  { id: 'keep', label: 'Preserve', blurb: 'Leave the value untouched.' },
  { id: 'mask', label: 'Mask', blurb: 'Overwrite part of the value with a character.' },
  { id: 'redact', label: 'Redact', blurb: 'Remove the value and leave a marker.' },
  { id: 'replace', label: 'Replace', blurb: 'Swap the value for a fixed placeholder.' },
];

export const OPERATOR_LABEL = {
  keep: 'Preserve',
  mask: 'Mask',
  redact: 'Redact',
  replace: 'Replace',
};
