import { db } from '../db.js';

const SELECT_OFFERS = `
  SELECT aj.id, aj.auto_id, aj.felhasznalo_id, aj.osszeg, aj.statusz, aj.uzenet, aj.datum,
         u.nev AS vevo_nev, u.email AS vevo_email,
         a.feltolto_id, a.ar AS hirdetes_ar, a.statusz AS auto_statusz,
         b.nev AS marka, m.nev AS modell
  FROM ajanlat aj
  JOIN felhasznalo u ON u.id = aj.felhasznalo_id
  JOIN auto a ON a.id = aj.auto_id
  JOIN modell m ON m.id = a.modell_id
  JOIN marka b ON b.id = m.marka_id
`;

export const offerRepository = {
  findById(id) {
    return db.prepare(`${SELECT_OFFERS} WHERE aj.id = ?`).get(id);
  },

  findByUserId(userId) {
    return db.prepare(`${SELECT_OFFERS} WHERE aj.felhasznalo_id = ? ORDER BY aj.datum DESC, aj.id DESC`).all(userId);
  },

  findByCarId(carId) {
    return db.prepare(`${SELECT_OFFERS} WHERE aj.auto_id = ? ORDER BY aj.datum DESC, aj.id DESC`).all(carId);
  },

  create({ carId, userId, amount, message = null }) {
    const info = db.prepare(`
      INSERT INTO ajanlat (auto_id, felhasznalo_id, osszeg, uzenet)
      VALUES (?, ?, ?, ?)
    `).run(carId, userId, amount, message);
    return this.findById(info.lastInsertRowid);
  },

  updateStatus(id, status) {
    db.prepare('UPDATE ajanlat SET statusz = ? WHERE id = ?').run(status, id);
    return this.findById(id);
  },
};
