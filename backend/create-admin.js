// Admin felhasználó létrehozása parancssorból:
//   npm run create-admin -- admin@autotrade.hu Jelszo123 "Admin"
import { authService } from './Services/auth-services.js';
import { userRepository } from './Repositories/user-repositories.js';
import { requireEmail, requirePassword, requireString } from './Utils/validators.js';

const [rawEmail, rawPassword, rawName = 'Admin'] = process.argv.slice(2);
if (!rawEmail || !rawPassword) {
  console.log('Használat: npm run create-admin -- <email> <jelszó> [név]');
  process.exit(1);
}

try {
  // Ugyanazok a szabályok, mint a regisztrációnál.
  const email = requireEmail(rawEmail);
  const password = requirePassword(rawPassword);
  const name = requireString(rawName, 'name', { min: 2, max: 100 });

  if (userRepository.findByEmailWithPassword(email)) {
    console.log('Ez az e-mail cím már foglalt.');
    process.exit(1);
  }
  const passwordHash = await authService.hashPassword(password);
  const admin = userRepository.create({ name, email, passwordHash, role: 'admin' });
  console.log('Admin létrehozva:', admin);
} catch (err) {
  console.log('Hiba:', err.message);
  process.exit(1);
}
