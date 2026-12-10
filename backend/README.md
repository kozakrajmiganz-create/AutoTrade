# AutoTrade – Backend (REST API)

Használtautó-hirdetési oldal szervere. Node.js + Express 5 + SQLite, JWT alapú bejelentkezéssel, rétegzett felépítéssel és automatikus tesztekkel.

Ez a dokumentum nemcsak azt írja le, **mit** csinál a kód, hanem azt is, **miért** így van megírva, hogy a vizsgán meg tudd védeni minden döntésedet.

---

## 1. Indítás

```bash
cd backend
npm install          # függőségek telepítése (node_modules)
copy .env.example .env   # Windows; Linux/Mac: cp .env.example .env
npm run dev          # fejlesztői mód: mentéskor automatikusan újraindul
npm start            # sima indítás
npm test             # automatikus tesztek futtatása
npm run create-admin -- admin@autotrade.hu Admin1234 "Admin"   # admin felhasználó
```

A szerver a `http://localhost:3000/api` címen fut. Első indításkor létrejön a `database.sqlite` fájl a táblákkal és 10 kezdő márkával.

**Ha a régi `database.sqlite` fájlod más szerkezetű volt**, töröld vagy nevezd át, különben az új táblák nem jönnek létre helyesen (a `CREATE TABLE IF NOT EXISTS` meglévő táblát nem módosít).

---

## 2. A nagy kép: mi történik egy kérésnél?

A böngésző (frontend) HTTP kérést küld, a szerver JSON választ ad. Egy kérés így halad végig a rétegeken:

```
Frontend (script.js, fetch)
   │   POST /api/cars  + JSON + "Authorization: Bearer <token>"
   ▼
app.js          → cors(), express.json()  (általános előkészítés)
   ▼
routes.js       → melyik URL melyik függvényt hívja
   ▼
Middleware      → authenticate: be van-e jelentkezve? (req.user)
   ▼
Controller      → kiveszi az adatot a kérésből, meghívja a service-t
   ▼
Service         → szabályok: érvényes-e az adat, van-e jogosultság
   ▼
Repository      → SQL lekérdezés
   ▼
SQLite adatbázis
```

A válasz ugyanezen az úton megy vissza. Ha bárhol hiba történik (pl. a service `HttpError(403, ...)`-t dob), a kérés átugrik a **központi hibakezelőhöz**, ami a megfelelő státuszkóddal válaszol.

---

## 3. Miért rétegek? (Controller – Service – Repository)

Ez a **felelősségek szétválasztása** (separation of concerns). Minden rétegnek egyetlen dolga van:

| Réteg | Feladata | Mit NEM csinál |
|---|---|---|
| **Controller** | HTTP ↔ adat fordítás (`req`, `res`, státuszkód) | nem ellenőriz szabályokat, nem ír SQL-t |
| **Service** | üzleti logika: validálás, jogosultság, jelszó, token | nem tud a `req`/`res`-ről, nem ír SQL-t |
| **Repository** | adatbázis-műveletek (SQL) | nem dönt semmiről |

Miért jó ez?

- **Átlátható:** ha SQL hiba van, a Repositoryban keresed; ha rossz a jogosultság, a Service-ben.
- **Cserélhető:** ha SQLite helyett MySQL kellene, csak a Repository változik.
- **Tesztelhető:** a Service függvényei HTTP nélkül is meghívhatók.
- **Nincs ismétlés:** a validálás egy helyen van, akárhonnan hívják.

---

## 4. Fájlok egyenként

### `server.js` és `app.js`
Az `app.js` összerakja az Express alkalmazást, a `server.js` csak elindítja (`listen`). **Miért külön?** Mert a tesztek az `app`-ot közvetlenül használják port megnyitása nélkül, így gyorsak és nem ütköznek a futó szerverrel.

Az `app.js`-ben a sorrend számít: előbb a `cors` és `express.json`, aztán az útvonalak, és legvégül a `notFound` és az `errorHandler`. Az Express sorban halad végig a `use`-okon.

- `cors()`: a frontend (Vite, 5173-as port) és a backend (3000) más „origin”, a böngésző alapból blokkolná a kérést. A CORS fejléc engedélyezi.
- `express.json()`: a kérés JSON törzsét JavaScript objektummá alakítja (`req.body`).

