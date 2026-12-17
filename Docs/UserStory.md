# AutoTrade – User Story

## Jogosultságok áttekintése

| Funkció | Látogató | Felhasználó (`user`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Regisztráció (POST) | ✅ | ❌ | ❌ |
| Bejelentkezés (POST) | ✅ | ✅ | ✅ |
| Hirdetések listázása és szűrése (GET) | ✅ | ✅ | ✅ |
| Hirdetés részleteinek megtekintése (GET) | ✅ | ✅ | ✅ |
| Márkák és modellek megtekintése (GET) | ✅ | ✅ | ✅ |
| Saját profil adatainak megtekintése (GET) | ❌ | ✅ | ✅ |
| Jelszó módosítása (PUT) | ❌ | ✅ | ✅ |
| Saját profil módosítása (PUT) | ❌ | ✅ | ✅ |
| Saját fiók törlése (DELETE) | ❌ | ✅ | ✅ |
| Új autóhirdetés feladása (POST) | ❌ | ✅ | ✅ |
| Saját hirdetés módosítása (PUT) | ❌ | ✅ | ✅ |
| Saját hirdetés törlése (DELETE) | ❌ | ✅ | ✅ |
| Hirdetés kiemelése / befizetés rögzítése (POST) | ❌ | ✅ | ✅ |
| Saját kiemelések / befizetések megtekintése (GET) | ❌ | ✅ | ✅ |
| Vételi ajánlat küldése (POST) | ❌ | ✅ | ✅ |
| Saját vételi ajánlatok megtekintése (GET) | ❌ | ✅ | ✅ |
| Hirdetésre érkezett ajánlatok megtekintése (GET) | ❌ | ✅ | ✅ |
| Ajánlat elfogadása / elutasítása / visszavonása (PATCH) | ❌ | ✅ | ✅ |
| Vásárlás rögzítése (POST) | ❌ | ✅ | ✅ |
| Saját vásárlások és eladások megtekintése (GET) | ❌ | ✅ | ✅ |
| Összes felhasználó megtekintése (GET) | ❌ | ❌ | ✅ |
| Bármely felhasználó módosítása (PUT) | ❌ | ❌ | ✅ |
| Bármely felhasználó törlése (DELETE) | ❌ | ❌ | ✅ |
| Bármely hirdetés módosítása (PUT) | ❌ | ❌ | ✅ |
| Bármely hirdetés törlése (DELETE) | ❌ | ❌ | ✅ |
| Új márka felvétele (POST) | ❌ | ❌ | ✅ |
| Új modell felvétele (POST) | ❌ | ❌ | ✅ |

---

## Látogató – profil

- A felhasználó regisztrál / POST `/api/auth/register`
- A felhasználó bejelentkezik / POST `/api/auth/login`
- A felhasználó lekérdezi és szűri az autóhirdetéseket / GET `/api/cars`
- A felhasználó megtekinti egy hirdetés részleteit / GET `/api/cars/:id`
- A felhasználó lekérdezi az autómárkákat / GET `/api/brands`
- A felhasználó lekérdezi egy márka modelljeit / GET `/api/brands/:id/models`
- A felhasználó lekérdezi az összes modellt / GET `/api/models`

---

## Felhasználó (`user`) – profil

- A felhasználó bejelentkezik / POST `/api/auth/login`
- A felhasználó lekérdezi a saját profiladatait / GET `/api/auth/me`
- A felhasználó módosítja a jelszavát / PUT `/api/auth/password`
- A felhasználó megtekinti a saját profilját / GET `/api/users/:id`
- A felhasználó módosítja a saját profiladatait / PUT `/api/users/:id`
- A felhasználó törli a saját fiókját / DELETE `/api/users/:id`
- A felhasználó lekérdezi és szűri az autóhirdetéseket / GET `/api/cars`
- A felhasználó megtekinti egy hirdetés részleteit / GET `/api/cars/:id`
- A felhasználó új autóhirdetést ad fel / POST `/api/cars`
- A felhasználó módosítja a saját hirdetését / PUT `/api/cars/:id`
- A felhasználó törli a saját hirdetését / DELETE `/api/cars/:id`
- A felhasználó kiemeli a hirdetését (befizetést rögzít) / POST `/api/topups`
- A felhasználó megtekinti a saját kiemeléseit / GET `/api/topups/my`
- A felhasználó vételi ajánlatot küld egy autóra / POST `/api/offers`
- A felhasználó megtekinti a saját ajánlatait / GET `/api/offers/my`
- A felhasználó megtekinti a saját hirdetésére érkezett ajánlatokat / GET `/api/cars/:id/offers`
- A felhasználó elfogadja, elutasítja vagy visszavonja az ajánlatot / PATCH `/api/offers/:id`
- A felhasználó vásárlást rögzít / POST `/api/purchases`
- A felhasználó megtekinti a saját vásárlásait és eladásait / GET `/api/purchases/my`

---

## Admin (`admin`) – profil

- A felhasználó bejelentkezik / POST `/api/auth/login`
- A felhasználó lekérdezi a saját profiladatait / GET `/api/auth/me`
- A felhasználó módosítja a jelszavát / PUT `/api/auth/password`
- A felhasználó megtekinti az összes felhasználót / GET `/api/users`
- A felhasználó megtekinti egy felhasználó adatait / GET `/api/users/:id`
- A felhasználó módosítja bármely felhasználó adatait és szerepkörét / PUT `/api/users/:id`
- A felhasználó töröl bármely felhasználót / DELETE `/api/users/:id`
- A felhasználó lekérdezi és szűri az autóhirdetéseket / GET `/api/cars`
- A felhasználó megtekinti egy hirdetés részleteit / GET `/api/cars/:id`
- A felhasználó új autóhirdetést ad fel / POST `/api/cars`
- A felhasználó módosít bármely hirdetést / PUT `/api/cars/:id`
- A felhasználó töröl bármely hirdetést / DELETE `/api/cars/:id`
- A felhasználó lekérdezi az autómárkákat / GET `/api/brands`
- A felhasználó új autómárkát vesz fel / POST `/api/brands`
- A felhasználó lekérdezi a modelleket / GET `/api/models`
- A felhasználó új modellt vesz fel / POST `/api/models`
- A felhasználó megtekinti bármely hirdetés ajánlatait / GET `/api/cars/:id/offers`
- A felhasználó kezeli az ajánlatokat / PATCH `/api/offers/:id`
- A felhasználó megtekinti a vásárlásokat / GET `/api/purchases/my`
