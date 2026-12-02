import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
const config = readConfig(process.env);
createApp(config.FRONTEND_ORIGIN).listen(config.PORT, () => {
  console.info(`CineFlow API: http://localhost:${config.PORT}/api/v1`);
});