### `config.js` és `.env`
A beállításokat (port, JWT titok) környezeti változóból olvassuk. **Miért?** Mert a titkos kulcs nem kerülhet a Gitre (`.env` benne van a `.gitignore`-ban), és élesben más érték kell, mint fejlesztéskor. A `.env.example` mutatja, milyen változók kellenek.

### `db.js` és `init.sql`
- Egyetlen adatbázis-kapcsolat jön létre, ezt használja minden repository.
- `foreign_keys = ON`: SQLite-ban alapból **ki van kapcsolva** az idegen kulcsok ellenőrzése, ezt be kell kapcsolni, különben nem létező felhasználóhoz is lehetne autót rögzíteni.
- Az `init.sql` minden indításkor lefut, de az `IF NOT EXISTS` és `INSERT OR IGNORE` miatt nem írja felül a meglévő adatokat.
- A **better-sqlite3** könyvtár szinkron (nem kell `await` az SQL-hez), egyszerűbb és gyorsabb, mint a régi `sqlite3` csomag.

### Adatbázis-terv

```
users (1) ────< (N) cars (N) >──── (1) brands
```

- **users**: `id`, `name`, `email` (UNIQUE), `password_hash`, `role` (`user`/`admin`), `created_at`
- **brands**: `id`, `name` (UNIQUE)
- **cars**: `id`, `user_id` → users, `brand_id` → brands, `model`, `year`, `price`, `mileage`, `fuel`, `description`, `created_at`

Miért így?
- **Normalizálás:** a márka külön táblában van, így nem írjuk le ezerszer, hogy „Volkswagen” (és nem lesz „Volkswagen” meg „VW” vegyesen).
- **CHECK megszorítások** (`price >= 0`, `fuel IN (...)`): az adatbázis maga is védi az adatot, még ha a kódban hiba is lenne.
- **ON DELETE CASCADE**: ha egy felhasználót törölnek, a hirdetései is törlődnek, nem maradnak „árva” sorok.
- **Indexek** a `brand_id`-n és `user_id`-n: gyorsabb szűrés és JOIN.
- **Jelszót nem tárolunk**, csak a hash-ét (lásd lent).

### `Repositories/`
Csak SQL. A legfontosabb szabály: **mindig `?` helyőrzőt használunk**, sosem fűzünk össze szöveget:

```js
// JÓ – prepared statement
db.prepare('SELECT * FROM users WHERE email = ?').get(email);

// ROSSZ – SQL injection! Ha email = "' OR '1'='1", mindenki adata kijön
db.prepare(`SELECT * FROM users WHERE email = '${email}'`).get();
```

A `?` esetén az adatbázis az értéket mindig adatként kezeli, sosem parancsként.

A `user-repositories.js` a publikus lekérdezésekben szándékosan **nem adja vissza a `password_hash`-t**. Csak a bejelentkezéshez használt `findByEmailWithPassword` kéri le.

A `car-repositories.js` `findAll` függvénye **dinamikusan** rakja össze a WHERE feltételt: csak azok a szűrők kerülnek bele, amelyeket a felhasználó megadott, de az értékek ekkor is `?`-en keresztül mennek. A `JOIN` miatt a válaszban a márka és az eladó neve is benne van, így a frontendnek nem kell külön kérést küldenie.

### `Services/`
Itt vannak a szabályok:

- **Validálás** (`Utils/validators.js`): kötelező mezők, hossz, szám-e, határok. **Miért a szerveren is, ha a frontend is ellenőriz?** Mert a frontend megkerülhető (Postman, böngésző konzol). A szerver sosem bízhat a kliensben.
- **Jogosultság:** autót csak a tulajdonosa vagy admin módosíthat/törölhet (`assertOwnerOrAdmin`). Felhasználói adatot csak saját maga vagy admin (`assertSelfOrAdmin`).
- **Hibák:** a service `HttpError`-t dob a megfelelő kóddal (400, 401, 403, 404, 409).

