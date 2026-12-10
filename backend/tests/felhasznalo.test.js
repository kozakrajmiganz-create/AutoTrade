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

// --- Saját hirdetés módosítása / PUT /api/cars/:id ---
test('Saját hirdetés módosítása: 200', async () => {
  const res = await request(app).put(`/api/cars/${myCarId}`).set(auth(me.token))
    .send({ ...validCar, price: 3900000 });
  assert.equal(res.status, 200);
  assert.equal(res.body.price, 3900000);
});

test('Más hirdetésének módosítása 403, és nem változik', async () => {
  const res = await request(app).put(`/api/cars/${othersCar.id}`).set(auth(me.token))
    .send({ ...validCar, price: 1 });
  assert.equal(res.status, 403);
  const after = await request(app).get(`/api/cars/${othersCar.id}`);
  assert.equal(after.body.price, validCar.price);
});

test('Nem létező hirdetés módosítása 404', async () => {
  const res = await request(app).put('/api/cars/9999').set(auth(me.token)).send(validCar);
  assert.equal(res.status, 404);
});

// --- Saját hirdetés törlése / DELETE /api/cars/:id ---
test('Más hirdetésének törlése 403', async () => {
  const res = await request(app).delete(`/api/cars/${othersCar.id}`).set(auth(me.token));
  assert.equal(res.status, 403);
});

test('Saját hirdetés törlése 204, utána 404', async () => {
  assert.equal((await request(app).delete(`/api/cars/${myCarId}`).set(auth(me.token))).status, 204);
  assert.equal((await request(app).get(`/api/cars/${myCarId}`)).status, 404);
});

// --- Saját profil / GET, PUT /api/users/:id ---
test('Saját profil megtekintése 200, másé 403', async () => {
  const ok = await request(app).get(`/api/users/${me.user.id}`).set(auth(me.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.password_hash, undefined);
  const no = await request(app).get(`/api/users/${other.user.id}`).set(auth(me.token));
  assert.equal(no.status, 403);
});

test('Saját profil módosítása 200; foglalt e-mail 409; másé 403', async () => {
  const ok = await request(app).put(`/api/users/${me.user.id}`).set(auth(me.token))
    .send({ name: 'Kiss Anna Mária', email: 'anna@pelda.hu' }); // a saját e-mail maradhat
  assert.equal(ok.status, 200);
  assert.equal(ok.body.name, 'Kiss Anna Mária');

  const taken = await request(app).put(`/api/users/${me.user.id}`).set(auth(me.token))
    .send({ name: 'Kiss Anna', email: 'bela@pelda.hu' });
  assert.equal(taken.status, 409);

  const others = await request(app).put(`/api/users/${other.user.id}`).set(auth(me.token))
    .send({ name: 'Feltört', email: 'x@pelda.hu' });
  assert.equal(others.status, 403);
});

// --- Jelszó módosítása / PUT /api/auth/password ---
test('Jelszócsere: rossz régi jelszó 401, rövid új 400, helyes 204', async () => {
  const wrong = await request(app).put('/api/auth/password').set(auth(me.token))
    .send({ oldPassword: 'rossz', newPassword: 'UjJelszo123' });
  assert.equal(wrong.status, 401);

  const short = await request(app).put('/api/auth/password').set(auth(me.token))
    .send({ oldPassword: 'Jelszo123', newPassword: '123' });
  assert.equal(short.status, 400);

  const ok = await request(app).put('/api/auth/password').set(auth(me.token))
    .send({ oldPassword: 'Jelszo123', newPassword: 'UjJelszo123' });
  assert.equal(ok.status, 204);

  const oldLogin = await request(app).post('/api/auth/login').send({ email: 'anna@pelda.hu', password: 'Jelszo123' });
  assert.equal(oldLogin.status, 401);
  const newLogin = await request(app).post('/api/auth/login').send({ email: 'anna@pelda.hu', password: 'UjJelszo123' });
  assert.equal(newLogin.status, 200);
});

// --- Saját fiók törlése / DELETE /api/users/:id ---
test('Más fiókjának törlése 403', async () => {
  const res = await request(app).delete(`/api/users/${other.user.id}`).set(auth(me.token));
  assert.equal(res.status, 403);
});

test('Saját fiók törlése 204; a hirdetései is törlődnek; a régi token nem működik', async () => {
  const victim = await registerUser('Törlendő Tamás', 'tamas@pelda.hu');
  const hisCar = await createCar(victim.token);

  assert.equal((await request(app).delete(`/api/users/${victim.user.id}`).set(auth(victim.token))).status, 204);
  assert.equal((await request(app).get(`/api/cars/${hisCar.id}`)).status, 404);           // CASCADE
  assert.equal((await request(app).get('/api/auth/me').set(auth(victim.token))).status, 401);
  const post = await request(app).post('/api/cars').set(auth(victim.token)).send(validCar);
  assert.equal(post.status, 401); // nem 500!
});
