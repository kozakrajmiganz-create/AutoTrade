import { HttpError } from '../Utils/HttpError.js';
import {
  requireString, optionalString, requireInt, requireOneOf,
} from '../Utils/validators.js';
import { carRepository } from '../Repositories/car-repositories.js';
import { brandRepository } from '../Repositories/brand-repositories.js';

export const FUEL_TYPES = ['benzin', 'dizel', 'hibrid', 'elektromos'];

// Egy hirdetés adatainak ellenőrzése (létrehozásnál és módosításnál is ez fut).
function validateCar(body = {}) {
  const car = {
    brandId: requireInt(body.brandId, 'brandId', { min: 1 }),
    model: requireString(body.model, 'model', { max: 100 }),
    year: requireInt(body.year, 'year', { min: 1900, max: new Date().getFullYear() + 1 }),
    price: requireInt(body.price, 'price', { min: 0, max: 1_000_000_000 }),
    mileage: requireInt(body.mileage, 'mileage', { min: 0, max: 5_000_000 }),
    fuel: requireOneOf(body.fuel, 'fuel', FUEL_TYPES),
    description: optionalString(body.description, 'description', { max: 2000 }),
  };
  if (!brandRepository.findById(car.brandId)) {
    throw new HttpError(400, 'Nem létező márka (brandId).');
  }
  return car;
}

// A query string (?minPrice=...) mindig szöveg, ezért át kell alakítani.
function parseFilters(query = {}) {
  const filters = {};
  if (query.brandId)  filters.brandId  = requireInt(query.brandId, 'brandId', { min: 1 });
  if (query.minPrice) filters.minPrice = requireInt(query.minPrice, 'minPrice', { min: 0 });
  if (query.maxPrice) filters.maxPrice = requireInt(query.maxPrice, 'maxPrice', { min: 0 });
  if (query.fuel)     filters.fuel     = requireOneOf(query.fuel, 'fuel', FUEL_TYPES);
  if (query.q)        filters.q        = String(query.q).trim();
  return filters;
}

async function getExisting(rawId) {
  const id = requireInt(rawId, 'id', { min: 1 });
  const car = carRepository.findById(id);
  if (!car) throw new HttpError(404, 'A hirdetés nem található.');
  return car;
}

function assertOwnerOrAdmin(currentUser, car) {
  if (currentUser.role !== 'admin' && car.user_id !== currentUser.id) {
    throw new HttpError(403, 'Csak a saját hirdetésedet módosíthatod vagy törölheted.');
  }
}

export const carService = {
  async list(query) {
    return carRepository.findAll(parseFilters(query));
  },

  async getById(rawId) {
    return getExisting(rawId);
  },

  async create(currentUser, body) {
    return carRepository.create(currentUser.id, validateCar(body));
  },

  async update(currentUser, rawId, body) {
    const car = await getExisting(rawId);
    assertOwnerOrAdmin(currentUser, car);
    return carRepository.update(car.id, validateCar(body));
  },

  async remove(currentUser, rawId) {
    const car = await getExisting(rawId);
    assertOwnerOrAdmin(currentUser, car);
    carRepository.remove(car.id);
  },
};
