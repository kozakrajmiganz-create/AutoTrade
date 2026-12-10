import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { userRepository } from "../Repositories/user-repositories.js";

export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const publicUser = (user) => {
    const { jelszo_hash, ...rest } = user;
    return rest;
};

export const authService = {
    async register(body) {
        const nev = String(body.nev ?? "").trim();
        const email = String(body.email ?? "").trim().toLowerCase();
        const jelszo = String(body.jelszo ?? "");
        const telefon = String(body.telefon ?? "").trim();
        // Alapértelmezett szerepkör: 'vasarlo', de engedélyezzük az 'elado'-t is, ha kiválasztja
        const szerepkor = body.szerepkor === "elado" ? "elado" : "vasarlo";

        console.log(`[REGISTER] Regisztrációs kísérlet: ${email} (${nev})`);

        if (!nev || !email || !jelszo) {
            console.log(`[REGISTER HIBA] Hiányzó adatok: ${email}`);
            throw new HttpError(400, "A név, email és jelszó megadása kötelező!");
        }

        if (jelszo.length < 4) {
            throw new HttpError(400, "A jelszónak legalább 4 karakter hosszúnak kell lennie!");
        }

        const existing = userRepository.getUserByEmail(email);
        if (existing) {
            console.log(`[REGISTER HIBA] Már létező email cím: ${email}`);
            throw new HttpError(409, "Ezzel az email címmel már regisztráltak!");
        }

        const jelszoHash = await bcrypt.hash(jelszo, 10);
        const newId = userRepository.createUser({
            nev,
            email,
            szerepkor,
            telefon,
            jelszoHash
        });

        const newUser = userRepository.getUserById(newId);
        const token = jwt.sign(
            { id: newUser.id, szerepkor: newUser.szerepkor },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );

        console.log(`[REGISTER SIKER] Új felhasználó létrehozva: ${email} (ID: ${newId}, Szerepkör: ${szerepkor})`);
        return { token, user: publicUser(newUser) };
    },

    async login(body) {
        const email = String(body.email ?? "").trim().toLowerCase();
        const jelszo = String(body.jelszo ?? "");

        console.log(`[LOGIN] Bejelentkezési kísérlet: ${email}`);

        const user = userRepository.getUserByEmail(email);
        if (!user) {
            console.log(`[LOGIN HIBA] Nincs ilyen felhasználó az adatbázisban: ${email}`);
            throw new HttpError(401, "Hibás email vagy jelszó");
        }

        const ok = user?.jelszo_hash && (await bcrypt.compare(jelszo, user.jelszo_hash));
        if (!ok) {
            console.log(`[LOGIN HIBA] Hibás jelszó ehhez az emailhez: ${email}`);
            throw new HttpError(401, "Hibás email vagy jelszó");
        }

        const token = jwt.sign(
            { id: user.id, szerepkor: user.szerepkor },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );

        console.log(`[LOGIN SIKER] Sikeres bejelentkezés: ${email} (ID: ${user.id}, Szerepkör: ${user.szerepkor})`);
        return { token, user: publicUser(user) };
    },

    async me(id) {
        console.log(`[ME] Saját profil adatok lekérése (User ID: ${id})`);
        const user = userRepository.getUserById(id);
        if (!user) {
            console.log(`[ME HIBA] A felhasználó nem található (ID: ${id})`);
            throw new HttpError(401, "A felhasználó nem található.");
        }
        return publicUser(user);
    },
};
