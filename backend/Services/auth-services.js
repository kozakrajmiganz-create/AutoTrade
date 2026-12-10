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
    async login(body) {
        const email = String(body.email ?? "").trim().toLowerCase();
        const jelszo = String(body.jelszo ?? "");

        const user = userRepository.getUserByEmail(email);
        const ok = user?.jelszo_hash && (await bcrypt.compare(jelszo, user.jelszo_hash));
        if (!ok) {
            throw new HttpError(401, "Hibás email vagy jelszó");
        }

        const token = jwt.sign(
            { id: user.id, szerepkor: user.szerepkor },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );
        return { token, user: publicUser(user) };
    },

    async me(id) {
        const user = userRepository.getUserById(id);
        if (!user) {
            throw new HttpError(401, "A felhasználó nem található.");
        }
        return publicUser(user);
    },
};