import jwt from "jsonwebtoken";
import { authService, HttpError } from "../Services/user-services.js";

export function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: "Hiányzó token" });
    }

    try {
        const secret = process.env.JWT_SECRET || "titkos_kulcs_123";
        req.user = jwt.verify(token, secret);
        next();
    } catch {
        return res.status(401).json({ message: "Érvénytelen vagy lejárt token" });
    }
}

export const authController = {
    async register(req, res) {
        try {
            const result = await authService.register(req.body);
            return res.status(201).json(result);
        } catch (err) {
            if (err instanceof HttpError) {
                return res.status(err.status).json({ message: err.message });
            }
            console.error(err);
            return res.status(500).json({ message: "Szerver hiba" });
        }
    },

    async login(req, res) {
        try {
            const result = await authService.login(req.body);
            return res.json(result);
        } catch (err) {
            if (err instanceof HttpError) {
                return res.status(err.status).json({ message: err.message });
            }
            console.error(err);
            return res.status(500).json({ message: "Szerver hiba" });
        }
    },

    async me(req, res) {
        try {
            const user = await authService.me(req.user.id);
            return res.json(user);
        } catch (err) {
            if (err instanceof HttpError) {
                return res.status(err.status).json({ message: err.message });
            }
            console.error(err);
            return res.status(500).json({ message: "Szerver hiba" });
        }
    }
};
