import bcrypt from "bcryptjs";
import { userRepository } from "./Repositories/user-repositories.js";

const [email, jelszo] = process.argv.slice(2);
if (!email || !jelszo || jelszo.length < 8) {
    console.log("Használat: node set-password.js <email> <jelszo (min. 8 karakter)>");
    process.exit(1);
}

userRepository.ensureAuthSchema();
const changes = userRepository.setPasswordHash(
    email.trim().toLowerCase(),
    await bcrypt.hash(jelszo, 10)
);
console.log(changes ? "Jelszó beállítva." : "Nincs ilyen email című felhasználó.");