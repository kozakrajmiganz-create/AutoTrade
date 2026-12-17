import { userService } from '../Services/user-services.js';

export const userController = {
<<<<<<< HEAD
    async response(req, res) {
        console.log("eljut contr")
        const message = await userService.response();
        return res.json(message);
    },
    async response(req, res) {
        const name = req.body.name;
        const result = await userService.response(name);
        return res.json(result);
    },
    async users(req, res) {
        console.log("eljut contr")
        const result = await userService.getAllUsers();
        console.log("vissza contr")
        return res.json(result);
    }
}
=======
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
>>>>>>> d75e734116c1b07f3c47ac304e72cc448e258e92
