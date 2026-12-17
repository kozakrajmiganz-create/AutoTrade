// Tesztadatok betöltése a database.sqlite adatbázisba:
//   node seed.js
import { db } from './db.js';
import { authService } from './Services/auth-services.js';
import { userRepository } from './Repositories/user-repositories.js';
import { carRepository } from './Repositories/car-repositories.js';
import { topupRepository } from './Repositories/topup-repositories.js';
import { offerRepository } from './Repositories/offer-repositories.js';
import { purchaseRepository } from './Repositories/purchase-repositories.js';

async function ensureUser({ name, email, password, role = 'user', phone = null, city = null }) {
  const existing = userRepository.findByEmailWithPassword(email);
  if (existing) return existing;
  const passwordHash = await authService.hashPassword(password);
  return userRepository.create({ name, email, passwordHash, role, phone, city });
}

const admin = await ensureUser({
  name: 'Admin',
  email: 'admin@autotrade.hu',
  password: 'Admin1234',
  role: 'admin',
  phone: '+36301000000',
  city: 'Budapest',
});

const seller = await ensureUser({
  name: 'Kovács Miklós',
  email: 'mintaelado@autotrade.hu',
  password: 'Titok1234',
  role: 'user',
  phone: '+36302223344',
  city: 'Győr',
});

const buyer = await ensureUser({
  name: 'Tóth Eszter',
  email: 'mintavevo@autotrade.hu',
  password: 'Titok1234',
  role: 'user',
  phone: '+36305556677',
  city: 'Szeged',
});

const sampleCars = [
  {
    alvazszam: 'WAUZZZ8K0AA000001',
    modell_id: 1, // Audi A4
    kategoria: 'kombi',
    uzemanyag: 'dizel',
    valto: 'automata',
    szin: 'ezüst',
    allapot: 'megkimelt',
    evjarat: 2017,
    ar: 5490000,
    km_ora: 165000,
    teljesitmeny: 110,
    hengerurtartalom: 1968,
    leiras: 'Rendszeresen szervizelt, megkímélt Audi A4 Avant.',
  },
  {
    alvazszam: 'WBAKS410900000002',
    modell_id: 6, // BMW X5
    kategoria: 'terepjaro',
    uzemanyag: 'dizel',
    valto: 'automata',
    szin: 'fekete',
    allapot: 'ujszeru',
    evjarat: 2020,
    ar: 16900000,
    km_ora: 78000,
    teljesitmeny: 195,
    hengerurtartalom: 2993,
    leiras: 'Magyarországi, első tulajdonostól, M-Paket.',
  },
  {
    alvazszam: 'JTDBR32E000000003',
    modell_id: 19, // Toyota Corolla
    kategoria: 'sedan',
    uzemanyag: 'hibrid',
    valto: 'automata',
    szin: 'fehér',
    allapot: 'megkimelt',
    evjarat: 2021,
    ar: 7650000,
    km_ora: 52000,
    teljesitmeny: 90,
    hengerurtartalom: 1798,
    leiras: 'Alacsony fogyasztású hibrid, végig márkaszervizben karbantartva.',
  },
  {
    alvazszam: 'WVWZZZ1KZ00000004',
    modell_id: 21, // Volkswagen Golf
    kategoria: 'ferdehatu',
    uzemanyag: 'benzin',
    valto: 'manualis',
    szin: 'kék',
    allapot: 'normal',
    evjarat: 2016,
    ar: 3890000,
    km_ora: 134000,
    teljesitmeny: 92,
    hengerurtartalom: 1395,
    leiras: 'Friss műszakival, téli-nyári gumigarnitúrával.',
  },
];

const createdCars = [];
for (const carData of sampleCars) {
  const existing = carRepository.findByVin(carData.alvazszam);
  if (existing) {
    createdCars.push(carRepository.findById(existing.id));
  } else {
    createdCars.push(carRepository.create(seller.id, carData));
  }
}

// Kiemelés a Corolla hirdetéshez, ha még nincs feltöltés
const existingTopups = db.prepare('SELECT COUNT(*) AS c FROM feltoltes').get().c;
if (existingTopups === 0 && createdCars[2]) {
  topupRepository.createHighlight({
    userId: seller.id,
    carId: createdCars[2].id,
    amount: 4990,
  });
}

// Minta ajánlat az Audi A4-re és lezárt vásárlás a VW Golfra
const existingOffers = db.prepare('SELECT COUNT(*) AS c FROM ajanlat').get().c;
if (existingOffers === 0 && createdCars[0] && createdCars[3]) {
  offerRepository.create({
    carId: createdCars[0].id,
    userId: buyer.id,
    amount: 5200000,
    message: 'Érdekel az autó, hétvégén meg tudnám nézni.',
  });

  const acceptedOffer = offerRepository.create({
    carId: createdCars[3].id,
    userId: buyer.id,
    amount: 3750000,
    message: 'Készpénzben azonnal elvinném.',
  });
  offerRepository.updateStatus(acceptedOffer.id, 'elfogadva');

  if (createdCars[3].statusz === 'aktiv') {
    purchaseRepository.createPurchase({
      offerId: acceptedOffer.id,
      carId: createdCars[3].id,
      buyerId: buyer.id,
      paymentMethod: 'keszpenz',
      note: 'Adásvételi szerződés aláírva.',
    });
  }
}

console.log('Adatbázis tesztadatokkal feltöltve.');
console.log({
  admin: admin.email,
  felhasznalok: db.prepare('SELECT COUNT(*) AS c FROM felhasznalo').get().c,
  markak: db.prepare('SELECT COUNT(*) AS c FROM marka').get().c,
  modellek: db.prepare('SELECT COUNT(*) AS c FROM modell').get().c,
  autok: db.prepare('SELECT COUNT(*) AS c FROM auto').get().c,
  feltoltesek: db.prepare('SELECT COUNT(*) AS c FROM feltoltes').get().c,
  ajanlatok: db.prepare('SELECT COUNT(*) AS c FROM ajanlat').get().c,
  vasarlasok: db.prepare('SELECT COUNT(*) AS c FROM vasarlas').get().c,
});
