import { HttpError } from '../Utils/HttpError.js';
import {
  requireString, optionalString, requireInt, requireOneOf,
} from '../Utils/validators.js';
import { carRepository } from '../Repositories/car-repositories.js';
import { brandRepository } from '../Repositories/brand-repositories.js';
import { modelRepository } from '../Repositories/model-repositories.js';

export const FUEL_TYPES = ['benzin', 'dizel', 'elektromos', 'hibrid', 'lpg'];
export const CATEGORIES = ['szemelyauto', 'sedan', 'kombi', 'ferdehatu', 'terepjaro', 'kupe', 'egyteru', 'haszonjarmu'];
export const TRANSMISSIONS = ['manualis', 'automata', 'felautomata'];
export const CONDITIONS = ['uj', 'ujszeru', 'megkimelt', 'normal', 'serult'];
export const STATUSES = ['aktiv', 'eladva', 'inaktiv'];

function validateOptionalFields(body) {
  return {
    alvazszam: optionalString(body.alvazszam, 'alvazszam', { max: 17 }),
    kategoria: body.kategoria !== undefined
      ? requireOneOf(body.kategoria, 'kategoria', CATEGORIES)
      : 'szemelyauto',
    valto: body.valto !== undefined
      ? requireOneOf(body.valto, 'valto', TRANSMISSIONS)
      : 'manualis',
    szin: optionalString(body.szin, 'szin', { max: 20 }),
    allapot: body.allapot !== undefined
      ? requireOneOf(body.allapot, 'allapot', CONDITIONS)
      : 'megkimelt',
    teljesitmeny: (body.teljesitmeny !== undefined && body.teljesitmeny !== null && body.teljesitmeny !== '')
      ? requireInt(body.teljesitmeny, 'teljesitmeny', { min: 1, max: 5000 })
      : null,
    hengerurtartalom: (body.hengerurtartalom !== undefined && body.hengerurtartalom !== null && body.hengerurtartalom !== '')
      ? requireInt(body.hengerurtartalom, 'hengerurtartalom', { min: 0, max: 20000 })
      : null,
    kep: optionalString(body.kep, 'kep', { max: 200 }),
  };
}

function validateCreateCar(body = {}) {
  const maxYear = new Date().getFullYear() + 1;
  const usesEnglishShape = body.brandId !== undefined || body.model !== undefined;

  let brandId;
  let model;
  let modell_id;

  if (body.modell_id !== undefined) {
    modell_id = requireInt(body.modell_id, 'modell_id', { min: 1 });
    if (!modelRepository.findById(modell_id)) {
      throw new HttpError(400, 'Nem létező modell (modell_id).');
    }
  } else {
    brandId = requireInt(body.brandId, 'brandId', { min: 1 });
    model = requireString(body.model, 'model', { max: 100 });
    if (!brandRepository.findById(brandId)) {
      throw new HttpError(400, 'Nem létező márka (brandId).');
    }
  }

  const uzemanyag = requireOneOf(
    body.uzemanyag ?? body.fuel,
    body.uzemanyag !== undefined ? 'uzemanyag' : 'fuel',
    FUEL_TYPES
  );
  const evjarat = requireInt(
    body.evjarat ?? body.year,
    body.evjarat !== undefined ? 'evjarat' : 'year',
    { min: 1900, max: maxYear }
  );
  const ar = requireInt(
    body.ar ?? body.price,
    body.ar !== undefined ? 'ar' : 'price',
    { min: 1, max: 1_000_000_000 }
  );

  const rawMileage = body.km_ora ?? body.mileage;
  const km_ora = (rawMileage !== undefined || usesEnglishShape)
    ? requireInt(rawMileage, body.km_ora !== undefined ? 'km_ora' : 'mileage', { min: 0, max: 5_000_000 })
    : 0;

  const leiras = optionalString(body.leiras ?? body.description, 'leiras', { max: 2000 });
  const extras = validateOptionalFields(body);

  if (extras.alvazszam && carRepository.findByVin(extras.alvazszam)) {
    throw new HttpError(409, 'Ezzel az alvázszámmal már létezik hirdetés.');
  }

  return {
    brandId,
    model,
    modell_id,
    uzemanyag,
    evjarat,
    ar,
    km_ora,
    leiras,
    ...extras,
  };
}

