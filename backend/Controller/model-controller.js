import { modelService } from '../Services/model-services.js';

export const modelController = {
  async listAll(req, res) {
    res.json(await modelService.listAll());
  },

  async listByBrand(req, res) {
    res.json(await modelService.listByBrand(req.params.id));
  },

  async create(req, res) {
    res.status(201).json(await modelService.create(req.body));
  },
};
