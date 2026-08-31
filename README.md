# Veil — Phase 1

Frontend prototype for the custom PII detection and privacy protection system.

Text goes in, entities come out with confidence scores, and a per-identity policy decides
what each reader is allowed to see. Everything runs in the browser: no Kafka, Redis, S3,
MinIO, Alletra, microservices or event-driven processing, and no backend of any kind.

## Run it

Node 18 or newer.

```bash
unzip veil-pii-console.zip
cd veil-pii-console
npm install
npm run dev
```

The dev server opens http://localhost:5173.

```bash
npm run build     # production bundle in dist/
npm run preview   # serve the production bundle
```

## Demo script

1. Open the dashboard. The sample record is already loaded and the lens shows it rendered
   three ways, one per identity.
2. Go to **PII detection**. The sample record is in the text box; **Load sample record**
   restores it, or upload a `.txt` / `.csv` / `.md` / `.log` / `.json` file.
3. Press **Detect PII**. The table lists every candidate with its value, confidence,
   detection method and character offsets. Confidence raised by a nearby context word is
   shown as, for example, `0.60 raised by context word "phone"`.
4. Drag **Minimum confidence** in the top bar. Anything below the line is greyed out and
   marked as skipped, and is left untouched during protection.
5. Pick **User 1** in the sidebar. The action column and the policy strip update.
6. Press **Protect data**. Original and protected text sit side by side; rewritten spans
   are highlighted, preserved ones keep their entity colour.
7. Switch to **User 2**. The protected pane changes immediately — same input, same
   detections, different output.
8. Open **Privacy policies** to change an action or a replacement value, then **View JSON**
   to show the policy document the backend anonymizer already consumes.
9. Open **Results** for counts by entity type, counts by action, and run history.

## What Phase 1 implements

| Requirement | Where |
| --- | --- |
| Detection of PERSON, EMAIL_ADDRESS, PHONE_NUMBER, CREDIT_CARD (plus US_SSN) | `src/lib/recognizers.js` |
| Context-aware confidence scoring and overlap resolution | `src/lib/analyzer.js` |
| Preserve / mask / redact / replace operators | `src/lib/anonymizer.js` |
| Per-identity policies | `src/lib/policies.js` |
| Threshold, history and theme persistence | `src/lib/storage.js` |
| Counts and history | `src/lib/stats.js`, `src/pages/Analytics.jsx` |

### Detection

Structured PII uses regular expressions. Card numbers are additionally checked with the
Luhn algorithm, which is what separates a 1.00 from a 0.30. Person names use a heuristic
recogniser: honorific prefixes, a first-name gazetteer, capitalisation shape, and a
stop-list that keeps field labels and street names out of the results.

Confidence starts from the recogniser and can be raised by up to 0.35 when a context word
sits on the same line just before the match, capped at 0.95. This mirrors the
context-aware enhancer Presidio applies on the backend. Overlapping spans are resolved by
keeping the highest-scoring one, again matching Presidio.

### Protection

Operator names and parameters are the ones the existing anonymizer service expects:

```json
{ "entity_type": "CREDIT_CARD",
  "operator_name": "mask",
  "operator_params": { "masking_char": "*", "chars_to_mask": 12, "from_end": false } }
```

`keep` leaves the value alone, `mask` overwrites `chars_to_mask` characters from either
end, `replace` swaps in `new_value`, and `redact` writes a marker (`[REDACTED]` by
default; the backend's `redact` removes the span entirely, and the marker is editable if
you want to match that).

Rewriting builds a new string and records where each replacement landed. The text in the
editor is never modified.

### Identities

| | PERSON | EMAIL_ADDRESS | PHONE_NUMBER | CREDIT_CARD | US_SSN |
| --- | --- | --- | --- | --- | --- |
| Admin | Preserve | Preserve | Preserve | Preserve | Preserve |
| User 1 | Replace | Mask | Redact | Mask | Redact |
| User 2 | Preserve | Mask | Replace | Redact | Redact |

There is no authentication in Phase 1, by design — the sidebar selector stands in for it.

### History

Runs are kept in `localStorage`. Only the protected preview and the counts are stored,
never the original text.

## Layout

```
src/
  lib/
    entities.js      entity types, labels, operator list
    recognizers.js   regex patterns, Luhn check, heuristic name recogniser
    analyzer.js      context boost, overlap resolution, analyze()
    anonymizer.js    mask / redact / replace / keep, anonymize()
    policies.js      demo identities and their default policies
    stats.js         counts and summaries
    storage.js       localStorage wrapper
    api.js           the one seam between UI and engine
  components/        sidebar, top bar, tables, text panes, policy editor
  pages/             Dashboard, Detection, Policies, Analytics
  App.jsx            state and workflow actions
  styles.css         design tokens and layout, all scoped under .pii-app
```

## Phase 2

`src/lib/api.js` is the only place the UI calls the engine. `detectPII` and `protectText`
are already async and already return the shapes the analyser and anonymizer services
exchange today, so pointing them at HTTP endpoints is the whole migration — no component
changes. The commented body in that file shows the call.

The rest lines up the same way: policies move from `policies.js` to the `policies` table,
history moves from `localStorage` to `pii_objects`, and the identity selector becomes
whatever issues the S3 access key the proxy already reads.

## Preview build

`tools/bundle-preview.py` flattens `src/` into one self-contained React file for
environments that take a single component. The Vite app is the real project; regenerate
the preview rather than editing it.

```bash
python3 tools/bundle-preview.py preview/VeilPreview.jsx
```
