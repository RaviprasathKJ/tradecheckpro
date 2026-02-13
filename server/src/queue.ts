import { Queue } from "bullmq";
import { env } from "./env.js";

export const QUEUE_NAME = "backtests";

export const backtestQueue = new Queue(QUEUE_NAME, {
  connection: { url: env.REDIS_URL },
});
