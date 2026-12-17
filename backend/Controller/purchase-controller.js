import { purchaseService } from '../Services/purchase-services.js';

export const purchaseController = {
  async create(req, res) {
    res.status(201).json(await purchaseService.create(req.user, req.body));
  },

  async listMine(req, res) {
    res.json(await purchaseService.listMine(req.user));
  },
};
