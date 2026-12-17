import { db } from '../db.js';

export const brandRepository = {
  findAll() {
    return db.prepare('SELECT id, nev, nev AS name FROM marka ORDER BY nev ASC').all();
  },

  findById(id) {
    return db.prepare('SELECT id, nev, nev AS name FROM marka WHERE id = ?').get(id);
  },

  findByName(name) {
    return db.prepare('SELECT id, nev, nev AS name FROM marka WHERE nev = ? COLLATE NOCASE').get(name);
  },

  create(name) {
    const info = db.prepare('INSERT INTO marka (nev) VALUES (?)').run(name);
    return this.findById(info.lastInsertRowid);
  },
};
