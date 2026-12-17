import { HttpError } from '../Utils/HttpError.js';
import { optionalString, requireInt, requireOneOf } from '../Utils/validators.js';
import { carRepository } from '../Repositories/car-repositories.js';
import { offerRepository } from '../Repositories/offer-repositories.js';
import { purchaseRepository } from '../Repositories/purchase-repositories.js';

export const PAYMENT_METHODS = ['keszpenz', 'atutalas', 'lizing', 'bankkartya'];

export const purchaseService = {
  async create(currentUser, body = {}) {
    const carId = requireInt(body.auto_id, 'auto_id', { min: 1 });
    const paymentMethod = requireOneOf(body.fizetesmod, 'fizetesmod', PAYMENT_METHODS);
    const note = optionalString(body.megjegyzes, 'megjegyzes', { max: 200 });

    const car = carRepository.findById(carId);
    if (!car) {
      throw new HttpError(404, 'A megadott autóhirdetés nem található.');
    }
    if (car.statusz === 'eladva') {
      throw new HttpError(409, 'Ez az autó már eladásra került.');
    }
    if (car.statusz !== 'aktiv') {
      throw new HttpError(400, 'Ez a hirdetés jelenleg nem aktív.');
    }
    if (car.feltolto_id === currentUser.id) {
      throw new HttpError(400, 'Saját autóhirdetésedet nem vásárolhatod meg.');
    }

    let offerId = null;
    if (body.ajanlat_id !== undefined && body.ajanlat_id !== null) {
      offerId = requireInt(body.ajanlat_id, 'ajanlat_id', { min: 1 });
      const offer = offerRepository.findById(offerId);
      if (!offer) {
        throw new HttpError(404, 'A megadott ajánlat nem található.');
      }
      if (offer.auto_id !== carId) {
        throw new HttpError(400, 'Az ajánlat nem ehhez az autóhoz tartozik.');
      }
      if (offer.felhasznalo_id !== currentUser.id) {
        throw new HttpError(400, 'Csak a saját elfogadott ajánlatodat használhatod fel.');
      }
      if (offer.statusz !== 'elfogadva') {
        throw new HttpError(400, 'Csak elfogadott ajánlat alapján lehet vásárlást rögzíteni.');
      }
    }

    return purchaseRepository.createPurchase({
      offerId,
      carId,
      buyerId: currentUser.id,
      paymentMethod,
      note,
    });
  },

  async listMine(currentUser) {
    if (currentUser.role === 'admin') {
      return purchaseRepository.findAll();
    }
    return purchaseRepository.findByUserId(currentUser.id);
  },
};
