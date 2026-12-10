-- Az adatbázis szerkezete. Minden induláskor lefut, de az
-- "IF NOT EXISTS" / "INSERT OR IGNORE" miatt nem rontja el a meglévő adatokat.

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS brands (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS cars (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand_id    INTEGER NOT NULL REFERENCES brands(id),
    model       TEXT    NOT NULL,
    year        INTEGER NOT NULL CHECK (year BETWEEN 1900 AND 2100),
    price       INTEGER NOT NULL CHECK (price >= 0),
    mileage     INTEGER NOT NULL CHECK (mileage >= 0),
    fuel        TEXT    NOT NULL CHECK (fuel IN ('benzin', 'dizel', 'hibrid', 'elektromos')),
    description TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cars_brand ON cars(brand_id);
CREATE INDEX IF NOT EXISTS idx_cars_user  ON cars(user_id);

INSERT OR IGNORE INTO brands (name) VALUES
    ('Audi'), ('BMW'), ('Ford'), ('Opel'), ('Suzuki'),
    ('Toyota'), ('Volkswagen'), ('Skoda'), ('Renault'), ('Mercedes-Benz');