#### Jelszókezelés (bcrypt)
- Regisztrációkor `bcrypt.hash(jelszó, 10)` készít egy **egyirányú hash**-t. Ebből a jelszó nem fejthető vissza.
- A bcrypt minden hash-hez **véletlen sót (salt)** ad, így két azonos jelszónak is más a hash-e.
- A `10` a „költség”: szándékosan lassú, hogy a jelszótörés (brute force) nagyon sokáig tartson.
- Belépéskor `bcrypt.compare` hasonlítja össze a beírt jelszót a tárolt hash-sel.
- Rossz e-mailre és rossz jelszóra **ugyanaz az üzenet** megy, hogy ne lehessen kideríteni, ki van regisztrálva.

#### Bejelentkezés (JWT)
A JWT (JSON Web Token) egy aláírt „belépőkártya”:

1. Sikeres belépéskor a szerver létrehoz egy tokent: `{ id, role }` + lejárat (2 óra), **aláírva** a `JWT_SECRET` kulccsal.
2. A frontend eltárolja (pl. `localStorage`), és minden védett kérésnél elküldi: `Authorization: Bearer <token>`.
3. Az `authenticate` middleware ellenőrzi az aláírást. Ha valaki módosítaná a tokent (pl. `role: "admin"`-ra), az aláírás nem stimmelne, és 401-et kap.

**Miért JWT és nem session?** A szervernek nem kell tárolnia, ki van bejelentkezve (állapotmentes, „stateless”), ez illik a REST elvhez.

### `Controller/`
Vékony réteg: kérésből adat, service hívás, válasz. Nincs bennük `try/catch`, mert az **Express 5** az `async` függvényekből dobott hibát automatikusan továbbadja a hibakezelőnek. (Express 4-ben ehhez minden függvénybe `try/catch` kellett, ami sok ismétlődő kódot jelentett.)

### `Middleware/`
A middleware olyan függvény, ami a kérés és a controller között fut, és a `next()` hívással engedi tovább a kérést.

- `authenticate`: token ellenőrzés, majd a felhasználót **az adatbázisból is visszaolvassa** → `req.user`. Miért nem elég a token? Mert a token 2 óráig érvényes: ha közben törlik a fiókot, a régi token nem működhet tovább (különben egy törölt felhasználó „hirdetést adna fel”, és az idegen kulcs miatt 500-as hiba lenne). Ha az adminnak elveszik a jogát, az is azonnal érvényes.
- `requireRole('admin')`: csak adott szerepkör engedélyezett.
- `notFound`: nem létező végpont → 404.
- `errorHandler`: a **4 paraméteréről** (`err, req, res, next`) ismeri fel az Express, hogy hibakezelő. `HttpError` esetén a saját kódját adja vissza; váratlan hibánál 500-at, és a részleteket csak a szerver konzolra írja (a kliensnek nem adunk ki belső információt).

### `routes.js`
Itt látszik egy helyen a teljes API. Egy sor felépítése:

```js
router.put('/cars/:id', authenticate, carController.update);
//      metódus  URL     middleware   controller
```

---

## 5. API végpontok (a user storyk szerint)

A végpontok pontosan a `userstory` dokumentum profiljait követik. Három szint van:

- **nincs middleware** → mindenki (Látogató is),
- **`authenticate`** → bejelentkezett felhasználó; hogy *saját* vagy *bármely* adatot kezelhet-e, azt a Service dönti el (admin mindent, sima felhasználó csak a sajátját),
- **`authenticate` + `requireRole('admin')`** → csak admin.

Miért a Service-ben van a „saját vagy admin” döntés, és nem a route-ban? Mert ehhez tudni kell, **kié** az adat (pl. a hirdetés `user_id`-ja), ami csak adatbázis-lekérdezés után derül ki.

### Jogosultságok

