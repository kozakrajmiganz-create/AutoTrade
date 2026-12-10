// "Látogató – profil" user storyk: minden, amit bejelentkezés NÉLKÜL lehet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { app, request, registerUser, createCar } from './helpers.js';

const seller = await registerUser('Eladó Ede', 'elado@pelda.hu');
const car = await createCar(seller.token);
await createCar(seller.token, { brandId: 2, model: '320d', fuel: 'benzin', price: 2000000 });

// --- Regisztráció / POST /api/auth/register ---
test('Regisztráció: helyes adatokkal 201 + token, hash nélkül', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Teszt Elek', email: 'Teszt@Pelda.hu', password: 'Jelszo123' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'teszt@pelda.hu'); // kisbetűsítve
  assert.equal(res.body.user.role, 'user');
  assert.equal(res.body.user.password_hash, undefined);
});

test('Regisztráció: foglalt e-mail 409 (kis-nagybetűtől függetlenül)', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Teszt Elek', email: 'TESZT@pelda.hu', password: 'Jelszo123' });
  assert.equal(res.status, 409);
});

test('Regisztráció: hibás adatok 400', async () => {
  const cases = [
    { name: 'A', email: 'a@pelda.hu', password: 'Jelszo123' },     // rövid név
    { name: 'Anna', email: 'nem-email', password: 'Jelszo123' },   // rossz e-mail
    { name: 'Anna', email: 'a@pelda.hu', password: '1234567' },    // 7 karakter
    { name: 'Anna', email: 'a@pelda.hu' },                         // nincs jelszó
    {},                                                             // üres törzs
  ];
  for (const body of cases) {
    const res = await request(app).post('/api/auth/register').send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
});

test('Regisztráció: törzs nélküli kérés sem okoz szerverhibát (400)', async () => {
  const res = await request(app).post('/api/auth/register');
  assert.equal(res.status, 400);
});

test('Regisztrációval nem lehet admin jogot szerezni', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Ügyes', email: 'ugyes@pelda.hu', password: 'Jelszo123', role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
});

// --- Bejelentkezés / POST /api/auth/login ---
test('Bejelentkezés: helyes adatokkal 200 + token', async () => {
  const res = await request(app).post('/api/auth/login')
    .send({ email: 'teszt@pelda.hu', password: 'Jelszo123' });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.equal(res.body.user.password_hash, undefined);
});

test('Bejelentkezés: rossz jelszó és nem létező e-mail ugyanazt a 401-et adja', async () => {
  const a = await request(app).post('/api/auth/login').send({ email: 'teszt@pelda.hu', password: 'rossz' });
  const b = await request(app).post('/api/auth/login').send({ email: 'senki@pelda.hu', password: 'rossz' });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.message, b.body.message);
});

test('Bejelentkezés: hibás JSON 400', async () => {
  const res = await request(app).post('/api/auth/login')
    .set('Content-Type', 'application/json').send('{rossz json');
  assert.equal(res.status, 400);
});

// --- Hirdetések lekérdezése / GET /api/cars ---
test('Hirdetések: lista bejelentkezés nélkül, márka- és eladónévvel', async () => {
  const res = await request(app).get('/api/cars');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 2);
  assert.ok(res.body[0].brand);
  assert.equal(res.body[0].seller, 'Eladó Ede');
});

test('Hirdetések: szűrés márkára, üzemanyagra, árra, keresőszóra', async () => {
  const check = async (qs, n) => {
    const res = await request(app).get(`/api/cars?${qs}`);
    assert.equal(res.status, 200, qs);
    assert.equal(res.body.length, n, qs);
  };
  await check('brandId=1', 1);
  await check('fuel=benzin', 1);
  await check('minPrice=3000000', 1);
  await check('maxPrice=3000000', 1);
  await check('minPrice=0&maxPrice=1000', 0);
  await check('q=a4', 1);        // modellnév
  await check('q=bmw', 1);       // márkanév
  await check('fuel=dizel&maxPrice=5000000&brandId=1', 1); // kombinálva
});

test('Hirdetések: hibás szűrő 400', async () => {
  assert.equal((await request(app).get('/api/cars?fuel=gőz')).status, 400);
  assert.equal((await request(app).get('/api/cars?minPrice=abc')).status, 400);
});

// --- Hirdetés részletei / GET /api/cars/:id ---
test('Hirdetés részletei: létező 200, nem létező 404, hibás id 400', async () => {
  const ok = await request(app).get(`/api/cars/${car.id}`);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.model, 'A4');
  assert.equal((await request(app).get('/api/cars/9999')).status, 404);
  assert.equal((await request(app).get('/api/cars/abc')).status, 400);
});

// --- Márkák / GET /api/brands ---
test('Márkák: 10 kezdő márka, ábécérendben', async () => {
  const res = await request(app).get('/api/brands');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 10);
  const names = res.body.map((b) => b.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
});

test('Nem létező végpont 404', async () => {
  assert.equal((await request(app).get('/api/nincs-ilyen')).status, 404);
});
