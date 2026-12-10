import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

export function ensureAuthSchema() {
    return withDb((db) => {
        const cols = db.prepare("PRAGMA table_info(felhasznalo)").all();
        if (!cols.some((c) => c.name === "jelszo_hash")) {
            db.exec("ALTER TABLE felhasznalo ADD COLUMN jelszo_hash TEXT");
        }
        db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_felhasznalo_email ON felhasznalo(email)");
    });
}

export function getUserByEmail(email) {
    return withDb((db) => {
        return db.prepare("SELECT * FROM felhasznalo WHERE email = ?").get(email);
    });
}

export function getUserById(id) {
    return withDb((db) => {
        return db.prepare("SELECT * FROM felhasznalo WHERE id = ?").get(id);
    });
}

export function createUser({ nev, email, szerepkor, telefon, jelszoHash }) {
    return withDb((db) => {
        const result = db
            .prepare("INSERT INTO felhasznalo (nev, email, szerepkor, telefon, jelszo_hash) VALUES (?, ?, ?, ?, ?)")
            .run(nev, email, szerepkor, telefon || null, jelszoHash);
        return Number(result.lastInsertRowid);
    });
}

export function setPasswordHash(email, jelszoHash) {
    return withDb((db) => {
        return db
            .prepare("UPDATE felhasznalo SET jelszo_hash = ? WHERE email = ?")
            .run(jelszoHash, email).changes;
    });
}

export const userRepository = {
    ensureAuthSchema,
    getUserByEmail,
    getUserById,
    createUser,
    setPasswordHash
};
