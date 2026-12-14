# AutoTrade API teszt – Cheatsheet

Gyorsreferencia az `api-teszt.http` fájlhoz · REST Client · 84 kérés, 15 végpont

---

## Indítás 4 lépésben

1. **Bővítmény:** Extensions (`Ctrl + Shift + X`) → „REST Client” (Huachao Mao) → Install.
2. **Szerver:** a `backend` mappában `npm run dev`. Ezt kell kiírnia: `AutoTrade API fut: http://localhost:3000/api`.
3. **Admin fiók (egyszer kell):** `node create-admin.js admin@autotrade.hu Admin1234 Admin`
4. **Futtatás:** nyisd meg az `api-teszt.http` fájlt, és minden kérés fölött kattints a **Send Request** feliratra, fentről lefelé, sorban. A válasz jobb oldalt jelenik meg; az első sorában van a státuszkód.

> **Billentyűparancs:** a kurzort a kérésbe téve `Ctrl + Alt + R` elküldi a kérést.

---

## Hogyan működik a fájl?

| Elem | Mit jelent |
| :--- | :--- |
| `###` | Új kérés kezdete. Ami utána áll ugyanabban a sorban, az a kérés leírása, benne a várt státuszkóddal (pl. `→ 403`). |
| `@base = …` | Fájlváltozó. Mindenhol `{{base}}`-ként használható, így a szerver címét egy helyen lehet átírni. |
| `# @name loginAnna` | Elnevezi a kérést, hogy a válaszát később fel lehessen használni. |
| `{{loginAnna.response.body.$.token}}` | A `loginAnna` nevű kérés válaszából kiveszi a `token` mezőt. Így kerül át magától a token és az id, nem kell semmit másolni. |
| `Authorization: Bearer {{annaToken}}` | Bejelentkezett felhasználóként küldi a kérést. Ha ez a sor hiányzik, a kérés vendégként megy. |
| `Content-Type: application/json` | Jelzi, hogy a törzs JSON. Utána egy üres sor, majd a törzs. |

> **Fontos:** egy változó csak akkor kap értéket, ha a hozzá tartozó elnevezett kérést már elküldted. Ezért kell sorban haladni.

---

## Szereplők

| Ki | E-mail | Jelszó | Szerep a tesztben |
| :--- | :--- | :--- | :--- |
| **Anna** | `anna@pelda.hu` | `Jelszo123` | fő tesztfelhasználó |
| **Béla** | `bela@pelda.hu` | `Jelszo123` | „a másik” felhasználó: az ő adatait próbálja Anna (sikertelenül) módosítani |
| **Admin** | `admin@autotrade.hu` | `Admin1234` | adminisztrátor |
| **Tomi** | `tomi@pelda.hu` | `Jelszo123` | eldobható: saját magát törli |
| **Ida** | `ida@pelda.hu` | `Jelszo123` | eldobható: az admin törli |

---

## Státuszkódok egy pillantással

| Kód | Jelentés | Mikor kapod |
| :--- | :--- | :--- |
| **200 OK** | sikerült | lekérdezés, módosítás, belépés |
| **201 Created** | létrejött | regisztráció, új hirdetés, új márka |
| **204 No Content** | sikerült, nincs válasz törzs | törlés, jelszócsere |
| **400 Bad Request** | hibás adat | rossz mező, hibás JSON, rossz szűrő |
| **401 Unauthorized** | nem tudom, ki vagy | nincs vagy rossz a token, rossz jelszó |
| **403 Forbidden** | tudom, ki vagy, de nincs jogod | más adata, admin-funkció sima felhasználóként |
| **404 Not Found** | nincs ilyen | nem létező id vagy végpont |
| **409 Conflict** | ütközés | foglalt e-mail, létező márka |
| **500 Server Error** | szerverhiba | soha nem szabad kapnod – ha mégis, az hiba a backendben |

---

## Tesztek user storyk szerint

A tesztek ugyanabban a szerkezetben, mint a user story dokumentum: szerepkörönként, azon belül storynként.  
**Jelmagyarázat:** ✔ = a műveletnek sikerülnie kell, ✘ = a rendszernek el kell utasítania.

### Látogató – profil

