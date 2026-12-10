import { HttpError } from '../Utils/HttpError.js';
import { requireString, requireEmail, requireInt } from '../Utils/validators.js';
import { userRepository } from '../Repositories/user-repositories.js';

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
    if (!userRepository.findById(id)) throw new HttpError(404, 'A felhasználó nem található.');

    const name = requireString(body.name, 'name', { min: 2, max: 100 });
    const email = requireEmail(body.email);

    const existing = userRepository.findByEmailWithPassword(email);
    if (existing && existing.id !== id) {
      throw new HttpError(409, 'Ez az e-mail cím már foglalt.');
    }
    return userRepository.update(id, { name, email });
  },

  async remove(currentUser, rawId) {
    const id = requireInt(rawId, 'id', { min: 1 });
    assertSelfOrAdmin(currentUser, id);
    if (!userRepository.remove(id)) throw new HttpError(404, 'A felhasználó nem található.');
  },
};
