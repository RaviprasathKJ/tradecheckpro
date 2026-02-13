import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma.js";
import { RunStatusResponse, RunCreatePayload } from "../../../shared/types.js";
import { backtestQueue } from "../queue.js";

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

runsRouter.post("/", async (req, res) => {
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

  await backtestQueue.add("run", { runId: run.id });

  const response: RunStatusResponse = {
    id: run.id,
    status: run.status,
  };

  res.status(201).json(response);
});

runsRouter.get("/:id", async (req, res) => {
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
