// "Admin – profil" user storyk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { app, request, auth, validCar, registerUser, createAdmin, createCar } from './helpers.js';

const admin = await createAdmin();
const user = await registerUser('Sima Sándor', 'sandor@pelda.hu');
const usersCar = await createCar(user.token);

test('Admin bejelentkezik, a saját adataiban admin szerepkör van', async () => {
  assert.ok(admin.token);
  const res = await request(app).get('/api/auth/me').set(auth(admin.token));
  assert.equal(res.status, 200);
  assert.equal(res.body.role, 'admin');
});

test('Admin is adhat fel hirdetést (201)', async () => {
  const res = await request(app).post('/api/cars').set(auth(admin.token)).send(validCar);
  assert.equal(res.status, 201);
});

test('Admin bármely hirdetést módosíthat (200), a tulajdonos nem változik', async () => {
  const res = await request(app).put(`/api/cars/${usersCar.id}`).set(auth(admin.token))
    .send({ ...validCar, description: 'Moderálva' });
  assert.equal(res.status, 200);
  assert.equal(res.body.description, 'Moderálva');
  assert.equal(res.body.user_id, user.user.id);
});

test('Admin bármely hirdetést törölhet (204)', async () => {
  const res = await request(app).delete(`/api/cars/${usersCar.id}`).set(auth(admin.token));
  assert.equal(res.status, 204);
});

test('Felhasználók listája: admin 200 (hash nélkül), sima felhasználó 403, vendég 401', async () => {
  const ok = await request(app).get('/api/users').set(auth(admin.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.length, 2);
  assert.ok(ok.body.every((u) => u.password_hash === undefined));
  assert.equal((await request(app).get('/api/users').set(auth(user.token))).status, 403);
  assert.equal((await request(app).get('/api/users')).status, 401);
});

test('Admin megtekinti egy felhasználó adatait (200), nem létezőt 404', async () => {
  const ok = await request(app).get(`/api/users/${user.user.id}`).set(auth(admin.token));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.name, 'Sima Sándor');
  assert.equal((await request(app).get('/api/users/9999').set(auth(admin.token))).status, 404);
});

test('Admin módosítja egy felhasználó adatait (200)', async () => {
  const res = await request(app).put(`/api/users/${user.user.id}`).set(auth(admin.token))
    .send({ name: 'Sima Sándor Péter', email: 'sandor@pelda.hu' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Sima Sándor Péter');
});

test('Új márka: admin 201, duplikált 409 (kis-nagybetűtől függetlenül), sima felhasználó 403', async () => {
  const ok = await request(app).post('/api/brands').set(auth(admin.token)).send({ name: 'Dacia' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.name, 'Dacia');
  assert.equal((await request(app).post('/api/brands').set(auth(admin.token)).send({ name: 'dacia' })).status, 409);
  assert.equal((await request(app).post('/api/brands').set(auth(admin.token)).send({})).status, 400);
  assert.equal((await request(app).post('/api/brands').set(auth(user.token)).send({ name: 'Lada' })).status, 403);
  assert.equal((await request(app).post('/api/brands').send({ name: 'Lada' })).status, 401);
});

test('Az új márkával lehet hirdetést feladni', async () => {
  const brands = (await request(app).get('/api/brands')).body;
  const dacia = brands.find((b) => b.name === 'Dacia');
  const res = await request(app).post('/api/cars').set(auth(user.token))
    .send({ ...validCar, brandId: dacia.id, model: 'Duster' });
  assert.equal(res.status, 201);
  assert.equal(res.body.brand, 'Dacia');
});

test('Admin töröl egy felhasználót (204), utána 404', async () => {
  assert.equal((await request(app).delete(`/api/users/${user.user.id}`).set(auth(admin.token))).status, 204);
  assert.equal((await request(app).get(`/api/users/${user.user.id}`).set(auth(admin.token))).status, 404);
});
