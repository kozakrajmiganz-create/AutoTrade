// ÚTVONALAK: melyik URL + HTTP metódus melyik controller függvényt hívja,
// és milyen middleware-ek futnak előtte. A sorrend és a jogosultságok pontosan
// a Docs/UserStory.md "Jogosultságok áttekintése" táblázatát követik.
//
//   (nincs middleware)                → Látogató, Felhasználó, Admin
//   authenticate                      → Felhasználó, Admin (a service dönti el: saját vagy bármely)
//   authenticate + requireRole(admin) → csak Admin
import { Router } from 'express';
import { authenticate, requireRole } from './Middleware/auth.js';
import { authController } from './Controller/auth-controller.js';
import { userController } from './Controller/user-controller.js';
import { brandController } from './Controller/brand-controller.js';
import { modelController } from './Controller/model-controller.js';
import { carController } from './Controller/car-controller.js';
import { topupController } from './Controller/topup-controller.js';
import { offerController } from './Controller/offer-controller.js';
import { purchaseController } from './Controller/purchase-controller.js';

export const router = Router();
const adminOnly = [authenticate, requireRole('admin')];

// --- Mindenki (Látogató is) ---
router.post('/auth/register', authController.register);     // Regisztráció
router.post('/auth/login', authController.login);           // Bejelentkezés
router.get('/cars', carController.list);                    // Hirdetések lekérdezése, szűrése, keresése
router.get('/cars/:id', carController.getById);             // Hirdetés részletei
router.get('/brands', brandController.list);                // Márkák lekérdezése
router.get('/brands/:id/models', modelController.listByBrand); // Adott márka modelljei
router.get('/models', modelController.listAll);             // Összes modell lekérdezése

// --- Bejelentkezett felhasználó (Admin is) ---
router.get('/auth/me', authenticate, authController.me);                   // Saját adatok
router.put('/auth/password', authenticate, authController.changePassword); // Jelszó módosítása
router.post('/cars', authenticate, carController.create);                  // Hirdetés feladása
router.put('/cars/:id', authenticate, carController.update);               // Saját hirdetés (admin: bármely) módosítása
router.delete('/cars/:id', authenticate, carController.remove);            // Saját hirdetés (admin: bármely) törlése
router.get('/users/:id', authenticate, userController.getById);            // Saját profil (admin: bármely)
router.put('/users/:id', authenticate, userController.update);             // Saját profil (admin: bármely) módosítása
router.delete('/users/:id', authenticate, userController.remove);          // Saját fiók (admin: bármely) törlése

// --- Kiemelések (feltöltés), Ajánlatok, Vásárlások ---
router.post('/topups', authenticate, topupController.create);              // Hirdetés kiemelése
router.get('/topups/my', authenticate, topupController.listMine);          // Saját kiemelések
router.post('/offers', authenticate, offerController.create);              // Vételi ajánlat küldése
router.get('/offers/my', authenticate, offerController.listMine);          // Saját ajánlatok
router.get('/cars/:id/offers', authenticate, offerController.listByCar);   // Hirdetésre érkezett ajánlatok
router.patch('/offers/:id', authenticate, offerController.updateStatus);   // Ajánlat elfogadása / elutasítása / visszavonása
router.post('/purchases', authenticate, purchaseController.create);        // Vásárlás rögzítése
router.get('/purchases/my', authenticate, purchaseController.listMine);    // Saját vásárlások / eladások

// --- Csak Admin ---
router.get('/users', ...adminOnly, userController.list);                   // Felhasználók adatainak megtekintése
router.post('/brands', ...adminOnly, brandController.create);              // Új márka felvétele
router.post('/models', ...adminOnly, modelController.create);              // Új modell felvétele
