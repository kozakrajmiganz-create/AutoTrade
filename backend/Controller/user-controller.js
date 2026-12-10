import { userService } from '../Services/user-services.js';

export const userController = {
  async list(req, res) {
    res.json(await userService.list());
  },

  async getById(req, res) {
    res.json(await userService.getById(req.user, req.params.id));
  },

  async update(req, res) {
    res.json(await userService.update(req.user, req.params.id, req.body));
  },

  async remove(req, res) {
    await userService.remove(req.user, req.params.id);
    res.status(204).end();
  },
};
