// SERVICE réteg: üzleti logika (szabályok, ellenőrzések, jelszókezelés, token).
// Nem tud semmit a HTTP-ről (req/res), csak adatot kap és adatot ad vissza.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../Utils/HttpError.js';
import { requireString, requireEmail, requirePassword } from '../Utils/validators.js';
import { userRepository } from '../Repositories/user-repositories.js';

const SALT_ROUNDS = 10;

function createToken(user) {
  // A tokenbe csak azt tesszük, ami az azonosításhoz kell. Jelszót SOHA!
  return jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export const authService = {
  async register(body = {}) {
    const name = requireString(body.name, 'name', { min: 2, max: 100 });
    const email = requireEmail(body.email);
    const password = requirePassword(body.password);

    if (userRepository.findByEmailWithPassword(email)) {
      throw new HttpError(409, 'Ezzel az e-mail címmel már van regisztráció.');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = userRepository.create({ name, email, passwordHash });
    return { token: createToken(user), user };
  },

  async login(body = {}) {
    const email = requireEmail(body.email);
    const password = requirePassword(body.password, 'password', { min: 1 });

    const row = userRepository.findByEmailWithPassword(email);
    // Ugyanazt az üzenetet adjuk rossz e-mailre és rossz jelszóra is,
    // így egy támadó nem tudja kitalálni, mely e-mail címek léteznek.
    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      throw new HttpError(401, 'Hibás e-mail cím vagy jelszó.');
    }

    const { password_hash, ...user } = row; // a hash-t kivesszük a válaszból
    return { token: createToken(user), user };
  },

  async me(userId) {
    const user = userRepository.findById(userId);
    if (!user) throw new HttpError(404, 'A felhasználó nem található.');
    return user;
  },

  async changePassword(userId, body = {}) {
    const oldPassword = requirePassword(body.oldPassword, 'oldPassword', { min: 1 });
    const newPassword = requirePassword(body.newPassword, 'newPassword');

    const user = userRepository.findById(userId);
    if (!user) throw new HttpError(404, 'A felhasználó nem található.');
    const row = userRepository.findByEmailWithPassword(user.email);

    if (!(await bcrypt.compare(oldPassword, row.password_hash))) {
      throw new HttpError(401, 'A régi jelszó hibás.');
    }
    userRepository.updatePassword(userId, await bcrypt.hash(newPassword, SALT_ROUNDS));
  },

  hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
  },
};
