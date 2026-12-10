// Adatbázis-kapcsolat. Az egész alkalmazás ezt az egy kapcsolatot használja.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ':memory:' esetén (tesztek) memóriában él az adatbázis, különben fájlban.
const file = config.dbFile === ':memory:' ? ':memory:' : path.resolve(__dirname, config.dbFile);

export const db = new Database(file);

// SQLite-ban az idegen kulcsok ellenőrzését külön be kell kapcsolni!
db.pragma('foreign_keys = ON');

// Táblák létrehozása az init.sql alapján.
db.exec(fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf8'));
