// EGYSÉGTESZT (unit test): egyetlen függvényt tesztel önmagában, adatbázis és HTTP nélkül.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requireInt, requireEmail, requireString } from '../Utils/validators.js';
import { HttpError } from '../Utils/HttpError.js';

test('requireInt elfogadja a szövegként érkező számot', () => {
  assert.equal(requireInt('2015', 'year'), 2015);
});

test('requireInt 400-as hibát dob nem egész számra', () => {
  assert.throws(() => requireInt('abc', 'year'), (e) => e instanceof HttpError && e.status === 400);
  assert.throws(() => requireInt(3.5, 'year'), HttpError);
});

test('requireInt ellenőrzi a határokat', () => {
  assert.throws(() => requireInt(1800, 'year', { min: 1900 }), HttpError);
  assert.equal(requireInt(1900, 'year', { min: 1900 }), 1900); // határérték
});

test('requireEmail kisbetűsít és ellenőriz', () => {
  assert.equal(requireEmail('Teszt@Pelda.HU'), 'teszt@pelda.hu');
  assert.throws(() => requireEmail('nem-email'), HttpError);
});

test('requireString levágja a szóközöket és ellenőrzi a hosszt', () => {
  assert.equal(requireString('  Golf  ', 'model'), 'Golf');
  assert.throws(() => requireString('   ', 'model'), HttpError);
  assert.throws(() => requireString('a', 'name', { min: 2 }), HttpError);
});

test('requireInt nem fogad el üres szöveget, null-t, logikai értéket', () => {
  assert.throws(() => requireInt('', 'price'), HttpError);
  assert.throws(() => requireInt(null, 'price'), HttpError);
  assert.throws(() => requireInt(undefined, 'price'), HttpError);
  assert.throws(() => requireInt(true, 'price'), HttpError);
  assert.throws(() => requireInt('12abc', 'price'), HttpError);
  assert.equal(requireInt('0', 'price'), 0);
});
