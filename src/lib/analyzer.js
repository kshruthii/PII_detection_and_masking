import { RECOGNIZERS } from './recognizers.js';

// Words that raise confidence when they sit just before a candidate, mirroring the
// context-aware enhancer Presidio applies on top of its recognisers.
const CONTEXT_WORDS = {
  PERSON: ['name', 'customer', 'client', 'patient', 'employee', 'holder', 'applicant', 'contact', 'signed', 'account holder'],
  EMAIL_ADDRESS: ['email', 'e-mail', 'mail', 'inbox'],
  PHONE_NUMBER: ['phone', 'mobile', 'cell', 'tel', 'telephone', 'contact', 'whatsapp'],
  CREDIT_CARD: ['card', 'credit', 'debit', 'visa', 'mastercard', 'amex', 'payment', 'cc'],
  US_SSN: ['ssn', 'social security', 'social'],
};

const CONTEXT_BOOST = 0.35;
const CONTEXT_CEILING = 0.95;
const CONTEXT_WINDOW = 42;

function contextBefore(text, start) {
  const from = Math.max(0, start - CONTEXT_WINDOW);
  const slice = text.slice(from, start);
  const lineStart = slice.lastIndexOf('\n');
  return (lineStart === -1 ? slice : slice.slice(lineStart + 1)).toLowerCase();
}

function applyContext(text, hit) {
  if (hit.score >= CONTEXT_CEILING) return hit;
  const window = contextBefore(text, hit.start);
  const word = (CONTEXT_WORDS[hit.type] || []).find((w) => window.includes(w));
  if (!word) return hit;
  return {
    ...hit,
    baseScore: hit.score,
    contextWord: word,
    score: Math.min(CONTEXT_CEILING, Number((hit.score + CONTEXT_BOOST).toFixed(2))),
  };
}

// Presidio keeps the strongest result when spans collide. Same rule here: sort by
// confidence, then by span length, and drop anything that overlaps a winner.
function resolveOverlaps(hits) {
  const ranked = [...hits].sort((a, b) => (b.score - a.score) || ((b.end - b.start) - (a.end - a.start)) || (a.start - b.start));
  const kept = [];
  for (const hit of ranked) {
    const clash = kept.some((k) => hit.start < k.end && k.start < hit.end);
    if (!clash) kept.push(hit);
  }
  return kept.sort((a, b) => a.start - b.start);
}

/**
 * Analyse a block of text and return every candidate entity, including the ones that
 * fall below the confidence threshold — the UI needs to show those as excluded.
 */
export function analyze(text) {
  if (!text || !text.trim()) return [];
  const raw = RECOGNIZERS.flatMap((fn) => fn(text));
  const scored = raw.map((hit) => applyContext(text, hit));
  return resolveOverlaps(scored).map((hit, i) => ({
    id: `e${i}`,
    value: text.slice(hit.start, hit.end),
    ...hit,
  }));
}

export const aboveThreshold = (entities, threshold) => entities.filter((e) => e.score >= threshold);