| Funkció | Végpont | Látogató | Felhasználó | Admin |
|---|---|---|---|---|
| Regisztráció | `POST /api/auth/register` | ✔ | ✔ | ✔ |
| Bejelentkezés | `POST /api/auth/login` | ✔ | ✔ | ✔ |
| Hirdetések lekérdezése, szűrése, keresése | `GET /api/cars` | ✔ | ✔ | ✔ |
| Hirdetés részletei | `GET /api/cars/:id` | ✔ | ✔ | ✔ |
| Márkák lekérdezése | `GET /api/brands` | ✔ | ✔ | ✔ |
| Saját adatok | `GET /api/auth/me` | ✘ (401) | ✔ | ✔ |
| Jelszó módosítása | `PUT /api/auth/password` | ✘ (401) | ✔ | ✔ |
| Hirdetés feladása | `POST /api/cars` | ✘ (401) | ✔ | ✔ |
| Hirdetés módosítása | `PUT /api/cars/:id` | ✘ (401) | csak saját (különben 403) | bármely |
| Hirdetés törlése | `DELETE /api/cars/:id` | ✘ (401) | csak saját (különben 403) | bármely |
| Felhasználó megtekintése | `GET /api/users/:id` | ✘ (401) | csak saját (különben 403) | bármely |
| Felhasználó módosítása | `PUT /api/users/:id` | ✘ (401) | csak saját (különben 403) | bármely |
| Felhasználó törlése | `DELETE /api/users/:id` | ✘ (401) | csak saját (különben 403) | bármely |
| Felhasználók listája | `GET /api/users` | ✘ (401) | ✘ (403) | ✔ |
| Új márka felvétele | `POST /api/brands` | ✘ (401) | ✘ (403) | ✔ |

**401 vagy 403?** 401 = „nem tudom, ki vagy” (nincs vagy rossz a token). 403 = „tudom, ki vagy, de ehhez nincs jogod”.

### Végpontok részletesen

Minden hibaválasz formája: `{ "message": "magyar hibaüzenet" }`. Védett végpontnál a fejléc: `Authorization: Bearer <token>`.

#### `POST /api/auth/register` – Regisztráció
- Törzs: `{ "name", "email", "password" }`
- Szabályok: név 2–100 karakter; érvényes e-mail (kisbetűsítve tároljuk); jelszó 8–100 karakter (a szóközöket NEM vágjuk le, mert a jelszó részei lehetnek).
- Siker: **201** `{ token, user }` – a felhasználó rögtön be is van jelentkezve.
- Hibák: **400** hibás adat, **409** foglalt e-mail.
- A törzsben küldött `role` mezőt figyelmen kívül hagyjuk: regisztrációval mindig `user` jön létre. Admin csak `npm run create-admin`-nal.

#### `POST /api/auth/login` – Bejelentkezés
- Törzs: `{ "email", "password" }` → **200** `{ token, user }`
- **401** rossz e-mail VAGY rossz jelszó (ugyanaz az üzenet, hogy ne derüljön ki, létezik-e az e-mail), **400** hibás JSON / hiányzó mező.

#### `GET /api/cars` – Hirdetések lekérdezése, szűrése, keresése
- Nem kötelező szűrők (kombinálhatók): `brandId`, `fuel` (`benzin` | `dizel` | `hibrid` | `elektromos`), `minPrice`, `maxPrice`, `q` (keresés a modell- és márkanévben).
- Példa: `/api/cars?fuel=dizel&maxPrice=5000000&q=audi`
- **200** tömb, legújabb elöl; minden elemben ott a `brand` (márkanév) és a `seller` (eladó neve). Üres találat = `[]`, nem hiba.
- **400** hibás szűrő (pl. `fuel=gőz`, `minPrice=abc`).

#### `GET /api/cars/:id` – Hirdetés részletei
- **200** egy hirdetés, **404** nincs ilyen, **400** az id nem szám.

#### `GET /api/brands` – Márkák lekérdezése
- **200** márkák ábécérendben (első indításkor 10 kezdő márka).

#### `GET /api/auth/me` – Saját adatok
- **200** `{ id, name, email, role, created_at }`, **401** nincs/rossz token vagy a fiók már törölve.

#### `PUT /api/auth/password` – Jelszó módosítása
- Törzs: `{ "oldPassword", "newPassword" }` → **204** (üres válasz)
- **401** rossz régi jelszó, **400** az új jelszó 8 karakternél rövidebb.

#### `POST /api/cars` – Hirdetés feladása
- Törzs:
  ```json
  { "brandId": 1, "model": "A4", "year": 2015, "price": 4500000,
    "mileage": 180000, "fuel": "dizel", "description": "Szép állapot" }
  ```
