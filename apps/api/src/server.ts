import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./env.js";
import { logger } from "./logger.js";
import { ensureStorageDirs } from "./storage.js";
import { uploadsRouter } from "./routes/uploads.js";
import { runsRouter } from "./routes/runs.js";
import { aiRouter } from "./routes/ai.js";

export function createServer() {
  ensureStorageDirs();

  const app = express();

  app.use(helmet());
  app.use(cors({ origin: "*", credentials: true }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 200,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "5mb" }));

  app.use("/api/uploads", uploadsRouter);
  app.use("/api/runs", runsRouter);
  app.use("/api", aiRouter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", env: env.NODE_ENV });
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      logger.error({ err }, "Unhandled error");
      res.status(500).json({ message: "Internal server error" });
    },
  );

  return app;
}
