import { analyze } from './analyzer.js';
import { anonymize } from './anonymizer.js';

// The only place the UI talks to the detection/protection engine. Today both calls run
// in the browser. In Phase 2 the bodies become HTTP calls to the analyser and
// anonymizer services; the request and response shapes below already match what those
// services exchange today, so no component needs to change.
//
//   export async function detectPII(text) {
//     const res = await fetch(`${BASE}/analyze`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ text, language: 'en' }),
//     });
//     return (await res.json()).entities;   // [{ type, start, end, score }]
//   }

export async function detectPII(text) {
  return analyze(text);
}

export async function protectText(text, entities, policy) {
  return anonymize(text, entities, policy);
}
