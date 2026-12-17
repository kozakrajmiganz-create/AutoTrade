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