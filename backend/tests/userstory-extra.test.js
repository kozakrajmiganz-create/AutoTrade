// Új UserStory végpontok (modellek, kiemelések, ajánlatok, vásárlások) és magyar mezőnevek tesztjei.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { app, request, auth, createAdmin } from './helpers.js';

const admin = await createAdmin('admin-extra@autotrade.hu', 'Admin1234');

async function registerHu(nev, email, jelszo = 'Titok1234') {
  const res = await request(app).post('/api/auth/register').send({
    nev,
    email,
    jelszo,
    telefon: '+36301234567',
    varos: 'Budapest',
    szerepkor: 'admin', // kísérlet figyelmen kívül hagyása
  });
  return res;
}

const sellerReg = await registerHu('Kovács János Eladó', 'elado-extra@autotrade.hu');
const buyer1Reg = await registerHu('Nagy Anna Vevő', 'vevo1-extra@autotrade.hu');
const buyer2Reg = await registerHu('Szabó Péter Vevő', 'vevo2-extra@autotrade.hu');

const seller = sellerReg.body;
const buyer1 = buyer1Reg.body;
const buyer2 = buyer2Reg.body;

let newBrandId;
let newModelId;
let car1Id;
let car2Id;
let offer1Id;
let offer2Id;
let offer3Id;

test('Magyar mezőkkel regisztrálva role=user marad és profil adatok mentődnek', () => {
  assert.equal(sellerReg.status, 201);
  assert.equal(seller.user.szerepkor, 'user');
  assert.equal(seller.user.varos, 'Budapest');
  assert.equal(seller.user.jelszo_hash, undefined);
});

test('Márkák és modellek: lekérdezés, 400/404, admin felvétel és duplikáció', async () => {
  const bmwModels = await request(app).get('/api/brands/2/models');
  assert.equal(bmwModels.status, 200);
  assert.ok(bmwModels.body.some((m) => m.nev === '320d'));

  assert.equal((await request(app).get('/api/brands/abc/models')).status, 400);
  assert.equal((await request(app).get('/api/brands/99999/models')).status, 404);

  const allModels = await request(app).get('/api/models');
  assert.equal(allModels.status, 200);
  assert.ok(allModels.body.length >= 22);

  assert.equal((await request(app).post('/api/models').set(auth(seller.token)).send({ marka_id: 2, nev: 'M3' })).status, 403);
  assert.equal((await request(app).post('/api/models').send({ marka_id: 2, nev: 'M3' })).status, 401);

  const brandRes = await request(app).post('/api/brands').set(auth(admin.token)).send({ nev: 'Mazda' });
  assert.equal(brandRes.status, 201);
  newBrandId = brandRes.body.id;

  const modelRes = await request(app).post('/api/models').set(auth(admin.token)).send({ marka_id: newBrandId, nev: 'CX-5' });
  assert.equal(modelRes.status, 201);
  newModelId = modelRes.body.id;

  assert.equal((await request(app).post('/api/models').set(auth(admin.token)).send({ marka_id: newBrandId, nev: 'cx-5' })).status, 409);
  assert.equal((await request(app).post('/api/models').set(auth(admin.token)).send({ marka_id: 99999, nev: 'X' })).status, 404);
});

test('Magyar profil módosítás és admin szerepkör módosítás', async () => {
  const selfUpd = await request(app).put(`/api/users/${seller.user.id}`).set(auth(seller.token)).send({
    nev: 'Kovács János Módosított',
    varos: 'Győr',
    szerepkor: 'admin',
  });
  assert.equal(selfUpd.status, 200);
  assert.equal(selfUpd.body.varos, 'Győr');
  assert.equal(selfUpd.body.szerepkor, 'user');

  const admUpd = await request(app).put(`/api/users/${buyer2.user.id}`).set(auth(admin.token)).send({
    varos: 'Debrecen',
  });
  assert.equal(admUpd.status, 200);
  assert.equal(admUpd.body.varos, 'Debrecen');
});

test('Autóhirdetések magyar mezőkkel: létrehozás, duplikált alvázszám 409, szűrés, részleges frissítés', async () => {
  assert.equal((await request(app).post('/api/cars').set(auth(seller.token)).send({
    modell_id: 99999, uzemanyag: 'benzin', evjarat: 2020, ar: 5000000,
  })).status, 400);

  const c1 = await request(app).post('/api/cars').set(auth(seller.token)).send({
    alvazszam: 'WBA3D31050J111111',
    modell_id: 4,
    kategoria: 'sedan',
    uzemanyag: 'dizel',
    valto: 'automata',
    szin: 'fekete',
    allapot: 'megkimelt',
    evjarat: 2018,
    ar: 6490000,
    km_ora: 142000,
  });
  assert.equal(c1.status, 201);
  car1Id = c1.body.id;

  const dupVin = await request(app).post('/api/cars').set(auth(seller.token)).send({
    alvazszam: 'WBA3D31050J111111',
    modell_id: 4,
    uzemanyag: 'dizel',
    evjarat: 2019,
    ar: 7000000,
  });
  assert.equal(dupVin.status, 409);

  const c2 = await request(app).post('/api/cars').set(auth(seller.token)).send({
    alvazszam: 'JMZKF6W7A00222222',
    modell_id: newModelId,
    kategoria: 'terepjaro',
    uzemanyag: 'benzin',
    valto: 'manualis',
    evjarat: 2021,
    ar: 8900000,
  });
  assert.equal(c2.status, 201);
  car2Id = c2.body.id;

  const filtered = await request(app).get('/api/cars?category=terepjaro&transmission=manualis');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.length, 1);
  assert.equal(filtered.body[0].id, car2Id);

  const upd = await request(app).put(`/api/cars/${car1Id}`).set(auth(seller.token)).send({
    ar: 6250000,
    leiras: 'Árcsökkentés!',
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.ar, 6250000);
});

