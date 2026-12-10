// A user story "Jogosultságok áttekintése" táblázatának ✘ cellái:
// minden tiltott műveletnek 401-et (vendég) vagy 403-at (sima felhasználó) kell adnia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { app, request, auth, validCar, registerUser, createCar } from './helpers.js';

const user = await registerUser('Sima Sára', 'sara@pelda.hu');
const other = await registerUser('Másik Márk', 'mark@pelda.hu');
const otherCar = await createCar(other.token);

const call = (method, url, token, body) => {
  let r = request(app)[method](url);
  if (token) r = r.set(auth(token));
  return body ? r.send(body) : r;
};

// [funkció, metódus, url, törzs]
const loginRequired = [
  ['Saját adatok megtekintése', 'get', '/api/auth/me'],
  ['Jelszó módosítása', 'put', '/api/auth/password', { oldPassword: 'x', newPassword: 'Jelszo1234' }],
  ['Hirdetés feladása', 'post', '/api/cars', validCar],
  ['Hirdetés módosítása', 'put', `/api/cars/${otherCar.id}`, validCar],
  ['Hirdetés törlése', 'delete', `/api/cars/${otherCar.id}`],
  ['Profil megtekintése', 'get', `/api/users/${other.user.id}`],
  ['Profil módosítása', 'put', `/api/users/${other.user.id}`, { name: 'X Y', email: 'xy@pelda.hu' }],
  ['Fiók törlése', 'delete', `/api/users/${other.user.id}`],
  ['Felhasználók listája', 'get', '/api/users'],
  ['Új márka', 'post', '/api/brands', { name: 'Lada' }],
];

for (const [name, method, url, body] of loginRequired) {
  test(`Látogató ✘ ${name} → 401`, async () => {
    assert.equal((await call(method, url, null, body)).status, 401);
  });
}

const adminOnly = [
  ['Bármely hirdetés módosítása', 'put', `/api/cars/${otherCar.id}`, validCar],
  ['Bármely hirdetés törlése', 'delete', `/api/cars/${otherCar.id}`],
  ['Felhasználók adatainak megtekintése', 'get', '/api/users'],
  ['Más felhasználó megtekintése', 'get', `/api/users/${other.user.id}`],
  ['Felhasználó adatainak módosítása', 'put', `/api/users/${other.user.id}`, { name: 'X Y', email: 'xy@pelda.hu' }],
  ['Felhasználó törlése', 'delete', `/api/users/${other.user.id}`],
  ['Új márka felvétele', 'post', '/api/brands', { name: 'Lada' }],
];

for (const [name, method, url, body] of adminOnly) {
  test(`Felhasználó ✘ ${name} → 403`, async () => {
    assert.equal((await call(method, url, user.token, body)).status, 403);
  });
}

test('A tiltott kísérletek után semmi nem változott', async () => {
  assert.equal((await request(app).get(`/api/cars/${otherCar.id}`)).status, 200);
  const brands = (await request(app).get('/api/brands')).body;
  assert.ok(!brands.some((b) => b.name === 'Lada'));
});
