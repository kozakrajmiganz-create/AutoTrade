// CONTROLLER réteg: HTTP <-> Service "fordító".
// Kiveszi a kérésből (req) az adatot, meghívja a service-t, és megformálja a választ (res).
// try/catch nem kell: Express 5-ben az async függvény hibája automatikusan
// a központi hibakezelőhöz (Middleware/error-handler.js) kerül.
import { authService } from '../Services/auth-services.js';

export const authController = {
  async register(req, res) {
    const result = await authService.register(req.body);
    res.status(201).json(result); // 201 Created
  },

  async login(req, res) {
    const result = await authService.login(req.body);
    res.json(result); // 200 OK
  },

  async me(req, res) {
    res.json(await authService.me(req.user.id));
  },

  async changePassword(req, res) {
    await authService.changePassword(req.user.id, req.body);
    res.status(204).end(); // 204 No Content
  },
};
