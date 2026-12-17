import { db } from '../db.js';

export const topupRepository = {
  createHighlight({ userId, carId, amount }) {
    const tx = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO feltoltes (felhasznalo_id, auto_id, osszeg)
        VALUES (?, ?, ?)
      `).run(userId, carId, amount);

      db.prepare('UPDATE auto SET kiemelt = 1 WHERE id = ?').run(carId);
      return this.findById(info.lastInsertRowid);
    });
    return tx();
  },

  findById(id) {
    return db.prepare(`
      SELECT f.id, f.felhasznalo_id, f.auto_id, f.osszeg, f.feltoltesi_datum,
             b.nev AS marka, m.nev AS modell
      FROM feltoltes f
      LEFT JOIN auto a ON a.id = f.auto_id
      LEFT JOIN modell m ON m.id = a.modell_id
      LEFT JOIN marka b ON b.id = m.marka_id
      WHERE f.id = ?
    `).get(id);
  },

  findByUserId(userId) {
    return db.prepare(`
      SELECT f.id, f.felhasznalo_id, f.auto_id, f.osszeg, f.feltoltesi_datum,
             b.nev AS marka, m.nev AS modell
      FROM feltoltes f
      LEFT JOIN auto a ON a.id = f.auto_id
      LEFT JOIN modell m ON m.id = a.modell_id
      LEFT JOIN marka b ON b.id = m.marka_id
      WHERE f.felhasznalo_id = ?
      ORDER BY f.feltoltesi_datum DESC, f.id DESC
    `).all(userId);
  },
};
