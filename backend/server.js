import express from "express";
import cors from "cors";
import { authController, requireAuth } from "./Controller/user-controller.js";

if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = "titkos_kulcs_123";
}

const app = express();

app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());

app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    next();
});

app.post("/api/register", authController.register);
app.post("/api/login", authController.login);
app.get("/api/me", requireAuth, authController.me);

app.listen(3000, () => {
    console.log("A szerver fut a 3000-es porton");
});
