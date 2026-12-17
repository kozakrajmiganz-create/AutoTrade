import { offerService } from '../Services/offer-services.js';

export const offerController = {
  async create(req, res) {
    res.status(201).json(await offerService.create(req.user, req.body));
  },

  async listMine(req, res) {
    res.json(await offerService.listMine(req.user));
  },

  async listByCar(req, res) {
    res.json(await offerService.listByCar(req.user, req.params.id));
  },

  async updateStatus(req, res) {
    res.json(await offerService.updateStatus(req.user, req.params.id, req.body));
  },
};
