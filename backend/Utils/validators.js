// Bemeneti adatok ellenőrzése. Hiba esetén 400-as (Bad Request) HttpError-t dobnak.
import { HttpError } from './HttpError.js';

export function requireString(value, field, { min = 1, max = 255 } = {}) {
  if (typeof value !== 'string' || value.trim().length < min) {
    throw new HttpError(400, `A(z) "${field}" mező kötelező (legalább ${min} karakter).`);
  }
  if (value.trim().length > max) {
    throw new HttpError(400, `A(z) "${field}" mező legfeljebb ${max} karakter lehet.`);
  }
  return value.trim();
}

export function optionalString(value, field, { max = 2000 } = {}) {
  if (value === undefined || value === null || value === '') return null;
  return requireString(value, field, { min: 1, max });
}

export function requireInt(value, field, { min = -Infinity, max = Infinity } = {}) {
  // Csak valódi számot vagy számjegyekből álló szöveget fogadunk el.
  // (A Number('') == 0 és Number(null) == 0 miatt különben az üres mező 0-nak számítana!)
  const ok = typeof value === 'number'
    || (typeof value === 'string' && /^-?\d+$/.test(value.trim()));
  const n = ok ? Number(value) : NaN;
  if (!Number.isInteger(n)) {
    throw new HttpError(400, `A(z) "${field}" mezőnek egész számnak kell lennie.`);
  }
  if (n < min || n > max) {
    throw new HttpError(400, `A(z) "${field}" értéke ${min} és ${max} között legyen.`);
  }
  return n;
}

export function requireEmail(value) {
  const email = requireString(value, 'email', { max: 255 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Érvénytelen e-mail cím.');
  }
  return email;
}

export function requireOneOf(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw new HttpError(400, `A(z) "${field}" értéke csak ez lehet: ${allowed.join(', ')}.`);
  }
  return value;
}

// Jelszó: NEM vágjuk le a szóközöket, mert a jelszó része lehet.
export function requirePassword(value, field = 'password', { min = 8, max = 100 } = {}) {
  if (typeof value !== 'string' || value.length < min) {
    throw new HttpError(400, `A(z) "${field}" legalább ${min} karakter legyen.`);
  }
  if (value.length > max) {
    throw new HttpError(400, `A(z) "${field}" legfeljebb ${max} karakter lehet.`);
  }
  return value;
}
