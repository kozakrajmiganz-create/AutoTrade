import { HttpError } from '../Utils/HttpError.js';
import { requireInt } from '../Utils/validators.js';
import { carRepository } from '../Repositories/car-repositories.js';
import { topupRepository } from '../Repositories/topup-repositories.js';

export const topupService = {
  async create(currentUser, body = {}) {
    const carId = requireInt(body.auto_id, 'auto_id', { min: 1 });
    const amount = requireInt(body.osszeg, 'osszeg', { min: 1, max: 100_000_000 });

    const car = carRepository.findById(carId);
    if (!car) {
      throw new HttpError(404, 'A megadott autóhirdetés nem található.');
    }
    if (currentUser.role !== 'admin' && car.feltolto_id !== currentUser.id) {
      throw new HttpError(403, 'Csak a saját hirdetésedet emelheted ki.');
    }

    return topupRepository.createHighlight({
      userId: currentUser.id,
      carId,
      amount,
    });
  },

  async listMine(currentUser) {
    return topupRepository.findByUserId(currentUser.id);
  },
};