function validateUpdateCar(existing, body = {}) {
  const maxYear = new Date().getFullYear() + 1;
  const usesFullEnglishUpdate = body.brandId !== undefined;

  if (usesFullEnglishUpdate) {
    const validated = validateCreateCar(body);
    return { ...validated, statusz: existing.statusz };
  }

  let modell_id = existing.modell_id;
  if (body.modell_id !== undefined) {
    modell_id = requireInt(body.modell_id, 'modell_id', { min: 1 });
    if (!modelRepository.findById(modell_id)) {
      throw new HttpError(400, 'Nem létező modell (modell_id).');
    }
  }

  const uzemanyag = (body.uzemanyag !== undefined || body.fuel !== undefined)
    ? requireOneOf(body.uzemanyag ?? body.fuel, 'uzemanyag', FUEL_TYPES)
    : existing.uzemanyag;

  const evjarat = (body.evjarat !== undefined || body.year !== undefined)
    ? requireInt(body.evjarat ?? body.year, 'evjarat', { min: 1900, max: maxYear })
    : existing.evjarat;

  const ar = (body.ar !== undefined || body.price !== undefined)
    ? requireInt(body.ar ?? body.price, 'ar', { min: 1, max: 1_000_000_000 })
    : existing.ar;

  const km_ora = (body.km_ora !== undefined || body.mileage !== undefined)
    ? requireInt(body.km_ora ?? body.mileage, 'km_ora', { min: 0, max: 5_000_000 })
    : existing.km_ora;

  const leiras = (body.leiras !== undefined || body.description !== undefined)
    ? optionalString(body.leiras ?? body.description, 'leiras', { max: 2000 })
    : existing.leiras;

  const alvazszam = body.alvazszam !== undefined
    ? optionalString(body.alvazszam, 'alvazszam', { max: 17 })
    : existing.alvazszam;

  if (alvazszam) {
    const vinOwner = carRepository.findByVin(alvazszam);
    if (vinOwner && vinOwner.id !== existing.id) {
      throw new HttpError(409, 'Ezzel az alvázszámmal már létezik hirdetés.');
    }
  }

  const kategoria = body.kategoria !== undefined
    ? requireOneOf(body.kategoria, 'kategoria', CATEGORIES)
    : existing.kategoria;

  const valto = body.valto !== undefined
    ? requireOneOf(body.valto, 'valto', TRANSMISSIONS)
    : existing.valto;

  const szin = body.szin !== undefined
    ? optionalString(body.szin, 'szin', { max: 20 })
    : existing.szin;

  const allapot = body.allapot !== undefined
    ? requireOneOf(body.allapot, 'allapot', CONDITIONS)
    : existing.allapot;

  const teljesitmeny = body.teljesitmeny !== undefined
    ? (body.teljesitmeny === null || body.teljesitmeny === '' ? null : requireInt(body.teljesitmeny, 'teljesitmeny', { min: 1, max: 5000 }))
    : existing.teljesitmeny;

  const hengerurtartalom = body.hengerurtartalom !== undefined
    ? (body.hengerurtartalom === null || body.hengerurtartalom === '' ? null : requireInt(body.hengerurtartalom, 'hengerurtartalom', { min: 0, max: 20000 }))
    : existing.hengerurtartalom;

  const kep = body.kep !== undefined
    ? optionalString(body.kep, 'kep', { max: 200 })
    : existing.kep;

  const statusz = body.statusz !== undefined
    ? requireOneOf(body.statusz, 'statusz', STATUSES)
    : existing.statusz;

  return {
    modell_id,
    alvazszam,
    kategoria,
    uzemanyag,
    valto,
    szin,
    allapot,
    evjarat,
    ar,
    km_ora,
    teljesitmeny,
    hengerurtartalom,
    leiras,
    kep,
    statusz,
  };
}

// A query string (?minPrice=...) mindig szöveg, ezért át kell alakítani.
function parseFilters(query = {}) {
  const filters = {};
  if (query.brandId)      filters.brandId      = requireInt(query.brandId, 'brandId', { min: 1 });
  if (query.minPrice)     filters.minPrice     = requireInt(query.minPrice, 'minPrice', { min: 0 });
  if (query.maxPrice)     filters.maxPrice     = requireInt(query.maxPrice, 'maxPrice', { min: 0 });
  if (query.minYear)      filters.minYear      = requireInt(query.minYear, 'minYear', { min: 1900, max: 2100 });
  if (query.maxYear)      filters.maxYear      = requireInt(query.maxYear, 'maxYear', { min: 1900, max: 2100 });
  if (query.fuel)         filters.fuel         = requireOneOf(query.fuel, 'fuel', FUEL_TYPES);
  if (query.category)     filters.category     = requireOneOf(query.category, 'category', CATEGORIES);
  if (query.transmission) filters.transmission = requireOneOf(query.transmission, 'transmission', TRANSMISSIONS);
  if (query.q)            filters.q            = String(query.q).trim();
  return filters;
}

async function getExisting(rawId) {
  const id = requireInt(rawId, 'id', { min: 1 });
  const car = carRepository.findById(id);
  if (!car) throw new HttpError(404, 'A hirdetés nem található.');
  return car;
}

function assertOwnerOrAdmin(currentUser, car) {
  if (currentUser.role !== 'admin' && car.feltolto_id !== currentUser.id) {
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
    return carRepository.create(currentUser.id, validateCreateCar(body));
  },

  async update(currentUser, rawId, body) {
    const car = await getExisting(rawId);
    assertOwnerOrAdmin(currentUser, car);
    return carRepository.update(car.id, validateUpdateCar(car, body));
  },

  async remove(currentUser, rawId) {
    const car = await getExisting(rawId);
    assertOwnerOrAdmin(currentUser, car);
    carRepository.remove(car.id);
  },
};
