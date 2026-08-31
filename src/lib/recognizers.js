// Phase 1 recognizers.
//
// Structured PII is matched with regular expressions (plus a Luhn checksum for card
// numbers). Person names use a lightweight heuristic recogniser: a first-name
// gazetteer, honorific prefixes and capitalisation shape. Phase 2 replaces this whole
// module with a call to the Presidio AnalyzerEngine, which is why every recogniser
// returns the same record shape the backend already stores:
//
//   { type, start, end, score, method, recognizer }

const FIRST_NAMES = new Set([
  'aaron', 'aditi', 'adam', 'aisha', 'ajay', 'akash', 'alan', 'albert', 'alex', 'alexander',
  'alice', 'amanda', 'amit', 'amy', 'ana', 'andrea', 'andrew', 'angela', 'ann', 'anna',
  'anita', 'anjali', 'anthony', 'arjun', 'arun', 'ashley', 'barbara', 'benjamin', 'betty',
  'brian', 'carlos', 'carol', 'catherine', 'charles', 'chen', 'chris', 'christopher',
  'daniel', 'david', 'deepika', 'diana', 'donald', 'donna', 'edward', 'elena', 'elizabeth',
  'emily', 'emma', 'eric', 'fatima', 'frank', 'george', 'grace', 'hannah', 'harish',
  'heather', 'helen', 'henry', 'ian', 'isabel', 'jack', 'james', 'jane', 'janet', 'jason',
  'jean', 'jennifer', 'jessica', 'joan', 'john', 'jonathan', 'jose', 'joseph', 'joshua',
  'juan', 'julia', 'karen', 'karthik', 'katherine', 'kavya', 'keith', 'kevin', 'kim',
  'kumar', 'laura', 'lauren', 'lee', 'li', 'linda', 'lisa', 'lucas', 'luis', 'manish',
  'maria', 'mark', 'martha', 'mary', 'matthew', 'meera', 'michael', 'michelle', 'mohammed',
  'nancy', 'natalie', 'neha', 'nicholas', 'nicole', 'nikhil', 'olivia', 'omar', 'patricia',
  'paul', 'peter', 'philip', 'priya', 'rachel', 'rahul', 'raj', 'rajesh', 'ravi', 'rebecca',
  'richard', 'robert', 'ruth', 'ryan', 'samuel', 'sandra', 'sanjay', 'sara', 'sarah',
  'scott', 'sharon', 'shreya', 'simon', 'sneha', 'sophia', 'stephen', 'steven', 'susan',
  'thomas', 'timothy', 'vikram', 'vijay', 'victoria', 'wang', 'william', 'yuki', 'zara',
]);

// Words that look like names because of capitalisation but are not.
const NOT_A_NAME = new Set([
  'name', 'names', 'full', 'first', 'last', 'middle', 'email', 'e-mail', 'mail', 'phone',
  'mobile', 'tel', 'telephone', 'contact', 'credit', 'debit', 'card', 'account', 'number',
  'address', 'street', 'st', 'road', 'rd', 'avenue', 'ave', 'lane', 'ln', 'drive', 'blvd',
  'boulevard', 'apartment', 'apt', 'suite', 'floor', 'block', 'nagar', 'layout', 'colony',
  'city', 'state', 'country', 'zip', 'pincode', 'postal', 'main', 'north', 'south', 'east',
  'west', 'new', 'old', 'dear', 'hello', 'hi', 'regards', 'thanks', 'thank', 'sincerely',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september',
  'october', 'november', 'december', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday',
  'saturday', 'sunday', 'india', 'chennai', 'bangalore', 'mumbai', 'delhi', 'london',
  'america', 'usa', 'united', 'states', 'company', 'inc', 'ltd', 'llc', 'corp', 'bank',
  'visa', 'mastercard', 'amex', 'ssn', 'social', 'security', 'customer', 'client', 'user',
  'admin', 'support', 'team', 'department', 'invoice', 'order', 'ticket', 'reference',
  'the', 'this', 'that', 'please', 'note', 'notes', 'summary', 'record', 'file', 'data',
  'birth', 'date', 'dob', 'passport', 'licence', 'license', 'id', 'identity',
]);

const HONORIFIC = /\b(?:Mr|Mrs|Ms|Miss|Dr|Prof|Sr|Shri|Smt)\.?\s+/;