- Szabályok: `brandId` létező márka; `model` 1–100 karakter; `year` 1900 és jövő év között; `price` 0 és 1 milliárd között (Ft); `mileage` 0 és 5 millió között (km); `fuel` a 4 érték egyike; `description` nem kötelező, max. 2000 karakter. A számok jöhetnek számként vagy számjegyekből álló szövegként (`"2015"`), de üres szöveg, `null`, tört szám nem.
- **201** a létrehozott hirdetés (a tulajdonos mindig a bejelentkezett felhasználó, a törzsből nem lehet más `user_id`-t megadni), **400** hibás adat.

#### `PUT /api/cars/:id` – Hirdetés módosítása
- Törzs: ugyanaz, mint a feladásnál (teljes csere, ezért PUT).
- **200** a módosított hirdetés, **403** nem a sajátod (és nem vagy admin), **404** nincs ilyen, **400** hibás adat.
- Ha admin módosítja, a hirdetés tulajdonosa nem változik.

#### `DELETE /api/cars/:id` – Hirdetés törlése
- **204**, **403** nem a sajátod, **404** nincs ilyen.

#### `GET /api/users/:id` – Felhasználó megtekintése
- **200** (jelszó-hash nélkül), **403** más profilja (nem admin), **404** nincs ilyen.

#### `PUT /api/users/:id` – Felhasználó módosítása
- Törzs: `{ "name", "email" }` → **200** a frissített adatok.
- **409** az e-mailt már más használja (a saját jelenlegi e-mailed megtarthatod), **403** más profilja, **400** hibás adat.

#### `DELETE /api/users/:id` – Fiók törlése
- **204**. A felhasználó összes hirdetése is törlődik (`ON DELETE CASCADE`), és a régi tokenje azonnal használhatatlan lesz (401).
- **403** más fiókja (nem admin), **404** nincs ilyen.

#### `GET /api/users` – Felhasználók listája (admin)
- **200** minden felhasználó jelszó-hash nélkül; **403** sima felhasználó, **401** vendég.

