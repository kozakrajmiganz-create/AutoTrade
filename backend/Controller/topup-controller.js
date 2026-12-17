import { topupService } from '../Services/topup-services.js';

export const topupController = {
  async create(req, res) {
    res.status(201).json(await topupService.create(req.user, req.body));
  },

  async listMine(req, res) {
    res.json(await topupService.listMine(req.user));
  },
};
