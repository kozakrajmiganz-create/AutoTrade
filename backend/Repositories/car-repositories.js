import { db } from '../db.js';

// JOIN-nal a márka, a modell és a hirdető nevét is visszaadjuk, így a frontendnek
// nem kell külön lekérdezést indítania.
const SELECT_CARS = `
  SELECT a.id, a.alvazszam, a.modell_id,
         m.nev AS modell, m.nev AS model,
         m.marka_id, m.marka_id AS brand_id,
         b.nev AS marka, b.nev AS brand,
         a.feltolto_id, a.feltolto_id AS user_id,
         u.nev AS elado, u.nev AS seller,
         a.kategoria, a.uzemanyag, a.uzemanyag AS fuel,
         a.valto, a.szin, a.allapot,
         a.evjarat, a.evjarat AS year,
         a.ar, a.ar AS price,
         a.km_ora, a.km_ora AS mileage,
         a.teljesitmeny, a.hengerurtartalom,
         a.leiras, a.leiras AS description,
         a.kep, a.kiemelt, a.statusz,
         a.letrehozva, a.letrehozva AS created_at
  FROM auto a
  JOIN modell m ON m.id = a.modell_id
  JOIN marka b ON b.id = m.marka_id
  JOIN felhasznalo u ON u.id = a.feltolto_id
`;

function resolveModelId(brandId, modelName) {
  const existing = db
    .prepare('SELECT id FROM modell WHERE marka_id = ? AND nev = ? COLLATE NOCASE')
    .get(brandId, modelName);
  if (existing) return existing.id;
  const info = db
    .prepare('INSERT INTO modell (marka_id, nev) VALUES (?, ?)')
    .run(brandId, modelName);
  return info.lastInsertRowid;
}

export const carRepository = {
  // Szűrés: csak az aktív hirdetések látszanak a listában, a kiemeltek elöl.
  findAll({ brandId, fuel, minPrice, maxPrice, minYear, maxYear, category, transmission, q } = {}) {
    const where = ["a.statusz = 'aktiv'"];
    const params = [];

    if (brandId !== undefined)      { where.push('m.marka_id = ?');  params.push(brandId); }
    if (fuel !== undefined)         { where.push('a.uzemanyag = ?'); params.push(fuel); }
    if (minPrice !== undefined)     { where.push('a.ar >= ?');       params.push(minPrice); }
    if (maxPrice !== undefined)     { where.push('a.ar <= ?');       params.push(maxPrice); }
    if (minYear !== undefined)      { where.push('a.evjarat >= ?');  params.push(minYear); }
    if (maxYear !== undefined)      { where.push('a.evjarat <= ?');  params.push(maxYear); }
    if (category !== undefined)     { where.push('a.kategoria = ?'); params.push(category); }
    if (transmission !== undefined) { where.push('a.valto = ?');     params.push(transmission); }
    if (q !== undefined) {
      where.push('(m.nev LIKE ? OR b.nev LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    const sql = `${SELECT_CARS} WHERE ${where.join(' AND ')} ORDER BY a.kiemelt DESC, a.letrehozva DESC, a.id DESC`;
    return db.prepare(sql).all(...params);
  },

  findById(id) {
    return db.prepare(`${SELECT_CARS} WHERE a.id = ?`).get(id);
  },

  findByVin(vin) {
    return db.prepare('SELECT id FROM auto WHERE alvazszam = ?').get(vin);
  },

  create(userId, car) {
    const modelId = car.modell_id ?? resolveModelId(car.brandId, car.model);
    const info = db.prepare(`
      INSERT INTO auto (
        alvazszam, modell_id, feltolto_id, kategoria, uzemanyag, valto,
        szin, allapot, evjarat, ar, km_ora, teljesitmeny, hengerurtartalom,
        leiras, kep
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      car.alvazszam ?? null,
      modelId,
      userId,
      car.kategoria ?? 'szemelyauto',
      car.uzemanyag,
      car.valto ?? 'manualis',
      car.szin ?? null,
      car.allapot ?? 'megkimelt',
      car.evjarat,
      car.ar,
      car.km_ora ?? 0,
      car.teljesitmeny ?? null,
      car.hengerurtartalom ?? null,
      car.leiras ?? null,
      car.kep ?? null
    );
    return this.findById(info.lastInsertRowid);
  },

  update(id, car) {
    const modelId = car.modell_id ?? resolveModelId(car.brandId, car.model);
    db.prepare(`
      UPDATE auto
      SET alvazszam = ?, modell_id = ?, kategoria = ?, uzemanyag = ?, valto = ?,
          szin = ?, allapot = ?, evjarat = ?, ar = ?, km_ora = ?,
          teljesitmeny = ?, hengerurtartalom = ?, leiras = ?, kep = ?, statusz = ?
      WHERE id = ?
    `).run(
      car.alvazszam ?? null,
      modelId,
      car.kategoria,
      car.uzemanyag,
      car.valto,
      car.szin ?? null,
      car.allapot,
      car.evjarat,
      car.ar,
      car.km_ora,
      car.teljesitmeny ?? null,
      car.hengerurtartalom ?? null,
      car.leiras ?? null,
      car.kep ?? null,
      car.statusz,
      id
    );
    return this.findById(id);
  },

  remove(id) {
    return db.prepare('DELETE FROM auto WHERE id = ?').run(id).changes > 0;
  },
};
