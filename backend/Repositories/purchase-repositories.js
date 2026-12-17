import { db } from '../db.js';

const SELECT_PURCHASES = `
  SELECT v.id, v.ajanlat_id, v.auto_id, v.vevo_id, v.fizetesmod, v.datum, v.megjegyzes,
         vevo.nev AS vevo_nev,
         a.feltolto_id AS elado_id, elado.nev AS elado_nev,
         a.ar AS vetelar, b.nev AS marka, m.nev AS modell
  FROM vasarlas v
  JOIN felhasznalo vevo ON vevo.id = v.vevo_id
  JOIN auto a ON a.id = v.auto_id
  JOIN felhasznalo elado ON elado.id = a.feltolto_id
  JOIN modell m ON m.id = a.modell_id
  JOIN marka b ON b.id = m.marka_id
`;

export const purchaseRepository = {
  createPurchase({ offerId = null, carId, buyerId, paymentMethod, note = null }) {
    const tx = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO vasarlas (ajanlat_id, auto_id, vevo_id, fizetesmod, megjegyzes)
        VALUES (?, ?, ?, ?, ?)
      `).run(offerId, carId, buyerId, paymentMethod, note);

      db.prepare("UPDATE auto SET statusz = 'eladva' WHERE id = ?").run(carId);
      db.prepare("UPDATE ajanlat SET statusz = 'elutasitva' WHERE auto_id = ? AND statusz = 'fuggoben'").run(carId);

      return this.findById(info.lastInsertRowid);
    });
    return tx();
  },

  findById(id) {
    return db.prepare(`${SELECT_PURCHASES} WHERE v.id = ?`).get(id);
  },

  findByUserId(userId) {
    return db.prepare(`
      ${SELECT_PURCHASES}
      WHERE v.vevo_id = ? OR a.feltolto_id = ?
      ORDER BY v.datum DESC, v.id DESC
    `).all(userId, userId);
  },

  findAll() {
    return db.prepare(`${SELECT_PURCHASES} ORDER BY v.datum DESC, v.id DESC`).all();
  },
};
