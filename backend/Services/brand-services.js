import { HttpError } from '../Utils/HttpError.js';
import { requireString } from '../Utils/validators.js';
import { brandRepository } from '../Repositories/brand-repositories.js';

export const brandService = {
  async list() {
    return brandRepository.findAll();
  },

  async create(body = {}) {
    const rawName = body.nev ?? body.name;
    const name = requireString(rawName, body.nev !== undefined ? 'nev' : 'name', { min: 1, max: 50 });
    if (brandRepository.findByName(name)) {
      throw new HttpError(409, 'Ez a márka már létezik.');
    }
    return brandRepository.create(name);
  },
};