#### A felhasználó regisztrál / `POST /api/auth/register`
- ✔ Anna és Béla helyes adatokkal → `201` (újrafuttatáskor `409`, ez is helyes)
- ✔ `"role": "admin"` küldése → `201`, de a válaszban `role: user`
- ✘ foglalt e-mail nagybetűvel (`ANNA@pelda.hu`) → `409`
- ✘ 7 karakteres jelszó → `400`
- ✘ hibás e-mail (`nem-email`) → `400`
- ✘ 1 karakteres név → `400`

#### A felhasználó bejelentkezik / `POST /api/auth/login`
- ✔ Anna, Béla és Admin → `200`, a válaszban token
- ✘ rossz jelszó → `401`
- ✘ nem létező e-mail → `401`, ugyanazzal az üzenettel, mint a rossz jelszó
- ✘ hibás JSON → `400`

#### A felhasználó lekérdezi a hirdetéseket / `GET /api/cars`
- ✔ lista bejelentkezés nélkül → `200`, márka- és eladónévvel
- ✔ szűrés üzemanyagra (`fuel=dizel`) → `200`, csak dízel
- ✔ szűrés márkára (`brandId=1`) → `200`, csak Audi
- ✔ szűrés ártartományra (`minPrice`, `maxPrice`) → `200`
- ✔ keresés modellnévre (`q=a4`) és márkanévre (`q=bmw`) → `200`
- ✔ szűrők kombinálva → `200`
- ✘ rossz üzemanyag (`fuel=gőz`) → `400`
- ✘ nem szám ár (`minPrice=abc`) → `400`

#### A felhasználó megtekinti egy hirdetés részleteit / `GET /api/cars/:id`
- ✔ létező hirdetés → `200`
- ✘ nem létező (`99999`) → `404`
- ✘ hibás azonosító (`abc`) → `400`

#### A felhasználó lekérdezi a márkákat / `GET /api/brands`
- ✔ márkák → `200`, 10 márka ábécérendben (az admin tesztek után a Dacia is)

---

### Felhasználó – profil

#### A felhasználó megtekinti a saját adatait / `GET /api/auth/me`
- ✔ Anna tokenjével → `200`, jelszó-hash nélkül
- ✘ token nélkül → `401`
- ✘ hamis tokennel → `401`
- ✘ törölt fiók (Tomi) régi tokenjével → `401`

#### A felhasználó módosítja a jelszavát / `PUT /api/auth/password`
- ✘ rossz régi jelszóval → `401`
- ✘ túl rövid új jelszóval → `400`
- ✔ helyes adatokkal → `204`
- ✘ belépés a régi jelszóval → `401`
- ✔ belépés az új jelszóval → `200`
- ✔ jelszó visszaállítása → `204` (hogy a fájl újra futtatható legyen)

#### A felhasználó hirdetést ad fel / `POST /api/cars`
- ✔ Anna és Béla → `201`, a hirdetés a saját nevükön
- ✘ bejelentkezés nélkül → `401`
- ✘ rossz üzemanyag, nem létező márka, üres ár, 1800-as évjárat → `400`
- ✘ törölt fiók (Tomi) tokenjével → `401` (nem `500`!)

#### A felhasználó módosítja a saját hirdetését / `PUT /api/cars/:id`
- ✔ Anna a saját hirdetését → `200`, új árral
- ✘ Anna Béla hirdetését → `403`
- ✘ nem létező hirdetést → `404`

#### A felhasználó törli a saját hirdetését / `DELETE /api/cars/:id`
- ✘ Anna Béla hirdetését → `403`
- ✔ Anna a sajátját → `204`, utána a lekérése `404`

#### A felhasználó megtekinti a saját profilját / `GET /api/users/:id`
- ✔ Anna a sajátját → `200`
- ✘ Anna Béláét → `403`

#### A felhasználó módosítja a saját profilját / `PUT /api/users/:id`
- ✔ Anna a sajátját (az e-mail maradhat) → `200`
- ✘ Béla e-mail címére → `409`
- ✘ Anna Béla profilját → `403`

#### A felhasználó törli a saját fiókját / `DELETE /api/users/:id`
- ✔ Tomi a sajátját → `204`
- ✔ Tomi hirdetése is törlődik (CASCADE) → lekérése `404`
- ✘ Anna Béla fiókját → `403`

---

### Admin – profil

#### A felhasználó bejelentkezik és megtekinti a saját adatait / `POST /api/auth/login`, `GET /api/auth/me`
- ✔ admin belépés → `200`; saját adatok → `200`, `role: admin`