#### `POST /api/brands` – Új márka (admin)
- Törzs: `{ "name": "Dacia" }` → **201**
- **409** már létezik (kis- és nagybetűtől függetlenül: `dacia` = `Dacia`), **400** üres név, **403**/**401** nem admin.

### Státuszkódok összefoglalva

| Kód | Jelentés | Mikor |
|---|---|---|
| 200 | OK | sikeres lekérdezés/módosítás |
| 201 | Created | sikeres létrehozás |
| 204 | No Content | sikeres törlés / jelszócsere |
| 400 | Bad Request | hibás adat vagy JSON |
| 401 | Unauthorized | nincs / rossz token, rossz jelszó |
| 403 | Forbidden | be van lépve, de nincs joga |
| 404 | Not Found | nem létező erőforrás vagy végpont |
| 409 | Conflict | ütközés (foglalt e-mail, létező márka) |
| 413 | Payload Too Large | túl nagy kérés |
| 500 | Server Error | váratlan hiba (részletek csak a szerver konzolon) |

### Példa a frontendből (`script.js`)
```js
const API = 'http://localhost:3000/api';

// Egy közös függvény minden kéréshez: token, JSON, hibakezelés egy helyen.
async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API}${path}`, { method, headers, body: body && JSON.stringify(body) });
  if (res.status === 204) return null;            // törlésnél nincs törzs
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);     // a backend magyar üzenete
  return data;
}

// Használat:
const { token, user } = await api('/auth/login', { method: 'POST', body: { email, password } });
localStorage.setItem('token', token);
const cars = await api('/cars?fuel=dizel&maxPrice=5000000');
await api('/cars', { method: 'POST', body: { brandId: 1, model: 'A4', year: 2015, price: 4500000, mileage: 180000, fuel: 'dizel' } });
```

## 6. Tesztelés

`npm test` a Node beépített tesztfuttatóját (`node:test`) használja, a HTTP kérésekhez a `supertest` csomagot. **62 teszt, mind sikeres.** A tesztfájlok a user story profiljait követik, így a vizsgán egy az egyben megmutatható, hogy minden story működik:

| Fájl | Mit tesztel |
|---|---|
| `tests/latogato.test.js` | Látogató – profil: regisztráció, belépés, lista, szűrés, keresés, részletek, márkák |
| `tests/felhasznalo.test.js` | Felhasználó – profil: saját adatok, jelszócsere, hirdetés feladás/módosítás/törlés, profil, fióktörlés |
| `tests/admin.test.js` | Admin – profil: bármely hirdetés/felhasználó kezelése, felhasználók listája, új márka |
| `tests/jogosultsagok.test.js` | a jogosultsági táblázat minden ✘ cellája: vendégnek 401, sima felhasználónak 403, és utána semmi nem változott |
| `tests/validators.test.js` | egységtesztek a bemenet-ellenőrző függvényekre |

Tesztelési fogalmak, amiket érdemes ismerni:

- **Egységteszt (unit test):** egy függvényt tesztel elszigetelten (`validators.test.js`).
- **Integrációs teszt:** a teljes láncot (útvonal → middleware → controller → service → repository → adatbázis) egy valódi HTTP kéréssel.
- **Pozitív teszt:** a helyes használat működik (201, 200, 204).
- **Negatív teszt:** a hibás használatot a rendszer helyesen elutasítja (400, 401, 403, 404, 409), és **nem** okoz 500-as hibát.
- **Határérték-teszt:** pl. a jelszó 7 karakterrel hibás, 8-cal jó; az évszám 1900 még elfogadott, 1800 nem.
- **Mellékhatás-ellenőrzés:** egy tiltott módosítás után újra lekérjük az adatot, és megnézzük, hogy tényleg nem változott.

Miért memóriában futó adatbázis (`DB_FILE=:memory:`)? Minden tesztfájl üres, saját adatbázist kap, így a tesztek nem zavarják egymást és nem rontják el a valódi `database.sqlite`-ot.

Kézi teszteléshez és bemutatáshoz a `requests.http` fájl van (VS Code **REST Client** bővítmény): profilonként sorrendben tartalmazza az összes végpontot.

### Hibák, amiket a tesztek miatt találtunk és javítottunk
Ezek jó példák arra, hogy miért kell negatív teszteket írni:

1. **Üres szám mező 0-nak számított.** JavaScriptben `Number('') === 0` és `Number(null) === 0`, így `"price": ""` 0 Ft-os hirdetést hozott volna létre. Most csak valódi számot vagy számjegyekből álló szöveget fogadunk el.
2. **Törölt felhasználó régi tokenje még működött.** A token önmagában érvényes maradt, így a törölt fiók nevében „hirdetést feladva” az adatbázis idegen kulcs hibát dobott (500). Most az `authenticate` az adatbázisban is ellenőrzi a felhasználót → 401.
3. **A jelszó elejéről/végéről levágtuk a szóközöket.** Most a jelszót pontosan úgy kezeljük, ahogy beírták.
4. **Az admin-létrehozó script nem ellenőrizte a jelszót.** Most ugyanazok a szabályok vonatkoznak rá, mint a regisztrációra.

## 7. Biztonsági összefoglaló

- Jelszó csak bcrypt hash-ként tárolva, a hash sosem kerül a válaszba.
- SQL injection ellen prepared statement (`?`).
- Szerveroldali validálás minden bemenetre.
- JWT aláírással és lejárattal, titkos kulcs `.env`-ben, nem a Giten.
- Jogosultság-ellenőrzés: szerepkör (admin) és tulajdonjog.
- Belső hibarészletek nem jutnak ki a kliensnek.
- Adatbázis-szintű megszorítások (UNIQUE, CHECK, FOREIGN KEY).

---

## 8. Mappaszerkezet

```
backend/
├── Controller/        HTTP réteg
├── Services/          üzleti logika
├── Repositories/      SQL
├── Middleware/        auth, hibakezelés
├── Utils/             HttpError, validátorok
├── tests/             automatikus tesztek
├── app.js             Express alkalmazás
├── server.js          indítás
├── routes.js          útvonalak
├── db.js, init.sql    adatbázis
├── config.js, .env    beállítások
├── create-admin.js    admin létrehozása
└── requests.http      kézi tesztkérések
```
