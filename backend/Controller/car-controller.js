import { carService } from '../Services/car-services.js';

export const carController = {
  async list(req, res) {
    res.json(await carService.list(req.query));
  },

  async getById(req, res) {
    res.json(await carService.getById(req.params.id));
  },

  async create(req, res) {
    res.status(201).json(await carService.create(req.user, req.body));
  },

  async update(req, res) {
    res.json(await carService.update(req.user, req.params.id, req.body));
  },

  async remove(req, res) {
    await carService.remove(req.user, req.params.id);
    res.status(204).end();
  },
};
