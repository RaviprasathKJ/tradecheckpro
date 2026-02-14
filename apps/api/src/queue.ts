import { Queue } from "bullmq";
import { env } from "./env.js";
import { logger } from "./logger.js";

export const QUEUE_NAME = "backtests";

let queue: Queue | null = null;

export function getBacktestQueue() {
  if (!env.REDIS_URL) {
    if (process.env.NODE_ENV !== "production") {
      logger.warn("REDIS_URL not set; queue disabled in dev mode");
      return null;
    }
    throw new Error("REDIS_URL is required in production");
  }

  if (!queue) {
    queue = new Queue(QUEUE_NAME, {
      connection: { url: env.REDIS_URL },
    });
  }

  return queue;
}
