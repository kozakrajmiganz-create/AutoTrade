<<<<<<< HEAD
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "../database.sqlite");

function withDb(callback) {
    const db = new DatabaseSync(dbPath);
    try {
        return callback(db);
    } finally {
        db.close();
    }
}

export const userRepository = {
    getUserById(id) {
        return withDb((db) =>
            db.prepare("SELECT * FROM felhasznalo WHERE id = ?").get(id)
        );
    },

    getUsersByName(name) {
        return withDb((db) =>
            db.prepare("SELECT * FROM felhasznalo WHERE nev LIKE ?").all(`%${name}%`)
        );
    },

    getAllUsers() {
        console.log("eljut repo");
        const users = withDb((db) =>
            db.prepare("SELECT * FROM felhasznalo").all()
        );
        console.log("vissza repo");
        return users;
    },
};
=======
// REPOSITORY réteg: csak SQL, semmi üzleti logika.
// A "?" helyőrzők (prepared statement) védenek az SQL injection ellen.
import { db } from '../db.js';

// A jelszó-hash-t SOHA nem adjuk vissza a publikus lekérdezésekben.
const PUBLIC_COLUMNS = `
  id, nev, nev AS name, email, szerepkor, szerepkor AS role,
  telefon, varos, letrehozva, letrehozva AS created_at
`;

export const userRepository = {
  findAll() {
    return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM felhasznalo ORDER BY id`).all();
  },

  findById(id) {
    return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM felhasznalo WHERE id = ?`).get(id);
  },

  // Bejelentkezéshez kell a hash is, ezért itt minden oszlopot lekérünk.
  findByEmailWithPassword(email) {
    return db.prepare(`
      SELECT id, nev, nev AS name, email, jelszo_hash, jelszo_hash AS password_hash,
             szerepkor, szerepkor AS role, telefon, varos, letrehozva, letrehozva AS created_at
      FROM felhasznalo
      WHERE email = ?
    `).get(email);
  },

  create({ name, email, passwordHash, role = 'user', phone = null, city = null }) {
    const info = db
      .prepare('INSERT INTO felhasznalo (nev, email, jelszo_hash, szerepkor, telefon, varos) VALUES (?, ?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, role, phone, city);
    return this.findById(info.lastInsertRowid);
  },

  update(id, { name, email, phone, city, role }) {
    db.prepare(`
      UPDATE felhasznalo
      SET nev = ?, email = ?, telefon = ?, varos = ?, szerepkor = ?
      WHERE id = ?
    `).run(name, email, phone, city, role, id);
    return this.findById(id);
  },

  updatePassword(id, passwordHash) {
    return db.prepare('UPDATE felhasznalo SET jelszo_hash = ? WHERE id = ?').run(passwordHash, id).changes > 0;
  },

  remove(id) {
    return db.prepare('DELETE FROM felhasznalo WHERE id = ?').run(id).changes > 0;
  },
};
>>>>>>> d75e734116c1b07f3c47ac304e72cc448e258e92