#### A felhasználó hirdetést ad fel / `POST /api/cars`
- ✔ admin is adhat fel hirdetést → `201`

#### A felhasználó bármely hirdetést módosít / `PUT /api/cars/:id`
- ✔ admin Béla hirdetését → `200`, a tulajdonos továbbra is Béla

#### A felhasználó bármely hirdetést töröl / `DELETE /api/cars/:id`
- ✔ admin Béla hirdetését → `204`

#### A felhasználó megtekinti a többi felhasználó adatait / `GET /api/users`
- ✔ adminként → `200`, jelszó-hash nélkül
- ✘ Annaként → `403`
- ✘ bejelentkezés nélkül → `401`

#### A felhasználó megtekinti egy felhasználó adatait / `GET /api/users/:id`
- ✔ admin Béla adatait → `200`
- ✘ nem létező felhasználó → `404`

#### A felhasználó módosítja egy felhasználó adatait / `PUT /api/users/:id`
- ✔ admin Béla adatait → `200`

#### A felhasználó töröl egy felhasználót / `DELETE /api/users/:id`
- ✔ admin Ida fiókját → `204`, utána a lekérése `404`

#### A felhasználó új márkát vesz fel / `POST /api/brands`
- ✔ Dacia → `201` (újrafuttatáskor `409`)
- ✘ dacia kisbetűvel → `409`
- ✘ üres név → `400`
- ✘ Annaként → `403`
- ✘ bejelentkezés nélkül → `401`

---

### Egyéb ellenőrzések

- ✔ szerver él: `GET /api/health` → `200`
- ✘ nem létező végpont: `GET /api/nincs-ilyen` → `404`

---

## Ha valami nem stimmel

| Tünet | Ok | Megoldás |
| :--- | :--- | :--- |
| `Connection is being rejected` / `ECONNREFUSED` | nem fut a szerver | `npm run dev` a `backend` mappában |
| Admin belépés `401` | nincs még admin, vagy más a jelszó | `node create-admin.js admin@autotrade.hu Admin1234 Admin` |
| `…is not sent yet` vagy üres `{{annaToken}}` | a változó forráskérését még nem küldted el | küldd el előbb a hozzá tartozó `# @name` kérést (pl. `loginAnna`) |
| Regisztráció `409` a második futáskor | a felhasználó már létezik | ez helyes viselkedés, a belépés ugyanúgy megy |
| Anna belépése `401` a második futáskor | félbemaradt a jelszócsere, Anna jelszava `UjJelszo123` maradt | küldd el a „Jelszó visszaállítása” kérést (a régi token még érvényes), vagy töröld a `database.sqlite`-ot és indítsd újra a szervert |
| Hirdetés módosítása `404` | az id-t adó kérést (`createAnnaCar` / `createBelaCar`) nem küldted el ebben a körben | küldd el újra a hirdetésfeladást |
| Bármi `500` | hiba a backendben | nézd meg a szerver terminálját, ott a részletes hibaüzenet |

> **Tiszta lap:** állítsd le a szervert (`Ctrl + C`), töröld a `backend\database.sqlite` fájlt, indítsd újra (`npm run dev`), és hozd létre újra az admint.

---

## Mit bizonyít a vizsgán?

- **Funkcionális lefedettség:** mind a 15 végpont és minden user story legalább egy sikeres hívással szerepel.
- **Jogosultságkezelés:** a jogosultsági táblázat minden tiltott cellájára van kérés. Vendégként `401`, sima felhasználóként `403` a válasz.
- **Bemenet-ellenőrzés:** hibás adatokra `400`, ütközésre `409` jön, és soha nem `500`.
- **Biztonság:** a jelszó-hash sosem jelenik meg a válaszokban; regisztrációval nem lehet admin jogot szerezni; a rossz e-mail és a rossz jelszó ugyanazt az üzenetet adja; a törölt fiók tokenje azonnal érvénytelen.
- **Adatintegritás:** a fiók törlésével a hirdetései is törlődnek (`ON DELETE CASCADE`).

> Az automatikus tesztek (`npm test`, 62 teszt) és a böngészős `api-teszt.html` (80 teszt) ugyanezt ellenőrzik gépi úton. A `.http` fájl a kézi, lépésenkénti bemutatáshoz való.
