// Az Express alkalmazás összerakása. Külön van a server.js-től,
// hogy a tesztek elindíthassák port megnyitása nélkül.
import express from 'express';
import cors from 'cors';
import { router } from './routes.js';
import { notFound, errorHandler } from './Middleware/error-handler.js';

export const app = express();

app.use(cors());          // a frontend (Vite, másik port) is elérhesse az API-t
app.use(express.json());  // a JSON törzset req.body-ba alakítja

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', router);

app.use(notFound);        // a sorrend fontos: ezek a legvégén!
app.use(errorHandler);
