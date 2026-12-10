import { db } from '../db.js';

export const brandRepository = {
  findAll() {
    return db.prepare('SELECT id, name FROM brands ORDER BY name').all();
  },

  findById(id) {
    return db.prepare('SELECT id, name FROM brands WHERE id = ?').get(id);
  },

  findByName(name) {
    return db.prepare('SELECT id, name FROM brands WHERE name = ? COLLATE NOCASE').get(name);
  },

  create(name) {
    const info = db.prepare('INSERT INTO brands (name) VALUES (?)').run(name);
    return this.findById(info.lastInsertRowid);
  },
};
