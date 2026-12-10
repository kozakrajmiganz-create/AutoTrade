// REPOSITORY réteg: csak SQL, semmi üzleti logika.
// A "?" helyőrzők (prepared statement) védenek az SQL injection ellen.
import { db } from '../db.js';

// A jelszó-hash-t SOHA nem adjuk vissza a publikus lekérdezésekben.
const PUBLIC_COLUMNS = 'id, name, email, role, created_at';

export const userRepository = {
  findAll() {
    return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY id`).all();
  },

  findById(id) {
    return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(id);
  },

  // Bejelentkezéshez kell a hash is, ezért itt minden oszlopot lekérünk.
  findByEmailWithPassword(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  create({ name, email, passwordHash, role = 'user' }) {
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(info.lastInsertRowid);
  },

  update(id, { name, email }) {
    db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, id);
    return this.findById(id);
  },

  updatePassword(id, passwordHash) {
    return db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id).changes > 0;
  },

  remove(id) {
    return db.prepare('DELETE FROM users WHERE id = ?').run(id).changes > 0;
  },
};
