// MIDDLEWARE: a kérés és a controller között fut le.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../Utils/HttpError.js';
import { userRepository } from '../Repositories/user-repositories.js';

// Ellenőrzi az "Authorization: Bearer <token>" fejlécet.
// Ha érvényes, a req.user-be teszi a felhasználót, és továbbenged (next).
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');

  if (type !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Bejelentkezés szükséges.'));
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return next(new HttpError(401, 'Érvénytelen vagy lejárt token.'));
  }

  // A felhasználót az ADATBÁZISBÓL olvassuk vissza, nem csak a tokenből:
  //  - ha közben törölték a fiókot, a régi token se működjön tovább,
  //  - ha közben megváltozott a szerepköre, az azonnal érvényes legyen.
  const user = userRepository.findById(payload.id);
  if (!user) {
    return next(new HttpError(401, 'A fiók már nem létezik.'));
  }
  req.user = { id: user.id, role: user.role };
  next();
}

// Szerepkör-ellenőrzés: pl. requireRole('admin'). Mindig authenticate UTÁN kell használni.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Nincs jogosultságod ehhez a művelethez.'));
    }
    next();
  };
}
