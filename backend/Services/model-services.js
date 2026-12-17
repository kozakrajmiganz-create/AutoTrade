import { HttpError } from '../Utils/HttpError.js';
import { requireInt, requireString } from '../Utils/validators.js';
import { brandRepository } from '../Repositories/brand-repositories.js';
import { modelRepository } from '../Repositories/model-repositories.js';

export const modelService = {
  async listAll() {
    return modelRepository.findAll();
  },

  async listByBrand(rawBrandId) {
    const brandId = requireInt(rawBrandId, 'id', { min: 1 });
    if (!brandRepository.findById(brandId)) {
      throw new HttpError(404, 'A márka nem található.');
    }
    return modelRepository.findByBrandId(brandId);
  },

  async create(body = {}) {
    const brandId = requireInt(body.marka_id ?? body.brandId, 'marka_id', { min: 1 });
    const rawName = body.nev ?? body.name;
    const name = requireString(rawName, 'nev', { min: 1, max: 40 });

    if (!brandRepository.findById(brandId)) {
      throw new HttpError(404, 'A megadott márka nem található.');
    }
    if (modelRepository.findByBrandAndName(brandId, name)) {
      throw new HttpError(409, 'Ez a modell már létezik ennél a márkánál.');
    }
    return modelRepository.create(brandId, name);
  },
};
