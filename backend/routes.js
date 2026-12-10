// ÚTVONALAK: melyik URL + HTTP metódus melyik controller függvényt hívja,
// és milyen middleware-ek futnak előtte. A sorrend és a jogosultságok pontosan
// a docs/userstory "Jogosultságok áttekintése" táblázatát követik.
//
//   (nincs middleware)               → Látogató, Felhasználó, Admin
//   authenticate                     → Felhasználó, Admin (a service dönti el: saját vagy bármely)
//   authenticate + requireRole(admin) → csak Admin
import { Router } from 'express';
import { authenticate, requireRole } from './Middleware/auth.js';
import { authController } from './Controller/auth-controller.js';
import { userController } from './Controller/user-controller.js';
import { brandController } from './Controller/brand-controller.js';
import { carController } from './Controller/car-controller.js';

export const router = Router();
const adminOnly = [authenticate, requireRole('admin')];

// --- Mindenki (Látogató is) ---
router.post('/auth/register', authController.register);   // Regisztráció
router.post('/auth/login', authController.login);         // Bejelentkezés
router.get('/cars', carController.list);                  // Hirdetések lekérdezése, szűrése, keresése
router.get('/cars/:id', carController.getById);           // Hirdetés részletei
router.get('/brands', brandController.list);              // Márkák lekérdezése

// --- Bejelentkezett felhasználó (Admin is) ---
router.get('/auth/me', authenticate, authController.me);                     // Saját adatok
router.put('/auth/password', authenticate, authController.changePassword);   // Jelszó módosítása
router.post('/cars', authenticate, carController.create);                    // Hirdetés feladása
router.put('/cars/:id', authenticate, carController.update);       // Saját hirdetés (admin: bármely) módosítása
router.delete('/cars/:id', authenticate, carController.remove);    // Saját hirdetés (admin: bármely) törlése
router.get('/users/:id', authenticate, userController.getById);    // Saját profil (admin: bármely)
router.put('/users/:id', authenticate, userController.update);     // Saját profil (admin: bármely) módosítása
router.delete('/users/:id', authenticate, userController.remove);  // Saját fiók (admin: bármely) törlése

// --- Csak Admin ---
router.get('/users', ...adminOnly, userController.list);           // Felhasználók adatainak megtekintése
router.post('/brands', ...adminOnly, brandController.create);      // Új márka felvétele
