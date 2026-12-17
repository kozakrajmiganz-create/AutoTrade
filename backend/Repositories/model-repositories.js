import { db } from '../db.js';

export const modelRepository = {
  findAll() {
    return db.prepare(`
      SELECT m.id, m.marka_id, m.nev, m.nev AS name, b.nev AS marka_nev
      FROM modell m
      JOIN marka b ON b.id = m.marka_id
      ORDER BY b.nev ASC, m.nev ASC
    `).all();
  },

  findByBrandId(brandId) {
    return db.prepare(`
      SELECT id, marka_id, nev, nev AS name
      FROM modell
      WHERE marka_id = ?
      ORDER BY nev ASC
    `).all(brandId);
  },

  findById(id) {
    return db.prepare(`
      SELECT m.id, m.marka_id, m.nev, m.nev AS name, b.nev AS marka_nev
      FROM modell m
      JOIN marka b ON b.id = m.marka_id
      WHERE m.id = ?
    `).get(id);
  },

  findByBrandAndName(brandId, name) {
    return db.prepare(`
      SELECT id, marka_id, nev
      FROM modell
      WHERE marka_id = ? AND nev = ? COLLATE NOCASE
    `).get(brandId, name);
  },

  create(brandId, name) {
    const info = db.prepare('INSERT INTO modell (marka_id, nev) VALUES (?, ?)').run(brandId, name);
    return this.findById(info.lastInsertRowid);
  },
};
