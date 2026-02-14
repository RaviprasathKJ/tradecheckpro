import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma.js";
import { RunStatusResponse, RunCreatePayload } from "@shared/types";
import { getBacktestQueue } from "../queue.js";
import { logger } from "../logger.js";

const RunCreateSchema = z.object({
  uploadId: z.string(),
  strategy: z.object({
    id: z.string().optional(),
    name: z.string(),
    type: z.string(),
    config: z.record(z.unknown()),
  }),
  split: z.object({
    trainRatio: z.number().min(0).max(100),
    testRatio: z.number().min(0).max(100),
  }),
  regime: z.object({
    regime: z.string(),
  }),
  friction: z.object({
    slippage: z.number().min(0),
    commission: z.number().min(0),
  }),
});

export const runsRouter = Router();

runsRouter.post("/", async (req: Request, res: Response) => {
  const parsed = RunCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid payload", errors: parsed.error.format() });
  }

  const payload: RunCreatePayload = parsed.data;

  const run = await prisma.run.create({
    data: {
      uploadId: payload.uploadId,
      params: payload as unknown as Prisma.InputJsonValue,
    },
  });

  const queue = getBacktestQueue();
  if (queue) {
    await queue.add("run", { runId: run.id });
  } else {
    logger.warn({ runId: run.id }, "No queue connection, run enqueued in DB only");
  }

  const response: RunStatusResponse = {
    id: run.id,
    status: run.status,
  };

  res.status(201).json(response);
});

runsRouter.get("/:id", async (req: Request, res: Response) => {
  const run = await prisma.run.findUnique({ where: { id: req.params.id } });
  if (!run) {
    return res.status(404).json({ message: "Run not found" });
  }

  const response: RunStatusResponse = {
    id: run.id,
    status: run.status,
    error: run.error ?? undefined,
    metrics: (run.metrics as Record<string, unknown>) ?? undefined,
  };

  res.json(response);
});
