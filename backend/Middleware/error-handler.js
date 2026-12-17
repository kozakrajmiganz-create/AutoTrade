import { HttpError } from '../Utils/HttpError.js';

// Ha egyik útvonal sem illeszkedett: 404.
export function notFound(req, res) {
  res.status(404).json({ message: `Nem létező végpont: ${req.method} ${req.originalUrl}` });
}

// Központi hibakezelő. Az Express a 4 paraméteréről ismeri fel, hogy ez hibakezelő.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // 1. A saját, szándékosan dobott hibáink (Service réteg)
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  // 2. Hibás JSON a kérés törzsében
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Hibás JSON formátum.' });
  }
  // 3. Adatbázis egyediségi hiba (biztonsági háló)
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ message: 'Már létező egyedi érték az adatbázisban.' });
  }
  // 4. Túl nagy kérés (alapból 100 kB a határ)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Túl nagy a kérés törzse.' });
  }
  // 4. Minden más váratlan hiba: naplózzuk, de a részleteket nem adjuk ki a kliensnek.
  console.error(err);
  res.status(500).json({ message: 'Szerver hiba' });
}
