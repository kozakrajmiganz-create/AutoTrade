import { db } from '../db.js';

// JOIN-nal a márka és a hirdető nevét is visszaadjuk, így a frontendnek
// nem kell külön lekérdezést indítania.
const SELECT_CARS = `
  SELECT c.id, c.model, c.year, c.price, c.mileage, c.fuel, c.description, c.created_at,
         c.brand_id, b.name AS brand,
         c.user_id,  u.name AS seller
  FROM cars c
  JOIN brands b ON b.id = c.brand_id
  JOIN users  u ON u.id = c.user_id
`;

export const carRepository = {
  // Szűrés: a WHERE feltételeket csak akkor tesszük bele, ha a szűrő meg van adva.
  findAll({ brandId, fuel, minPrice, maxPrice, q } = {}) {
    const where = [];
    const params = [];

    if (brandId !== undefined) { where.push('c.brand_id = ?'); params.push(brandId); }
    if (fuel !== undefined)    { where.push('c.fuel = ?');     params.push(fuel); }
    if (minPrice !== undefined){ where.push('c.price >= ?');   params.push(minPrice); }
    if (maxPrice !== undefined){ where.push('c.price <= ?');   params.push(maxPrice); }
    if (q !== undefined) {
      where.push('(c.model LIKE ? OR b.name LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    const sql = SELECT_CARS
      + (where.length ? ` WHERE ${where.join(' AND ')}` : '')
      + ' ORDER BY c.created_at DESC, c.id DESC';

    return db.prepare(sql).all(...params);
  },

  findById(id) {
    return db.prepare(`${SELECT_CARS} WHERE c.id = ?`).get(id);
  },

  create(userId, car) {
    const info = db.prepare(`
      INSERT INTO cars (user_id, brand_id, model, year, price, mileage, fuel, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, car.brandId, car.model, car.year, car.price, car.mileage, car.fuel, car.description);
    return this.findById(info.lastInsertRowid);
  },

  update(id, car) {
    db.prepare(`
      UPDATE cars
      SET brand_id = ?, model = ?, year = ?, price = ?, mileage = ?, fuel = ?, description = ?
      WHERE id = ?
    `).run(car.brandId, car.model, car.year, car.price, car.mileage, car.fuel, car.description, id);
    return this.findById(id);
  },

  remove(id) {
    return db.prepare('DELETE FROM cars WHERE id = ?').run(id).changes > 0;
  },
};
