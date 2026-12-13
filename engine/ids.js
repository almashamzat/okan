// Small helpers that work the same in Node 20+ and in browsers.

const ALPHABET = 'ACDEFGHJKMNPQRTUVWXY3479'; // no 0/O, 1/I/L, 2/Z, 5/S, 6/G, 8/B

export function randomCode(length = 6) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export function receiptCode() {
  return 'OK-' + randomCode(6);
}

export function requestId() {
  return 'REQ-' + randomCode(5);
}

// Turns a phone number into a keyed hash so the raw number is never stored.
// The same number with the same secret always gives the same reference.
export async function personRef(phone, secret) {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(normalisePhone(phone)));
  return 'P-' + [...new Uint8Array(sig)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function normalisePhone(phone) {
  let p = String(phone).replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('0') && p.length === 11) p = '234' + p.slice(1); // Nigerian local format
  return p;
}

export function addMonths(iso, months) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + Number(months));
  return d.toISOString();
}
