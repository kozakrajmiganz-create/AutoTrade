// Egy helyen olvassuk be a beállításokat (környezeti változók, .env fájl).
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

export const config = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'fejlesztoi_titok_NE_hasznald_elesben',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbFile: process.env.DB_FILE || 'database.sqlite',
};

if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'test') {
  console.warn('[FIGYELEM] Nincs JWT_SECRET beállítva, a fejlesztői alapértéket használom.');
}
