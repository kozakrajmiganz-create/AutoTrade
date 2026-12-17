PRAGMA foreign_keys = ON;

-- ==========================================
-- 1. FELHASZNÁLÓK (users)
-- ==========================================
CREATE TABLE IF NOT EXISTS felhasznalo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nev VARCHAR(40) NOT NULL CHECK (length(trim(nev)) >= 2),
    email VARCHAR(60) NOT NULL UNIQUE COLLATE NOCASE,
    jelszo_hash TEXT NOT NULL,
    szerepkor TEXT NOT NULL DEFAULT 'user' CHECK (szerepkor IN ('user', 'admin')),
    telefon VARCHAR(20),
    varos VARCHAR(40),
    letrehozva DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. MÁRKÁK (brands)
-- ==========================================
CREATE TABLE IF NOT EXISTS marka (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nev VARCHAR(30) NOT NULL UNIQUE COLLATE NOCASE
);

-- ==========================================
-- 3. MODELLEK (models)
-- ==========================================
CREATE TABLE IF NOT EXISTS modell (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    marka_id INTEGER NOT NULL,
    nev VARCHAR(40) NOT NULL,
    UNIQUE (marka_id, nev COLLATE NOCASE),
    FOREIGN KEY (marka_id) REFERENCES marka(id) ON DELETE CASCADE
);

-- ==========================================
-- 4. AUTÓHIRDETÉSEK (cars)
-- ==========================================
CREATE TABLE IF NOT EXISTS auto (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alvazszam CHAR(17) UNIQUE,
    modell_id INTEGER NOT NULL,
    feltolto_id INTEGER NOT NULL,
    kategoria TEXT NOT NULL DEFAULT 'szemelyauto'
        CHECK (kategoria IN ('szemelyauto', 'sedan', 'kombi', 'ferdehatu', 'terepjaro', 'kupe', 'egyteru', 'haszonjarmu')),
    uzemanyag TEXT NOT NULL
        CHECK (uzemanyag IN ('benzin', 'dizel', 'elektromos', 'hibrid', 'lpg')),
    valto TEXT NOT NULL DEFAULT 'manualis'
        CHECK (valto IN ('manualis', 'automata', 'felautomata')),
    szin VARCHAR(20),
    allapot TEXT NOT NULL DEFAULT 'megkimelt'
        CHECK (allapot IN ('uj', 'ujszeru', 'megkimelt', 'normal', 'serult')),
    evjarat INTEGER NOT NULL CHECK (evjarat >= 1900 AND evjarat <= 2100),
    ar INTEGER NOT NULL CHECK (ar > 0),
    km_ora INTEGER NOT NULL DEFAULT 0 CHECK (km_ora >= 0),
    teljesitmeny INTEGER CHECK (teljesitmeny > 0),
    hengerurtartalom INTEGER CHECK (hengerurtartalom >= 0),
    leiras TEXT,
    kep VARCHAR(200),
    kiemelt INTEGER NOT NULL DEFAULT 0 CHECK (kiemelt IN (0, 1)),
    statusz TEXT NOT NULL DEFAULT 'aktiv' CHECK (statusz IN ('aktiv', 'eladva', 'inaktiv')),
    letrehozva DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (modell_id) REFERENCES modell(id) ON DELETE RESTRICT,
    FOREIGN KEY (feltolto_id) REFERENCES felhasznalo(id) ON DELETE CASCADE
);

-- ==========================================
-- 5. FELTÖLTÉSEK / KIEMELÉS BEFIZETÉSEK
-- ==========================================
CREATE TABLE IF NOT EXISTS feltoltes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    felhasznalo_id INTEGER NOT NULL,
    auto_id INTEGER,
    osszeg INTEGER NOT NULL CHECK (osszeg > 0),
    feltoltesi_datum DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalo(id) ON DELETE CASCADE,
    FOREIGN KEY (auto_id) REFERENCES auto(id) ON DELETE SET NULL
);

-- ==========================================
-- 6. VÉTELI AJÁNLATOK (offers)
-- ==========================================
CREATE TABLE IF NOT EXISTS ajanlat (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    auto_id INTEGER NOT NULL,
    felhasznalo_id INTEGER NOT NULL,
    osszeg INTEGER NOT NULL CHECK (osszeg > 0),
    statusz TEXT NOT NULL DEFAULT 'fuggoben'
        CHECK (statusz IN ('fuggoben', 'elfogadva', 'elutasitva', 'visszavonva')),
    uzenet VARCHAR(200),
    datum DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (auto_id) REFERENCES auto(id) ON DELETE CASCADE,
    FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalo(id) ON DELETE CASCADE
);

-- ==========================================
-- 7. VÁSÁRLÁSOK / ADÁSVÉTELEK (purchases)
-- ==========================================
CREATE TABLE IF NOT EXISTS vasarlas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ajanlat_id INTEGER UNIQUE,
    auto_id INTEGER NOT NULL UNIQUE,
    vevo_id INTEGER NOT NULL,
    fizetesmod TEXT NOT NULL
        CHECK (fizetesmod IN ('keszpenz', 'atutalas', 'lizing', 'bankkartya')),
    datum DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    megjegyzes VARCHAR(200),
    FOREIGN KEY (ajanlat_id) REFERENCES ajanlat(id) ON DELETE SET NULL,
    FOREIGN KEY (auto_id) REFERENCES auto(id) ON DELETE RESTRICT,
    FOREIGN KEY (vevo_id) REFERENCES felhasznalo(id) ON DELETE RESTRICT
);

-- ==========================================
-- INDEXEK A GYORS KERESÉSHEZ ÉS SZŰRÉSHEZ
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_modell_marka ON modell(marka_id);
CREATE INDEX IF NOT EXISTS idx_auto_modell ON auto(modell_id);
CREATE INDEX IF NOT EXISTS idx_auto_feltolto ON auto(feltolto_id);
CREATE INDEX IF NOT EXISTS idx_auto_szures ON auto(uzemanyag, ar, evjarat, statusz);
CREATE INDEX IF NOT EXISTS idx_ajanlat_auto ON ajanlat(auto_id);
CREATE INDEX IF NOT EXISTS idx_ajanlat_felhasznalo ON ajanlat(felhasznalo_id);

-- ==========================================
-- KEZDŐ ADATOK (10 márka ábécérendben + alapmodellek)
-- ==========================================
INSERT OR IGNORE INTO marka (id, nev) VALUES
    (1, 'Audi'),
    (2, 'BMW'),
    (3, 'Ford'),
    (4, 'Honda'),
    (5, 'Mercedes-Benz'),
    (6, 'Opel'),
    (7, 'Skoda'),
    (8, 'Suzuki'),
    (9, 'Toyota'),
    (10, 'Volkswagen');

INSERT OR IGNORE INTO modell (marka_id, nev) VALUES
    (1, 'A4'), (1, 'A6'), (1, 'Q5'),
    (2, '320d'), (2, '530d'), (2, 'X5'),
    (3, 'Focus'), (3, 'Mondeo'),
    (4, 'Civic'), (4, 'CR-V'),
    (5, 'C-Class'), (5, 'E-Class'),
    (6, 'Astra'), (6, 'Insignia'),
    (7, 'Octavia'), (7, 'Superb'),
    (8, 'Swift'), (8, 'Vitara'),
    (9, 'Corolla'), (9, 'RAV4'),
    (10, 'Golf'), (10, 'Passat');
