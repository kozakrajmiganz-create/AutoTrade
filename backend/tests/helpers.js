// Közös előkészítés a tesztekhez: memóriában futó, üres adatbázis.
process.env.NODE_ENV = 'test';
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = 'teszt_titok';

// Dinamikus import: így a fenti beállítások MÁR érvényesek, amikor a db.js betöltődik.
export const { app } = await import('../app.js');
export const { default: request } = await import('supertest');
const { userRepository } = await import('../Repositories/user-repositories.js');
const { authService } = await import('../Services/auth-services.js');

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export const validCar = {
  brandId: 1, model: 'A4', year: 2015, price: 4500000,
  mileage: 180000, fuel: 'dizel', description: 'Szép állapot',
};

// Regisztrál egy sima felhasználót → { token, user }
export async function registerUser(name, email, password = 'Jelszo123') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  return res.body;
}

// Admin létrehozása (ahogy a create-admin.js), majd belépés → { token, user }
export async function createAdmin(email = 'admin@pelda.hu', password = 'Admin1234') {
  const passwordHash = await authService.hashPassword(password);
  userRepository.create({ name: 'Admin', email, passwordHash, role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body;
}

export async function createCar(token, data = {}) {
  const res = await request(app).post('/api/cars').set(auth(token)).send({ ...validCar, ...data });
  return res.body;
}