test('Kiemelések (topups): jogosultság, befizetés és előresorolás', async () => {
  assert.equal((await request(app).post('/api/topups').send({ auto_id: car1Id, osszeg: 4990 })).status, 401);
  assert.equal((await request(app).post('/api/topups').set(auth(buyer1.token)).send({ auto_id: car1Id, osszeg: 4990 })).status, 403);
  assert.equal((await request(app).post('/api/topups').set(auth(seller.token)).send({ auto_id: car1Id, osszeg: -100 })).status, 400);
  assert.equal((await request(app).post('/api/topups').set(auth(seller.token)).send({ auto_id: 99999, osszeg: 4990 })).status, 404);

  const topup = await request(app).post('/api/topups').set(auth(seller.token)).send({ auto_id: car1Id, osszeg: 4990 });
  assert.equal(topup.status, 201);

  const list = await request(app).get('/api/cars');
  assert.equal(list.body[0].id, car1Id);
  assert.equal(list.body[0].kiemelt, 1);

  const myTopups = await request(app).get('/api/topups/my').set(auth(seller.token));
  assert.equal(myTopups.status, 200);
  assert.equal(myTopups.body.length, 1);
});

test('Ajánlatok és vásárlás: versengő ajánlat elutasítása, eladott autó elrejtése és 409', async () => {
  // Saját autóra tiltott
  assert.equal((await request(app).post('/api/offers').set(auth(seller.token)).send({ auto_id: car1Id, osszeg: 6000000 })).status, 400);

  const o1 = await request(app).post('/api/offers').set(auth(buyer1.token)).send({
    auto_id: car1Id, osszeg: 5950000, uzenet: 'Utalással fizetnék',
  });
  assert.equal(o1.status, 201);
  offer1Id = o1.body.id;

  const o2 = await request(app).post('/api/offers').set(auth(buyer2.token)).send({
    auto_id: car1Id, osszeg: 5800000, uzenet: 'Készpénz',
  });
  assert.equal(o2.status, 201);
  offer2Id = o2.body.id;

  const o3 = await request(app).post('/api/offers').set(auth(buyer2.token)).send({
    auto_id: car2Id, osszeg: 8400000,
  });
  assert.equal(o3.status, 201);
  offer3Id = o3.body.id;

  // Idegen nem láthatja az autó ajánlatait
  assert.equal((await request(app).get(`/api/cars/${car2Id}/offers`).set(auth(buyer1.token))).status, 403);
  assert.equal((await request(app).get(`/api/cars/${car1Id}/offers`).set(auth(seller.token))).body.length, 2);

  // Vevő nem fogadhatja el a saját ajánlatát
  assert.equal((await request(app).patch(`/api/offers/${offer1Id}`).set(auth(buyer1.token)).send({ statusz: 'elfogadva' })).status, 403);

  // Visszavonás
  const wd = await request(app).patch(`/api/offers/${offer3Id}`).set(auth(buyer2.token)).send({ statusz: 'visszavonva' });
  assert.equal(wd.status, 200);
  assert.equal(wd.body.statusz, 'visszavonva');

  // Elfogadás
  const acc = await request(app).patch(`/api/offers/${offer1Id}`).set(auth(seller.token)).send({ statusz: 'elfogadva' });
  assert.equal(acc.status, 200);
  assert.equal(acc.body.statusz, 'elfogadva');

  // Más ajánlatával nem lehet vásárolni, saját autót sem
  assert.equal((await request(app).post('/api/purchases').set(auth(seller.token)).send({ auto_id: car1Id, fizetesmod: 'keszpenz' })).status, 400);
  assert.equal((await request(app).post('/api/purchases').set(auth(buyer2.token)).send({ ajanlat_id: offer1Id, auto_id: car1Id, fizetesmod: 'keszpenz' })).status, 400);

  // Sikeres vásárlás elfogadott ajánlattal
  const p1 = await request(app).post('/api/purchases').set(auth(buyer1.token)).send({
    ajanlat_id: offer1Id, auto_id: car1Id, fizetesmod: 'atutalas', megjegyzes: 'Rendben',
  });
  assert.equal(p1.status, 201);

  // Versengő ajánlat automatikusan elutasítva
  const b2Offers = await request(app).get('/api/offers/my').set(auth(buyer2.token));
  const compOffer = b2Offers.body.find((o) => o.id === offer2Id);
  assert.equal(compOffer.statusz, 'elutasitva');

  // Eladott autó eltűnt az aktív listából
  const activeCars = await request(app).get('/api/cars');
  assert.ok(!activeCars.body.some((c) => c.id === car1Id));

  // Újbóli vásárlás -> 409, ajánlat eladott autóra -> 400
  assert.equal((await request(app).post('/api/purchases').set(auth(buyer2.token)).send({ auto_id: car1Id, fizetesmod: 'keszpenz' })).status, 409);
  assert.equal((await request(app).post('/api/offers').set(auth(buyer2.token)).send({ auto_id: car1Id, osszeg: 6500000 })).status, 400);

  // Vásárlások/eladások listázása
  assert.equal((await request(app).get('/api/purchases/my').set(auth(buyer1.token))).body.length, 1);
  assert.equal((await request(app).get('/api/purchases/my').set(auth(seller.token))).body.length, 1);
});
