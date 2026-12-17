// "Felhasználó – profil" user storyk: bejelentkezett, sima felhasználó.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { app, request, auth, validCar, registerUser, createCar } from './helpers.js';

const me = await registerUser('Kiss Anna', 'anna@pelda.hu');
const other = await registerUser('Nagy Béla', 'bela@pelda.hu');
const othersCar = await createCar(other.token);
let myCarId;

// --- Saját adatok / GET /api/auth/me ---
test('Saját adatok: tokennel 200, token nélkül vagy hamis tokennel 401', async () => {
  const ok = await request(app).get('/api/auth/me').set(auth(me.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.email, 'anna@pelda.hu');
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  assert.equal((await request(app).get('/api/auth/me').set(auth('hamis.token.123'))).status, 401);
});

// --- Hirdetés feladása / POST /api/cars ---
test('Hirdetés feladása: 201, a saját nevemen', async () => {
  const res = await request(app).post('/api/cars').set(auth(me.token)).send(validCar);
  assert.equal(res.status, 201);
  assert.equal(res.body.user_id, me.user.id);
  assert.equal(res.body.seller, 'Kiss Anna');
  myCarId = res.body.id;
});

test('Hirdetés feladása: hibás adatok 400', async () => {
  const bad = [
    { fuel: 'gőz' }, { brandId: 9999 }, { year: 1800 }, { price: -1 },
    { price: '' }, { price: null }, { mileage: 'sok' }, { model: '' }, { year: 2015.5 },
  ];
  for (const patch of bad) {
    const res = await request(app).post('/api/cars').set(auth(me.token)).send({ ...validCar, ...patch });
    assert.equal(res.status, 400, JSON.stringify(patch));
  }
});

test('Hirdetés feladása: leírás nélkül is működik', async () => {
  const { description, ...noDesc } = validCar;
  const res = await request(app).post('/api/cars').set(auth(me.token)).send(noDesc);
  assert.equal(res.status, 201);
  assert.equal(res.body.description, null);
});

// --- Saját hirdetés törlése / POST /api/cars/:id/delete ---
test('Más hirdetésének törlése 403', async () => {
  const res = await request(app).post(`/api/cars/${othersCar.id}/delete`).set(auth(me.token));
  assert.equal(res.status, 403);
});

test('Saját hirdetés törlése 204, utána 404', async () => {
  assert.equal((await request(app).post(`/api/cars/${myCarId}/delete`).set(auth(me.token))).status, 204);
  assert.equal((await request(app).get(`/api/cars/${myCarId}`)).status, 404);
});

// --- Saját profil / GET /api/users/:id ---
test('Saját profil megtekintése 200, másé 403', async () => {
  const ok = await request(app).get(`/api/users/${me.user.id}`).set(auth(me.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.password_hash, undefined);
  const no = await request(app).get(`/api/users/${other.user.id}`).set(auth(me.token));
  assert.equal(no.status, 403);
});

// --- Saját fiók törlése / POST /api/users/:id/delete ---
test('Más fiókjának törlése 403', async () => {
  const res = await request(app).post(`/api/users/${other.user.id}/delete`).set(auth(me.token));
  assert.equal(res.status, 403);
});

test('Saját fiók törlése 204; a hirdetései is törlődnek; a régi token nem működik', async () => {
  const victim = await registerUser('Törlendő Tamás', 'tamas@pelda.hu');
  const hisCar = await createCar(victim.token);

  assert.equal((await request(app).post(`/api/users/${victim.user.id}/delete`).set(auth(victim.token))).status, 204);
  assert.equal((await request(app).get(`/api/cars/${hisCar.id}`)).status, 404);           // CASCADE
  assert.equal((await request(app).get('/api/auth/me').set(auth(victim.token))).status, 401);
  const post = await request(app).post('/api/cars').set(auth(victim.token)).send(validCar);
  assert.equal(post.status, 401); // nem 500!
});
