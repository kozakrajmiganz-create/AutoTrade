import express from "express";
import cors from "cors";
import path from 'node:path';
import { userController } from './Controller/user-controller.js';

const app = express();
app.use(cors({
    origin: true, credentials: true
}))

app.use(express.json());


app.get('/api/response', userController.users);



app.listen(3000, () => { console.log('A szerver fut') });