const isCapitalWord = (w) => /^[A-Z][a-z'’-]{1,18}$/.test(w);

export function luhnValid(digits) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return digits.length > 0 && sum % 10 === 0;
}

function scan(text, re, build) {
  const out = [];
  const rx = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let m;
  while ((m = rx.exec(text)) !== null) {
    if (m[0].length === 0) { rx.lastIndex++; continue; }
    const rec = build(m);
    if (rec) out.push({ start: m.index, end: m.index + m[0].length, ...rec });
  }
  return out;
}

/* ---------------------------------------------------------------- email */

function emailRecognizer(text) {
  return scan(text, /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g, () => ({
    type: 'EMAIL_ADDRESS',
    score: 1.0,
    method: 'Regex pattern',
    recognizer: 'EmailRecognizer',
  }));
}

/* ----------------------------------------------------------- credit card */

function creditCardRecognizer(text) {
  return scan(text, /\b(?:\d[ -]?){12,18}\d\b/g, (m) => {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return null;
    const ok = luhnValid(digits);
    return {
      type: 'CREDIT_CARD',
      score: ok ? 1.0 : 0.3,
      method: ok ? 'Regex + Luhn checksum' : 'Regex, checksum failed',
      recognizer: 'CreditCardRecognizer',
    };
  });
}

/* ----------------------------------------------------------------- phone */

function phoneRecognizer(text) {
  const found = [];
  // International, e.g. +91 98765 43210 or +1 (555) 123-4567
  found.push(...scan(text, /\+\d{1,3}[ .-]?\(?\d{2,5}\)?[ .-]?\d{3,5}[ .-]?\d{3,5}\b/g, () => ({
    type: 'PHONE_NUMBER', score: 0.75, method: 'Regex, international format', recognizer: 'PhoneRecognizer',
  })));
  // Grouped national, e.g. 555-123-4567 or (044) 2345 6789
  found.push(...scan(text, /\(?\b\d{3,4}\)?[ .-]\d{3,4}[ .-]\d{4}\b/g, () => ({
    type: 'PHONE_NUMBER', score: 0.7, method: 'Regex, grouped digits', recognizer: 'PhoneRecognizer',
  })));
  // Ten digits with no separators. Weak on its own; context usually lifts it.
  found.push(...scan(text, /\b\d{10}\b/g, (m) => ({
    type: 'PHONE_NUMBER',
    score: /^[6-9]/.test(m[0]) ? 0.6 : 0.4,
    method: 'Regex, unformatted digits',
    recognizer: 'PhoneRecognizer',
  })));
  return found;
}

/* ------------------------------------------------------------------- ssn */

function ssnRecognizer(text) {
  return scan(text, /\b\d{3}-\d{2}-\d{4}\b/g, () => ({
    type: 'US_SSN',
    score: 0.85,
    method: 'Regex pattern',
    recognizer: 'UsSsnRecognizer',
  }));
}

/* ---------------------------------------------------------------- person */

function personRecognizer(text) {
  const out = [];
  // Only plain spaces join the tokens of a name, so a match can never run across lines.
  const rx = /[A-Z][a-z'’-]{1,18}(?:[ ]+[A-Z][a-z'’-]{1,18}){0,2}/g;
  let m;
  while ((m = rx.exec(text)) !== null) {
    const words = m[0].split(/\s+/);
    const lower = words.map((w) => w.toLowerCase());
    if (lower.some((w) => NOT_A_NAME.has(w))) continue;
    if (!words.every(isCapitalWord)) continue;

    const before = text.slice(Math.max(0, m.index - 12), m.index);
    const titled = HONORIFIC.test(before + ' ');
    const known = FIRST_NAMES.has(lower[0]);

    let score = 0;
    let method = '';
    if (titled) {
      score = 0.9;
      method = 'Honorific + name shape';
    } else if (known && words.length >= 2) {
      score = 0.85;
      method = 'Name gazetteer + capitalisation';
    } else if (known) {
      score = 0.6;
      method = 'Name gazetteer, single token';
    } else if (words.length >= 2) {
      score = 0.5;
      method = 'Capitalisation shape only';
    } else {
      continue;
    }
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      type: 'PERSON',
      score,
      method,
      recognizer: 'HeuristicNameRecognizer',
    });
  }
  return out;
}

export const RECOGNIZERS = [
  emailRecognizer,
  creditCardRecognizer,
  ssnRecognizer,
  phoneRecognizer,
  personRecognizer,
];
