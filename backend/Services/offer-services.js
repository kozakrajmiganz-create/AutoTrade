import { HttpError } from '../Utils/HttpError.js';
import { optionalString, requireInt, requireOneOf } from '../Utils/validators.js';
import { carRepository } from '../Repositories/car-repositories.js';
import { offerRepository } from '../Repositories/offer-repositories.js';

const UPDATABLE_STATUSES = ['elfogadva', 'elutasitva', 'visszavonva'];

export const offerService = {
  async create(currentUser, body = {}) {
    const carId = requireInt(body.auto_id, 'auto_id', { min: 1 });
    const amount = requireInt(body.osszeg, 'osszeg', { min: 1, max: 1_000_000_000 });
    const message = optionalString(body.uzenet, 'uzenet', { max: 200 });

    const car = carRepository.findById(carId);
    if (!car) {
      throw new HttpError(404, 'A megadott autóhirdetés nem található.');
    }
    if (car.statusz !== 'aktiv') {
      throw new HttpError(400, 'Erre az autóra már nem lehet ajánlatot tenni (nem aktív hirdetés).');
    }
    if (car.feltolto_id === currentUser.id) {
      throw new HttpError(400, 'Saját hirdetésedre nem tehetsz vételi ajánlatot.');
    }

    return offerRepository.create({
      carId,
      userId: currentUser.id,
      amount,
      message,
    });
  },

  async listMine(currentUser) {
    return offerRepository.findByUserId(currentUser.id);
  },

  async listByCar(currentUser, rawCarId) {
    const carId = requireInt(rawCarId, 'id', { min: 1 });
    const car = carRepository.findById(carId);
    if (!car) {
      throw new HttpError(404, 'A megadott autóhirdetés nem található.');
    }
    if (currentUser.role !== 'admin' && car.feltolto_id !== currentUser.id) {
      throw new HttpError(403, 'Csak a saját hirdetésedre érkezett ajánlatokat tekintheted meg.');
    }
    return offerRepository.findByCarId(carId);
  },

  async updateStatus(currentUser, rawOfferId, body = {}) {
    const offerId = requireInt(rawOfferId, 'id', { min: 1 });
    const status = requireOneOf(body.statusz, 'statusz', UPDATABLE_STATUSES);

    const offer = offerRepository.findById(offerId);
    if (!offer) {
      throw new HttpError(404, 'Az ajánlat nem található.');
    }
    if (offer.statusz !== 'fuggoben') {
      throw new HttpError(400, 'Csak függőben lévő ajánlat státusza módosítható.');
    }

    if (status === 'visszavonva') {
      if (currentUser.role !== 'admin' && offer.felhasznalo_id !== currentUser.id) {
        throw new HttpError(403, 'Csak a saját ajánlatodat vonhatod vissza.');
      }
    } else {
      // elfogadva / elutasitva: csak a hirdetés tulajdonosa vagy admin
      if (currentUser.role !== 'admin' && offer.feltolto_id !== currentUser.id) {
        throw new HttpError(403, 'Csak az autó eladója fogadhatja el vagy utasíthatja el az ajánlatot.');
      }
    }

    return offerRepository.updateStatus(offerId, status);
  },
};
