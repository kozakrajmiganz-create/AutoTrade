// Belépési pont: "npm start" ezt futtatja.
import { app } from './app.js';
import { config } from './config.js';
import { authService } from './Services/auth-services.js';
import { userRepository } from './Repositories/user-repositories.js';

// Induláskor biztosítjuk az alapértelmezett admin fiókot (ha még nem létezik).
async function ensureDefaultAdmin() {
  const email = 'admin@autotrade.hu';
  if (!userRepository.findByEmailWithPassword(email)) {
    const passwordHash = await authService.hashPassword('Admin1234');
    userRepository.create({
      name: 'Admin',
      email,
      passwordHash,
      role: 'admin',
      city: 'Budapest',
    });
    console.log('Alapértelmezett admin fiók létrehozva: admin@autotrade.hu');
  }
}

await ensureDefaultAdmin();

<<<<<<< HEAD

app.get('/api/response', userController.users);



app.listen(3000, () => { console.log('A szerver fut') });
=======
app.listen(config.port, () => {
  console.log(`AutoTrade API fut: http://localhost:${config.port}/api`);
});
>>>>>>> d75e734116c1b07f3c47ac304e72cc448e258e92
