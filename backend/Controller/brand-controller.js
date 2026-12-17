import { brandService } from '../Services/brand-services.js';

export const brandController = {
  async list(req, res) {
    res.json(await brandService.list());
  },

  async create(req, res) {
    res.status(201).json(await brandService.create(req.body));
  },
};
