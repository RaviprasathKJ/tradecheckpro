import { createServer } from "./server.js";
import { env } from "./env.js";
import { logger } from "./logger.js";

const app = createServer();

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "API server listening");
});
