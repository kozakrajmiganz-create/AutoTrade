// Belépési pont: "npm start" ezt futtatja.
import { app } from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  console.log(`AutoTrade API fut: http://localhost:${config.port}/api`);
});
