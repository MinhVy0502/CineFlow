import { database } from "./common/database.js";
import { createApp } from "./app.js";
import { readAuthConfig, readConfig } from "./config/env.js";

const config = readConfig(process.env);
const authConfig = readAuthConfig(process.env);
const db = database();

createApp(config.FRONTEND_ORIGIN, { db, authConfig }).listen(
  config.PORT,
  () => {
    console.info(`CineFlow API: http://localhost:${config.PORT}/api/v1`);
  },
);
