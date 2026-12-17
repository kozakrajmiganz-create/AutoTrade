import { HttpError } from '../Utils/HttpError.js';
import { requireString, optionalString, requireEmail, requireInt, requireOneOf } from '../Utils/validators.js';
import { userRepository } from '../Repositories/user-repositories.js';

<<<<<<< HEAD
    },
    async response(name) {
        const users = userRepository.getUsersByName(name);
        return { users };
    },
    async getAllUsers() {
        console.log("eljut serv")
        const users = await userRepository.getAllUsers();
        const userreturn = users.map(user => ({
            id: user.id,
            nev: user.nev
            // ide írd azokat a mezőket, amiket vissza szeretnél adni
        }));
        console.log("vissza serv");
        return userreturn;
    }
}
=======
// Jogosultság: a saját adataidat kezelheted, az adminisztrátor bárkiét.
function assertSelfOrAdmin(currentUser, targetId) {
  if (currentUser.role !== 'admin' && currentUser.id !== targetId) {
    throw new HttpError(403, 'Nincs jogosultságod ehhez a művelethez.');
  }
}

export const userService = {
  async list() {
    return userRepository.findAll();
  },

  async getById(currentUser, rawId) {
    const id = requireInt(rawId, 'id', { min: 1 });
    assertSelfOrAdmin(currentUser, id);
    const user = userRepository.findById(id);
    if (!user) throw new HttpError(404, 'A felhasználó nem található.');
    return user;
  },

  async update(currentUser, rawId, body = {}) {
    const id = requireInt(rawId, 'id', { min: 1 });
    assertSelfOrAdmin(currentUser, id);
    const existingUser = userRepository.findById(id);
    if (!existingUser) throw new HttpError(404, 'A felhasználó nem található.');

    const rawName = body.nev ?? body.name;
    const name = rawName !== undefined
      ? requireString(rawName, body.nev !== undefined ? 'nev' : 'name', { min: 2, max: 100 })
      : existingUser.nev;

    const email = body.email !== undefined
      ? requireEmail(body.email)
      : existingUser.email;

    const phone = body.telefon !== undefined
      ? optionalString(body.telefon, 'telefon', { max: 20 })
      : existingUser.telefon;

    const city = body.varos !== undefined
      ? optionalString(body.varos, 'varos', { max: 40 })
      : existingUser.varos;

    // Csak admin módosíthat szerepkört, sima user kérésében figyelmen kívül hagyjuk.
    const rawRole = body.szerepkor ?? body.role;
    const role = (currentUser.role === 'admin' && rawRole !== undefined)
      ? requireOneOf(rawRole, 'szerepkor', ['user', 'admin'])
      : existingUser.szerepkor;

    const emailOwner = userRepository.findByEmailWithPassword(email);
    if (emailOwner && emailOwner.id !== id) {
      throw new HttpError(409, 'Ez az e-mail cím már foglalt.');
    }
    return userRepository.update(id, { name, email, phone, city, role });
  },

  async remove(currentUser, rawId) {
    const id = requireInt(rawId, 'id', { min: 1 });
    assertSelfOrAdmin(currentUser, id);
    if (!userRepository.remove(id)) throw new HttpError(404, 'A felhasználó nem található.');
  },
};
>>>>>>> d75e734116c1b07f3c47ac304e72cc448e258e92
